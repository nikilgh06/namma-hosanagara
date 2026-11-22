import { NextResponse } from 'next/server';
import { getAdminSession, jsonError } from '@/lib/server/auth';
import { getUserDetail } from '@/lib/server/db';

// Activity of one villager for support questions. Their phone is not included.
export async function GET(_request: Request, ctx: RouteContext<'/api/admin/users/[id]'>) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const detail = await getUserDetail((await ctx.params).id);
  if (!detail) return jsonError('not found', 404);
  return NextResponse.json(detail);
}
