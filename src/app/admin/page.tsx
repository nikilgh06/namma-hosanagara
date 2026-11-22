'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CATEGORIES, LOCATIONS, TALUKS, getCategory } from '@/lib/catalog';
import { FEATURE_APMC } from '@/lib/config';
import { ProviderStatus, ServiceProvider } from '@/lib/types';
import AdminRatesPanel from '@/features/apmc/AdminRatesPanel';
import DetailModal from '@/components/admin/DetailModal';
import AnalyticsPanel from '@/components/admin/AnalyticsPanel';
import LocationCapture, { CapturedPoint } from '@/components/LocationCapture';
import {
  ShieldCheck,
  PlusCircle,
  Users,
  PhoneCall,
  CheckCircle2,
  LogOut,
  Home,
  Clock,
  Archive,
  ArchiveRestore,
  KeyRound,
  ShieldOff,
  UserRound,
  Download,
} from 'lucide-react';

type Tab = 'analytics' | 'pending' | 'reports' | 'add-provider' | 'providers' | 'users' | 'audit' | 'rates';

interface AdminUser {
  id: string;
  name: string;
  phone: string;
  erased: boolean;
  created_at: string;
  last_seen_at: string;
  contacts: number;
  saved: number;
  ratings: number;
  reports: number;
}

