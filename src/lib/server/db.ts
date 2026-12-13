import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { cache } from 'react';
import { getLocation, isLaunchedTaluk } from '../catalog';
import { distanceKm } from '../geo';
import {
  AppUser,
  AuditEntry,
  ContactChannel,
  ContactEvent,
  ListedProvider,
  ProviderRecord,
  ProviderReport,
  ProviderStatus,
  Rating,
  RatingVote,
  ReportReason,
  ServiceProvider,
} from '../types';
import { ProfileInput, ProviderInput } from '../validation';
import { DEV_DEMO_PIN, seedProviders } from './seed';
import { hashPin } from './pin';
import { getServerDatabase } from './supabase';

// Vercel uses the shared Supabase store. Local development and single-server
// installs can continue to use the JSON file.

interface DbShape {
  providers: ProviderRecord[];
  users: AppUser[];
  contacts: ContactEvent[];
  ratings: Rating[];
  reports: ProviderReport[];
  audit: AuditEntry[];
  // Aggregated search terms (no user identity): what people look for and miss.
  searches: Record<string, SearchStat>;
}

export interface SearchStat {
  q: string;
  count: number;
  zero: number; // times it returned nothing
  last_at: string;
}

// Bounded logs: the file is rewritten on every change, so it must not grow forever.
const MAX_CONTACT_EVENTS = 20_000;
const MAX_AUDIT_ENTRIES = 5_000;
const BACKUPS_KEPT = 14;

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

// Next bundles each route separately, so module-level state isn't shared
// between routes. Keep the parsed copy and the write queue on globalThis.
const globalStore = globalThis as unknown as {
  __nhWriteQueue?: Promise<unknown>;
  __nhCache?: { mtimeMs: number; db: DbShape };
  __nhLastBackupDay?: string;
};

// YYYY-MM-DD in India, whatever the server's timezone.
export function todayIST(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

function normalize(db: Partial<DbShape>): DbShape {
  // Older files predate users/contacts/ratings/reports/audit.
  return {
    providers: db.providers ?? [],
    users: db.users ?? [],
    contacts: db.contacts ?? [],
    ratings: db.ratings ?? [],
    reports: db.reports ?? [],
    audit: db.audit ?? [],
    searches: db.searches ?? {},
  };
}

// Parsing the whole file on every request was the main cost per page; re-read
// only when the file's mtime changes (e.g. edited by hand or another process).
async function loadLocal(): Promise<DbShape> {
  try {
    const { mtimeMs } = await fs.stat(DB_FILE);
    const cached = globalStore.__nhCache;
    if (cached && cached.mtimeMs === mtimeMs) return cached.db;
    const db = normalize(JSON.parse(await fs.readFile(DB_FILE, 'utf8')));
    globalStore.__nhCache = { mtimeMs, db };
    return db;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    const providers = process.env.NODE_ENV === 'production' ? [] : seedProviders();
    if (providers.length > 0) {
      // Dev sample providers share one demo PIN so PIN login can be tried at once.
      const demoHash = await hashPin(DEV_DEMO_PIN);
      for (const p of providers) p.pin_hash = demoHash;
    }
    const fresh = normalize({ providers });
    await persist(fresh);
    return fresh;
  }
}

type ServerDatabase = NonNullable<ReturnType<typeof getServerDatabase>>;

async function readRemote(db: ServerDatabase) {
  const { data, error } = await db.from('directory_store').select('revision, state').eq('id', 1).single();
  if (error) throw new Error(`Directory database read failed (${error.code})`);
  return { revision: data.revision as string, state: normalize(data.state) };
}

const load = cache(async (): Promise<DbShape> => {
  const remote = getServerDatabase();
  return remote ? (await readRemote(remote)).state : loadLocal();
});

async function backupOncePerDay(): Promise<void> {
  const day = todayIST();
  if (globalStore.__nhLastBackupDay === day) return;
  globalStore.__nhLastBackupDay = day;
  try {
    await fs.mkdir(BACKUP_DIR, { recursive: true });
    await fs.copyFile(DB_FILE, path.join(BACKUP_DIR, `db-${day}.json`));
    const files = (await fs.readdir(BACKUP_DIR)).filter((f) => f.startsWith('db-')).sort();
    await Promise.all(files.slice(0, -BACKUPS_KEPT).map((f) => fs.unlink(path.join(BACKUP_DIR, f))));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') console.error('backup failed', err);
  }
}

async function persist(db: DbShape): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await backupOncePerDay();
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db));
  await fs.rename(tmp, DB_FILE);
  const { mtimeMs } = await fs.stat(DB_FILE);
  globalStore.__nhCache = { mtimeMs, db };
}

