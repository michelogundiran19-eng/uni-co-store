# UNI-CO STORE — Airtable operations layer

Airtable is an optional operations console, not the system of record for identity, payments, inventory, or orders. The production database remains authoritative. Do not store passwords, session tokens, payment-card data, bank credentials, or government identity numbers in Airtable.

## Base
Create a base named `UNI-CO STORE CONTROL`.

## Tables and fields

### Products
- Product ID (single line text; unique external ID)
- Product name (single line text)
- Seller ID (single line text)
- Store ID (single line text)
- Category (single select)
- Description (long text)
- Price (currency)
- Currency (single select)
- Stock status (single select: draft, active, out_of_stock, archived)
- Published (checkbox)
- Source (single select: UNI-CO, authorized partner)
- Database updated at (date/time)

### Sellers
- Seller ID (single line text; unique external ID)
- Store name (single line text)
- Public contact email (email; only if seller consents)
- Country (single select)
- Seller status (single select: pending, active, suspended)
- Store URL (URL)

### Customers
- Customer ID (single line text; unique external ID)
- Display name (single line text)
- Contact email (email; only with consent and operational need)
- Country (single select)
- Account status (single select)
- Do not add passwords, auth tokens, or sensitive identity data.

### Orders
- Order ID (single line text; unique external ID)
- Customer ID (single line text)
- Seller ID (single line text)
- Order status (single select: pending, accepted, processing, shipped, delivered, cancelled, refunded)
- Total amount (currency)
- Currency (single select)
- Created at (date/time)
- Payment status (single select: pending, paid, failed, refunded)
- Store only provider references and non-sensitive status; never card or bank credentials.

### Delivery
- Delivery ID (single line text; unique external ID)
- Order ID (single line text)
- Delivery provider (single line text)
- Delivery status (single select)
- Buyer share (percent)
- Seller share (percent)
- Agreed by buyer (checkbox)
- Agreed by seller (checkbox)
- Tracking URL (URL)
- Delivery cost (currency)
- Currency (single select)

### Support Tickets
- Ticket ID (single line text; unique external ID)
- Customer ID (single line text)
- Order ID (single line text)
- Subject (single line text)
- Description (long text; avoid sensitive personal data)
- Priority (single select: low, normal, high, urgent)
- Status (single select: open, in_progress, waiting, resolved, closed)
- Created at (date/time)

### Marketing
- Campaign ID (single line text; unique external ID)
- Channel (single select: Instagram, TikTok, YouTube, other)
- Campaign name (single line text)
- Status (single select: idea, planned, active, paused, complete)
- Landing page (URL)
- Start date (date)
- Notes (long text)

### Project Tasks
- Task ID (single line text; unique external ID)
- Task name (single line text)
- Area (single select: website, backend, security, marketing, operations)
- Status (single select: backlog, in_progress, blocked, done)
- Priority (single select: low, normal, high, critical)
- Owner (single line text)
- Due date (date)
- Notes (long text)

## Integration contract
1. Create an Airtable Personal Access Token yourself. Grant only `data.records:read`, `data.records:write`, and `schema.bases:read`; restrict it to this base.
2. Store the token as a Vercel encrypted environment variable named `AIRTABLE_TOKEN`; never commit it to Git or send it in chat.
3. Store the base ID as `AIRTABLE_BASE_ID` in Vercel.
4. All Airtable requests must run server-side. Never expose the token in browser JavaScript.
5. Synchronize only operational summaries from the authoritative database. Use stable IDs and idempotent upserts to avoid duplicate records.
6. Treat Airtable outages as non-blocking for checkout and core marketplace operations. Queue/retry sync events; never make Airtable the payment or inventory authority.
7. Before production use, test access controls, rate limits, retries, deletion/retention behavior, and ensure customer consent/legal basis for any personal data synced.

## Important
Creating this base and adding the Vercel variables are account-owner actions. The integration is not live until the base exists, the token and base ID are configured, server-side sync code is deployed, and end-to-end tests pass.
