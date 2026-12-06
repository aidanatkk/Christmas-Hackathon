create table public.wishlists (
    id uuid primary key default gen_random_uuid(),
    group_id uuid not null,
    user_id uuid not null,
    note text not null default '' check (length(note) <= 1000),
    unique (group_id, user_id),
    foreign key (group_id, user_id) references public.group_members(group_id, user_id) on delete cascade
);

create table public.wishlist_items (
    id uuid primary key default gen_random_uuid(),
    wishlist_id uuid not null references public.wishlists(id) on delete cascade,
    title text not null check (length(trim(title)) between 1 and 200),
    description text not null default '' check (length(description) <= 300),
    link text not null default '' check (link = '' or link ~ '^https?://'),
    price numeric check (price >= 0),
    priority text not null default 'medium' check (priority in ('high','medium','low')),
    created_at timestamptz not null default now()
);
create index wishlist_items_by_list on public.wishlist_items(wishlist_id,created_at);
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
revoke all on public.wishlists, public.wishlist_items from anon, authenticated;
grant select, insert, update, delete on public.wishlists, public.wishlist_items to service_role;
