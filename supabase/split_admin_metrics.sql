-- Admin-only totals from split_sessions (signed-in users, admins excluded). Idempotent.
-- Undo: drop function public.split_admin_metrics();
create or replace function public.split_admin_metrics()
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not public.split_is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return (
    with s as (
      select x.user_id, x.answered, x.correct, x.created_at,
        row_number() over (partition by x.user_id order by x.created_at) as n,
        count(*) over (partition by x.user_id) as total
      from public.split_sessions x join public.split_profiles p on p.id = x.user_id
      where x.answered > 0 and not coalesce(p.is_admin, false)
    ), u as (
      select user_id,
        count(distinct (created_at at time zone 'utc')::date) as days,
        max(created_at) as last_run,
        max(total) as runs,
        -- first half of a user's runs against the second half
        sum(correct) filter (where n <= total / 2)::numeric / nullif(sum(answered) filter (where n <= total / 2), 0) as early,
        sum(correct) filter (where n > total - total / 2)::numeric / nullif(sum(answered) filter (where n > total - total / 2), 0) as late
      from s group by user_id
    )
    select json_build_object(
      'users', (select count(*) from u),
      'active_7d', (select count(*) from u where last_run > now() - interval '7 days'),
      'returned', (select count(*) from u where days >= 2),
      'runs_7d', (select count(*) from s where created_at > now() - interval '7 days'),
      'answered_7d', (select coalesce(sum(answered), 0) from s where created_at > now() - interval '7 days'),
      'improve_sample', (select count(*) from u where runs >= 4),
      'accuracy_change', (select round(avg(late - early) * 100, 1) from u where runs >= 4)
    )
  );
end $$;
revoke all on function public.split_admin_metrics() from public, anon;
grant execute on function public.split_admin_metrics() to authenticated;
