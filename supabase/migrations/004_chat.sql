begin;
create table if not exists public.chat_messages (
 id uuid primary key default gen_random_uuid(),
 pair_id uuid not null references public.draw_results(id) on delete cascade,
 sender_id uuid not null references public.profiles(id) on delete cascade,
 content text not null check (char_length(btrim(content)) between 1 and 1000),
 created_at timestamptz not null default now(),
 read_at timestamptz
);
create index if not exists chat_messages_pair_idx on public.chat_messages(pair_id,created_at,id);
alter table public.chat_messages enable row level security;
revoke all on public.chat_messages from public, anon, authenticated;
grant select,insert,update on public.chat_messages to service_role;
-- Only the verified backend can invoke these functions.
create or replace function public.chat_list(p_group_id uuid,p_user_id uuid)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare g public.groups;
begin
 g := draw_access(p_group_id,p_user_id,false);
 if g.status='pending' then return '[]'::jsonb; end if;
 return coalesce((select jsonb_agg(jsonb_build_object(
 'id',d.id,'type',case when d.giver_id=p_user_id then 'recipient' else 'santa' end,
 'title',case when d.giver_id=p_user_id then p.name else 'Secret Santa' end,
 'avatar_url',case when d.giver_id=p_user_id then p.avatar_url else null end,
 'unread_count',(select count(*) from chat_messages m where m.pair_id=d.id and m.sender_id<>p_user_id and m.read_at is null)
 )) from draw_results d join profiles p on p.id=d.receiver_id
 where d.group_id=p_group_id and p_user_id in (d.giver_id,d.receiver_id)),'[]'::jsonb);
end; $$;
create or replace function public.chat_access(p_group_id uuid,p_user_id uuid,p_chat_id uuid)
returns void language plpgsql set search_path=public,pg_temp as $$
declare g public.groups;
begin
 g := draw_access(p_group_id,p_user_id,false);
 if g.status='pending' or not exists(select 1 from draw_results d where d.id=p_chat_id and d.group_id=p_group_id and p_user_id in (d.giver_id,d.receiver_id)) then raise exception 'CHAT_NOT_FOUND'; end if;
end; $$;
create or replace function public.chat_read(p_group_id uuid,p_user_id uuid,p_chat_id uuid)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
begin
 perform chat_access(p_group_id,p_user_id,p_chat_id);
 update chat_messages set read_at=now() where pair_id=p_chat_id and sender_id<>p_user_id and read_at is null;
 return coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'content',m.content,'is_mine',m.sender_id=p_user_id,'created_at',m.created_at) order by m.created_at,m.id) from chat_messages m where m.pair_id=p_chat_id),'[]'::jsonb);
end; $$;
create or replace function public.chat_send(p_group_id uuid,p_user_id uuid,p_chat_id uuid,p_content text)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare m public.chat_messages;
begin
 perform chat_access(p_group_id,p_user_id,p_chat_id);
 if p_content is null or char_length(btrim(p_content)) not between 1 and 1000 then raise exception 'INVALID_MESSAGE'; end if;
 insert into chat_messages(pair_id,sender_id,content) values(p_chat_id,p_user_id,btrim(p_content)) returning * into m;
 return jsonb_build_object('id',m.id,'content',m.content,'is_mine',true,'created_at',m.created_at);
end; $$;
revoke all on function public.chat_list(uuid,uuid),public.chat_access(uuid,uuid,uuid),public.chat_read(uuid,uuid,uuid),public.chat_send(uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.chat_list(uuid,uuid),public.chat_access(uuid,uuid,uuid),public.chat_read(uuid,uuid,uuid),public.chat_send(uuid,uuid,uuid,text) to service_role;
commit;
