import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { getT } from '@/lib/i18n/server';

interface Crumb {
  label: string;
  href?: string;
}

// "‹ ಎಲ್ಲಾ ತಾಲೂಕುಗಳು / ಹೊಸನಗರ / ಪ್ಲಂಬರ್" — first link doubles as the back button.
export default async function Breadcrumb({ items }: { items: Crumb[] }) {
  const { t } = await getT();
  const back = [...items].reverse().find((c) => c.href);
  return (
    <nav className="flex items-center gap-1 text-sm mt-3 mb-1 min-w-0" aria-label="breadcrumb">
      {back?.href && (
        <Link
          href={back.href}
          aria-label={t('nav.back')}
          className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-malnad-800 hover:bg-malnad-100 shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
      )}
      <ol className="flex items-center gap-1 min-w-0 overflow-x-auto no-scrollbar whitespace-nowrap">
        {items.map((c, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <span className="text-slate-300">/</span>}
            {c.href ? (
              <Link href={c.href} className="text-malnad-700 font-semibold hover:underline">
                {c.label}
              </Link>
            ) : (
              <span className="text-slate-900 font-bold">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
