/** Sync the static MDX archive index into Neon; article bodies remain bundled with Astro. */
import 'dotenv/config';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import matter from 'gray-matter';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Set DATABASE_URL in the environment.');

const directory = join(process.cwd(), 'src', 'content', 'writing');
const files = (await readdir(directory)).filter((file) => /\.(md|mdx)$/.test(file)).sort();
const seen = new Set<string>();
const posts: Array<{ slug: string; title: string; publishedAt: Date; active: boolean }> = [];

for (const file of files) {
  const slug = file.replace(/\.(md|mdx)$/, '');
  if (!/^[a-z0-9][a-z0-9-]{0,95}$/.test(slug) || seen.has(slug)) throw new Error(`Invalid or duplicate post slug: ${slug}`);
  seen.add(slug);

  const { data } = matter(await readFile(join(directory, file), 'utf8'));
  if (typeof data.title !== 'string' || !data.title.trim()) throw new Error(`Missing title: ${file}`);
  if (!(data.date instanceof Date) || Number.isNaN(data.date.valueOf())) throw new Error(`Missing or invalid date: ${file}`);
  if (typeof data.description !== 'string' || !Array.isArray(data.tags) || !data.tags.every((tag: unknown) => typeof tag === 'string')) {
    throw new Error(`Invalid description or tags: ${file}`);
  }
  if (typeof data.draft !== 'boolean') throw new Error(`Missing boolean draft field: ${file}`);
  posts.push({ slug, title: data.title.trim(), publishedAt: data.date, active: data.draft !== true });
}

const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 10_000 });
try {
  const client = await pool.connect();
  try {
    await client.query('begin');
    for (const post of posts) {
      await client.query(
        `insert into public.nomu_posts(slug, title, published_at, active)
         values ($1, $2, $3, $4)
         on conflict (slug) do update set title = excluded.title, published_at = excluded.published_at, active = excluded.active`,
        [post.slug, post.title, post.publishedAt, post.active]
      );
    }
    await client.query(
      `update public.nomu_posts set active = false where active = true and slug <> all($1::text[])`,
      [posts.map(({ slug }) => slug)]
    );
    await client.query('commit');
    console.log(`Synced ${posts.filter((post) => post.active).length} published MDX posts (${posts.length} indexed).`);
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
