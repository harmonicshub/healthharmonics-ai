insert into storage.buckets (id, name, public)
values ('marvie-chat-uploads', 'marvie-chat-uploads', false)
on conflict (id) do nothing;

drop policy if exists marvie_chat_upload_insert on storage.objects;
create policy marvie_chat_upload_insert on storage.objects for insert to authenticated
with check (bucket_id = 'marvie-chat-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists marvie_chat_upload_read on storage.objects;
create policy marvie_chat_upload_read on storage.objects for select to authenticated
using (bucket_id = 'marvie-chat-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists marvie_chat_upload_delete on storage.objects;
create policy marvie_chat_upload_delete on storage.objects for delete to authenticated
using (bucket_id = 'marvie-chat-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);

create or replace function public.hh_expired_chat_uploads()
returns table (name text)
language sql
stable
security invoker
set search_path = ''
as $$
  select objects.name
  from storage.objects
  where bucket_id = 'marvie-chat-uploads'
    and created_at < now() - interval '1 hour'
  order by created_at
  limit 200;
$$;

revoke all on function public.hh_expired_chat_uploads() from public, anon, authenticated;
grant execute on function public.hh_expired_chat_uploads() to service_role;
