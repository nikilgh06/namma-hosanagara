import { NextResponse } from 'next/server';
import { getAdminSession, jsonError } from '@/lib/server/auth';
import { getProviderById, recordAudit, setProviderPin } from '@/lib/server/db';
import { hashPin, randomPin } from '@/lib/server/pin';
import { clearLimit, clientIp } from '@/lib/server/rateLimit';

// Forgotten PIN: the admin calls the provider, then reads out this new PIN.
// It is returned once and stored only as a hash.
export async function POST(request: Request, ctx: RouteContext<'/api/admin/providers/[id]/reset-pin'>) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  const { id } = await ctx.params;
  const pin = randomPin();
  if (!(await setProviderPin(id, await hashPin(pin)))) return jsonError('not found', 404);
  // The admin has just verified the provider by phone, so lift any lockout.
  const provider = await getProviderById(id);
  if (provider?.primary_phone) {
    await clearLimit(`pin-fail:${provider.primary_phone}`);
    await clearLimit(`pin-fail-day:${provider.primary_phone}`);
  }
  await recordAudit({ actor: 'admin', action: 'provider.pin_reset', target: id, ip: clientIp(request) });
  return NextResponse.json({ pin });
}
