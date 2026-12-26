"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="live-page">
      <section className="live-card">
        <h1>This page stopped working</h1>
        <p className="error-text" role="alert">
          {error?.message || "Unknown error"}
          {error?.digest && `\n(Error code: ${error.digest})`}
        </p>
        <button className="btn" onClick={() => retry()}>Try again</button>
        <p className="tracking-note">In an emergency, call 112.</p>
      </section>
    </main>
  );
}
