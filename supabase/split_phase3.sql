-- Split security hardening — "phase 3" (idempotent; touches split_* objects only).
-- Run this INSTEAD of part 2 of score_guard.sql. Safe to run more than once.
--
-- What it does
--   1. Session guard (split_award_session_xp): the server stamps created_at, blocks
--      banned accounts, rejects malformed rows, and ignores any client-supplied
--      xp / tokens / accuracy / avg_ms.
--   2. CHECK constraint split_sessions_plausible (the rule score_guard.sql part 2 described).
--   3. Index for public profile lookups by username.
--   4. Profile guards: username format (3-20 chars, a-z 0-9 _), display name / avatar limits,
--      plus length backstops on the table itself.
--   5. RLS policies rewritten to use (select auth.uid()) / (select public.split_is_admin())
--      so the checks are evaluated once per query instead of once per row. Banned profiles
--      are hidden from the public (own row and admins can still read them).
--   6. Least-privilege table grants: no TRUNCATE anywhere; anon is read-only and never sees
--      sessions or flags; signed-in sessions are append-only.
--   7. Leaderboard RPC hides banned profiles (phase 4).

-- ---------------------------------------------------------------------------
-- 1. Session guard
-- ---------------------------------------------------------------------------
create or replace function public.split_award_session_xp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_base_per_q integer;
  v_acc numeric;
  v_mult numeric := 1.0;
  v_xp integer := 0;
  v_tokens integer := 0;
  v_avg_sec numeric;
  v_today date := (now() at time zone 'utc')::date;
  v_prev_date date;
  v_cur_streak integer;
  v_long_streak integer;
  v_new_xp integer;
  v_new_level integer;
  v_banned boolean;
