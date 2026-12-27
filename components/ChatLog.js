import { useEffect, useRef } from "react";

const SCROLL_TIME_MS = 600;

// The list of messages in both chats. It glides to each new message, and keeps
// its place when its height changes, for example when a phone keyboard opens.
//
// `visible` is false while the chat is closed. `children` is shown last, for
// an error.
export default function ChatLog({
  logRef,
  messages,
  loading,
  visible = true,
  label,
  tabIndex = 0,
  children,
}) {
  const ownRef = useRef(null);
  const ref = logRef || ownRef;
  const glidingUntil = useRef(0);
  const wasVisible = useRef(false);
  const hasError = Boolean(children);

  useEffect(() => {
    const log = ref.current;
    if (!visible) {
      wasVisible.current = false;
      return;
    }

    // Start at the newest message when the chat opens, without gliding there.
    const opening = !wasVisible.current;
    wasVisible.current = true;
    if (!opening) glidingUntil.current = Date.now() + SCROLL_TIME_MS;

    scrollToNewest(log, opening ? "instant" : "auto");
  }, [ref, visible, messages, loading, hasError]);

  useEffect(() => {
    const log = ref.current;
    let height = log.clientHeight;
    let fromBottom = 0;

    // The browser may also move the messages when the height changes, so only
    // movement at a steady height counts as the reader's place.
    function rememberPlace() {
      if (log.clientHeight === height && height > 0) {
        fromBottom = log.scrollHeight - height - log.scrollTop;
      }
    }

    const observer = new ResizeObserver(() => {
      if (log.clientHeight === height) return;
      height = log.clientHeight;

      // The chat is hidden for now.
      if (height === 0) return;

      if (Date.now() < glidingUntil.current) {
        scrollToNewest(log, "auto");
      } else {
        log.scrollTo({
          top: log.scrollHeight - height - fromBottom,
          behavior: "instant",
        });
      }
    });

    log.addEventListener("scroll", rememberPlace, { passive: true });
    observer.observe(log);
    return () => {
      log.removeEventListener("scroll", rememberPlace);
      observer.disconnect();
    };
  }, [ref]);

  return (
    <div
      className="chat-log"
      ref={ref}
      role="log"
      tabIndex={tabIndex}
      aria-label={label}
    >
      {messages.map((message, index) => (
        <p key={index} className={`chat-message chat-${message.from}`}>
          {message.text}
        </p>
      ))}

      {loading && (
        <p className="chat-message chat-bot chat-typing">
          <span className="chat-typing-text">Thinking...</span>
          <i />
          <i />
          <i />
        </p>
      )}

      {children}
    </div>
  );
}

// "auto" follows the CSS, which is smooth unless the reader prefers no motion.
// A message taller than the chat is shown from its first line.
function scrollToNewest(log, behavior) {
  const newest = log.lastElementChild;
  const top = Math.min(
    newest.offsetTop - 12,
    log.scrollHeight - log.clientHeight
  );
  log.scrollTo({ top, behavior });
}
