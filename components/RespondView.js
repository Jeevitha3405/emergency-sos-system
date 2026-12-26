"use client";

import { useEffect, useState } from "react";
import GuideChat from "@/components/GuideChat";
import HelplineCard from "@/components/HelplineCard";
import { requestJson } from "@/lib/request";
import { getEmergencyType } from "@/lib/emergency-types";

// Shows the reader's local time. The server renders its own time zone first, so
// a difference between the two is expected.
function LocalTime({ value }) {
  return (
    <time dateTime={value} suppressHydrationWarning>
      {new Date(value).toLocaleString()}
    </time>
  );
}

export default function RespondView({ token, initialIncident }) {
  const endpoint = `/api/sos/respond/${encodeURIComponent(token)}`;

  const [incident, setIncident] = useState(initialIncident);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let timer;

    async function loadIncident() {
      let retry = true;

      try {
        const data = await requestJson(endpoint, { cache: "no-store" });
        if (cancelled) return;
        setIncident(data.incident);
        setError("");
      } catch (error) {
        if (cancelled) return;
        retry = error.status !== 404;
        setError(error.message + (retry ? "\nTrying again..." : ""));
      }

      if (retry) timer = setTimeout(loadIncident, 5000);
    }

    loadIncident();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [endpoint]);

  if (!incident) {
    return (
      <main className="live-page">
        <section className="live-card">
          <h1>Emergency SOS</h1>
          <p className="tracking-status" role="status">
            {error || "Loading emergency details..."}
          </p>
        </section>

        <HelplineCard />
      </main>
    );
  }

  const type = getEmergencyType(incident.type);
  const { location } = incident;

  return (
    <main className="respond-page">
      <header className="respond-header">
        <div>
          <h1>{incident.name} needs help</h1>
          <p>
            <b>{type.label}</b>, SOS pressed{" "}
            <LocalTime value={incident.startedAt} />
          </p>
        </div>

        <div className="respond-actions">
          <a className="btn respond-112" href="tel:112">Call 112</a>
          {incident.phone && (
            <a
              className="btn btn-secondary"
              href={`tel:${incident.phone.replace(/[^\d+]/g, "")}`}
            >
              Call them
            </a>
          )}
          {location && (
            <a
              className="btn btn-secondary"
              href={location.mapLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open map
            </a>
          )}
        </div>
      </header>

      <section className="respond-chat" aria-label="AI guide">
        <GuideChat
          endpoint={endpoint}
          greeting={
            `Take a slow breath. I am an AI guide and I will help you ` +
            `through this. ${incident.name} pressed SOS: ` +
            `${type.label.toLowerCase()}.\n\n${type.opening}\n\n` +
            "Tell me what is happening now."
          }
        />
      </section>

      <aside className="respond-side">
        <section className="respond-location">
          <h2>Live location</h2>

          {location ? (
            <>
              <p>
                {location.latitude}, {location.longitude}
              </p>
              <p>
                Updated <LocalTime value={location.updatedAt} />
              </p>
              <a
                href={location.mapLink}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Google Maps
              </a>
            </>
          ) : (
            <p>
              Sharing has stopped or expired. This does not mean they are
              safe. Try to reach them.
            </p>
          )}

          {error && <p role="status">{error}</p>}
        </section>

        <HelplineCard compact />
      </aside>
    </main>
  );
}
