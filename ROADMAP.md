# UNI-CO STORE implementation roadmap

## Verified baseline

The repository contains a lightweight static HTML/CSS/JavaScript storefront and a same-origin serverless catalogue endpoint. The latest Vercel production deployment is marked READY.

Implemented frontend capabilities:
- Responsive black-and-gold storefront.
- Category filtering, search and price sorting.
- Live-catalogue client that does not invent demo products.
- Read-only `/api/products` endpoint that queries Supabase when configured.
- Catalogue transformation for authorized cross-store placements, preserving the original product ID, seller, price and inventory.
- Initial SQL schema and row-level security for profiles, stores, store members, products, product shares, orders, delivery agreements and messaging.
- Store creator is assigned the owner role automatically by the migration.

## Current blockers

No Supabase project is present in the connected account, and the Vercel project currently has no environment variables. The catalogue therefore cannot load real products yet. Database provisioning and migration application are the immediate prerequisites.

The current frontend is not a production marketplace. Accounts, seller publishing, cart/checkout, payment collection, wallets, payouts, messaging, delivery tracking, refunds and live AI actions are not yet connected.

## Delivery stages

### Stage 1 — Database and authentication
- Provision Supabase in the user's chosen organization and region.
- Apply and review migrations.
- Configure authentication providers and redirect URLs.
- Add the project URL and public anon/publishable key to Vercel.
- Add automated RLS and integration tests.
- Implement secure account recovery and role-based authorization.

### Stage 2 — Marketplace core
- Seller/store ownership and store management.
- Shared product catalogue and inventory.
- Explicit cross-store listing grants referencing the original product.
- Product images, search, filters, product detail pages and seller profiles.
- Cart grouped by original seller and package.
- Seller publishing through authenticated server-side operations.

### Stage 3 — Orders, payments and delivery
- Server-authoritative checkout and order splitting.
- Verify payment-provider availability country by country.
- Signed webhooks, idempotency, reconciliation and refunds.
- Delivery quotes, tracking, dispute workflows and buyer/seller cost agreement.
- Shared delivery cost proposal defaults to 50/50; both parties must accept before confirmation.
- No simulated real balances or payouts.

### Stage 4 — Connect and UNI-CO AI
- Private buyer/seller messaging with access controls.
- AI search grounded in live marketplace data.
- Permission-scoped tools and explicit confirmation for consequential actions.
- Audit trail, abuse controls and prompt-injection protections.

### Stage 5 — International readiness
- Localisation, supported currencies, tax/shipping rules, accessibility, privacy/legal review, load/security testing, monitoring and incident response.

## Business rules to preserve

- No compulsory marketplace commission.
- Basic stores remain free; premium features are optional and clearly priced.
- Original sellers retain ownership and control of products.
- A product may appear in another store only with explicit authorization from its original seller.
- Shared delivery costs are negotiated and accepted by both parties; 50/50 is the default proposal, not an imposed charge.
- Never label unverified payment, delivery, rating, review, inventory or AI capability as live.
