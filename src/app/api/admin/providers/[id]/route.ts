import { NextResponse } from 'next/server';
import { getAdminSession, jsonError, readJson } from '@/lib/server/auth';
import { deleteProvider, ProviderPatch, updateProvider } from '@/lib/server/db';
import { ProviderStatus } from '@/lib/types';

const STATUSES: ProviderStatus[] = ['pending', 'verified', 'rejected'];

export async function PATCH(request: Request, ctx: RouteContext<'/api/admin/providers/[id]'>) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const { id } = await ctx.params;
  const body = await readJson(request);

  const patch: ProviderPatch = {};
  if (STATUSES.includes(body.status as ProviderStatus)) patch.status = body.status as ProviderStatus;
  if (typeof body.is_available_today === 'boolean') patch.is_available_today = body.is_available_today;

  const provider = await updateProvider(id, patch);
  if (!provider) return jsonError('not found', 404);
  return NextResponse.json({ provider });
}

export async function DELETE(_request: Request, ctx: RouteContext<'/api/admin/providers/[id]'>) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const { id } = await ctx.params;
  if (!(await deleteProvider(id))) return jsonError('not found', 404);
  return NextResponse.json({ ok: true });
}
