import { getCurrentUser } from './auth';
import { getPendingRating, listPublicProviders, toListed } from './db';
import { ListedProvider, ServiceProvider } from '../types';

// Available first; then, when the viewer shared a position, nearest first with
// providers who never added a location after them; otherwise most contacted.
export function sortListed(a: ListedProvider, b: ListedProvider): number {
  const avail = Number(b.is_available_today) - Number(a.is_available_today);
  if (avail) return avail;
  if (a.distance_km !== undefined || b.distance_km !== undefined) {
    if (a.distance_km === undefined) return 1;
    if (b.distance_km === undefined) return -1;
    return a.distance_km - b.distance_km;
  }
  return b.total_calls_count - a.total_calls_count;
}

// Everything a public listing page needs: viewer, providers, and the mapper that
// strips phones (logged-in users only) and adds distance when `near` is given.
export async function loadListing(near?: { lat: number; lng: number } | null) {
  const [user, providers] = await Promise.all([getCurrentUser(), listPublicProviders()]);
  const pendingRating = user ? await getPendingRating(user.id) : null;
  return {
    user,
    providers,
    pendingRating,
    savedIds: new Set(user?.saved_provider_ids ?? []),
    list: (ps: ServiceProvider[]) => ps.map((p) => toListed(p, Boolean(user), near ?? undefined)).sort(sortListed),
  };
}
