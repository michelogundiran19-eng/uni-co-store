-- Server-only payment attempts and one-time wallet crediting.
-- A verified provider callback is required before the RPC can change token balances.

create table if not exists public.token_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  provider text not null check (provider in ('paystack')),
  reference text not null unique,
  token_pack_id text not null,
  token_amount bigint not null check (token_amount > 0),
  amount_minor bigint not null check (amount_minor > 0),
  currency character(3) not null check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'pending'
    check (status in ('pending', 'succeeded', 'failed', 'refunded')),
  provider_transaction_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);

create unique index if not exists token_payment_attempts_provider_transaction_uidx
  on public.token_payment_attempts(provider, provider_transaction_id)
  where provider_transaction_id is not null;

create index if not exists token_payment_attempts_user_created_idx
  on public.token_payment_attempts(user_id, created_at desc);

alter table public.token_payment_attempts enable row level security;
revoke all on table public.token_payment_attempts from public, anon, authenticated;
grant select, insert, update on table public.token_payment_attempts to service_role;

-- Ensure token credits cannot be inserted twice for a provider reference.
create unique index if not exists wallet_ledger_token_purchase_reference_uidx
  on public.wallet_ledger(reference)
  where entry_type = 'token_purchase' and reference is not null;

create or replace function public.credit_unico_tokens_from_verified_payment(
  p_reference text,
  p_provider text,
  p_provider_transaction_id text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_attempt public.token_payment_attempts%rowtype;
  v_balance numeric;
begin
  if p_reference is null or length(p_reference) < 8
     or p_provider is null or p_provider_transaction_id is null then
    raise exception 'Invalid payment verification data';
  end if;

  select * into v_attempt
  from public.token_payment_attempts
  where reference = p_reference and provider = p_provider
  for update;

  if not found then
    raise exception 'Payment attempt not found';
  end if;

  if v_attempt.status = 'succeeded' then
    return false;
  end if;

  if v_attempt.status <> 'pending' then
    raise exception 'Payment attempt is not pending';
  end if;

  insert into public.wallets(user_id)
  values (v_attempt.user_id)
  on conflict (user_id) do nothing;

  update public.wallets
  set token_balance = token_balance + v_attempt.token_amount,
      updated_at = now()
  where user_id = v_attempt.user_id
  returning token_balance into v_balance;

  if v_balance is null then
    raise exception 'Wallet could not be updated';
  end if;

  insert into public.wallet_ledger(
    user_id, entry_type, amount, balance_after, status, reference, description
  ) values (
    v_attempt.user_id,
    'token_purchase',
    v_attempt.token_amount,
    v_balance,
    'completed',
    v_attempt.reference,
    'Verified UNI-CO token pack purchase'
  );

  update public.token_payment_attempts
  set status = 'succeeded',
      provider_transaction_id = p_provider_transaction_id,
      paid_at = now(),
      updated_at = now()
  where id = v_attempt.id;

  return true;
end;
$function$;

revoke all on function public.credit_unico_tokens_from_verified_payment(text, text, text)
  from public, anon, authenticated;
grant execute on function public.credit_unico_tokens_from_verified_payment(text, text, text)
  to service_role;
