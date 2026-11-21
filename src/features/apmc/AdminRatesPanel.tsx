'use client';

import { useState } from 'react';
import { CheckCircle2, Save, TrendingUp } from 'lucide-react';
import { SAMPLE_APMC_RATES } from './data';
import { ApmcRate, validateRatePrices } from './types';

// Prototype only: edits stay in the browser until the APMC backend is built.
export default function AdminRatesPanel() {
  const [rates, setRates] = useState<ApmcRate[]>(SAMPLE_APMC_RATES);
  const [selectedRateId, setSelectedRateId] = useState<string>(SAMPLE_APMC_RATES[0]?.id ?? '');
  const selected = rates.find((r) => r.id === selectedRateId);
  const [maxPrice, setMaxPrice] = useState(String(selected?.max_price ?? ''));
  const [modalPrice, setModalPrice] = useState(String(selected?.modal_price ?? ''));
  const [minPrice, setMinPrice] = useState(String(selected?.min_price ?? ''));
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSelect = (id: string) => {
    setSelectedRateId(id);
    const found = rates.find((r) => r.id === id);
    if (found) {
      setMaxPrice(String(found.max_price));
      setModalPrice(String(found.modal_price));
      setMinPrice(String(found.min_price));
    }
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const [min, modal, max] = [minPrice, modalPrice, maxPrice].map(Number);
    const problem = validateRatePrices(min, modal, max);
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setRates((prev) =>
      prev.map((r) =>
        r.id === selectedRateId
          ? { ...r, min_price: min, modal_price: modal, max_price: max, rate_date: new Date().toISOString().split('T')[0] }
          : r,
      ),
    );
    setSuccess('ದರ ನವೀಕರಿಸಲಾಗಿದೆ (ಪ್ರೋಟೋಟೈಪ್ — ಸೇವ್ ಆಗುವುದಿಲ್ಲ).');
    setTimeout(() => setSuccess(''), 3000);
  };

  const priceField = (label: string, value: string, onChange: (v: string) => void) => (
    <div>
      <label className="block text-[11px] font-bold text-slate-700 mb-1">{label}</label>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full py-2 px-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900"
        required
      />
    </div>
  );

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
      <h3 className="font-bold text-sm text-slate-900 flex items-center gap-1.5 mb-1">
        <TrendingUp className="w-4 h-4 text-malnad-700" />
        APMC ದರ ನವೀಕರಿಸಿ (ಪ್ರೋಟೋಟೈಪ್)
      </h3>
      <p className="text-[11px] text-slate-500 mb-4">ಈ ವೈಶಿಷ್ಟ್ಯ ಇನ್ನೂ ಸಾರ್ವಜನಿಕವಾಗಿ ಬಿಡುಗಡೆಯಾಗಿಲ್ಲ.</p>

      {success && (
        <div className="mb-4 p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-green-600" />
          {success}
        </div>
      )}
      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <select
          value={selectedRateId}
          onChange={(e) => handleSelect(e.target.value)}
          className="w-full py-2.5 px-3 rounded-xl border border-slate-300 text-xs font-semibold"
        >
          {rates.map((r) => (
            <option key={r.id} value={r.id}>
              {r.market_name_kn} - {r.variety_kn} ({r.commodity_kn})
            </option>
          ))}
        </select>

        <div className="grid grid-cols-3 gap-2">
          {priceField('ಗರಿಷ್ಠ (Max)', maxPrice, setMaxPrice)}
          {priceField('ಮಾದರಿ (Modal)', modalPrice, setModalPrice)}
          {priceField('ಕನಿಷ್ಠ (Min)', minPrice, setMinPrice)}
        </div>

        <button
          type="submit"
          className="w-full mt-2 bg-malnad-700 hover:bg-malnad-800 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md transition"
        >
          <Save className="w-4 h-4" />
          <span>ದರ ನವೀಕರಿಸಿ</span>
        </button>
      </form>
    </div>
  );
}
