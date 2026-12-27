
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { requestJson } from "@/lib/request";
import HelplineCard from "@/components/HelplineCard";

export default function TrackLocationPage() {
  const params = useParams();
  const token = params.token;

  const [location, setLocation] = useState(null);
  const [message, setMessage] = useState("Loading location...");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    let timer;

    async function loadLocation() {
      try {
        const data = await requestJson(
          `/api/location/share/${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );

        if (cancelled) return;

        setLocation(data.location);
        setMessage("Live location received");

      } catch (error) {
        if (cancelled) return;

        // The link itself is finished; anything else may recover.
        if (error.status === 404 || error.status === 400) {
          setLocation(null);
          setMessage(error.message);
          return;
        }
        setMessage(`${error.message}\nTrying again...`);
      } finally {
        if (!cancelled) setLoading(false);
      }

      if (!cancelled) {
        timer = setTimeout(loadLocation, 5000);
      }
    }

    loadLocation();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [token]);

  return (
    <main className="live-page">

      <section className="live-card">

        <h1>Emergency Live Location</h1>

        <p className="tracking-status" role="status" aria-busy={loading}>
          {message}
        </p>

        {location && (
          <div className="gps-details">

            <h3>Latest GPS Coordinates</h3>

            <p>
              <b>Latitude:</b> {location.latitude}
            </p>

            <p>
              <b>Longitude:</b> {location.longitude}
            </p>

            <p>
              <b>Last updated:</b>{" "}
              {new Date(location.updatedAt).toLocaleString()}
            </p>

            <a
              href={location.mapLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Current Location in Google Maps
            </a>

          </div>
        )}

        <p className="tracking-note">
          Location information refreshes every 5 seconds.
        </p>

      </section>

      <HelplineCard />

    </main>
  );
}
