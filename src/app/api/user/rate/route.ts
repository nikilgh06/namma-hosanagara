import { NextResponse } from 'next/server';
import { getCurrentUser, jsonError, readJson } from '@/lib/server/auth';
import { rateProvider } from '@/lib/server/db';
import { RatingVote } from '@/lib/types';

const VOTES: RatingVote[] = ['up', 'down', 'skip'];

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError('unauthorized', 401);

  const { provider_id, vote } = await readJson(request);
  if (typeof provider_id !== 'string' || !VOTES.includes(vote as RatingVote)) return jsonError('invalid', 400);
  if (!(await rateProvider(user.id, provider_id, vote as RatingVote))) return jsonError('not found', 404);
  return NextResponse.json({ ok: true });
}
