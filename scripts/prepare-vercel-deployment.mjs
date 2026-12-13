import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

async function prepareProduction() {
  const env = process.env;
  if (env.VERCEL_ENV !== 'production') throw new Error('This command requires a Vercel production build.');

  const prefix = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY ? '' : 'VERCEL_CONNECTION_ONE_';
  const key = env[`${prefix}SUPABASE_SECRET_KEY`] || env[`${prefix}SUPABASE_SERVICE_ROLE_KEY`];
  const url = env[`${prefix}SUPABASE_URL`] || env[`NEXT_PUBLIC_${prefix}SUPABASE_URL`];
  const connection = env[`${prefix}POSTGRES_URL`];

  if (!url || !key || !connection) {
    throw new Error('The Supabase connection is missing from this production build.');
  }
  if ((env.SESSION_SECRET?.length ?? 0) < 32) throw new Error('SESSION_SECRET is missing or too short.');

  const temp = mkdtempSync(join(tmpdir(), 'namma-migration-'));
  try {
    execFileSync('npm', [
      'install', '--prefix', temp, '--ignore-scripts', '--no-audit', '--no-fund', '--no-save', 'postgres@3.4.9',
    ], { stdio: 'inherit' });
    const loadMigrationPackage = createRequire(join(temp, 'package.json'));
    const postgres = loadMigrationPackage('postgres');
    const sql = postgres(connection, {
      max: 1, prepare: false, connect_timeout: 10, ssl: { rejectUnauthorized: true },
    });
    try {
      const migration = new URL('../supabase/migrations/20261213000000_directory_store.sql', import.meta.url);
      await sql.file(fileURLToPath(migration)).simple();
    } finally {
      await sql.end({ timeout: 5 });
    }
  } catch (error) {
    const code = /^[A-Z0-9_]{1,30}$/.test(error.code || '') ? ` (${error.code})` : '';
    throw new Error(`The production database migration failed${code}.`);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }

  // PostgREST can take a moment to see the new table after the transaction commits.
  const endpoint = new URL('/rest/v1/directory_store?select=id&id=eq.1', url);
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await fetch(endpoint, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    if (response?.ok && (await response.json())[0]?.id === 1) {
      console.log('Production Supabase schema and app access verified.');
      return;
    }
    await delay(1000);
  }
  throw new Error('Supabase did not return the directory record after migration.');
}

prepareProduction().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
