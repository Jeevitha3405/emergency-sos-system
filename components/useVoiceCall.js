"use client";

import { useEffect, useRef, useState } from "react";

const LIVE_URL =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage" +
  ".v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=";
const OUTPUT_RATE = 24000;

function toBase64(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}

function fromBase64(text) {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  return new Int16Array(bytes.buffer, 0, bytes.length >> 1);
}

function describeError(error) {
  if (error.name === "NotAllowedError") {
    return "Microphone is blocked. Allow it in your browser, or type instead.";
  }
  if (error.name === "NotFoundError") {
    return "No microphone was found. You can type instead.";
  }
  return error.message || "Voice is unavailable right now. You can still type.";
}

// A hands-free call with the guide. `status` is idle, connecting, listening or
// speaking. `onEnd` receives everything that was said, as chat messages.
export default function useVoiceCall({ endpoint, chatState, onEnd }) {
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [muted, setMuted] = useState(false);
  const [lines, setLines] = useState([]);

  const callRef = useRef(null);

  function release(call) {
    call.closed = true;
    clearTimeout(call.timer);
    call.stream?.getTracks().forEach((track) => track.stop());
    if (call.socket) call.socket.onclose = null;
    call.socket?.close();
    call.context.close().catch(() => {});
    call.wakeLock?.release().catch(() => {});
  }

  useEffect(
    () => () => {
      if (callRef.current) release(callRef.current);
    },
    []
  );

  function finish(call, message = "") {
    if (call.closed) return;
    release(call);
    callRef.current = null;
    setStatus("idle");
    setError(message);
    if (call.lines.length > 0) onEnd(call.lines);
  }

  function addWords(call, from, text) {
    const last = call.lines.at(-1);

    call.lines =
      last?.from === from
        ? [...call.lines.slice(0, -1), { from, text: last.text + text }]
        : [...call.lines, { from, text: text.trimStart() }];
    setLines(call.lines);
  }

  function play(call, samples) {
    const { context } = call;
    const buffer = context.createBuffer(1, samples.length, OUTPUT_RATE);
    buffer.copyToChannel(
      Float32Array.from(samples, (sample) => sample / 32768),
      0
    );

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);

    call.playAt = Math.max(call.playAt, context.currentTime + 0.05);
    source.start(call.playAt);
    call.playAt += buffer.duration;
    call.sources.add(source);
    setStatus("speaking");

    source.onended = () => {
      call.sources.delete(source);
      if (!call.closed && call.sources.size === 0) setStatus("listening");
    };
  }

  function handleMessage(call, message) {
    if (message.setupComplete) {
      clearTimeout(call.timer);
      call.ready = true;
      setStatus("listening");
      call.socket.send(JSON.stringify({
        realtimeInput: {
          text: "The call has just connected. Greet the caller now.",
        },
      }));
      return;
    }

    const content = message.serverContent;
    if (!content) return;

    // The caller started talking, so stop speaking at once.
    if (content.interrupted) {
      call.sources.forEach((source) => source.stop());
      call.playAt = 0;
    }

    if (content.inputTranscription?.text) {
      addWords(call, "user", content.inputTranscription.text);
    }
    if (content.outputTranscription?.text) {
      addWords(call, "bot", content.outputTranscription.text);
    }

    for (const part of content.modelTurn?.parts || []) {
      if (part.inlineData?.data) play(call, fromBase64(part.inlineData.data));
    }
  }

  async function start() {
    if (callRef.current) return;

    // Created right away: phones only allow sound straight after a tap.
    const call = {
      context: new AudioContext(),
      sources: new Set(),
      playAt: 0,
      lines: [],
      muted: false,
      ready: false,
      closed: false,
    };
    callRef.current = call;
    call.context.resume();

    setStatus("connecting");
    setError("");
    setMuted(false);
    setLines([]);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      if (call.closed) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      call.stream = stream;

      const [response] = await Promise.all([
        fetch(`${endpoint}/voice`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state: chatState }),
        }),
        call.context.audioWorklet.addModule("/mic-worklet.js"),
      ]);
      const data = await response.json();

      if (call.closed) return;
      if (!response.ok) throw new Error(data.message);

      const socket = new WebSocket(LIVE_URL + encodeURIComponent(data.token));
      call.socket = socket;
      call.timer = setTimeout(
        () => finish(call, "The call could not connect. You can still type."),
        15000
      );

      socket.onopen = () => {
        socket.send(JSON.stringify({ setup: { model: data.model } }));
      };
      // Messages are handled strictly in order, or the speech would be jumbled.
      let queue = Promise.resolve();
      socket.onmessage = (event) => {
        queue = queue
          .then(async () => {
            const text =
              typeof event.data === "string"
                ? event.data
                : await event.data.text();
            if (!call.closed) handleMessage(call, JSON.parse(text));
          })
          .catch((problem) => console.error("Voice message:", problem));
      };
      socket.onclose = () => {
        finish(call, "The call ended. You can call again or type.");
      };

      const microphone = new AudioWorkletNode(call.context, "mic-processor", {
        numberOfOutputs: 0,
      });
      microphone.port.onmessage = ({ data: chunk }) => {
        if (!call.ready || socket.readyState !== WebSocket.OPEN) return;

        // Silence keeps the call open while muted.
        const sound = call.muted ? new ArrayBuffer(chunk.byteLength) : chunk;
        socket.send(JSON.stringify({
          realtimeInput: {
            audio: {
              data: toBase64(sound),
              mimeType: "audio/pcm;rate=16000",
            },
          },
        }));
      };
      call.context.createMediaStreamSource(stream).connect(microphone);

      // Stops the phone from locking mid-call, where supported.
      navigator.wakeLock?.request("screen").then(
        (lock) => {
          if (call.closed) lock.release();
          else call.wakeLock = lock;
        },
        () => {}
      );

    } catch (problem) {
      finish(call, describeError(problem));
    }
  }

  function end() {
    if (callRef.current) finish(callRef.current);
  }

  function toggleMute() {
    const call = callRef.current;
    if (!call) return;
    call.muted = !call.muted;
    setMuted(call.muted);
  }

  return { status, error, muted, lines, start, end, toggleMute };
}