type Change<T> = (db: DbShape, skip: () => void) => T;

async function mutateRemote<T>(remote: ServerDatabase, fn: Change<T>): Promise<T> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { revision, state } = await readRemote(remote);
    let skipped = false;
    const result = fn(state, () => { skipped = true; });
    if (skipped) return result;

    const { data, error } = await remote.from('directory_store')
      .update({ revision: randomUUID(), state })
      .eq('id', 1)
      .eq('revision', revision)
      .select('id')
      .maybeSingle();
    if (error) throw new Error(`Directory database write failed (${error.code})`);
    if (data) return result;

    // A concurrent writer won. Replay the in-memory change on the latest state.
    await delay(Math.random() * Math.min(250, 15 * 2 ** attempt));
  }
  throw new Error('Directory database is busy. Please retry.');
}

// Call `skip()` when nothing changed to avoid a rewrite.
function mutate<T>(fn: Change<T>): Promise<T> {
  const remote = getServerDatabase();
  if (remote) return mutateRemote(remote, fn);

  const run = (globalStore.__nhWriteQueue ?? Promise.resolve()).then(async () => {
    const db = await loadLocal();
    let skipped = false;
    try {
      const result = fn(db, () => {
        skipped = true;
      });
      if (!skipped) await persist(db);
      return result;
    } catch (err) {
      // The cached object may be half-changed; force a re-read from disk.
      globalStore.__nhCache = undefined;
      throw err;
    }
  });
  globalStore.__nhWriteQueue = run.catch(() => undefined);
  return run;
}

export function isBusy(p: Pick<ProviderRecord, 'is_available_today' | 'busy_until'>, today = todayIST()): boolean {
  return !p.is_available_today || (p.busy_until !== undefined && p.busy_until >= today);
}

function withLocation(record: ProviderRecord): ServiceProvider {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { pin_hash, ...p } = record;
  const loc = getLocation(p.base_location_id);
  return {
    ...p,
    // Effective availability: a past busy_until date no longer counts.
    is_available_today: !isBusy(p),
    busy_until: p.busy_until && p.busy_until >= todayIST() ? p.busy_until : undefined,
    taluk_name_kn: loc?.taluk_name_kn ?? '',
    taluk_name_en: loc?.taluk_name_en ?? '',
    village_name_kn: loc?.village_name_kn ?? '',
    village_name_en: loc?.village_name_en ?? '',
  };
}

// Verified providers in launched taluks — the only ones the public may see.
export async function listPublicProviders(): Promise<ServiceProvider[]> {
  const { providers } = await load();
  return providers
    .map(withLocation)
    .filter((p) => p.status === 'verified' && !p.archived_at && !p.erased_at && isLaunchedTaluk(p.taluk_name_en));
}

