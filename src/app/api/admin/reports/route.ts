import { NextResponse } from 'next/server';
import { getAdminSession, jsonError, readJson } from '@/lib/server/auth';
import { countUsers, listOpenReports, resolveReports } from '@/lib/server/db';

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
  return NextResponse.json({ resolved: await resolveReports(provider_id) });
}
