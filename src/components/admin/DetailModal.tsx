'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getCategory, getLocation } from '@/lib/catalog';
import { AuditEntry, ServiceProvider } from '@/lib/types';
import type { ProviderStats } from '@/lib/server/db';

type Target = { kind: 'provider' | 'user'; id: string } | null;

interface ProviderDetail {
  provider: ServiceProvider;
  stats: ProviderStats;
  reports: { id: string; reason: string; resolved: boolean; at: string; reporter: string }[];
  ratings: { up: number; down: number };
  savedBy: number;
  history: AuditEntry[];
}

interface UserDetail {
  user: { id: string; name: string; erased: boolean; created_at: string; last_seen_at: string };
  saved: { id: string; name: string }[];
  contacts: { provider: string; channel: string; at: string }[];
  ratings: { provider: string; vote: string; at: string }[];
  reports: { provider: string; reason: string; resolved: boolean; at: string }[];
}

const when = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 border-b border-slate-100 text-xs">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span className="text-slate-900 text-right break-words min-w-0">{value || '—'}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-4">
      <h4 className="text-xs font-black text-slate-700 uppercase tracking-wide mb-1">{title}</h4>
      {children}
    </section>
  );
}

// Full record for the admin: everything about one provider or one villager.
export default function DetailModal({ target, onClose }: { target: Target; onClose: () => void }) {
  const [data, setData] = useState<ProviderDetail | UserDetail | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    fetch(`/api/admin/${target.kind === 'provider' ? 'providers' : 'users'}/${target.id}`)
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) throw new Error();
        setData(await res.json());
      })
      .catch(() => !cancelled && setError('ಲೋಡ್ ಆಗಲಿಲ್ಲ (Could not load)'));
    return () => {
      cancelled = true;
      setData(null);
      setError('');
    };
  }, [target]);

  if (!target) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center" onClick={onClose} role="dialog" aria-modal="true">
      <div className="bg-white w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900">{target.kind === 'provider' ? 'ಸೇವಾದಾರರ ವಿವರ · Provider details' : 'ಗ್ರಾಹಕರ ವಿವರ · User details'}</h3>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <p className="text-sm text-red-600 mt-4">{error}</p>}
        {!data && !error && <p className="text-sm text-slate-500 mt-4">ಲೋಡ್ ಆಗುತ್ತಿದೆ...</p>}

        {data && 'provider' in data && <ProviderBody d={data} />}
        {data && 'user' in data && <UserBody d={data} />}
      </div>
    </div>
  );
}

