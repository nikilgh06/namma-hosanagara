import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AppUser } from '../types';
import { getUserById } from './db';
import { ADMIN_COOKIE, APPLICANT_COOKIE, PROVIDER_COOKIE, Session, USER_COOKIE, verifySessionToken } from './session';

// Route handlers re-check the session themselves; proxy.ts only redirects pages.

export async function getAdminSession(): Promise<Session | null> {
  return verifySessionToken((await cookies()).get(ADMIN_COOKIE)?.value, 'admin');
}

export async function getProviderSession(): Promise<Session | null> {
  return verifySessionToken((await cookies()).get(PROVIDER_COOKIE)?.value, 'provider');
}

// Phone of someone who logged in as a provider but hasn't registered yet.
export async function getApplicantPhone(): Promise<string | null> {
  return verifySessionToken((await cookies()).get(APPLICANT_COOKIE)?.value, 'applicant')?.sub ?? null;
}

// The logged-in villager, or null. Users log in with name + phone (no OTP).
export async function getCurrentUser(): Promise<AppUser | null> {
  const session = verifySessionToken((await cookies()).get(USER_COOKIE)?.value, 'user');
  const user = session ? await getUserById(session.sub) : null;
  // An erased account's old cookie no longer logs anyone in.
  return user && !user.erased_at ? user : null;
}

export function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

// Request bodies here are small forms; refuse anything bigger than 16 KB so a
// huge payload can't tie up memory. An oversized or invalid body reads as {}.
const MAX_BODY_BYTES = 16 * 1024;

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return {};
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return {};
    const body = JSON.parse(text);
    return body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  } catch {
    return {};
  }
}
