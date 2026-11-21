import Link from 'next/link';
import { UserCircle2, LogIn, Wrench } from 'lucide-react';
import { getCurrentUser, getProviderSession } from '@/lib/server/auth';
import { getT } from '@/lib/i18n/server';
import LanguageToggle from './LanguageToggle';

export default async function Header() {
  const [user, providerSession, { t }] = await Promise.all([getCurrentUser(), getProviderSession(), getT()]);

  return (
    <header className="sticky top-0 z-40 bg-malnad-800 text-white shadow-md border-b border-malnad-900">
      <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center space-x-2 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shrink-0">
            <span className="text-xl">🌴</span>
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-white truncate">{t('brand.name')}</h1>
            <p className="text-[11px] text-malnad-200 truncate">{t('brand.tagline')}</p>
          </div>
        </Link>

        <div className="flex items-center gap-1.5 shrink-0">
          <LanguageToggle />
          {providerSession && (
            <Link
              href="/provider/dashboard"
              className="text-xs bg-amber-500/90 hover:bg-amber-400 text-amber-950 px-2.5 py-2 rounded-lg font-bold flex items-center gap-1"
            >
              <Wrench className="w-3.5 h-3.5" />
              {t('header.dashboard')}
            </Link>
          )}
          {user ? (
            <Link
              href="/me"
              className="text-xs bg-white/15 hover:bg-white/25 px-2.5 py-2 rounded-lg font-bold flex items-center gap-1 max-w-[7rem]"
            >
              <UserCircle2 className="w-4 h-4 text-yellow-300 shrink-0" />
              <span className="truncate">{user.name}</span>
            </Link>
          ) : (
            !providerSession && (
              <Link
                href="/login"
                className="text-xs bg-yellow-400 hover:bg-yellow-300 text-malnad-950 px-3 py-2 rounded-lg font-bold flex items-center gap-1"
              >
                <LogIn className="w-3.5 h-3.5" />
                {t('header.login')}
              </Link>
            )
          )}
        </div>
      </div>
    </header>
  );
}
