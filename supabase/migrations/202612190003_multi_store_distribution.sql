-- UNI-CO STORE: multi-store product distribution workflow.
-- Apply after 202612180002_ownership_hardening.sql.

-- The core migration already creates the creator-owner trigger. The hardening
-- migration accidentally added a second trigger that inserts the same membership.
drop trigger if exists stores_add_creator_owner on public.stores;

-- Return only stores the current seller can publish into. A seller may publish
-- to their own store or another store only when they have catalog-management
-- permission there. This prevents arbitrary placement into unrelated stores.
create or replace function public.share_product_to_stores(
  target_product_id uuid,
  target_store_ids uuid[]
)
returns table (
  product_id uuid,
  displaying_store_id uuid,
  store_name text,
  created boolean
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  source_store_id uuid;
  destination_id uuid;
  destination_name text;
  inserted_count integer;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  if target_store_ids is null or cardinality(target_store_ids) = 0 then
    raise exception 'Choose at least one destination store';
  end if;

  if cardinality(target_store_ids) > 100 then
    raise exception 'A maximum of 100 destination stores can be selected at once';
  end if;

  select p.seller_store_id
    into source_store_id
  from public.products p
  where p.id = target_product_id
    and public.has_store_role(
      p.seller_store_id,
      array['owner','manager','catalog_manager']::public.store_member_role[]
    );

  if source_store_id is null then
    raise exception 'Product not found or you do not manage its original store';
  end if;

  if not exists (
    select 1 from public.products p
    where p.id = target_product_id and p.status = 'active' and p.stock_quantity > 0
  ) then
    raise exception 'Only active products with available stock can be shared';
  end if;

  for destination_id in
    select distinct unnest(target_store_ids)
  loop
    select s.name into destination_name
    from public.stores s
    where s.id = destination_id
      and s.is_published = true
      and public.has_store_role(
        s.id,
        array['owner','manager','catalog_manager']::public.store_member_role[]
      );

    if destination_name is null then
      raise exception 'You must manage every selected destination store, and each must be published';
    end if;

    insert into public.product_shares(product_id, displaying_store_id, granted_by)
    values (target_product_id, destination_id, (select auth.uid()))
    on conflict (product_id, displaying_store_id) do nothing;

    get diagnostics inserted_count = row_count;
    product_id := target_product_id;
    displaying_store_id := destination_id;
    store_name := destination_name;
    created := inserted_count = 1;
    return next;
  end loop;
end;
$$;

revoke all on function public.share_product_to_stores(uuid, uuid[]) from public, anon;
grant execute on function public.share_product_to_stores(uuid, uuid[]) to authenticated;

-- Public destination-store picker source. RLS still limits this to published
-- stores; private stores are never exposed by this query.
