'use client';

import { useEffect, useState } from 'react';
import { CATEGORIES, getCategory } from '@/lib/catalog';

interface Analytics {
  totals: {
    verified: number;
    pending: number;
    rejected: number;
    archived: number;
    users: number;
    contacts30d: number;
    leadsAllTime: number;
    up: number;
    down: number;
    openReports: number;
    withGps: number;
    availableToday: number;
    avgReviewHours: number | null;
  };
  perDay: { date: string; call: number; whatsapp: number; signups: number; users: number }[];
  byCategory: { category_id: string; providers: number; contacts: number }[];
  byVillage: { village: string; providers: number; contacts: number }[];
  topSearches: { q: string; count: number; zero: number }[];
  missedSearches: { q: string; count: number; zero: number }[];
}

function Tile({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm min-w-0">
      <p className="text-[11px] text-slate-500 font-semibold">{label}</p>
      <p className="text-xl font-black text-slate-900">{value}</p>
      {sub && <p className="text-[11px] text-slate-400">{sub}</p>}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
      <h3 className="font-bold text-sm text-slate-900 mb-2">{title}</h3>
      {children}
    </div>
  );
}

// One bar per day; `parts` stack bottom-up.
function DailyBars({ rows, parts }: { rows: Analytics['perDay']; parts: { key: 'call' | 'whatsapp' | 'signups' | 'users'; color: string; label: string }[] }) {
  const peak = Math.max(1, ...rows.map((r) => parts.reduce((n, p) => n + r[p.key], 0)));
  return (
    <>
      <div className="flex items-end gap-[2px] h-28" role="img" aria-label={parts.map((p) => p.label).join(', ')}>
        {rows.map((r) => (
          <div key={r.date} className="flex-1 flex flex-col-reverse h-full" title={`${r.date}: ${parts.map((p) => `${p.label} ${r[p.key]}`).join(', ')}`}>
            {parts.map((p) => (
              <div key={p.key} className={p.color} style={{ height: `${(r[p.key] / peak) * 100}%` }} />
            ))}
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-slate-400 mt-1">
        <span>{rows[0]?.date.slice(5)}</span>
        <span className="flex gap-3">
          {parts.map((p) => (
            <span key={p.key} className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-sm ${p.color}`} />
              {p.label} ({rows.reduce((n, r) => n + r[p.key], 0)})
            </span>
          ))}
        </span>
        <span>{rows.at(-1)?.date.slice(5)}</span>
      </div>
    </>
  );
}

export default function AnalyticsPanel() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch('/api/admin/analytics')
      .then(async (res) => (res.ok ? setData(await res.json()) : setError(true)))
      .catch(() => setError(true));
  }, []);

  if (error) return <p className="text-center text-sm text-red-600 py-6">ಲೋಡ್ ಆಗಲಿಲ್ಲ (Could not load analytics)</p>;
  if (!data) return <p className="text-center text-sm text-slate-500 py-6">ಲೋಡ್ ಆಗುತ್ತಿದೆ...</p>;

  const { totals: t } = data;
  const covered = new Set(data.byCategory.map((c) => c.category_id));
  const gaps = CATEGORIES.filter((c) => !covered.has(c.id));
  const maxCat = Math.max(1, ...data.byCategory.map((c) => c.contacts));

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <Tile label="ಪರಿಶೀಲಿತ · Verified" value={t.verified} sub={`${t.availableToday} available today`} />
        <Tile label="ಬಾಕಿ · Pending" value={t.pending} sub={t.avgReviewHours !== null ? `avg review ${t.avgReviewHours} h` : 'no reviews yet'} />
        <Tile label="ಗ್ರಾಹಕರು · Users" value={t.users} />
        <Tile label="ಸಂಪರ್ಕ 30 ದಿನ · Contacts" value={t.contacts30d} sub={`${t.leadsAllTime} leads all time`} />
        <Tile label="👍 / 👎" value={`${t.up} / ${t.down}`} sub={t.up + t.down > 0 ? `${Math.round((t.up / (t.up + t.down)) * 100)}% positive` : 'no ratings yet'} />
        <Tile label="ದೂರು · Open complaints" value={t.openReports} sub={`${t.rejected} rejected · ${t.archived} archived`} />
      </div>
      <p className="text-[11px] text-slate-500 px-1">
        GPS added: {t.withGps} of {t.verified + t.pending + t.rejected} providers
      </p>

      <Card title="ಗ್ರಾಹಕರ ಸಂಪರ್ಕ · Contacts per day (30 days)">
        <DailyBars
          rows={data.perDay}
          parts={[
            { key: 'call', color: 'bg-malnad-700', label: 'Call' },
            { key: 'whatsapp', color: 'bg-emerald-400', label: 'WhatsApp' },
          ]}
        />
      </Card>

      <Card title="ಹೊಸ ನೋಂದಣಿ · New sign-ups per day (30 days)">
        <DailyBars
          rows={data.perDay}
          parts={[
            { key: 'signups', color: 'bg-amber-500', label: 'Providers' },
            { key: 'users', color: 'bg-sky-500', label: 'Users' },
          ]}
        />
      </Card>

      <Card title="ಸೇವೆಗಳು · Services by contacts (contacts · providers)">
        {data.byCategory.length === 0 ? (
          <p className="text-xs text-slate-500">No verified providers yet</p>
        ) : (
          <div className="space-y-1.5">
            {data.byCategory.map((c) => (
              <div key={c.category_id} className="text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-800 min-w-0 truncate">{getCategory(c.category_id)?.name_en}</span>
                  <span className="text-slate-500 shrink-0">{c.contacts} · {c.providers}p</span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-malnad-600" style={{ width: `${(c.contacts / maxCat) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title={`ಕೊರತೆ · Services with no verified provider (${gaps.length})`}>
        <p className="text-[11px] text-slate-500 mb-1.5">Recruit for these first.</p>
        <div className="flex flex-wrap gap-1.5">
          {gaps.map((c) => (
            <span key={c.id} className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-red-50 text-red-800">{c.name_en}</span>
          ))}
          {gaps.length === 0 && <span className="text-xs text-emerald-700">Every service has at least one provider 🎉</span>}
        </div>
      </Card>

      <Card title="ಊರುಗಳು · Top villages by contacts">
        {data.byVillage.length === 0 ? (
          <p className="text-xs text-slate-500">No data yet</p>
        ) : (
          data.byVillage.map((v) => (
            <div key={v.village} className="flex justify-between gap-2 text-xs py-1 border-b border-slate-100">
              <span className="min-w-0 truncate">{v.village}</span>
              <span className="text-slate-500 shrink-0">{v.contacts} contacts · {v.providers}p</span>
            </div>
          ))
        )}
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card title="ಹುಡುಕಾಟ · Top searches">
          {data.topSearches.length === 0 ? (
            <p className="text-xs text-slate-500">No searches yet</p>
          ) : (
            data.topSearches.map((s) => (
              <div key={s.q} className="flex justify-between text-xs py-1 border-b border-slate-100">
                <span className="truncate">{s.q}</span>
                <span className="text-slate-500 shrink-0 ml-2">{s.count}×</span>
              </div>
            ))
          )}
        </Card>
        <Card title="ಸಿಗದ ಹುಡುಕಾಟ · Searches with no result">
          <p className="text-[11px] text-slate-500 mb-1">What people want but can&apos;t find.</p>
          {data.missedSearches.length === 0 ? (
            <p className="text-xs text-slate-500">None yet</p>
          ) : (
            data.missedSearches.map((s) => (
              <div key={s.q} className="flex justify-between text-xs py-1 border-b border-slate-100">
                <span className="truncate">{s.q}</span>
                <span className="text-red-600 shrink-0 ml-2">{s.zero}× none</span>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}
