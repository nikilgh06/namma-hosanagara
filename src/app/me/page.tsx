import { redirect } from 'next/navigation';
import { Star, History } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Breadcrumb from '@/components/Breadcrumb';
import ProviderCard from '@/components/ProviderCard';
import UserLogoutButton from './UserLogoutButton';
import { getCurrentUser } from '@/lib/server/auth';
import { getRecentContacts, getSavedProviders, toListed } from '@/lib/server/db';
import { MessageKey, Vars } from '@/lib/i18n';
import { getT } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

function timeAgo(iso: string, t: (key: MessageKey, vars?: Vars) => string): string {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (mins < 60) return t('time.minutes', { n: Math.max(mins, 1) });
  const hours = Math.round(mins / 60);
  if (hours < 24) return t('time.hours', { n: hours });
  return t('time.days', { n: Math.round(hours / 24) });
}

export default async function MyPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login/user?next=/me');

  const [saved, recent, { t }] = await Promise.all([getSavedProviders(user), getRecentContacts(user.id), getT()]);
  const savedIds = new Set(user.saved_provider_ids);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 max-w-md mx-auto w-full px-3.5 pb-6">
        <Breadcrumb items={[{ label: t('nav.home'), href: '/' }, { label: t('nav.myPage') }]} />

        <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200 p-4 mt-2">
          <div>
            <p className="text-lg font-bold text-slate-900">{user.name}</p>
            <p className="text-sm text-slate-500">+91 {user.phone}</p>
          </div>
          <UserLogoutButton />
        </div>

        <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900 mt-6 mb-2 px-1">
          <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
          {t('me.saved', { n: saved.length })}
        </h2>
        {saved.length > 0 ? (
          <div className="space-y-2.5">
            {saved.map((p) => (
              <ProviderCard key={p.id} provider={toListed(p, true)} loggedIn saved />
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 bg-white rounded-2xl border border-dashed border-slate-300 p-4">
            {t('me.savedEmpty')}
          </p>
        )}

        <h2 className="flex items-center gap-1.5 text-base font-bold text-slate-900 mt-6 mb-2 px-1">
          <History className="w-4 h-4 text-slate-500" />
          {t('me.recent')}
        </h2>
        {recent.length > 0 ? (
          <div className="space-y-2.5">
            {recent.map(({ provider, at, channel }) => (
              <div key={provider.id}>
                <p className="text-[11px] text-slate-500 px-1 mb-1">
                  {channel === 'whatsapp' ? t('me.channelWhatsapp') : t('me.channelCall')} • {timeAgo(at, t)}
                </p>
                <ProviderCard provider={toListed(provider, true)} loggedIn saved={savedIds.has(provider.id)} />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 bg-white rounded-2xl border border-dashed border-slate-300 p-4">
            {t('me.recentEmpty')}
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}
