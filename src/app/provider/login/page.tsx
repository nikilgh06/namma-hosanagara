'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Wrench, ArrowLeft, ShieldCheck, CheckCircle2 } from 'lucide-react';
import LanguageToggle from '@/components/LanguageToggle';
import { useT } from '@/components/LanguageProvider';
import { PROVIDER_LOGIN_MODE, SUPPORT_WHATSAPP } from '@/lib/config';
import { whatsappUrl } from '@/lib/phone';

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; data: Record<string, string> }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

// One door for every provider: enter the phone first. Existing providers land on
// their dashboard (after a PIN or OTP, depending on the mode); new numbers go on
// to the registration form for that phone.
export default function ProviderLoginPage() {
  const router = useRouter();
  const { t } = useT();
  const [phone, setPhone] = useState('');
  const [secret, setSecret] = useState('');
  const [step, setStep] = useState<'phone' | 'pin' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [devCode, setDevCode] = useState('');

  const go = (next: string | undefined) => router.push(next === 'register' ? '/provider/register' : '/provider/dashboard');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (step === 'phone') {
        const { ok, data } = await postJson('/api/provider/start', { phone });
        if (!ok) return setError(data.error ?? t('err.loginFailed'));
        if (data.next === 'pin' || data.next === 'otp') {
          setDevCode(data.devCode ?? '');
          setStep(data.next);
          return;
        }
        return go(data.next);
      }
      const url = step === 'pin' ? '/api/provider/pin-login' : '/api/provider/otp/verify';
      const { ok, data } = await postJson(url, step === 'pin' ? { phone, pin: secret } : { phone, code: secret });
      if (!ok) {
        setSecret('');
        return setError(data.error ?? t('err.loginFailed'));
      }
      go(data.next);
    } catch {
      setError(t('err.network'));
    } finally {
      setLoading(false);
    }
  };

  const secretLength = step === 'pin' ? 4 : 6;

  return (
    <div className="min-h-screen bg-slate-50 max-w-md mx-auto w-full px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 font-semibold">
          <ArrowLeft className="w-4 h-4" />
          <span>{t('nav.back')}</span>
        </Link>
        <LanguageToggle tone="light" />
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-800 mb-4">
          <Wrench className="w-6 h-6" />
        </div>

        <h2 className="text-xl font-bold text-slate-900">{step === 'otp' ? t('plogin.otpTitle') : t('plogin.title')}</h2>
        <p className="text-sm text-slate-500 mt-1">
          {step === 'phone' ? t('plogin.startSubtitle') : step === 'pin' ? t('plogin.pinSubtitle') : t('plogin.otpSubtitle')}
        </p>

        {PROVIDER_LOGIN_MODE === 'phone' && (
          <p className="mt-3 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">{t('plogin.testMode')}</p>
        )}

        {error && <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

        {step === 'otp' && (
          <div className="mt-4 p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {t('plogin.otpSent', { phone })}
          </div>
        )}
        {devCode && step === 'otp' && (
          <p className="mt-2 p-2 rounded-lg bg-slate-100 text-[11px] text-slate-600 text-center font-mono">DEV mode OTP: {devCode}</p>
        )}

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="pl-phone" className="block text-xs font-bold text-slate-700 mb-1.5">{t('plogin.phoneLabel')}</label>
            <div className="flex items-center rounded-xl border border-slate-300 focus-within:border-amber-600 px-3">
              <span className="text-sm font-semibold text-slate-500 mr-2 border-r border-slate-200 pr-2">+91</span>
              <input
                id="pl-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                value={phone}
                readOnly={step !== 'phone'}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="94812 34567"
                className="w-full py-3 text-base text-slate-900 focus:outline-none read-only:text-slate-500"
                required
              />
            </div>
          </div>

          {step !== 'phone' && (
            <div>
              <label htmlFor="pl-secret" className="block text-xs font-bold text-slate-700 mb-1.5">
                {step === 'pin' ? t('plogin.pinLabel') : t('plogin.otpLabel')}
              </label>
              <input
                id="pl-secret"
                type={step === 'pin' ? 'password' : 'text'}
                inputMode="numeric"
                autoComplete={step === 'pin' ? 'current-password' : 'one-time-code'}
                pattern={`[0-9]{${secretLength}}`}
                maxLength={secretLength}
                value={secret}
                onChange={(e) => setSecret(e.target.value.replace(/\D/g, ''))}
                className="w-full py-3 px-3 text-center tracking-[0.4em] text-lg font-bold rounded-xl border border-slate-300 focus:outline-none focus:border-amber-600"
                autoFocus
                required
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-md transition disabled:opacity-50"
          >
            {loading ? t('plogin.verifying') : step === 'phone' ? t('plogin.continue') : t('plogin.verify')}
          </button>

          {step !== 'phone' && (
            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setSecret('');
                setError('');
              }}
              className="w-full text-xs text-slate-500 hover:text-slate-800 font-semibold text-center"
            >
              {t('plogin.changeNumber')}
            </button>
          )}

          {step === 'pin' && (
            <p className="text-xs text-slate-500 text-center">
              {t('plogin.forgotPin')}{' '}
              {SUPPORT_WHATSAPP ? (
                <a href={whatsappUrl(SUPPORT_WHATSAPP, t('plogin.forgotPinText', { phone }))} target="_blank" rel="noopener noreferrer" className="text-emerald-700 font-bold">
                  {t('plogin.askAdmin')}
                </a>
              ) : (
                t('plogin.askAdmin')
              )}
            </p>
          )}
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>{t('plogin.footer')}</span>
        </div>
      </div>
    </div>
  );
}
