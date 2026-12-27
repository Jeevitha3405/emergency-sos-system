"use client";

import { useEffect, useRef, useState } from "react";
import { requestJson } from "@/lib/request";

// Render this only while editing: it opens as soon as it appears.
export default function EditContactDialog({ contact, onSaved, onClose }) {
  const dialogRef = useRef(null);

  const [form, setForm] = useState({
    contact_name: contact.contact_name || "",
    phone: contact.phone || "",
    email: contact.email || "",
    relationship: contact.relationship || "",
  });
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

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await requestJson(`/api/contacts/${contact.id}`, {
        method: "PATCH",
        body: form,
      });

      onSaved();
    } catch (error) {
      setError(error.message);
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="popup profile-dialog"
      aria-labelledby="edit-contact-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!saving) onClose();
      }}
    >
      <form onSubmit={handleSubmit}>
        <h2 id="edit-contact-title">Edit contact</h2>

        <label htmlFor="contact-name">Name</label>
        <input
          id="contact-name"
          type="text"
          name="contact_name"
          autoComplete="off"
          maxLength={100}
          value={form.contact_name}
          onChange={handleChange}
          required
        />

        <label htmlFor="contact-phone">Phone</label>
        <input
          id="contact-phone"
          type="tel"
          name="phone"
          autoComplete="off"
          maxLength={20}
          value={form.phone}
          onChange={handleChange}
          required
        />

        <label htmlFor="contact-email">Email</label>
        <input
          id="contact-email"
          type="email"
          name="email"
          autoComplete="off"
          maxLength={255}
          value={form.email}
          onChange={handleChange}
          required
        />

        <label htmlFor="contact-relationship">Relationship (optional)</label>
        <input
          id="contact-relationship"
          type="text"
          name="relationship"
          autoComplete="off"
          maxLength={50}
          value={form.relationship}
          onChange={handleChange}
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
