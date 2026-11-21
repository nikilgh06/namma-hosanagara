import { NextResponse } from 'next/server';
import { sessionCookieOptions, USER_COOKIE } from '@/lib/server/session';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(USER_COOKIE, '', sessionCookieOptions(0));
  return res;
}
