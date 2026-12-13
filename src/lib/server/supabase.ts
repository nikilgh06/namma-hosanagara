import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | undefined;

export function getServerDatabase(): SupabaseClient | null {
  const defaultKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const key = defaultKey || process.env.VERCEL_CONNECTION_ONE_SUPABASE_SECRET_KEY
    || process.env.VERCEL_CONNECTION_ONE_SUPABASE_SERVICE_ROLE_KEY;
  if (!key && process.env.VERCEL !== '1') return null;

  const url = defaultKey
    ? process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
    : process.env.VERCEL_CONNECTION_ONE_SUPABASE_URL || process.env.NEXT_PUBLIC_VERCEL_CONNECTION_ONE_SUPABASE_URL;
  if (!url || !key) throw new Error('Supabase server URL and secret key are required');

  client ??= createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return client;
}
