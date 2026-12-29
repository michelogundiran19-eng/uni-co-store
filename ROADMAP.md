# UNI-CO STORE implementation roadmap

Last verified: 29 December 2026. Code being deployed, backend foundations, and fully operational customer services are reported separately.

## Verified production baseline

- Production domain: https://uni-co-store.vercel.app/
- Latest production deployment for the current main commit is READY.
- Supabase project is ACTIVE_HEALTHY in the Mumbai region.
- The production account page now presents Google-only sign-in. Email/password, email-link and other social methods are removed from the visible account flow.
- Google OAuth is not enabled in Supabase Auth yet. The Google sign-in button remains disabled until the project owner configures the Google Web OAuth client and Supabase provider settings. A real sign-in round trip has not passed.
- Supabase Auth leaked-password protection is still disabled. The security advisor also reports that the server-only token-payment-attempts table has RLS enabled with no policies; it is intentionally inaccessible to public/authenticated roles and used only through service_role. Review this private-table warning during the security release review.
- The production database currently has one confirmed auth user and one wallet, but zero published stores, active products, orders, seller orders and wallet-ledger entries.
- Public store and product APIs respond, but the catalogue is correctly empty until real sellers publish products.

## UNI-CO AI

- Production /api/ai-answer is routed through the private Cloudflare Workers AI gateway.
- Gateway URL and secret are configured server-side in Vercel and Cloudflare; credentials are not sent to the browser.
- Public internet search uses the server-side Tavily adapter. Keyless access is rate-limited and may return upstream throttling; it is not guaranteed unlimited search.
- The code and automated checks are deployed. A complete signed-in browser test of the live AI chat and all search paths remains outstanding.

## Implemented marketplace foundations

- Responsive 2D black-and-gold glass-inspired storefront and account workspace.
- Home, Discover, Companies, Connect a store, Global Cart, Seller Dashboard, Account and UNI-CO AI routes.
- Supabase-backed store/product directory APIs and seller-authorized store/product creation.
- Marketplace tables and RLS policies for profiles, stores, memberships, products, shares, orders, seller orders, delivery agreements, messaging and wallet balances.
- Explicit seller permission for cross-store product placement; original seller retains product ownership, pricing and stock authority.
- Partner feed adapter with explicit hostname allowlisting, redirect rejection, response-size limits and safe external listing handling.
- Cart input validation and multi-currency subtotal estimates. It is not yet a checkout or order record.
- Customer account page wired to Google-only sign-in. Google provider configuration remains outstanding; no email/password or magic-link method is offered.

## Subscription and platform revenue page — published in code, billing not activated

- Added a public Plans route with Free, Plus, Business and Enterprise tiers.
- Proposed planning prices: Plus $4.99/month or $49.99/year; Business $9.99/month or $99.99/year. These are indicative USD prices, not final localized prices or a live offer.
- Free customer access and basic seller stores remain available by design; ordinary marketplace sales have no compulsory commission.
- The page describes optional future revenue streams: clearly labelled promoted discovery, approved business integrations and enterprise services.
- Paid-plan purchase buttons remain disabled. No recurring subscription charge, entitlement or renewal is claimed.
- Before enabling billing, implement a server-authoritative subscription provider integration, signed webhook verification, idempotent event handling, plan entitlements, proration rules, cancellation, refunds, invoices/receipts, failed-payment recovery, customer support and country/tax eligibility checks. Test the complete lifecycle in provider sandbox and production with the authorized merchant account owner.

## Token top-up backend — implemented, not activated

- Paystack token top-up server code is merged into main and deployed through the existing Vercel function to stay within the free Hobby plan's 12-function limit.
- Supabase migration 202612280001_secure_token_payments is applied. It creates a server-only payment-attempt table with RLS and an idempotent wallet-credit function.
- The webhook verifies Paystack's signature and independently verifies the transaction, reference, amount and currency before crediting the wallet ledger.
- The server accepts only administrator-configured token packs; client-submitted prices or token quantities are ignored.
- The live feature remains disabled. No Paystack key, webhook secret, Supabase service-role key, pack prices or approved currency list is configured in Vercel. A customer-facing token purchase UI and end-to-end provider test are still required.
- For a Nigerian merchant, Paystack's current documented currency support is NGN and USD, subject to account activation and international-payment approval. Do not represent this as support for every global currency.
- Tokens are intended as non-cash, non-transferable platform credits only. They must not be presented as money or as a way to pay independent sellers.

## Release blockers

### Authentication and account security
- Configure Google Web OAuth credentials and enable only the Google provider in Supabase. Verify the callback and production redirect allow list, then test sign-in, first-time account creation, sign-out and session restoration.
- Enable leaked-password protection in Supabase Auth.
- Keep recovery and session controls rate-limited and test seller row-level access.

### Marketplace operations
- Publish real seller-owned stores and products; do not seed fake businesses or inventory.
- Add controlled image uploads and product-detail experiences.
- Implement a server-authoritative cart-to-order workflow, stock reservation and order splitting by seller.
- Test customer purchase and seller fulfilment journeys with real seller-owned catalogue rows.

### Payments and delivery
- Complete the authorised legal merchant owner's provider onboarding, eligibility, settlement and compliance checks.
- Configure payment secrets only in server-side secret settings; do not place them in GitHub or browser JavaScript.
- Publish approved token-pack amounts and prices before enabling token purchases; test successful, failed, expired, duplicate and refunded payment cases.
- Implement marketplace product checkout, seller settlement/splits, refunds, chargebacks and reconciliation separately from UNI-CO token sales.
- Integrate delivery quotes and tracking. Buyer/seller delivery sharing remains a proposed 50/50 starting point that both sides must accept.

### Business revenue and governance
- Preserve no compulsory commission on ordinary marketplace sales.
- Add optional Premium store plans, clear subscription terms and optional platform-only token/feature packs only after purchase, support and refund workflows are ready.
- Separate company revenue from seller funds, customer refunds, payment-provider balances and unused token credits.
- Publish terms, privacy, returns/refunds, tax and support processes before public commercial launch.

## Business rules to preserve

- Basic stores remain free; premium upgrades are optional and explicitly priced.
- No compulsory marketplace transaction commission.
- Original sellers retain ownership and control of products.
- A product may appear in another store only with explicit authorization from its original seller.
- Shared delivery cost remains negotiable and accepted by both buyer and seller; 50/50 is the default proposal, not an imposed charge.
- Never label unverified payments, payouts, delivery, inventory, ratings, reviews or AI actions as live.
