// Used by screens (browser side) to call our own API and get a simple answer back.
// Returns { ok: true, data } or { ok: false, error }.
export async function sendJson(url, method, body) {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    const result = await response.json();
    if (!result.success) return { ok: false, error: result.error || "Something went wrong.", code: result.code, extra: result };
    return { ok: true, data: result.data };
  } catch {
    return { ok: false, error: "Could not reach the server. Check your connection and try again." };
  }
}
