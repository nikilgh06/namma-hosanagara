import { NextResponse } from 'next/server';
import { getAdminSession, jsonError, readJson } from '@/lib/server/auth';
import { eraseProvider, recordAudit } from '@/lib/server/db';
import { clientIp } from '@/lib/server/rateLimit';

// DPDP erasure request for a provider. Only for archived providers, needs the
// typed word ERASE and a reason, and is irreversible; the reason goes in the audit log.
export async function POST(request: Request, ctx: RouteContext<'/api/admin/providers/[id]/erase'>) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const { id } = await ctx.params;
  const { confirm, reason } = await readJson(request);
  const why = typeof reason === 'string' ? reason.trim().slice(0, 200) : '';
  if (confirm !== 'ERASE' || why.length < 5) return jsonError('Type ERASE and give a reason (5+ characters).', 400);

  const result = await eraseProvider(id);
  if (result === 'not_found') return jsonError('not found', 404);
  if (result === 'not_archived') return jsonError('Archive the provider first.', 409);
  await recordAudit({ actor: 'admin', action: 'provider.erase', target: id, detail: why, ip: clientIp(request) });
  return NextResponse.json({ ok: true });
}
