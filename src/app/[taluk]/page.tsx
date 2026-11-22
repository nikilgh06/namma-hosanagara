import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Siren } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import SearchBox from '@/components/SearchBox';
import RatePrompt from '@/components/RatePrompt';
import RememberTaluk from '@/components/RememberTaluk';
import CategoryIcon from '@/components/CategoryIcon';
import { CATEGORIES, SECTIONS, getTalukBySlug, talukSlug } from '@/lib/catalog';
import { loadListing } from '@/lib/server/listing';
import { formatNear, parseNear } from '@/lib/geo';
import { offersCategory } from '@/lib/search';
import { pick } from '@/lib/i18n';
import { getT } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: PageProps<'/[taluk]'>): Promise<Metadata> {
  const taluk = getTalukBySlug((await params).taluk);
  if (!taluk) return {};
  const { lang, t } = await getT();
  return { title: t('taluk.metaTitle', { name: pick(lang, taluk, 'name') }) };
}

export default async function TalukPage({ params, searchParams }: PageProps<'/[taluk]'>) {
  const near = parseNear((await searchParams).near);
  const nearQs = near ? `?near=${formatNear(near)}` : '';
  const taluk = getTalukBySlug((await params).taluk);
  if (!taluk) notFound();

  const [{ providers, pendingRating }, { lang, t }] = await Promise.all([loadListing(), getT()]);
  const talukName = pick(lang, taluk, 'name');
  const slug = talukSlug(taluk);
  const inTaluk = providers.filter((p) => p.taluk_name_en === taluk.name_en);
  const countFor = (categoryId: string) => inTaluk.filter((p) => offersCategory(p, categoryId)).length;

  if (!taluk.is_launched) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 max-w-md mx-auto w-full px-3.5">
          <Breadcrumb items={[{ label: t('nav.allTaluks'), href: '/' }, { label: talukName }]} />
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center mt-4">
            <p className="text-4xl mb-2">🚧</p>
            <h2 className="text-lg font-bold text-slate-900">{t('taluk.comingSoonTitle', { name: talukName })}</h2>
            <p className="text-sm text-slate-500 mt-1">{t('taluk.comingSoonBody')}</p>
            <Link
              href="/provider/register"
              className="inline-block mt-4 bg-amber-500 text-amber-950 font-bold text-sm px-4 py-2.5 rounded-xl"
            >
              {t('taluk.registerCta')}
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const urgent = CATEGORIES.filter((c) => c.is_urgent);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <RememberTaluk slug={slug} />

      <main className="flex-1 max-w-md mx-auto w-full px-3.5 pb-6">
        <Breadcrumb items={[{ label: t('nav.allTaluks'), href: '/' }, { label: t('nav.talukName', { name: talukName }) }]} />

        {pendingRating && <RatePrompt providerId={pendingRating.id} providerName={pick(lang, pendingRating, 'name')} />}

        <SearchBox near={near ? formatNear(near) : undefined} taluk={slug} placeholder={t('search.placeholderTaluk', { taluk: talukName })} />

        {/* Emergency strip */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          {urgent.map((c) => {
            const n = countFor(c.id);
            return (
              <Link
                key={c.id}
                href={`/${slug}/${c.slug}${nearQs}`}
                className={`flex items-center gap-2 rounded-2xl p-3 border ${
                  n > 0 ? 'bg-red-600 border-red-700 text-white shadow-md' : 'bg-red-50 border-red-100 text-red-300'
                }`}
              >
                <Siren className={`w-5 h-5 shrink-0 ${n > 0 ? 'animate-pulse' : ''}`} />
                <span className="min-w-0">
                  <span className="block text-xs font-black leading-tight">{pick(lang, c, 'name')}</span>
                  <span className="block text-[11px] opacity-80">{t('taluk.emergency', { n })}</span>
                </span>
              </Link>
            );
          })}
        </div>

        {/* Categories grouped by section */}
        {SECTIONS.map((section) => {
          const cats = CATEGORIES.filter((c) => c.section_id === section.id && !c.is_urgent);
          if (cats.length === 0) return null;
          return (
            <section key={section.id} className="mb-4">
              <h3 className="text-sm font-bold text-slate-700 mb-2 px-1">
                {section.emoji} {pick(lang, section, 'name')}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {cats.map((c) => {
                  const n = countFor(c.id);
                  return (
                    <Link
                      key={c.id}
                      href={`/${slug}/${c.slug}${nearQs}`}
                      className={`relative flex items-center gap-2.5 p-2.5 rounded-2xl border transition active:scale-95 ${
                        n > 0
                          ? 'bg-white border-slate-200 shadow-sm hover:border-malnad-300'
                          : 'bg-slate-50 border-dashed border-slate-200 opacity-60'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                        <CategoryIcon name={c.icon_name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold leading-tight text-slate-800 line-clamp-2">{pick(lang, c, 'name')}</p>
                        <p className={`text-[11px] mt-0.5 font-semibold ${n > 0 ? 'text-malnad-700' : 'text-slate-400'}`}>
                          {n > 0 ? t('common.providersCount', { n }) : t('taluk.noneYet')}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>

      <Footer />
    </div>
  );
}
