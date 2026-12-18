# UNI-CO STORE implementation roadmap

## Current verified baseline
The repository is a lightweight static HTML/CSS/JavaScript site. There is no package manifest, application server, database schema, API layer, authentication provider, payment integration, or delivery integration in the inspected main-branch files.

Working browser-side preview interactions include product search/category filtering/sorting, a demo shopping bag, product detail panels, saved items using local browser storage, responsive navigation, and a local seller listing form. Seller listings are stored only in the current browser and are not shared with other users. Product data and prices remain illustrative.

## Delivery stages

### Stage 0 — Publish a clearly labelled preview
- Keep the existing lightweight 2D design.
- Deploy the static preview with GitHub Pages.
- Keep demo-data and no-real-payment disclosures visible.
- Do not collect sensitive user information.

### Stage 1 — Production foundation

Current blocker: no Supabase project URL or public anon key is configured in this repository, and no live backend is connected. Until that is configured, accounts, cross-device product publishing, real orders, payments, messaging, and AI actions cannot be production features.

- Select and configure a supported backend/database/auth provider.
- Define migrations, environment configuration, logging, backups, and CI.
- Implement verified email/social authentication and role-based authorization.
- Add automated tests and a secure deployment pipeline.

### Stage 2 — Marketplace core
- Seller/store ownership model.
- Product catalogue and inventory.
- Explicit cross-store listing grants referencing the original product.
- Search, filters, product detail pages, and seller profiles.
- Cart grouped by original seller and package.

### Stage 3 — Orders, payments, and delivery
- Server-authoritative checkout and order splitting.
- Country-by-country provider support verification.
- Signed webhooks, idempotency, reconciliation, refunds.
- Delivery quotes, agreed buyer/seller cost split, tracking, and dispute workflows.
- Do not simulate real balances or payouts.

### Stage 4 — Connect and UNI-CO AI
- Private buyer/seller messaging with access controls.
- AI search grounded in live marketplace data.
- Permission-scoped tools and explicit confirmation for consequential actions.
- Audit trail, abuse controls, and prompt-injection protections.

### Stage 5 — International readiness
- Localisation, supported currencies, tax/shipping rules, accessibility, privacy/legal review, load/security testing, monitoring, and incident response.

## Business rules to preserve
- No compulsory marketplace commission.
- Basic stores remain free; premium features are optional and clearly priced.
- Original sellers retain ownership and control of products.
- Shared delivery costs are negotiated and accepted by both parties; 50/50 is the default proposal, not an imposed charge.
- Never label unverified payment, delivery, rating, review, inventory, or AI capability as live.
