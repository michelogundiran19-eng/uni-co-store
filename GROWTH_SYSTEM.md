# UNI-CO STORE Million-Customer Growth System

## Mission
Build a trusted, international-ready marketplace through measurable organic acquisition. The long-term ambition is one million genuine customers. This is a target, not a forecast or guarantee.

## Non-negotiable product rules
- Basic registration, buying and selling remain free.
- No compulsory marketplace commission.
- Original sellers control their products, prices and stock.
- Cross-store product placement requires explicit seller approval.
- Never fabricate products, stores, reviews, traffic or conversion data.
- Do not launch paid rewards until server-side attribution, fraud checks and an auditable reward ledger exist.
- Do not accept real payments until checkout, provider webhooks, refunds and reconciliation pass production tests.

## Verified starting constraints
- The marketplace currently has zero published stores and zero published products in the connected database.
- The public catalogue is therefore correctly empty; acquisition campaigns must recruit real sellers and listings before broad buyer promotion.
- Checkout, customer accounts, wallet/payouts, order processing and several fulfilment features are not production-ready.
- Social sign-in depends on provider configuration in Supabase Auth.
- UNI-CO AI model answers require an authorised provider key; do not market model answers as live until tested.
- Supabase leaked-password protection is currently disabled and should be enabled before broad onboarding.

## Growth sequence

### Phase 0 — Readiness (first)
1. Confirm account registration, email confirmation, sign-in, recovery and session refresh.
2. Enable leaked-password protection and configure safe redirect URLs.
3. Complete seller store creation, publication and product publishing tests.
4. Test catalogue, store directory, product sharing approval and mobile performance.
5. Publish policies: privacy, terms, returns, prohibited products, seller standards and support contact.
6. Keep checkout disabled/clearly labelled until a real payment integration is implemented and independently tested.
7. Confirm support can respond to seller and buyer questions.

### Phase 1 — Supply first (initial campaign)
Target: 50–100 founding sellers and a useful, accurate first catalogue.
- Prioritise one launch market (Nigeria) while keeping country/currency fields internationally extensible.
- Recruit sellers in focused categories rather than opening every category at once.
- Ask each seller to publish a complete store profile and a small set of real, in-stock products.
- Verify seller identity/business claims proportionately and check that sellers can fulfil orders.
- Help sellers create product links and share them with their existing audiences.
- Do not promise sales or guaranteed reach.

### Phase 2 — Buyer discovery
- Promote categories only after there is sufficient real inventory and delivery coverage.
- Create product/category pages with unique titles, original descriptions, accurate price/currency, stock status, seller identity and delivery/returns information.
- Publish short demonstrations and comparisons; disclose creator relationships.
- Build helpful organic content around buyer questions, not spam.
- Use permission-based WhatsApp sharing and relevant community participation.
- Submit sitemap and monitor search indexing once the canonical production domain is verified.

### Phase 3 — Referrals and creators
Referral programme requirements:
- Unique referral attribution stored server-side.
- Reward only after a qualifying, non-refunded transaction.
- Idempotent reward processing and immutable reward ledger.
- Self-referral, duplicate-account, device/IP abuse and suspicious-order checks.
- Clear eligibility, limits, expiry, privacy and payout terms.
- Do not pay for registrations alone.

Creator programme requirements:
- Unique creator links and campaign IDs.
- Click, registration and verified-purchase attribution.
- Clear disclosure of affiliate/paid relationships.
- Commission terms and cancellation/refund reversals published in advance.
- No claims of guaranteed earnings.

### Phase 4 — International expansion
Open one additional country at a time after verifying:
- Local seller supply and customer demand.
- Payment provider availability and legal eligibility.
- Delivery coverage, tracking, returns and customer support.
- Currency display, tax and consumer-protection requirements.
- Privacy, data-transfer and marketing-consent requirements.
- Localised onboarding and support.

## Zero-budget weekly operating rhythm
Daily:
- Contact 20 relevant prospective sellers with personalised, non-spam outreach.
- Publish 1–3 useful product or seller videos only when there are real listings to feature.
- Contact 5 relevant creators/communities with a clear partnership proposition.
- Improve one high-intent product/category/help page.
- Reply to all genuine seller/customer enquiries.

Weekly:
- Review funnel: landing visit → registration → published store → published product → product detail view → checkout intent → completed order (once enabled).
- Record channel and campaign attribution.
- Interview at least five sellers or shoppers.
- Fix the biggest conversion/trust issue before increasing outreach.
- Stop channels that produce spam, complaints or unqualified traffic.

## Scorecard
Track actual counts and rates:
- Qualified seller leads, activated sellers, published stores, live products.
- Unique visitors, registrations, active buyers, first-time buyers.
- Product views, add-to-cart events, checkout starts and completed orders.
- Referral shares, referred registrations, qualifying orders and fraud rate.
- Creator clicks, attributed orders and reversals.
- Repeat purchase rate, support response time, refunds/disputes.
- Country-level active sellers, products, orders and delivery coverage.

Separate visitors, registered accounts, monthly active users, buyers and paying customers. Never report one as another.

## Launch gates
Buyer acquisition beyond a small pilot is blocked until real products, verified seller fulfilment and clear customer policies exist. Transaction-based referral rewards and affiliate payouts are blocked until real checkout, refunds, attribution and ledger controls are tested. Global country launches are blocked until payments, delivery, support and compliance are verified for each country.
