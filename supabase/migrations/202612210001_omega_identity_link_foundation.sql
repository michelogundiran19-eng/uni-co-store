-- OMEGA ID identity-link foundation for UNI-CO STORE.
-- Apply only to the UNI-CO Supabase project after review.
-- This migration creates no account links and does not change existing sign-in.

create table if not exists public.omega_identity_links (
  id uuid primary key default gen_random_uuid(),
  -- Stable subject identifier returned by the OMEGA ID server-side verifier.
  -- Kept as text until the OMEGA ID public contract explicitly guarantees UUID format.
  omega_account_id text not null
    check (char_length(omega_account_id) between 1 and 200),
  -- Existing UNI-CO Supabase Auth identity; marketplace ownership remains attached to it.
  supabase_user_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'active'
    check (status in ('active', 'revoked')),
  linked_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint omega_identity_link_revocation_consistent
    check (
      (status = 'active' and revoked_at is null)
      or (status = 'revoked' and revoked_at is not null)
    )
);

comment on table public.omega_identity_links is
  'Server-managed mapping between an OMEGA ID subject and an existing UNI-CO Supabase Auth user. Never writable by browser clients.';
comment on column public.omega_identity_links.omega_account_id is
  'Opaque stable OMEGA ID subject; do not derive from email or client-supplied profile fields.';

create unique index if not exists omega_identity_links_one_active_omega
  on public.omega_identity_links (omega_account_id)
  where status = 'active';

create unique index if not exists omega_identity_links_one_active_marketplace_user
  on public.omega_identity_links (supabase_user_id)
  where status = 'active';

create index if not exists omega_identity_links_marketplace_user_idx
  on public.omega_identity_links (supabase_user_id, status);

alter table public.omega_identity_links enable row level security;

-- No direct browser access. Only trusted server-side operations using the
-- UNI-CO service role may create, inspect, revoke, or update these mappings.
revoke all on table public.omega_identity_links from public, anon, authenticated;
grant all on table public.omega_identity_links to service_role;

