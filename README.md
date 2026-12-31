# UNI-CO STORE

A lightweight, responsive 2D worldwide marketplace frontend with a staged backend foundation. The visual system uses a clean white marketplace layout, deep-navy feature panels and electric-blue accents.

## Current implementation

- Responsive storefront, navigation, category filters, search and price sorting.
- A same-origin read-only catalogue endpoint at `/api/products` for UNI-CO seller listings.
- An authorized partner-feed adapter at `/api/partner-products` that merges approved external product feeds into the same central catalogue. Feed URLs are server-configured only; public visitors cannot submit arbitrary URLs.
- A central product grid for UNI-CO sellers and connected partner feeds. External partner listings link to the partner source; they are not falsely presented as UNI-CO checkout inventory.
- Catalogue code that reads real active, in-stock products from Supabase when configured.
- Cross-store placement logic that preserves the original product, seller, price and stock as the source of truth. A product appears in another published store only when the original seller has granted a share.
- No fabricated sample products are rendered by the current catalogue client.
- Database schema and row-level security foundations for profiles, stores, memberships, products, cross-store shares, orders, delivery agreements, messaging and wallets.
- Google-only account UI and seller session handling (additional social providers are not yet implemented). The Google button remains disabled until Google OAuth is configured and tested in Supabase. Other social providers are not yet implemented or configured.

## Verified production status and blockers

- Production website: https://uni-co-store.vercel.app/
- The latest verified Vercel production deployment is READY; GitHub quality-gate, JavaScript checks and deployment workflows passed for the latest audited commit.
- Supabase is ACTIVE_HEALTHY. At the latest audit, the database had one auth user and one wallet, but zero published stores, products, orders or seller orders.
- The public product and store APIs respond successfully, but the catalogue is empty until real sellers publish genuine listings.
- Google OAuth is not enabled in Supabase yet. The UI offers Google only; no successful Google sign-in round trip has been demonstrated.
- UNI-CO AI's `/api/ai-answer` endpoint calls a private Cloudflare Workers AI gateway using server-side `UNICO_AI_GATEWAY_URL` and `UNICO_AI_GATEWAY_TOKEN` settings. The gateway call and a full live AI conversation still require end-to-end verification.
- `/api/ai-search` calls Tavily server-side. It supports a configured `TAVILY_API_KEY` or rate-limited keyless mode; availability and rate limits are controlled by Tavily.
- The cart is client-side only. It does not create an order or collect payment.
- Paystack token top-up code is present but deliberately disabled pending approved merchant configuration, published packs/prices, webhook setup and end-to-end testing.
- Marketplace product checkout, seller payouts, refunds, chargebacks, delivery booking/tracking and partner order placement are not active. Do not enter payment or sensitive identity information into the site while these release gates remain open.
- Supabase's leaked-password protection warning remains to be reviewed before launch. The server-only payment-attempt table intentionally has no public/authenticated RLS policies.

## Repository structure

- `index.html` — storefront and seller workspace markup
- `styles.css` and theme stylesheets — responsive visual system
- `app.js` — catalogue client and cart interactions
- `seller.js` — Google-only account UI and seller workspace
- `api/products.js` — public read-only Supabase catalogue API
- `api/stores.js` — public store directory and token-payment webhook multiplexer
- `api/partner-products.js` — approved partner-feed adapter
- `api/ai-search.js` — server-side Tavily public-web search
- `api/ai-answer.js` — private Cloudflare Workers AI gateway client
- `supabase/migrations/` — database schema and row-level security
- `SECURITY.md` — production security release gates
- `ROADMAP.md` — staged implementation plan

## Required administrator setup

1. Configure an authorised Google Web OAuth client and enable only Google in Supabase Auth.
2. Add the exact production callback/redirect URLs to the Google OAuth client and Supabase Auth allowlist. Keep OAuth secrets in provider/Supabase secret settings, never in GitHub or browser code.
3. Verify first-time Google sign-in, returning sign-in, sign-out, refresh and session restoration on mobile.
4. Review Supabase security-advisor findings and enable leaked-password protection where applicable.
5. Keep Supabase service-role credentials and all payment/provider secrets server-side only. The public catalogue uses only the publishable/anon key.
6. For AI, verify the Cloudflare Worker binding and Vercel `UNICO_AI_GATEWAY_URL` / `UNICO_AI_GATEWAY_TOKEN` settings. Test actual answers, source links, rate limits and timeouts.
7. Add an approved partner feed to `UNICO_PARTNER_FEEDS` only after the retailer or authorised seller grants access. Never scrape public storefront pages or imply that a feed grants checkout rights.
8. Complete marketplace order creation, stock reservation, seller order splitting, payment collection, refunds, settlement and reconciliation as separate server-authoritative workflows before enabling product checkout.
9. Add delivery integrations only through approved provider APIs and verify each provider's country/service coverage.
10. Run automated, integration, RLS and security tests before enabling real customers.

Payment-provider onboarding, financial account ownership, identity/compliance checks and settlement details must be completed by the eligible, authorised business owner through the provider's official dashboard. Never send credentials, OTPs, bank details or identity numbers in chat.

## Product principles

- No compulsory marketplace commission.
- Basic stores and customer access are free; optional premium plans must be clearly priced before activation.
- Original sellers retain product ownership, authoritative price and inventory.
- Cross-store placements require explicit authorisation from the original seller.
- Shared delivery is a proposed 50/50 starting point, configurable only when both buyer and seller accept the final split.
- External partner feeds are display-only unless a separate approved order integration is implemented.
- Never describe a feature as live until its real provider/backend integration has been configured, exercised end-to-end and verified.

## Authorised partner feed format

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

The remote HTTPS feed must return a JSON object containing a `products` array (or a JSON array directly). Each product needs a stable `id` or `sku`, `name` or `title`, numeric `price`, ISO 4217 `currency`, HTTPS `image_url` and HTTPS `url`. Optional fields include `description`, `category`, `stock_quantity` and `in_stock`. Invalid or incomplete items are omitted. The feed URL must be provided by the retailer/authorised seller; do not scrape public storefront pages.

The feed adapter imports display data only. It does not reserve inventory, accept payment, create a partner order or provide partner delivery tracking. Those functions require a separate approved order API integration.

## UNI-CO AI

The AI interface combines UNI-CO catalogue context with public-web research. The server-side `/api/ai-search` endpoint calls Tavily and returns HTTPS source links. It prefers a configured `TAVILY_API_KEY`; without one it attempts rate-limited keyless access. Keyless access is not guaranteed unlimited or continuously available.

The answer endpoint, `/api/ai-answer`, sends the user's question and bounded context to a private Cloudflare Workers AI gateway. It requires the server-side Vercel variables `UNICO_AI_GATEWAY_URL` and `UNICO_AI_GATEWAY_TOKEN`. The browser never receives the gateway token. The endpoint returns a clear not-connected/unavailable response if the gateway is not configured or fails.

Do not add paid AI providers or enable paid usage without explicit approval from the authorised project owner. Never put provider keys in frontend JavaScript, HTML, chat or repository files. Do not send passwords, OTPs, bank details, payment credentials, identity numbers or confidential information to third-party AI APIs.
