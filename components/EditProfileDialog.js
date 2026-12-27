"use client";

import { useEffect, useRef, useState } from "react";
import { MedicalFields, PersonalFields } from "@/components/DetailFields";
import { EMPTY_DETAILS } from "@/lib/emergency-details";
import { requestJson } from "@/lib/request";

// Render this only while editing: it opens as soon as it appears.
export default function EditProfileDialog({ user, onSaved, onClose }) {
  const dialogRef = useRef(null);

  const [form, setForm] = useState({
    name: user.name || "",
    email: user.email || "",
    phone: user.phone || "",
  });
  const [details, setDetails] = useState(() =>
    Object.fromEntries(
      Object.keys(EMPTY_DETAILS).map((field) => [
        field,
        user.details?.[field] || "",
      ])
    )
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function changeDetail(field, value) {
    setDetails((previous) => ({ ...previous, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const data = await requestJson("/api/profile", {
        method: "PATCH",
        body: { ...form, details },
      });

      onSaved(data.user);
    } catch (error) {
      setError(error.message);
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="popup profile-dialog edit-profile-dialog"
      aria-labelledby="edit-profile-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
    >
      <form onSubmit={handleSubmit}>
        <h2 id="edit-profile-title">Edit profile</h2>

        <label htmlFor="profile-name">Name</label>
        <input
          id="profile-name"
          type="text"
          name="name"
          autoComplete="name"
          maxLength={100}
          value={form.name}
          onChange={handleChange}
          required
        />

        <label htmlFor="profile-email">Email</label>
        <input
          id="profile-email"
          type="email"
          name="email"
          autoComplete="email"
          maxLength={150}
          value={form.email}
          onChange={handleChange}
          aria-describedby="profile-email-hint"
          required
        />
        <p id="profile-email-hint" className="profile-hint">
          You use this email to log in.
        </p>

        <label htmlFor="profile-phone">Phone (optional)</label>
        <input
          id="profile-phone"
          type="tel"
          name="phone"
          autoComplete="tel"
          maxLength={20}
          value={form.phone}
          onChange={handleChange}
        />

        <h3>About you</h3>
        <p className="profile-hint">
          After an SOS, anyone with the link in the email can see these details
          for 24 hours. All are optional.
        </p>
        <PersonalFields
          prefix="profile"
          values={details}
          onChange={changeDetail}
        />

        <h3>Medical details</h3>
        <MedicalFields
          prefix="profile"
          values={details}
          onChange={changeDetail}
        />

        {error && <p className="profile-error" role="alert">{error}</p>}

        <div className="profile-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn"
            disabled={saving}
            aria-busy={saving}
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
