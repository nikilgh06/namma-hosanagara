import { CATEGORIES, CATEGORY_KEYWORDS } from './catalog';
import { ServiceProvider } from './types';

// Lowercase and drop zero-width joiners so "ಸಬ್‌ಮರ್ಸಿಬಲ್" matches "ಸಬ್ಮರ್ಸಿಬಲ್".
export function normalize(s: string): string {
  return s.toLowerCase().replace(/[‌‍]/g, '').trim();
}

function searchText(p: ServiceProvider): string {
  const cat = CATEGORIES.find((c) => c.id === p.category_id);
  return normalize(
    [
      p.name_kn,
      p.name_en,
      p.village_name_kn,
      p.village_name_en,
      p.short_address_kn ?? '',
      cat?.name_kn ?? '',
      cat?.name_en ?? '',
      ...(cat ? CATEGORY_KEYWORDS[cat.slug] ?? [] : []),
    ].join(' '),
  );
}

// Every word of the query must appear somewhere (name, village, service, synonyms).
export function searchProviders(providers: ServiceProvider[], query: string): ServiceProvider[] {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  return providers.filter((p) => {
    const text = searchText(p);
    return tokens.every((t) => text.includes(t));
  });
}

// Available-today first, then most contacted.
export function byAvailabilityThenPopularity(a: ServiceProvider, b: ServiceProvider): number {
  return (
    Number(b.is_available_today) - Number(a.is_available_today) ||
    b.total_calls_count - a.total_calls_count
  );
}
