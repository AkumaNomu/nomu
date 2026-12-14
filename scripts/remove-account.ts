import 'dotenv/config';
import { createInterface } from 'node:readline';
import { Pool } from 'pg';
import { normalizeUsername, validUsername } from '../src/lib/security/validation';
import { mayRemoveAccount } from '../src/lib/security/account-removal';

const connectionString = process.env.DATABASE_MIGRATION_URL;
if (!connectionString) throw new Error('Set DATABASE_MIGRATION_URL to the trusted administrative connection.');
if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error('Run this command in an interactive terminal.');

const rl = createInterface({ input: process.stdin, output: process.stdout });
const question = (prompt: string) => new Promise<string>((resolve) => rl.question(prompt, resolve));
const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });

type AccountDetails = {
  id: string;
  role: string;
  created_at: Date;
  comments: number;
  votes: number;
};

async function findAccount(username: string): Promise<AccountDetails | undefined> {
  const { rows } = await pool.query<AccountDetails>(
    `select p.id, p.role, u."createdAt" as created_at,
       (select count(*)::int from public.nomu_comments c where c.author_id = p.id) as comments,
       (select count(*)::int from public.nomu_votes v where v.user_id = p.id) as votes
     from public.nomu_profiles p join public."user" u on u.id = p.id
     where p.username = $1`,
    [username]
  );
  return rows[0];
}

try {
  const username = normalizeUsername(await question('Username to remove: '));
  if (!validUsername(username)) throw new Error('Invalid username.');
  const account = await findAccount(username);
  if (!account) throw new Error('Account not found.');

  const adminResult = await pool.query<{ count: number }>(
    "select count(*)::int as count from public.nomu_profiles where role = 'admin'"
  );
  if (!mayRemoveAccount(account.role, adminResult.rows[0]?.count ?? 0)) {
    throw new Error('Cannot remove the last administrator. Promote another trusted account first.');
  }

  console.log(`Account: @${username} (${account.role}, created ${account.created_at.toISOString().slice(0, 10)})`);
  console.log(`This permanently removes the profile, login credentials, sessions, ${account.comments} comments, and ${account.votes} votes.`);
  console.log('Abuse-report snapshots may remain until their documented 90-day retention cleanup.');
  if ((await question(`Type DELETE ${username} to confirm: `)) !== `DELETE ${username}`) {
    throw new Error('Confirmation did not match. No account was removed.');
  }

  const client = await pool.connect();
  try {
    await client.query('begin');
    await client.query("select pg_advisory_xact_lock(hashtext('nomu_account_removal_admin_gate'))");
    const { rows } = await client.query<{ id: string; role: string; email: string }>(
      `select p.id, p.role, u.email
       from public.nomu_profiles p join public."user" u on u.id = p.id
       where p.username = $1 for update of p, u`,
      [username]
    );
    const current = rows[0];
    if (!current) throw new Error('Account no longer exists.');
    const { rows: admins } = await client.query<{ count: number }>(
      "select count(*)::int as count from public.nomu_profiles where role = 'admin'"
    );
    if (!mayRemoveAccount(current.role, admins[0]?.count ?? 0)) {
      throw new Error('Cannot remove the last administrator. No account was removed.');
    }
    await client.query('delete from public.verification where identifier = $1', [current.email]);
    const deleted = await client.query('delete from public."user" where id = $1', [current.id]);
    if (deleted.rowCount !== 1) throw new Error('Account was not removed.');
    await client.query('commit');
    console.log(`Account @${username} removed; dependent account and community rows cascaded.`);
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
