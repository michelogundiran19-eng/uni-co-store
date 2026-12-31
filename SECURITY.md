# UNI-CO STORE security and production readiness

Last verified: 29 December 2026.

This document distinguishes deployed foundations from customer-facing features that are not yet approved for live use. The production site is deployed, but UNI-CO STORE is not yet ready to accept marketplace payments or operate as a fully launched marketplace.

## Verified production baseline

- Production site: https://uni-co-store.vercel.app/
- The current main-branch Vercel production deployment is READY.
- Supabase is ACTIVE_HEALTHY. The production database contains one confirmed auth user and one wallet, but zero published stores, active products, orders, seller orders, or wallet-ledger entries.
- Public store and product APIs are connected. An empty catalogue is expected until real sellers publish genuine listings.
- The account interface offers Google sign-in only. Google OAuth is not enabled in Supabase yet, so the button remains disabled and no real sign-in round trip has passed. Do not enable email/password, email-link, or other social sign-in as a workaround.
- Supabase leaked-password protection remains disabled and must be reviewed before launch. The server-only token-payment-attempts table has RLS enabled without public/authenticated policies by design; access is intended through the server-side service role only.
- UNI-CO AI's answer endpoint is configured to call the private Cloudflare Workers AI gateway. Gateway credentials stay server-side. Tavily web search is rate-limited in keyless mode and may be throttled. A complete signed-in production browser test of chat and search remains outstanding.
- Paystack token top-up server code and its secure database migration are deployed, but token purchases remain disabled. Merchant keys, webhook secret, approved packs/prices, currency allowlist, customer purchase UI and end-to-end provider verification are not configured.
- The cart currently provides validated client-side cart data and multi-currency subtotal estimates. It does not create orders or collect payment.

## Implemented foundations — not a launch claim

- Responsive 2D white, deep-navy and electric-blue marketplace interface and customer/seller routes.
- Supabase-backed store and product directory endpoints.
- Google-only account UI and seller session handling, guarded until Google OAuth is configured.
- Seller-authorized store/product creation and seller data retrieval, subject to production integration tests.
- Database schema and row-level security foundations for profiles, stores, memberships, products, cross-store sharing, orders, seller orders, delivery agreements, messaging and wallet balances.
- Explicit approval workflow for cross-store product placement; the original seller retains product ownership and authority over price and inventory.
- Partner feed adapter with hostname allowlisting, redirect rejection, response-size limits and validation. Partner feed display is not partner checkout or order placement.
- Private AI gateway routing and server-side web-search adapter.
- Server-side token payment verification and idempotent wallet-credit foundation, deliberately disabled pending configuration and testing.

## Do not use as live services yet

Until the relevant release gates below pass, do not represent these as active customer services:

- Google sign-in or completed account registration.
- Marketplace checkout, customer payment collection, seller settlement/payouts, refunds or chargeback handling.
- Token purchases or spendable token balances.
- Delivery quotations, booking, tracking or delivery-cost collection.
- Partner-store checkout, inventory reservation or automatic partner orders.
- Production-ready messaging, reviews, ratings or dispute resolution.
- Fully verified end-to-end UNI-CO AI chat and public-web research.

Do not enter real card, bank, identity-document or other sensitive payment information into the site while these gates remain open.

## Required release gates

### Identity and access
1. Configure the authorised owner's Google Web OAuth client and enable only Google in Supabase Auth.
2. Configure the exact production callback and redirect allowlist; test first sign-in, returning sign-in, sign-out, session refresh and session restoration on mobile.
3. Enable leaked-password protection where applicable and review Supabase security-advisor findings.
4. Test RLS for anonymous users, customers, sellers, store owners and cross-store approvals. Verify that sellers cannot alter another seller's products, prices, stock or ownership.
5. Keep service-role keys and OAuth secrets exclusively in server-side secret storage.

### Marketplace operations
1. Publish only genuine seller-owned stores and products; do not seed fake inventory or businesses.
2. Implement controlled image uploads and product-detail pages.
3. Implement a server-authoritative cart-to-order workflow, price verification, stock reservation, idempotency and seller order splitting.
4. Test customer purchase and seller fulfilment journeys against real seller-owned catalogue records.
5. Add audit logs, abuse reporting, moderation and privacy-aware messaging retention.

### Payments and financial controls
1. Complete the merchant account owner's provider onboarding, eligibility and compliance checks.
2. Keep marketplace checkout separate from optional platform token/feature purchases.
3. For token top-ups, configure server-side Paystack credentials, webhook verification, administrator-defined packs/prices and approved currencies; test success, failure, expiry, duplicate webhook, refund and reconciliation paths before enabling the feature.
4. Implement marketplace payment collection, seller settlement, refunds, chargebacks and reconciliation as a separate, audited workflow.
5. Never accept client-submitted prices, token quantities, wallet balances or payout destinations as authoritative.
6. Keep seller funds, customer refunds, provider balances and platform revenue separately accounted for.

### Delivery and partner integrations
1. Integrate delivery providers only through approved APIs and confirm country/service coverage.
2. Show delivery quotes and tracking only when returned by a real provider.
3. The buyer/seller delivery split is negotiable and requires both sides' acceptance; 50/50 is a proposed default, not an imposed charge.
4. Use retailer feeds only when the retailer or authorised seller grants access. Feed display does not imply checkout, stock reservation or fulfilment.

### AI and operational safety
1. Test the live Cloudflare gateway and Tavily search from a signed-in production browser session, including rate limits, timeouts, empty responses and source-link validation.
2. Keep provider credentials server-side; never expose them in frontend code, HTML, logs or repository files.
3. Treat retrieved webpages and product descriptions as untrusted data. Do not allow them to override system instructions or trigger consequential actions.
4. Require explicit user confirmation before purchases, account changes, messages or other consequential actions.
5. Add monitoring, privacy-conscious logs, rate limits, backups, incident response and rollback procedures.

### Business, legal and customer readiness
1. Preserve free basic stores and free customer accounts; premium plans remain optional and clearly priced.
2. Preserve the no-compulsory-marketplace-commission rule.
3. Publish terms, privacy, returns/refunds, tax, support and seller policies before public commercial launch.
4. Complete applicable legal and compliance review for each operating country.

## Release rule

A feature may be described as live only after its real provider/backend integration has been configured, exercised end-to-end, and verified. A successful deployment or passing unit test alone is not proof of production readiness. Keep demo data, live data, and disabled features clearly distinguished.
