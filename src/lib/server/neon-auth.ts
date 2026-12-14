import { createHmac } from 'node:crypto';
import { Pool } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import { betterAuth } from 'better-auth';
import { username } from 'better-auth/plugins';
import { normalizeUsername, validUsername } from '../security/validation';

const databaseUrl = process.env.NOMU_DATABASE_URL || process.env.DATABASE_URL;
const authSecret = process.env.BETTER_AUTH_SECRET;
const siteUrl = process.env.PUBLIC_SITE_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined);
const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null;

export const isNeonConfigured = Boolean(databaseUrl && authSecret && siteUrl);

export function withVerifiedSslMode(connectionString: string): string {
  const url = new URL(connectionString);
  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    throw new Error('DATABASE_URL must use PostgreSQL.');
  }
  url.searchParams.set('sslmode', 'verify-full');
  return url.toString();
}

let pool: Pool | undefined;
function getPool() {
  if (!databaseUrl) throw new Error('DATABASE_URL is required.');
  if (!pool) {
    pool = new Pool({ connectionString: withVerifiedSslMode(databaseUrl), max: 2, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 5_000 });
    attachDatabasePool(pool);
  }
  return pool;
}
export function neonPool() { return getPool(); }

export function internalAuthEmail(input: string, aliasSecret: string, domain: string): string {
  const normalized = normalizeUsername(input);
  if (!validUsername(normalized)) throw new Error('Invalid username');
  if (aliasSecret.length < 32) throw new Error('AUTH_ALIAS_HMAC_SECRET must be at least 32 characters');
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain)) throw new Error('Invalid AUTH_INTERNAL_EMAIL_DOMAIN');
  const alias = createHmac('sha256', aliasSecret).update(normalized).digest('hex').slice(0, 40);
  return `u-${alias}@${domain.toLowerCase()}`;
}

export function configuredAuthEmail(username: string) {
  return internalAuthEmail(username, process.env.AUTH_ALIAS_HMAC_SECRET ?? '', process.env.AUTH_INTERNAL_EMAIL_DOMAIN ?? '');
}

export const auth = isNeonConfigured
  ? betterAuth({
      database: getPool(),
      baseURL: siteUrl!,
      secret: authSecret!,
      trustedOrigins: [...new Set([siteUrl!, ...(vercelUrl ? [vercelUrl] : [])])],
      emailAndPassword: { enabled: true, requireEmailVerification: false, autoSignIn: true },
      plugins: [username({
        minUsernameLength: 3,
        maxUsernameLength: 24,
        usernameValidator: (value) => /^[a-z0-9][a-z0-9_-]{2,23}$/.test(value),
        displayUsername: false,
        immutableUsername: true
      })],
      advanced: {
        database: { generateId: false },
        defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', secure: siteUrl!.startsWith('https://') }
      }
    })
  : null;

export async function verifiedSession(headers: Headers) {
  if (!auth) return null;
  return auth.api.getSession({ headers });
}
