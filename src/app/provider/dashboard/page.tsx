'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Wrench,
  PhoneCall,
  Share2,
  Power,
  MapPin,
  CheckCircle2,
  Clock,
  MessageCircle,
  LogOut,
  Home,
  XCircle,
  Pencil,
} from 'lucide-react';
import ProfileFields, { EMPTY_PROFILE, ProfileValue, profilePayload } from '@/components/ProfileFields';
import { CATEGORIES, LOCATIONS, getCategory, getTalukBySlug, talukSlug } from '@/lib/catalog';
import type { ProviderStats } from '@/lib/server/db';
import { PROVIDER_LOGIN_MODE } from '@/lib/config';
import { APP_URL, SUPPORT_WHATSAPP } from '@/lib/config';
import { whatsappUrl } from '@/lib/phone';
import { ServiceProvider } from '@/lib/types';
import { MessageKey, pick } from '@/lib/i18n';
import { useT } from '@/components/LanguageProvider';
import LanguageToggle from '@/components/LanguageToggle';

const STATUS_BANNER: Record<ServiceProvider['status'], { className: string; icon: React.ReactNode; title: MessageKey; body: MessageKey }> = {
  verified: {
    className: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />,
    title: 'dash.verifiedTitle',
    body: 'dash.verifiedBody',
  },
  pending: {
    className: 'bg-amber-50 border-amber-200 text-amber-900',
    icon: <Clock className="w-5 h-5 text-amber-600 shrink-0" />,
    title: 'dash.pendingTitle',
    body: 'dash.pendingBody',
  },
  rejected: {
    className: 'bg-red-50 border-red-200 text-red-900',
    icon: <XCircle className="w-5 h-5 text-red-600 shrink-0" />,
    title: 'dash.rejectedTitle',
    body: 'dash.rejectedBody',
  },
};

