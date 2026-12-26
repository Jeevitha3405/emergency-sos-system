
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import EditProfileDialog from "@/components/EditProfileDialog";
import HelplineCard from "@/components/HelplineCard";
import SosTypeDialog from "@/components/SosTypeDialog";
import useSosSharing from "@/components/useSosSharing";
import { getEmergencyType } from "@/lib/emergency-types";
import { requestJson } from "@/lib/request";
import { useRouter } from "next/navigation";

export default function Dashboard() {
  const router = useRouter();

  const [user, setUser] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const [location, setLocation] = useState(null);
  const [status, setStatus] = useState("Loading dashboard...");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [sosLoading, setSosLoading] = useState(false);
  const [contactLoading, setContactLoading] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [choosingType, setChoosingType] = useState(false);
  const { sharing, startSharing, stopSharing } = useSosSharing();

  const [contactForm, setContactForm] = useState({
    contact_name: "",
    phone: "",
    email: "",
    relationship: "",
  });

  // LOAD DASHBOARD
  async function loadDashboard() {
    setError("");
    setLoading(true);

    try {
      const data = await requestJson("/api/profile");
      setUser(data.user);

      // Load both, so that a problem with one does not hide the other.
      const results = await Promise.allSettled([
        loadContacts(),
        loadAlerts(),
      ]);

      setError(
        results
          .filter((result) => result.status === "rejected")
          .map((result) => result.reason.message)
          .join("\n\n")
      );

    } catch (error) {
      if (error.status === 401) {
        router.replace("/login");
        return;
      }
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  // LOAD EMERGENCY CONTACTS
  async function loadContacts() {
    const data = await requestJson("/api/contacts");
    setContacts(data.contacts || []);
  }

  // LOAD SOS HISTORY
  async function loadAlerts() {
    const data = await requestJson("/api/sos/history");
    setAlerts(data.alerts || []);
  }

// AUTOMATIC DASHBOARD AND GPS LOADING
useEffect(() => {
  const timer = setTimeout(() => {
    loadDashboard();
    detectLocation();
  }, 0);

  return () => {
    clearTimeout(timer);
  };
}, []);

  // DETECT GPS LOCATION

async function detectLocation() {
  if (!navigator.geolocation) {
    setStatus("GPS is not supported.");
    return;
  }

  if (!window.isSecureContext) {
    setStatus("HTTPS is required for GPS.");
    return;
  }

  try {
    if (navigator.permissions) {
      const permission = await navigator.permissions.query({
        name: "geolocation",
      });

      if (permission.state === "denied") {
        setStatus(
          "Location is blocked. Open Chrome Site Settings and allow Location."
        );
        return;
      }
    }
  } catch (error) {
    console.log("Permission status unavailable:", error);
  }

  setStatus("Requesting your GPS location...");

  let bestAccuracy = Infinity;
  let watchId = null;
  let finished = false;

  const stopGPS = () => {
    if (finished) return;

    finished = true;

    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
    }

    clearTimeout(timer);
  };

  const timer = setTimeout(() => {
    stopGPS();

    if (bestAccuracy === Infinity) {
      setStatus("Unable to get GPS location. Try again.");
    } else {
      setStatus(
        `Best location found. Accuracy: ${Math.round(bestAccuracy)} metres.`
      );
    }
  }, 30000);

  watchId = navigator.geolocation.watchPosition(
    (position) => {
      if (finished) return;

      const { latitude, longitude, accuracy } = position.coords;

      // Keep only the most accurate reading
      if (accuracy < bestAccuracy) {
        bestAccuracy = accuracy;

        setLocation({
          latitude,
          longitude,
          accuracy,
        });

        setStatus(
          `GPS updated. Accuracy: ${Math.round(accuracy)} metres.`
        );
      }

      // Stop when a good reading is obtained
      if (accuracy <= 15) {
        stopGPS();
        setStatus(
          `High accuracy location obtained: ${Math.round(accuracy)} metres.`
        );
      }
    },

    (error) => {
      if (finished) return;

      stopGPS();

      if (error.code === 1) {
        setStatus("Location permission denied.");
      } else if (error.code === 2) {
        setStatus("GPS signal unavailable. Try outdoors.");
      } else if (error.code === 3) {
        setStatus("GPS timed out. Please try again.");
      } else {
        setStatus("GPS error occurred.");
      }
    },

    {
      enableHighAccuracy: true,
      timeout: 30000,
      maximumAge: 0,
    }
  );
}


  // UPDATE CONTACT FORM
  function handleContactChange(e) {
    const { name, value } = e.target;

    setContactForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // ADD EMERGENCY CONTACT
  async function addContact(e) {
    e.preventDefault();

    setContactLoading(true);
    setError("");

    try {
      await requestJson("/api/contacts", {
        method: "POST",
        body: contactForm,
      });

      setContactForm({
        contact_name: "",
        phone: "",
        email: "",
        relationship: "",
      });

      await loadContacts();

      setStatus("Emergency contact added successfully!");

    } catch (error) {
      setError(error.message);
    } finally {
      setContactLoading(false);
    }
  }

  // DELETE CONTACT
  async function deleteContact(id) {
    if (!window.confirm("Delete this emergency contact?")) {
      return;
    }

    try {
      setError("");
      await requestJson(`/api/contacts/${id}`, { method: "DELETE" });

      await loadContacts();
      setStatus("Contact deleted successfully!");

    } catch (error) {
      setError(error.message);
    }
  }

  function listFailures(data) {
    return data.emailResults
      .filter((result) => !result.success)
      .map((result) => `${result.contactName}: ${result.error}`)
      .join("\n");
  }

  // ACTIVATE SOS
  function activateSOS() {
    if (!location) {
      setStatus("GPS location is not available. Please refresh location.");
      return;
    }

    setChoosingType(true);
  }

  // SEND SOS ONCE THE EMERGENCY TYPE IS CHOSEN
  async function sendSOS(emergencyType) {
    setChoosingType(false);
    setSosLoading(true);
    setError("");
    setStatus("Sending emergency alert...");

    try {
      const data = await requestJson("/api/sos/alert", {
        method: "POST",
        body: {
          latitude: location.latitude,
          longitude: location.longitude,
          emergencyType,
        },
      });

      startSharing(data.sessionId);
      setStatus(
        `SOS #${data.incidentId} recorded. ` +
        `${data.emailsSent} of ${data.totalContacts} contacts emailed.`
      );

      if (data.emailsFailed > 0) {
        setError(`Some contacts were not alerted:\n${listFailures(data)}`);
      }

      // Kept apart: a history problem must not look like a failed SOS.
      loadAlerts().catch((problem) =>
        setError((current) =>
          [current, problem.message].filter(Boolean).join("\n\n")
        )
      );

    } catch (error) {
      setStatus("SOS was not delivered. Call 112 if you are in danger.");

      setError(
        [error.message, error.data?.emailResults && listFailures(error.data)]
          .filter(Boolean)
          .join("\n")
      );
    } finally {
      setSosLoading(false);
    }
  }

  // STOP SHARING LOCATION AFTER AN SOS
  async function handleStopSharing() {
    if (!window.confirm("Stop sharing your location with your contacts?")) {
      return;
    }

    const stopped = await stopSharing();

    setStatus(
      stopped
        ? "Location sharing stopped."
        : "Could not stop sharing. Please try again."
    );
  }

  // LOGOUT
  async function logout() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  if (loading) {
    return (
      <main className="sos-dashboard">
        Loading dashboard...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="sos-dashboard">
        <h1 className="load-error-title">Dashboard could not load</h1>
        <p className="error-text" role="alert">{error}</p>
        <button className="btn" onClick={loadDashboard}>Try again</button>
        <HelplineCard />
      </main>
    );
  }

  return (
    <main className="sos-dashboard">

      {/* HEADER */}
      <header className="sos-header">
        <h2>Emergency SOS</h2>

        <div className="header-actions">
          <Link href="/live-location">Live location</Link>

          <button
            className="logout-btn"
            onClick={logout}
          >
            Log out
          </button>
        </div>
      </header>

      {/* WELCOME */}
      <section className="welcome-section">
        <h1>Hello, {user.name}</h1>
        <p>Your personal safety dashboard</p>
      </section>

      <p className="status-banner" role="status">{status}</p>

      {error && (
        <div className="error-banner" role="alert">
          <p>{error}</p>
          <button className="btn btn-secondary" onClick={() => setError("")}>
            Dismiss
          </button>
        </div>
      )}

      {sharing && (
        <div className="sharing-banner">
          <p>
            <b>Your live location is being shared with your contacts.</b>{" "}
            Keep this page open so it stays up to date.
          </p>

          <button className="btn btn-secondary" onClick={handleStopSharing}>
            Stop sharing
          </button>
        </div>
      )}

      {choosingType && (
        <SosTypeDialog
          onSelect={sendSOS}
          onClose={() => setChoosingType(false)}
        />
      )}

      <section className="dashboard-grid">

        {/* SOS BUTTON */}
        <div className="sos-card sos-main-card">
          <h2>Emergency alert</h2>

          <p>
            Press SOS to email your location to all
            of your emergency contacts.
          </p>

          <button
            className="sos-button"
            onClick={activateSOS}
            disabled={sosLoading}
          >
            {sosLoading ? "SENDING..." : "SOS"}
          </button>

          <p className="sos-warning">
            You will choose the type of emergency before it is sent.
          </p>
        </div>

        {/* USER PROFILE */}
        <div className="sos-card">
          <div className="profile-heading">
            <h2>Your profile</h2>

            <button
              className="edit-profile-btn"
              onClick={() => setEditingProfile(true)}
              aria-label="Edit profile"
              title="Edit profile"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5zM15 5l4 4" />
              </svg>
            </button>
          </div>

          {editingProfile && (
            <EditProfileDialog
              user={user}
              onClose={() => setEditingProfile(false)}
              onSaved={(updatedUser) => {
                setUser(updatedUser);
                setEditingProfile(false);
                setStatus("Profile updated successfully!");
              }}
            />
          )}

          <p><b>Name:</b> {user.name}</p>
          <p><b>Email:</b> {user.email}</p>
          <p><b>Phone:</b> {user.phone || "Not added"}</p>

          <p>
            <b>Account:</b>{" "}
            <span className="active-label">
              Verified login
            </span>
          </p>
        </div>

        {/* GPS LOCATION */}
        <div className="sos-card">
          <h2>GPS location</h2>

          <p>{location ? "Location detected." : "No location yet."}</p>

          {location && (
  <div className="location-info">

    <p>
      <b>Latitude:</b> {location.latitude}
    </p>

    <p>
      <b>Longitude:</b> {location.longitude}
    </p>

    <p>
      <b>GPS Accuracy:</b>{" "}
      ±{Math.round(location.accuracy)} metres
    </p>

    <a
      href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      View Live Location on Google Maps
    </a>

  </div>
)}

          <button
            className="location-btn"
            onClick={detectLocation}
          >
            Refresh Location
          </button>
        </div>

        {/* EMERGENCY CONTACTS */}
        <div className="sos-card">
          <h2>Emergency contacts</h2>

          <form onSubmit={addContact}>

            <input
              type="text"
              name="contact_name"
              placeholder="Contact name" aria-label="Contact name"
              value={contactForm.contact_name}
              onChange={handleContactChange}
              required
            />

            <input
              type="tel"
              name="phone"
              placeholder="Phone number" aria-label="Phone number"
              value={contactForm.phone}
              onChange={handleContactChange}
              required
            />

            {/* NEW EMAIL FIELD */}
            <input
              type="email"
              name="email"
              placeholder="Email address" aria-label="Email address"
              value={contactForm.email}
              onChange={handleContactChange}
              required
            />

            <input
              type="text"
              name="relationship"
              placeholder="Relationship (e.g. Family)" aria-label="Relationship (e.g. Family)"
              value={contactForm.relationship}
              onChange={handleContactChange}
            />

            <button
              className="add-contact-btn"
              type="submit"
              disabled={contactLoading}
            >
              {contactLoading ? "Adding..." : "+ Add Contact"}
            </button>

          </form>

          {/* DISPLAY CONTACTS */}
          <div className="contact-list">

            {contacts.length === 0 && (
              <p>No emergency contacts added yet.</p>
            )}

            {contacts.map((contact) => (
              <div
                className="contact-item"
                key={contact.id}
              >
                <div>
                  <b>{contact.contact_name}</b>

                  <p>{contact.phone}</p>

                  <p>{contact.email || "No email added"}</p>

                  <small>
                    {contact.relationship}
                  </small>
                </div>

                <button
                  className="delete-btn"
                  onClick={() => deleteContact(contact.id)}
                >
                  Delete
                </button>
              </div>
            ))}

          </div>
        </div>

        {/* EMERGENCY HISTORY */}
        <div className="sos-card history-card">
          <h2>Incident history</h2>

          {alerts.length === 0 ? (
            <p>No emergency incidents recorded.</p>
          ) : (
            <div className="history-list">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="history-item"
              >
                <h3>Incident #{alert.id}</h3>

                {alert.emergency_type && (
                  <p>Type: {getEmergencyType(alert.emergency_type).label}</p>
                )}

                <p>Status: {alert.status}</p>

                <p>Latitude: {alert.latitude}</p>

                <p>Longitude: {alert.longitude}</p>

                <p>
                  Date:{" "}
                  {new Date(alert.created_at).toLocaleString()}
                </p>

                <a
                  href={`https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View Emergency Location
                </a>
              </div>
            ))}
            </div>
          )}
        </div>

      </section>

      <HelplineCard />

      <footer className="sos-footer">
        Emergency SOS System | Personal Safety Dashboard
      </footer>

    </main>
  );
}
