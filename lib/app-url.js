import { createSocket } from "dgram";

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

// The address used in emailed links. "localhost" would only open on this
// computer, so it is replaced by the current network address. A real domain in
// NEXT_PUBLIC_APP_URL is used unchanged.
export async function getAppUrl() {
  if (!process.env.NEXT_PUBLIC_APP_URL) return null;

  const url = new URL(process.env.NEXT_PUBLIC_APP_URL);

  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    url.hostname = (await getNetworkAddress()) || url.hostname;
  }

  return url.href.replace(/\/$/, "");
}