function ProviderBody({ d }: { d: ProviderDetail }) {
  const p = d.provider;
  const area = p.serves_entire_taluk
    ? 'Whole taluk'
    : [p.base_location_id, ...(p.service_village_ids ?? [])].map((id) => getLocation(id)?.village_name_en).join(', ');
  return (
    <>
      <p className="mt-3 text-base font-bold text-slate-900">{p.name_kn}</p>
      <p className="text-xs text-slate-500">{p.name_en}</p>

      <Section title="Status">
        <Row label="Status" value={`${p.status}${p.archived_at ? ' · archived' : ''}${p.erased_at ? ' · erased' : ''}`} />
        <Row label="Submitted" value={when(p.created_at)} />
        <Row label="Reviewed" value={when(p.reviewed_at)} />
        <Row label="Verified" value={when(p.verified_at)} />
        {p.review_note && <Row label="Rejection reason" value={p.review_note} />}
        <Row label="Available today" value={p.is_available_today ? 'Yes' : p.busy_until ? `Busy until ${p.busy_until}` : 'Busy'} />
        <Row label="Consent given" value={when(p.consent_at)} />
      </Section>

      <Section title="Contact & place">
        <Row label="Phone" value={p.primary_phone} />
        <Row label="WhatsApp" value={p.whatsapp_number} />
        <Row label="Taluk / village" value={`${p.taluk_name_en} / ${p.village_name_en}`} />
        <Row label="Landmark" value={p.short_address_kn} />
        <Row
          label="GPS"
          value={
            p.location ? (
              <a className="text-malnad-700 font-bold" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps?q=${p.location.lat},${p.location.lng}`}>
                Open map (±{p.location.accuracy_m ?? '?'} m){p.show_on_map ? ' · public directions' : ''}
              </a>
            ) : (
              'Not added'
            )
          }
        />
      </Section>

      <Section title="Services">
        <Row label="Main service" value={getCategory(p.category_id)?.name_en} />
        <Row label="Extra services" value={(p.extra_category_ids ?? []).map((id) => getCategory(id)?.name_en).join(', ')} />
        <Row label="Service area" value={area} />
        <Row label="Experience" value={p.experience_years !== undefined ? `${p.experience_years} years` : ''} />
        <Row label="Team size" value={p.team_size} />
        <Row label="Charges" value={p.charges_note} />
        <Row label="About" value={p.description_kn} />
      </Section>

      <Section title="Performance">
        <Row label="Leads (7 / 30 days / all time)" value={`${d.stats.leads7d} / ${d.stats.leads30d} / ${p.total_calls_count}`} />
        <Row label="Ratings 👍 / 👎" value={`${d.ratings.up} / ${d.ratings.down}`} />
        <Row label="Saved by users" value={d.savedBy} />
        <Row label="Open complaints" value={d.stats.openReports} />
      </Section>

      <Section title={`Complaints (${d.reports.length})`}>
        {d.reports.length === 0 ? (
          <p className="text-xs text-slate-500">None</p>
        ) : (
          d.reports.map((r) => <Row key={r.id} label={`${r.reason}${r.resolved ? ' ✓' : ''}`} value={`${r.reporter} · ${when(r.at)}`} />)
        )}
      </Section>

      <Section title="Change history">
        {d.history.length === 0 ? (
          <p className="text-xs text-slate-500">No changes recorded</p>
        ) : (
          d.history.map((h, i) => (
            <div key={i} className="py-1.5 border-b border-slate-100 text-xs">
              <span className="font-bold">{h.action}</span> <span className="text-slate-400">{when(h.at)} · {h.actor}</span>
              {h.detail && <p className="text-slate-600 break-all">{h.detail}</p>}
            </div>
          ))
        )}
      </Section>
    </>
  );
}

function UserBody({ d }: { d: UserDetail }) {
  return (
    <>
      <p className="mt-3 text-base font-bold text-slate-900">{d.user.name}</p>
      <p className="text-xs text-slate-500">Phone hidden for privacy{d.user.erased ? ' · data erased' : ''}</p>
      <Section title="Account">
        <Row label="Joined" value={when(d.user.created_at)} />
        <Row label="Last seen" value={when(d.user.last_seen_at)} />
      </Section>
      <Section title={`Saved providers (${d.saved.length})`}>
        {d.saved.length === 0 ? <p className="text-xs text-slate-500">None</p> : d.saved.map((s) => <Row key={s.id} label="⭐" value={s.name} />)}
      </Section>
      <Section title={`Recent contacts (${d.contacts.length})`}>
        {d.contacts.length === 0 ? <p className="text-xs text-slate-500">None</p> : d.contacts.map((c, i) => <Row key={i} label={c.channel} value={`${c.provider} · ${when(c.at)}`} />)}
      </Section>
      <Section title={`Ratings given (${d.ratings.length})`}>
        {d.ratings.length === 0 ? <p className="text-xs text-slate-500">None</p> : d.ratings.map((r, i) => <Row key={i} label={r.vote === 'up' ? '👍' : '👎'} value={`${r.provider} · ${when(r.at)}`} />)}
      </Section>
      <Section title={`Complaints filed (${d.reports.length})`}>
        {d.reports.length === 0 ? <p className="text-xs text-slate-500">None</p> : d.reports.map((r, i) => <Row key={i} label={`${r.reason}${r.resolved ? ' ✓' : ''}`} value={`${r.provider} · ${when(r.at)}`} />)}
      </Section>
    </>
  );
}
