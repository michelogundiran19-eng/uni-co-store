# UNI-CO STORE payments, currencies and revenue blueprint

_Last reviewed: 28 December 2026. This is an implementation and release plan, not confirmation that payments are live._

## Release status

- The production account page links to the existing Supabase account workspace. Email confirmation delivery still needs a production SMTP provider and a real mailbox callback test.
- The wallet remains an internal platform-credit ledger, not a bank account or stored-value payment account.
- A Paystack token-top-up backend has been merged. It creates server-priced pending attempts, verifies signed webhooks and the provider transaction, checks amount/currency/reference, and credits the ledger through an idempotent server-only database function.
- The additive Supabase migration for token payment attempts and the wallet-credit function is applied. The table has RLS enabled; the wallet-credit function is executable by `service_role` only.
- Token top-ups are deliberately disabled: Vercel has no Paystack API secret, webhook signing secret or Supabase service-role key configured; there are no published token packs/prices and no customer-facing token purchase UI. The endpoint returns a disabled/configuration response rather than taking money.
- Paystack routing is limited to NGN/USD only when the Nigerian merchant account has the corresponding currency enabled. Other currencies are not currently enabled in code. Flutterwave remains a planned secondary provider, not a live integration.
- There is no live product checkout, order payment collection, split settlement, seller payout, subscription billing, refund or chargeback workflow.
- There are no published stores, active products or customer orders in the production database today. Marketplace payment launch also depends on real seller listings and a tested order/inventory workflow.

## Currency policy

UNI-CO should be multi-currency, but must not promise every currency in the world. A currency is offered at checkout only when an enabled provider supports that currency for the merchant's country, transaction type and settlement account.

- Store amounts as integer minor units (for example, kobo or cents) alongside the ISO 4217 code. Never use floating-point arithmetic as the source of truth for money.
- Save the customer's display currency separately from the order/payment currency.
- Before checkout, create a server-side price quote that records the exact amount, currency, FX rate, rate source, quote timestamp and expiry. Do not calculate the final charge in browser JavaScript.
- Show the final currency and amount before the customer confirms. Never silently change a customer's displayed currency or add undisclosed conversion fees.
- Use an authoritative FX-rate source and a short-lived quote. If the rate cannot be verified, pause checkout rather than guessing.
- Keep all merchant settlements and company revenue reconciled in their actual settlement currencies. A displayed conversion is not proof that the platform received that currency.

### Provider coverage for a Nigerian merchant

**Paystack** is a strong local-currency option. Its current Nigeria documentation lists NGN and USD as accepted pricing currencies for international payments. International payments require business activation and separate approval. Nigerian USD settlement requires a USD domiciliary account; otherwise, payments can settle in the local currency. The published Nigerian fees are 1.5% + NGN 100 for local transactions (with a cap) and 3.9% + NGN 100 for international NGN card payments; USD international payments are listed at 3.9%. Confirm current fees and eligibility in the merchant dashboard before launch.

**Flutterwave** is a wider-currency option. Its Nigeria pricing page advertises payments in 30+ currencies, local Nigerian collections at 2%, and international card collections at 4.8%; it says fees are subject to 7.5% VAT and international card transactions settle in local currency by default. Its support article publishes a list of supported card currencies, but actual availability depends on merchant country, payment method and account approval. Verify the precise currency and settlement route in the account before offering it at checkout.

Recommended routing:
1. Use Paystack for Nigerian NGN checkout when the merchant account is eligible.
2. Offer Flutterwave for additional currencies only when that currency is enabled for this Nigerian merchant account.
3. Keep the provider choice server-side and show customers only methods actually enabled for the transaction.
4. If neither provider supports the selected currency, offer a clearly labelled supported currency only after showing the converted total, or do not offer checkout for that currency. Never pretend it was accepted.

Official references:
- Paystack international payments and currency availability: https://support.paystack.com/en/articles/2130690
- Paystack pricing: https://paystack.com/pricing
- Paystack supported currencies: https://paystack.com/docs/v2/api/supported-currencies
- Flutterwave Nigeria pricing: https://www.flutterwave.com/ng/pricing
- Flutterwave accepted card currencies: https://www.flutterwave.com/ng/support/general/what-are-the-currencies-accepted-on-flutterwave
- Flutterwave split payments: https://developer.flutterwave.com/docs/split-payments

## UNI-CO tokens

