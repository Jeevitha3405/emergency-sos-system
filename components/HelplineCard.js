import { HELPLINES, MAIN_HELPLINE } from "@/lib/helplines";

const ICONS = {
  phone:
    "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  flame:
    "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z",
  medical: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  child:
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14a4 4 0 0 0 7 0M9 9.5v.01M15 9.5v.01",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  road: "M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3",
  train: "M6 3h12v14H6zM6 11h12M9 14v.01M15 14v.01M8 17l-2 4M16 17l2 4",
  heart:
    "M12 21C5 15.5 3 12 3 8.5a4.5 4.5 0 0 1 9-1.5 4.5 4.5 0 0 1 9 1.5c0 3.5-2 7-9 12.5z",
  anchor: "M12 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 8v13M8 12h8M4 14a8 7 0 0 0 16 0",
};

function HelplineItem({ line, primary }) {
  return (
    <a
      className={`helpline-card${primary ? " helpline-primary" : ""}`}
      href={`tel:${line.number}`}
    >
      <span className="helpline-top">
        <span className="helpline-number">{line.number}</span>
        <span className="helpline-icon">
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
            <path d={ICONS[line.icon]} />
          </svg>
        </span>
      </span>

      <span className="helpline-name">{line.name}</span>
      <span className="helpline-note">{line.note}</span>
      <span className="helpline-call">Call</span>
    </a>
  );
}

// `compact` shows a short list for a side panel instead of large cards.
export default function HelplineCard({ compact = false }) {
  if (compact) {
    return (
      <section className="helpline-compact" aria-labelledby="helpline-title">
        <h2 id="helpline-title">Helplines in India</h2>

        <ul>
          {[MAIN_HELPLINE, ...HELPLINES].map((line) => (
            <li key={line.number}>
              <a href={`tel:${line.number}`}>
                <b>{line.number}</b>
                <span>
                  {line.name}
                  {line.name === "Ambulance" && ` (${line.note.toLowerCase()})`}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section className="helplines" aria-labelledby="helpline-title">
      <h2 id="helpline-title">Emergency helplines in India</h2>
      <p>Tap a card to call. If you are unsure, call 112.</p>

      <ul className="helpline-list">
        <li>
          <HelplineItem line={MAIN_HELPLINE} primary />
        </li>
        {HELPLINES.map((line) => (
          <li key={line.number}>
            <HelplineItem line={line} />
          </li>
        ))}
      </ul>
    </section>
  );
}
