"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "sos_sharing";
const SHARE_MS = 60 * 60 * 1000;
const MIN_UPDATE_GAP_MS = 3000;

function loadSessions() {
  if (typeof window === "undefined") return [];

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    return saved.filter((session) => session.expiresAt > Date.now());
  } catch {
    return [];
  }
}

function post(url, body) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// Keeps the location in every shared link up to date while the page is
// open. Sessions are remembered so that a page reload does not stop sharing.
export default function useSosSharing() {
  const [sessions, setSessions] = useState(loadSessions);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Sharing still works; it just will not survive a reload.
    }

    if (sessions.length === 0 || !navigator.geolocation) return;

    let lastSent = 0;

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (Date.now() - lastSent < MIN_UPDATE_GAP_MS) return;
        lastSent = Date.now();

        sessions.forEach(async (session) => {
          try {
            const response = await post("/api/location/update", {
              sessionId: session.id,
              latitude: coords.latitude,
              longitude: coords.longitude,
            });

            // Expired, stopped, or logged out.
            if (response.status === 404 || response.status === 401) {
              setSessions((current) =>
                current.filter((item) => item.id !== session.id)
              );
            }
          } catch {
            // Offline for a moment: the next position tries again.
          }
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 3000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [sessions]);

  // `shareUrl` is given when the user made a link to send to someone.
  function startSharing(sessionId, shareUrl) {
    setSessions((current) => [
      ...current,
      { id: sessionId, expiresAt: Date.now() + SHARE_MS, shareUrl },
    ]);
  }

  // Returns false if any link could not be stopped, and keeps that one.
  async function stopSharing() {
    const results = await Promise.all(
      sessions.map(async (session) => {
        try {
          const response = await post("/api/location/stop", {
            sessionId: session.id,
          });
          return response.ok || response.status === 404;
        } catch {
          return false;
        }
      })
    );

    const failed = sessions.filter((session, index) => !results[index]);
    setSessions(failed);
    return failed.length === 0;
  }

  return {
    sharing: sessions.length > 0,
    shareUrl: sessions.findLast((session) => session.shareUrl)?.shareUrl,
    startSharing,
    stopSharing,
  };
}
