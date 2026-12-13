import { createHash, timingSafeEqual } from 'crypto';
import { NextResponse } from 'next/server';
import { jsonError, readJson } from '@/lib/server/auth';
import { recordAudit } from '@/lib/server/db';
import { getT } from '@/lib/i18n/server';
import { clientIp, rateLimit } from '@/lib/server/rateLimit';
import { ADMIN_COOKIE, createSessionToken, sessionCookieOptions } from '@/lib/server/session';

const SESSION_TTL = 12 * 60 * 60;
// Previously hardcoded/published PINs — never accept these in production.
const PUBLISHED_PINS = new Set(['577418', '998877']);

function digest(s: string): Buffer {
  return createHash('sha256').update(s).digest();
}

export async function POST(request: Request) {
  const { t } = await getT();
  // Per-IP plus a global cap: x-forwarded-for can be spoofed to dodge the per-IP limit.
  const okIp = await rateLimit(`admin-login:${clientIp(request)}`, 5, 15 * 60_000);
  const okGlobal = await rateLimit('admin-login:global', 30, 15 * 60_000);
  if (!okIp || !okGlobal) {
    return jsonError(t('err.tooMany15'), 429);
  }

  const expected = process.env.ADMIN_SECRET_PIN;
  if (!expected) return jsonError('ADMIN_SECRET_PIN is not configured', 503);

  const weak = expected.length < 8 || PUBLISHED_PINS.has(expected);
  if (weak) {
    console.warn('ADMIN_SECRET_PIN is weak or was published; set a new one of 8+ characters.');
    if (process.env.NODE_ENV === 'production') return jsonError('Admin login disabled: weak PIN', 503);
  }

  const { pin } = await readJson(request);
  if (typeof pin !== 'string' || !timingSafeEqual(digest(pin), digest(expected))) {
    await recordAudit({ actor: 'admin', action: 'login.failed', ip: clientIp(request) });
    return jsonError(t('err.adminPin'), 401);
  }
  await recordAudit({ actor: 'admin', action: 'login', ip: clientIp(request) });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, createSessionToken('admin', 'admin', SESSION_TTL), sessionCookieOptions(SESSION_TTL));
  return res;
}
