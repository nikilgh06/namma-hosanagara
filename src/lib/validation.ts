import { CATEGORIES, LOCATIONS, getCategory, getLocation } from './catalog';
import { Lang, t } from './i18n';
import { GeoPoint } from './types';
import { normalizeMobile } from './phone';

// Fields a provider may also edit later from the dashboard.
export interface ProfileInput {
  description_kn?: string;
  extra_category_ids: string[];
  serves_entire_taluk: boolean;
  service_village_ids: string[];
  charges_note?: string;
  team_size?: number;
  location?: GeoPoint | null; // null clears a saved location
  show_on_map: boolean;
}

// Rough box around Karnataka: rejects junk and 0,0 from a failed GPS fix.
export function parseGeoPoint(v: unknown): GeoPoint | null | undefined {
  if (v === null) return null;
  if (!v || typeof v !== 'object') return undefined;
  const { lat, lng, accuracy_m } = v as Record<string, unknown>;
  if (typeof lat !== 'number' || typeof lng !== 'number') return undefined;
  if (lat < 11.5 || lat > 18.5 || lng < 74 || lng > 78.6) return undefined;
  const acc = typeof accuracy_m === 'number' && accuracy_m > 0 ? Math.round(accuracy_m) : undefined;
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6, accuracy_m: acc, captured_at: new Date().toISOString() };
}

export interface ProviderInput extends ProfileInput {
  name_kn: string;
  name_en: string;
  primary_phone: string;
  whatsapp_number?: string;
  category_id: string;
  base_location_id: string;
  experience_years?: number;
  short_address_kn?: string;
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const MAX_EXTRA_CATEGORIES = 2;
const MAX_SERVICE_VILLAGES = 15;

function idList(v: unknown): string[] {
  return Array.isArray(v) ? Array.from(new Set(v.filter((x): x is string => typeof x === 'string'))) : [];
}

// Validates the editable profile against the provider's main category and base village.
export function parseProfileInput(
  body: Record<string, unknown>,
  lang: Lang,
  ctx: { category_id: string; base_location_id: string },
): Result<ProfileInput> {
  const extra = idList(body.extra_category_ids).filter((id) => id !== ctx.category_id);
  if (extra.length > MAX_EXTRA_CATEGORIES || !extra.every((id) => CATEGORIES.some((c) => c.id === id))) {
    return { ok: false, error: t(lang, 'err.extraCategories') };
  }

  const base = getLocation(ctx.base_location_id);
  const villages = idList(body.service_village_ids).filter((id) => id !== ctx.base_location_id);
  const sameTaluk = (id: string) => LOCATIONS.some((l) => l.id === id && l.taluk_name_en === base?.taluk_name_en);
  if (villages.length > MAX_SERVICE_VILLAGES || !villages.every(sameTaluk)) {
    return { ok: false, error: t(lang, 'err.serviceVillages') };
  }

  let team_size: number | undefined;
  if (body.team_size !== undefined && body.team_size !== '' && body.team_size !== null) {
    const n = Number(body.team_size);
    if (!Number.isInteger(n) || n < 1 || n > 100) return { ok: false, error: t(lang, 'err.teamSize') };
    team_size = n;
  }

  let location: GeoPoint | null | undefined;
  if (body.location !== undefined) {
    location = parseGeoPoint(body.location);
    if (location === undefined) return { ok: false, error: t(lang, 'err.location') };
    if (location?.accuracy_m !== undefined && location.accuracy_m > 2000) return { ok: false, error: t(lang, 'err.location') };
  }

  const serves_entire_taluk = body.serves_entire_taluk === true;
  return {
    ok: true,
    value: {
      description_kn: str(body.description_kn, 300) || undefined,
      extra_category_ids: extra,
      serves_entire_taluk,
      service_village_ids: serves_entire_taluk ? [] : villages,
      charges_note: str(body.charges_note, 80) || undefined,
      team_size,
      location,
      // Without a location there is nothing to show; the store re-checks after merging.
      show_on_map: body.show_on_map === true && location !== null,
    },
  };
}

function str(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

// Shared by self-registration and admin onboarding. Errors are user-facing, in `lang`.
export function parseProviderInput(body: Record<string, unknown>, lang: Lang): Result<ProviderInput> {
  const name_kn = str(body.name_kn, 150);
  if (name_kn.length < 2) return { ok: false, error: t(lang, 'err.name') };

  const primary_phone = normalizeMobile(str(body.primary_phone, 20));
  if (!primary_phone) return { ok: false, error: t(lang, 'err.phone') };

  const rawWhatsapp = str(body.whatsapp_number, 20);
  const whatsapp_number = rawWhatsapp ? normalizeMobile(rawWhatsapp) : primary_phone;
  if (!whatsapp_number) return { ok: false, error: t(lang, 'err.whatsapp') };

  const category_id = str(body.category_id, 40);
  if (!getCategory(category_id)) return { ok: false, error: t(lang, 'err.category') };

  const base_location_id = str(body.base_location_id, 40);
  if (!getLocation(base_location_id)) return { ok: false, error: t(lang, 'err.village') };

  let experience_years: number | undefined;
  if (body.experience_years !== undefined && body.experience_years !== '') {
    const n = Number(body.experience_years);
    if (!Number.isInteger(n) || n < 0 || n > 60) {
      return { ok: false, error: t(lang, 'err.experience') };
    }
    experience_years = n;
  }

  const profile = parseProfileInput(body, lang, { category_id, base_location_id });
  if (!profile.ok) return profile;

  return {
    ok: true,
    value: {
      ...profile.value,
      name_kn,
      name_en: str(body.name_en, 150) || name_kn,
      primary_phone,
      whatsapp_number,
      category_id,
      base_location_id,
      experience_years,
      short_address_kn: str(body.short_address_kn, 255) || undefined,
    },
  };
}
