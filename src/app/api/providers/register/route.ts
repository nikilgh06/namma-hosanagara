import { NextResponse } from 'next/server';
import { getApplicantPhone, jsonError, readJson } from '@/lib/server/auth';
import { APPLICANT_COOKIE, createSessionToken, PROVIDER_COOKIE, sessionCookieOptions } from '@/lib/server/session';
import { createProvider, DuplicatePhoneError } from '@/lib/server/db';
import { clientIp, isLimited, rateLimit } from '@/lib/server/rateLimit';
import { parseProviderInput } from '@/lib/validation';
import { getT } from '@/lib/i18n/server';
import { PROVIDER_LOGIN_MODE } from '@/lib/config';
import { hashPin, isValidPin } from '@/lib/server/pin';

const HOUR = 60 * 60_000;
// Mobile networks put many phones behind one IP (CGNAT), so per-IP limits are
// generous: a flood cap on all attempts, and a lower cap on successful sign-ups
// so fixing a typo never uses up the allowance.
const MAX_ATTEMPTS_PER_IP = 30;
const MAX_SIGNUPS_PER_IP = 10;

// Self-registration, only after logging in with the phone (see /api/provider/start).
// The phone comes from that login, not the form. Lands as 'pending'.
export async function POST(request: Request) {
  const { lang, t } = await getT();
  const phone = await getApplicantPhone();
  if (!phone) return jsonError(t('err.loginFirst'), 401);
  const ip = clientIp(request);
  if (!await rateLimit(`register-try:${ip}`, MAX_ATTEMPTS_PER_IP, HOUR) || await isLimited(`register-ok:${ip}`, MAX_SIGNUPS_PER_IP)) {
    return jsonError(t('err.tooMany'), 429);
  }

  const body = await readJson(request);
  if (body.consent !== true) {
    return jsonError(t('err.consent'), 400);
  }

  const parsed = parseProviderInput({ ...body, primary_phone: phone }, lang);
  if (!parsed.ok) return jsonError(parsed.error, 400);
  // In PIN mode the provider chooses their login PIN here.
  if (PROVIDER_LOGIN_MODE === 'pin' && !isValidPin(body.pin)) return jsonError(t('err.pinWeak'), 400);

  try {
    const pinHash = PROVIDER_LOGIN_MODE === 'pin' ? await hashPin(body.pin as string) : undefined;
    const provider = await createProvider(parsed.value, { status: 'pending', consent: true, pinHash });
    await rateLimit(`register-ok:${ip}`, MAX_SIGNUPS_PER_IP, HOUR);
    // Registered: swap the applicant login for a provider login → dashboard shows the status.
    const res = NextResponse.json({ ok: true }, { status: 201 });
    res.cookies.set(APPLICANT_COOKIE, '', sessionCookieOptions(0));
    res.cookies.set(PROVIDER_COOKIE, createSessionToken('provider', provider.id, 30 * 24 * 60 * 60), sessionCookieOptions(30 * 24 * 60 * 60));
    return res;
  } catch (err) {
    if (err instanceof DuplicatePhoneError) {
      return jsonError(t('err.duplicatePhoneLogin'), 409);
    }
    throw err;
  }
}
