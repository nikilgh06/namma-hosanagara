'use client';

import { useState } from 'react';
import { RatingVote } from '@/lib/types';
import { useT } from './LanguageProvider';

interface RatePromptProps {
  providerId: string;
  providerName: string;
}

// Shown after the user contacted a provider: "Did the work get done?"
export default function RatePrompt({ providerId, providerName }: RatePromptProps) {
  const { t } = useT();
  const [done, setDone] = useState<RatingVote | null>(null);
  const [before, after] = t('rate.contacted').split('{name}');

  const vote = async (v: RatingVote) => {
    setDone(v);
    await fetch('/api/user/rate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider_id: providerId, vote: v }),
    }).catch(() => undefined);
  };

  if (done === 'skip') return null;

  return (
    <div className="my-3 p-4 rounded-2xl bg-sky-50 border border-sky-200 animate-fadeIn">
      {done ? (
        <p className="text-sm font-bold text-sky-900 text-center">{t('rate.thanks')}</p>
      ) : (
        <>
          <p className="text-sm text-sky-950">
            {before}
            <span className="font-bold">{providerName}</span>
            {after}
          </p>
          <p className="text-sm font-bold text-sky-950 mt-0.5">{t('rate.question')}</p>
          <div className="grid grid-cols-3 gap-2 mt-3">
            <button onClick={() => vote('up')} className="py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm">
              {t('rate.up')}
            </button>
            <button onClick={() => vote('down')} className="py-2.5 rounded-xl bg-red-100 text-red-800 font-bold text-sm">
              {t('rate.down')}
            </button>
            <button onClick={() => vote('skip')} className="py-2.5 rounded-xl bg-white text-slate-600 border border-slate-200 font-semibold text-sm">
              {t('rate.skip')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
