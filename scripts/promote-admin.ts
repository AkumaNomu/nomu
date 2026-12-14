import 'dotenv/config';
import { createInterface } from 'node:readline';
import { Pool } from 'pg';
import { normalizeUsername, validUsername } from '../src/lib/security/validation';
import { mayPromoteAccount } from '../src/lib/security/account-promotion';

const connectionString = process.env.DATABASE_MIGRATION_URL;
if (!connectionString) throw new Error('Set DATABASE_MIGRATION_URL to the trusted administrative connection.');
if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Run this command in an interactive terminal.');

const rl = createInterface({ input: process.stdin, output: process.stdout });
const question = (prompt: string) => new Promise<string>((resolve) => rl.question(prompt, resolve));
const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });

try {
  const username = normalizeUsername(await question('Username to promote: '));
  if (!validUsername(username)) throw new Error('Invalid username.');
  const { rows: initial } = await pool.query<{ role: string }>(
    'select role from public.nomu_profiles where username = $1', [username]
  );
  if (!initial[0]) throw new Error('Account not found.');
  if (!mayPromoteAccount(initial[0].role)) throw new Error('Only an active member can be promoted.');
  console.log(`This grants administrator access to @${username}.`);
  if ((await question(`Type PROMOTE ${username} to confirm: `)) !== `PROMOTE ${username}`) {
    throw new Error('Confirmation did not match. No account was changed.');
  }

  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query("select pg_advisory_xact_lock(hashtext('nomu_account_moderation_gate'))");
    const { rows } = await client.query<{ id: string; role: string }>(
      'select id, role from public.nomu_profiles where username = $1 for update', [username]
    );
    const account = rows[0];
    if (!account) throw new Error('Account no longer exists.');
    if (!mayPromoteAccount(account.role)) throw new Error('Account is no longer an active member.');
    const promoted = await client.query(
      "update public.nomu_profiles set role = 'admin' where id = $1 and role = 'member'",
      [account.id]
    );
    if (promoted.rowCount !== 1) throw new Error('Account was not promoted.');
    await client.query('commit');
    console.log(`@${username} is now an administrator.`);
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
} finally {
  rl.close();
  await pool.end();
}
