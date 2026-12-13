import { NextResponse } from 'next/server';
import { jsonError, readJson } from '@/lib/server/auth';
import { getT } from '@/lib/i18n/server';
import { upsertUser } from '@/lib/server/db';
import { clientIp, rateLimit } from '@/lib/server/rateLimit';
import { createSessionToken, sessionCookieOptions, USER_COOKIE } from '@/lib/server/session';
import { normalizeMobile } from '@/lib/phone';

const SESSION_TTL = 180 * 24 * 60 * 60;

// Villager login: name + phone, no OTP (product decision — keep it frictionless).
// The number is not verified, so never treat it as proof of identity.
export async function POST(request: Request) {
  const { t } = await getT();
  // Generous per IP: many villagers share one mobile-network IP (CGNAT).
  if (!await rateLimit(`user-login:${clientIp(request)}`, 60, 60 * 60_000)) {
    return jsonError(t('err.tooMany'), 429);
  }

  const body = await readJson(request);
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  if (name.length < 2) return jsonError(t('err.userName'), 400);
  const phone = typeof body.phone === 'string' ? normalizeMobile(body.phone) : null;
  if (!phone) return jsonError(t('err.phone'), 400);

  const user = await upsertUser(name, phone);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(USER_COOKIE, createSessionToken('user', user.id, SESSION_TTL), sessionCookieOptions(SESSION_TTL));
  return res;
}