interface AuditRow {
  at: string;
  actor: string;
  action: string;
  target?: string;
  detail?: string;
  ip?: string;
}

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
  const [detailTarget, setDetailTarget] = useState<{ kind: 'provider' | 'user'; id: string } | null>(null);
  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<OpenReport[]>([]);
  const [userCount, setUserCount] = useState(0);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [audit, setAudit] = useState<AuditRow[] | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // Add-provider form
  const [newNameKn, setNewNameKn] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newLocation, setNewLocation] = useState<CapturedPoint | null>(null);
  const [newShowOnMap, setNewShowOnMap] = useState(false);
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

  const [showArchived, setShowArchived] = useState(false);
  const active = providers.filter((p) => !p.archived_at && !p.erased_at);
  const archived = providers.filter((p) => p.archived_at || p.erased_at);
  const pendingProviders = active.filter((p) => p.status === 'pending');

  const patchProvider = async (id: string, patch: { status?: ServiceProvider['status']; is_available_today?: boolean; review_note?: string }) => {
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

  // No hard delete: archive (restorable) keeps leads, ratings and the audit trail.
  const setArchived = async (p: ServiceProvider, value: boolean) => {
    if (value && !window.confirm(`"${p.name_kn}" ಅನ್ನು ಆರ್ಕೈವ್ ಮಾಡಬೇಕೇ? ಸಾರ್ವಜನಿಕರಿಗೆ ಕಾಣುವುದಿಲ್ಲ; ನಂತರ ಮರುಸ್ಥಾಪಿಸಬಹುದು. (Archive? Hidden from the public; can be restored.)`)) return;
    const res = await fetch(`/api/admin/providers/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ archived: value }),
    });
    if (!res.ok) {
      flash('error', 'ಬದಲಾವಣೆ ಸೇವ್ ಆಗಲಿಲ್ಲ.');
      return;
    }
    const { provider } = await res.json();
    setProviders((prev) => prev.map((x) => (x.id === p.id ? provider : x)));
    flash('ok', value ? 'ಆರ್ಕೈವ್ ಮಾಡಲಾಗಿದೆ (Archived).' : 'ಮರುಸ್ಥಾಪಿಸಲಾಗಿದೆ (Restored).');
  };

  // Typed ERASE + a reason: only for a person's data-removal request (DPDP).
  const askErase = (who: string): string | null => {
    const typed = window.prompt(
      `"${who}" ಅವರ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಲಾಗುತ್ತದೆ (ಮರಳಿ ಪಡೆಯಲು ಸಾಧ್ಯವಿಲ್ಲ).\nOnly on the person's own request. Type ERASE to continue:`,
    );
    if (typed !== 'ERASE') return null;
    const reason = window.prompt('ಕಾರಣ / Reason (e.g. "Requested on WhatsApp, 21 Nov"):');
    return reason && reason.trim().length >= 5 ? reason.trim() : null;
  };

  const eraseProvider = async (p: ServiceProvider) => {
    const reason = askErase(p.name_kn);
    if (!reason) return;
    const res = await fetch(`/api/admin/providers/${p.id}/erase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: 'ERASE', reason }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      flash('error', data.error ?? 'ಆಗಲಿಲ್ಲ.');
      return;
    }
    setProviders((prev) => prev.map((x) => (x.id === p.id ? { ...x, erased_at: new Date().toISOString(), name_kn: 'ಅಳಿಸಲಾದ ಸೇವಾದಾರ', name_en: 'Erased provider', primary_phone: '' } : x)));
    flash('ok', 'ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ಅಳಿಸಲಾಗಿದೆ (Personal data erased).');
  };

  const resetPin = async (p: ServiceProvider) => {
    if (!window.confirm(`"${p.name_kn}" ಅವರಿಗೆ ಹೊಸ PIN ರಚಿಸಬೇಕೇ? ಹಳೆಯ PIN ಕೆಲಸ ಮಾಡುವುದಿಲ್ಲ. (Create a new PIN?)`)) return;
    const res = await fetch(`/api/admin/providers/${p.id}/reset-pin`, { method: 'POST' });
    if (!res.ok) {
      flash('error', 'ಆಗಲಿಲ್ಲ.');
      return;
    }
    const { pin } = await res.json();
    // Shown once; read it out on a call to the provider's registered number.
    window.alert(`ಹೊಸ PIN / New PIN: ${pin}\n\nಸೇವಾದಾರರ ನೋಂದಾಯಿತ ನಂಬರ್‌ಗೆ ಕರೆ ಮಾಡಿ ತಿಳಿಸಿ. Call the provider's registered number and tell them. It won't be shown again.`);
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
          pin: newPin,
          location: newLocation,
          show_on_map: Boolean(newLocation) && newShowOnMap,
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
      setNewPin('');
      setNewLocation(null);
      setNewShowOnMap(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/');
  };

  // Users and the audit log are fetched only when their tab is opened.
  const openTab = async (id: Tab) => {
    setActiveTab(id);
    if (id === 'users') {
      const res = await fetch('/api/admin/users');
      if (res.ok) setUsers((await res.json()).users);
    }
    if (id === 'audit') {
      const res = await fetch('/api/admin/audit');
      if (res.ok) setAudit((await res.json()).entries);
    }
  };

  const eraseUser = async (u: AdminUser) => {
    const reason = askErase(u.name);
    if (!reason) return;
    const res = await fetch(`/api/admin/users/${u.id}/erase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: 'ERASE', reason }),
    });
    if (!res.ok) {
      flash('error', 'ಆಗಲಿಲ್ಲ.');
      return;
    }
    setUsers((prev) => prev?.map((x) => (x.id === u.id ? { ...x, name: 'Erased user', phone: '—', erased: true } : x)) ?? null);
    flash('ok', 'ಗ್ರಾಹಕರ ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ಅಳಿಸಲಾಗಿದೆ (User data erased).');
  };

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: 'pending', label: '🔔 ಹೊಸ ಅನುಮೋದನೆ', badge: pendingProviders.length },
    { id: 'analytics', label: '📈 ವಿಶ್ಲೇಷಣೆ (Analytics)' },
    { id: 'reports', label: '⚠️ ದೂರುಗಳು', badge: reportsByProvider.length },
    { id: 'add-provider', label: '➕ ಸೇರ್ಪಡೆ' },
    { id: 'providers', label: `📋 ಪಟ್ಟಿ (${active.length})` },
    { id: 'users', label: `👥 ಗ್ರಾಹಕರು (${userCount})` },
    { id: 'audit', label: '🧾 ಲಾಗ್ (Audit)' },
    ...(FEATURE_APMC ? [{ id: 'rates' as Tab, label: '📊 APMC (beta)' }] : []),
  ];

  const inputClass = 'w-full py-2.5 px-3 rounded-xl border border-slate-300 text-sm font-medium';

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between max-w-lg mx-auto w-full overflow-x-hidden">
      {/* Admin Top Navigation */}
      <header className="bg-slate-900 text-white p-4 shadow-md sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center space-x-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-yellow-400 text-slate-950 flex items-center justify-center font-bold shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold truncate">ನಮ್ಮ ಹೊಸನಗರ • ಅಡ್ಮಿನ್ ಪೋರ್ಟಲ್</h1>
            <p className="text-[11px] text-yellow-400 truncate">ಅಧಿಕೃತ ನಿರ್ವಹಣಾ ಫಲಕ</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0 ml-2">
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm text-center">
            <Users className="w-4 h-4 mx-auto text-malnad-700 mb-1" />
            <p className="text-[11px] text-slate-500 font-semibold">ಪರಿಶೀಲಿತರು</p>
            <p className="text-base font-black text-slate-900">
              {active.filter((p) => p.status === 'verified').length}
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
              onClick={() => openTab(t.id)}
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
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      ಸಲ್ಲಿಸಿದ್ದು · Submitted {new Date(p.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                      {p.location ? ' • 🛰️ GPS' : ''}
                    </p>
                    <button onClick={() => setDetailTarget({ kind: 'provider', id: p.id })} className="text-xs font-bold text-malnad-700 mt-1">
                      ಪೂರ್ಣ ವಿವರ · Full details →
                    </button>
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
                      onClick={() => {
                        // The provider sees this reason on their dashboard.
                        const reason = window.prompt('ತಿರಸ್ಕರಿಸಲು ಕಾರಣ (ಸೇವಾದಾರರಿಗೆ ಕಾಣುತ್ತದೆ) · Reason for rejecting (the provider will see it):');
                        if (reason === null) return;
                        patchProvider(p.id, { status: 'rejected', review_note: reason });
                      }}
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
                <label className="block text-xs font-bold text-slate-700 mb-1">ಲಾಗಿನ್ PIN (ಐಚ್ಛಿಕ) — Login PIN (optional)</label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  pattern="[0-9]{4}"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className={inputClass}
                />
                <p className="text-[11px] text-slate-500 mt-1">ಸೇವಾದಾರರೇ ಟೈಪ್ ಮಾಡಲಿ, ಅಥವಾ ನಂತರ &quot;PIN&quot; ಬಟನ್ ಬಳಸಿ. Let the provider type it, or use the PIN button later.</p>
              </div>

              <div>
                <p className="block text-xs font-bold text-slate-700 mb-1">ಅಂಗಡಿಯ ಸ್ಥಳ (ಅಲ್ಲೇ ನಿಂತು ಒತ್ತಿ) — Shop location (tap while standing there)</p>
                <LocationCapture value={newLocation} onChange={setNewLocation} />
                {newLocation && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 mt-2">
                    <input type="checkbox" checked={newShowOnMap} onChange={(e) => setNewShowOnMap(e.target.checked)} className="w-4 h-4" />
                    ಗ್ರಾಹಕರು ಅಂಗಡಿಗೆ ಬರಬಹುದು (show directions)
                  </label>
                )}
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
            <div className="flex bg-slate-200 p-1 rounded-xl gap-1 text-xs font-bold">
              <button onClick={() => setShowArchived(false)} className={`flex-1 py-1.5 rounded-lg ${!showArchived ? 'bg-white shadow-sm' : 'text-slate-600'}`}>
                ಸಕ್ರಿಯ / Active ({active.length})
              </button>
              <button onClick={() => setShowArchived(true)} className={`flex-1 py-1.5 rounded-lg ${showArchived ? 'bg-white shadow-sm' : 'text-slate-600'}`}>
                ಆರ್ಕೈವ್ / Archived ({archived.length})
              </button>
            </div>
            {(showArchived ? archived : active).map((p) => (
              <div key={p.id} className={`p-3.5 rounded-2xl border shadow-sm space-y-2 ${p.archived_at || p.erased_at ? 'bg-slate-50 border-slate-200 opacity-90' : 'bg-white border-slate-200'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 leading-tight">{p.name_kn}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      📞 {p.primary_phone} • 📍 {p.village_name_kn} ({p.taluk_name_kn}){p.location ? ' • 🛰️ GPS' : ''}
                    </p>
                    <button onClick={() => setDetailTarget({ kind: 'provider', id: p.id })} className="text-[11px] font-bold text-malnad-700 mt-0.5">
                      ವಿವರ · Details →
                    </button>
                    <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                      ಸಂಪರ್ಕಗಳು: {p.total_calls_count} • 👍 {p.thumbs_up_count} 👎 {p.thumbs_down_count ?? 0} •{' '}
                      {p.is_available_today ? 'ಲಭ್ಯ' : 'ಇಂದು ಬ್ಯುಸಿ'}
                    </p>
                  </div>
                  <span className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full ${STATUS_LABEL[p.status].className}`}>
                    {STATUS_LABEL[p.status].text}
                  </span>
                </div>

                {p.erased_at ? (
                  <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                    ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ಅಳಿಸಲಾಗಿದೆ • Personal data erased {new Date(p.erased_at).toLocaleDateString('en-IN')}
                  </p>
                ) : p.archived_at ? (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                    <button onClick={() => setArchived(p, false)} className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white flex items-center gap-1">
                      <ArchiveRestore className="w-3.5 h-3.5" />
                      ಮರುಸ್ಥಾಪಿಸಿ (Restore)
                    </button>
                    <button onClick={() => eraseProvider(p)} className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 flex items-center gap-1 ml-auto">
                      <ShieldOff className="w-3.5 h-3.5" />
                      ಮಾಹಿತಿ ಅಳಿಸಿ (on request)
                    </button>
                  </div>
                ) : (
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
                    onClick={() => resetPin(p)}
                    className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 flex items-center gap-1"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    PIN
                  </button>
                  <button
                    onClick={() => setArchived(p, true)}
                    className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 flex items-center gap-1 ml-auto"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    ಆರ್ಕೈವ್ (Archive)
                  </button>
                </div>
                )}
              </div>
            ))}
            {(showArchived ? archived : active).length === 0 && (
              <p className="text-center text-sm text-slate-500 py-6">ಏನೂ ಇಲ್ಲ (Nothing here)</p>
            )}
          </div>
        )}

        {/* TAB: Users (villagers) — masked phones, deletion on request */}
        {!loading && activeTab === 'users' && (
          <div className="space-y-2">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-sm text-slate-900">👥 ನೋಂದಾಯಿತ ಗ್ರಾಹಕರು (Users)</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                ಫೋನ್ ಸಂಖ್ಯೆ ಮರೆಮಾಡಲಾಗಿದೆ. ಗ್ರಾಹಕರು ಸ್ವತಃ ಕೇಳಿದರೆ ಮಾತ್ರ ಅವರ ಮಾಹಿತಿ ಅಳಿಸಿ. Phones are masked; erase only on the person&apos;s own request. Nothing is ever hard-deleted.
              </p>
            </div>
            {users === null ? (
              <p className="text-center text-sm text-slate-500 py-6">ಲೋಡ್ ಆಗುತ್ತಿದೆ...</p>
            ) : users.length === 0 ? (
              <p className="text-center text-sm text-slate-500 py-6">ಇನ್ನೂ ಯಾರೂ ಇಲ್ಲ (No users yet)</p>
            ) : (
              users.map((u) => (
                <div key={u.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button onClick={() => setDetailTarget({ kind: 'user', id: u.id })} className="font-bold text-sm text-slate-900 truncate text-left hover:underline">
                      {u.name} →
                    </button>
                    <p className="text-xs text-slate-500 font-mono">{u.phone}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      ಸಂಪರ್ಕ {u.contacts} • ⭐ {u.saved} • 👍👎 {u.ratings} • ⚠️ {u.reports}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Joined {new Date(u.created_at).toLocaleDateString('en-IN')} • Last seen{' '}
                      {new Date(u.last_seen_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  {u.erased ? (
                    <span className="shrink-0 text-[11px] text-slate-400">ಅಳಿಸಲಾಗಿದೆ / Erased</span>
                  ) : (
                    <button
                      onClick={() => eraseUser(u)}
                      className="shrink-0 text-xs font-bold px-2.5 py-1.5 rounded-lg bg-white border border-red-200 text-red-700 flex items-center gap-1"
                    >
                      <ShieldOff className="w-3.5 h-3.5" />
                      ಮಾಹಿತಿ ಅಳಿಸಿ (on request)
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: Audit log — who changed what, newest first */}
        {!loading && activeTab === 'audit' && (
          <div className="space-y-2">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-slate-900">🧾 ಚಟುವಟಿಕೆ ಲಾಗ್ (Audit log)</h3>
                <p className="text-xs text-slate-500 mt-0.5">ಕೊನೆಯ 200 ಬದಲಾವಣೆಗಳು • Last 200 changes</p>
              </div>
              <button
                onClick={() => {
                  // A file download from an API route, not a page navigation.
                  window.open('/api/admin/export', '_blank');
                }}
                className="shrink-0 text-xs font-bold px-3 py-2 rounded-lg bg-slate-900 text-white flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                ಪಟ್ಟಿ CSV
              </button>
            </div>
            {audit === null ? (
              <p className="text-center text-sm text-slate-500 py-6">ಲೋಡ್ ಆಗುತ್ತಿದೆ...</p>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100">
                {audit.map((a, i) => (
                  <div key={i} className="p-3 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="font-bold text-slate-900">{a.action}</span>
                      <span className="text-slate-400 shrink-0">{new Date(a.at).toLocaleString('en-IN')}</span>
                    </div>
                    <p className="text-slate-500 break-all">
                      {a.actor}
                      {a.target ? ` → ${a.target}` : ''}
                      {a.detail ? ` • ${a.detail}` : ''}
                      {a.ip ? ` • ${a.ip}` : ''}
                    </p>
                  </div>
                ))}
                {audit.length === 0 && <p className="p-4 text-center text-sm text-slate-500">ಇನ್ನೂ ಏನೂ ಇಲ್ಲ</p>}
              </div>
            )}
          </div>
        )}

        {!loading && activeTab === 'analytics' && <AnalyticsPanel />}

        {FEATURE_APMC && activeTab === 'rates' && <AdminRatesPanel />}
        <DetailModal target={detailTarget} onClose={() => setDetailTarget(null)} />
      </main>
    </div>
  );
}
