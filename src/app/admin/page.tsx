'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CATEGORIES, LOCATIONS, TALUKS, getCategory } from '@/lib/catalog';
import { FEATURE_APMC } from '@/lib/config';
import { ProviderStatus, ServiceProvider } from '@/lib/types';
import AdminRatesPanel from '@/features/apmc/AdminRatesPanel';
import {
  ShieldCheck,
  PlusCircle,
  Users,
  PhoneCall,
  CheckCircle2,
  LogOut,
  Home,
  Clock,
  Trash2,
  UserRound,
} from 'lucide-react';

type Tab = 'pending' | 'reports' | 'add-provider' | 'providers' | 'rates';

interface OpenReport {
  id: string;
  reason: 'wrong_number' | 'not_reachable' | 'other';
  at: string;
  reporter: string;
  provider: ServiceProvider;
}

const REASON_LABEL: Record<OpenReport['reason'], string> = {
  wrong_number: 'ತಪ್ಪು ನಂಬರ್',
  not_reachable: 'ಕರೆ ಸಿಗುತ್ತಿಲ್ಲ',
  other: 'ಬೇರೆ ಸಮಸ್ಯೆ',
};

const STATUS_LABEL: Record<ProviderStatus, { text: string; className: string }> = {
  verified: { text: 'ಪರಿಶೀಲಿತ', className: 'bg-emerald-100 text-emerald-800' },
  pending: { text: 'ಬಾಕಿ', className: 'bg-amber-100 text-amber-800' },
  rejected: { text: 'ತಿರಸ್ಕೃತ', className: 'bg-red-100 text-red-800' },
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('pending');
  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<OpenReport[]>([]);
  const [userCount, setUserCount] = useState(0);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // Add-provider form
  const [newNameKn, setNewNameKn] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCategoryId, setNewCategoryId] = useState(CATEGORIES[0].id);
  const [newLocationId, setNewLocationId] = useState(LOCATIONS[0].id);
  const [isVerified, setIsVerified] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const flash = (kind: 'ok' | 'error', text: string) => {
    setNotice({ kind, text });
    setTimeout(() => setNotice(null), 3500);
  };

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/providers').then(async (res) => {
      if (cancelled) return;
      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }
      if (res.ok) setProviders((await res.json()).providers);
      setLoading(false);
    });
    fetch('/api/admin/reports').then(async (res) => {
      if (cancelled || !res.ok) return;
      const data = await res.json();
      setReports(data.reports);
      setUserCount(data.users);
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const pendingProviders = providers.filter((p) => p.status === 'pending');

  const patchProvider = async (id: string, patch: Partial<Pick<ServiceProvider, 'status' | 'is_available_today'>>) => {
    const res = await fetch(`/api/admin/providers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      flash('error', 'ಬದಲಾವಣೆ ಸೇವ್ ಆಗಲಿಲ್ಲ.');
      return;
    }
    const { provider } = await res.json();
    setProviders((prev) => prev.map((p) => (p.id === id ? provider : p)));
  };

  const removeProvider = async (p: ServiceProvider) => {
    if (!window.confirm(`"${p.name_kn}" ಅನ್ನು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಬೇಕೇ?`)) return;
    const res = await fetch(`/api/admin/providers/${p.id}`, { method: 'DELETE' });
    if (!res.ok) {
      flash('error', 'ಅಳಿಸಲು ಆಗಲಿಲ್ಲ.');
      return;
    }
    setProviders((prev) => prev.filter((x) => x.id !== p.id));
  };

  // Group open reports per provider so the admin handles each number once.
  const reportsByProvider = Array.from(
    reports.reduce((m, r) => m.set(r.provider.id, [...(m.get(r.provider.id) ?? []), r]), new Map<string, OpenReport[]>()),
  );

  const resolveProviderReports = async (providerId: string) => {
    const res = await fetch('/api/admin/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider_id: providerId }),
    });
    if (res.ok) setReports((prev) => prev.filter((r) => r.provider.id !== providerId));
  };

  const handleAddProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/providers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name_kn: newNameKn,
          name_en: newNameEn,
          primary_phone: newPhone,
          category_id: newCategoryId,
          base_location_id: newLocationId,
          verified: isVerified,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash('error', data.error ?? 'ಸೇರಿಸಲು ಆಗಲಿಲ್ಲ.');
        return;
      }
      setProviders((prev) => [data.provider, ...prev]);
      flash('ok', 'ಹೊಸ ಸೇವಾದಾರರನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಸೇರಿಸಲಾಗಿದೆ!');
      setNewNameKn('');
      setNewNameEn('');
      setNewPhone('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/');
  };

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: 'pending', label: '🔔 ಹೊಸ ಅನುಮೋದನೆ', badge: pendingProviders.length },
    { id: 'reports', label: '⚠️ ದೂರುಗಳು', badge: reportsByProvider.length },
    { id: 'add-provider', label: '➕ ಸೇರ್ಪಡೆ' },
    { id: 'providers', label: `📋 ಪಟ್ಟಿ (${providers.length})` },
    ...(FEATURE_APMC ? [{ id: 'rates' as Tab, label: '📊 APMC (beta)' }] : []),
  ];

  const inputClass = 'w-full py-2.5 px-3 rounded-xl border border-slate-300 text-sm font-medium';

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between max-w-lg mx-auto">
      {/* Admin Top Navigation */}
      <header className="bg-slate-900 text-white p-4 shadow-md sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-yellow-400 text-slate-950 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold">ನಮ್ಮ ಹೊಸನಗರ • ಅಡ್ಮಿನ್ ಪೋರ್ಟಲ್</h1>
            <p className="text-[11px] text-yellow-400">ಅಧಿಕೃತ ನಿರ್ವಹಣಾ ಫಲಕ</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Link
            href="/"
            className="text-xs bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-1.5 rounded-lg flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" />
            <span>ಆ್ಯಪ್</span>
          </Link>
          <button
            onClick={handleLogout}
            className="text-xs bg-red-900/60 hover:bg-red-800 text-red-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>ನಿರ್ಗಮಿಸಿ</span>
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 space-y-4">
        {/* Quick Stats Grid */}
        <div className="grid grid-cols-4 gap-2">
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm text-center">
            <Users className="w-4 h-4 mx-auto text-malnad-700 mb-1" />
            <p className="text-[11px] text-slate-500 font-semibold">ಪರಿಶೀಲಿತರು</p>
            <p className="text-base font-black text-slate-900">
              {providers.filter((p) => p.status === 'verified').length}
            </p>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm text-center">
            <Clock className="w-4 h-4 mx-auto text-amber-600 mb-1" />
            <p className="text-[11px] text-slate-500 font-semibold">ಬಾಕಿ</p>
            <p className="text-base font-black text-slate-900">{pendingProviders.length}</p>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm text-center">
            <UserRound className="w-4 h-4 mx-auto text-sky-600 mb-1" />
            <p className="text-[11px] text-slate-500 font-semibold">ಗ್ರಾಹಕರು</p>
            <p className="text-base font-black text-slate-900">{userCount}</p>
          </div>
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm text-center">
            <PhoneCall className="w-4 h-4 mx-auto text-emerald-600 mb-1" />
            <p className="text-[11px] text-slate-500 font-semibold">ಒಟ್ಟು ಸಂಪರ್ಕಗಳು</p>
            <p className="text-base font-black text-slate-900">
              {providers.reduce((acc, p) => acc + p.total_calls_count, 0)}
            </p>
          </div>
        </div>

        {/* Tab Navigation Switches */}
        <div className="flex bg-slate-200 p-1 rounded-xl gap-1 text-xs font-bold overflow-x-auto no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`py-2 px-3 rounded-lg transition whitespace-nowrap flex items-center gap-1.5 ${
                activeTab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <span>{t.label}</span>
              {!!t.badge && (
                <span className="w-5 h-5 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center font-black">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {notice && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              notice.kind === 'ok'
                ? 'bg-green-50 border-green-200 text-green-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {notice.kind === 'ok' && <CheckCircle2 className="w-4 h-4 text-green-600" />}
            {notice.text}
          </div>
        )}

        {loading && <p className="text-center text-sm text-slate-500 py-6">ಲೋಡ್ ಆಗುತ್ತಿದೆ...</p>}

        {/* TAB: Pending Provider Approvals Queue */}
        {!loading && activeTab === 'pending' && (
          <div className="space-y-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-sm text-slate-900">🔔 ಹೊಸ ಸೇವಾದಾರರ ಪರಿಶೀಲನೆ ಪಟ್ಟಿ</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                ಸೇವಾದಾರರಿಗೆ ಕರೆ ಮಾಡಿ ಪರಿಶೀಲಿಸಿ, ನಂತರ ಅನುಮೋದಿಸಿ. ಅನುಮೋದಿಸಿದರೆ ಮಾತ್ರ ಸಾರ್ವಜನಿಕರಿಗೆ ಕಾಣುತ್ತದೆ.
              </p>
            </div>

            {pendingProviders.length > 0 ? (
              pendingProviders.map((p) => (
                <div key={p.id} className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm space-y-3">
                  <div>
                    <span className="text-[11px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md">
                      {getCategory(p.category_id)?.name_kn}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 mt-1">{p.name_kn}</h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      📍 {p.village_name_kn} ({p.taluk_name_kn} ತಾಲೂಕು)
                      {p.short_address_kn ? ` • ${p.short_address_kn}` : ''}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      📞 {p.primary_phone}
                      {p.whatsapp_number && p.whatsapp_number !== p.primary_phone ? ` • WA ${p.whatsapp_number}` : ''}
                      {p.experience_years !== undefined ? ` • ಅನುಭವ: ${p.experience_years} ವರ್ಷ` : ''}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                    <a
                      href={`tel:+91${p.primary_phone}`}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-2.5 px-2 rounded-xl text-center flex items-center justify-center gap-1"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-malnad-700" />
                      <span>ಕರೆ</span>
                    </a>
                    <button
                      onClick={() => patchProvider(p.id, { status: 'verified' })}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-2 rounded-xl text-center shadow-sm"
                    >
                      ✓ ಅನುಮೋದಿಸಿ
                    </button>
                    <button
                      onClick={() => patchProvider(p.id, { status: 'rejected' })}
                      className="bg-red-100 hover:bg-red-200 text-red-800 font-bold text-xs py-2.5 px-2 rounded-xl text-center"
                    >
                      ✕ ತಿರಸ್ಕರಿಸಿ
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10 bg-white rounded-2xl border border-slate-200 p-6">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                <h4 className="font-bold text-slate-800 text-sm">ಯಾವುದೇ ಹೊಸ ನೋಂದಣಿಗಳು ಬಾಕಿ ಇಲ್ಲ!</h4>
              </div>
            )}
          </div>
        )}

        {/* TAB: Wrong-number reports from users */}
        {!loading && activeTab === 'reports' && (
          <div className="space-y-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-sm text-slate-900">⚠️ ಗ್ರಾಹಕರ ದೂರುಗಳು</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                ನಂಬರ್‌ಗೆ ಕರೆ ಮಾಡಿ ಪರಿಶೀಲಿಸಿ. ತಪ್ಪಿದ್ದರೆ ಮರೆಮಾಡಿ/ಅಳಿಸಿ; ಸರಿ ಇದ್ದರೆ &quot;ಪರಿಹರಿಸಲಾಗಿದೆ&quot; ಒತ್ತಿ.
              </p>
            </div>
            {reportsByProvider.length > 0 ? (
              reportsByProvider.map(([providerId, rs]) => {
                const p = rs[0].provider;
                return (
                  <div key={providerId} className="bg-white p-4 rounded-2xl border border-red-200 shadow-sm space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-sm text-slate-900">{p.name_kn}</h4>
                        <p className="text-xs text-slate-500">📞 {p.primary_phone} • 📍 {p.village_name_kn}</p>
                      </div>
                      <span className="shrink-0 text-[11px] font-bold bg-red-100 text-red-800 px-2 py-0.5 rounded-full">
                        {rs.length} ದೂರು
                      </span>
                    </div>
                    <ul className="text-xs text-slate-600 space-y-0.5">
                      {rs.map((r) => (
                        <li key={r.id}>
                          • {REASON_LABEL[r.reason]} — {r.reporter} ({new Date(r.at).toLocaleDateString('kn-IN')})
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                      <a href={`tel:+91${p.primary_phone}`} className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-800">
                        ಕರೆ ಮಾಡಿ ಪರಿಶೀಲಿಸಿ
                      </a>
                      <button
                        onClick={async () => {
                          await patchProvider(p.id, { status: 'pending' });
                          await resolveProviderReports(p.id);
                        }}
                        className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700"
                      >
                        ಮರೆಮಾಡಿ (Unpublish)
                      </button>
                      <button
                        onClick={() => resolveProviderReports(p.id)}
                        className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white ml-auto"
                      >
                        ✓ ಪರಿಹರಿಸಲಾಗಿದೆ
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-10 bg-white rounded-2xl border border-slate-200 p-6">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                <h4 className="font-bold text-slate-800 text-sm">ಯಾವುದೇ ದೂರುಗಳಿಲ್ಲ</h4>
              </div>
            )}
          </div>
        )}

        {/* TAB: 30-Second Provider Onboarding */}
        {!loading && activeTab === 'add-provider' && (
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5 mb-1">
              <PlusCircle className="w-4 h-4 text-malnad-700" />
              ಹೊಸ ಸೇವಾದಾರರ 30-ಸೆಕೆಂಡ್ ಸೇರ್ಪಡೆ
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              ಸೇವಾದಾರರ ಮೌಖಿಕ ಒಪ್ಪಿಗೆ ಪಡೆದ ನಂತರ ಮಾತ್ರ ಸೇರಿಸಿ.
            </p>

            <form onSubmit={handleAddProvider} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ಸೇವಾ ವಿಭಾಗ (Category)</label>
                <select value={newCategoryId} onChange={(e) => setNewCategoryId(e.target.value)} className={inputClass}>
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name_kn} ({cat.name_en})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ಸೇವಾದಾರರ ಹೆಸರು (ಕನ್ನಡದಲ್ಲಿ)</label>
                <input
                  type="text"
                  value={newNameKn}
                  onChange={(e) => setNewNameKn(e.target.value)}
                  placeholder="ಉದಾ: ಗಣೇಶ್ ಪ್ಲಂಬರ್"
                  className={inputClass}
                  required
                  minLength={2}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Name in English</label>
                <input
                  type="text"
                  value={newNameEn}
                  onChange={(e) => setNewNameEn(e.target.value)}
                  placeholder="Ganesh Plumber"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (10 Digits)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="9481234567"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ಊರು / ಗ್ರಾಮ ಪಂಚಾಯತಿ</label>
                <select value={newLocationId} onChange={(e) => setNewLocationId(e.target.value)} className={inputClass}>
                  {TALUKS.map((t) => (
                    <optgroup key={t.id} label={`${t.name_kn} ತಾಲೂಕು${t.is_launched ? '' : ' (ಶೀಘ್ರದಲ್ಲೇ)'}`}>
                      {LOCATIONS.filter((l) => l.taluk_name_en === t.name_en).map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.village_name_kn} ({loc.gram_panchayat_kn} ಗ್ರಾ.ಪಂ.)
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 py-2 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={isVerified}
                  onChange={(e) => setIsVerified(e.target.checked)}
                  className="w-5 h-5 rounded border-slate-300"
                />
                ಸ್ಥಳೀಯವಾಗಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ — ಈಗಲೇ ಲೈವ್ ಮಾಡಿ
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 bg-malnad-700 hover:bg-malnad-800 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-1.5 shadow-md transition disabled:opacity-50"
              >
                <PlusCircle className="w-4 h-4" />
                <span>ಸೇವಾದಾರರನ್ನು ಸೇರಿಸಿ</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB: Provider Management */}
        {!loading && activeTab === 'providers' && (
          <div className="space-y-2">
            {providers.map((p) => (
              <div key={p.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 leading-tight">{p.name_kn}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      📞 {p.primary_phone} • 📍 {p.village_name_kn} ({p.taluk_name_kn})
                    </p>
                    <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                      ಸಂಪರ್ಕಗಳು: {p.total_calls_count} • 👍 {p.thumbs_up_count} 👎 {p.thumbs_down_count ?? 0} •{' '}
                      {p.is_available_today ? 'ಲಭ್ಯ' : 'ಇಂದು ಬ್ಯುಸಿ'}
                    </p>
                  </div>
                  <span className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${STATUS_LABEL[p.status].className}`}>
                    {STATUS_LABEL[p.status].text}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  {p.status !== 'verified' && (
                    <button
                      onClick={() => patchProvider(p.id, { status: 'verified' })}
                      className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white"
                    >
                      ಅನುಮೋದಿಸಿ
                    </button>
                  )}
                  {p.status === 'verified' && (
                    <button
                      onClick={() => patchProvider(p.id, { status: 'pending' })}
                      className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700"
                    >
                      ಮರೆಮಾಡಿ (Unpublish)
                    </button>
                  )}
                  <button
                    onClick={() => patchProvider(p.id, { is_available_today: !p.is_available_today })}
                    className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700"
                  >
                    {p.is_available_today ? 'ಬ್ಯುಸಿ ಮಾಡಿ' : 'ಲಭ್ಯ ಮಾಡಿ'}
                  </button>
                  <button
                    onClick={() => removeProvider(p)}
                    aria-label="ಅಳಿಸಿ (Delete)"
                    className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 flex items-center gap-1 ml-auto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    ಅಳಿಸಿ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {FEATURE_APMC && activeTab === 'rates' && <AdminRatesPanel />}
      </main>
    </div>
  );
}
