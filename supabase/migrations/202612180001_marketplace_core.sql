-- UNI-CO STORE: secure marketplace foundation
-- Apply with Supabase SQL Editor or Supabase CLI after creating a Supabase project.
-- No payment credentials or customer funds are stored by this schema.

create extension if not exists pgcrypto;

create type public.store_member_role as enum ('owner', 'manager', 'catalog_manager', 'support');
create type public.product_status as enum ('draft', 'active', 'archived');
create type public.order_status as enum ('pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded');
create type public.delivery_agreement_status as enum ('proposed', 'accepted', 'rejected', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  country_code char(2),
  preferred_currency char(3) not null default 'NGN',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username is null or username ~ '^[A-Za-z0-9_]{3,30}$')
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  logo_url text,
  cover_url text,
  country_code char(2),
  default_currency char(3) not null default 'NGN',
  plan text not null default 'basic' check (plan in ('basic','medium','large')),
  is_published boolean not null default false,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint store_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{2,49}$'),
  constraint store_name_length check (char_length(name) between 2 and 80)
);

create table public.store_members (
  store_id uuid not null references public.stores(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.store_member_role not null,
  created_at timestamptz not null default now(),
  primary key (store_id, user_id)
);

-- Every newly created store must have its creator assigned as its first owner.
create or replace function public.assign_store_creator_as_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.store_members (store_id, user_id, role)
  values (new.id, new.created_by, 'owner');
  return new;
end;
$$;

revoke all on function public.assign_store_creator_as_owner() from public, anon, authenticated; 
 
create trigger stores_assign_creator_as_owner
after insert on public.stores
for each row execute function public.assign_store_creator_as_owner();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_store_id uuid not null references public.stores(id) on delete restrict,
  created_by uuid not null references auth.users(id),
  name text not null,
  description text not null default '',
  category text,
  condition text not null default 'new' check (condition in ('new','used','refurbished')),
  price numeric(14,2) not null check (price >= 0),
  currency char(3) not null,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  status public.product_status not null default 'draft',
  images text[] not null default '{}',
  attributes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_name_length check (char_length(name) between 2 and 180)
);

