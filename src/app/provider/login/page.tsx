'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Wrench, ArrowLeft, ShieldCheck, CheckCircle2, UserPlus } from 'lucide-react';
import LanguageToggle from '@/components/LanguageToggle';
import { useT } from '@/components/LanguageProvider';

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; data: Record<string, string> }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

export default function ProviderLoginPage() {
  const router = useRouter();
  const { t } = useT();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [devCode, setDevCode] = useState('');

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { ok, data } = await postJson('/api/provider/otp/request', { phone });
      if (!ok) {
        setError(data.error ?? t('plogin.otpSendFailed'));
        return;
      }
      setDevCode(data.devCode ?? '');
      setStep('otp');
      setSuccess(t('plogin.otpSent', { phone }));
    } catch {
      setError(t('err.network'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { ok, data } = await postJson('/api/provider/otp/verify', { phone, code: otp });
      if (!ok) {
        setError(data.error ?? t('plogin.otpWrong'));
        return;
      }
      router.push('/provider/dashboard');
    } catch {
      setError(t('err.network'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between max-w-md mx-auto px-4 py-6">
      <div>
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('nav.back')}</span>
          </Link>
          <LanguageToggle tone="light" />
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800 mb-4">
            <Wrench className="w-6 h-6" />
          </div>

          <h2 className="text-xl font-bold text-slate-900">
            {step === 'phone' ? t('plogin.title') : t('plogin.otpTitle')}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {step === 'phone' ? t('plogin.subtitle') : t('plogin.otpSubtitle')}
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-4 p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
              {success}
            </div>
          )}

          {devCode && step === 'otp' && (
            <div className="mt-2 p-2 rounded-lg bg-slate-100 text-[11px] text-slate-600 text-center font-mono">
              DEV mode OTP: {devCode}
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('plogin.phoneLabel')}
                </label>
                <div className="flex items-center rounded-xl border border-slate-300 focus-within:border-amber-600 focus-within:ring-2 focus-within:ring-amber-100 transition px-3">
                  <span className="text-sm font-semibold text-slate-500 mr-2 border-r border-slate-200 pr-2">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="94812 34501"
                    className="w-full py-3 text-sm text-slate-900 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 px-4 rounded-xl shadow-md transition disabled:opacity-50"
              >
                {loading ? t('plogin.sending') : t('plogin.sendOtp')}
              </button>

              <div className="pt-4 border-t border-slate-100 text-center">
                <p className="text-xs text-slate-500 mb-2">{t('plogin.notRegistered')}</p>
                <Link
                  href="/provider/register"
                  className="inline-flex items-center gap-1.5 text-sm text-malnad-700 font-bold hover:underline"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t('plogin.registerLink')}</span>
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('plogin.otpLabel')}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••••"
                  className="w-full py-3 px-3 text-center tracking-widest text-lg font-bold rounded-xl border border-slate-300 focus:outline-none focus:border-amber-600"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 px-4 rounded-xl shadow-md transition disabled:opacity-50"
              >
                {loading ? t('plogin.verifying') : t('plogin.verify')}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('phone');
                  setOtp('');
                  setSuccess('');
                }}
                className="w-full text-xs text-slate-500 hover:text-slate-800 font-semibold text-center"
              >
                {t('plogin.changeNumber')}
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>{t('plogin.footer')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
