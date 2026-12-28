# UNI-CO STORE implementation roadmap

_Last verified: 28 December 2026. This document distinguishes code that exists from features verified against live providers._

## Current verified baseline

- Production website https://uni-co-store.vercel.app responds with HTTP 200.
- Production read-only endpoints /api/stores and /api/products respond with HTTP 200 and currently return empty catalogues.
- Supabase is active and production Vercel has its Supabase URL and publishable key configured.
- The live database currently has no published stores or products.
- Seller/store/product APIs, SQL migrations, row-level security policies and cross-store share approval code exist. Automated tests cover seller authorization and public directory behaviour.
- The frontend cart is browser-local. It is not an order, inventory reservation, or payment record. Cart estimates are grouped by currency and must be revalidated by a future checkout service.
- Password-free Supabase email-link seller sign-in is proposed in PR #26 and is not yet merged into production. Google OAuth depends on Supabase provider configuration.
- The preview deployment reports READY, but preview SSO protection blocks unauthenticated public smoke tests. Production remains on main.
- The public Supabase configuration endpoint returns only the project URL and publishable key; it does not expose a service-role key.
- Production remains on `main`; the draft fix branch routes `/api/ai-answer` through the private Cloudflare Worker `unico-ai-gateway` and its Workers AI binding. Its Vercel gateway settings are Preview-only and scoped to `fix/unico-ai-cloudflare-bridge`; this is not a production AI release.
- The latest checked fix-branch commit passed the GitHub JavaScript/repository quality gate and its Vercel Preview deployment is `READY`. The draft PR is still open and unmerged. A live AI call has not been independently verified because Preview SSO is enabled.
- The Cloudflare gateway has Workers Logs and invocation logs enabled at 10% sampling, with log persistence and query-string redaction enabled. A recent telemetry query returned no matching events, so live log emission has not yet been confirmed.
- Tavily web search supports keyless mode in code; availability and request limits depend on the upstream provider.
- No authorised partner product feeds are configured. No real payment, wallet, payout, delivery tracking, refund, or customer order workflow has been verified.

## Implemented in code (not equivalent to production launch)

- Responsive 2D black-and-gold glass-inspired marketplace shell.
- Home, Discover, Companies, Connect a store, Global Cart, Seller Dashboard, Account and UNI-CO AI routes.
- Product search and catalogue loading from Supabase-backed public endpoints.
- Public read-only published-store directory endpoint.
- Authenticated store creation, store publishing and product creation endpoints.
- Seller ownership checks enforced through Supabase identity and RLS.
- Product distribution requests with destination-store approval; original seller remains source of truth for product, price and stock.
- Partner feed host allowlisting, redirect rejection, safe HTTPS listing validation, 2 MB response cap and explicit outbound-only partner product links.
- Cart local-state validation, multi-currency estimate grouping, duplicate account-handler fix and safer product image rendering.
- Automated API tests for cross-store distribution authentication/RLS token forwarding and partner-feed SSRF/response-size safeguards (29 tests passing locally).
- Marketplace schema and RLS migrations for profiles, stores, store members, products, product shares, orders, delivery agreements and messaging.
- Server-side public web search endpoint and, on the current fix branch, a single-provider UNI-CO AI answer route through the private Cloudflare Workers AI gateway. This Preview-only change is not in Production.
- Password-free email-link seller sign-in is present in the base feature branch but still needs a real-mailbox and session test before it is released to Production.

## Release blockers and remaining work

### 1. Identity and account security
- Review and release the password-free email-link change only after real confirmation and session testing.
- Configure and verify Supabase email delivery, redirect URLs and Google OAuth.
- Add secure recovery, rate limits, abuse monitoring and automated auth tests.
- Do not use a four-word phrase as the only credential or recovery factor. A future OMEGA ID recovery design needs high-entropy cryptographic generation, server-side verification, throttling and an independent recovery channel. Prefer passkeys when supported and verified.

### 2. Customer marketplace
- Complete customer identity/profile, store profile and product detail experiences.
- Add controlled product image uploads and storage policies.
- Add category navigation, robust filters, sorting, pagination and accessible empty/error states.
- Add server-backed saved items and customer account history.
- Group cart items by original seller and fulfilment package while preserving original price and stock.

### 3. Orders, inventory and payments
- Implement server-authoritative checkout, inventory reservation, order splitting, idempotency and order state transitions.
- Integrate an eligible hosted payment provider only after authorised merchant onboarding and country coverage verification.
- Verify signed webhooks, reconciliation, refunds, chargebacks and an auditable ledger.
- Do not create pretend wallet balances, payout statuses or successful payment screens.

### 4. Delivery and partner stores
- Add delivery quote, shipment booking, tracking, delivery exceptions and dispute handling using approved provider APIs.
- Propose a 50/50 delivery split by default, but require buyer and seller acceptance of the final amount.
- Add partner feed/API onboarding, consent, validation, attribution, stock/price freshness and revocation.
- Do not scrape sites or display external products without partner authorisation.

### 5. Messaging, AI and administration
- Implement private buyer/seller messaging with strict access controls, reporting, moderation and retention controls.
- Configure a free-eligible AI provider if available; never expose keys in frontend code or assume a free quota is guaranteed.
- Ground shopping answers in current catalogue and public web results with citations.
- Add permission-scoped AI actions, user confirmation, audit logs, rate limits and prompt-injection defenses.
- Build a role-protected admin workspace with audit history and safe content moderation.

### 6. International readiness and operations
- Add country/currency localisation, tax and shipping rules, supported-country matrix and clear conversion semantics.
- Complete accessibility, privacy, terms, returns, support and legal review with an authorised business owner.
- Run integration, browser, mobile, accessibility, load, security, backup-restore and rollback testing.
- Configure production monitoring, alerts, backups, incident response and operational ownership.

## Business rules to preserve

- No compulsory marketplace commission.
- Basic stores remain free; premium features are optional and clearly priced.
- One account may shop and sell and manage multiple stores.
- Original sellers retain ownership and control of products.
- A product may appear in another store only with explicit authorisation from its original seller and approval by the receiving store.
- Shared delivery costs are negotiated and accepted by both parties; 50/50 is the default proposal, not an imposed charge.
- Never label unverified payment, delivery, rating, review, inventory, partner feed or AI capability as live.
