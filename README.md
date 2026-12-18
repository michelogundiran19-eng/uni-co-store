# UNI-CO STORE

A lightweight, responsive 2D marketplace frontend and staged platform foundation.

## Current verified frontend
- Premium black-and-gold glass-inspired interface
- Responsive navigation
- Demo product discovery, search, category filters and sorting
- Demo shopping bag
- Product detail panels
- Saved-item list stored locally in the browser

All current products and prices are illustrative. The frontend is not yet connected to a live backend.

## Repository structure
- `index.html` — static storefront
- `styles.css` — responsive visual system
- `app.js` — browser-side demo interactions
- `supabase/migrations/` — database foundation (requires a Supabase project and review before applying)
- `SECURITY.md` — production security release gates
- `ROADMAP.md` — staged implementation plan

## Run locally
Open `index.html` in a browser.

## Deploy preview
The GitHub Actions workflow in `.github/workflows/deploy.yml` deploys the repository root to GitHub Pages on pushes to `main`. Enable GitHub Pages with GitHub Actions as the source in repository settings if it is not already enabled.

## Backend setup
1. Create a Supabase project in an eligible region.
2. Review and apply migrations in timestamp order.
3. Configure authentication providers and allowed redirect URLs in Supabase.
4. Add a server-side API (never place service-role credentials in browser code).
5. Implement trusted order creation, payment webhooks, delivery agreement acceptance, membership administration, audit logs and rate limits.
6. Add automated RLS and integration tests before connecting the frontend.

## Important
Do not collect real payment information in this preview. Accounts, live orders, payments, seller payouts, messaging, delivery tracking, refunds and AI actions are not production-connected. Never label them as live until implemented and tested.

## Product principles
- No compulsory marketplace commission.
- Basic stores are free; premium plans are optional and clearly priced.
- Original sellers retain product ownership, authoritative price and inventory.
- Shared delivery is proposed as 50/50 by default, but the parties must both accept the final split.


## Current preview limitations
The seller product form currently saves listings in the current browser only. It is useful for testing the listing experience, but it does not publish products to a shared marketplace. Accounts, cross-device data, order processing, payment collection, delivery tracking, and a live AI assistant require a configured backend and provider integrations. Never enter real payment details into this preview.
