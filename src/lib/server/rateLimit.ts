// In-memory fixed-window limiter. Good enough for a single server; use a shared
// store (e.g. Supabase/Redis) once there is more than one instance.

interface Bucket {
  count: number;
  resetAt: number;
}

const g = globalThis as unknown as { __nhRateLimit?: Map<string, Bucket> };
const buckets = (g.__nhRateLimit ??= new Map());

// Returns true if the call is allowed.
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

// Only trustworthy behind a proxy that overwrites x-forwarded-for; pair
// security-critical limits with a global bucket.
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
}
