import { NextResponse } from 'next/server';
import { getAdminSession, jsonError } from '@/lib/server/auth';
import { listAudit } from '@/lib/server/db';

export async function GET() {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  return NextResponse.json({ entries: await listAudit(200) });
}
