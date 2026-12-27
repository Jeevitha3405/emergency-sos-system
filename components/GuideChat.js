"use client";

import { useState, useSyncExternalStore } from "react";
import ChatLog from "@/components/ChatLog";
import VoiceCallPanel from "@/components/VoiceCallPanel";
import useVoiceCall from "@/components/useVoiceCall";
import { requestJson } from "@/lib/request";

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
    callNotes,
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

  async function send(message) {
    setLoading(true);
    setFailed(null);

    try {
      const data = await requestJson(endpoint, {
        method: "POST",
        body: { message, state: chatState, callNotes },
      });

      setMessages((previous) => [
        ...previous,
        { from: "bot", text: data.reply },
      ]);
      setChatState(data.state);
      setCallNotes("");

    } catch (error) {
      // An expired chat can continue as a new one.
      if (error.data?.expired) setChatState(null);
      setFailed({ message, error: error.message });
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
      <ChatLog messages={messages} loading={loading} label="Conversation">
        {failed && (
          <div className="chat-message chat-error">
            <p>{failed.error} If it is urgent, call 112.</p>
            <button onClick={() => send(failed.message)}>Try again</button>
          </div>
        )}
      </ChatLog>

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
          // Keeps the phone keyboard open after a message is sent.
          onMouseDown={(e) => e.preventDefault()}
        >
          Send
        </button>
      </form>
    </>
  );
}
