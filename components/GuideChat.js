"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import VoiceCallPanel from "@/components/VoiceCallPanel";
import useVoiceCall from "@/components/useVoiceCall";

const MAX_LENGTH = 500;

// Browsers only offer the microphone on https or localhost.
const noChanges = () => () => {};
const microphoneAllowed = () =>
  window.isSecureContext && Boolean(navigator.mediaDevices);

// The chat an emergency contact has with the AI guide, typed or by voice.
// The voice option is shown only where the browser allows the microphone.
export default function GuideChat({ endpoint, greeting }) {
  const [messages, setMessages] = useState([{ from: "bot", text: greeting }]);
  const [draft, setDraft] = useState("");
  const [chatState, setChatState] = useState(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(null);
  const [callNotes, setCallNotes] = useState("");
  const canUseMicrophone = useSyncExternalStore(
    noChanges,
    microphoneAllowed,
    () => false
  );

  const call = useVoiceCall({
    endpoint,
    chatState,
    onEnd: (lines) => {
      setMessages((previous) => [...previous, ...lines]);
      setCallNotes((notes) =>
        [notes, ...lines.map((line) =>
          `${line.from === "user" ? "Caller" : "Guide"}: ${line.text}`
        )].filter(Boolean).join("\n")
      );
    },
  });
  const inCall = call.status !== "idle";

  const logRef = useRef(null);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, loading, failed, inCall]);

  async function send(message) {
    setLoading(true);
    setFailed(null);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, state: chatState, callNotes }),
      });

      const data = await response.json();

      if (!response.ok) {
        // An expired chat can continue as a new one.
        if (data.expired) setChatState(null);
        throw new Error(data.message);
      }

      setMessages((previous) => [
        ...previous,
        { from: "bot", text: data.reply },
      ]);
      setChatState(data.state);
      setCallNotes("");

    } catch (error) {
      setFailed({
        message,
        error: error.message || "The guide is unavailable right now.",
      });
    }

    setLoading(false);
  }

  function submit(e) {
    e.preventDefault();

    const message = draft.trim();
    if (!message || loading) return;

    setMessages((previous) => [...previous, { from: "user", text: message }]);
    setDraft("");
    send(message);
  }

  if (inCall) return <VoiceCallPanel call={call} />;

  return (
    <>
      <div className="chat-log" ref={logRef} role="log" tabIndex={0}
        aria-label="Conversation">
        {messages.map((message, index) => (
          <p key={index} className={`chat-message chat-${message.from}`}>
            {message.text}
          </p>
        ))}

        {loading && <p className="chat-message chat-bot">Thinking...</p>}

        {failed && (
          <div className="chat-message chat-error">
            <p>{failed.error} If it is urgent, call 112.</p>
            <button onClick={() => send(failed.message)}>Try again</button>
          </div>
        )}
      </div>

      {canUseMicrophone && (
      <div className="voice-start">
        <button type="button" className="btn btn-secondary" onClick={call.start}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
          </svg>
          Talk hands-free
        </button>

        {call.error && <p role="alert">{call.error}</p>}
      </div>
      )}

      <form className="guide-form" onSubmit={submit}>
        <textarea
          rows={1}
          aria-label="Your message"
          placeholder="Type your message"
          maxLength={MAX_LENGTH}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              submit(e);
            }
          }}
        />
        <button
          type="submit"
          className="btn"
          disabled={loading || !draft.trim()}
        >
          Send
        </button>
      </form>
    </>
  );
}
