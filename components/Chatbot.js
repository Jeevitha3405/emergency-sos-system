"use client";

import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import ChatConversation from "@/components/ChatConversation";
import { STARTER_OPTIONS } from "@/lib/chat-options";

const GREETING =
  "Hi, I can help you use Emergency SOS. If you are in danger now, " +
  "call 112. What would you like to know?";

export default function Chatbot() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [chatNumber, setChatNumber] = useState(0);
  const launcherRef = useRef(null);

  // The emergency contact page has its own guide.
  if (pathname.startsWith("/respond/")) return null;

  function close() {
    setOpen(false);
    launcherRef.current?.focus();
  }

  return (
    <div
      className="chat"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) close();
      }}
    >
      {/* Hidden, not removed, so closing the panel keeps the conversation. */}
      <section
        className="chat-panel"
        role="dialog"
        aria-label="Help chat"
        hidden={!open}
      >
        <header className="chat-header">
          <h2>Help</h2>
          <button onClick={() => setChatNumber((number) => number + 1)}>
            Start over
          </button>
          <button onClick={close}>Close</button>
        </header>

        <ChatConversation
          key={chatNumber}
          endpoint="/api/chat"
          greeting={GREETING}
          starters={STARTER_OPTIONS}
          active={open}
        />
      </section>

      <button
        ref={launcherRef}
        className="chat-launcher"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.7A8.4 8.4 0 1 1 21 11.5zM9.8 9.3a2.3 2.3 0 0 1 4.4.8c0 1.5-2.2 2-2.2 2M12 15.2v.01" />
        </svg>
        <span>{open ? "Close help" : "Need help?"}</span>
      </button>
    </div>
  );
}
