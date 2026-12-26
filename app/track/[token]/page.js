
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import HelplineCard from "@/components/HelplineCard";

export default function TrackLocationPage() {
  const params = useParams();
  const token = params.token;

  const [location, setLocation] = useState(null);
  const [message, setMessage] = useState("Loading location...");

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    let timer;

    async function loadLocation() {
      try {
        const response = await fetch(
          `/api/location/share/${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (cancelled) return;

        if (!response.ok) {
          setLocation(null);
          setMessage(data.message || "Location unavailable");
          return;
        }

        setLocation(data.location);
        setMessage("Live location received");

      } catch {
        if (!cancelled) {
          setMessage("Unable to connect to location server");
        }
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

        <p className="tracking-status" role="status">{message}</p>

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
