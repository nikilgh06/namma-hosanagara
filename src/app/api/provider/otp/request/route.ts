import { NextResponse } from 'next/server';
import { jsonError, readJson } from '@/lib/server/auth';
import { getT } from '@/lib/i18n/server';
import { getProviderByPhone } from '@/lib/server/db';
import { issueOtp } from '@/lib/server/otp';
import { clientIp, rateLimit } from '@/lib/server/rateLimit';
import { normalizeMobile } from '@/lib/phone';

export async function POST(request: Request) {
  const { t } = await getT();
  const { phone: raw } = await readJson(request);
  const phone = typeof raw === 'string' ? normalizeMobile(raw) : null;
  if (!phone) return jsonError(t('err.phone'), 400);

  const okIp = rateLimit(`otp-ip:${clientIp(request)}`, 10, 15 * 60_000);
  const okPhone = rateLimit(`otp-phone:${phone}`, 3, 15 * 60_000);
  if (!okIp || !okPhone) return jsonError(t('err.tooMany15'), 429);

  // Don't spend SMS on numbers that aren't providers.
  if (!(await getProviderByPhone(phone))) {
    return jsonError(t('err.notRegisteredOtp'), 404);
  }

  const result = await issueOtp(phone);
  if (!result.ok) return jsonError(t('err.smsUnavailable'), 503);
  return NextResponse.json({ ok: true, devCode: result.devCode });
}
