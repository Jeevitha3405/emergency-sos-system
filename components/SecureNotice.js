"use client";

import { useSyncExternalStore } from "react";

// `npm run dev` offers https on this port (see scripts/dev.mjs).
const DEV_HTTPS_PORT = 3443;

const noChanges = () => () => {};

function getSecureUrl() {
  if (window.isSecureContext) return "";

  const url = new URL(window.location.href);
  url.protocol = "https:";
  url.port =
    process.env.NODE_ENV === "development" ? String(DEV_HTTPS_PORT) : "";
  return url.href;
}

// Browsers give the GPS position only to https pages. This appears when the
// page was opened without https, and opens the same page the secure way.
export default function SecureNotice() {
  const secureUrl = useSyncExternalStore(noChanges, getSecureUrl, () => "");

  if (!secureUrl) return null;

  return (
    <div className="secure-notice" role="alert">
      <p>
        <b>GPS is off because this page was opened without https.</b>
        {process.env.NODE_ENV === "development" &&
          " Your browser may show a warning about this computer. Press Advanced, then Proceed."}
      </p>
      <a className="btn" href={secureUrl}>Turn on GPS</a>
    </div>
  );
}
