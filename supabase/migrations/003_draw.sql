begin;
create table if not exists public.draw_exclusions (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.groups(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 excluded_user_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(), check(user_id < excluded_user_id), unique(group_id,user_id,excluded_user_id)
);
create table if not exists public.draw_results (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.groups(id) on delete cascade,
 giver_id uuid not null references public.profiles(id) on delete cascade,
 receiver_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(), check(giver_id <> receiver_id), unique(group_id,giver_id), unique(group_id,receiver_id)
);
alter table public.draw_results enable row level security;
alter table public.draw_exclusions enable row level security;
revoke all on public.draw_results, public.draw_exclusions from public, anon, authenticated;
grant select on public.draw_results to authenticated;
grant all on public.draw_results, public.draw_exclusions to service_role;
drop policy if exists draw_own on public.draw_results;
create policy draw_own on public.draw_results for select to authenticated using (giver_id = auth.uid());

-- All RPCs are server-only; p_user_id comes from verified JWT in FastAPI.
create or replace function public.draw_access(p_group_id uuid,p_user_id uuid,p_organizer boolean)
returns public.groups language plpgsql set search_path = public, pg_temp as $$
declare g public.groups;
begin
 select * into g from groups where id=p_group_id for update;
 if not found or not exists(select 1 from group_members where group_id=p_group_id and user_id=p_user_id) then raise exception 'GROUP_NOT_FOUND'; end if;
 if p_organizer and g.organizer_id <> p_user_id then raise exception 'NOT_ORGANIZER'; end if;
 return g;
end; $$;

create or replace function public.draw_snapshot(p_group_id uuid,p_user_id uuid)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare g public.groups;
begin
 g := draw_access(p_group_id,p_user_id,true);
 if g.status <> 'pending' then raise exception 'GROUP_LOCKED'; end if;
 return jsonb_build_object('participants',coalesce((select jsonb_agg(user_id order by user_id) from group_members where group_id=p_group_id),'[]'::jsonb),
 'exclusions',coalesce((select jsonb_agg(jsonb_build_array(user_id,excluded_user_id) order by user_id,excluded_user_id) from draw_exclusions where group_id=p_group_id),'[]'::jsonb));
end; $$;

create or replace function public.draw_commit(p_group_id uuid,p_user_id uuid,p_snapshot jsonb,p_assignments jsonb)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare g public.groups; current_snapshot jsonb; n integer;
begin
 select * into g from groups where id=p_group_id for update;
 current_snapshot := draw_snapshot(p_group_id,p_user_id);
 if current_snapshot is distinct from p_snapshot then raise exception 'DRAW_CHANGED'; end if;
 n := jsonb_array_length(current_snapshot->'participants');
 if n < 3 or jsonb_typeof(p_assignments) is distinct from 'object' then raise exception 'INVALID_DRAW'; end if;
 if (select count(*) from jsonb_each_text(p_assignments)) <> n or
 (select count(distinct value) from jsonb_each_text(p_assignments)) <> n or
 exists(select 1 from jsonb_each_text(p_assignments) a where a.key=a.value or a.value is null or
 not (current_snapshot->'participants' ? a.key) or not (current_snapshot->'participants' ? a.value) or
 exists(select 1 from draw_exclusions e where e.group_id=p_group_id and ((e.user_id::text=a.key and e.excluded_user_id::text=a.value) or (e.user_id::text=a.value and e.excluded_user_id::text=a.key)))) then raise exception 'INVALID_DRAW'; end if;
 insert into draw_results(group_id,giver_id,receiver_id) select p_group_id,key::uuid,value::uuid from jsonb_each_text(p_assignments);
 update groups set status='drawn' where id=p_group_id;
 return jsonb_build_object('success',true,'status','drawn','participant_count',n);
end; $$;

create or replace function public.draw_change_exclusion(p_group_id uuid,p_user_id uuid,p_a uuid default null,p_b uuid default null,p_delete_id uuid default null)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare g public.groups; e public.draw_exclusions;
begin
 g := draw_access(p_group_id,p_user_id,true);
 if g.status <> 'pending' then raise exception 'GROUP_LOCKED'; end if;
 if p_delete_id is not null then
 delete from draw_exclusions where group_id=p_group_id and id=p_delete_id returning * into e;
 if not found then raise exception 'EXCLUSION_NOT_FOUND'; end if;
 return '{}'::jsonb;
 end if;
 if p_a is null or p_b is null or p_a=p_b or (select count(*) from group_members where group_id=p_group_id and user_id in (p_a,p_b)) <> 2 then raise exception 'INVALID_EXCLUSION'; end if;
 insert into draw_exclusions(group_id,user_id,excluded_user_id) values(p_group_id,least(p_a,p_b),greatest(p_a,p_b)) on conflict do nothing returning * into e;
 if not found then raise exception 'EXCLUSION_EXISTS'; end if;
 return to_jsonb(e);
end; $$;

create or replace function public.draw_list_exclusions(p_group_id uuid,p_user_id uuid)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
begin
 perform draw_access(p_group_id,p_user_id,true);
 return coalesce((select jsonb_agg(to_jsonb(e) order by e.id) from draw_exclusions e where group_id=p_group_id),'[]'::jsonb);
end; $$;

create or replace function public.draw_my_recipient(p_group_id uuid,p_user_id uuid)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
begin
 perform draw_access(p_group_id,p_user_id,false);
 return (select jsonb_build_object('receiver_id',p.id,'name',p.name,'avatar_url',p.avatar_url) from draw_results d join profiles p on p.id=d.receiver_id where d.group_id=p_group_id and d.giver_id=p_user_id);
end; $$;

create or replace function public.draw_status(p_group_id uuid,p_user_id uuid)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare g public.groups;
begin
 g := draw_access(p_group_id,p_user_id,false);
 return jsonb_build_object('status',g.status,'participant_count',(select count(*) from group_members where group_id=p_group_id));
end; $$;

revoke all on function public.draw_access(uuid,uuid,boolean), public.draw_snapshot(uuid,uuid), public.draw_commit(uuid,uuid,jsonb,jsonb), public.draw_change_exclusion(uuid,uuid,uuid,uuid,uuid), public.draw_list_exclusions(uuid,uuid), public.draw_my_recipient(uuid,uuid), public.draw_status(uuid,uuid) from public, anon, authenticated;
grant execute on function public.draw_access(uuid,uuid,boolean), public.draw_snapshot(uuid,uuid), public.draw_commit(uuid,uuid,jsonb,jsonb), public.draw_change_exclusion(uuid,uuid,uuid,uuid,uuid), public.draw_list_exclusions(uuid,uuid), public.draw_my_recipient(uuid,uuid), public.draw_status(uuid,uuid) to service_role;
commit;
