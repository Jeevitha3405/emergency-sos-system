const TABS = [
  {
    id: "sos",
    label: "SOS",
    icon: "M12 9v4M12 17v.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
  },
  {
    id: "contacts",
    label: "Contacts",
    icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.1a4 4 0 0 1 0 7.8M18.5 14.6A7 7 0 0 1 22 21",
  },
  {
    id: "history",
    label: "History",
    icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  },
  {
    id: "profile",
    label: "Profile",
    icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  },
];

// Shown on phones only (see globals.css). Larger screens show every section.
export default function TabBar({ active, onSelect }) {
  return (
    <nav className="tab-bar" aria-label="Dashboard sections">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          className={`tab-button tab-button-${tab.id}`}
          aria-current={active === tab.id ? "true" : undefined}
          onClick={() => onSelect(tab.id)}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={tab.icon} />
          </svg>
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
