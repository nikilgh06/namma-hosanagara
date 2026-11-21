import { getCurrentUser } from './auth';
import { getPendingRating, listPublicProviders, toListed } from './db';
import { ServiceProvider } from '../types';

// Everything a public listing page needs: viewer, providers, and the
// phone-stripping mapper (numbers are only sent to logged-in users).
export async function loadListing() {
  const [user, providers] = await Promise.all([getCurrentUser(), listPublicProviders()]);
  const pendingRating = user ? await getPendingRating(user.id) : null;
  return {
    user,
    providers,
    pendingRating,
    savedIds: new Set(user?.saved_provider_ids ?? []),
    list: (ps: ServiceProvider[]) => ps.map((p) => toListed(p, Boolean(user))),
  };
}
