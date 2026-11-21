import { NextResponse } from 'next/server';
import { getProviderSession, jsonError, readJson } from '@/lib/server/auth';
import { getProviderById, updateProvider } from '@/lib/server/db';

export async function GET() {
  const session = await getProviderSession();
  if (!session) return jsonError('unauthorized', 401);
  const provider = await getProviderById(session.sub);
  if (!provider) return jsonError('not found', 404);
  return NextResponse.json({ provider });
}

// Providers may only change their own availability; profile edits go via admin.
export async function PATCH(request: Request) {
  const session = await getProviderSession();
  if (!session) return jsonError('unauthorized', 401);

  const { is_available_today } = await readJson(request);
  if (typeof is_available_today !== 'boolean') return jsonError('invalid', 400);

  const provider = await updateProvider(session.sub, { is_available_today });
  if (!provider) return jsonError('not found', 404);
  return NextResponse.json({ provider });
}
