import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { Lock } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import CategoryIcon from '@/components/CategoryIcon';
import ProviderCard from '@/components/ProviderCard';
import RememberTaluk from '@/components/RememberTaluk';
import { LOCATIONS, getCategoryBySlug, getTalukBySlug, talukSlug } from '@/lib/catalog';
import { APP_URL } from '@/lib/config';
import { byAvailabilityThenPopularity, offersCategory, servesVillage } from '@/lib/search';
import { loadListing } from '@/lib/server/listing';
import { formatNear, parseNear } from '@/lib/geo';
import SortByDistance from '@/components/SortByDistance';
import { pick } from '@/lib/i18n';
import { getT } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

type Props = PageProps<'/[taluk]/[category]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { taluk: talukParam, category: categoryParam } = await params;
  const taluk = getTalukBySlug(talukParam);
  const category = getCategoryBySlug(categoryParam);
  if (!taluk || !category) return {};
  const { lang, t } = await getT();
  return { title: `${pick(lang, taluk, 'name')} - ${pick(lang, category, 'name')} | ${t('brand.name')}` };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { taluk: talukParam, category: categoryParam } = await params;
  const taluk = getTalukBySlug(talukParam);
  const category = getCategoryBySlug(categoryParam);
  if (!taluk || !category) notFound();
  if (!taluk.is_launched) redirect(`/${talukSlug(taluk)}`);

  const sp = await searchParams;
  const villageParam = sp.village;
  const near = parseNear(sp.near);
  const selectedVillage = typeof villageParam === 'string' ? villageParam : null;

  const [{ user, providers, savedIds, list }, { lang, t }] = await Promise.all([loadListing(near), getT()]);
  const talukName = pick(lang, taluk, 'name');
  const categoryName = pick(lang, category, 'name');
  const slug = talukSlug(taluk);
  const inCategory = providers
    .filter((p) => p.taluk_name_en === taluk.name_en && offersCategory(p, category.id))
    .sort(byAvailabilityThenPopularity);

  // Village chips: villages in this taluk that at least one provider here serves.
  const villages = LOCATIONS.filter(
    (l) => l.taluk_name_en === taluk.name_en && inCategory.some((p) => servesVillage(p, l.id)),
  ).map((l) => [l.id, pick(lang, l, 'village_name')] as const);
  const shown = list(selectedVillage ? inCategory.filter((p) => servesVillage(p, selectedVillage)) : inCategory);
  const availableToday = inCategory.filter((p) => p.is_available_today).length;
  const nearQs = near ? `near=${formatNear(near)}` : '';
  const here = `/${slug}/${category.slug}`;
  const withQs = (extra?: string) => {
    const qs = [extra, nearQs].filter(Boolean).join('&');
    return qs ? `${here}?${qs}` : here;
  };

  const inviteText = t('cat.inviteText', { taluk: talukName, category: categoryName, url: `${APP_URL}/provider/register` });

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <RememberTaluk slug={slug} />

      <main className="flex-1 max-w-md mx-auto w-full px-3.5 pb-6">
        <Breadcrumb
          items={[
            { label: t('nav.taluks'), href: '/' },
            { label: talukName, href: `/${slug}` },
            { label: categoryName },
          ]}
        />

        {/* Category heading */}
        <div className="flex items-center gap-3 bg-white rounded-2xl border border-slate-200 p-3 mt-2 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
            <CategoryIcon name={category.icon_name} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 leading-tight">{categoryName}</h2>
            <p className="text-xs text-slate-500">
              {t('cat.summary', { taluk: talukName, n: inCategory.length, a: availableToday })}
            </p>
          </div>
        </div>

        {/* Village chips */}
        {villages.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-3">
            <Link
              href={withQs()}
              className={`text-xs px-3 py-1.5 rounded-full font-bold shrink-0 ${
                !selectedVillage ? 'bg-malnad-700 text-white' : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              {t('cat.allVillages')}
            </Link>
            {villages.map(([id, name]) => (
              <Link
                key={id}
                href={withQs(`village=${id}`)}
                className={`text-xs px-3 py-1.5 rounded-full font-bold shrink-0 ${
                  selectedVillage === id ? 'bg-malnad-700 text-white' : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                {name}
              </Link>
            ))}
          </div>
        )}

        {inCategory.length > 1 && (
          <SortByDistance active={Boolean(near)} clearHref={selectedVillage ? `${here}?village=${selectedVillage}` : here} someWithoutLocation={near !== null && shown.some((p) => p.distance_km === undefined)} />
        )}

        {/* Login nudge */}
        {!user && inCategory.length > 0 && (
          <Link
            href={`/login/user?next=${encodeURIComponent(here)}`}
            className="flex items-center gap-2 my-3 p-3 rounded-2xl bg-yellow-50 border border-yellow-200 text-sm text-yellow-950"
          >
            <Lock className="w-5 h-5 text-yellow-700 shrink-0" />
            <span>
              <span className="font-bold">{t('cat.loginNudgeTitle')}</span>
              <span className="block text-xs text-yellow-800">{t('cat.loginNudgeBody')}</span>
            </span>
          </Link>
        )}

        <div className="space-y-2.5 mt-3">
          {shown.map((p) => (
            <ProviderCard key={p.id} provider={p} loggedIn={Boolean(user)} saved={savedIds.has(p.id)} />
          ))}
        </div>

        {inCategory.length === 0 && (
          <div className="text-center bg-white rounded-2xl border border-slate-200 p-6 mt-4">
            <p className="text-3xl mb-2">🙏</p>
            <h3 className="font-bold text-slate-800">{t('cat.emptyTitle')}</h3>
            <p className="text-sm text-slate-500 mt-1">
              {t('cat.emptyBody', { taluk: talukName, category: categoryName })}
            </p>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(inviteText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-4 bg-emerald-600 text-white font-bold text-sm px-4 py-2.5 rounded-xl"
            >
              {t('cat.invite')}
            </a>
            <Link href="/provider/register" className="block mt-3 text-sm text-malnad-700 font-bold">
              {t('cat.selfRegister')}
            </Link>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
