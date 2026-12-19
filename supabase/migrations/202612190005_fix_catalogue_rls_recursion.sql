-- UNI-CO STORE: break cross-table RLS recursion between products and shares.
-- Apply after 202612190004_store_approval_distribution.sql.

create or replace function public.has_public_share_for_product(target_product uuid)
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

create or replace function public.can_read_product_share(target_product uuid, target_store uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select
    exists (select 1 from public.stores ds where ds.id = target_store and ds.is_published)
    or exists (
      select 1 from public.products p
      where p.id = target_product
        and public.has_store_role(p.seller_store_id, array['owner','manager','catalog_manager']::public.store_member_role[])
    );
$$;

revoke all on function public.has_public_share_for_product(uuid) from public, anon, authenticated;
revoke all on function public.can_read_product_share(uuid,uuid) from public, anon, authenticated;
grant execute on function public.has_public_share_for_product(uuid) to anon, authenticated;
grant execute on function public.can_read_product_share(uuid,uuid) to anon, authenticated;

drop policy if exists "products_read_active" on public.products;
create policy "products_read_active" on public.products for select to anon, authenticated
using (
  (
    status = 'active' and stock_quantity > 0
    and exists (select 1 from public.stores s where s.id = seller_store_id and s.is_published)
  )
  or public.has_store_role(seller_store_id, array['owner','manager','catalog_manager','support']::public.store_member_role[])
  or (
    status = 'active' and stock_quantity > 0
    and public.has_public_share_for_product(id)
  )
);

drop policy if exists "shares_read_public_or_seller" on public.product_shares;
create policy "shares_read_public_or_seller" on public.product_shares for select to anon, authenticated
using (public.can_read_product_share(product_id, displaying_store_id));
