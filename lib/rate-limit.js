// In-memory limits protect the Gemini quota. They reset on restart and are
// kept per server process.
export function createRateLimiter({ windowMs, perClient, overall }) {
  let windowStart = 0;
  let total = 0;
  const clients = new Map();

  return function isRateLimited(request) {
    const client =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      "unknown";
    const now = Date.now();

    if (now - windowStart > windowMs) {
      windowStart = now;
      total = 0;
      clients.clear();
    }

    const count = clients.get(client) || 0;

    if (count >= perClient || total >= overall) return true;

    clients.set(client, count + 1);
    total += 1;
    return false;
  };
}
