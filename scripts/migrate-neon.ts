import 'dotenv/config';
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Pool } from 'pg';

const databaseUrl = process.env.DATABASE_MIGRATION_URL ?? process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('Set DATABASE_MIGRATION_URL (preferred) or DATABASE_URL in the environment.');

const pool = new Pool({ connectionString: databaseUrl, max: 1, connectionTimeoutMillis: 10_000 });
const directory = join(process.cwd(), 'db', 'migrations');
const files = (await readdir(directory)).filter((name) => /^\d+_[a-z0-9_-]+\.sql$/.test(name)).sort();
const client = await pool.connect();

try {
  await client.query("select pg_advisory_lock(hashtext('nomu_schema_migrations'))");
  await client.query(`create table if not exists public.nomu_schema_migrations (
    name text primary key,
    checksum text not null,
    applied_at timestamptz not null default now()
  )`);
  for (const name of files) {
    const sql = await readFile(join(directory, name), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const { rows } = await client.query<{ checksum: string }>(
      'select checksum from public.nomu_schema_migrations where name = $1', [name]
    );
    if (rows[0]) {
      if (rows[0].checksum !== checksum) throw new Error(`Applied migration was modified: ${name}`);
      continue;
    }
    await client.query('begin');
    try {
      await client.query(sql);
      await client.query('insert into public.nomu_schema_migrations(name, checksum) values ($1, $2)', [name, checksum]);
      await client.query('commit');
      console.log(`Applied ${name}`);
    } catch (error) {
      await client.query('rollback');
      throw error;
    }
  }
} finally {
  await client.query("select pg_advisory_unlock(hashtext('nomu_schema_migrations'))").catch(() => undefined);
  client.release();
  await pool.end();
}
