import { NextResponse } from 'next/server';
import { getCurrentUser, jsonError, readJson } from '@/lib/server/auth';
import { createReport } from '@/lib/server/db';
import { clientIp, rateLimit } from '@/lib/server/rateLimit';
import { ReportReason } from '@/lib/types';

const REASONS: ReportReason[] = ['wrong_number', 'not_reachable', 'other'];

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError('unauthorized', 401);
  if (!await rateLimit(`report:${user.id}:${clientIp(request)}`, 10, 60 * 60_000)) return jsonError('too many', 429);

  const { provider_id, reason } = await readJson(request);
  if (typeof provider_id !== 'string' || !REASONS.includes(reason as ReportReason)) return jsonError('invalid', 400);
  if (!(await createReport(user.id, provider_id, reason as ReportReason))) return jsonError('not found', 404);
  return NextResponse.json({ ok: true });
}
