import { NextResponse } from 'next/server';
import { jsonError, readJson } from '@/lib/server/auth';
import { createProvider, DuplicatePhoneError } from '@/lib/server/db';
import { clientIp, rateLimit } from '@/lib/server/rateLimit';
import { parseProviderInput } from '@/lib/validation';
import { getT } from '@/lib/i18n/server';

// Public self-registration. Lands as 'pending'; an admin calls to verify.
export async function POST(request: Request) {
  const { lang, t } = await getT();
  if (!rateLimit(`register:${clientIp(request)}`, 5, 60 * 60_000)) {
    return jsonError(t('err.tooMany'), 429);
  }

  const body = await readJson(request);
  if (body.consent !== true) {
    return jsonError(t('err.consent'), 400);
  }

  const parsed = parseProviderInput(body, lang);
  if (!parsed.ok) return jsonError(parsed.error, 400);

  try {
    await createProvider(parsed.value, { status: 'pending', consent: true });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    if (err instanceof DuplicatePhoneError) {
      return jsonError(t('err.duplicatePhoneLogin'), 409);
    }
    throw err;
  }
}
