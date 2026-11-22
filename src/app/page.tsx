import Link from 'next/link';
import { cookies } from 'next/headers';
import { ChevronRight, MapPin, Star } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SearchBox from '@/components/SearchBox';
import NearMe from '@/components/NearMe';
import RatePrompt from '@/components/RatePrompt';
import { LOCATIONS, TALUKS, getTalukBySlug, talukSlug } from '@/lib/catalog';
import { LAST_TALUK_COOKIE } from '@/lib/config';
import { loadListing } from '@/lib/server/listing';
import { Lang, pick } from '@/lib/i18n';
import { getT } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

function hobliNames(talukEn: string, lang: Lang): string[] {
  return Array.from(new Set(LOCATIONS.filter((l) => l.taluk_name_en === talukEn).map((l) => pick(lang, l, 'hobli_name'))));
}

export default async function HomePage() {
  const [{ user, providers, pendingRating }, cookieStore, { lang, t }] = await Promise.all([loadListing(), cookies(), getT()]);
  const lastTaluk = getTalukBySlug(cookieStore.get(LAST_TALUK_COOKIE)?.value ?? '');

  const launched = TALUKS.filter((x) => x.is_launched);
  const upcoming = TALUKS.filter((x) => !x.is_launched);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 max-w-md mx-auto w-full px-3.5 pb-6">
        {pendingRating && <RatePrompt providerId={pendingRating.id} providerName={pick(lang, pendingRating, 'name')} />}

        <SearchBox />
        <NearMe />

        {/* Shortcuts */}
        {(lastTaluk?.is_launched || (user && user.saved_provider_ids.length > 0)) && (
          <div className="flex gap-2 mb-3">
            {lastTaluk?.is_launched && (
              <Link
                href={`/${talukSlug(lastTaluk)}`}
                className="flex-1 flex items-center justify-between gap-1 bg-malnad-50 border border-malnad-200 text-malnad-900 rounded-xl px-3 py-2.5 text-sm font-bold"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t('home.yourTaluk', { name: pick(lang, lastTaluk, 'name') })}</span>
                </span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </Link>
            )}
            {user && user.saved_provider_ids.length > 0 && (
              <Link
                href="/me"
                className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2.5 text-sm font-bold shrink-0"
              >
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                {t('home.myContacts', { n: user.saved_provider_ids.length })}
              </Link>
            )}
          </div>
        )}

        <h2 className="text-base font-bold text-slate-900 mt-2 mb-2.5 px-1">{t('home.chooseTaluk')}</h2>

        {/* Launched taluk cards */}
        <div className="space-y-2.5">
          {launched.map((tq) => {
            const inTaluk = providers.filter((p) => p.taluk_name_en === tq.name_en);
            const availableToday = inTaluk.filter((p) => p.is_available_today).length;
            return (
              <Link
                key={tq.id}
                href={`/${talukSlug(tq)}`}
                className="block bg-gradient-to-br from-malnad-700 to-malnad-900 text-white rounded-2xl p-4 shadow-md active:scale-[0.99] transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xl font-black leading-tight">{pick(lang, tq, 'name')}</p>
                    <p className="text-xs text-malnad-200">{lang === 'en' ? `${tq.name_kn} ತಾಲೂಕು` : `${tq.name_en} Taluk`}</p>
                  </div>
                  <span className="shrink-0 bg-yellow-400 text-malnad-950 text-xs font-black px-2.5 py-1 rounded-full">
                    {t('common.providersCount', { n: inTaluk.length })}
                  </span>
                </div>
                <p className="text-xs text-malnad-100 mt-2 truncate">{hobliNames(tq.name_en, lang).join(' • ')}</p>
                <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/15 text-xs">
                  <span className="text-malnad-100">
                    <span className="inline-block w-2 h-2 rounded-full bg-green-400 mr-1.5" />
                    {t('home.availableToday', { n: availableToday })}
                  </span>
                  <span className="font-bold flex items-center gap-0.5">
                    {t('home.viewServices')} <ChevronRight className="w-4 h-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Upcoming taluks */}
        {upcoming.length > 0 && (
          <>
            <h3 className="text-sm font-bold text-slate-500 mt-6 mb-2 px-1">{t('home.comingSoonTitle')}</h3>
            <div className="grid grid-cols-2 gap-2">
              {upcoming.map((tq) => (
                <div key={tq.id} className="bg-white border border-dashed border-slate-300 rounded-2xl p-3 opacity-80">
                  <p className="text-base font-bold text-slate-600">{pick(lang, tq, 'name')}</p>
                  <p className="text-[11px] text-slate-400">{pick(lang === 'en' ? 'kn' : 'en', tq, 'name')}</p>
                  <span className="inline-block mt-1.5 text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
                    {t('common.comingSoon')}
                  </span>
                </div>
              ))}
            </div>
            <Link
              href="/provider/register"
              className="mt-3 flex items-center justify-between bg-amber-50 border border-amber-200 rounded-2xl p-3 text-sm"
            >
              <span className="text-amber-950">
                <span className="font-bold block">{t('home.upcomingCtaTitle')}</span>
                <span className="text-xs text-amber-800">{t('home.upcomingCtaBody')}</span>
              </span>
              <ChevronRight className="w-5 h-5 text-amber-700 shrink-0" />
            </Link>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
