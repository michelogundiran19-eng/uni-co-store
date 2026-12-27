# UNI-CO STORE — Engineering Team Roles

This file defines the responsibilities and boundaries of the tools supporting UNI-CO STORE. These are workflow roles, not independent AI accounts or people with production access.

## System of record and ownership

- **GitHub — Source control:** the canonical repository for website code, database migrations, documentation and reviewed changes. Changes must be committed with a clear message and reviewed before release.
- **Vercel — Website hosting and delivery:** builds and serves the production website from the connected GitHub repository. Preview deployments are for testing; production releases require verified checks.
- **Supabase — Data, authentication and access control:** owns marketplace database records, authentication and row-level security. It remains the source of truth for marketplace users and data.
- **Floot — Operations and QA console:** provides a separate engineering dashboard for tracking known blockers, test evidence, release readiness and follow-up work. It is not the marketplace backend and must not become a second source of truth.
- **GPT-6 — Engineering coordinator:** analyses requirements, reviews code and logs, proposes fixes, writes tests and coordinates work across the connected tools. It must report what was actually verified and must not claim a fix is live before deployment and testing.
- **BLACK OMEGA X — Coordination framework:** provides the user's requested checklist and specialist-role structure. It is a framework/prompt, not a separately connected model or an autonomous production service.

## Specialist responsibilities

1. **Product architect:** maintains requirements, priorities, acceptance criteria and scope.
2. **Frontend and UX engineer:** maintains responsive, accessible, lightweight storefront, seller and account experiences.
3. **Backend engineer:** maintains server-side APIs, validation, rate limits and safe business logic.
4. **Database and security engineer:** reviews migrations, row-level security, ownership, indexes, privacy and least privilege.
5. **AI engineer:** maintains UNI-CO AI provider configuration, prompt safety, timeouts, fallback behaviour and honest capability reporting.
6. **QA engineer:** tests syntax, navigation, authentication, catalogue, mobile layouts, error states and release regressions.
7. **DevOps/release engineer:** owns Vercel project configuration, previews, environment-variable hygiene, deployment checks, monitoring and rollback readiness.
8. **Operations lead:** tracks incidents, blockers, backups, support workflows and release checklist status.

## Collaboration and release rules

- Every change has one primary owner role, a clear reason and a testable acceptance criterion.
- Specialists may review one another's work, but no role may bypass authentication, row-level security, user consent or payment-provider controls.
- Keep Supabase as the only marketplace data source of truth. Do not copy customer, authentication or payment data into Floot.
- Never commit API keys, service-role keys, passwords, OTPs, tokens or private customer information.
- Never claim authentication, checkout, payments, wallet, delivery, messaging or AI is production-ready until the real integration has been configured and tested.
- Run the repository quality workflow on every push and pull request. Fix failures before release.
- Deploy through the connected Git-to-Vercel pipeline. Verify the exact commit, deployment state and smoke-test results before calling a release complete.
- If a deployment limit, provider configuration or missing secret blocks a release, report the blocker. Do not weaken security or switch providers silently to force a release.

## Current known constraints

- The latest source changes are deployed to the `serverless-mumbai-runtime` Vercel preview branch. Production has not been modified by this work.
- Supabase is ACTIVE_HEALTHY and the inspected marketplace tables have RLS enabled.
- Passwordless email-link UI is implemented, but email delivery and the full callback journey still need a real test mailbox and approved redirect configuration.
- Supabase Email is enabled; social providers are disabled until the project owner configures each provider's OAuth credentials and callback.
- UNI-CO AI uses the private Cloudflare Workers AI gateway. The AI model can respond in a direct provider test, but the full website-to-gateway journey still needs verification.
- Tavily keyless search is implemented as the free no-key path; live search from the deployed website still needs end-to-end verification.
- Checkout, payment processing, wallet purchases/spending, payouts, delivery booking/tracking, refunds and complete order management remain unfinished.
- The Supabase security advisor currently flags leaked-password protection as disabled. An authorized project administrator must review and enable the setting where applicable.
- Preview QA now includes repository syntax checks and live API smoke tests. Do not treat a cancelled or skipped workflow as a pass; inspect the latest completed run.
