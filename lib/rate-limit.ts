// In-memory per-IP rate limiter. Resets on cold start / redeploy — a known,
// accepted limitation for the current single-instance deployment. Revisit if
// the app moves to persisted audits with real traffic (a durable store like
// Upstash Redis would be the natural upgrade).

const buckets = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(
  ip: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const bucket = buckets.get(ip);

  if (!bucket || now >= bucket.resetAt) {
    buckets.set(ip, { count: 1, resetAt: now + windowMs });
    return false;
  }

  if (bucket.count >= maxRequests) {
    return true;
  }

  bucket.count += 1;
  return false;
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
