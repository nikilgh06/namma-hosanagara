import { getCurrentUser } from '@/lib/server/auth';
import { recordContact } from '@/lib/server/db';
import { clientIp, rateLimit } from '@/lib/server/rateLimit';
import { ContactChannel } from '@/lib/types';

// Fired (via sendBeacon) when a user taps Call or WhatsApp on a provider.
// Lead counts will later back per-service commission, so cap repeat taps;
// the user's history (recent calls, rate-after-call) is always recorded.
export async function POST(request: Request, ctx: RouteContext<'/api/providers/[id]/contact'>) {
  const { id } = await ctx.params;
  const channel: ContactChannel =
    new URL(request.url).searchParams.get('channel') === 'whatsapp' ? 'whatsapp' : 'call';
  const user = await getCurrentUser();
  const countLead = await rateLimit(`contact:${user?.id ?? clientIp(request)}:${id}`, 3, 60 * 60_000);
  await recordContact(id, { userId: user?.id, channel, countLead });
  return new Response(null, { status: 204 });
}
