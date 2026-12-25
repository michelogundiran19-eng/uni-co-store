# UNI-CO STORE implementation roadmap

## Verified current baseline — 20 December 2026

The live project is a lightweight, responsive 2D marketplace hosted on Vercel and backed by an ACTIVE_HEALTHY Supabase project.

Verified:
- The latest production deployment is READY and serves the public website.
- The production website's Supabase-backed read-only endpoints respond successfully.
- The Supabase project is active in the Mumbai region.
- Marketplace migrations are applied through the multi-store distribution and RLS policy fixes.
- Core tables have row-level security enabled.
- Current published store count: 0.
- Current product count: 0.
- The Companies page is being upgraded to display real published stores from the existing directory API.
- The project has no configured OpenAI API key. The conversational AI answer endpoint therefore cannot provide model-generated answers until a server-side provider key is configured.
- Public web search uses the existing server-side Tavily integration in keyless mode unless a Tavily key is configured.
- Supabase Auth's leaked-password protection is currently disabled and should be enabled before public account growth.


## UNI-CO AI provider policy update — 21 December 2026

- The answer endpoint now defaults to Gemini only, with a free-tier-eligible model selection.
- OpenAI and Anthropic are not called unless `UNICO_AI_ALLOW_PAID_PROVIDERS=true` is deliberately configured by an authorised project administrator.
- No AI provider key is currently configured in Vercel. Model-generated answers therefore remain unavailable until a Gemini key from a free-tier-eligible project is entered directly into Vercel's encrypted environment settings.
- Do not send confidential or sensitive personal information to an unpaid AI API. Provider free-tier eligibility, models and quotas can change.
- Paid provider use remains disabled; no billing setting was enabled.

## Implemented capabilities

- Responsive black-and-gold glass-inspired marketplace shell.
- Home, Discover, Companies, Connect a store, Global Cart, Seller Dashboard, Account and UNI-CO AI routes.
- Product search, filtering and price sorting.
- Public read-only catalogue endpoint backed by Supabase.
- Public read-only published-store directory endpoint.
- Seller authentication UI and seller workspace for store creation and product publishing.
- Explicit seller approval workflow for cross-store product placement.
- Original seller remains the source of truth for product ownership, price and stock.
- Initial SQL schema and row-level security for profiles, stores, store members, products, product shares, orders, delivery agreements and messaging.
- Public web search endpoint for UNI-CO AI.
- Black-and-gold mobile interaction and focus styling.

## Current production blockers

- No stores or products have been published yet, so the public catalogue and company directory are correctly empty.
- Google OAuth and email-link sign-in depend on provider and email settings in Supabase Auth; verify those settings and test the full confirmation/callback flow.
- Enable Supabase leaked-password protection before onboarding a wider public audience.
- Add a server-side OpenAI-compatible provider key only if model-generated conversational AI answers are required. Never expose provider keys in browser code.
- Checkout, payment collection, wallet balances, payouts, partner order placement, private messaging, delivery tracking, refunds and live AI actions are not production-ready.
- Do not accept real payment details, identity documents or sensitive customer data until the corresponding feature has been implemented, secured and tested.

## Delivery stages

### Stage 1 — Authentication and release hardening
- Verify email/password registration, confirmation, sign-in, sign-out, password recovery and session refresh.
- Configure and test Google OAuth redirect URLs and email delivery.
- Enable leaked-password protection.
- Add account recovery and abuse/rate-limit controls.
- Add automated authentication and row-level security tests.

### Stage 2 — Marketplace core
- Complete customer and seller account experiences.
- Build store profiles, public company directory and product detail pages.
- Add image uploads using controlled storage policies.
- Add robust product search, categories, filters and seller profiles.
- Complete cart grouping by original seller and package.
- Preserve explicit approval for all cross-store product placements.
- Add inventory reservation and server-authoritative seller publishing.

### Stage 3 — Orders, payments and delivery
- Implement server-authoritative checkout and order splitting.
- Verify payment-provider availability country by country.
- Add signed webhooks, idempotency, reconciliation and refunds.
- Add delivery quotes, tracking, dispute workflows and buyer/seller cost agreement.
- Propose a 50/50 delivery split by default, but require both parties to accept the final split.
- Never simulate real balances or payouts.

### Stage 4 — Messaging and UNI-CO AI
- Implement private buyer/seller messaging with strict access controls.
- Ground AI shopping answers in live marketplace data and cited public web sources.
- Use permission-scoped AI tools and require confirmation for consequential actions.
- Add audit trails, rate limits, abuse controls and prompt-injection protections.

### Stage 5 — International readiness
- Add localisation, supported currencies, tax and shipping rules.
- Complete accessibility, privacy and legal review.
- Run load, integration, security and recovery testing.
- Add monitoring, alerting, backups and incident response procedures.

## Business rules to preserve

- No compulsory marketplace commission.
- Basic stores remain free; premium features are optional and clearly priced.
- Original sellers retain ownership and control of products.
- A product may appear in another store only with explicit authorization from its original seller.
- Shared delivery costs are negotiated and accepted by both parties; 50/50 is the default proposal, not an imposed charge.
- Never label unverified payment, delivery, rating, review, inventory or AI capability as live.


## Fresh-start monochrome rebuild — 25 December 2026

Work is happening on the isolated Git branch `rebuild/monochrome-foundation`; the existing `main` branch and production database are being preserved.

Completed in this rebuild branch:
- Created a separate rebuild branch from the current main branch.
- Added a documented preservation-first rebuild plan.
- Added a definitive monochrome stylesheet and moved it after every legacy stylesheet so older theme files cannot override it.
- Updated the browser theme colour to charcoal.
- Applied black, charcoal, grey and restrained white styling to storefront, marketplace pages, store directory, seller workspace, cart and UNI-CO AI surfaces.
- Removed coloured accent styling from the primary visible components and made product visuals monochrome.

Not yet verified:
- Vercel preview deployment is building.
- No production cutover or merge to main has been made.
- Full customer checkout, payment processing, wallet/ledger, delivery integrations, refunds, real conversational AI model provider, and seller payouts are still not production-complete.
- The existing Supabase project and data have not been reset or migrated.

Next build work:
1. Confirm preview deployment succeeds and inspect the rendered routes.
2. Validate mobile navigation, account flows, catalogue, seller workspace and assistant.
3. Fix runtime errors found during preview verification.
4. Implement missing marketplace transaction and fulfillment services in staged, tested backend changes.
5. Only open a production merge after security, integration and end-to-end release gates pass.
