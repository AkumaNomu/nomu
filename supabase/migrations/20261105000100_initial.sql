-- NOMU / WWW initial social backend (run on a NEW Supabase project).
-- Supabase Auth owns passwords and sessions. The public tables contain no email aliases.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9_-]{2,23}$'),
  role text not null default 'member' check (role in ('member','admin','banned')),
  created_at timestamptz not null default now()
);
create table if not exists public.posts (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{0,95}$'),
  title text not null,
  published_at timestamptz not null default now()
);
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_slug text not null references public.posts(slug) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 3 and 1500),
  status text not null default 'published' check (status in ('published','hidden')),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_created_idx on public.comments(post_slug, created_at desc);
create index if not exists comments_author_created_idx on public.comments(author_id, created_at desc);
create table if not exists public.votes (
  post_slug text not null references public.posts(slug) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(post_slug, user_id) -- one vote per account per post
);
create index if not exists votes_post_idx on public.votes(post_slug);

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.votes enable row level security;

revoke all on public.profiles, public.posts, public.comments, public.votes from anon, authenticated;
grant select on public.profiles, public.posts, public.comments to anon, authenticated;
-- votes intentionally have NO direct public access; counts go through server APIs.
create policy "read profiles" on public.profiles for select to anon, authenticated using (true);
create policy "read published posts" on public.posts for select to anon, authenticated using (true);
create policy "read visible comments" on public.comments for select to anon, authenticated using (status = 'published');
-- No public INSERT/UPDATE/DELETE policies. All mutations are server endpoints using service role
-- AFTER validating Supabase Auth user, origin, permissions, inputs, and throttling.
-- Never expose SUPABASE_SERVICE_ROLE_KEY in public environment variables.
