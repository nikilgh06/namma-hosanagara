import { promises as fs } from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import { getLocation, isLaunchedTaluk } from '../catalog';
import {
  AppUser,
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
import { ProviderInput } from '../validation';
import { seedProviders } from './seed';

// File-backed store for local development and single-server pilots.
// It does NOT work on serverless hosts (read-only/ephemeral disk) — swap these
// functions for Supabase queries (see supabase/schema.sql) before deploying there.

interface DbShape {
  providers: ProviderRecord[];
  users: AppUser[];
  contacts: ContactEvent[];
  ratings: Rating[];
  reports: ProviderReport[];
}

// Keep the contact log bounded; it is only used for "recent calls" and rating prompts.
const MAX_CONTACT_EVENTS = 20_000;

const DB_FILE = path.join(process.cwd(), '.data', 'db.json');

// Next bundles each route separately, so module-level state isn't shared
// between routes. Keep the write queue on globalThis.
const globalStore = globalThis as unknown as { __nhWriteQueue?: Promise<unknown> };

async function load(): Promise<DbShape> {
  try {
    const db = JSON.parse(await fs.readFile(DB_FILE, 'utf8')) as Partial<DbShape>;
    // Older files predate users/contacts/ratings/reports.
    return {
      providers: db.providers ?? [],
      users: db.users ?? [],
      contacts: db.contacts ?? [],
      ratings: db.ratings ?? [],
      reports: db.reports ?? [],
    };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    const fresh: DbShape = {
      providers: process.env.NODE_ENV === 'production' ? [] : seedProviders(),
      users: [],
      contacts: [],
      ratings: [],
      reports: [],
    };
    await persist(fresh);
    return fresh;
  }
}

async function persist(db: DbShape): Promise<void> {
  await fs.mkdir(path.dirname(DB_FILE), { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, DB_FILE);
}

function mutate<T>(fn: (db: DbShape) => T): Promise<T> {
  const run = (globalStore.__nhWriteQueue ?? Promise.resolve()).then(async () => {
    const db = await load();
    const result = fn(db);
    await persist(db);
    return result;
  });
  globalStore.__nhWriteQueue = run.catch(() => undefined);
  return run;
}

function withLocation(p: ProviderRecord): ServiceProvider {
  const loc = getLocation(p.base_location_id);
  return {
    ...p,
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
    .filter((p) => p.status === 'verified' && isLaunchedTaluk(p.taluk_name_en));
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

export class DuplicatePhoneError extends Error {}

export function createProvider(
  input: ProviderInput,
  opts: { status: ProviderStatus; consent: boolean },
): Promise<ServiceProvider> {
  return mutate((db) => {
    if (db.providers.some((p) => p.primary_phone === input.primary_phone)) {
      throw new DuplicatePhoneError();
    }
    const now = new Date().toISOString();
    const record: ProviderRecord = {
      ...input,
      id: randomUUID(),
      status: opts.status,
      is_available_today: true,
      total_calls_count: 0,
      thumbs_up_count: 0,
      consent_at: opts.consent ? now : undefined,
      verified_at: opts.status === 'verified' ? now : undefined,
      created_at: now,
    };
    db.providers.push(record);
    return withLocation(record);
  });
}

export type ProviderPatch = Partial<Pick<ProviderRecord, 'status' | 'is_available_today'>>;

export function updateProvider(id: string, patch: ProviderPatch): Promise<ServiceProvider | null> {
  return mutate((db) => {
    const p = db.providers.find((x) => x.id === id);
    if (!p) return null;
    if (patch.status && patch.status !== p.status) {
      p.status = patch.status;
      p.verified_at = patch.status === 'verified' ? new Date().toISOString() : undefined;
    }
    if (typeof patch.is_available_today === 'boolean') {
      p.is_available_today = patch.is_available_today;
    }
    return withLocation(p);
  });
}

export function deleteProvider(id: string): Promise<boolean> {
  return mutate((db) => {
    const before = db.providers.length;
    db.providers = db.providers.filter((p) => p.id !== id);
    db.contacts = db.contacts.filter((c) => c.provider_id !== id);
    db.ratings = db.ratings.filter((r) => r.provider_id !== id);
    db.reports = db.reports.filter((r) => r.provider_id !== id);
    for (const u of db.users) u.saved_provider_ids = u.saved_provider_ids.filter((x) => x !== id);
    return db.providers.length < before;
  });
}

// Strips phone numbers unless the viewer is a logged-in user.
export function toListed(p: ServiceProvider, revealPhone: boolean): ListedProvider {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { primary_phone, whatsapp_number, consent_at, ...rest } = p;
  return revealPhone ? { ...rest, primary_phone, whatsapp_number } : rest;
}

export function recordContact(
  providerId: string,
  opts: { userId?: string; channel: ContactChannel; countLead: boolean },
): Promise<boolean> {
  return mutate((db) => {
    const p = db.providers.find((x) => x.id === providerId && x.status === 'verified');
    if (!p) return false;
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
    const p = db.providers.find((x) => x.id === c.provider_id && x.status === 'verified');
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
