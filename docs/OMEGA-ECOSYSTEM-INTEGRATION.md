# OMEGA X INFINITY ecosystem integration

Status: architecture proposal only. This document does not change production authentication, databases, deployments, payment flows, or account permissions.

## Goal

Provide a consistent account experience across BLACK OMEGA X — INFINITY and UNI-CO STORE while keeping each product's data, authorization rules, and release lifecycle separate.

## Verified starting point

- OMEGA X INFINITY has an OMEGA ID Edge Function at the existing Supabase project. Its current account/session system is separate from Supabase Auth.
- UNI-CO STORE's repository currently contains seller flows that use Supabase Auth access and refresh tokens. Seller APIs call Supabase `/auth/v1/user` and pass the Supabase JWT to PostgREST so existing RLS policies can enforce ownership.
- UNI-CO STORE's README describes a staged backend; its SECURITY.md says it is not yet a production marketplace and that real accounts/orders/payments must not be treated as production-ready.
- The UNI-CO STORE Cloudflare Pages project currently points at a different Supabase project from OMEGA ID. The two projects must not share a database URL or privileged key by accident.
- The existing OMEGA AI Worker has a Cloudflare AI binding and an existing secret. Its secret value is not readable and must not be copied into source or chat.

## Target architecture

1. **OMEGA ID is the shared identity provider.** It authenticates a person and issues a short-lived, revocable OMEGA ID session. It does not directly grant marketplace privileges.
2. **UNI-CO keeps its own marketplace database.** Products, stores, memberships, messages, orders, delivery agreements, and any future ledger remain in the UNI-CO Supabase project.
3. **An explicit account-link record connects identities.** Add a table such as `omega_identity_links` containing the immutable OMEGA account ID, the existing Supabase Auth user ID, link status, timestamps, and audit metadata. Enforce unique constraints on both IDs.
4. **Linking requires proof of control of both accounts.** Do not silently link accounts by matching email addresses. Require an authenticated OMEGA ID session and an authenticated existing UNI-CO Supabase session, then confirm the link. Handle verified-email changes and duplicate/conflicting links safely.
5. **Marketplace authorization stays local.** A valid OMEGA ID session alone must never imply seller, store-owner, moderator, or admin permissions. Marketplace APIs must verify the linked identity and then enforce the existing store membership and RLS rules.
6. **Short-lived server-side exchange.** A backend bridge verifies OMEGA ID sessions with the OMEGA ID service, checks the account-link record, and issues a narrowly scoped, short-lived marketplace session or securely proxies marketplace actions. Do not put service-role keys in browser code. Do not accept client-supplied user IDs as proof of identity.
7. **Independent admin roles.** OMEGA platform administrator status and UNI-CO marketplace administrator status are separate roles. A role in one product must not automatically grant a role in the other.
8. **Central ecosystem dashboard.** The OMEGA home screen can link to UNI-CO and show service status. Each product retains its own UI, database, API boundaries, privacy settings, and logout/revocation behavior.

## Required implementation sequence

### Phase A — identity contract
- Document OMEGA ID token/session format, expiry, revocation, account ID, and server-side verification response.
- Add account-link schema and RLS policies to the UNI-CO database using a reviewed migration.
- Add explicit account-link/unlink endpoints with audit logging, rate limits, CSRF/origin protection where applicable, and safe conflict handling.
- Keep current Supabase Auth login working as a fallback during migration.

### Phase B — API bridge
- Update each seller API only after a shared authentication middleware is tested.
- Map the verified OMEGA account ID to the linked Supabase Auth user ID on the server.
- Continue using user-scoped Supabase access so existing RLS policies remain effective. If a service-role operation is unavoidable, implement an explicit server-side ownership check for every record and add tests before using it.
- Never forward an OMEGA bearer token directly to Supabase PostgREST as if it were a Supabase JWT.

### Phase C — user experience
- Add a “Continue with OMEGA ID” option.
- Offer “Link existing UNI-CO account” for current sellers; do not create duplicate marketplace identities automatically.
- Show which account is linked and provide a secure unlink flow.
- Ensure sign-out and session revocation are predictable across both products.

### Phase D — verification and rollout
- Test new and existing accounts, duplicate emails, unverified emails, expired/revoked sessions, account unlinking, store ownership, cross-store sharing, and unauthorized admin access.
- Run database/RLS tests and API integration tests.
- Deploy to preview only; verify the exact commit and smoke tests before requesting production release approval.
- Keep payments, wallets, payouts, checkout, and delivery disabled until their separate production release gates pass.

## Non-goals and safety boundaries

- Do not merge the two Supabase databases.
- Do not copy OMEGA ID password hashes or session secrets into UNI-CO.
- Do not auto-link accounts solely because email strings match.
- Do not expose service-role keys, worker tokens, or signing keys to the browser or GitHub.
- Do not enable automatic wallet transfers or cross-project payment access.
- Do not make UNI-CO production changes as part of an OMEGA preview deployment.

## Acceptance criteria

- One person can sign into OMEGA ID and deliberately link an existing UNI-CO account.
- A valid OMEGA ID session without a link cannot read or modify private UNI-CO seller data.
- A linked account can only access the stores and records its existing marketplace permissions allow.
- Unlinking/revoking access prevents future bridge requests without deleting marketplace records.
- Existing marketplace records, ownership, and RLS protections remain intact.
- Both projects can be deployed and rolled back independently.
