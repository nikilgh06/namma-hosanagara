'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { formatNear } from '@/lib/geo';
import { useT } from './LanguageProvider';

interface SortByDistanceProps {
  active: boolean;
  clearHref: string;
  someWithoutLocation: boolean;
}

// Adds the viewer's rounded position (~1 km) to the URL so the server can sort
// providers by distance. Nothing is stored.
export default function SortByDistance({ active, clearHref, someWithoutLocation }: SortByDistanceProps) {
  const { t } = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');

  if (active) {
    return (
      <div className="my-2">
      <div className="flex items-center justify-between text-xs bg-malnad-50 border border-malnad-200 rounded-xl px-3 py-2">
        <span className="font-bold text-malnad-900">{t('near.sorted')}</span>
        <Link href={clearHref} className="text-slate-500 font-semibold">{t('near.clear')}</Link>
      </div>
      {someWithoutLocation && <p className="text-[11px] text-slate-500 mt-1 px-1">{t('near.noLocation')}</p>}
      </div>
    );
  }

  const locate = () => {
    if (!('geolocation' in navigator)) return setState('failed');
    setState('busy');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const next = new URLSearchParams(params.toString());
        next.set('near', formatNear({ lat: coords.latitude, lng: coords.longitude }));
        router.replace(`${pathname}?${next}`);
      },
      () => setState('failed'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  };

  return (
    <div className="my-2">
      <button
        type="button"
        onClick={locate}
        disabled={state === 'busy'}
        className="w-full py-2 rounded-xl bg-white border border-malnad-200 text-malnad-800 text-xs font-bold disabled:opacity-60"
      >
        {state === 'busy' ? t('near.finding') : t('near.sortButton')}
      </button>
      {state === 'failed' && <p className="text-[11px] text-slate-500 mt-1">{t('near.unavailable')}</p>}
    </div>
  );
}
