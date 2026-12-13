import { after } from 'next/server';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import SearchBox from '@/components/SearchBox';
import ProviderCard from '@/components/ProviderCard';
import { getTalukBySlug, talukSlug } from '@/lib/catalog';
import { searchProviders } from '@/lib/search';
import { loadListing } from '@/lib/server/listing';
import { recordSearch } from '@/lib/server/db';
import { parseNear } from '@/lib/geo';
import { pick } from '@/lib/i18n';
import { getT } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

export default async function SearchPage({ searchParams }: PageProps<'/search'>) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 100) : '';
  const taluk = typeof sp.taluk === 'string' ? getTalukBySlug(sp.taluk) : undefined;

  const near = parseNear(sp.near);
  const [{ user, providers, savedIds, list }, { lang, t }] = await Promise.all([loadListing(near), getT()]);
  const talukName = taluk ? pick(lang, taluk, 'name') : '';
  const pool = taluk ? providers.filter((p) => p.taluk_name_en === taluk.name_en) : providers;
  const scored = searchProviders(pool, q);
  after(() => recordSearch(q, scored.length));
  const score = new Map(scored.map((r) => [r.provider.id, r.score]));
  // Best spelling match first; within equal scores keep availability/distance order.
  const results = list(scored.map((r) => r.provider)).sort((a, b) => (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0));

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 max-w-md mx-auto w-full px-3.5 pb-6">
        <Breadcrumb
          items={[
            { label: t('nav.taluks'), href: '/' },
            ...(taluk ? [{ label: talukName, href: `/${talukSlug(taluk)}` }] : []),
            { label: t('nav.search') },
          ]}
        />
        <SearchBox taluk={taluk ? talukSlug(taluk) : undefined} initialQuery={q} near={near ? `${near.lat},${near.lng}` : undefined} />

        <p className="text-sm text-slate-600 px-1 mb-2">
          {t('search.results', { q, n: results.length })}
          {taluk ? ` (${talukName})` : ''}
        </p>

        <div className="space-y-2.5">
          {results.map((p) => (
            <ProviderCard key={p.id} provider={p} loggedIn={Boolean(user)} saved={savedIds.has(p.id)} />
          ))}
        </div>

        {results.length === 0 && (
          <div className="text-center bg-white rounded-2xl border border-slate-200 p-6 mt-2">
            <p className="text-3xl mb-2">🔍</p>
            <p className="font-bold text-slate-800">{t('search.noResultsTitle')}</p>
            <p className="text-sm text-slate-500 mt-1">{t('search.noResultsBody')}</p>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
