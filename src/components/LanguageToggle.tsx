'use client';

import { useRouter } from 'next/navigation';
import { LANG_COOKIE, Lang } from '@/lib/i18n';
import { useT } from './LanguageProvider';

function saveLang(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
}

const OPTIONS: { lang: Lang; label: string }[] = [
  { lang: 'en', label: 'EN' },
  { lang: 'kn', label: 'ಕನ್ನಡ' },
];

export default function LanguageToggle({ tone = 'dark' }: { tone?: 'dark' | 'light' }) {
  const router = useRouter();
  const { lang, t } = useT();

  const choose = (next: Lang) => {
    if (next === lang) return;
    saveLang(next);
    router.refresh();
  };

  const frame = tone === 'dark' ? 'bg-white/10 border-white/20' : 'bg-white border-slate-200';
  const idle = tone === 'dark' ? 'text-white/80 hover:text-white' : 'text-slate-600 hover:text-slate-900';
  const active = tone === 'dark' ? 'bg-white text-malnad-900' : 'bg-malnad-700 text-white';

  return (
    <div role="group" aria-label={t('lang.label')} className={`flex items-center rounded-lg border p-0.5 text-[11px] font-bold ${frame}`}>
      {OPTIONS.map((o) => (
        <button
          key={o.lang}
          type="button"
          lang={o.lang}
          aria-pressed={lang === o.lang}
          onClick={() => choose(o.lang)}
          className={`px-2 py-1 rounded-md transition ${lang === o.lang ? active : idle}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
