import { NextResponse } from 'next/server';
import { getProviderSession, jsonError, readJson } from '@/lib/server/auth';
import { diffFields, getProviderById, getProviderStats, ProviderPatch, recordAudit, todayIST, updateProvider } from '@/lib/server/db';
import { getT } from '@/lib/i18n/server';
import { parseProfileInput, ProfileInput } from '@/lib/validation';

const MAX_BUSY_DAYS = 60;

export async function GET() {
  const session = await getProviderSession();
  if (!session) return jsonError('unauthorized', 401);
  const provider = await getProviderById(session.sub);
  if (!provider || provider.archived_at || provider.erased_at) return jsonError('not found', 404);
  return NextResponse.json({ provider, stats: await getProviderStats(provider.id) });
}

// Providers change their availability and their profile details. Name, phone,
// category and village identify them, so those still go through the admin.
export async function PATCH(request: Request) {
  const session = await getProviderSession();
  if (!session) return jsonError('unauthorized', 401);
  const current = await getProviderById(session.sub);
  if (!current || current.archived_at || current.erased_at) return jsonError('not found', 404);

  const { lang, t } = await getT();
  const body = await readJson(request);
  const patch: ProviderPatch = {};

  if (typeof body.is_available_today === 'boolean') patch.is_available_today = body.is_available_today;

  if (body.busy_until === null) patch.busy_until = null;
  else if (typeof body.busy_until === 'string') {
    const today = todayIST();
    const max = new Date(Date.parse(today) + MAX_BUSY_DAYS * 864e5).toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.busy_until) || body.busy_until < today || body.busy_until > max) {
      return jsonError(t('err.busyDate'), 400);
    }
    patch.busy_until = body.busy_until;
  }

  if (body.profile && typeof body.profile === 'object') {
    const raw = body.profile as Record<string, unknown>;
    const parsed = parseProfileInput(raw, lang, current);
    if (!parsed.ok) return jsonError(parsed.error, 400);
    // Only the fields that were sent change; unknown keys (name, phone…) are ignored.
    const sent = Object.fromEntries(Object.entries(parsed.value).filter(([k]) => k in raw)) as Partial<ProfileInput>;
    if (sent.serves_entire_taluk) sent.service_village_ids = [];
    if (Object.keys(sent).length > 0) patch.profile = sent;
  }

  if (Object.keys(patch).length === 0) return jsonError('invalid', 400);

  const provider = await updateProvider(session.sub, patch);
  if (!provider) return jsonError('not found', 404);
  const changes = diffFields(current, provider, [
    'is_available_today', 'busy_until', 'description_kn', 'extra_category_ids', 'serves_entire_taluk',
    'service_village_ids', 'charges_note', 'team_size', 'location', 'show_on_map',
  ]);
  if (changes) {
    await recordAudit({ actor: `provider:${provider.id}`, action: patch.profile ? 'profile.update' : 'availability.update', target: provider.id, detail: changes });
  }
  return NextResponse.json({ provider, stats: await getProviderStats(provider.id) });
}
