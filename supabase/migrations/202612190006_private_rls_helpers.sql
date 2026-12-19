-- UNI-CO STORE: keep SECURITY DEFINER helpers outside exposed public schema.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create or replace function private.has_store_role(target_store uuid, allowed_roles public.store_member_role[])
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

create or replace function private.is_conversation_participant(target_conversation uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = target_conversation
      and (
        c.buyer_id = (select auth.uid())
        or private.has_store_role(c.seller_store_id, array['owner','manager','support']::public.store_member_role[])
      )
  );
$$;

create or replace function private.has_public_share_for_product(target_product uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.product_shares ps
    join public.stores ds on ds.id = ps.displaying_store_id
    where ps.product_id = target_product and ds.is_published
  );
$$;

create or replace function private.can_read_product_share(target_product uuid, target_store uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select
    exists (select 1 from public.stores ds where ds.id = target_store and ds.is_published)
    or exists (
      select 1 from public.products p
      where p.id = target_product
        and private.has_store_role(p.seller_store_id, array['owner','manager','catalog_manager']::public.store_member_role[])
    );
$$;

create or replace function private.has_public_shared_product_from_store(target_store uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.products p
    join public.product_shares ps on ps.product_id = p.id
    join public.stores destination on destination.id = ps.displaying_store_id
    where p.seller_store_id = target_store and destination.is_published
      and p.status = 'active' and p.stock_quantity > 0
  );
$$;

revoke all on all functions in schema private from public;
grant execute on function private.has_store_role(uuid,public.store_member_role[]) to anon,authenticated;
grant execute on function private.is_conversation_participant(uuid) to anon,authenticated;
grant execute on function private.has_public_share_for_product(uuid) to anon,authenticated;
grant execute on function private.can_read_product_share(uuid,uuid) to anon,authenticated;
grant execute on function private.has_public_shared_product_from_store(uuid) to anon,authenticated;

-- Public wrappers are SECURITY INVOKER and do not bypass RLS themselves.
create or replace function public.has_store_role(target_store uuid, allowed_roles public.store_member_role[])
returns boolean language sql stable security invoker set search_path = ''
as $$ select private.has_store_role(target_store, allowed_roles); $$;

create or replace function public.is_conversation_participant(target_conversation uuid)
returns boolean language sql stable security invoker set search_path = ''
as $$ select private.is_conversation_participant(target_conversation); $$;

create or replace function public.has_public_share_for_product(target_product uuid)
returns boolean language sql stable security invoker set search_path = ''
as $$ select private.has_public_share_for_product(target_product); $$;

create or replace function public.can_read_product_share(target_product uuid, target_store uuid)
returns boolean language sql stable security invoker set search_path = ''
as $$ select private.can_read_product_share(target_product, target_store); $$;

create or replace function public.has_public_shared_product_from_store(target_store uuid)
returns boolean language sql stable security invoker set search_path = ''
as $$ select private.has_public_shared_product_from_store(target_store); $$;

-- The duplicate creator trigger was removed in migration 003; remove its unused
-- SECURITY DEFINER trigger function as well.
drop function if exists public.add_store_creator_as_owner();
