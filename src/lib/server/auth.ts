import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AppUser } from '../types';
import { getUserById } from './db';
import { ADMIN_COOKIE, PROVIDER_COOKIE, Session, USER_COOKIE, verifySessionToken } from './session';

// Route handlers re-check the session themselves; proxy.ts only redirects pages.

export async function getAdminSession(): Promise<Session | null> {
  return verifySessionToken((await cookies()).get(ADMIN_COOKIE)?.value, 'admin');
}

export async function getProviderSession(): Promise<Session | null> {
  return verifySessionToken((await cookies()).get(PROVIDER_COOKIE)?.value, 'provider');
}

// The logged-in villager, or null. Users log in with name + phone (no OTP).
export async function getCurrentUser(): Promise<AppUser | null> {
  const session = verifySessionToken((await cookies()).get(USER_COOKIE)?.value, 'user');
  return session ? getUserById(session.sub) : null;
}

export function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();
    return body && typeof body === 'object' ? body : {};
  } catch {
    return {};
  }
}