export default function ProviderDashboardPage() {
  const router = useRouter();
  const { lang, t } = useT();
  const [provider, setProvider] = useState<ServiceProvider | null>(null);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [stats, setStats] = useState<ProviderStats | null>(null);
  // When stats were fetched; "x minutes ago" is relative to this, keeping render pure.
  const [fetchedAt, setFetchedAt] = useState(0);
  const [busyDate, setBusyDate] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ProfileValue>(EMPTY_PROFILE);
  const [pinCurrent, setPinCurrent] = useState('');
  const [pinNew, setPinNew] = useState('');

  useEffect(() => {
    fetch('/api/provider/me')
      .then(async (res) => {
        if (res.status === 401 || res.status === 404) {
          router.replace('/provider/login');
          return;
        }
        if (!res.ok) throw new Error();
        const data = await res.json();
        setProvider(data.provider);
        setStats(data.stats);
        setFetchedAt(Date.now());
      })
      .catch(() => setLoadError(t('dash.loadFailed')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  // One PATCH helper for availability and profile; shows a short status line.
  const save = async (body: Record<string, unknown>, okMessage: string): Promise<boolean> => {
    setSaving(true);
    try {
      const res = await fetch('/api/provider/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatusMessage(data.error ?? t('dash.saveFailed'));
        return false;
      }
      setProvider(data.provider);
      setStats(data.stats);
      setFetchedAt(Date.now());
      setStatusMessage(okMessage);
      return true;
    } catch {
      setStatusMessage(t('dash.saveFailed'));
      return false;
    } finally {
      setSaving(false);
      setTimeout(() => setStatusMessage(''), 3500);
    }
  };

  const changePin = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/provider/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current: pinCurrent, next: pinNew }),
      });
      const data = await res.json().catch(() => ({}));
      setStatusMessage(res.ok ? t('dash.pinSaved') : (data.error ?? t('dash.saveFailed')));
      if (res.ok) {
        setPinCurrent('');
        setPinNew('');
      }
    } catch {
      setStatusMessage(t('dash.saveFailed'));
    } finally {
      setSaving(false);
      setTimeout(() => setStatusMessage(''), 3500);
    }
  };

  const startEditing = () => {
    if (!provider) return;
    setDraft({
      description_kn: provider.description_kn ?? '',
      extra_category_ids: provider.extra_category_ids ?? [],
      serves_entire_taluk: provider.serves_entire_taluk ?? false,
      service_village_ids: provider.service_village_ids ?? [],
      charges_note: provider.charges_note ?? '',
      team_size: provider.team_size ? String(provider.team_size) : '',
      location: provider.location ? { lat: provider.location.lat, lng: provider.location.lng, accuracy_m: provider.location.accuracy_m } : null,
      show_on_map: provider.show_on_map ?? false,
    });
    setEditing(true);
  };

  const handleLogout = async () => {
    await fetch('/api/provider/logout', { method: 'POST' });
    router.push('/');
  };

  if (!provider) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        {loadError || t('dash.loading')}
      </div>
    );
  }

  const category = getCategory(provider.category_id);
  const serviceType = category ? pick(lang, category, 'name') : '';
  const providerName = pick(lang, provider, 'name');
  const village = t('dash.villageTaluk', {
    village: pick(lang, provider, 'village_name'),
    taluk: pick(lang, provider, 'taluk_name'),
  });
  const banner = STATUS_BANNER[provider.status];
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const maxBusy = new Date(Date.parse(today) + 60 * 864e5).toISOString().slice(0, 10);
  // Profile completeness: the optional details customers look at.
  const checks = [
    Boolean(provider.location),
    Boolean(provider.description_kn),
    Boolean(provider.serves_entire_taluk || provider.service_village_ids?.length),
    Boolean(provider.charges_note),
    provider.experience_years !== undefined,
    Boolean(provider.short_address_kn),
  ];
  const completeness = Math.round((checks.filter(Boolean).length / checks.length) * 100);

  const myCategories = CATEGORIES.filter(
    (c) => c.id === provider.category_id || (provider.extra_category_ids ?? []).includes(c.id),
  );
  const talukPath = talukSlug({ name_en: provider.taluk_name_en });
  const talukLive = getTalukBySlug(talukPath)?.is_launched ?? false;
  const coverage = provider.serves_entire_taluk
    ? t('pf.wholeTaluk', { taluk: pick(lang, provider, 'taluk_name') })
    : [provider.base_location_id, ...(provider.service_village_ids ?? [])]
        .map((id) => LOCATIONS.find((l) => l.id === id))
        .filter((l) => l !== undefined)
        .map((l) => pick(lang, l, 'village_name'))
        .join(', ');
  const peak = Math.max(1, ...(stats?.byDay ?? []).map((d) => d.call + d.whatsapp));
  const timeAgo = (iso: string) => {
    const mins = Math.max(1, Math.round((fetchedAt - Date.parse(iso)) / 60_000));
    if (mins < 60) return t('time.minutes', { n: mins });
    const hours = Math.round(mins / 60);
    return hours < 24 ? t('time.hours', { n: hours }) : t('time.days', { n: Math.round(hours / 24) });
  };

  const handleShareVisitingCard = () => {
    const text = t('dash.cardText', {
      name: providerName,
      service: serviceType,
      village,
      phone: provider.primary_phone,
      url: APP_URL,
    });
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between max-w-md mx-auto w-full">
      {/* Top Header */}
      <header className="bg-amber-900 text-white p-4 shadow-md sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center space-x-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-400 text-amber-950 flex items-center justify-center font-bold shrink-0">
            <Wrench className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold truncate">{t('dash.title')}</h1>
            <p className="text-[11px] text-amber-200 truncate">{t('dash.subtitle')}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0 ml-2">
          <LanguageToggle />
          <Link
            href="/"
            className="text-xs bg-white/15 hover:bg-white/25 text-white px-2.5 py-1.5 rounded-lg flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" />
            <span>{t('dash.app')}</span>
          </Link>
          <button
            onClick={handleLogout}
            aria-label={t('common.logout')}
            className="text-xs bg-red-950/60 hover:bg-red-900 text-red-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 space-y-3.5">
        {/* Application status: submitted → under review → approved / rejected */}
        <div className={`p-3.5 rounded-2xl border ${banner.className}`}>
          <div className="flex items-center gap-2">
            {banner.icon}
            <div>
              <p className="text-sm font-bold leading-tight">{t(banner.title)}</p>
              <p className="text-xs opacity-80 mt-0.5">{t(banner.body)}</p>
            </div>
          </div>
          <ol className="mt-3 grid grid-cols-3 gap-1 text-[11px]">
            {[
              { key: 'dash.stepSubmitted' as const, done: true, date: provider.created_at },
              { key: 'dash.stepReview' as const, done: provider.status !== 'pending' || Boolean(provider.reviewed_at), date: undefined },
              {
                key: provider.status === 'rejected' ? ('dash.stepRejected' as const) : ('dash.stepApproved' as const),
                done: provider.status !== 'pending',
                date: provider.status === 'verified' ? provider.verified_at : provider.reviewed_at,
              },
            ].map((step, i) => (
              <li key={i} className="flex flex-col items-center text-center">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center font-bold ${
                    step.done ? 'bg-white border-2 border-current' : 'border-2 border-dashed border-current opacity-40'
                  }`}
                >
                  {i + 1}
                </span>
                <span className={`mt-1 font-semibold ${step.done ? '' : 'opacity-50'}`}>{t(step.key)}</span>
                {step.date && <span className="opacity-70">{new Date(step.date).toLocaleDateString(lang === 'en' ? 'en-IN' : 'kn-IN')}</span>}
              </li>
            ))}
          </ol>
          {provider.status === 'rejected' && (
            <div className="mt-3 pt-3 border-t border-black/10 space-y-2">
              {provider.review_note && (
                <p className="text-xs">
                  <span className="font-bold">{t('dash.reviewNote')}</span> {provider.review_note}
                </p>
              )}
              <p className="text-xs">{t('dash.fixAndResubmit')}</p>
              <button
                onClick={async () => {
                  setSaving(true);
                  try {
                    const res = await fetch('/api/provider/resubmit', { method: 'POST' });
                    const data = await res.json().catch(() => ({}));
                    if (res.ok) {
                      setProvider(data.provider);
                      setStatusMessage(t('dash.resubmitted'));
                    } else setStatusMessage(data.error ?? t('dash.saveFailed'));
                  } finally {
                    setSaving(false);
                    setTimeout(() => setStatusMessage(''), 3500);
                  }
                }}
                disabled={saving}
                className="w-full py-2.5 rounded-xl text-sm font-bold bg-white border border-red-300 text-red-800 disabled:opacity-50"
              >
                {t('dash.resubmit')}
              </button>
            </div>
          )}
        </div>

        {/* Status Message Notification */}
        {statusMessage && (
          <div className="p-3 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-md animate-fadeIn">
            {statusMessage}
          </div>
        )}

        {/* 1. Daily Availability Switch */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Power className="w-4 h-4 text-malnad-700" />
              {t('dash.availabilityTitle')}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('dash.availabilityBody')}
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <span
              className={`inline-block text-xs font-black px-3 py-1 rounded-full ${
                provider.is_available_today ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {provider.is_available_today
                ? t('dash.available')
                : provider.busy_until && provider.busy_until > today
                  ? t('dash.busyUntil', { date: provider.busy_until })
                  : t('dash.busy')}
            </span>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => save({ is_available_today: true }, t('dash.nowAvailable'))}
                disabled={saving || provider.is_available_today}
                className="py-2.5 rounded-xl text-xs font-bold bg-malnad-700 text-white disabled:opacity-40"
              >
                {t('dash.setAvailable')}
              </button>
              <button
                onClick={() => save({ is_available_today: false }, t('dash.nowBusy'))}
                disabled={saving}
                className="py-2.5 rounded-xl text-xs font-bold bg-slate-200 text-slate-800 disabled:opacity-40"
              >
                {t('dash.setBusyToday')}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="busy-date" className="text-xs text-slate-600 shrink-0">{t('dash.busyUntilLabel')}</label>
              <input
                id="busy-date"
                type="date"
                min={today}
                max={maxBusy}
                value={busyDate}
                onChange={(e) => setBusyDate(e.target.value)}
                className="flex-1 min-w-0 py-2 px-2 rounded-lg border border-slate-300 text-sm"
              />
              <button
                onClick={() => busyDate && save({ busy_until: busyDate }, t('dash.busyUntil', { date: busyDate }))}
                disabled={saving || !busyDate}
                className="px-3 py-2 rounded-lg text-xs font-bold bg-amber-500 text-amber-950 disabled:opacity-40"
              >
                {t('dash.setDate')}
              </button>
            </div>
            <p className="text-[11px] text-slate-400">{t('dash.autoReset')}</p>
          </div>
        </div>

        {/* 2. Lead counters */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm text-center">
            <p className="text-[11px] text-slate-500 font-semibold">{t('dash.last7')}</p>
            <p className="text-xl font-black text-slate-900">{stats?.leads7d ?? '–'}</p>
            <p className="text-[11px] text-emerald-700 font-bold mt-0.5">{t('dash.contactsSub')}</p>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm text-center">
            <PhoneCall className="w-4 h-4 mx-auto text-emerald-600" />
            <p className="text-[11px] text-slate-500 font-semibold">{t('dash.contacts')}</p>
            <p className="text-xl font-black text-slate-900">{provider.total_calls_count}</p>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm text-center">
            <p className="text-[11px] text-slate-500 font-semibold">{t('dash.recommendations')}</p>
            <p className="text-xl font-black text-slate-900">👍 {provider.thumbs_up_count}</p>
            <p className="text-[11px] text-slate-500 font-semibold mt-0.5">👎 {stats?.down ?? 0}</p>
          </div>
        </div>

        {/* Complaints about this provider (wrong number etc.) */}
        {stats && stats.openReports > 0 && (
          <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-900">
            {t('dash.openReports', { n: stats.openReports })}
          </div>
        )}

        {/* Lead tracking: last 14 days */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-baseline justify-between">
            <h3 className="text-sm font-bold text-slate-900">{t('dash.trackTitle')}</h3>
            <span className="text-[11px] text-slate-500">{t('dash.last30', { n: stats?.leads30d ?? 0 })}</span>
          </div>
          <div className="flex items-end gap-1 h-24" role="img" aria-label={t('dash.trackTitle')}>
            {(stats?.byDay ?? []).map((d) => (
              <div key={d.date} className="flex-1 flex flex-col justify-end h-full" title={`${d.date}: ${d.call + d.whatsapp}`}>
                <div className="bg-emerald-500 rounded-t-sm" style={{ height: `${(d.whatsapp / peak) * 100}%` }} />
                <div className="bg-malnad-700" style={{ height: `${(d.call / peak) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>{stats?.byDay[0]?.date.slice(5)}</span>
            <span className="flex gap-3">
              <span className="flex items-center gap-1"><span className="w-2 h-2 bg-malnad-700 rounded-sm" />{t('me.channelCall')}</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 bg-emerald-500 rounded-sm" />{t('me.channelWhatsapp')}</span>
            </span>
            <span>{t('dash.today')}</span>
          </div>
          {stats && stats.recent.length > 0 ? (
            <ul className="divide-y divide-slate-100 text-xs">
              {stats.recent.map((r, i) => (
                <li key={i} className="flex justify-between py-1.5">
                  <span className="text-slate-700">{r.channel === 'whatsapp' ? `💬 ${t('me.channelWhatsapp')}` : `📞 ${t('me.channelCall')}`}</span>
                  <span className="text-slate-400">{timeAgo(r.at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">{t('dash.noLeads')}</p>
          )}
          <p className="text-[11px] text-slate-400">{t('dash.privacyNote')}</p>
        </div>

        {/* My services: where customers find me */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">{t('dash.servicesTitle')}</h3>
          <div className="space-y-1.5">
            {myCategories.map((c) => (
              <div key={c.id} className="flex items-center justify-between text-sm">
                <span className="text-slate-800">
                  {pick(lang, c, 'name')}
                  {c.id === provider.category_id && <span className="ml-1.5 text-[10px] font-bold text-malnad-700">{t('dash.mainService')}</span>}
                </span>
                {provider.status === 'verified' && talukLive && (
                  <Link href={`/${talukPath}/${c.slug}`} className="text-xs font-bold text-malnad-700">
                    {t('dash.viewListing')}
                  </Link>
                )}
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-600">
            <span className="font-semibold">{t('dash.coverage')}</span> {coverage}
          </p>
          {provider.status === 'verified' && !talukLive && <p className="text-[11px] text-amber-700">{t('dash.talukNotLive')}</p>}
        </div>

        {/* 3. Provider Business Card Profile */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div>
            <span className="text-[11px] bg-malnad-100 text-malnad-800 font-bold px-2 py-0.5 rounded-md">
              {serviceType}
            </span>
            <h4 className="font-bold text-sm text-slate-900 mt-1">{providerName}</h4>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-malnad-700" />
              {village} • 📞 {provider.primary_phone}
            </p>
          </div>

          <button
            onClick={handleShareVisitingCard}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-1.5 shadow-md transition active:scale-95"
          >
            <Share2 className="w-4 h-4" />
            <span>{t('dash.shareCard')}</span>
          </button>
        </div>

        {/* 4. Profile details the provider edits themselves */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">{t('dash.profileTitle')}</h3>
            {!editing && (
              <button onClick={startEditing} className="text-xs font-bold text-malnad-700 flex items-center gap-1">
                <Pencil className="w-3.5 h-3.5" />
                {t('dash.edit')}
              </button>
            )}
          </div>
          <div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full bg-malnad-600" style={{ width: `${completeness}%` }} />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">{t('dash.completeness', { n: completeness })}</p>
          </div>

          {editing ? (
            <>
              <ProfileFields value={draft} onChange={setDraft} categoryId={provider.category_id} baseLocationId={provider.base_location_id} />
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={async () => {
                    if (await save({ profile: profilePayload(draft, provider.category_id) }, t('dash.profileSaved'))) setEditing(false);
                  }}
                  disabled={saving}
                  className="py-2.5 rounded-xl text-sm font-bold bg-malnad-700 text-white disabled:opacity-50"
                >
                  {t('dash.save')}
                </button>
                <button onClick={() => setEditing(false)} className="py-2.5 rounded-xl text-sm font-bold bg-slate-100 text-slate-700">
                  {t('dash.cancel')}
                </button>
              </div>
            </>
          ) : (
            provider.description_kn && <p className="text-sm text-slate-700">{provider.description_kn}</p>
          )}
          <p className="text-[11px] text-slate-400">{t('dash.identityNote')}</p>
        </div>

        {/* Change login PIN (PIN login mode) */}
        {PROVIDER_LOGIN_MODE === 'pin' && (
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">{t('dash.pinTitle')}</h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'pin-cur', label: t('dash.pinCurrent'), value: pinCurrent, set: setPinCurrent, ac: 'current-password' },
                { id: 'pin-new', label: t('dash.pinNew'), value: pinNew, set: setPinNew, ac: 'new-password' },
              ].map((f) => (
                <div key={f.id}>
                  <label htmlFor={f.id} className="block text-[11px] font-bold text-slate-600 mb-1">{f.label}</label>
                  <input
                    id={f.id}
                    type="password"
                    inputMode="numeric"
                    autoComplete={f.ac}
                    maxLength={4}
                    value={f.value}
                    onChange={(e) => f.set(e.target.value.replace(/\D/g, ''))}
                    className="w-full py-2 px-2 rounded-lg border border-slate-300 text-center tracking-[0.4em]"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={changePin}
              disabled={saving || pinNew.length !== 4}
              className="w-full py-2.5 rounded-xl text-sm font-bold bg-slate-800 text-white disabled:opacity-40"
            >
              {t('dash.save')}
            </button>
          </div>
        )}

        {/* 5. Admin Helpdesk Link */}
        {SUPPORT_WHATSAPP && (
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-slate-800">{t('dash.helpTitle')}</p>
              <p className="text-xs text-slate-500">{t('dash.helpBody')}</p>
            </div>

            <a
              href={whatsappUrl(SUPPORT_WHATSAPP, t('dash.helpText', { phone: provider.primary_phone }))}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t('dash.help')}</span>
            </a>
          </div>
        )}
      </main>
    </div>
  );
}
