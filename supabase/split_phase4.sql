-- Phase 4. Idempotent; adds a split_* function only. The old function stays.
create or replace function public.split_get_leaderboard_v2(
  p_period text default 'weekly', p_metric text default 'xp', p_mode text default 'all',
  p_limit integer default 26, p_offset integer default 0)
returns table(rank bigint, user_id uuid, display_name text, avatar_url text, level integer, xp bigint, tokens bigint,
  total_correct bigint, total_answered bigint, accuracy numeric, avg_sec_per_q numeric, current_streak integer)
language sql stable security definer set search_path = public as $$
  with agg as (
    select s.user_id, sum(s.xp_earned)::bigint xp, sum(s.tokens_earned)::bigint tokens,
      sum(s.correct)::bigint c, sum(s.answered)::bigint n, sum(s.elapsed_ms)::bigint ms
    from public.split_sessions s
    where s.created_at >= case p_period
        when 'daily' then date_trunc('day', now() at time zone 'utc') at time zone 'utc'
        when 'weekly' then now() - interval '7 days'
        when 'monthly' then now() - interval '30 days'
        else timestamptz '1970-01-01' end
      and (p_mode = 'all' or s.mode = p_mode)
      and s.answered > 0 and s.elapsed_ms >= s.answered * 1500
    group by s.user_id
  ), ranked as (
    select row_number() over (order by
        case when p_metric = 'speed' then a.ms::numeric / a.n else 0 end,
        case when p_metric <> 'speed' then a.xp else 0 end desc,
        a.c::numeric / a.n desc, a.c desc, p.id) as rank,
      p.id, p.display_name, p.avatar_url, p.level, a.xp, a.tokens, a.c, a.n,
      round(a.c::numeric / a.n * 100, 1) acc, round(a.ms::numeric / 1000 / a.n, 2) sec, p.current_streak
    from agg a join public.split_profiles p on p.id = a.user_id
    where not coalesce(p.is_banned, false)
      and (p_metric <> 'speed' or (a.c >= 10 and a.c::numeric / a.n >= 0.7))
  )
  select * from ranked order by rank
  limit greatest(1, least(coalesce(p_limit, 26), 101))
  offset greatest(0, coalesce(p_offset, 0));
$$;
grant execute on function public.split_get_leaderboard_v2(text, text, text, integer, integer) to anon, authenticated;
