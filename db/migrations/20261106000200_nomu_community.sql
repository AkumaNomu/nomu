-- NOMU community tables for Neon. Additive by design; existing public tables are untouched.
-- Apply only after the auth migration creates public."user" with UUID ids.

create table if not exists public.nomu_profiles (
  id uuid primary key references public."user"(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9_-]{2,23}$'),
  role text not null default 'member' check (role in ('member', 'admin', 'banned')),
  created_at timestamptz not null default now()
);

create table if not exists public.nomu_posts (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{0,95}$'),
  title text not null,
  published_at timestamptz not null,
  active boolean not null default true
);

create table if not exists public.nomu_comments (
  id uuid primary key default gen_random_uuid(),
  post_slug text not null references public.nomu_posts(slug) on delete restrict,
  author_id uuid not null references public.nomu_profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 3 and 1500),
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now()
);
create index if not exists nomu_comments_post_created_idx on public.nomu_comments(post_slug, created_at desc);
create index if not exists nomu_comments_author_created_idx on public.nomu_comments(author_id, created_at desc);

create table if not exists public.nomu_votes (
  post_slug text not null references public.nomu_posts(slug) on delete restrict,
  user_id uuid not null references public.nomu_profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_slug, user_id)
);
create index if not exists nomu_votes_post_idx on public.nomu_votes(post_slug);

create table if not exists public.nomu_comment_limits (
  user_id uuid primary key references public.nomu_profiles(id) on delete cascade,
  last_created_at timestamptz not null
);

revoke all on public.nomu_profiles, public.nomu_posts, public.nomu_comments, public.nomu_votes, public.nomu_comment_limits from public;
