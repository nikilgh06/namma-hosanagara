import { NextResponse } from 'next/server';
import { jsonError, readJson } from '@/lib/server/auth';
import { getT } from '@/lib/i18n/server';
import { PROVIDER_LOGIN_MODE } from '@/lib/config';
import { getProviderByPhone } from '@/lib/server/db';
import { verifyOtp } from '@/lib/server/otp';
import { APPLICANT_COOKIE, createSessionToken, PROVIDER_COOKIE, sessionCookieOptions } from '@/lib/server/session';
import { normalizeMobile } from '@/lib/phone';

const SESSION_TTL = 30 * 24 * 60 * 60;

export async function POST(request: Request) {
  const { t } = await getT();
  // OTP stays ready but off until an SMS gateway is bought (NEXT_PUBLIC_PROVIDER_LOGIN_MODE=otp).
  if (PROVIDER_LOGIN_MODE !== 'otp') return jsonError(t('err.otpDisabled'), 404);
  const { phone: raw, code } = await readJson(request);
  const phone = typeof raw === 'string' ? normalizeMobile(raw) : null;
  if (!phone || typeof code !== 'string' || !verifyOtp(phone, code.trim())) {
    return jsonError(t('err.otpInvalid'), 401);
  }

  const provider = await getProviderByPhone(phone);
  if (provider?.archived_at) return jsonError(t('err.archived'), 403);
  if (!provider || provider.erased_at) {
    // Verified new number → may register.
    const res = NextResponse.json({ ok: true, next: 'register' });
    res.cookies.set(APPLICANT_COOKIE, createSessionToken('applicant', phone, 2 * 60 * 60), sessionCookieOptions(2 * 60 * 60));
    return res;
  }

  const res = NextResponse.json({ ok: true, next: 'dashboard' });
  res.cookies.set(
    PROVIDER_COOKIE,
    createSessionToken('provider', provider.id, SESSION_TTL),
    sessionCookieOptions(SESSION_TTL),
  );
  return res;
}
