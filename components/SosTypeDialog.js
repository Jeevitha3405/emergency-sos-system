"use client";

import { useEffect, useRef } from "react";
import { EMERGENCY_TYPES } from "@/lib/emergency-types";

// Render this only while choosing: it opens as soon as it appears.
export default function SosTypeDialog({ onSelect, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="popup sos-type-dialog"
      aria-labelledby="sos-type-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="sos-type-title">What is the emergency?</h2>
      <p>Your alert is sent as soon as you choose.</p>

      <div className="sos-type-list">
        {EMERGENCY_TYPES.map((type) => (
          <button key={type.id} onClick={() => onSelect(type.id)}>
            {type.label}
          </button>
        ))}
      </div>

      <button className="btn btn-secondary sos-type-cancel" onClick={onClose}>
        Cancel, do not send
      </button>
    </dialog>
  );
}
