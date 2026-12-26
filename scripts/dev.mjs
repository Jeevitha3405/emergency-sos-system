// Starts `next dev`, plus a second https address for phones on the same Wi-Fi.
// Browsers only allow the microphone and GPS on https or localhost.
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";

const args = process.argv.slice(2);
const portFlag = args.findIndex((arg) => arg === "-p" || arg === "--port");
const port = portFlag >= 0 ? Number(args[portFlag + 1]) : 3000;
const httpsPort = 3443;
const KEY = "certificates/key.pem";
const CERT = "certificates/cert.pem";
const secure = existsSync(KEY) && existsSync(CERT);

const next = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "dev", "-p", String(port),
    ...args.filter((_, i) => portFlag < 0 || (i !== portFlag && i !== portFlag + 1))],
  { stdio: "inherit" }
);

next.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => next.kill(signal));
}

function forward(request) {
  return http.request({
    host: "localhost",
    port,
    method: request.method,
    path: request.url,
    headers: {
      ...request.headers,
      "x-forwarded-proto": "https",
      "x-forwarded-for": request.socket.remoteAddress,
    },
  });
}

if (secure) {
  const server = https.createServer(
    { key: readFileSync(KEY), cert: readFileSync(CERT) },
    (request, response) => {
      const upstream = forward(request);

      upstream.on("response", (reply) => {
        response.writeHead(reply.statusCode, reply.headers);
        reply.pipe(response);
      });
      upstream.on("error", () => {
        if (!response.headersSent) response.writeHead(502);
        response.end("The app is still starting. Please refresh.");
      });
      request.pipe(upstream);
    }
  );

  // Next.js needs its development WebSocket for pages to become interactive.
  server.on("upgrade", (request, socket, head) => {
    const upstream = forward(request);

    upstream.on("upgrade", (reply, upstreamSocket, upstreamHead) => {
      const headers = Object.entries(reply.headers)
        .map(([name, value]) => `${name}: ${value}`)
        .join("\r\n");

      socket.write(`HTTP/1.1 101 Switching Protocols\r\n${headers}\r\n\r\n`);
      socket.write(upstreamHead);
      upstreamSocket.write(head);
      upstreamSocket.pipe(socket).pipe(upstreamSocket);
      upstreamSocket.on("error", () => socket.destroy());
    });
    upstream.on("response", () => socket.destroy());
    upstream.on("error", () => socket.destroy());
    socket.on("error", () => upstream.destroy());
    upstream.end();
  });

  server.on("error", (error) => {
    console.error("Secure address not available:", error.message);
  });
  server.listen(httpsPort, () => {
    console.log(`Secure address for phones: port ${httpsPort}`);
  });
}
