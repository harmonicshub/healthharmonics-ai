create table if not exists public.hh_health_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  occurred_on date not null,
  category text not null check (category in ('Symptom', 'Medication', 'Allergy', 'Medical history', 'Follow-up')),
  note text not null check (char_length(btrim(note)) between 1 and 1500)
);

alter table public.hh_health_entries enable row level security;
revoke all on public.hh_health_entries from anon, authenticated;
grant select, insert, update, delete on public.hh_health_entries to authenticated;
drop policy if exists own_health_entries on public.hh_health_entries;
create policy own_health_entries on public.hh_health_entries
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create index if not exists hh_health_entries_user_date
  on public.hh_health_entries (user_id, occurred_on desc, id);
