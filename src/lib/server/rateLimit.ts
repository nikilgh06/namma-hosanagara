// In-memory fixed-window limiter. Good enough for a single server; use a shared
// store (e.g. Supabase/Redis) once there is more than one instance.

interface Bucket {
  count: number;
  resetAt: number;
}

const g = globalThis as unknown as { __nhRateLimit?: Map<string, Bucket>; __nhRateCalls?: number };
const buckets = (g.__nhRateLimit ??= new Map());

// Spoofed IPs can mint endless keys; sweep expired buckets and hard-cap the map
// so the limiter itself can't exhaust memory.
const SWEEP_EVERY = 1_000;
const MAX_BUCKETS = 50_000;

function sweep(now: number) {
  for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key);
  // Still too many: drop the oldest half, but never the global caps (flooding
  // keys must not reset the admin brute-force limit).
  if (buckets.size > MAX_BUCKETS) {
    for (const key of buckets.keys()) {
      if (buckets.size <= MAX_BUCKETS / 2) break;
      if (!key.endsWith(':global')) buckets.delete(key);
    }
  }
}

// Returns true if the call is allowed.
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  g.__nhRateCalls = ((g.__nhRateCalls ?? 0) + 1) % SWEEP_EVERY;
  if (g.__nhRateCalls === 0 || buckets.size > MAX_BUCKETS) sweep(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

// True if the key has already used up its allowance; does not count a call.
// Pair with rateLimit() after the action succeeds to count only successes.
export function isLimited(key: string, limit: number): boolean {
  const bucket = buckets.get(key);
  return bucket !== undefined && bucket.resetAt > Date.now() && bucket.count >= limit;
}

// Forget a key's count (e.g. unlock a phone after an admin-verified PIN reset).
export function clearLimit(key: string): void {
  buckets.delete(key);
}

// Only trustworthy behind a proxy that overwrites x-forwarded-for; pair
// security-critical limits with a global bucket.
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
}
