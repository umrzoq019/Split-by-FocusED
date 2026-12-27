-- Phase 2. Idempotent; touches split_* objects only.
create table if not exists public.split_question_flags (
  id bigint generated always as identity constraint split_question_flags_pkey primary key,
  question_id text not null constraint split_question_flags_question_len check (length(question_id) <= 100),
  user_id uuid not null default auth.uid(),
  status text not null default 'open' constraint split_question_flags_status check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  constraint split_question_flags_once unique (question_id, user_id)
);
create index if not exists split_question_flags_status_idx on public.split_question_flags (status, created_at desc);
alter table public.split_question_flags enable row level security;

revoke all on public.split_question_flags from anon, authenticated;
grant select, delete on public.split_question_flags to authenticated;
grant insert (question_id) on public.split_question_flags to authenticated;
grant update (status) on public.split_question_flags to authenticated;

drop policy if exists split_question_flags_insert_own on public.split_question_flags;
create policy split_question_flags_insert_own on public.split_question_flags
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists split_question_flags_select on public.split_question_flags;
create policy split_question_flags_select on public.split_question_flags
  for select to authenticated using (user_id = auth.uid() or public.split_is_admin());
drop policy if exists split_question_flags_update_admin on public.split_question_flags;
create policy split_question_flags_update_admin on public.split_question_flags
  for update to authenticated using (public.split_is_admin()) with check (public.split_is_admin());
drop policy if exists split_question_flags_delete_admin on public.split_question_flags;
create policy split_question_flags_delete_admin on public.split_question_flags
  for delete to authenticated using (public.split_is_admin());