Tokens should initially be treated as **non-cash, non-transferable platform credits**, not as money.

Allowed initial uses:
- optional seller promotion/visibility tools;
- optional premium design or analytics add-ons;
- other clearly described UNI-CO digital features.

Initial restrictions:
- tokens cannot pay independent sellers for physical products;
- tokens cannot be withdrawn, transferred to another user, or redeemed for cash;
- token balances are not represented as NGN, USD or a bank balance;
- purchased tokens must never be credited from a browser response, query parameter or customer-provided screenshot;
- publish the token pack, price, currency, number of credits, expiry/refund terms and purchase restrictions before payment.

If UNI-CO later wants tokens to pay merchants, be transferable, or be cashed out, stop and obtain specialist legal/compliance advice for every operating country first. That changes the regulatory and safeguarding model.

Token purchase flow:
1. The signed-in customer chooses a published token pack and a supported currency.
2. The server selects a price from the administrator-configured token-pack list; no browser-submitted price or token quantity is trusted.
3. The server stores a pending payment attempt with a unique reference. The database credit function locks that attempt and makes repeat settlements idempotent.
4. The server initializes the hosted provider checkout using a private secret.
5. The provider sends a signed webhook. The server validates the signature and independently verifies the transaction with the provider API.
6. A database transaction records the provider event exactly once and credits the published token amount to the user's wallet ledger.
7. The customer sees a receipt and the updated token balance only after the verified ledger update commits.
8. Duplicate webhooks, failed payments, abandoned checkouts and refunds must not create duplicate credits.

The wallet balance is a cached total; the ledger is the audit trail. Client-side code must never write balances or ledger rows.

## UNI-CO revenue model

Preserve the existing business decision: no default commission on ordinary marketplace sales.

Primary company revenue:
- optional Premium store subscriptions, with clear monthly and annual prices;
- optional feature/token packs for platform-only digital services;
- optional, clearly labelled promotional placements, sold only when inventory and performance measurement exist;
- future business integrations or enterprise store plans, quoted transparently.

Starter pricing configuration should remain editable by an authorised administrator. The previously discussed Premium-store range (about US$3.50–US$5+ equivalent per month depending on features) is a planning range, not a live published price. Local display prices should be calculated from an approved price list and shown in the customer's selected supported currency. Do not publish guessed exchange rates.

Do not count seller funds, refundable customer amounts, payment-provider settlement balances or unused token credits as company profit. Record gross revenue, provider fees, tax, refunds, chargebacks and net revenue separately.

## Marketplace order payments

- Calculate item totals, stock, delivery, tax and supported currency on the server immediately before checkout.
- The customer's final delivery share and seller's share must both be clear and accepted. The default proposal remains 50/50, configurable by agreement; do not silently charge one side 100%.
- Keep seller proceeds separate from UNI-CO subscription/token revenue.
- No default marketplace commission should be added. Provider fees, FX fees and tax must be shown and allocated transparently under the marketplace terms.
- Only consider provider subaccounts/split settlement after each seller is appropriately verified and the provider confirms marketplace eligibility. The provider documentation makes the platform responsible for merchant vetting and disputes/chargebacks.
- Payment success must be provider-verified; a redirect to a "success" page alone is not proof of payment.
- Implement idempotent webhooks, immutable transaction references, refunds, chargeback handling, reconciliation and audit logs before live collection.

## Secrets and launch gates

A legal business owner or authorised adult representative must complete provider onboarding, KYC, settlement-account verification and any required marketplace approvals. Do not bypass age, identity or business checks. Never send payment secrets, bank details, OTPs or identity documents in chat or commit them to GitHub.

Store provider secrets only in encrypted server-side environment variables or the platform's secret manager. Do not expose service-role credentials or payment secrets in browser code.

Do not enable live payments until all are true:
- the relevant merchant account is approved for the business type and countries;
- the currency and settlement route have been verified for the exact merchant account;
- secrets are configured in production only where required;
- hosted checkout works in provider test mode;
- signatures, server-side transaction verification and idempotency pass automated tests;
- successful, failed, expired, duplicate, refunded and disputed payment scenarios have been tested;
- ledger balances reconcile exactly with verified provider events;
- terms, privacy, refunds, tax and customer-support processes are published;
- the production order and inventory workflow is tested with real seller-owned catalogue data.

Until then, keep payment buttons disabled and state clearly that checkout is not yet available.
