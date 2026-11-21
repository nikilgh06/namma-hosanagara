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
} from 'lucide-react';
import { getCategory } from '@/lib/catalog';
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

  useEffect(() => {
    fetch('/api/provider/me')
      .then(async (res) => {
        if (res.status === 401 || res.status === 404) {
          router.replace('/provider/login');
          return;
        }
        if (!res.ok) throw new Error();
        setProvider((await res.json()).provider);
      })
      .catch(() => setLoadError(t('dash.loadFailed')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const handleToggleAvailability = async () => {
    if (!provider) return;
    const nextState = !provider.is_available_today;
    setSaving(true);
    try {
      const res = await fetch('/api/provider/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_available_today: nextState }),
      });
      if (!res.ok) throw new Error();
      setProvider((await res.json()).provider);
      setStatusMessage(nextState ? t('dash.nowAvailable') : t('dash.nowBusy'));
    } catch {
      setStatusMessage(t('dash.saveFailed'));
    } finally {
      setSaving(false);
      setTimeout(() => setStatusMessage(''), 3500);
    }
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
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between max-w-md mx-auto">
      {/* Top Header */}
      <header className="bg-amber-900 text-white p-4 shadow-md sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-amber-400 text-amber-950 flex items-center justify-center font-bold">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold">{t('dash.title')}</h1>
            <p className="text-[11px] text-amber-200">{t('dash.subtitle')}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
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
        {/* Verification Status Banner */}
        <div className={`p-3.5 rounded-2xl border flex items-center gap-2 ${banner.className}`}>
          {banner.icon}
          <div>
            <p className="text-sm font-bold leading-tight">{t(banner.title)}</p>
            <p className="text-xs opacity-80 mt-0.5">{t(banner.body)}</p>
          </div>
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

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span
              className={`text-xs font-black px-3 py-1 rounded-full ${
                provider.is_available_today
                  ? 'bg-green-100 text-green-800'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {provider.is_available_today ? t('dash.available') : t('dash.busy')}
            </span>

            <button
              onClick={handleToggleAvailability}
              disabled={saving}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-sm active:scale-95 disabled:opacity-50 ${
                provider.is_available_today
                  ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                  : 'bg-malnad-700 text-white hover:bg-malnad-800'
              }`}
            >
              {provider.is_available_today ? t('dash.setBusy') : t('dash.setAvailable')}
            </button>
          </div>
        </div>

        {/* 2. Lead counters */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm text-center">
            <PhoneCall className="w-5 h-5 mx-auto text-emerald-600 mb-1" />
            <p className="text-xs text-slate-500 font-semibold">{t('dash.contacts')}</p>
            <p className="text-xl font-black text-slate-900">{provider.total_calls_count}</p>
            <p className="text-[11px] text-emerald-700 font-bold mt-0.5">{t('dash.contactsSub')}</p>
          </div>

          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm text-center">
            <span className="text-xl mb-1 block">👍</span>
            <p className="text-xs text-slate-500 font-semibold">{t('dash.recommendations')}</p>
            <p className="text-xl font-black text-slate-900">{provider.thumbs_up_count}</p>
            <p className="text-[11px] text-slate-500 font-semibold mt-0.5">{t('dash.trust')}</p>
          </div>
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

        {/* 4. Admin Helpdesk Link */}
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
