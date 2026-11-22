'use client';

import { useState } from 'react';
import { useT } from './LanguageProvider';

export interface CapturedPoint {
  lat: number;
  lng: number;
  accuracy_m?: number;
}

interface LocationCaptureProps {
  value: CapturedPoint | null;
  onChange: (v: CapturedPoint | null) => void;
}

// Free phone GPS (browser Geolocation). Needs HTTPS on phones (localhost is fine).
export default function LocationCapture({ value, onChange }: LocationCaptureProps) {
  const { t } = useT();
  const [state, setState] = useState<'idle' | 'busy' | 'denied' | 'failed'>('idle');

  const capture = () => {
    if (!('geolocation' in navigator)) {
      setState('failed');
      return;
    }
    setState('busy');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setState('idle');
        onChange({ lat: coords.latitude, lng: coords.longitude, accuracy_m: Math.round(coords.accuracy) });
      },
      (err) => setState(err.code === err.PERMISSION_DENIED ? 'denied' : 'failed'),
      // A shop's spot needs a precise fix; allow time for the GPS to settle.
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  };

  return (
    <div className="space-y-1">
      {value ? (
        <div className="flex items-center justify-between gap-2 text-sm bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
          <span className="text-emerald-900">
            {value.accuracy_m ? t('loc.captured', { m: value.accuracy_m }) : t('loc.saved')}
          </span>
          <span className="flex gap-3 text-xs font-bold shrink-0">
            <button type="button" onClick={capture} className="text-malnad-700">{t('loc.recapture')}</button>
            <button type="button" onClick={() => onChange(null)} className="text-red-600">{t('loc.remove')}</button>
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={capture}
          disabled={state === 'busy'}
          className="w-full py-2.5 rounded-xl border-2 border-dashed border-malnad-300 text-malnad-800 text-sm font-bold disabled:opacity-60"
        >
          {state === 'busy' ? t('loc.capturing') : t('loc.capture')}
        </button>
      )}
      {state === 'denied' && <p className="text-[11px] text-red-600">{t('loc.denied')}</p>}
      {state === 'failed' && <p className="text-[11px] text-red-600">{t('loc.failed')}</p>}
      <p className="text-[11px] text-slate-500">{t('loc.hint')}</p>
    </div>
  );
}
