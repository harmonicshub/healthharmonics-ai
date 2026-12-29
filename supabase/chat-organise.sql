-- Pin, reorder and mark-unread for chat history. Run once in the Supabase SQL Editor.
alter table public.hh_chats add column if not exists pinned boolean not null default false;
alter table public.hh_chats add column if not exists unread boolean not null default false;
alter table public.hh_chats add column if not exists sort_key double precision;
