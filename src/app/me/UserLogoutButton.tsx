'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useT } from '@/components/LanguageProvider';

export default function UserLogoutButton() {
  const router = useRouter();
  const { t } = useT();
  return (
    <button
      onClick={async () => {
        await fetch('/api/user/logout', { method: 'POST' });
        router.replace('/');
        router.refresh();
      }}
      className="text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-3 py-2 rounded-xl flex items-center gap-1.5"
    >
      <LogOut className="w-4 h-4" />
      {t('common.logout')}
    </button>
  );
}
