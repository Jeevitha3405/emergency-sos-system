
"use client";

import { useState } from "react";
import Link from "next/link";
import HelplineCard from "@/components/HelplineCard";

export default function Home() {
  const [location, setLocation] = useState(null);
  const [status, setStatus] = useState("Demo ready");
  const [loading, setLoading] = useState(false);

  // Get user's current GPS location
  function getLocation() {
    if (!navigator.geolocation) {
      setStatus("GPS is not supported by this browser");
      return;
    }

    setLoading(true);
    setStatus("Detecting your location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const data = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };

        setLocation(data);
        setStatus("Location detected successfully");
        setLoading(false);
      },
      (error) => {
        setStatus("Unable to get location. Check permission.");
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
      }
    );
  }

  // Activate a demonstration SOS alert
  function activateSOS() {
    if (!location) {
      setStatus("Please detect your location first");
      return;
    }

    const alertData = {
      type: "SOS",
      latitude: location.latitude,
      longitude: location.longitude,
      createdAt: new Date().toISOString(),
    };

    console.log("Emergency Alert:", alertData);

    setStatus("Demo complete. No alert was sent.");
  }

  return (
    <main className="home">
      <header className="home-nav">
        <span className="brand">Emergency SOS</span>
        <Link href="/login">Log in</Link>
      </header>

      <div className="home-hero">
        <section className="home-intro">
          <h1>Alert the people you trust</h1>

          <p>
            Add your emergency contacts once. When you press SOS, each of
            them gets an email with a link to your location.
          </p>

          <div className="home-actions">
            <Link className="btn" href="/register">Create account</Link>
            <Link className="btn btn-secondary" href="/login">Log in</Link>
          </div>
        </section>

        <section className="card">
          <h2>Try the demo</h2>

          <p className="demo-note">
            This button is a demonstration. It does not contact anyone.
          </p>

          <button className="sos-button" onClick={activateSOS}>
            SOS
          </button>

          <button
            className="location-button"
            onClick={getLocation}
            disabled={loading}
          >
            {loading ? "Detecting..." : "Get my location"}
          </button>

          <p className="demo-status" role="status">{status}</p>

          {location && (
            <div className="location-info">
              <h3>Your GPS location</h3>
              <p>Latitude: {location.latitude}</p>
              <p>Longitude: {location.longitude}</p>

              <a
                href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
                target="_blank"
                rel="noreferrer"
              >
                View on Google Maps
              </a>
            </div>
          )}
        </section>
      </div>

      <HelplineCard />

      <footer className="footer">
        Emergency SOS Project | Computer Science
      </footer>
    </main>
  );
}
