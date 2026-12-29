create table if not exists public.hh_reply_feedback (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('helpful', 'wrong_language', 'misheard', 'unclear', 'other')),
  created_at timestamptz not null default now()
);
alter table public.hh_reply_feedback enable row level security;
revoke all on public.hh_reply_feedback from anon, authenticated;
grant insert (user_id, reason) on public.hh_reply_feedback to authenticated;
drop policy if exists submit_own_reply_feedback on public.hh_reply_feedback;
create policy submit_own_reply_feedback on public.hh_reply_feedback for insert to authenticated
with check (user_id = (select auth.uid()));
