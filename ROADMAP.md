# UNI-CO STORE implementation roadmap

## Verified preview baseline — 27 December 2026

UNI-CO STORE is a responsive 2D marketplace preview hosted on Vercel, backed by an ACTIVE_HEALTHY Supabase project and a private Cloudflare Workers AI gateway.

Verified on the `serverless-mumbai-runtime` preview branch:
- The latest preview deployment for the current source branch is READY.
- Live homepage/API smoke checks are currently blocked by Vercel SSO protection: unauthenticated CI receives the Vercel login interstitial. The smoke script now detects this and reports SKIP instead of recording false route failures. Actual live route behaviour remains unverified until a protected-preview bypass secret is configured or an authenticated browser test is completed.
- The store and product catalogues currently contain no published records; this is an empty real catalogue, not seeded demo data.
- Supabase reports RLS enabled on the 13 inspected marketplace tables.
- The seller store-creation, product-publishing and cross-store approval endpoints exist and enforce Supabase user sessions/RLS.
- Email sign-in is configured as a passwordless one-time-link flow in the UNI-CO UI.
- Supabase reports Email enabled; phone and all inspected social providers are disabled.
- Email delivery and the complete email-link callback/session journey have not yet been verified.
- A private Cloudflare Workers AI gateway is configured for `@cf/zai-org/glm-4.7-flash`. A direct model invocation returned a response; the full website-to-gateway flow still needs an authenticated end-to-end test.
- Tavily search is configured for keyless mode when no server-side API key is present. A real search request from the deployed site still needs an end-to-end test.
- Automated repository syntax checks pass. Live-preview smoke tests are configured but currently skip when Vercel SSO blocks CI; this is not a runtime pass.
- The latest inspected Supabase security warning is leaked-password protection disabled. This setting must be reviewed and enabled by an authorized project administrator where applicable.

## Implemented capabilities

- Responsive 2D VELQORA-inspired charcoal, white and muted-sage interface.
- Home, Discover, Companies, Connect a store, Global Cart, Seller Dashboard, Account and UNI-CO AI areas.
- Product search, filtering and price sorting.
- Public read-only product catalogue and published-store directory APIs.
- Passwordless email-link UI and Supabase session refresh/sign-out handling.
- Seller store creation and product publishing APIs.
- Explicit cross-store distribution request and destination-owner approval workflow.
- Original seller remains the source of truth for product ownership, price and stock.
- Supabase schema and row-level security for profiles, stores, store members, products, product shares, orders, delivery agreements, messaging and wallet records.
- Private Cloudflare Workers AI gateway with request authentication, short-answer instructions and per-client abuse guard.
- Tavily server-side web search endpoint with API keys restricted to server-side authorization headers and keyless fallback.
- Per-instance request limits on AI answer and search endpoints.
- GitHub quality gate checks JavaScript and MJS syntax and required project documentation.
- GitHub preview smoke-test script checks the deployed homepage, catalogue endpoints, auth provider settings and POST-only route behavior when Vercel allows CI access; otherwise it explicitly skips protected-preview checks.

## Not production-ready

- No stores or products have been published yet, so the public catalogue and company directory are correctly empty.
- Passwordless email sending, clicking the email link and establishing the final authenticated session need a real test mailbox and approved redirect configuration.
- Social sign-in is unavailable until each provider is configured with its own OAuth application credentials and callback settings.
- Supabase leaked-password protection remains flagged by the security advisor and needs authorized dashboard review.
- The complete browser-to-AI gateway flow and live Tavily search must pass end-to-end tests.
- Checkout, payment collection, wallet purchases/spending, payouts, partner order placement, delivery booking/tracking, refunds and order management are not implemented as a complete working transaction flow.
- Admin moderation and management are not verified as a complete workflow.
- Do not accept real payment details, identity documents or sensitive customer data until the corresponding feature has been implemented, secured and tested.

## Delivery stages

### Stage 1 — Account and release hardening
- Test new and returning passwordless email sign-in using a dedicated test mailbox.
- Configure the production Site URL and exact allowed callback URLs in Supabase Auth.
- Configure reliable SMTP before public onboarding.
- Configure social providers only when their OAuth credentials are available and securely stored.
- Review and enable leaked-password protection where applicable.
- Add automated authentication and row-level security integration tests.

### Stage 2 — Marketplace core
- Complete customer and seller account experiences.
- Publish real store profiles and products through authenticated seller journeys.
- Build product detail pages, image uploads using controlled storage policies, categories, filters and seller profiles.
- Complete cart grouping by original seller and package.
- Preserve explicit approval for all cross-store product placements.
- Add inventory reservation and server-authoritative seller publishing.

### Stage 3 — Orders, payments and delivery
- Implement server-authoritative checkout and order splitting.
- Select payment providers only after their supported-country, age, account and compliance requirements are reviewed by the authorized business owner.
- Add signed webhooks, idempotency, reconciliation and refunds.
- Add delivery quotes, tracking, dispute workflows and buyer/seller cost agreement.
- Propose a 50/50 delivery split by default, but require both parties to accept the final split.
- Never simulate real balances or payouts.

### Stage 4 — Messaging and UNI-CO AI
- Implement private buyer/seller messaging with strict access controls.
- Verify AI responses and live search from the actual website UI.
- Ground shopping answers in live marketplace data and cited public web sources.
- Use permission-scoped AI tools and require confirmation for consequential actions.
- Add audit trails, abuse controls and prompt-injection protections.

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
