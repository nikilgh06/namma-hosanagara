import { NextResponse } from 'next/server';
import { getAdminSession, jsonError, readJson } from '@/lib/server/auth';
import { createProvider, DuplicatePhoneError, listAllProviders } from '@/lib/server/db';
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

  try {
    const provider = await createProvider(parsed.value, {
      status: body.verified === true ? 'verified' : 'pending',
      consent: true,
    });
    return NextResponse.json({ provider }, { status: 201 });
  } catch (err) {
    if (err instanceof DuplicatePhoneError) return jsonError(t('err.duplicatePhone'), 409);
    throw err;
  }
}