export async function listAllProviders(): Promise<ServiceProvider[]> {
  const { providers } = await load();
  return providers
    .map(withLocation)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getProviderById(id: string): Promise<ServiceProvider | null> {
  const { providers } = await load();
  const p = providers.find((x) => x.id === id);
  return p ? withLocation(p) : null;
}

export async function getProviderByPhone(phone: string): Promise<ServiceProvider | null> {
  const { providers } = await load();
  const p = providers.find((x) => x.primary_phone === phone);
  return p ? withLocation(p) : null;
}

// Login lookup: the only place the PIN hash leaves this module.
export async function getProviderAuth(
  phone: string,
): Promise<{ id: string; pin_hash?: string; archived: boolean } | null> {
  const { providers } = await load();
  const p = providers.find((x) => x.primary_phone === phone && !x.erased_at);
  return p ? { id: p.id, pin_hash: p.pin_hash, archived: Boolean(p.archived_at) } : null;
}

export function setProviderPin(id: string, pinHash: string): Promise<boolean> {
  return mutate((db, skip) => {
    const p = db.providers.find((x) => x.id === id && !x.erased_at);
    if (!p) {
      skip();
      return false;
    }
    p.pin_hash = pinHash;
    p.updated_at = new Date().toISOString();
    return true;
  });
}

// Field-level before/after for the audit log.
export function diffFields(before: object, after: object, keys: string[]): string {
  const b = before as Record<string, unknown>;
  const a = after as Record<string, unknown>;
  const changes = keys
    .filter((k) => JSON.stringify(b[k]) !== JSON.stringify(a[k]))
    .map((k) => `${k}: ${JSON.stringify(b[k] ?? null)} → ${JSON.stringify(a[k] ?? null)}`);
  return changes.join('; ').slice(0, 1000);
}

export class DuplicatePhoneError extends Error {}

export function createProvider(
  input: ProviderInput,
  opts: { status: ProviderStatus; consent: boolean; pinHash?: string },
): Promise<ServiceProvider> {
  return mutate((db) => {
    if (db.providers.some((p) => p.primary_phone === input.primary_phone)) {
      throw new DuplicatePhoneError();
    }
    const now = new Date().toISOString();
    const { location, ...rest } = input;
    const record: ProviderRecord = {
      ...rest,
      location: location ?? undefined,
      show_on_map: Boolean(location) && input.show_on_map,
      id: randomUUID(),
      status: opts.status,
      is_available_today: true,
      total_calls_count: 0,
      thumbs_up_count: 0,
      consent_at: opts.consent ? now : undefined,
      pin_hash: opts.pinHash,
      verified_at: opts.status === 'verified' ? now : undefined,
      created_at: now,
    };
    db.providers.push(record);
    return withLocation(record);
  });
}

export type ProviderPatch = Partial<Pick<ProviderRecord, 'status' | 'is_available_today'>> & {
  // Admin's reason when rejecting; shown to the provider.
  review_note?: string;
  // A date makes them busy through that day; null clears it.
  busy_until?: string | null;
  profile?: Partial<ProfileInput>;
};

export function updateProvider(id: string, patch: ProviderPatch): Promise<ServiceProvider | null> {
  return mutate((db) => {
    const p = db.providers.find((x) => x.id === id);
    if (!p) return null;
    if (patch.status && patch.status !== p.status) {
      p.status = patch.status;
      p.verified_at = patch.status === 'verified' ? new Date().toISOString() : undefined;
      // Back to pending = the provider asked for another review.
      p.reviewed_at = patch.status === 'pending' ? undefined : new Date().toISOString();
      p.review_note = patch.status === 'rejected' ? patch.review_note : undefined;
    }
    if (typeof patch.is_available_today === 'boolean') {
      // "Available" also clears any busy date; "busy" with no date means today only.
      p.is_available_today = true;
      p.busy_until = patch.is_available_today ? undefined : todayIST();
    }
    if (patch.busy_until !== undefined) {
      p.is_available_today = true;
      p.busy_until = patch.busy_until ?? undefined;
    }
    if (patch.profile) {
      const { location, ...rest } = patch.profile;
      Object.assign(p, rest);
      if (location !== undefined) p.location = location ?? undefined;
      if (!p.location) p.show_on_map = false;
    }
    p.updated_at = new Date().toISOString();
    return withLocation(p);
  });
}

// Providers are never hard-deleted: archiving hides them everywhere public and
// keeps their history (leads, ratings, reports, audit) for disputes and commission.
export function setProviderArchived(id: string, archived: boolean): Promise<ServiceProvider | null> {
  return mutate((db, skip) => {
    const p = db.providers.find((x) => x.id === id && !x.erased_at);
    if (!p || Boolean(p.archived_at) === archived) {
      skip();
      return p ? withLocation(p) : null;
    }
    p.archived_at = archived ? new Date().toISOString() : undefined;
    p.updated_at = new Date().toISOString();
    return withLocation(p);
  });
}

// DPDP erasure request: wipes personal details from an archived provider but keeps
// the record so anonymous lead and rating totals stay correct. Irreversible.
export function eraseProvider(id: string): Promise<'ok' | 'not_found' | 'not_archived'> {
  return mutate((db, skip) => {
    const p = db.providers.find((x) => x.id === id);
    if (!p || p.erased_at) {
      skip();
      return 'not_found';
    }
    if (!p.archived_at) {
      skip();
      return 'not_archived';
    }
    Object.assign(p, {
      name_kn: 'ಅಳಿಸಲಾದ ಸೇವಾದಾರ',
      name_en: 'Erased provider',
      primary_phone: '',
      whatsapp_number: undefined,
      short_address_kn: undefined,
      description_kn: undefined,
      charges_note: undefined,
      pin_hash: undefined,
      location: undefined,
      show_on_map: false,
      erased_at: new Date().toISOString(),
    });
    for (const u of db.users) u.saved_provider_ids = u.saved_provider_ids.filter((x) => x !== id);
    return 'ok';
  });
}

// Public view of a provider: phone only for logged-in users; the exact location
// stays here — listings get a distance (when the viewer shared theirs) and a map
// link only if the provider opted in.
export function toListed(p: ServiceProvider, revealPhone: boolean, near?: { lat: number; lng: number }): ListedProvider {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { primary_phone, whatsapp_number, consent_at, location, ...rest } = p;
  const listed: ListedProvider = { ...rest, has_location: Boolean(location) };
  if (location && near) listed.distance_km = Math.round(distanceKm(near, location) * 10) / 10;
  if (location && p.show_on_map) {
    listed.map_url = `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`;
  }
  return revealPhone ? { ...listed, primary_phone, whatsapp_number } : listed;
}

export function recordContact(
  providerId: string,
  opts: { userId?: string; channel: ContactChannel; countLead: boolean },
): Promise<boolean> {
  return mutate((db, skip) => {
    const p = db.providers.find((x) => x.id === providerId && x.status === 'verified' && !x.archived_at);
    if (!p || (!opts.countLead && !opts.userId)) {
      skip();
      return Boolean(p);
    }
    if (opts.countLead) p.total_calls_count += 1;
    if (opts.userId) {
      db.contacts.push({ provider_id: providerId, user_id: opts.userId, channel: opts.channel, at: new Date().toISOString() });
      if (db.contacts.length > MAX_CONTACT_EVENTS) db.contacts.splice(0, db.contacts.length - MAX_CONTACT_EVENTS);
    }
    return true;
  });
}

// ---------------------------------------------------------------------------
// Users (name + phone, no OTP)
// ---------------------------------------------------------------------------

export async function getUserById(id: string): Promise<AppUser | null> {
  const { users } = await load();
  return users.find((u) => u.id === id) ?? null;
}

export function upsertUser(name: string, phone: string): Promise<AppUser> {
  return mutate((db) => {
    const now = new Date().toISOString();
    let user = db.users.find((u) => u.phone === phone);
    if (user) {
      user.name = name;
      user.last_seen_at = now;
    } else {
      user = { id: randomUUID(), name, phone, saved_provider_ids: [], created_at: now, last_seen_at: now };
      db.users.push(user);
    }
    return user;
  });
}

export function setSaved(userId: string, providerId: string, saved: boolean): Promise<boolean> {
  return mutate((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user || !db.providers.some((p) => p.id === providerId)) return false;
    user.saved_provider_ids = user.saved_provider_ids.filter((x) => x !== providerId);
    if (saved) user.saved_provider_ids.unshift(providerId);
    return true;
  });
}

