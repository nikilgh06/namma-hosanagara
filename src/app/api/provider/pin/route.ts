import { NextResponse } from 'next/server';
import { getProviderSession, jsonError, readJson } from '@/lib/server/auth';
import { getT } from '@/lib/i18n/server';
import { getProviderById, getProviderAuth, recordAudit, setProviderPin } from '@/lib/server/db';
import { hashPin, isValidPin, verifyPin } from '@/lib/server/pin';
import { rateLimit } from '@/lib/server/rateLimit';

// Provider changes their own PIN (needs the current one).
export async function POST(request: Request) {
  const session = await getProviderSession();
  if (!session) return jsonError('unauthorized', 401);
  const { t } = await getT();
  if (!await rateLimit(`pin-change:${session.sub}`, 5, 15 * 60_000)) return jsonError(t('err.tooMany15'), 429);

  const provider = await getProviderById(session.sub);
  if (!provider) return jsonError('not found', 404);
  const { current, next } = await readJson(request);
  const auth = await getProviderAuth(provider.primary_phone);
  if (auth?.pin_hash && !(typeof current === 'string' && (await verifyPin(current, auth.pin_hash)))) {
    return jsonError(t('err.pinWrong'), 401);
  }
  if (!isValidPin(next)) return jsonError(t('err.pinWeak'), 400);

  await setProviderPin(provider.id, await hashPin(next));
  await recordAudit({ actor: `provider:${provider.id}`, action: 'provider.pin_change', target: provider.id });
  return NextResponse.json({ ok: true });
}
