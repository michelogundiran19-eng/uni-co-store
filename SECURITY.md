# Security and release status

UNI-CO STORE is a partially integrated marketplace application, not yet a production-ready commerce platform. Some catalogue, seller and store APIs are connected to Supabase; critical transaction and operational flows remain incomplete.

## Verified limitations

- Production catalogue and store-directory endpoints currently return no published stores or products.
- Seller authentication and store/product management code exist. Password-free email-link changes are proposed in PR #26 and require provider configuration and end-to-end mailbox testing before release.
- The cart is browser-local and is not an order or inventory reservation. Client-side price and stock values are display-only and must never be trusted for payment.
- Partner feed URLs are admin-configured, require an explicit hostname allowlist, reject redirects, block local/IP-style hosts, cap JSON responses at 2 MB and remain display/outbound-link only.
- No production checkout, payment collection, wallet ledger, seller payout, refund, shipment tracking, private messaging or live model-generated AI answer has been verified.
- The preview deployment is protected by Vercel SSO; a READY build does not mean a public customer journey has passed end-to-end testing.

## Safe-use notice

Do not enter real payment-card, bank, identity-document or other sensitive information into an unverified preview. Never share sign-in links, one-time codes, or account recovery secrets.

## Production release gates

Before opening the marketplace to real transactions, implement and independently test:

1. Authentication, authorization, account recovery, session management, abuse prevention and role separation.
2. Seller-scoped product ownership, store membership and explicit cross-store listing grants enforced by database policies.
3. Controlled image storage, file validation, access controls and moderation.
4. Server-authoritative inventory, price validation, order splitting, inventory reservation and idempotent checkout.
5. Hosted payment-provider checkout, signed webhook verification, reconciliation, refunds and dispute handling.
6. An auditable server-side ledger; no client-side balance or payout writes.
7. Seller onboarding, eligibility and any required business verification by the authorised account holder.
8. Delivery quotes/tracking integrations with verified service coverage and mutually accepted delivery-cost splits.
9. Messaging privacy, abuse reporting, moderation and retention controls.
10. AI tool permissions, confirmation for consequential actions, audit logs, rate limits and prompt-injection defenses.
11. Privacy policy, terms, returns policy, cookie/data disclosures, support process and applicable legal review.
12. Automated unit, integration, security, accessibility, browser and mobile tests.
13. Production secrets management, least privilege, backups, monitoring, incident response and rollback procedures.

## Release rule

A feature must not be described as live until its real provider/backend integration is implemented and tested. Keep demo, preview and production data visibly distinct. Never invent successful orders, payment events, balances, delivery statuses, ratings or partner approvals.
