-- Block normal users from changing privileged profile columns. Admins and
-- SECURITY DEFINER functions (XP award etc.) keep working.
-- Trigger name starts with "aa_" so it runs before other triggers (e.g. username cooldown).
create or replace function public.split_guard_profile()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if exists (select 1 from public.split_profiles where id = auth.uid() and is_admin) then return new; end if;

  if tg_op = 'INSERT' then
    new.is_admin := false; new.is_banned := false;
    new.xp := 0; new.tokens := 0; new.total_answered := 0; new.total_correct := 0;
    new.current_streak := 0; new.longest_streak := 0;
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
end $$;

drop trigger if exists aa_split_guard_profile on public.split_profiles;
create trigger aa_split_guard_profile before insert or update on public.split_profiles
  for each row execute function public.split_guard_profile();

-- Undo: drop trigger aa_split_guard_profile on public.split_profiles;