-- A shared listing points to the original product. It never duplicates ownership,
-- price, stock or fulfilment responsibility.
create table public.product_shares (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  displaying_store_id uuid not null references public.stores(id) on delete cascade,
  granted_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (product_id, displaying_store_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id),
  currency char(3) not null,
  subtotal numeric(14,2) not null check (subtotal >= 0),
  delivery_total numeric(14,2) not null default 0 check (delivery_total >= 0),
  tax_total numeric(14,2) not null default 0 check (tax_total >= 0),
  total numeric(14,2) not null check (total >= 0),
  status public.order_status not null default 'pending_payment',
  payment_provider text,
  payment_reference text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.seller_orders (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  seller_store_id uuid not null references public.stores(id) on delete restrict,
  status public.order_status not null default 'pending_payment',
  delivery_amount numeric(14,2) not null default 0 check (delivery_amount >= 0),
  created_at timestamptz not null default now(),
  unique (order_id, seller_store_id)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  seller_order_id uuid not null references public.seller_orders(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  product_name_snapshot text not null,
  unit_price_snapshot numeric(14,2) not null check (unit_price_snapshot >= 0),
  currency char(3) not null,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create table public.delivery_agreements (
  id uuid primary key default gen_random_uuid(),
  seller_order_id uuid not null references public.seller_orders(id) on delete cascade,
  buyer_share_percent numeric(5,2) not null default 50 check (buyer_share_percent between 0 and 100),
  seller_share_percent numeric(5,2) not null default 50 check (seller_share_percent between 0 and 100),
  delivery_amount numeric(14,2) not null check (delivery_amount >= 0),
  provider_name text,
  terms text not null default '',
  status public.delivery_agreement_status not null default 'proposed',
  proposed_by uuid not null references auth.users(id),
  buyer_accepted_at timestamptz,
  seller_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint delivery_split_total check (buyer_share_percent + seller_share_percent = 100)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id),
  seller_store_id uuid not null references public.stores(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (buyer_id, seller_store_id, product_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id),
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index products_seller_status_idx on public.products(seller_store_id, status);
create index products_category_status_idx on public.products(category, status);
create index product_shares_display_store_idx on public.product_shares(displaying_store_id);
create index seller_orders_store_idx on public.seller_orders(seller_store_id, created_at desc);
create index order_items_seller_order_idx on public.order_items(seller_order_id);
create index messages_conversation_created_idx on public.messages(conversation_id, created_at);

-- SECURITY DEFINER helpers avoid recursive RLS policies on store_members.
create or replace function public.has_store_role(target_store uuid, allowed_roles public.store_member_role[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.store_members sm
    where sm.store_id = target_store
      and sm.user_id = (select auth.uid())
      and sm.role = any(allowed_roles)
  );
$$;

create or replace function public.is_conversation_participant(target_conversation uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversations c
    where c.id = target_conversation
      and (
        c.buyer_id = (select auth.uid())
        or public.has_store_role(c.seller_store_id, array['owner','manager','support']::public.store_member_role[])
      )
  );
$$;

alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.store_members enable row level security;
alter table public.products enable row level security;
alter table public.product_shares enable row level security;
alter table public.orders enable row level security;
alter table public.seller_orders enable row level security;
alter table public.order_items enable row level security;
alter table public.delivery_agreements enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

create policy "profiles_read_self" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles_insert_self" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles_update_self" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "stores_read_published_or_member" on public.stores for select to anon, authenticated
using (is_published or public.has_store_role(id, array['owner','manager','catalog_manager','support']::public.store_member_role[]));
create policy "stores_create_authenticated" on public.stores for insert to authenticated
with check (created_by = (select auth.uid()));
create policy "stores_update_managers" on public.stores for update to authenticated
using (public.has_store_role(id, array['owner','manager']::public.store_member_role[]))
with check (public.has_store_role(id, array['owner','manager']::public.store_member_role[]));

create policy "members_read_self_or_store_manager" on public.store_members for select to authenticated
using (user_id = (select auth.uid()) or public.has_store_role(store_id, array['owner','manager']::public.store_member_role[]));
-- Membership creation, role changes and removals are deliberately reserved for trusted
-- server-side administration until invitation/owner-transfer flows are implemented.

create policy "products_read_active" on public.products for select to anon, authenticated
using (
  (status = 'active' and stock_quantity > 0 and exists (select 1 from public.stores s where s.id = seller_store_id and s.is_published))
  or public.has_store_role(seller_store_id, array['owner','manager','catalog_manager','support']::public.store_member_role[])
  or (
    status = 'active' and stock_quantity > 0 and exists (
      select 1 from public.product_shares ps
      join public.stores ds on ds.id = ps.displaying_store_id
      where ps.product_id = products.id and ds.is_published
    )
  )
);
create policy "products_insert_catalog_managers" on public.products for insert to authenticated
with check (
  created_by = (select auth.uid())
  and public.has_store_role(seller_store_id, array['owner','manager','catalog_manager']::public.store_member_role[])
);
create policy "products_update_catalog_managers" on public.products for update to authenticated
using (public.has_store_role(seller_store_id, array['owner','manager','catalog_manager']::public.store_member_role[]))
with check (public.has_store_role(seller_store_id, array['owner','manager','catalog_manager']::public.store_member_role[]));
create policy "products_delete_owner_managers" on public.products for delete to authenticated
using (public.has_store_role(seller_store_id, array['owner','manager']::public.store_member_role[]));

create policy "shares_read_public_or_seller" on public.product_shares for select to anon, authenticated
using (
  exists (select 1 from public.stores ds where ds.id = displaying_store_id and ds.is_published)
  or exists (select 1 from public.products p where p.id = product_id and public.has_store_role(p.seller_store_id, array['owner','manager','catalog_manager']::public.store_member_role[]))
);
create policy "shares_grant_by_original_seller" on public.product_shares for insert to authenticated
with check (
  granted_by = (select auth.uid())
  and exists (
    select 1 from public.products p
    where p.id = product_id
      and public.has_store_role(p.seller_store_id, array['owner','manager','catalog_manager']::public.store_member_role[])
  )
);
create policy "shares_revoke_by_original_seller" on public.product_shares for delete to authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = product_id
      and public.has_store_role(p.seller_store_id, array['owner','manager','catalog_manager']::public.store_member_role[])
  )
);

-- Orders and all financial state are read-only to clients. Trusted server functions
-- using the service role/provider webhooks must create and update these records.
create policy "orders_read_customer" on public.orders for select to authenticated
using (customer_id = (select auth.uid()));
create policy "seller_orders_read_customer_or_seller" on public.seller_orders for select to authenticated
using (
  exists (select 1 from public.orders o where o.id = order_id and o.customer_id = (select auth.uid()))
  or public.has_store_role(seller_store_id, array['owner','manager','support']::public.store_member_role[])
);
create policy "order_items_read_customer_or_seller" on public.order_items for select to authenticated
using (
  exists (
    select 1 from public.seller_orders so
    join public.orders o on o.id = so.order_id
    where so.id = seller_order_id
      and (o.customer_id = (select auth.uid()) or public.has_store_role(so.seller_store_id, array['owner','manager','support']::public.store_member_role[]))
  )
);

create policy "delivery_read_customer_or_seller" on public.delivery_agreements for select to authenticated
using (
  exists (
    select 1 from public.seller_orders so
    join public.orders o on o.id = so.order_id
    where so.id = seller_order_id
      and (o.customer_id = (select auth.uid()) or public.has_store_role(so.seller_store_id, array['owner','manager','support']::public.store_member_role[]))
  )
);
-- Agreement proposals and acceptance must go through a server-side action that checks
-- both parties and sets both acceptance timestamps. No client can self-approve both sides.

create policy "conversation_read_participants" on public.conversations for select to authenticated
using (buyer_id = (select auth.uid()) or public.has_store_role(seller_store_id, array['owner','manager','support']::public.store_member_role[]));
create policy "conversation_create_buyer" on public.conversations for insert to authenticated
with check (buyer_id = (select auth.uid()));
create policy "messages_read_participants" on public.messages for select to authenticated
using (public.is_conversation_participant(conversation_id));
create policy "messages_send_as_participant" on public.messages for insert to authenticated
with check (sender_id = (select auth.uid()) and public.is_conversation_participant(conversation_id));

grant usage on schema public to anon, authenticated;
grant select on public.stores, public.products, public.product_shares to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.stores to authenticated;
grant select on public.store_members to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, insert, delete on public.product_shares to authenticated;
grant select on public.orders, public.seller_orders, public.order_items, public.delivery_agreements to authenticated;
grant select, insert on public.conversations, public.messages to authenticated;

-- Important deployment note: never expose the Supabase service-role key in browser code.
