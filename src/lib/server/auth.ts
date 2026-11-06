import type { APIContext } from 'astro';
import { neonPool, verifiedSession } from './neon-auth';

export async function requireUser(context: APIContext) {
  const session = await verifiedSession(context.request.headers);
  return session?.user ?? null;
}

export async function currentProfile(context: APIContext) {
  const user = await requireUser(context);
  if (!user) return null;
  const { rows } = await neonPool().query<{ username: string; role: string }>(
    'select username, role from public.nomu_profiles where id = $1', [user.id]
  );
  const profile = rows[0];
  return profile ? { id: user.id, username: profile.username, role: profile.role } : null;
}

/** A banned or absent profile may not mutate content. */
export async function requireActiveProfile(context: APIContext) {
  const actor = await currentProfile(context);
  return actor && actor.role !== 'banned' ? actor : null;
}
