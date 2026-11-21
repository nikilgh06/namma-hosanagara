import { NextResponse } from 'next/server';
import { PROVIDER_COOKIE, sessionCookieOptions } from '@/lib/server/session';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(PROVIDER_COOKIE, '', sessionCookieOptions(0));
  return res;
}
