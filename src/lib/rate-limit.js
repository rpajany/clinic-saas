/**
 * Very simple in-memory rate limiter to slow down password guessing.
 * Note: memory is per server instance. It is a first safety net;
 * stronger protection (shared store) is planned for V15.
 */
const buckets = globalThis.__rateBuckets || (globalThis.__rateBuckets = new Map());

export function checkRateLimit(key, { limit, windowMs }) {
  const now = Date.now();

  // Clean old entries now and then so memory does not grow forever.
  if (buckets.size > 2000) {
    for (const [k, b] of buckets) if (b.resetAt < now) buckets.delete(k);
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

// Best guess of the visitor's IP address (works behind most proxies).
export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  return (forwarded ? forwarded.split(",")[0].trim() : "") || "unknown";
}