export async function getSavedProviders(user: AppUser): Promise<ServiceProvider[]> {
  const all = await listPublicProviders();
  return user.saved_provider_ids
    .map((id) => all.find((p) => p.id === id))
    .filter((p): p is ServiceProvider => Boolean(p));
}

export async function getRecentContacts(
  userId: string,
  limit = 10,
): Promise<{ provider: ServiceProvider; at: string; channel: ContactChannel }[]> {
  const db = await load();
  const all = await listPublicProviders();
  const seen = new Set<string>();
  const out: { provider: ServiceProvider; at: string; channel: ContactChannel }[] = [];
  for (let i = db.contacts.length - 1; i >= 0 && out.length < limit; i--) {
    const c = db.contacts[i];
    if (c.user_id !== userId || seen.has(c.provider_id)) continue;
    seen.add(c.provider_id);
    const provider = all.find((p) => p.id === c.provider_id);
    if (provider) out.push({ provider, at: c.at, channel: c.channel });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Rate after call
// ---------------------------------------------------------------------------

const RATE_PROMPT_MIN_AGE_MS = 5 * 60_000; // give them time to actually talk
const RATE_PROMPT_MAX_AGE_MS = 7 * 24 * 60 * 60_000;

export async function getPendingRating(userId: string): Promise<ServiceProvider | null> {
  const db = await load();
  const now = Date.now();
  for (let i = db.contacts.length - 1; i >= 0; i--) {
    const c = db.contacts[i];
    if (c.user_id !== userId) continue;
    const age = now - Date.parse(c.at);
    if (age < RATE_PROMPT_MIN_AGE_MS) continue;
    if (age > RATE_PROMPT_MAX_AGE_MS) break;
    if (db.ratings.some((r) => r.user_id === userId && r.provider_id === c.provider_id)) continue;
    const p = db.providers.find((x) => x.id === c.provider_id && x.status === 'verified' && !x.archived_at && !x.erased_at);
    if (p) return withLocation(p);
  }
  return null;
}

export function rateProvider(userId: string, providerId: string, vote: RatingVote): Promise<boolean> {
  return mutate((db) => {
    const p = db.providers.find((x) => x.id === providerId);
    if (!p) return false;
    const existing = db.ratings.find((r) => r.user_id === userId && r.provider_id === providerId);
    const adjust = (v: RatingVote | undefined, delta: number) => {
      if (v === 'up') p.thumbs_up_count = Math.max(0, p.thumbs_up_count + delta);
      if (v === 'down') p.thumbs_down_count = Math.max(0, (p.thumbs_down_count ?? 0) + delta);
    };
    adjust(existing?.vote, -1);
    adjust(vote, +1);
    if (existing) {
      existing.vote = vote;
      existing.at = new Date().toISOString();
    } else {
      db.ratings.push({ user_id: userId, provider_id: providerId, vote, at: new Date().toISOString() });
    }
    return true;
  });
}

// ---------------------------------------------------------------------------
// Wrong-number reports
// ---------------------------------------------------------------------------

export function createReport(userId: string, providerId: string, reason: ReportReason): Promise<boolean> {
  return mutate((db) => {
    if (!db.providers.some((p) => p.id === providerId)) return false;
    const open = db.reports.find((r) => r.user_id === userId && r.provider_id === providerId && !r.resolved);
    if (open) {
      open.reason = reason;
      return true;
    }
    db.reports.push({ id: randomUUID(), user_id: userId, provider_id: providerId, reason, resolved: false, at: new Date().toISOString() });
    return true;
  });
}

export async function listOpenReports(): Promise<(ProviderReport & { provider: ServiceProvider; reporter: string })[]> {
  const db = await load();
  return db.reports
    .filter((r) => !r.resolved)
    .map((r) => {
      const p = db.providers.find((x) => x.id === r.provider_id);
      const u = db.users.find((x) => x.id === r.user_id);
      return p ? { ...r, provider: withLocation(p), reporter: u ? `${u.name} (${u.phone})` : '' } : null;
    })
    .filter((r): r is ProviderReport & { provider: ServiceProvider; reporter: string } => r !== null)
    .reverse();
}

export function resolveReports(providerId: string): Promise<number> {
  return mutate((db) => {
    let n = 0;
    for (const r of db.reports) {
      if (r.provider_id === providerId && !r.resolved) {
        r.resolved = true;
        n++;
      }
    }
    return n;
  });
}

export async function countUsers(): Promise<number> {
  return (await load()).users.length;
}

// ---------------------------------------------------------------------------
// Provider stats, admin user management, audit log
// ---------------------------------------------------------------------------

export interface ProviderStats {
  leads7d: number;
  leads30d: number;
  down: number;
  openReports: number;
  // Oldest first; IST dates.
  byDay: { date: string; call: number; whatsapp: number }[];
  recent: { at: string; channel: ContactChannel }[];
}

const DAYS_CHARTED = 14;

// What a provider sees about their own leads. Customer identity is never included.
export async function getProviderStats(providerId: string): Promise<ProviderStats> {
  const db = await load();
  const now = Date.now();
  const mine = db.contacts.filter((c) => c.provider_id === providerId);
  const within = (days: number) => mine.filter((c) => now - Date.parse(c.at) < days * 864e5).length;
  const istDate = (ms: number) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  const byDay = Array.from({ length: DAYS_CHARTED }, (_, i) => ({
    date: istDate(now - (DAYS_CHARTED - 1 - i) * 864e5),
    call: 0,
    whatsapp: 0,
  }));
  for (const c of mine) {
    const day = byDay.find((d) => d.date === istDate(Date.parse(c.at)));
    if (day) day[c.channel] += 1;
  }

  const p = db.providers.find((x) => x.id === providerId);
  return {
    leads7d: within(7),
    leads30d: within(30),
    down: p?.thumbs_down_count ?? 0,
    openReports: db.reports.filter((r) => r.provider_id === providerId && !r.resolved).length,
    byDay,
    recent: mine.slice(-10).reverse().map((c) => ({ at: c.at, channel: c.channel })),
  };
}

export interface AdminUserRow {
  id: string;
  name: string;
  phone: string;
  erased: boolean;
  created_at: string;
  last_seen_at: string;
  contacts: number;
  saved: number;
  ratings: number;
  reports: number;
}

export async function listUsersForAdmin(): Promise<AdminUserRow[]> {
  const db = await load();
  const count = <T extends { user_id?: string }>(xs: T[], id: string) => xs.filter((x) => x.user_id === id).length;
  return db.users
    .map((u) => ({
      id: u.id,
      name: u.name,
      phone: u.phone,
      erased: Boolean(u.erased_at),
      created_at: u.created_at,
      last_seen_at: u.last_seen_at,
      contacts: count(db.contacts, u.id),
      saved: u.saved_provider_ids.length,
      ratings: count(db.ratings, u.id),
      reports: count(db.reports, u.id),
    }))
    .sort((a, b) => b.last_seen_at.localeCompare(a.last_seen_at));
}

// DPDP erasure request: removes the person's name and number but keeps the row,
// so their ratings and reports still count anonymously. Irreversible. Logging in
// again with the same number creates a fresh account.
export function eraseUser(id: string): Promise<boolean> {
  return mutate((db, skip) => {
    const u = db.users.find((x) => x.id === id);
    if (!u || u.erased_at) {
      skip();
      return false;
    }
    Object.assign(u, { name: 'Erased user', phone: '', saved_provider_ids: [], erased_at: new Date().toISOString() });
    return true;
  });
}

export function recordAudit(entry: Omit<AuditEntry, 'at'>): Promise<void> {
  return mutate((db) => {
    db.audit.push({ at: new Date().toISOString(), ...entry });
    if (db.audit.length > MAX_AUDIT_ENTRIES) db.audit.splice(0, db.audit.length - MAX_AUDIT_ENTRIES);
  });
}

export async function listAudit(limit = 200): Promise<AuditEntry[]> {
  return (await load()).audit.slice(-limit).reverse();
}

export async function storeHealth(): Promise<{ providers: number; users: number }> {
  const db = await load();
  return { providers: db.providers.length, users: db.users.length };
}

// ---------------------------------------------------------------------------
// Search log
// ---------------------------------------------------------------------------

const MAX_SEARCH_TERMS = 2_000;

export async function recordSearch(query: string, results: number): Promise<void> {
  const q = query.trim().toLowerCase().slice(0, 60);
  if (q.length < 2) return;
  await mutate((db) => {
    const last_at = new Date().toISOString();
    const previous = Object.hasOwn(db.searches, q) ? db.searches[q] : { count: 0, zero: 0 };
    db.searches = {
      ...db.searches,
      [q]: { q, count: previous.count + 1, zero: previous.zero + Number(results === 0), last_at },
    };

    const keys = Object.keys(db.searches);
    if (keys.length > MAX_SEARCH_TERMS) {
      const oldest = keys.reduce((a, b) => db.searches[a].last_at <= db.searches[b].last_at ? a : b);
      delete db.searches[oldest];
    }
  });
}

// ---------------------------------------------------------------------------
// Admin detail views
// ---------------------------------------------------------------------------

export async function getProviderDetail(id: string) {
  const db = await load();
  const p = db.providers.find((x) => x.id === id);
  if (!p) return null;
  const userName = (uid: string) => db.users.find((u) => u.id === uid)?.name ?? '—';
  return {
    provider: withLocation(p),
    stats: await getProviderStats(id),
    reports: db.reports
      .filter((r) => r.provider_id === id)
      .map((r) => ({ ...r, reporter: userName(r.user_id) }))
      .reverse(),
    ratings: {
      up: db.ratings.filter((r) => r.provider_id === id && r.vote === 'up').length,
      down: db.ratings.filter((r) => r.provider_id === id && r.vote === 'down').length,
    },
    savedBy: db.users.filter((u) => u.saved_provider_ids.includes(id)).length,
    history: db.audit.filter((a) => a.target === id).slice(-50).reverse(),
  };
}

export async function getUserDetail(id: string) {
  const db = await load();
  const u = db.users.find((x) => x.id === id);
  if (!u) return null;
  const name = (pid: string) => db.providers.find((p) => p.id === pid)?.name_kn ?? '—';
  return {
    user: { id: u.id, name: u.name, erased: Boolean(u.erased_at), created_at: u.created_at, last_seen_at: u.last_seen_at },
    saved: u.saved_provider_ids.map((pid) => ({ id: pid, name: name(pid) })),
    contacts: db.contacts
      .filter((c) => c.user_id === id)
      .slice(-50)
      .reverse()
      .map((c) => ({ provider: name(c.provider_id), channel: c.channel, at: c.at })),
    ratings: db.ratings.filter((r) => r.user_id === id && r.vote !== 'skip').map((r) => ({ provider: name(r.provider_id), vote: r.vote, at: r.at })),
    reports: db.reports.filter((r) => r.user_id === id).map((r) => ({ provider: name(r.provider_id), reason: r.reason, resolved: r.resolved, at: r.at })),
  };
}

// ---------------------------------------------------------------------------
// Analytics (admin)
// ---------------------------------------------------------------------------

export async function getAnalytics() {
  const db = await load();
  const now = Date.now();
  const day = 864e5;
  const ist = (ms: number) => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const days = Array.from({ length: 30 }, (_, i) => ist(now - (29 - i) * day));
  const live = db.providers.filter((p) => !p.archived_at && !p.erased_at);
  const providers = live.map(withLocation);

  const perDay = days.map((date) => ({ date, call: 0, whatsapp: 0, signups: 0, users: 0 }));
  const at = (iso: string) => perDay.find((d) => d.date === ist(Date.parse(iso)));
  for (const c of db.contacts) {
    const d = at(c.at);
    if (d) d[c.channel] += 1;
  }
  for (const p of db.providers) {
    const d = at(p.created_at);
    if (d) d.signups += 1;
  }
  for (const u of db.users) {
    const d = at(u.created_at);
    if (d) d.users += 1;
  }

  const byCategory = new Map<string, { providers: number; contacts: number }>();
  const byVillage = new Map<string, { providers: number; contacts: number }>();
  for (const p of providers.filter((x) => x.status === 'verified')) {
    const c = byCategory.get(p.category_id) ?? { providers: 0, contacts: 0 };
    byCategory.set(p.category_id, { providers: c.providers + 1, contacts: c.contacts + p.total_calls_count });
    const v = byVillage.get(p.village_name_en) ?? { providers: 0, contacts: 0 };
    byVillage.set(p.village_name_en, { providers: v.providers + 1, contacts: v.contacts + p.total_calls_count });
  }

  const reviewHours = db.providers
    .filter((p) => p.reviewed_at)
    .map((p) => (Date.parse(p.reviewed_at as string) - Date.parse(p.created_at)) / 36e5)
    .filter((h) => h >= 0);

  const searches = Object.values(db.searches);
  return {
    totals: {
      verified: live.filter((p) => p.status === 'verified').length,
      pending: live.filter((p) => p.status === 'pending').length,
      rejected: live.filter((p) => p.status === 'rejected').length,
      archived: db.providers.filter((p) => p.archived_at && !p.erased_at).length,
      users: db.users.filter((u) => !u.erased_at).length,
      contacts30d: db.contacts.filter((c) => now - Date.parse(c.at) < 30 * day).length,
      leadsAllTime: db.providers.reduce((n, p) => n + p.total_calls_count, 0),
      up: db.ratings.filter((r) => r.vote === 'up').length,
      down: db.ratings.filter((r) => r.vote === 'down').length,
      openReports: db.reports.filter((r) => !r.resolved).length,
      withGps: live.filter((p) => p.location).length,
      availableToday: providers.filter((p) => p.status === 'verified' && p.is_available_today).length,
      avgReviewHours: reviewHours.length ? Math.round((reviewHours.reduce((a, b) => a + b, 0) / reviewHours.length) * 10) / 10 : null,
    },
    perDay,
    byCategory: [...byCategory].map(([category_id, v]) => ({ category_id, ...v })).sort((a, b) => b.contacts - a.contacts),
    byVillage: [...byVillage].map(([village, v]) => ({ village, ...v })).sort((a, b) => b.contacts - a.contacts).slice(0, 10),
    topSearches: searches.sort((a, b) => b.count - a.count).slice(0, 10),
    missedSearches: searches.filter((x) => x.zero > 0).sort((a, b) => b.zero - a.zero).slice(0, 10),
  };
}
