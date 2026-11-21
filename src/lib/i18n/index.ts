import { MessageKey, messages } from './messages';

export type { MessageKey };
export type Lang = 'kn' | 'en';

// Not HttpOnly: the client-side toggle writes it, the server reads it.
export const LANG_COOKIE = 'nh_lang';
export const DEFAULT_LANG: Lang = 'kn';

export function parseLang(value: string | undefined): Lang {
  return value === 'en' ? 'en' : DEFAULT_LANG;
}

export type Vars = Record<string, string | number>;

// Placeholders without a matching var are left in place (RatePrompt splits on one).
export function t(lang: Lang, key: MessageKey, vars?: Vars): string {
  const text: string = messages[key][lang];
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

type Named<B extends string> = { [K in `${B}_kn` | `${B}_en`]: string };

// pick(lang, taluk, 'name') → taluk.name_en or taluk.name_kn.
export function pick<B extends string>(lang: Lang, obj: Named<B>, base: B): string {
  return obj[`${base}_${lang}` as keyof Named<B>];
}
