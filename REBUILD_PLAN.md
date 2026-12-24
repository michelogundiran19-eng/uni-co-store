# UNI-CO STORE — fresh rebuild plan
Date: 24 December 2026
Working branch: rebuild/monochrome-foundation

## Safety and preservation
- Rebuild application presentation and workflows on a new Git branch.
- Preserve the existing main branch until the replacement is reviewed and verified.
- Preserve the existing Supabase project, authentication identities, database tables, and user data.
- No database reset, destructive migration, account deletion, or production cutover is authorized by this plan.

## Verified starting point
- GitHub repository: michelogundiran19-eng/uni-co-store
- Default branch: main
- Vercel project: uni-co-store
- Supabase project: uni-co-store (ACTIVE_HEALTHY)
- Existing frontend is a static HTML/CSS/JavaScript application with Vercel API routes.
- Existing backend foundation includes profiles, stores, memberships, products, partner-store sharing/requests, orders, seller orders, order items, delivery agreements, conversations, and messages.
- Current product and store tables have no published seller inventory in the inspected database.
- Existing README says checkout, payment collection, wallet balances, payouts, partner order placement, delivery tracking, refunds, and live AI actions are not production-complete.
- Existing app uses a black-and-gold theme; this rebuild changes the design to charcoal/black, grey, and restrained white.

## Product rules to preserve
- Free customer and basic seller accounts; no default marketplace transaction commission.
- Optional premium store tiers only; basic store remains useful.
- One account can buy and sell and manage multiple stores.
- Seller-authorized partner-store distribution; original seller retains ownership, price, and stock source of truth.
- Delivery costs proposed 50/50 by default, configurable and accepted by both parties.
- Multi-currency marketplace display and accounting.
- UNI-CO AI remains the assistant name.
- Customer checkout should remain inside UNI-CO STORE where supported integrations exist.
- No fabricated products, stores, integrations, partnerships, payment status, or deployment claims.

## Phases
1. Repository, deployment, database, auth, and API audit (in progress).
2. New monochrome design system and clean responsive storefront shell.
3. Customer marketplace navigation, catalogue, product details, search, filters, cart.
4. Seller onboarding, multi-store dashboard, product management, authorized distribution.
5. Checkout, orders, payment-provider test integration, refunds and ledger.
6. Delivery quotes, configurable cost allocation, acceptance, tracking integrations.
7. UNI-CO AI, source-linked search, safe server-side model routing.
8. Admin roles, moderation, plans, analytics, audit trail.
9. Security/RLS review, automated tests, accessibility, mobile performance.
10. Preview deployment, live verification, documented production release checklist.

## Release gates
- No production deployment until build/runtime checks and key user journeys pass.
- No real payments until provider test-mode verification, webhook verification, idempotency, and refund flows pass.
- No external retailer inventory or ordering without authorized feeds/APIs and commercial permission.
- No secret values committed to GitHub or exposed to browser code.
- Every feature must be labelled accurately as live, test-only, unavailable, or awaiting setup.
