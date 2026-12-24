# UNI-CO STORE — Shared engineering collaboration plan

Status: active working agreement for development and preview validation. This document does not grant any tool new permissions, create independent AI agents, or authorize production deployment.

## Shared workflow

1. **Product and architecture** — GPT-6 translates the owner's request into acceptance criteria and checks existing project decisions before implementation.
2. **Implementation** — code changes are made in the existing GitHub repository on a dedicated branch. One feature has one primary implementation to prevent conflicting versions.
3. **Automated review** — GitHub Actions runs the repository quality gate. Failures must be fixed before a change is considered ready.
4. **Preview** — Vercel builds the exact Git commit as a preview. The live production site is not changed by preview work.
5. **Browser QA** — TinyFish may perform read-only journeys on an accessible preview. If Vercel Deployment Protection blocks access, report that limitation; do not disable protection or request credentials in chat.
6. **Data and security review** — Supabase schema, RLS, authentication, and ownership are reviewed before any migration or write. No production migration is applied without explicit approval.
7. **Release** — the owner approves production changes. Confirm the exact commit, checks, deployment, and smoke-test evidence before calling the release complete.

## Connected systems and boundaries

| System | Primary responsibility | Must not do |
|---|---|---|
| GitHub | Source code, migrations, reviews, change history | Store secrets or private user data |
| Vercel | Preview and production hosting, server-side environment configuration | Receive secrets through chat or expose them in browser code |
| Supabase | Marketplace identity, records, RLS and database | Become a shared database for unrelated projects |
| TinyFish | Scoped read-only browser QA | Create real accounts/orders or bypass access controls |
| Sprites | Isolated development workspace, repository checkout, reproducible local checks and temporary preview services | Receive production secrets, deploy production, or modify Supabase production data without a reviewed change and explicit authorization |
| Cloudflare | Existing edge services only when explicitly configured | Become a second hosting/database source of truth by accident |
| Research/specialist plugins | Documentation research and advisory review | Independently deploy or mutate production |

## Sprites development workspace

A dedicated development Sprite named `uni-co-store-dev` has been created in the connected `michel-ogundiran` organization. The UNI-CO STORE GitHub repository was cloned into its private workspace under `~/work/uni-co-store`, and the current account-key branch was fetched for isolated work. The workspace has Node.js available and all repository JavaScript files passed `node --check` during the initial inspection. No production secrets or Supabase credentials were added to the Sprite.

The Sprite is an engineering workspace, not a customer-facing login provider. Do not embed Sprite credentials, organization tokens, private service URLs, or admin controls into the public storefront. If a developer-agent connection is later exposed in an admin area, it must use a server-side OAuth/authorization flow, scoped permissions, explicit revocation, and audit logs. It must never expose a Sprite shell or arbitrary command execution to shoppers or ordinary sellers.

Other available plugins (design, app builders, analytics, productivity) are not automatically part of the production stack. Add one only when a concrete requirement benefits from it and the owner authorizes the required connection.

## UNI-CO account work: shared dependencies

- PR #24 contains the account-key screen preview.
- PR #16 documents the requested four-word username/passphrase design and security requirements: cryptographic generation, Argon2id verifier storage, rate limits, secure revocable sessions, one-time recovery codes, and compatibility with existing seller authorization.
- PR #14 documents the OMEGA ID integration architecture.
- PR #15 contains a server-only OMEGA ID account-link schema foundation, but it is not applied to the live database.
- These are related stages, not proof that account-key authentication or OMEGA ID sign-in is operational.
- The account UI must remain clearly marked as preview-only until the server-side credential service, account linking, session handling, recovery, rate limits, and cross-account authorization tests pass.
- Existing Supabase Auth seller sessions and marketplace ownership must remain functional during migration.

## Reporting standard

Every progress report must separate:
- **Implemented:** source code exists on a branch.
- **Built:** the exact commit has a successful preview deployment.
- **Tested:** the stated journey was actually exercised and passed.
- **Live:** the owner-approved production deployment is complete.

Never use one status as a substitute for another.
