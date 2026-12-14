-- Remove broad default table grants from the runtime role; reports are insert-only at runtime.
do $$
begin
  if to_regclass('public.nomu_comment_reports') is null then
    raise exception 'Apply 20261107000100_comment_reports.sql before tightening report privileges';
  end if;
  if not exists (select 1 from pg_roles where rolname = 'nomu_y2k_runtime') then
    raise exception 'Expected least-privilege runtime role nomu_y2k_runtime is missing';
  end if;
  execute 'revoke all privileges on table public.nomu_comment_reports from nomu_y2k_runtime';
  execute 'grant insert on table public.nomu_comment_reports to nomu_y2k_runtime';
end
$$;
