import { NextResponse } from 'next/server';
import { getAdminSession, jsonError, readJson } from '@/lib/server/auth';
import { eraseUser, recordAudit } from '@/lib/server/db';
import { clientIp } from '@/lib/server/rateLimit';

// DPDP erasure request for a villager: needs the typed word ERASE and a reason.
// Name and number are wiped; anonymous ratings/reports stay. Irreversible.
export async function POST(request: Request, ctx: RouteContext<'/api/admin/users/[id]/erase'>) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const { id } = await ctx.params;
  const { confirm, reason } = await readJson(request);
  const why = typeof reason === 'string' ? reason.trim().slice(0, 200) : '';
  if (confirm !== 'ERASE' || why.length < 5) return jsonError('Type ERASE and give a reason (5+ characters).', 400);

  if (!(await eraseUser(id))) return jsonError('not found', 404);
  await recordAudit({ actor: 'admin', action: 'user.erase', target: id, detail: why, ip: clientIp(request) });
  return NextResponse.json({ ok: true });
}
