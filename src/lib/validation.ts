import { getCategory, getLocation } from './catalog';
import { Lang, t } from './i18n';
import { normalizeMobile } from './phone';

export interface ProviderInput {
  name_kn: string;
  name_en: string;
  primary_phone: string;
  whatsapp_number?: string;
  category_id: string;
  base_location_id: string;
  experience_years?: number;
  short_address_kn?: string;
}

type Result = { ok: true; value: ProviderInput } | { ok: false; error: string };

function str(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

// Shared by self-registration and admin onboarding. Errors are user-facing, in `lang`.
export function parseProviderInput(body: Record<string, unknown>, lang: Lang): Result {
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

  return {
    ok: true,
    value: {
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
