create table if not exists public.hh_profiles (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  display_name text not null default '',
  language text not null default 'en' check (language in ('en','pcm','ig','yo','ha')),
  notifications jsonb not null default '{}',
  phone text not null default ''
);
create table if not exists public.hh_chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  messages jsonb not null check (jsonb_typeof(messages) = 'array'),
  title text not null,
  updated_at timestamptz not null default now()
);
alter table public.hh_profiles enable row level security;
alter table public.hh_chats enable row level security;
create policy own_profile on public.hh_profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own_chat on public.hh_chats for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.hh_profiles, public.hh_chats to authenticated;
grant select, insert, update, delete on public.hh_profiles, public.hh_chats to service_role;

create table if not exists public.hh_whatsapp (
  phone text primary key,
  user_id uuid not null unique references auth.users on delete cascade,
  chat_id uuid references public.hh_chats on delete set null
);
create table if not exists public.hh_link_codes (
  user_id uuid primary key references auth.users on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null
);
create table if not exists public.hh_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null,
  requests integer not null,
  primary key (user_id,day)
);
alter table public.hh_whatsapp enable row level security;
alter table public.hh_link_codes enable row level security;
alter table public.hh_usage enable row level security;
revoke all on public.hh_whatsapp, public.hh_link_codes, public.hh_usage from anon, authenticated;
grant select, insert, update, delete on public.hh_whatsapp, public.hh_link_codes, public.hh_usage to service_role;

create or replace function public.hh_consume_link(p_hash text, p_phone text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare account_id uuid;
begin
  delete from public.hh_link_codes where code_hash = p_hash and expires_at > now()
    returning user_id into account_id;
  if account_id is null then return false; end if;
  insert into public.hh_whatsapp(phone,user_id) values(p_phone,account_id);
  return true;
exception when unique_violation then return false;
end;
$$;

create or replace function public.hh_allow_chat(p_user uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare accepted integer;
begin
  insert into public.hh_usage(user_id,day,requests) values(p_user,current_date,1)
  on conflict (user_id, day) do update set requests = hh_usage.requests + 1
    where hh_usage.requests < 30
  returning requests into accepted;
  return accepted is not null;
end;
$$;
revoke all on function public.hh_consume_link(text,text), public.hh_allow_chat(uuid) from public, anon, authenticated;
grant execute on function public.hh_consume_link(text,text), public.hh_allow_chat(uuid) to service_role;

create table if not exists public.hh_whatsapp_events (
  message_sid text primary key,
  received_at timestamptz not null default now()
);
create table if not exists public.hh_notification_usage (
  user_id uuid not null references auth.users on delete cascade,
  channel text not null check (channel in ('push','email','sms')),
  day date not null default current_date,
  primary key(user_id,channel,day)
);
alter table public.hh_whatsapp_events enable row level security;
alter table public.hh_notification_usage enable row level security;
revoke all on public.hh_whatsapp_events, public.hh_notification_usage from anon, authenticated;
grant select, insert, update, delete on public.hh_whatsapp_events, public.hh_notification_usage to service_role;
create or replace function public.hh_allow_notification(p_user uuid,p_channel text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare accepted uuid;
begin
  insert into public.hh_notification_usage(user_id,channel) values(p_user,p_channel)
    on conflict do nothing returning user_id into accepted;
  return accepted is not null;
end;
$$;
revoke all on function public.hh_allow_notification(uuid,text) from public, anon, authenticated;
grant execute on function public.hh_allow_notification(uuid,text) to service_role;

create or replace function public.hh_save_whatsapp_exchange(p_phone text, p_user uuid, p_question text, p_answer text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare active_chat uuid;
declare exchange jsonb;
begin
  select chat_id into active_chat from public.hh_whatsapp
    where phone = p_phone and user_id = p_user for update;
  if not found then return false; end if;
  exchange := jsonb_build_array(
    jsonb_build_object('role','user','content',p_question),
    jsonb_build_object('role','assistant','content',p_answer)
  );
  if active_chat is not null then
    update public.hh_chats set messages = (
      select jsonb_agg(item order by position)
      from jsonb_array_elements(messages || exchange) with ordinality as items(item,position)
      where position > greatest(jsonb_array_length(messages) + 2 - 100, 0)
    ), updated_at = now() where id = active_chat and user_id = p_user;
    if found then return true; end if;
  end if;
  insert into public.hh_chats(user_id,title,messages)
    values(p_user,left('WhatsApp: ' || p_question,66),exchange) returning id into active_chat;
  update public.hh_whatsapp set chat_id = active_chat where phone = p_phone and user_id = p_user;
  return true;
end;
$$;
revoke all on function public.hh_save_whatsapp_exchange(text,uuid,text,text) from public, anon, authenticated;
grant execute on function public.hh_save_whatsapp_exchange(text,uuid,text,text) to service_role;