begin
  -- Never let an authenticated caller post a session as somebody else.
  if auth.uid() is not null and new.user_id is distinct from auth.uid() then
    raise exception 'cannot post a session for another user' using errcode = '42501';
  end if;

  new.id := coalesce(new.id, gen_random_uuid());
  -- The server owns the clock: no backdated runs for daily / weekly boards.
  new.created_at := now();

  -- Ensure profile row exists even if an existing FocusED user signs in before client upsert.
  insert into public.split_profiles (id) values (new.user_id) on conflict (id) do nothing;

  select is_banned into v_banned from public.split_profiles where id = new.user_id;
  if coalesce(v_banned, false) then
    raise exception 'account suspended' using errcode = '42501';
  end if;

  -- Normalise / validate client-supplied fields.
  if new.mode is null or new.mode not in ('time', 'questions', 'zen', 'retry', 'sprint', 'daily') then
    raise exception 'invalid mode' using errcode = '22023';
  end if;
  if new.difficulty is null or new.difficulty not in ('easy-peasy', 'medium-hard', 'stressing') then
    raise exception 'invalid difficulty' using errcode = '22023';
  end if;

  new.domain := left(coalesce(nullif(btrim(new.domain), ''), 'all'), 80);
  new.subtopic := left(coalesce(nullif(btrim(new.subtopic), ''), 'all'), 80);
  new.format := left(coalesce(nullif(btrim(new.format), ''), 'all'), 20);

  if new.answered is null or new.answered < 1 or new.answered > 1000 then
    raise exception 'invalid answered count' using errcode = '23514';
  end if;
  if new.correct is null or new.correct < 0 or new.correct > new.answered then
    raise exception 'invalid correct count' using errcode = '23514';
  end if;
  if new.elapsed_ms is null or new.elapsed_ms < 0 or new.elapsed_ms > 86400000 then
    raise exception 'invalid elapsed time' using errcode = '23514';
  end if;
  if new.elapsed_ms < new.correct * 1500 then
    raise exception 'run too fast to count' using errcode = '23514';
  end if;

  if jsonb_typeof(new.subtopic_stats) is distinct from 'array' or pg_column_size(new.subtopic_stats) > 20000 then
    new.subtopic_stats := '[]'::jsonb;
  end if;
  new.daily_date := case when new.mode = 'daily' then v_today else null end;

  -- Recompute accuracy safely on the server.
  v_acc := (new.correct::numeric / new.answered::numeric) * 100.0;
  v_avg_sec := (new.elapsed_ms::numeric / 1000.0) / new.answered::numeric;
  new.accuracy := round(v_acc, 2);
  new.avg_ms := round(new.elapsed_ms::numeric / new.answered::numeric, 2);

  -- Base XP per correct answer by difficulty.
  v_base_per_q := case new.difficulty
    when 'easy-peasy' then 10
    when 'medium-hard' then 20
    when 'stressing' then 35
    else 20
  end;

  -- Anti-spam guard: require at least 1.5 seconds per answered question.
  if new.correct > 0 and v_avg_sec >= 1.5 then
    if v_acc >= 100 then
      v_mult := 1.5;
    elsif v_acc >= 80 then
      v_mult := 1.2;
    else
      v_mult := 1.0;
    end if;
    v_xp := round(new.correct * v_base_per_q * v_mult);
    v_tokens := greatest(1, floor(v_xp / 10.0)::integer);
  else
    v_xp := 0;
    v_tokens := 0;
  end if;
  new.xp_earned := v_xp;
  new.tokens_earned := v_tokens;

  -- Update split_profiles totals and UTC daily streak.
  select last_active_date, current_streak, longest_streak, xp
    into v_prev_date, v_cur_streak, v_long_streak, v_new_xp
    from public.split_profiles
    where id = new.user_id
    for update;

  if v_avg_sec >= 1.5 then
    if v_prev_date is null then
      v_cur_streak := 1;
    elsif v_prev_date = v_today then
      v_cur_streak := greatest(1, coalesce(v_cur_streak, 1));
    elsif v_prev_date = (v_today - 1) then
      v_cur_streak := coalesce(v_cur_streak, 0) + 1;
    else
      v_cur_streak := 1;
    end if;
    v_prev_date := v_today;
    v_long_streak := greatest(coalesce(v_long_streak, 0), v_cur_streak);
  end if;

  v_new_xp := coalesce(v_new_xp, 0) + v_xp;
  v_new_level := greatest(1, floor(sqrt(v_new_xp::numeric / 100.0))::integer + 1);

  update public.split_profiles
    set xp = v_new_xp,
        tokens = tokens + v_tokens,
        level = v_new_level,
        total_answered = total_answered + new.answered,
        total_correct = total_correct + new.correct,
        current_streak = coalesce(v_cur_streak, 0),
        longest_streak = coalesce(v_long_streak, 0),
        last_active_date = v_prev_date,
        updated_at = now()
    where id = new.user_id;

  return new;
end;
$$;

drop trigger if exists split_on_session_insert on public.split_sessions;
create trigger split_on_session_insert
  before insert on public.split_sessions
  for each row execute function public.split_award_session_xp();

-- ---------------------------------------------------------------------------
-- 2. Plausibility constraint (replaces part 2 of score_guard.sql)
--    NOT VALID: existing rows are grandfathered, every new row is checked.
-- ---------------------------------------------------------------------------
alter table public.split_sessions drop constraint if exists split_sessions_plausible;
alter table public.split_sessions
  add constraint split_sessions_plausible check (
    answered between 1 and 1000
    and correct between 0 and answered
    and elapsed_ms between 0 and 86400000
    and elapsed_ms >= correct * 1500
  ) not valid;

-- Undo: alter table public.split_sessions drop constraint split_sessions_plausible;

-- ---------------------------------------------------------------------------
-- 3. Username lookup index (for /u/[username])
-- ---------------------------------------------------------------------------
create index if not exists split_profiles_username_idx on public.split_profiles (username);

-- Undo: drop index split_profiles_username_idx;

