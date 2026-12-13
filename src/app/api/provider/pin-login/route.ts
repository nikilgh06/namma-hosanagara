import { NextResponse } from 'next/server';
import { jsonError, readJson } from '@/lib/server/auth';
import { getT } from '@/lib/i18n/server';
import { getProviderAuth, recordAudit } from '@/lib/server/db';
import { verifyPin } from '@/lib/server/pin';
import { clientIp, isLimited, rateLimit } from '@/lib/server/rateLimit';
import { createSessionToken, PROVIDER_COOKIE, sessionCookieOptions } from '@/lib/server/session';
import { PROVIDER_LOGIN_MODE } from '@/lib/config';
import { normalizeMobile } from '@/lib/phone';

const SESSION_TTL = 30 * 24 * 60 * 60;
const MIN = 60_000;
// A 4-digit PIN has 10,000 values, so failures are capped hard per phone:
// 5 per 15 minutes and 10 per day, plus a per-IP cap.
const FAILS_PER_15MIN = 5;
const FAILS_PER_DAY = 10;

export async function POST(request: Request) {
  const { t } = await getT();
  if (PROVIDER_LOGIN_MODE !== 'pin') return jsonError(t('err.pinDisabled'), 404);

  const { phone: raw, pin } = await readJson(request);
  const phone = typeof raw === 'string' ? normalizeMobile(raw) : null;
  if (!phone) return jsonError(t('err.phone'), 400);

  const ip = clientIp(request);
  if (
    !await rateLimit(`pin-ip:${ip}`, 30, 15 * MIN) ||
    await isLimited(`pin-fail:${phone}`, FAILS_PER_15MIN) ||
    await isLimited(`pin-fail-day:${phone}`, FAILS_PER_DAY)
  ) {
    return jsonError(t('err.tooMany15'), 429);
  }

  const auth = await getProviderAuth(phone);
  const ok = auth !== null && typeof pin === 'string' && (await verifyPin(pin, auth.pin_hash));
  if (!ok) {
    await rateLimit(`pin-fail:${phone}`, FAILS_PER_15MIN, 15 * MIN);
    await rateLimit(`pin-fail-day:${phone}`, FAILS_PER_DAY, 24 * 60 * MIN);
    if (auth) await recordAudit({ actor: 'system', action: 'provider.login_failed', target: auth.id, ip });
    // Unknown number and wrong PIN get the same message; a provider onboarded by
    // the admin without a PIN is told to ask the admin for one.
    return jsonError(auth && !auth.pin_hash ? t('err.noPinSet') : t('err.pinWrong'), 401);
  }
  if (auth.archived) return jsonError(t('err.archived'), 403);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(PROVIDER_COOKIE, createSessionToken('provider', auth.id, SESSION_TTL), sessionCookieOptions(SESSION_TTL));
  return res;
}
