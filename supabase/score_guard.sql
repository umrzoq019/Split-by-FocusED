-- REVIEW BEFORE RUNNING. Not applied anywhere.
-- 1) Read-only: who can write what? Users must NOT be able to update xp/tokens/totals or edit sessions.
select tablename, policyname, cmd, qual, with_check
from pg_policies where tablename in ('split_sessions', 'split_profiles');
select grantee, table_name, column_name, privilege_type
from information_schema.column_privileges
where table_name = 'split_profiles' and grantee = 'authenticated' and privilege_type = 'UPDATE';

-- 2) Reject impossible NEW sessions (NOT VALID leaves old rows alone).
-- This stops crude fakes only. Real protection = grading answers in the database.
alter table public.split_sessions
  add constraint split_sessions_plausible check (
    answered between 1 and 1000
    and correct between 0 and answered
    and elapsed_ms between 0 and 86400000
    and elapsed_ms >= correct * 1500   -- under 1.5 s per correct answer on average
  ) not valid;

-- Undo: alter table public.split_sessions drop constraint split_sessions_plausible;
