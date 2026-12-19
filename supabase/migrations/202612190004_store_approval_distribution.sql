-- UNI-CO STORE: seller-to-store distribution requests with destination approval.
-- Apply after 202612190003_multi_store_distribution.sql.

create type public.product_share_request_status as enum ('pending','accepted','rejected','cancelled');

create table public.product_share_requests (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  destination_store_id uuid not null references public.stores(id) on delete cascade,
  requested_by uuid not null references auth.users(id),
  status public.product_share_request_status not null default 'pending',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique(product_id, destination_store_id)
);

create index product_share_requests_destination_status_idx
  on public.product_share_requests(destination_store_id, status, created_at desc);

alter table public.product_share_requests enable row level security;

create policy "share_requests_read_requester_or_destination_team"
on public.product_share_requests for select to authenticated
using (
  requested_by = (select auth.uid())
  or public.has_store_role(destination_store_id, array['owner','manager','catalog_manager']::public.store_member_role[])
);

create policy "share_requests_create_original_seller"
on public.product_share_requests for insert to authenticated
with check (
  requested_by = (select auth.uid())
  and exists (
    select 1 from public.products p
    where p.id = product_id and p.status = 'active' and p.stock_quantity > 0
      and public.has_store_role(p.seller_store_id, array['owner','manager','catalog_manager']::public.store_member_role[])
  )
  and exists (select 1 from public.stores s where s.id = destination_store_id and s.is_published)
);

create policy "share_requests_destination_review"
on public.product_share_requests for update to authenticated
using (public.has_store_role(destination_store_id, array['owner','manager','catalog_manager']::public.store_member_role[]))
with check (public.has_store_role(destination_store_id, array['owner','manager','catalog_manager']::public.store_member_role[]));

grant select, insert, update on public.product_share_requests to authenticated;

create or replace function public.request_product_distribution(
  target_product_id uuid,
  target_store_ids uuid[]
)
returns table (
  destination_store_id uuid,
  store_name text,
  request_status public.product_share_request_status
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  destination_id uuid;
  destination_name text;
  source_store_id uuid;
  existing_status public.product_share_request_status;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
  if target_store_ids is null or cardinality(target_store_ids) = 0 then
    raise exception 'Choose at least one destination store';
  end if;
  if cardinality(target_store_ids) > 100 then raise exception 'Maximum 100 stores per request'; end if;

  select p.seller_store_id into source_store_id
  from public.products p
  where p.id = target_product_id
    and public.has_store_role(p.seller_store_id, array['owner','manager','catalog_manager']::public.store_member_role[]);
  if source_store_id is null then raise exception 'Product not found or you do not manage its original store'; end if;
  if not exists(select 1 from public.products p where p.id=target_product_id and p.status='active' and p.stock_quantity>0) then
    raise exception 'Only active products with stock can be distributed';
  end if;

  for destination_id in select distinct unnest(target_store_ids) loop
    select s.name into destination_name from public.stores s
    where s.id=destination_id and s.is_published and s.id <> source_store_id;
    if destination_name is null then raise exception 'Destination store is unavailable'; end if;

    insert into public.product_share_requests(product_id,destination_store_id,requested_by)
    values(target_product_id,destination_id,(select auth.uid()))
    on conflict on constraint product_share_requests_product_id_destination_store_id_key do nothing;

    select r.status into existing_status from public.product_share_requests r
    where r.product_id=target_product_id and r.destination_store_id=destination_id;
    destination_store_id:=destination_id;
    store_name:=destination_name;
    request_status:=existing_status;
    return next;
  end loop;
end;
$$;

create or replace function public.review_product_share_request(
  target_request_id uuid,
  approve boolean
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  request_row public.product_share_requests%rowtype;
  source_store uuid;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
  select r.* into request_row
  from public.product_share_requests r
  where r.id=target_request_id
    and r.status='pending'
    and public.has_store_role(r.destination_store_id, array['owner','manager','catalog_manager']::public.store_member_role[])
  for update;
  if request_row.id is null then raise exception 'Pending request not found or you do not manage the destination store'; end if;

  if approve then
    insert into public.product_shares(product_id,displaying_store_id,granted_by)
    values(request_row.product_id,request_row.destination_store_id,(select auth.uid()))
    on conflict(product_id,displaying_store_id) do nothing;
    update public.product_share_requests set status='accepted',reviewed_at=now() where id=target_request_id;
  else
    update public.product_share_requests set status='rejected',reviewed_at=now() where id=target_request_id;
  end if;
  return true;
end;
$$;

revoke all on function public.request_product_distribution(uuid,uuid[]) from public,anon;
revoke all on function public.review_product_share_request(uuid,boolean) from public,anon;
grant execute on function public.request_product_distribution(uuid,uuid[]) to authenticated;
grant execute on function public.review_product_share_request(uuid,boolean) to authenticated;

-- The destination team may create the accepted placement only through the
-- review RPC after the request is confirmed; the RPC still runs as caller.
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

-- Show the original seller's public store identity when its product is approved
-- for placement in another published store, without exposing private store data.
create or replace function public.has_public_shared_product_from_store(target_store uuid)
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
revoke all on function public.has_public_shared_product_from_store(uuid) from public, anon, authenticated;
grant execute on function public.has_public_shared_product_from_store(uuid) to anon, authenticated;

create policy "stores_read_origin_for_public_shared_products"
on public.stores for select to anon, authenticated
using (public.has_public_shared_product_from_store(id));
