"use client";

import { useRef, useState } from "react";

// The ways to send a live location link to someone.
export default function ShareLink({ url }) {
  const [message, setMessage] = useState("");
  const inputRef = useRef(null);

  const text = `See my live location. It updates for up to 1 hour: ${url}`;
  const canShare = typeof navigator !== "undefined" && Boolean(navigator.share);

  async function share() {
    try {
      await navigator.share({ title: "My live location", text });
    } catch (error) {
      // Closing the share menu is not a problem.
      if (error.name !== "AbortError") {
        setMessage("Could not open the share menu. Please copy the link.");
      }
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
    } catch {
      inputRef.current.select();
      setMessage("Could not copy. The link is selected, so you can copy it.");
    }
  }

  return (
    <div className="share-link">
      <h3>Send this link</h3>

      <input
        ref={inputRef}
        readOnly
        aria-label="Sharing link"
        value={url}
        onFocus={(e) => e.target.select()}
      />

      <div className="share-actions">
        {canShare && (
          <button type="button" className="btn" onClick={share}>
            Share
          </button>
        )}
        <a
          className="btn btn-secondary"
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          WhatsApp
        </a>
        <a
          className="btn btn-secondary"
          href={`sms:?&body=${encodeURIComponent(text)}`}
        >
          SMS
        </a>
        <button type="button" className="btn btn-secondary" onClick={copy}>
          Copy link
        </button>
      </div>

      <p role="status">
        {message || "Anyone with this link can see where you are."}
      </p>
    </div>
  );
}
