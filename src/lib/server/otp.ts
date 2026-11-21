import { createHash, randomInt, timingSafeEqual } from 'crypto';

const OTP_TTL_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;

interface PendingOtp {
  hash: Buffer;
  expiresAt: number;
  attempts: number;
}

// Shared across route bundles (request and verify are separate routes).
const g = globalThis as unknown as { __nhOtp?: Map<string, PendingOtp> };
const pending = (g.__nhOtp ??= new Map());

function hash(phone: string, code: string): Buffer {
  return createHash('sha256').update(`${phone}:${code}`).digest();
}

export type IssueResult = { ok: true; devCode?: string } | { ok: false; reason: 'sms_unavailable' };

export async function issueOtp(phone: string): Promise<IssueResult> {
  const code = randomInt(100000, 1000000).toString();
  pending.set(phone, { hash: hash(phone, code), expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 });

  if (process.env.NODE_ENV !== 'production') {
    console.info(`[dev OTP] +91 ${phone}: ${code}`);
    return { ok: true, devCode: code };
  }

  // TODO: integrate a DLT-registered SMS gateway (e.g. MSG91) or Supabase phone auth.
  pending.delete(phone);
  return { ok: false, reason: 'sms_unavailable' };
}

export function verifyOtp(phone: string, code: string): boolean {
  const entry = pending.get(phone);
  if (!entry || entry.expiresAt < Date.now()) {
    pending.delete(phone);
    return false;
  }
  entry.attempts += 1;
  if (entry.attempts > MAX_ATTEMPTS) {
    pending.delete(phone);
    return false;
  }
  if (!timingSafeEqual(entry.hash, hash(phone, code))) return false;
  pending.delete(phone);
  return true;
}
