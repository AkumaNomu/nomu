-- Durable, cross-instance rate limit windows for public mutation routes.
-- Values stored in bucket_key are HMAC fingerprints, never raw client IPs or user IDs.

create table if not exists public.nomu_rate_limits (
  bucket_key text primary key check (bucket_key ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  hits integer not null check (hits > 0)
);

create index if not exists nomu_rate_limits_window_idx
  on public.nomu_rate_limits(window_started_at);

revoke all on public.nomu_rate_limits from public;
