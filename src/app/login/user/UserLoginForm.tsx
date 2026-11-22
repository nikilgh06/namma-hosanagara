'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ShieldCheck, UserRound } from 'lucide-react';
import LanguageToggle from '@/components/LanguageToggle';
import { useT } from '@/components/LanguageProvider';

// Only allow same-site relative redirects (no "//evil.com").
function safeNext(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

export default function UserLoginForm() {
  const router = useRouter();
  const { t } = useT();
  const next = safeNext(useSearchParams().get('next'));
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/user/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone }),
      });
      if (!res.ok) {
        setError((await res.json().catch(() => null))?.error ?? t('err.loginFailed'));
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setError(t('err.network'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 max-w-md mx-auto w-full px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-slate-600 font-semibold">
          <ArrowLeft className="w-4 h-4" />
          {t('nav.back')}
        </Link>
        <LanguageToggle tone="light" />
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
        <div className="w-12 h-12 rounded-2xl bg-malnad-100 flex items-center justify-center text-malnad-800 mb-4">
          <UserRound className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">{t('userLogin.title')}</h2>
        <p className="text-sm text-slate-500 mt-1">
          {t('userLogin.subtitle')}
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="user-name" className="block text-sm font-bold text-slate-700 mb-1.5">
              {t('userLogin.name')}
            </label>
            <input
              id="user-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('userLogin.namePlaceholder')}
              className="w-full py-3 px-3 text-base rounded-xl border border-slate-300 focus:outline-none focus:border-malnad-600"
              required
              minLength={2}
              maxLength={80}
            />
          </div>

          <div>
            <label htmlFor="user-phone" className="block text-sm font-bold text-slate-700 mb-1.5">
              {t('common.mobile')}
            </label>
            <div className="flex items-center rounded-xl border border-slate-300 focus-within:border-malnad-600 px-3">
              <span className="text-base font-semibold text-slate-500 mr-2 border-r border-slate-200 pr-2">+91</span>
              <input
                id="user-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="94812 34567"
                className="w-full py-3 text-base text-slate-900 focus:outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-malnad-700 hover:bg-malnad-800 text-white font-bold py-3.5 rounded-xl shadow-md transition disabled:opacity-50"
          >
            {loading ? t('userLogin.submitting') : t('userLogin.submit')}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{t('userLogin.privacy')}</span>
        </div>
      </div>

      <p className="text-center text-sm text-slate-500 mt-5">
        {t('userLogin.providerPrompt')}{' '}
        <Link href="/provider/login" className="text-amber-700 font-bold">
          {t('userLogin.providerLink')}
        </Link>
      </p>
    </div>
  );
}
