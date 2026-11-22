import { CATEGORIES, CATEGORY_KEYWORDS, LOCATIONS } from './catalog';
import { ProviderRecord, ServiceProvider } from './types';

type Coverage = Pick<ProviderRecord, 'category_id' | 'extra_category_ids' | 'base_location_id' | 'serves_entire_taluk' | 'service_village_ids'>;

// A provider is listed under its main service and up to 2 extra ones.
export function offersCategory(p: Coverage, categoryId: string): boolean {
  return p.category_id === categoryId || (p.extra_category_ids ?? []).includes(categoryId);
}

// Their own village, the villages they listed, or every village if they serve the whole taluk.
export function servesVillage(p: Coverage, locationId: string): boolean {
  if (p.base_location_id === locationId || (p.service_village_ids ?? []).includes(locationId)) return true;
  if (!p.serves_entire_taluk) return false;
  const base = LOCATIONS.find((l) => l.id === p.base_location_id);
  return LOCATIONS.some((l) => l.id === locationId && l.taluk_name_en === base?.taluk_name_en);
}

// Lowercase and drop zero-width joiners so "ಸಬ್‌ಮರ್ಸಿಬಲ್" matches "ಸಬ್ಮರ್ಸಿಬಲ್".
export function normalize(s: string): string {
  return s.toLowerCase().replace(/[‌‍]/g, '').trim();
}

function searchText(p: ServiceProvider): string {
  const cats = CATEGORIES.filter((c) => offersCategory(p, c.id));
  return [
    p.name_kn,
    p.name_en,
    p.village_name_kn,
    p.village_name_en,
    p.short_address_kn ?? '',
    p.description_kn ?? '',
    ...cats.flatMap((c) => [c.name_kn, c.name_en, ...(CATEGORY_KEYWORDS[c.slug] ?? [])]),
  ].join(' ');
}

// ---------------------------------------------------------------------------
// Spelling-tolerant matching
// ---------------------------------------------------------------------------

// Kannada letters people commonly swap when typing or when voice search
// transcribes: long/short vowels, aspirated/plain consonants, ಶ/ಷ/ಸ, ಳ/ಲ, ಣ/ನ,
// anusvara vs. a written nasal. All fold to one form; the virama is dropped so
// "ಬೋರ್ವೆಲ್" and "ಬೊರವೆಲ" compare equal.
const KN_FOLD: Record<string, string> = {
  'ಆ': 'ಅ', 'ಈ': 'ಇ', 'ಊ': 'ಉ', 'ಏ': 'ಎ', 'ಐ': 'ಎ', 'ಓ': 'ಒ', 'ಔ': 'ಒ', 'ಋ': 'ರು',
  'ಾ': '', 'ೀ': 'ಿ', 'ೂ': 'ು', 'ೇ': 'ೆ', 'ೈ': 'ೆ', 'ೋ': 'ೊ', 'ೌ': 'ೊ', 'ೃ': 'ರು',
  'ಖ': 'ಕ', 'ಘ': 'ಗ', 'ಛ': 'ಚ', 'ಝ': 'ಜ', 'ಠ': 'ಟ', 'ಢ': 'ಡ', 'ಥ': 'ತ', 'ಧ': 'ದ', 'ಫ': 'ಪ', 'ಭ': 'ಬ',
  'ಶ': 'ಸ', 'ಷ': 'ಸ', 'ಳ': 'ಲ', 'ಣ': 'ನ', 'ಞ': 'ನ', 'ಙ': 'ನ', 'ಂ': 'ನ', 'ಃ': '', '್': '',
};

// English/romanised spellings: "borwel"/"borewell", "plumbar"/"plumber", "jcb"/"j c b".
function foldLatin(w: string): string {
  return w
    .replace(/ph/g, 'f')
    .replace(/(sh|ch)/g, 's')
    .replace(/([tdbgk])h/g, '$1')
    .replace(/w/g, 'v')
    .replace(/z/g, 'j')
    .replace(/[aeiou]+$/, '') // trailing vowels: "kirana"/"kiran"
    .replace(/(.)\1+/g, '$1'); // doubled letters: "borewell" → "borewel"
}

// One comparable form per word.
export function foldWord(word: string): string {
  const w = normalize(word);
  if (/[\u0C80-\u0CFF]/.test(w)) return Array.from(w, (ch) => KN_FOLD[ch] ?? ch).join('');
  return foldLatin(w.replace(/[^a-z0-9]/g, ''));
}

function words(text: string): string[] {
  return normalize(text)
    .split(/[\s,.;:/()&+\-]+/)
    .map(foldWord)
    .filter(Boolean);
}

// Optimal-string-alignment distance with an early exit above `max`.
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur.push(v);
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prev2.splice(0, prev2.length, ...prev);
    prev = cur;
  }
  return prev[b.length];
}

// Typos allowed grow with word length; very short words must match exactly.
function allowedTypos(len: number): number {
  return len <= 3 ? 0 : len <= 6 ? 1 : 2;
}

// 3 = exact word, 2 = word starts with it (still typing), 1 = close spelling, 0 = no match.
function tokenScore(token: string, haystack: string[]): number {
  let best = 0;
  const max = allowedTypos(Array.from(token).length);
  for (const w of haystack) {
    if (w === token) return 3;
    if (token.length >= 2 && w.startsWith(token)) best = Math.max(best, 2);
    else if (best < 1 && max > 0) {
      // Compare against the whole word and against its start (typo while typing).
      const prefix = Array.from(w).slice(0, Array.from(token).length).join('');
      if (editDistance(token, w, max) <= max || editDistance(token, prefix, max) <= max) best = 1;
    }
  }
  return best;
}

export interface ScoredProvider {
  provider: ServiceProvider;
  score: number;
}

// Every query word must match some word (name, village, service, synonyms,
// description) exactly, by prefix, or with a small spelling difference.
// Best matches first.
export function searchProviders(providers: ServiceProvider[], query: string): ScoredProvider[] {
  const tokens = words(query);
  if (tokens.length === 0) return [];
  const out: ScoredProvider[] = [];
  for (const provider of providers) {
    const haystack = words(searchText(provider));
    let score = 0;
    for (const token of tokens) {
      const s = tokenScore(token, haystack);
      if (s === 0) {
        score = 0;
        break;
      }
      score += s;
    }
    if (score > 0) out.push({ provider, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

// Available-today first, then most contacted.
export function byAvailabilityThenPopularity(a: ServiceProvider, b: ServiceProvider): number {
  return (
    Number(b.is_available_today) - Number(a.is_available_today) ||
    b.total_calls_count - a.total_calls_count
  );
}
