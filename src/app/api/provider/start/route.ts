import { NextResponse } from 'next/server';
import { jsonError, readJson } from '@/lib/server/auth';
import { getT } from '@/lib/i18n/server';
import { getProviderAuth } from '@/lib/server/db';
import { issueOtp } from '@/lib/server/otp';
import { clientIp, rateLimit } from '@/lib/server/rateLimit';
import { APPLICANT_COOKIE, createSessionToken, PROVIDER_COOKIE, sessionCookieOptions } from '@/lib/server/session';
import { PROVIDER_LOGIN_MODE } from '@/lib/config';
import { normalizeMobile } from '@/lib/phone';

const PROVIDER_TTL = 30 * 24 * 60 * 60;
const APPLICANT_TTL = 2 * 60 * 60; // time to fill in the registration form

// Step 1 for every provider, new or existing: log in with the phone number.
// Registration is only possible after this, so the admin queue only gets
// requests from numbers that logged in (verified by OTP once that is enabled).
export async function POST(request: Request) {
  const { t } = await getT();
  const { phone: raw } = await readJson(request);
  const phone = typeof raw === 'string' ? normalizeMobile(raw) : null;
  if (!phone) return jsonError(t('err.phone'), 400);
  if (!await rateLimit(`start-ip:${clientIp(request)}`, 30, 15 * 60_000)) return jsonError(t('err.tooMany15'), 429);

  const existing = await getProviderAuth(phone);
  if (existing?.archived) return jsonError(t('err.archived'), 403);

  if (PROVIDER_LOGIN_MODE === 'otp') {
    if (!await rateLimit(`otp-phone:${phone}`, 3, 15 * 60_000)) return jsonError(t('err.tooMany15'), 429);
    const sent = await issueOtp(phone);
    if (!sent.ok) return jsonError(t('err.smsUnavailable'), 503);
    return NextResponse.json({ next: 'otp', devCode: sent.devCode });
  }

  // Existing provider in PIN mode: ask for the PIN.
  if (existing && PROVIDER_LOGIN_MODE === 'pin') return NextResponse.json({ next: 'pin' });

  const res = NextResponse.json({ next: existing ? 'dashboard' : 'register' });
  if (existing) {
    // 'phone' mode (local testing only): no check at all.
    res.cookies.set(PROVIDER_COOKIE, createSessionToken('provider', existing.id, PROVIDER_TTL), sessionCookieOptions(PROVIDER_TTL));
  } else {
    // New number: may now fill in the registration form for this phone only.
    res.cookies.set(APPLICANT_COOKIE, createSessionToken('applicant', phone, APPLICANT_TTL), sessionCookieOptions(APPLICANT_TTL));
  }
  return res;
}
