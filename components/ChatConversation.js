"use client";

import { useEffect, useRef, useState } from "react";

// A chat where the reader can only press buttons. To start over, give this
// component a new `key`.
export default function ChatConversation({
  endpoint,
  greeting,
  starters,
  active = true,
}) {
  const [messages, setMessages] = useState([{ from: "bot", text: greeting }]);
  const [options, setOptions] = useState(starters);
  const [chatState, setChatState] = useState(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(null);

  const logRef = useRef(null);

  useEffect(() => {
    const log = logRef.current;
    if (active && log) log.scrollTop = log.scrollHeight;
  }, [active, messages, loading, failed]);

  async function send(choice) {
    setLoading(true);
    setFailed(null);
    // The pressed button is about to disappear, so keep keyboard focus here.
    logRef.current?.focus({ preventScroll: true });

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ choice, state: chatState }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message);
      }

      setMessages((previous) => [
        ...previous,
        { from: "bot", text: data.reply },
      ]);
      setOptions(data.options);
      setChatState(data.state);

    } catch (error) {
      setFailed({
        choice,
        message: error.message || "The assistant is unavailable right now.",
      });
    }

    setLoading(false);
  }

  function choose(choice) {
    setMessages((previous) => [
      ...previous,
      { from: "user", text: options[choice] },
    ]);
    send(choice);
  }

  return (
    <>
      <div className="chat-log" ref={logRef} role="log" tabIndex={-1}>
        {messages.map((message, index) => (
          <p key={index} className={`chat-message chat-${message.from}`}>
            {message.text}
          </p>
        ))}

        {loading && <p className="chat-message chat-bot">Thinking...</p>}

        {failed && (
          <p className="chat-message chat-error">{failed.message}</p>
        )}
      </div>

      {!loading && (
        <div className="chat-options">
          {failed ? (
            <button onClick={() => send(failed.choice)}>Try again</button>
          ) : (
            options.map((option, index) => (
              <button key={option} onClick={() => choose(index)}>
                {option}
              </button>
            ))
          )}
        </div>
      )}
    </>
  );
}