-- ---------------------------------------------------------------------------
-- 4. Profile guards
-- ---------------------------------------------------------------------------
create or replace function public.split_guard_profile()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if exists (select 1 from public.split_profiles where id = auth.uid() and is_admin) then return new; end if;

  -- Normalise public-facing fields before they are stored or length-checked.
  new.display_name := btrim(coalesce(new.display_name, ''));
  if new.display_name = '' then new.display_name := 'Scholar'; end if;
  if char_length(new.display_name) > 80 then
    raise exception 'display name must be 80 characters or fewer' using errcode = '22001';
  end if;
  if new.avatar_url is not null then
    new.avatar_url := btrim(new.avatar_url);
    if char_length(new.avatar_url) > 500 then
      raise exception 'avatar url must be 500 characters or fewer' using errcode = '22001';
    end if;
  end if;

  if tg_op = 'INSERT' then
    new.is_admin := false;
    new.is_banned := false;
    new.xp := 0;
    new.tokens := 0;
    new.total_answered := 0;
    new.total_correct := 0;
    new.current_streak := 0;
    new.longest_streak := 0;
    return new;
  end if;

  if row(new.id, new.is_admin, new.is_banned, new.xp, new.tokens, new.level, new.total_answered,
         new.total_correct, new.current_streak, new.longest_streak, new.last_active_date,
         new.username_changed_at, new.created_at)
     is distinct from
     row(old.id, old.is_admin, old.is_banned, old.xp, old.tokens, old.level, old.total_answered,
         old.total_correct, old.current_streak, old.longest_streak, old.last_active_date,
         old.username_changed_at, old.created_at)
  then
    raise exception 'protected profile column' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists aa_split_guard_profile on public.split_profiles;
create trigger aa_split_guard_profile
  before insert or update on public.split_profiles
  for each row execute function public.split_guard_profile();

create or replace function public.split_guard_username()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  reserved text[] := array[
    'admin', 'administrator', 'focused', 'split', 'mod', 'moderator',
    'official', 'support', 'system', 'root', 'staff', 'owner'
  ];
begin
  if new.username is not null then
    new.username := lower(btrim(new.username));
    if new.username = '' then new.username := null; end if;
  end if;

  if new.username is not null and not public.split_is_admin() then
    if new.username = any(reserved) then
      raise exception 'That username is reserved.' using errcode = '23514';
    end if;
    if new.username !~ '^[a-z0-9_]{3,20}$' then
      raise exception 'Username must be 3-20 characters: a-z, 0-9, or underscore.' using errcode = '22023';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.username is distinct from old.username then
    if not public.split_is_admin() then
      if old.username_changed_at is not null and old.username_changed_at > now() - interval '30 days' then
        raise exception 'You can only change your username once every 30 days.' using errcode = '22023';
      end if;
    end if;
    new.username_changed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists split_guard_username_trg on public.split_profiles;
create trigger split_guard_username_trg
  before insert or update on public.split_profiles
  for each row execute function public.split_guard_username();

-- Keep the sign-up trigger from ever inserting a name/avatar that breaks the limits above.
create or replace function public.split_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Scholar'
  );
  insert into public.split_profiles (id, display_name, avatar_url)
  values (new.id, left(v_name, 80), left(new.raw_user_meta_data ->> 'avatar_url', 500))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Table-level backstops (safe on existing rows).
alter table public.split_profiles drop constraint if exists split_profiles_display_name_len;
alter table public.split_profiles
  add constraint split_profiles_display_name_len check (char_length(display_name) between 1 and 80);
alter table public.split_profiles drop constraint if exists split_profiles_avatar_len;
alter table public.split_profiles
  add constraint split_profiles_avatar_len check (avatar_url is null or char_length(avatar_url) <= 500);
alter table public.split_profiles drop constraint if exists split_profiles_username_fmt;
alter table public.split_profiles
  add constraint split_profiles_username_fmt check (username is null or username ~ '^[a-z0-9_]{3,20}$');

