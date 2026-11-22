'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LAUNCHED_TALUKS, TALUKS, TALUK_CENTRES, talukSlug } from '@/lib/catalog';
import { pick } from '@/lib/i18n';
import { Taluk } from '@/lib/types';
import { useT } from './LanguageProvider';
import { distanceKm, formatNear } from '@/lib/geo';

// Beyond this from every taluk centre, assume the user is outside the district.
const MAX_DISTRICT_KM = 60;

function nearest(pos: { lat: number; lng: number }, list: Taluk[]): { taluk: Taluk; km: number } | null {
  return list
    .filter((t) => TALUK_CENTRES[t.name_en])
    .map((t) => ({ taluk: t, km: distanceKm(pos, TALUK_CENTRES[t.name_en]) }))
    .sort((a, b) => a.km - b.km)[0] ?? null;
}

type Result =
  | { kind: 'idle' | 'finding' | 'denied' | 'unavailable' | 'outside' }
  | { kind: 'comingSoon'; near: Taluk; live: Taluk; near_param: string };

// Free browser geolocation. The position picks the nearest taluk on the phone;
// a ~1 km rounded copy rides in the URL so listings can sort by distance. It is
// never stored.
export default function NearMe() {
  const router = useRouter();
  const { lang, t } = useT();
  const [result, setResult] = useState<Result>({ kind: 'idle' });

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setResult({ kind: 'unavailable' });
      return;
    }
    setResult({ kind: 'finding' });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const pos = { lat: coords.latitude, lng: coords.longitude };
        const any = nearest(pos, TALUKS);
        const live = nearest(pos, LAUNCHED_TALUKS);
        if (!any || !live || any.km > MAX_DISTRICT_KM) {
          setResult({ kind: 'outside' });
        } else if (any.taluk.is_launched) {
          // Pass the (rounded) position along so listings can sort by distance.
          router.push(`/${talukSlug(any.taluk)}?near=${formatNear(pos)}`);
        } else {
          setResult({ kind: 'comingSoon', near: any.taluk, live: live.taluk, near_param: formatNear(pos) });
        }
      },
      (err) => setResult({ kind: err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
      // Taluk-level is enough: coarse, quick, and a 5-minute-old fix is fine.
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  };

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={locate}
        disabled={result.kind === 'finding'}
        className="w-full py-3 rounded-2xl bg-white border-2 border-malnad-200 text-malnad-800 font-bold text-sm shadow-sm active:scale-[0.99] disabled:opacity-60"
      >
        {result.kind === 'finding' ? t('near.finding') : t('near.button')}
      </button>
      {result.kind === 'idle' && <p className="text-[11px] text-slate-400 text-center mt-1">{t('near.privacy')}</p>}
      {result.kind === 'comingSoon' && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5 mt-2">
          {t('near.comingSoon', { near: pick(lang, result.near, 'name') })}{' '}
          <Link href={`/${talukSlug(result.live)}?near=${result.near_param}`} className="font-bold underline">
            {pick(lang, result.live, 'name')}
          </Link>
        </p>
      )}
      {(result.kind === 'outside' || result.kind === 'denied' || result.kind === 'unavailable') && (
        <p className="text-xs text-slate-600 bg-slate-100 rounded-xl p-2.5 mt-2">{t(`near.${result.kind}`)}</p>
      )}
    </div>
  );
}
