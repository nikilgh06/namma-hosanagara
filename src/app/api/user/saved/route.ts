import { NextResponse } from 'next/server';
import { getCurrentUser, jsonError, readJson } from '@/lib/server/auth';
import { setSaved } from '@/lib/server/db';

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError('unauthorized', 401);

  const { provider_id, saved } = await readJson(request);
  if (typeof provider_id !== 'string' || typeof saved !== 'boolean') return jsonError('invalid', 400);
  if (!(await setSaved(user.id, provider_id, saved))) return jsonError('not found', 404);
  return NextResponse.json({ ok: true });
}
