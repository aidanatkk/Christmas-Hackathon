begin;
create table if not exists public.gift_statuses (
 assignment_id uuid primary key references public.draw_results(id) on delete cascade,
 purchased boolean not null default false,
 received boolean not null default false
);
alter table public.gift_statuses enable row level security;
revoke all on public.gift_statuses from public, anon, authenticated;
grant select, insert, update on public.gift_statuses to service_role;

create or replace function public.gift_status(p_group_id uuid,p_user_id uuid,p_action text default 'read')
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare g public.groups; outgoing uuid; incoming uuid; giving jsonb; receiving jsonb;
begin
 g := public.draw_access(p_group_id,p_user_id,false);
 if g.status = 'pending' then raise exception 'DRAW_REQUIRED'; end if;
 select id into outgoing from draw_results where group_id=p_group_id and giver_id=p_user_id;
 select id into incoming from draw_results where group_id=p_group_id and receiver_id=p_user_id;
 if outgoing is null or incoming is null then raise exception 'DRAW_REQUIRED'; end if;
 if p_action='purchased' then
  insert into gift_statuses(assignment_id,purchased) values(outgoing,true)
  on conflict(assignment_id) do update set purchased=true;
 elsif p_action='received' then
  insert into gift_statuses(assignment_id,received) values(incoming,true)
  on conflict(assignment_id) do update set received=true;
 elsif p_action is distinct from 'read' then raise exception 'INVALID_ACTION'; end if;
 select jsonb_build_object('purchased',coalesce(s.purchased,false),'received',coalesce(s.received,false)) into giving
 from draw_results d left join gift_statuses s on s.assignment_id=d.id where d.id=outgoing;
 select jsonb_build_object('received',coalesce(s.received,false)) into receiving
 from draw_results d left join gift_statuses s on s.assignment_id=d.id where d.id=incoming;
 return jsonb_build_object('giving',giving,'receiving',receiving);
end; $$;

create or replace function public.gift_progress(p_group_id uuid,p_user_id uuid)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare g public.groups; result jsonb;
begin
 g := public.draw_access(p_group_id,p_user_id,true);
 select jsonb_build_object('total',count(*),'purchased',count(*) filter(where s.purchased),'received',count(*) filter(where s.received)) into result
 from draw_results d left join gift_statuses s on s.assignment_id=d.id where d.group_id=p_group_id;
 return result || jsonb_build_object('members',(select count(*) from group_members where group_id=p_group_id),
 'wishlists_filled',(select count(*) from wishlists w where w.group_id=p_group_id and exists(select 1 from wishlist_items i where i.wishlist_id=w.id)));
end; $$;
revoke all on function public.gift_status(uuid,uuid,text), public.gift_progress(uuid,uuid) from public, anon, authenticated;
grant execute on function public.gift_status(uuid,uuid,text), public.gift_progress(uuid,uuid) to service_role;
commit;
