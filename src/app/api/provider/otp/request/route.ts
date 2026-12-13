import { NextResponse } from 'next/server';
import { jsonError, readJson } from '@/lib/server/auth';
import { getT } from '@/lib/i18n/server';
import { PROVIDER_LOGIN_MODE } from '@/lib/config';
import { getProviderByPhone } from '@/lib/server/db';
import { issueOtp } from '@/lib/server/otp';
import { clientIp, rateLimit } from '@/lib/server/rateLimit';
import { normalizeMobile } from '@/lib/phone';

export async function POST(request: Request) {
  const { t } = await getT();
  // OTP stays ready but off until an SMS gateway is bought (NEXT_PUBLIC_PROVIDER_LOGIN_MODE=otp).
  if (PROVIDER_LOGIN_MODE !== 'otp') return jsonError(t('err.otpDisabled'), 404);
  const { phone: raw } = await readJson(request);
  const phone = typeof raw === 'string' ? normalizeMobile(raw) : null;
  if (!phone) return jsonError(t('err.phone'), 400);

  // Per phone stays strict (SMS cost); per IP is looser because of shared mobile IPs.
  const okIp = await rateLimit(`otp-ip:${clientIp(request)}`, 30, 15 * 60_000);
  const okPhone = await rateLimit(`otp-phone:${phone}`, 3, 15 * 60_000);
  if (!okIp || !okPhone) return jsonError(t('err.tooMany15'), 429);

  // New numbers get a code too: logging in is step 1 of registering.
  // Per-phone and per-IP limits above keep SMS spend in check.
  if ((await getProviderByPhone(phone))?.archived_at) return jsonError(t('err.archived'), 403);

  const result = await issueOtp(phone);
  if (!result.ok) return jsonError(t('err.smsUnavailable'), 503);
  return NextResponse.json({ ok: true, devCode: result.devCode });
}
