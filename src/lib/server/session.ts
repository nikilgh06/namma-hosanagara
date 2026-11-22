import { createHmac, timingSafeEqual } from 'crypto';

// 'applicant' = a logged-in phone that has not registered as a provider yet.
export type SessionRole = 'admin' | 'provider' | 'user' | 'applicant';

export interface Session {
  role: SessionRole;
  sub: string; // 'admin', provider id, user id, or (applicant) the phone number
  exp: number; // unix seconds
}

export const ADMIN_COOKIE = 'namma_admin_session';
export const PROVIDER_COOKIE = 'namma_provider_session';
export const USER_COOKIE = 'namma_user_session';
export const APPLICANT_COOKIE = 'namma_applicant_session';

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error('SESSION_SECRET must be set to a random string of at least 32 characters');
  }
  return s;
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function createSessionToken(role: SessionRole, sub: string, ttlSeconds: number): string {
  const session: Session = { role, sub, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined, role: SessionRole): Session | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;

  let expected: Buffer;
  try {
    expected = Buffer.from(sign(payload));
  } catch (err) {
    console.error(err);
    return null;
  }
  const given = Buffer.from(sig);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Session;
    if (session.role !== role || session.exp < Date.now() / 1000) return null;
    return session;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    // 'lax' so a provider opening the app from a WhatsApp link stays logged in,
    // while cross-site POSTs (CSRF) still don't carry the cookie.
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}
