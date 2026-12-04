create extension if not exists pgcrypto;

create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    name text not null check (char_length(name) between 1 and 50),
    avatar_url text check (avatar_url ~ '^https://' and char_length(avatar_url) <= 500),
    created_at timestamptz not null default now()
);

create table if not exists public.groups (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(name) between 1 and 100),
    description text check (char_length(description) <= 500),
    organizer_id uuid not null references public.profiles (id) on delete cascade,
    budget numeric not null check (budget > 0),
    currency text not null default 'KZT',
    draw_date timestamptz not null,
    exchange_date timestamptz not null,
    invite_code text not null unique,
    status text not null default 'pending' check (status in ('pending', 'drawn', 'completed')),
    created_at timestamptz not null default now(),
    check (exchange_date > draw_date)
);
create index if not exists groups_organizer_idx on public.groups (organizer_id);

create table if not exists public.group_members (
    id uuid primary key default gen_random_uuid(),
    group_id uuid not null references public.groups (id) on delete cascade,
    user_id uuid not null references public.profiles (id) on delete cascade,
    role text not null default 'member' check (role in ('organizer', 'member')),
    joined_at timestamptz not null default now(),
    unique (group_id, user_id)
);
create index if not exists group_members_user_idx on public.group_members (user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id, name)
    values (
        new.id,
        left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Santa'), 50)
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.generate_invite_code()
returns text
language plpgsql
set search_path = public, extensions
as $$
declare
    chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    b bytea := gen_random_bytes(6);
    code text := '';
begin
    for i in 0..5 loop
        code := code || substr(chars, get_byte(b, i) % 32 + 1, 1);
    end loop;
    return code;
end;
$$;

create or replace function public.create_group_with_organizer(
    p_user_id uuid,
    p_name text,
    p_description text,
    p_budget numeric,
    p_currency text,
    p_draw_date timestamptz,
    p_exchange_date timestamptz
)
returns public.groups
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
    g public.groups;
    tries int := 0;
begin
    loop
        tries := tries + 1;
        begin
            insert into groups (name, description, organizer_id, budget, currency, draw_date, exchange_date, invite_code)
            values (p_name, p_description, p_user_id, p_budget, p_currency, p_draw_date, p_exchange_date, generate_invite_code())
            returning * into g;
            exit;
        exception when unique_violation then
            if tries >= 10 then
                raise exception 'INVITE_CODE_EXHAUSTED';
            end if;
        end;
    end loop;

    insert into group_members (group_id, user_id, role)
    values (g.id, p_user_id, 'organizer');

    return g;
end;
$$;

create or replace function public.join_group_by_code(p_user_id uuid, p_invite_code text)
returns table (group_id uuid, already_member boolean)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
    g public.groups;
begin
    select * into g from groups where invite_code = upper(trim(p_invite_code)) for update;
    if not found then
        raise exception 'GROUP_NOT_FOUND';
    end if;

    if exists (select 1 from group_members m where m.group_id = g.id and m.user_id = p_user_id) then
        return query select g.id, true;
        return;
    end if;

    if g.status <> 'pending' then
        raise exception 'GROUP_LOCKED';
    end if;

    insert into group_members (group_id, user_id, role) values (g.id, p_user_id, 'member');
    return query select g.id, false;
end;
$$;

create or replace function public.leave_group(p_user_id uuid, p_group_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
    g public.groups;
    r text;
begin
    select * into g from groups where id = p_group_id for update;
    if not found then
        raise exception 'GROUP_NOT_FOUND';
    end if;

    select role into r from group_members where group_id = p_group_id and user_id = p_user_id;
    if not found then
        raise exception 'GROUP_NOT_FOUND';
    end if;
    if r = 'organizer' then
        raise exception 'ORGANIZER_CANNOT_LEAVE';
    end if;
    if g.status <> 'pending' then
        raise exception 'GROUP_LOCKED';
    end if;

    delete from group_members where group_id = p_group_id and user_id = p_user_id;

    if to_regclass('public.draw_exclusions') is not null then
        execute 'delete from public.draw_exclusions where group_id = $1 and (user_id = $2 or excluded_user_id = $2)'
        using p_group_id, p_user_id;
    end if;
    if to_regclass('public.wishlists') is not null then
        execute 'delete from public.wishlists where group_id = $1 and user_id = $2'
        using p_group_id, p_user_id;
    end if;
end;
$$;

create or replace function public.check_members_frozen()
returns trigger
language plpgsql
set search_path = public
as $$
declare
    g public.groups;
begin
    if tg_op = 'INSERT' then
        select * into g from groups where id = new.group_id;
        if found and g.status <> 'pending' then
            raise exception 'GROUP_LOCKED';
        end if;
        return new;
    end if;

    select * into g from groups where id = old.group_id;
    if found and g.status = 'drawn' and g.exchange_date > now() then
        raise exception 'GROUP_LOCKED';
    end if;
    return old;
end;
$$;

drop trigger if exists group_members_frozen on public.group_members;
create trigger group_members_frozen
before insert or delete on public.group_members
for each row execute function public.check_members_frozen();

create or replace function public.delete_account(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    perform 1 from groups
    where id in (select group_id from group_members where user_id = p_user_id)
    order by id
    for update;

    if exists (
        select 1 from groups g
        join group_members m on m.group_id = g.id
        where m.user_id = p_user_id and g.status = 'drawn' and g.exchange_date > now()
    ) then
        raise exception 'ACCOUNT_IN_ACTIVE_EXCHANGE';
    end if;

    delete from auth.users where id = p_user_id;
end;
$$;

revoke all on function public.generate_invite_code() from public, anon, authenticated;
revoke all on function public.create_group_with_organizer(uuid, text, text, numeric, text, timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.join_group_by_code(uuid, text) from public, anon, authenticated;
revoke all on function public.leave_group(uuid, uuid) from public, anon, authenticated;
revoke all on function public.delete_account(uuid) from public, anon, authenticated;
revoke all on function public.check_members_frozen() from public, anon, authenticated;
grant execute on function public.generate_invite_code() to service_role;
grant execute on function public.create_group_with_organizer(uuid, text, text, numeric, text, timestamptz, timestamptz) to service_role;
grant execute on function public.join_group_by_code(uuid, text) to service_role;
grant execute on function public.leave_group(uuid, uuid) to service_role;
grant execute on function public.delete_account(uuid) to service_role;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;

create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (select 1 from group_members where group_id = p_group_id and user_id = auth.uid());
$$;

create or replace function public.shares_group_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
    select exists (
        select 1 from group_members a
        join group_members b on a.group_id = b.group_id
        where a.user_id = auth.uid() and b.user_id = p_user_id
    );
$$;

revoke all on function public.is_group_member(uuid) from public, anon;
revoke all on function public.shares_group_with(uuid) from public, anon;
grant execute on function public.is_group_member(uuid) to authenticated, service_role;
grant execute on function public.shares_group_with(uuid) to authenticated, service_role;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
using (id = auth.uid() or public.shares_group_with(id));

drop policy if exists profiles_update_own on public.profiles;

drop policy if exists groups_select_member on public.groups;
create policy groups_select_member on public.groups for select to authenticated
using (public.is_group_member(id));

drop policy if exists group_members_select_member on public.group_members;
create policy group_members_select_member on public.group_members for select to authenticated
using (public.is_group_member(group_id));

insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists avatars_read on storage.objects;
create policy avatars_read on storage.objects for select to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own on storage.objects for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects for delete to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
