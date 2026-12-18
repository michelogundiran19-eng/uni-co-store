# UNI-CO STORE

A lightweight, responsive 2D worldwide marketplace frontend with a staged backend foundation. The visual system uses the approved black-and-gold glass-inspired style.

## Current implementation

- Responsive storefront, navigation, category filters, search and price sorting.
- A same-origin read-only catalogue endpoint at `/api/products`.
- Catalogue code that reads real active, in-stock products from Supabase when configured.
- Cross-store placement logic that keeps the original product, seller, price and stock as the source of truth. A product appears in another published store only when the original seller has granted a share.
- No fabricated sample products are rendered by the current catalogue client.
- Initial SQL schema with row-level security for profiles, stores, products, cross-store shares, orders, delivery agreements and messaging.

## Current blockers

The GitHub repository and Vercel project are connected, and the latest Vercel production deployment reports READY. However, there is currently no Supabase project and no Supabase environment variables configured in Vercel. Therefore the live catalogue endpoint returns a setup error until the database is provisioned and migrations are applied.

The current website is not yet a production marketplace. Authentication, shared seller publishing, checkout, payment collection, wallet balances, payouts, messaging, delivery tracking, refunds and live AI actions are not connected. Do not enter real payment or identity information into the preview.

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
