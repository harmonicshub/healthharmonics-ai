-- Guest WhatsApp chat (no web account). Run once in the Supabase SQL Editor.
create table if not exists public.hh_guests (
  phone text primary key,
  consented_at timestamptz,
  language text not null default 'en' check (language in ('en','pcm','ig','yo','ha')),
  history jsonb not null default '[]'::jsonb,
  day date not null default current_date,
  requests integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.hh_guests enable row level security;
revoke all on public.hh_guests from anon, authenticated;
grant select, insert, update, delete on public.hh_guests to service_role;

-- Counts one AI reply (15 per number per day) and clears chat text idle for 24 hours.
create or replace function public.hh_guest_allow(p_phone text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare accepted integer;
begin
  update public.hh_guests set history = '[]'::jsonb
    where updated_at < now() - interval '24 hours' and history <> '[]'::jsonb;
  update public.hh_guests
    set requests = case when day = current_date then requests + 1 else 1 end,
        day = current_date, updated_at = now()
    where phone = p_phone and consented_at is not null and (day <> current_date or requests < 15)
    returning requests into accepted;
  return accepted is not null;
end;
$$;
revoke all on function public.hh_guest_allow(text) from public, anon, authenticated;
grant execute on function public.hh_guest_allow(text) to service_role;
