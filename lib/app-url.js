import { createSocket } from "dgram";
import { isIP } from "net";

// This computer's address on the local network, or null when offline.
// "Connecting" a UDP socket only picks the network card; nothing is sent.
function getNetworkAddress() {
  return new Promise((resolve) => {
    const socket = createSocket("udp4");

    const finish = (address) => {
      socket.close();
      resolve(address && address !== "0.0.0.0" ? address : null);
    };

    socket.once("error", () => finish(null));
    socket.connect(53, "8.8.8.8", () => finish(socket.address().address));
  });
}

function parseUrl(value) {
  if (!value) return null;

  try {
    return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
}

// True for a real domain such as example.com; false for localhost and IPs.
function hasDomain(url) {
  return Boolean(
    url &&
      url.hostname.includes(".") &&
      !isIP(url.hostname) &&
      !url.hostname.endsWith(".local")
  );
}

// The domain the visitor opened the site on, as reported by the host.
function getRequestUrl(request) {
  const first = (name) => request.headers.get(name)?.split(",")[0].trim();
  const host = first("x-forwarded-host") || first("host");

  return host
    ? parseUrl(`${first("x-forwarded-proto") || "https"}://${host}`)
    : null;
}

// The address used in emailed links. A hosted site always uses its domain:
// NEXT_PUBLIC_APP_URL first, then the one Vercel gives, then the one the
// visitor used. Only a local run uses the network address, because
// "localhost" would not open on another device.
export async function getAppUrl(request) {
  const configured = parseUrl(process.env.NEXT_PUBLIC_APP_URL);

  const hosted = [
    configured,
    parseUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL),
    getRequestUrl(request)
  ].find(hasDomain);

  if (hosted) return hosted.origin;
  if (!configured) return null;

  if (configured.hostname === "localhost" || configured.hostname === "127.0.0.1") {
    configured.hostname = (await getNetworkAddress()) || configured.hostname;
  }

  return configured.origin;
}
