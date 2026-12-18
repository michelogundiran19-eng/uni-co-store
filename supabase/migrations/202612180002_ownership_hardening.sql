-- UNI-CO STORE hardening: establish store ownership and immutable product origin.
-- Apply after 202612180001_marketplace_core.sql.

create or replace function public.add_store_creator_as_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.store_members(store_id, user_id, role)
  values (new.id, new.created_by, 'owner');
  return new;
end;
$$;

create trigger stores_add_creator_owner
after insert on public.stores
for each row execute function public.add_store_creator_as_owner();

create or replace function public.prevent_product_origin_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.seller_store_id is distinct from old.seller_store_id
     or new.created_by is distinct from old.created_by then
    raise exception 'Original product ownership cannot be changed';
  end if;
  return new;
end;
$$;

create trigger products_keep_original_seller
before update on public.products
for each row execute function public.prevent_product_origin_change();

create or replace function public.prevent_store_creator_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.created_by is distinct from old.created_by then
    raise exception 'Store creator cannot be changed';
  end if;
  return new;
end;
$$;

create trigger stores_keep_creator
before update on public.stores
for each row execute function public.prevent_store_creator_change();
