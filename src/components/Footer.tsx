import Link from 'next/link';
import { getT } from '@/lib/i18n/server';

export default async function Footer() {
  const { t } = await getT();
  return (
    <footer className="bg-slate-900 text-slate-400 py-6 text-center text-xs border-t border-slate-800 mt-8">
      <p className="font-semibold text-white">ನಮ್ಮ ಹೊಸನಗರ • Namma Hosanagara</p>
      <p className="text-[11px] text-slate-500 mt-1">{t('footer.tagline')}</p>
      <Link href="/provider/register" className="inline-block mt-3 text-amber-400 font-bold">
        {t('footer.registerCta')}
      </Link>
    </footer>
  );
}
