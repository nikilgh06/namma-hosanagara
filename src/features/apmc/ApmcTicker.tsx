'use client';

import { useState } from 'react';
import { Share2, TrendingUp, Calendar } from 'lucide-react';
import { APP_URL } from '@/lib/config';
import { ApmcRate } from './types';

interface ApmcTickerProps {
  rates: ApmcRate[];
}

function formatKnDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('kn-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function ApmcTicker({ rates }: ApmcTickerProps) {
  const [selectedMarket, setSelectedMarket] = useState<string>('all');

  const markets = Array.from(
    new Map(rates.map((r) => [r.market_name_en, r.market_name_kn])).entries(),
  );

  const filteredRates = selectedMarket === 'all'
    ? rates
    : rates.filter((r) => r.market_name_en === selectedMarket);

  // Show the real date the prices are for, never an implied "today".
  const latestDate = rates.reduce((d, r) => (r.rate_date > d ? r.rate_date : d), '');
  const todayIso = new Date().toISOString().split('T')[0];
  const isToday = latestDate === todayIso;

  const handleShareOnWhatsApp = () => {
    let message = `🌾 *ಮಲೆನಾಡು ಅಡಿಕೆ & ಭತ್ತ ಮಾರ್ಕೆಟ್ ದರ* (${formatKnDate(latestDate)})\n\n`;

    filteredRates.forEach((r) => {
      message += `📍 *${r.market_name_kn}* (${r.commodity_kn} - ${r.variety_kn})\n`;
      message += `   ಗರಿಷ್ಠ ದರ: *₹${r.max_price.toLocaleString('en-IN')}* / ಕ್ವಿಂಟಾಲ್\n`;
      message += `   ಮಾದರಿ ದರ: ₹${r.modal_price.toLocaleString('en-IN')} | ಕನಿಷ್ಠ: ₹${r.min_price.toLocaleString('en-IN')}\n\n`;
    });

    message += `⚡ ಹೊಸನಗರ ತಾಲೂಕಿನ ಅಡಿಕೆ ಕೊನೆ ಕೀಳುವವರು, ಮೆಕ್ಯಾನಿಕ್, ಬೋರ್ವೆಲ್, ಪೈಪ್ ರಿಪೇರಿ ನಂಬರ್‌ಗಳಿಗಾಗಿ ಕ್ಲಿಕ್ ಮಾಡಿ:\n`;
    message += `👉 ${APP_URL}\n`;
    message += `_(ನಮ್ಮ ಹೊಸನಗರ - ರೈತರ ಉಪಯುಕ್ತ ಮಾಹಿತಿ)_`;

    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  if (rates.length === 0) return null;

  return (
    <div className="bg-gradient-to-br from-malnad-900 via-malnad-800 to-malnad-950 text-white rounded-2xl p-4 shadow-lg border border-malnad-700/50 my-3">
      {/* Header with WhatsApp Share */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 rounded-lg bg-yellow-400/20 text-yellow-300">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              APMC ಮಾರ್ಕೆಟ್ ದರ
              {isToday && <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>}
            </h2>
            <p className={`text-[11px] flex items-center gap-1 ${isToday ? 'text-malnad-300' : 'text-amber-300'}`}>
              <Calendar className="w-3 h-3" />
              {formatKnDate(latestDate)} ರ ದರ (ಕ್ವಿಂಟಾಲ್‌ಗೆ)
            </p>
          </div>
        </div>

        <button
          onClick={handleShareOnWhatsApp}
          className="flex items-center gap-1.5 bg-green-600 hover:bg-green-500 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-md transition transform active:scale-95"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>ವಾಟ್ಸಾಪ್ ಶೇರ್</span>
        </button>
      </div>

      {/* Market Selector Chips */}
      <div className="flex gap-1.5 my-3 overflow-x-auto no-scrollbar">
        {[['all', 'ಎಲ್ಲಾ ಮಾರುಕಟ್ಟೆ'] as const, ...markets].map(([en, kn]) => (
          <button
            key={en}
            onClick={() => setSelectedMarket(en)}
            className={`text-xs px-2.5 py-1 rounded-lg font-medium transition whitespace-nowrap ${
              selectedMarket === en
                ? 'bg-yellow-400 text-malnad-950 font-bold'
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            {kn}
          </button>
        ))}
      </div>

      {/* Rates Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
        {filteredRates.map((rate) => (
          <div
            key={rate.id}
            className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10 flex flex-col justify-between"
          >
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] bg-malnad-700/80 text-yellow-300 font-semibold px-2 py-0.5 rounded-md inline-block">
                  {rate.market_name_kn}
                </span>
                <p className="font-bold text-sm text-white mt-1">
                  {rate.variety_kn} ({rate.commodity_kn})
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-gray-300 uppercase tracking-wider block">ಗರಿಷ್ಠ ದರ</span>
                <span className="text-lg font-black text-yellow-300">
                  ₹{rate.max_price.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="mt-2 pt-2 border-t border-white/10 flex justify-between text-[11px] text-malnad-200">
              <span>ಮಾದರಿ: ₹{rate.modal_price.toLocaleString('en-IN')}</span>
              <span>ಕನಿಷ್ಠ: ₹{rate.min_price.toLocaleString('en-IN')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
