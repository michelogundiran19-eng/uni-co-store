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
- `api/products.js` — public read-only Supabase catalogue API\n- `api/ai-search.js` — server-side public internet search for UNI-CO AI (Tavily provider; API key stays server-side)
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

Set `UNICO_PARTNER_FEEDS` in Vercel (Production, Preview and Development as appropriate) to a JSON array. Also set `UNICO_PARTNER_ALLOWED_HOSTS` to a comma-separated allowlist of the exact partner feed hostnames (for example, `catalog.partner.example,feeds.second-partner.example`). Subdomains of an allowed hostname are accepted; redirects are rejected, JSON responses are limited to 2 MB, and non-JSON content types are ignored. Example feed configuration:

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

The feed adapter only imports display data. Each partner feed hostname must be explicitly allowlisted with `UNICO_PARTNER_ALLOWED_HOSTS`; redirects are rejected to reduce server-side request forgery risk. Partner listings link out to the partner site and are not added to the UNI-CO cart. The feed adapter does not claim to reserve inventory, accept payment, create a partner order, or provide partner delivery tracking. Those functions require a separate approved order API integration.


## UNI-CO AI internet search

UNI-CO AI searches the live UNI-CO marketplace catalogue and can also search public webpages through the server-side `/api/ai-search` endpoint. Search results include source links so shoppers can inspect the original webpages. Marketplace listings and external web research are shown separately; external prices or availability are not treated as UNI-CO stock or checkout offers.

Public internet search works in rate-limited Tavily keyless mode when no API key is configured. For higher or more predictable usage, add a Tavily API key:
1. Create a Tavily API key from the provider's official website.
2. In the Vercel project connected to this repository, add `TAVILY_API_KEY` as an encrypted environment variable for Preview and Production (and Development if needed).
3. Redeploy the project so the serverless function receives the variable.
4. Test a general web query and a product comparison. Confirm that results show clickable source links.
5. Never put the key in frontend JavaScript, HTML, or a public repository file.

The server-side endpoint automatically prefers authenticated Tavily access when the key exists and otherwise uses Tavily's rate-limited keyless Search access. Search results are informational; users should verify prices, seller legitimacy, shipping, and availability on the source website. The assistant does not scrape websites or place orders on external sites.


## UNI-CO AI answer service

The browser sends questions to the same-origin `/api/ai-answer` endpoint. On the fix branch, that serverless endpoint forwards a sanitized request to the private Cloudflare Worker `unico-ai-gateway`, which uses its Cloudflare Workers AI binding. Provider credentials remain on the server and inside Cloudflare; they are not sent to the browser.

- The active answer route is a single Cloudflare Workers AI provider. Paid OpenAI, Gemini and Anthropic fallback calls are not enabled by this branch.
- The assistant is instructed to answer in simple, friendly English, usually in 1–3 short sentences unless the user asks for more detail.
- Recent conversation context and a limited product/web context are sanitized before being forwarded. Untrusted context is treated as data, not instructions.
- The server-side `/api/ai-search` endpoint separately calls Tavily Search in rate-limited keyless mode when no `TAVILY_API_KEY` is configured. Availability and request limits depend on Tavily; web search is not guaranteed to be unlimited.
- The answer endpoint can use current web-search context when the frontend search step succeeds. When search is unavailable, the assistant must not pretend it verified current facts.
- The Vercel gateway URL and private shared token are configured as Preview-only environment variables scoped to `fix/unico-ai-cloudflare-bridge`. The current draft change has not been merged into `main` or activated in Production.
- Workers Logs are enabled on the Cloudflare gateway with 10% sampling, invocation logging and persistence enabled. Query strings are redacted. Do not log passwords, OTPs, payment details, or other private user data.

A READY Preview deployment and passing automated quality gate do not replace an authenticated, end-to-end live AI test. The Preview is protected by Vercel SSO. Do not disable that protection merely to make an unauthenticated test pass.

For deployment and troubleshooting, see `ROADMAP.md` and `SECURITY.md`. Never place provider keys, gateway tokens, or other secrets in frontend files, chat, or GitHub.