-- ---------------------------------------------------------------------------
-- 5. RLS policies — one-time initplans, and banned profiles hidden from the public
-- ---------------------------------------------------------------------------
drop policy if exists split_badges_admin_all on public.split_badges;
create policy split_badges_admin_all on public.split_badges
  for all to public
  using ((select public.split_is_admin()))
  with check ((select public.split_is_admin()));

drop policy if exists split_badges_read_all on public.split_badges;
create policy split_badges_read_all on public.split_badges
  for select to public using (true);

drop policy if exists split_notices_admin_all on public.split_notices;
create policy split_notices_admin_all on public.split_notices
  for all to public
  using ((select public.split_is_admin()))
  with check ((select public.split_is_admin()));

drop policy if exists split_notices_read_all on public.split_notices;
create policy split_notices_read_all on public.split_notices
  for select to public
  using ((active = true) or (select public.split_is_admin()));

drop policy if exists split_profiles_insert_own on public.split_profiles;
create policy split_profiles_insert_own on public.split_profiles
  for insert to public
  with check (id = (select auth.uid()));

drop policy if exists split_profiles_select_public on public.split_profiles;
create policy split_profiles_select_public on public.split_profiles
  for select to public
  using (
    (not is_banned)
    or (id = (select auth.uid()))
    or (select public.split_is_admin())
  );

drop policy if exists split_profiles_update_admin on public.split_profiles;
create policy split_profiles_update_admin on public.split_profiles
  for update to public
  using ((select public.split_is_admin()))
  with check ((select public.split_is_admin()));

drop policy if exists split_profiles_update_own on public.split_profiles;
create policy split_profiles_update_own on public.split_profiles
  for update to public
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists split_question_flags_delete_admin on public.split_question_flags;
create policy split_question_flags_delete_admin on public.split_question_flags
  for delete to authenticated
  using ((select public.split_is_admin()));

drop policy if exists split_question_flags_insert_own on public.split_question_flags;
create policy split_question_flags_insert_own on public.split_question_flags
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists split_question_flags_select on public.split_question_flags;
create policy split_question_flags_select on public.split_question_flags
  for select to authenticated
  using ((user_id = (select auth.uid())) or (select public.split_is_admin()));

drop policy if exists split_question_flags_update_admin on public.split_question_flags;
create policy split_question_flags_update_admin on public.split_question_flags
  for update to authenticated
  using ((select public.split_is_admin()))
  with check ((select public.split_is_admin()));

drop policy if exists split_questions_admin_all on public.split_questions;
create policy split_questions_admin_all on public.split_questions
  for all to public
  using ((select public.split_is_admin()))
  with check ((select public.split_is_admin()));

drop policy if exists split_questions_read_all on public.split_questions;
create policy split_questions_read_all on public.split_questions
  for select to public
  using ((active = true) or (select public.split_is_admin()));

drop policy if exists split_sessions_insert_own on public.split_sessions;
create policy split_sessions_insert_own on public.split_sessions
  for insert to public
  with check (user_id = (select auth.uid()));

drop policy if exists split_sessions_select_own on public.split_sessions;
create policy split_sessions_select_own on public.split_sessions
  for select to public
  using (user_id = (select auth.uid()));

drop policy if exists split_user_badges_admin_all on public.split_user_badges;
create policy split_user_badges_admin_all on public.split_user_badges
  for all to public
  using ((select public.split_is_admin()))
  with check ((select public.split_is_admin()));

drop policy if exists split_user_badges_read_all on public.split_user_badges;
create policy split_user_badges_read_all on public.split_user_badges
  for select to public using (true);

-- ---------------------------------------------------------------------------
-- 6. Least-privilege table grants
-- ---------------------------------------------------------------------------
-- TRUNCATE bypasses RLS, so neither API role may hold it (or REFERENCES / TRIGGER).
revoke truncate, references, trigger on table
  public.split_badges, public.split_notices, public.split_profiles, public.split_question_flags,
  public.split_questions, public.split_sessions, public.split_user_badges
  from anon, authenticated;

