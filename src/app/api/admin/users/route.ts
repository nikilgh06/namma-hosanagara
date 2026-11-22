import { NextResponse } from 'next/server';
import { getAdminSession, jsonError } from '@/lib/server/auth';
import { listUsersForAdmin } from '@/lib/server/db';

// Phone numbers are masked here; admins rarely need a villager's full number.
function mask(phone: string): string {
  return `${phone.slice(0, 2)}••••••${phone.slice(-2)}`;
}

export async function GET() {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const users = (await listUsersForAdmin()).map((u) => ({ ...u, phone: u.erased ? '—' : mask(u.phone) }));
  return NextResponse.json({ users });
}
