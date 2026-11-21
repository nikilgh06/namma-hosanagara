import { NextResponse } from 'next/server';
import { jsonError, readJson } from '@/lib/server/auth';
import { getT } from '@/lib/i18n/server';
import { getProviderByPhone } from '@/lib/server/db';
import { verifyOtp } from '@/lib/server/otp';
import { createSessionToken, PROVIDER_COOKIE, sessionCookieOptions } from '@/lib/server/session';
import { normalizeMobile } from '@/lib/phone';

const SESSION_TTL = 30 * 24 * 60 * 60;

export async function POST(request: Request) {
  const { t } = await getT();
  const { phone: raw, code } = await readJson(request);
  const phone = typeof raw === 'string' ? normalizeMobile(raw) : null;
  if (!phone || typeof code !== 'string' || !verifyOtp(phone, code.trim())) {
    return jsonError(t('err.otpInvalid'), 401);
  }

  const provider = await getProviderByPhone(phone);
  if (!provider) return jsonError(t('err.notRegistered'), 404);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(
    PROVIDER_COOKIE,
    createSessionToken('provider', provider.id, SESSION_TTL),
    sessionCookieOptions(SESSION_TTL),
  );
  return res;
}
