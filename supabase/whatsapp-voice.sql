alter table public.hh_whatsapp add column if not exists voice_enabled boolean not null default false;
alter table public.hh_whatsapp add column if not exists reply_language text
  check (reply_language in ('en', 'pcm', 'ig', 'yo', 'ha'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marvie-whatsapp-voice', 'marvie-whatsapp-voice', false, 4194304, array['audio/mpeg'])
on conflict (id) do nothing;
