'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ContactChannel, ListedProvider, ReportReason } from '@/lib/types';
import { whatsappUrl } from '@/lib/phone';
import { pick } from '@/lib/i18n';
import { useT } from './LanguageProvider';
import {
  Phone,
  MessageCircle,
  CheckCircle2,
  MapPin,
  ThumbsUp,
  Clock,
  Star,
  Flag,
  Lock,
} from 'lucide-react';

interface ProviderCardProps {
  provider: ListedProvider;
  loggedIn: boolean;
  saved?: boolean;
}

const REPORT_REASONS: ReportReason[] = ['wrong_number', 'not_reachable', 'other'];

function trackContact(id: string, channel: ContactChannel) {
  // Fire-and-forget; must not delay opening the dialer.
  try {
    navigator.sendBeacon?.(`/api/providers/${id}/contact?channel=${channel}`);
  } catch {
    // ignore
  }
}

function postJson(url: string, body: unknown) {
  return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

// "5 Dec" for a future busy date; null when it is today (shown as "busy today").
function busyUntilLabel(date: string, lang: string): string | null {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  if (date <= today) return null;
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(lang === 'en' ? 'en-IN' : 'kn-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

export default function ProviderCard({ provider, loggedIn, saved = false }: ProviderCardProps) {
  const pathname = usePathname();
  const { lang, t } = useT();
  const otherLang = lang === 'en' ? 'kn' : 'en';
  const [isSaved, setIsSaved] = useState(saved);
  const [reportOpen, setReportOpen] = useState(false);
  const [reported, setReported] = useState(false);

  const phone = provider.primary_phone;

  const toggleSave = async () => {
    const next = !isSaved;
    setIsSaved(next);
    const res = await postJson('/api/user/saved', { provider_id: provider.id, saved: next });
    if (!res.ok) setIsSaved(!next);
  };

  const report = async (reason: ReportReason) => {
    const res = await postJson('/api/user/report', { provider_id: provider.id, reason });
    if (res.ok) setReported(true);
    setReportOpen(false);
  };

  return (
    <div
      className={`bg-white rounded-2xl p-4 shadow-sm border transition ${
        provider.is_available_today ? 'border-slate-200/90' : 'border-amber-200 bg-amber-50/30'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="font-bold text-base text-slate-900 leading-tight">{pick(lang, provider, 'name')}</h4>
          <p className="text-xs text-slate-500 mt-0.5">{pick(otherLang, provider, 'name')}</p>
        </div>

        {loggedIn ? (
          <button
            onClick={toggleSave}
            aria-label={isSaved ? t('card.unsave') : t('card.save')}
            aria-pressed={isSaved}
            className="shrink-0 w-10 h-10 -mt-1 -mr-1 rounded-full flex items-center justify-center hover:bg-amber-50"
          >
            <Star className={`w-5 h-5 ${isSaved ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`} />
          </button>
        ) : (
          provider.status === 'verified' && (
            <span className="shrink-0 flex items-center gap-1 text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              {t('card.verified')}
            </span>
          )
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-2.5 text-xs text-slate-600">
        <span className="flex items-center gap-1 font-medium bg-slate-100 px-2 py-0.5 rounded-md text-slate-700">
          <MapPin className="w-3.5 h-3.5 text-malnad-700" />
          {pick(lang, provider, 'village_name')}
        </span>

        {!provider.is_available_today && (
          <span className="flex items-center gap-1 font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md">
            <Clock className="w-3.5 h-3.5" />
            {provider.busy_until && busyUntilLabel(provider.busy_until, lang)
              ? t('card.busyUntil', { date: busyUntilLabel(provider.busy_until, lang) as string })
              : t('card.busyToday')}
          </span>
        )}

        {provider.thumbs_up_count > 0 && (
          <span className="flex items-center gap-1 text-slate-500">
            <ThumbsUp className="w-3 h-3 text-malnad-600" />
            {t('card.recommendations', { n: provider.thumbs_up_count })}
          </span>
        )}

        {provider.experience_years !== undefined && provider.experience_years > 0 && (
          <span className="text-slate-500">{t('card.experience', { n: provider.experience_years })}</span>
        )}

        {provider.team_size !== undefined && (
          <span className="text-slate-500">{t('card.teamSize', { n: provider.team_size })}</span>
        )}

        {provider.distance_km !== undefined && (
          <span className="font-bold text-malnad-800">
            {t('card.distance', { km: provider.distance_km < 1 ? '<1' : provider.distance_km })}
          </span>
        )}

        {provider.serves_entire_taluk && (
          <span className="font-semibold bg-sky-50 text-sky-800 px-2 py-0.5 rounded-md">{t('card.wholeTaluk')}</span>
        )}
      </div>

      {provider.description_kn && <p className="text-sm text-slate-700 mt-2 line-clamp-3">{provider.description_kn}</p>}
      {provider.charges_note && (
        <p className="text-xs text-slate-600 mt-1.5">
          <span className="font-semibold">{t('card.charges')}</span> {provider.charges_note}
        </p>
      )}
      {provider.short_address_kn && (
        <p className="text-xs text-slate-500 mt-1.5">
          {provider.short_address_kn}
          {provider.map_url && (
            <>
              {' • '}
              <a href={provider.map_url} target="_blank" rel="noopener noreferrer" className="font-bold text-malnad-700">
                {t('card.directions')}
              </a>
            </>
          )}
        </p>
      )}
      {!provider.short_address_kn && provider.map_url && (
        <a href={provider.map_url} target="_blank" rel="noopener noreferrer" className="inline-block text-xs font-bold text-malnad-700 mt-1.5">
          📍 {t('card.directions')}
        </a>
      )}

      {phone ? (
        <>
          <div className="grid grid-cols-2 gap-2 mt-3.5 pt-3 border-t border-slate-100">
            <a
              href={`tel:+91${phone}`}
              onClick={() => trackContact(provider.id, 'call')}
              className="flex items-center justify-center gap-1.5 bg-malnad-700 hover:bg-malnad-800 text-white font-bold text-sm py-3 px-3 rounded-xl shadow-sm transition active:scale-95"
            >
              <Phone className="w-4 h-4" />
              <span>{t('card.call')}</span>
            </a>
            <a
              href={whatsappUrl(provider.whatsapp_number || phone, t('card.waGreeting'))}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackContact(provider.id, 'whatsapp')}
              className="flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm py-3 px-3 rounded-xl shadow-sm transition active:scale-95"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t('card.whatsapp')}</span>
            </a>
          </div>

          <div className="mt-2 text-right">
            {reported ? (
              <span className="text-[11px] text-emerald-700 font-semibold">{t('card.reportThanks')}</span>
            ) : reportOpen ? (
              <div className="flex flex-wrap justify-end gap-1.5">
                {REPORT_REASONS.map((r) => (
                  <button
                    key={r}
                    onClick={() => report(r)}
                    className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-100"
                  >
                    {t(`report.${r}`)}
                  </button>
                ))}
                <button onClick={() => setReportOpen(false)} className="text-[11px] px-2 py-1.5 text-slate-500">
                  {t('common.cancel')}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-red-600"
              >
                <Flag className="w-3 h-3" />
                {t('card.reportPrompt')}
              </button>
            )}
          </div>
        </>
      ) : (
        <Link
          href={`/login/user?next=${encodeURIComponent(pathname)}`}
          className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 w-full bg-malnad-50 hover:bg-malnad-100 text-malnad-800 font-bold text-sm py-3 rounded-xl"
        >
          <Lock className="w-4 h-4" />
          {t('card.loginToSee')}
        </Link>
      )}
    </div>
  );
}
