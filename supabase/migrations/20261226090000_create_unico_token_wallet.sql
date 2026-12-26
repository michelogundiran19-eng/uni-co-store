-- UNI-CO STORE wallet foundation. No client-side token minting or spending.
create table if not exists public.wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  token_balance numeric(20,4) not null default 0 check (token_balance >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_type text not null check (entry_type in ('token_purchase','seller_earning','purchase_spend','refund','admin_adjustment')),
  amount numeric(20,4) not null check (amount <> 0),
  balance_after numeric(20,4) not null check (balance_after >= 0),
  status text not null default 'posted' check (status in ('pending','posted','reversed')),
  reference text,
  description text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists wallet_ledger_user_created_idx
  on public.wallet_ledger(user_id, created_at desc);

alter table public.wallets enable row level security;
alter table public.wallet_ledger enable row level security;

drop policy if exists "Users can view their own wallet" on public.wallets;
create policy "Users can view their own wallet"
  on public.wallets for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can view their own wallet history" on public.wallet_ledger;
create policy "Users can view their own wallet history"
  on public.wallet_ledger for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.wallets from anon, authenticated;
grant select on public.wallets to authenticated;
revoke all on public.wallet_ledger from anon, authenticated;
grant select on public.wallet_ledger to authenticated;

create or replace function public.create_wallet_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.wallets(user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_wallet on auth.users;
create trigger on_auth_user_created_wallet
  after insert on auth.users
  for each row execute function public.create_wallet_for_new_user();

insert into public.wallets(user_id)
select id from auth.users
on conflict (user_id) do nothing;

create or replace function public.prevent_wallet_ledger_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Wallet ledger entries are immutable';
end;
$$;

drop trigger if exists wallet_ledger_immutable on public.wallet_ledger;
create trigger wallet_ledger_immutable
  before update or delete on public.wallet_ledger
  for each row execute function public.prevent_wallet_ledger_mutation();

-- Token issuance, seller credits and spending must be performed only by
-- trusted server-side payment/order workflows after independent verification.
