# UNI-CO STORE

A lightweight, responsive 2D worldwide marketplace frontend with a staged backend foundation. The visual system uses the approved black-and-gold glass-inspired style.

## Current implementation

- Responsive storefront, navigation, category filters, search and price sorting.
- A same-origin read-only catalogue endpoint at `/api/products` for UNI-CO seller listings.
- An authorized partner-feed adapter at `/api/partner-products` that merges approved external product feeds into the same central catalogue. Feed URLs are server-configured only; public visitors cannot submit arbitrary URLs.
- One central product grid for UNI-CO sellers and connected partner feeds; the retailer directory shows connection status rather than sending shoppers away to another site.
- Catalogue code that reads real active, in-stock products from Supabase when configured.
- Cross-store placement logic that keeps the original product, seller, price and stock as the source of truth. A product appears in another published store only when the original seller has granted a share.
- No fabricated sample products are rendered by the current catalogue client.
- Initial SQL schema with row-level security for profiles, stores, products, cross-store shares, orders, delivery agreements and messaging.

## Current status and blockers

- The Supabase project exists and the marketplace schema/migrations have been applied.
- Vercel has the Supabase project URL and public anon key configured for the public catalogue.
- The database currently has no published seller products, so the UNI-CO seller catalogue will be empty until sellers publish real listings.
- External retailer products are NOT automatically accessible. Add an approved partner feed to the Vercel environment variable `UNICO_PARTNER_FEEDS` (JSON array) only after the retailer or authorized seller grants feed access.
- The partner feed format is documented below. Feed products can be displayed in UNI-CO, but partner checkout/order placement remains disabled until a commercial and technical order integration is approved and implemented.
- Jumia seller APIs are intended for authorized sellers' own catalogues, not an unrestricted copy of every Jumia listing. Amazon product data access requires approved Amazon Creators API/Associates access. Konga has no documented open product-catalogue API at this time.

The current website is not yet a production marketplace. Do not enter real payment or identity information into the preview. Authentication and seller publishing are connected to the staged Supabase backend; checkout, payment collection, wallet balances, payouts, partner order placement, messaging, delivery tracking, refunds and live AI actions still require production implementation and testing.

## Repository structure

- `index.html` — storefront markup
- `styles.css` — responsive black-and-gold visual system
- `app.js` — catalogue client and frontend interactions
- `api/products.js` — public read-only Supabase catalogue API
- `supabase/migrations/` — database schema and row-level security
- `SECURITY.md` — production security release gates
- `ROADMAP.md` — staged implementation plan

## Backend setup

1. Create the Supabase project in the user's chosen organization and supported region.
2. Review and apply SQL migrations in timestamp order.
3. Configure Supabase authentication and redirect URLs.
4. Add only the Supabase project URL and public anon/publishable key to Vercel for the public catalogue. Keep service-role credentials server-side only.
5. Test row-level security, original-seller ownership, explicit cross-store grants and store-owner assignment.
6. Implement trusted server-side seller publishing, checkout, payment webhooks, delivery acceptance, membership administration, audit logs and rate limits.
7. Add automated unit, integration, RLS and security tests before enabling real users.

## Product principles

- No compulsory marketplace commission.
- Basic stores are free; optional premium plans must be clearly priced.
- Original sellers retain product ownership, authoritative price and inventory.
- Cross-store placements require explicit authorization from the original seller.
- Shared delivery is proposed as 50/50 by default, but the buyer and seller must both accept the final split.
- Never describe a feature as live until its real provider/backend integration is implemented and tested.


## Authorized partner feed format

Set `UNICO_PARTNER_FEEDS` in Vercel (Production, Preview and Development as appropriate) to a JSON array. Example shape:

```json
[
  {
    "id": "partner-shop",
    "name": "Partner Shop",
    "feed_url": "https://partner.example/approved-unico-feed.json",
    "country_code": "NG",
    "currency": "NGN"
  }
]
```

The remote HTTPS feed must return a JSON object containing a `products` array (or a JSON array directly). Each product needs a stable `id` or `sku`, `name` or `title`, numeric `price`, ISO 4217 `currency`, HTTPS `image_url` and HTTPS `url`. Optional fields include `description`, `category`, `stock_quantity` and `in_stock`. Invalid or incomplete items are omitted. The feed URL must be provided by the retailer/authorized seller; do not scrape public storefront pages.

The feed adapter only imports display data. It does not claim to reserve inventory, accept payment, create a partner order, or provide partner delivery tracking. Those functions require a separate approved order API integration.

## UNI-CO AI model connection

The floating UNI-CO AI assistant calls the same-origin server endpoint `/api/unico-ai`. The browser does not receive the model provider secret.

To enable full AI conversations, add these environment variables in the Vercel project:

- `OPENAI_API_KEY` — required, server-side secret. Never add this to frontend JavaScript or commit it to Git.
- `OPENAI_MODEL` — optional; defaults to `gpt-4.1-mini`.

Redeploy after setting the variables. If the key is not configured, the assistant keeps its basic catalogue-only search and clearly reports that full AI chat is not connected. The endpoint validates input, limits request size, applies a basic per-instance rate limit, sends only the recent conversation and a limited catalogue summary to the model, and does not enable order, payment, wallet, account, or seller-management actions.

The in-memory rate limit is a basic abuse guard, not a substitute for a durable shared rate limiter on a high-traffic production deployment. Review provider usage, privacy disclosures, applicable age-appropriate safeguards, and production monitoring before public launch.
