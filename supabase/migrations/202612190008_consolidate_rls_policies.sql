-- UNI-CO STORE: consolidate permissive policies after RLS recursion fix.
drop policy if exists "shares_grant_by_original_seller" on public.product_shares;
drop policy if exists "shares_insert_after_destination_approval" on public.product_shares;
create policy "shares_insert_after_destination_approval"
on public.product_shares for insert to authenticated
with check (
  granted_by = (select auth.uid())
  and public.has_store_role(displaying_store_id, array['owner','manager','catalog_manager']::public.store_member_role[])
  and exists (
    select 1 from public.product_share_requests r
    where r.product_id = product_shares.product_id
      and r.destination_store_id = product_shares.displaying_store_id
      and r.status = 'pending'
  )
);

drop policy if exists "stores_read_origin_for_public_shared_products" on public.stores;
drop policy if exists "stores_read_published_or_member" on public.stores;
create policy "stores_read_published_member_or_shared_origin"
on public.stores for select to anon, authenticated
using (
  is_published
  or public.has_store_role(id, array['owner','manager','catalog_manager','support']::public.store_member_role[])
  or public.has_public_shared_product_from_store(id)
);
