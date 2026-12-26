// fetch() for the browser that always fails with a message worth showing.
// The thrown error also has `status` and `data` when the server answered.
export async function requestJson(url, options = {}) {
  const { body, ...rest } = options;
  let response;

  try {
    response = await fetch(url, {
      ...rest,
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
  } catch {
    throw new Error(
      navigator.onLine
        ? "Could not reach the server. It may be stopped or restarting. (Error code: SERVER_UNREACHABLE)"
        : "You are offline. Check your internet connection. (Error code: OFFLINE)"
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok || !data) {
    const error = new Error(
      data?.message ||
        `The server sent an unexpected answer. (Error code: HTTP ${response.status})`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