-- Anonymous visitors are read-only, and never touch sessions or question flags.
revoke insert, update, delete, truncate on table
  public.split_badges, public.split_notices, public.split_profiles,
  public.split_questions, public.split_user_badges
  from anon;
revoke all on table public.split_sessions, public.split_question_flags from anon;

-- Signed-in users: sessions are append-only; profiles cannot be deleted.
revoke update, delete, truncate on table public.split_sessions from authenticated;
revoke delete on table public.split_profiles from authenticated;

-- ---------------------------------------------------------------------------
-- 7. Leaderboard RPC — banned profiles are never ranked
-- ---------------------------------------------------------------------------
create or replace function public.split_get_leaderboard(
  p_period text default 'weekly',
  p_metric text default 'xp',
  p_limit integer default 25
)
returns table (
  rank bigint,
  user_id uuid,
  display_name text,
  avatar_url text,
  level integer,
  xp bigint,
  tokens bigint,
  total_correct bigint,
  total_answered bigint,
  accuracy numeric,
  avg_sec_per_q numeric,
  current_streak integer
)
language sql
stable
security definer
set search_path = public
as $$
  with bounds as (
    select case p_period
      when 'daily' then date_trunc('day', now() at time zone 'utc') at time zone 'utc'
      when 'weekly' then now() - interval '7 days'
      when 'monthly' then now() - interval '30 days'
      else timestamptz '1970-01-01 00:00:00+00'
    end as since_ts
  ),
  agg as (
    select
      s.user_id,
      sum(s.xp_earned)::bigint as xp,
      sum(s.tokens_earned)::bigint as tokens,
      sum(s.correct)::bigint as total_correct,
      sum(s.answered)::bigint as total_answered,
      sum(s.elapsed_ms)::bigint as total_ms
    from public.split_sessions s, bounds b
    where s.created_at >= b.since_ts
      and s.answered > 0
      and (s.elapsed_ms::numeric / 1000.0) / s.answered::numeric >= 1.5
    group by s.user_id
  ),
  joined as (
    select
      p.id as user_id,
      p.display_name,
      p.avatar_url,
      p.level,
      coalesce(a.xp, 0)::bigint as xp,
      coalesce(a.tokens, 0)::bigint as tokens,
      coalesce(a.total_correct, 0)::bigint as total_correct,
      coalesce(a.total_answered, 0)::bigint as total_answered,
      case when coalesce(a.total_answered, 0) > 0
        then round((a.total_correct::numeric / a.total_answered::numeric) * 100.0, 1)
        else 0 end as accuracy,
      case when coalesce(a.total_answered, 0) > 0
        then round((a.total_ms::numeric / 1000.0) / a.total_answered::numeric, 2)
        else null end as avg_sec_per_q,
      p.current_streak
    from agg a
    join public.split_profiles p on p.id = a.user_id
    where p.is_banned = false
      and (
        p_metric <> 'speed'
        or (
          coalesce(a.total_correct, 0) >= 10
          and a.total_answered > 0
          and (a.total_correct::numeric / a.total_answered::numeric) >= 0.70
        )
      )
  )
  select
    row_number() over (
      order by
        case when p_metric = 'speed' then coalesce(j.avg_sec_per_q, 999999) else 0 end asc,
        case when p_metric <> 'speed' then j.xp else 0 end desc,
        j.accuracy desc,
        j.total_correct desc
    ) as rank,
    j.user_id,
    j.display_name,
    j.avatar_url,
    j.level,
    j.xp,
    j.tokens,
    j.total_correct,
    j.total_answered,
    j.accuracy,
    j.avg_sec_per_q,
    j.current_streak
  from joined j
  limit greatest(1, least(coalesce(p_limit, 25), 100));
$$;

-- Undo of the phase 4 leaderboard filter: recreate split_get_leaderboard without
-- "where p.is_banned = false" (see git history for the previous definition).
