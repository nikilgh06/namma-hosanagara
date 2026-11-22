import { NextResponse } from 'next/server';
import { getAdminSession, jsonError, readJson } from '@/lib/server/auth';
import { countUsers, listOpenReports, recordAudit, resolveReports } from '@/lib/server/db';
import { clientIp } from '@/lib/server/rateLimit';

export async function GET() {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const [reports, users] = await Promise.all([listOpenReports(), countUsers()]);
  return NextResponse.json({ reports, users });
}

// Marks all open reports for a provider as handled (after the admin re-checks the number).
export async function POST(request: Request) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const { provider_id } = await readJson(request);
  if (typeof provider_id !== 'string') return jsonError('invalid', 400);
  const resolved = await resolveReports(provider_id);
  await recordAudit({ actor: 'admin', action: 'reports.resolve', target: provider_id, detail: `${resolved}`, ip: clientIp(request) });
  return NextResponse.json({ resolved });
}
