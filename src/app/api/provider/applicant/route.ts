import { NextResponse } from 'next/server';
import { getApplicantPhone, jsonError } from '@/lib/server/auth';

// The registration form shows (and locks) the phone that logged in.
export async function GET() {
  const phone = await getApplicantPhone();
  if (!phone) return jsonError('unauthorized', 401);
  return NextResponse.json({ phone });
}
