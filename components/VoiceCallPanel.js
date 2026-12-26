import { useEffect, useRef } from "react";

const STATUS_TEXT = {
  connecting: "Connecting...",
  listening: "Listening. Just speak.",
  speaking: "Guide is speaking",
};

export default function VoiceCallPanel({ call }) {
  const { status, muted, lines, end, toggleMute } = call;
  const captionsRef = useRef(null);

  useEffect(() => {
    const captions = captionsRef.current;
    if (captions) captions.scrollTop = captions.scrollHeight;
  }, [lines]);

  return (
    <div className="voice-call">
      <div className={`voice-orb voice-${status}`} aria-hidden="true" />

      <p className="voice-status" role="status">
        {muted && status === "listening"
          ? "You are muted"
          : STATUS_TEXT[status]}
      </p>

      <div className="voice-captions" ref={captionsRef}>
        {lines.slice(-6).map((line, index) => (
          <p key={index} className={`voice-line-${line.from}`}>
            <b>{line.from === "user" ? "You: " : "Guide: "}</b>
            {line.text}
          </p>
        ))}
      </div>

      <div className="voice-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={toggleMute}
          aria-pressed={muted}
        >
          {muted ? "Unmute" : "Mute"}
        </button>
        <button type="button" className="btn" onClick={end}>
          End voice chat
        </button>
      </div>
    </div>
  );
}
