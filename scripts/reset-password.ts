import 'dotenv/config';
import { createInterface } from 'node:readline';
import { hashPassword } from 'better-auth/crypto';
import { Pool } from 'pg';
import { normalizeUsername, validPassword, validUsername } from '../src/lib/security/validation';

const connectionString = process.env.DATABASE_MIGRATION_URL ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error('Set DATABASE_MIGRATION_URL (preferred) or DATABASE_URL.');

const rl = createInterface({ input: process.stdin, output: process.stdout });
const question = (prompt: string) => new Promise<string>((resolve) => rl.question(prompt, resolve));

async function hidden(prompt: string): Promise<string> {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== 'function') throw new Error('Run this command in an interactive terminal.');
  process.stdout.write(prompt);
  input.setRawMode(true);
  input.resume();
  input.setEncoding('utf8');
  return new Promise((resolve, reject) => {
    let value = '';
    const finish = (error?: Error) => {
      input.off('data', onData);
      input.setRawMode(false);
      process.stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    };
    const onData = (chunk: string | Buffer) => {
      for (const char of String(chunk)) {
        if (char === '\u0003') return finish(new Error('Cancelled.'));
        if (char === '\r' || char === '\n') return finish();
        if (char === '\u007f' || char === '\b') value = value.slice(0, -1);
        else if (char >= ' ') value += char;
      }
    };
    input.on('data', onData);
  });
}

const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });
try {
  const username = normalizeUsername(await question('Username to reset: '));
  if (!validUsername(username)) throw new Error('Invalid username.');
  if ((await question(`Type RESET ${username} to confirm: `)) !== `RESET ${username}`) throw new Error('Confirmation did not match.');
  rl.close();
  let password = await hidden('New password (12–128 characters): ');
  if (!validPassword(password)) throw new Error('Password must be 12–128 characters.');
  let confirmation = await hidden('Repeat new password: ');
  if (password !== confirmation) throw new Error('Passwords did not match.');
  const passwordHash = await hashPassword(password);
  password = '';
  confirmation = '';

  const client = await pool.connect();
  try {
    await client.query('begin');
    const { rows } = await client.query<{ id: string }>(
      'select u.id from public."user" u join public.nomu_profiles p on p.id = u.id where p.username = $1 for update of u',
      [username]
    );
    const userId = rows[0]?.id;
    if (!userId) throw new Error('Account not found.');
    const updated = await client.query(
      `update public.account set password = $1, "updatedAt" = now()
       where "userId" = $2 and "providerId" = 'credential' and "accountId" = $2`,
      [passwordHash, userId]
    );
    if (!updated.rowCount) throw new Error('Credential account not found.');
    const revoked = await client.query('delete from public.session where "userId" = $1', [userId]);
    await client.query('commit');
    console.log(`Password updated for ${username}; revoked ${revoked.rowCount ?? 0} session(s).`);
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
