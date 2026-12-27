// Shown while a page is loading: a location pin with spreading rings. It does
// not look like the SOS button, so that nobody presses it in an emergency.
export default function LoadingScreen({ text = "Loading..." }) {
  return (
    <main className="loading-screen">
      <div className="loading-pin" aria-hidden="true">
        <i />
        <i />
        <i />
        <span>
          <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />
          </svg>
        </span>
      </div>

      <p className="loading-text" role="status">{text}</p>
      <p className="loading-help">
        In danger now? <a href="tel:112">Call 112</a>
      </p>
    </main>
  );
}
