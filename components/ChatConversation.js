"use client";

import { useRef, useState } from "react";
import ChatLog from "@/components/ChatLog";
import { requestJson } from "@/lib/request";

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

  async function send(choice) {
    setLoading(true);
    setFailed(null);
    // The pressed button is about to be replaced, so keep keyboard focus here.
    logRef.current?.focus({ preventScroll: true });

    try {
      const data = await requestJson(endpoint, {
        method: "POST",
        body: { choice, state: chatState },
      });

      setMessages((previous) => [
        ...previous,
        { from: "bot", text: data.reply },
      ]);
      setOptions(data.options);
      setChatState(data.state);

    } catch (error) {
      setFailed({
        choice,
        message: error.message,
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
      <ChatLog
        logRef={logRef}
        messages={messages}
        loading={loading}
        visible={active}
        tabIndex={-1}
      >
        {failed && (
          <p className="chat-message chat-error">{failed.message}</p>
        )}
      </ChatLog>

      {/* The buttons stay while waiting, so that the chat does not jump. */}
      <div className="chat-options">
        {failed ? (
          <button onClick={() => send(failed.choice)}>Try again</button>
        ) : (
          options.map((option, index) => (
            <button
              key={option}
              disabled={loading}
              onClick={() => choose(index)}
            >
              {option}
            </button>
          ))
        )}
      </div>
    </>
  );
}
