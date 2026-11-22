import Link from 'next/link';
import { ArrowLeft, ChevronRight, UserRound, Wrench } from 'lucide-react';
import LanguageToggle from '@/components/LanguageToggle';
import { getT } from '@/lib/i18n/server';

export async function generateMetadata() {
  const { t } = await getT();
  return { title: `${t('login.title')} - ${t('brand.name')}` };
}

// Two separate doors: villagers (find services) and providers (offer services).
export default async function LoginChooserPage() {
  const { t } = await getT();
  return (
    <div className="min-h-screen bg-slate-50 max-w-md mx-auto w-full px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-slate-600 font-semibold">
          <ArrowLeft className="w-4 h-4" />
          {t('nav.backHome')}
        </Link>
        <LanguageToggle tone="light" />
      </div>

      <h1 className="text-2xl font-black text-slate-900">{t('login.title')}</h1>
      <p className="text-sm text-slate-500 mt-1 mb-5">{t('login.subtitle')}</p>

      <div className="space-y-3">
        <Link
          href="/login/user"
          className="flex items-center gap-4 bg-white rounded-3xl border-2 border-malnad-200 p-5 shadow-sm active:scale-[0.99] transition"
        >
          <div className="w-14 h-14 rounded-2xl bg-malnad-100 text-malnad-800 flex items-center justify-center shrink-0">
            <UserRound className="w-7 h-7" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-lg font-black text-slate-900">{t('login.userTitle')}</p>
            <p className="text-sm text-slate-600">{t('login.userDesc')}</p>
            <p className="text-xs text-malnad-700 font-bold mt-1">{t('login.userHint')}</p>
          </div>
          <ChevronRight className="w-6 h-6 text-slate-400 shrink-0" />
        </Link>

        <div className="bg-white rounded-3xl border-2 border-amber-200 p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Wrench className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-black text-slate-900">{t('login.providerTitle')}</p>
              <p className="text-sm text-slate-600">{t('login.providerDesc')}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <Link
              href="/provider/login"
              className="text-center bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm py-3 rounded-xl"
            >
              {t('login.providerLogin')}
            </Link>
            <Link
              href="/provider/register"
              className="text-center bg-amber-50 border border-amber-300 text-amber-900 font-bold text-sm py-3 rounded-xl"
            >
              {t('login.providerRegister')}
            </Link>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-400 text-center mt-6">
        {t('login.footnote')}
      </p>
    </div>
  );
}
