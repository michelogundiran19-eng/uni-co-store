-- OMEGA ID identity bridge for UNI-CO STORE.
-- This stores a verified link between the central OMEGA account and the
-- existing UNI-CO Supabase Auth user. It deliberately does not replace
-- auth.users or rewrite marketplace ownership foreign keys.
begin;

create table if not exists public.omega_identity_links (
  id uuid primary key default gen_random_uuid(),
  omega_account_id uuid not null unique,
  supabase_user_id uuid not null unique
    references auth.users(id) on delete cascade,
  linked_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index if not exists omega_identity_links_supabase_user_idx
  on public.omega_identity_links(supabase_user_id);

alter table public.omega_identity_links enable row level security;
revoke all on table public.omega_identity_links from anon, authenticated;

comment on table public.omega_identity_links is
  'Server-only bridge between OMEGA ID accounts and existing UNI-CO Supabase Auth users. Links must be created only after proving control of both accounts.';

commit;
