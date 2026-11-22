import { NextResponse } from 'next/server';
import { getAdminSession, jsonError, readJson } from '@/lib/server/auth';
import { createProvider, DuplicatePhoneError, listAllProviders, recordAudit } from '@/lib/server/db';
import { clientIp } from '@/lib/server/rateLimit';
import { hashPin, isValidPin } from '@/lib/server/pin';
import { parseProviderInput } from '@/lib/validation';
import { getT } from '@/lib/i18n/server';

export async function GET() {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);
  return NextResponse.json({ providers: await listAllProviders() });
}

// Admin on-field onboarding. The admin confirms consent verbally with the provider.
export async function POST(request: Request) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);

  const { lang, t } = await getT();
  const body = await readJson(request);
  const parsed = parseProviderInput(body, lang);
  if (!parsed.ok) return jsonError(parsed.error, 400);

  // Optional: the admin can set a PIN with the provider on the spot; otherwise use "Reset PIN" later.
  const pin = typeof body.pin === 'string' && body.pin !== '' ? body.pin : undefined;
  if (pin !== undefined && !isValidPin(pin)) return jsonError(t('err.pinWeak'), 400);

  try {
    const provider = await createProvider(parsed.value, {
      status: body.verified === true ? 'verified' : 'pending',
      consent: true,
      pinHash: pin ? await hashPin(pin) : undefined,
    });
    await recordAudit({ actor: 'admin', action: 'provider.create', target: provider.id, detail: provider.status, ip: clientIp(request) });
    return NextResponse.json({ provider }, { status: 201 });
  } catch (err) {
    if (err instanceof DuplicatePhoneError) return jsonError(t('err.duplicatePhone'), 409);
    throw err;
  }
}
