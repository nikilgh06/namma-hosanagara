'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      if (!res.ok) {
        setError((await res.json().catch(() => null))?.error ?? 'ಲಾಗಿನ್ ವಿಫಲವಾಗಿದೆ.');
        setPin('');
        return;
      }
      router.push('/admin');
    } catch {
      setError('ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-between max-w-md mx-auto w-full px-4 py-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white font-semibold mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ</span>
        </Link>

        <div className="bg-slate-800 rounded-3xl p-6 border border-slate-700 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-yellow-400/20 text-yellow-400 flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>

          <h2 className="text-xl font-bold text-white">
            ಅಡ್ಮಿನ್ ಲಾಗಿನ್ (Admin Portal)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            ಸೇವಾದಾರರನ್ನು ನಿರ್ವಹಿಸಲು ಅಧಿಕೃತ ಪಿನ್ ನಮೂದಿಸಿ.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-red-900/40 border border-red-700 text-xs text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-pin" className="block text-xs font-semibold text-slate-300 mb-1.5">
                ಅಡ್ಮಿನ್ ಸೆಕ್ಯೂರಿಟಿ ಪಿನ್
              </label>
              <input
                id="admin-pin"
                type="password"
                autoComplete="current-password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••••••"
                className="w-full py-3.5 px-4 bg-slate-900 text-center tracking-widest text-lg font-bold rounded-xl border border-slate-700 focus:outline-none focus:border-yellow-400 text-white"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-bold py-3.5 px-4 rounded-xl shadow-lg transition active:scale-95 disabled:opacity-50"
            >
              {loading ? 'ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...' : 'ಅಡ್ಮಿನ್ ಪ್ರವೇಶ (Enter Portal)'}
            </button>
          </form>
        </div>
      </div>

      <div className="text-center text-xs text-slate-500">
        ನಮ್ಮ ಹೊಸನಗರ • ಸುರಕ್ಷಿತ ಅಡ್ಮಿನ್ ಸಿಸ್ಟಮ್
      </div>
    </div>
  );
}
