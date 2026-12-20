-- Support both individual sellers and established businesses.
alter table public.stores
  add column if not exists store_type text not null default 'individual'
    check (store_type in ('individual','business'));

-- Only a trusted review process should change this value to 'verified'.
alter table public.stores
  add column if not exists verification_status text not null default 'not_submitted'
    check (verification_status in ('not_submitted','pending','verified','rejected'));

create index if not exists stores_public_type_idx
  on public.stores (is_published, store_type, name);

comment on column public.stores.store_type is
  'Store owner category selected at onboarding: individual seller or business/company.';
comment on column public.stores.verification_status is
  'Trust review state. Public verified badges must only appear after trusted manual or provider verification.';
