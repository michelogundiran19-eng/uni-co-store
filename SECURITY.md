# Security and release status

UNI-CO STORE is currently a static frontend prototype. It is not yet a production marketplace.

## Safe-use notice
- Do not enter real payment-card, bank, password, identity-document, or other sensitive information into the current preview.
- Demo product names, prices, sellers, and interactions are illustrative.
- Cart and saved-item state are browser-side demo behavior only.
- No real accounts, orders, seller payouts, wallet balances, messaging, delivery tracking, refunds, or AI actions are connected.

## Production release gates
Before enabling real users or payments, implement and independently test:
1. Server-side authentication, authorization, account recovery, and session management.
2. A database with seller-scoped product ownership and explicit cross-store listing grants.
3. Server-authoritative inventory, pricing, order splitting, and idempotent checkout.
4. Payment-provider hosted checkout, signed webhook verification, reconciliation, and refunds.
5. A double-entry or otherwise auditable server-side ledger; no client-side balance writes.
6. Seller onboarding, payout eligibility, KYC/AML obligations, and country/provider restrictions.
7. Delivery quote/tracking integrations with verified service coverage.
8. Messaging privacy, abuse reporting, moderation, and retention controls.
9. AI tool permissions, user confirmation for consequential actions, audit logs, and prompt-injection defenses.
10. Privacy policy, terms, returns policy, cookie/data disclosures, support process, and applicable legal review.
11. Automated unit, integration, security, accessibility, and mobile-browser tests.
12. Production secrets management, backups, monitoring, incident response, and rollback procedures.

## Release rule
A feature must not be described as live until its real provider/backend integration is implemented and tested. Keep demo and live data visibly distinct.
