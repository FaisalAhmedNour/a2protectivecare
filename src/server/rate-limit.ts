// Small fixed-window rate limiter kept in process memory. Each Passenger/Node process keeps its
// own counters, which is enough to slow down password guessing and form flooding on one host.
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function clientKey(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip') || 'unknown';
}

/** Returns the seconds to wait when the limit is exceeded, otherwise 0 (and counts the hit). */
export function rateLimit(scope: string, key: string, limit: number, windowMs: number) {
  const id = `${scope}:${key}`;
  const time = Date.now();
  const bucket = buckets.get(id);
  if (!bucket || bucket.resetAt <= time) {
    buckets.set(id, { count: 1, resetAt: time + windowMs });
    if (buckets.size > 5000) {
      for (const [k, b] of buckets) if (b.resetAt <= time) buckets.delete(k);
    }
    return 0;
  }
  bucket.count += 1;
  return bucket.count > limit ? Math.ceil((bucket.resetAt - time) / 1000) : 0;
}

export function resetRateLimit(scope: string, key: string) {
  buckets.delete(`${scope}:${key}`);
}
