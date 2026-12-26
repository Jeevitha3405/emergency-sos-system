
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import HelplineCard from "@/components/HelplineCard";

export default function LiveLocationPage() {
  const [location, setLocation] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [shareUrl, setShareUrl] = useState("");
  const [status, setStatus] = useState("Location sharing is OFF");
  const [loading, setLoading] = useState(false);

  const watchId = useRef(null);
  const sessionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, []);

  function getGPSLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("GPS is not supported"));
        return;
      }

      if (!window.isSecureContext) {
        reject(
          new Error("GPS requires HTTPS or localhost")
        );
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          reject(
            new Error(
              error.code === 1
                ? "Please allow location permission"
                : error.code === 2
                ? "GPS location is unavailable"
                : "GPS request timed out"
            )
          );
        },
        {
          enableHighAccuracy: true,
          timeout: 20000,
          maximumAge: 0,
        }
      );
    });
  }

  async function updateLocation(session, coords) {
    const response = await fetch("/api/location/update", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        sessionId: session,
        latitude: coords.latitude,
        longitude: coords.longitude,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Location update failed");
    }

    setLocation(coords);
    setStatus("Live location sharing is ACTIVE");
  }

  async function startSharing() {
    if (loading || sessionRef.current) return;

    setLoading(true);
    setStatus("Requesting GPS permission...");

    try {
      const coords = await getGPSLocation();

      setLocation(coords);

      const response = await fetch("/api/location/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(coords),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to start sharing");
      }

      sessionRef.current = data.sessionId;
      setSessionId(data.sessionId);

      setShareUrl(
        `${window.location.origin}${data.shareUrl}`
      );

      setStatus("Live location sharing is ACTIVE");

      // Continue receiving GPS position changes
      watchId.current = navigator.geolocation.watchPosition(
        async (position) => {
          const newCoords = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };

          try {
            await updateLocation(data.sessionId, newCoords);
          } catch (error) {
            setStatus(error.message);
          }
        },
        (error) => {
          setStatus(
            error.code === 1
              ? "Location permission was denied"
              : "GPS tracking temporarily unavailable"
          );
        },
        {
          enableHighAccuracy: true,
          maximumAge: 3000,
          timeout: 20000,
        }
      );

    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function stopSharing() {
    const session = sessionRef.current;

    if (!session || loading) return;

    setLoading(true);

    try {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }

      const response = await fetch("/api/location/stop", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId: session,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to stop sharing");
      }

      sessionRef.current = null;
      setSessionId(null);
      setShareUrl("");
      setStatus("Location sharing has STOPPED");

    } catch (error) {
      setStatus(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus("Location sharing link copied!");
    } catch {
      setStatus("Unable to copy link. Please copy it manually.");
    }
  }

  const mapLink = location
    ? `https://www.google.com/maps?q=${location.latitude},${location.longitude}`
    : "";

  return (
    <main className="live-page">

      <header className="live-header">
        <Link className="back-link" href="/dashboard">Back to dashboard</Link>
        <h1>Share your live location</h1>
        <p>Keep this page open while you are sharing.</p>
      </header>

      <section className="live-card">

        <h2>Location Tracking</h2>

        <p className="tracking-status" role="status">{status}</p>

        {location && (
          <div className="gps-details">
            <p>
              <b>Latitude:</b> {location.latitude}
            </p>

            <p>
              <b>Longitude:</b> {location.longitude}
            </p>

            <a
              href={mapLink}
              target="_blank"
              rel="noopener noreferrer"
            >
              View Current Location on Google Maps
            </a>
          </div>
        )}

        {!sessionId ? (
          <button
            className="start-tracking"
            onClick={startSharing}
            disabled={loading}
          >
            {loading ? "Starting..." : "Start Live Sharing"}
          </button>
        ) : (
          <button
            className="stop-tracking"
            onClick={stopSharing}
            disabled={loading}
          >
            {loading ? "Please wait..." : "Stop Live Sharing"}
          </button>
        )}

        {shareUrl && (
          <div className="sharing-box">
            <h3>Emergency Contact Sharing Link</h3>

            <input
              readOnly
              aria-label="Sharing link"
              value={shareUrl}
            />

            <button onClick={copyShareLink}>
              Copy Sharing Link
            </button>

            <p>
              Share this link only with trusted emergency contacts.
            </p>
          </div>
        )}

      </section>

      <HelplineCard />

    </main>
  );
}
