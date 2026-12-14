-- Private, append-only abuse reports. The report snapshot survives comment deletion.
create table if not exists public.nomu_comment_reports (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null,
  post_slug text not null check (post_slug ~ '^[a-z0-9][a-z0-9-]{0,95}$'),
  comment_body text not null check (char_length(comment_body) between 3 and 1500),
  reason text not null check (reason in ('spam', 'harassment', 'private-info', 'other')),
  details text not null default '' check (char_length(details) <= 500),
  status text not null default 'received' check (status in ('received', 'reviewed', 'actioned', 'dismissed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists nomu_comment_reports_status_created_idx
  on public.nomu_comment_reports(status, created_at desc);

revoke all on public.nomu_comment_reports from public;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'nomu_y2k_runtime') then
    raise exception 'Expected least-privilege runtime role nomu_y2k_runtime is missing';
  end if;
  execute 'grant insert on public.nomu_comment_reports to nomu_y2k_runtime';
end
$$;
