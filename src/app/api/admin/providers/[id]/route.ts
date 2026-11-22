import { NextResponse } from 'next/server';
import { getAdminSession, jsonError, readJson } from '@/lib/server/auth';
import { diffFields, getProviderById, getProviderDetail, ProviderPatch, recordAudit, setProviderArchived, updateProvider } from '@/lib/server/db';
import { clientIp } from '@/lib/server/rateLimit';
import { ProviderStatus } from '@/lib/types';

const STATUSES: ProviderStatus[] = ['pending', 'verified', 'rejected'];
const AUDITED = ['status', 'review_note', 'is_available_today', 'busy_until', 'archived_at'];

// Full record + leads, ratings, complaints and change history for the admin.
export async function GET(_request: Request, ctx: RouteContext<'/api/admin/providers/[id]'>) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const detail = await getProviderDetail((await ctx.params).id);
  if (!detail) return jsonError('not found', 404);
  return NextResponse.json(detail);
}

// No DELETE: providers are archived (restorable) so history is never lost.
// Erasing personal details on request is a separate, deliberate action (./erase).
export async function PATCH(request: Request, ctx: RouteContext<'/api/admin/providers/[id]'>) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const { id } = await ctx.params;
  const before = await getProviderById(id);
  if (!before || before.erased_at) return jsonError('not found', 404);
  const body = await readJson(request);

  let provider = before;
  if (typeof body.archived === 'boolean') {
    provider = (await setProviderArchived(id, body.archived)) ?? before;
  }

  const patch: ProviderPatch = {};
  if (STATUSES.includes(body.status as ProviderStatus)) patch.status = body.status as ProviderStatus;
  // A rejection carries a short reason the provider will see.
  if (patch.status === 'rejected' && typeof body.review_note === 'string') patch.review_note = body.review_note.trim().slice(0, 200) || undefined;
  if (typeof body.is_available_today === 'boolean') patch.is_available_today = body.is_available_today;
  if (Object.keys(patch).length > 0) provider = (await updateProvider(id, patch)) ?? provider;

  const changes = diffFields(before, provider, AUDITED);
  if (changes) {
    const action = typeof body.archived === 'boolean' ? (body.archived ? 'provider.archive' : 'provider.restore') : 'provider.update';
    await recordAudit({ actor: 'admin', action, target: id, detail: changes, ip: clientIp(request) });
  }
  return NextResponse.json({ provider });
}
