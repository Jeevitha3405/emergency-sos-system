import RespondView from "@/components/RespondView";
import { getIncident, toPublicIncident } from "@/lib/incident";

export const metadata = {
  title: "Someone needs your help | Emergency SOS",
  robots: { index: false },
  referrer: "no-referrer",
};

// The chat shrinks to fit above the phone keyboard instead of being covered.
export const viewport = {
  interactiveWidget: "resizes-content",
};

// The details are loaded on the server so that a contact sees them at once,
// even on a slow phone. The browser then keeps the location up to date.
export default async function RespondPage({ params }) {
  const { token } = await params;
  let incident = null;

  try {
    incident = toPublicIncident(await getIncident(token));
  } catch (error) {
    // The browser tries again and shows the error if it continues.
    console.error("SOS page error:", error);
  }

  return <RespondView token={token} initialIncident={incident} />;
}
