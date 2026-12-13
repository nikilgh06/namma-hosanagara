import { NextResponse } from 'next/server';
import { getProviderSession, jsonError } from '@/lib/server/auth';
import { getT } from '@/lib/i18n/server';
import { getProviderById, getProviderStats, recordAudit, updateProvider } from '@/lib/server/db';
import { rateLimit } from '@/lib/server/rateLimit';

// After a rejection the provider fixes their profile and asks for another review.
export async function POST() {
  const session = await getProviderSession();
  if (!session) return jsonError('unauthorized', 401);
  const { t } = await getT();
  const current = await getProviderById(session.sub);
  if (!current || current.archived_at || current.erased_at) return jsonError('not found', 404);
  if (current.status !== 'rejected') return jsonError('invalid', 400);
  if (!await rateLimit(`resubmit:${current.id}`, 1, 24 * 60 * 60_000)) return jsonError(t('err.tooMany'), 429);

  const provider = await updateProvider(current.id, { status: 'pending' });
  await recordAudit({ actor: `provider:${current.id}`, action: 'provider.resubmit', target: current.id, detail: `previous note: ${current.review_note ?? '—'}` });
  return NextResponse.json({ provider, stats: await getProviderStats(current.id) });
}
