import { NextResponse } from 'next/server';
import { storeHealth } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

// For an uptime monitor: 200 when the store is readable, 503 otherwise.
// Deliberately reveals nothing beyond up/down.
export async function GET() {
  try {
    await storeHealth();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('health check failed', err);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
