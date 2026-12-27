# UNI-CO STORE security and release status

UNI-CO STORE has a working preview website, Supabase-backed marketplace APIs, seller publishing endpoints, row-level security and a private AI gateway. It is **not yet a production-ready marketplace**. See `ROADMAP.md` for the verified feature-by-feature status.

## Safe-use notice

- Do not enter real payment-card, bank, identity-document or other sensitive information into the preview.
- Do not use the preview to collect real customer payments or promise order fulfilment.
- The public catalogue is currently empty because no real stores or products have been published.
- Wallet purchases and spending are disabled. Never treat displayed token values as withdrawable funds.
- Payment processing, payouts, delivery booking/tracking, refunds and complete order management are not operational.
- Email sign-in code is present, but email delivery and the full sign-in callback have not yet been verified.
- Social sign-in providers are currently disabled.
- AI gateway code is deployed, but the full website-to-AI request and live web-search journey still require end-to-end verification.

## Verified security controls

- Supabase project status is ACTIVE_HEALTHY.
- Row Level Security is enabled on the 13 inspected marketplace tables.
- Seller create/publish/distribution endpoints require a Supabase user access token and rely on database RLS for store ownership and permissions.
- Product origin ownership is protected by database constraints/triggers.
- Cross-store product placement requires an explicit request and approval by the destination store.
- Wallet history and balances are read-only through the current seller API; client-side wallet writes are not enabled.
- AI provider credentials remain server-side. The Cloudflare gateway requires a private token and has a per-instance request guard.
- AI answer and web-search API routes have per-instance request limits.
- Latest preview runtime check reported no errors in the inspected 30-minute window.
- The Supabase security advisor still reports leaked-password protection disabled. An authorized project administrator must review this setting before public onboarding.

These controls do not replace a full independent penetration test, end-to-end account testing, or payment security review.

## Production release gates

Before enabling real customers or transactions, implement and independently test:

1. Passwordless email delivery, approved callback URLs, session restoration and sign-out with a dedicated test mailbox.
2. Social sign-in only after provider credentials are configured securely and callbacks are verified.
3. Account abuse protection, account recovery and leaked-password protection review.
4. Seller-scoped product ownership, image uploads, product editing and explicit cross-store listing grants.
5. Server-authoritative inventory, pricing, order splitting, and idempotent checkout.
6. Hosted payment checkout, signed webhook verification, reconciliation and refunds, configured only by an authorized business owner.
7. An auditable server-side ledger; no client-side balance writes.
8. Seller onboarding and any applicable provider, identity, compliance and country restrictions.
9. Delivery quotes/tracking integrations with verified service coverage and accepted buyer/seller cost agreements.
10. Messaging privacy, abuse reporting, moderation and retention controls.
11. AI tool permissions, source validation, confirmation for consequential actions, audit logs and prompt-injection defenses.
12. Privacy policy, terms, returns policy, support process and applicable legal review.
13. Automated unit, integration, security, accessibility and mobile-browser tests.
14. Production secrets management, backups, monitoring, incident response and rollback procedures.

## Release rule

A feature must not be described as live until its real provider/backend integration is implemented and tested. Keep preview, test and production data visibly distinct. Do not deploy unverified transaction code to production.
