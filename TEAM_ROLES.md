# UNI-CO STORE — Engineering Team Roles

This file defines the responsibilities and boundaries of the tools supporting UNI-CO STORE. These are workflow roles, not independent AI accounts or people with production access.

## System of record and ownership

- **GitHub — Source control:** the canonical repository for website code, database migrations, documentation and reviewed changes. Changes must be committed with a clear message and reviewed before release.
- **Vercel — Website hosting and delivery:** builds and serves the production website from the connected GitHub repository. Preview deployments are for testing; production releases require verified checks.
- **Supabase — Data, authentication and access control:** owns marketplace database records, authentication and row-level security. It remains the source of truth for marketplace users and data.
- **Floot — Operations and QA console:** provides a separate engineering dashboard for tracking known blockers, test evidence, release readiness and follow-up work. It is not the marketplace backend and must not become a second source of truth.
- **GPT-6 — Engineering coordinator:** analyses requirements, reviews code and logs, proposes fixes, writes tests and coordinates work across the connected tools. It must report what was actually verified and must not claim a fix is live before deployment and testing.
- **BLACK OMEGA X — Coordination framework:** provides the user's requested checklist and specialist-role structure. It is a framework/prompt, not a separately connected model or an autonomous production service.
- **TinyFish — Browser QA:** runs scoped, read-only browser journeys against accessible preview deployments. It must not create real accounts, submit real orders, or handle secrets during routine smoke tests.
- **Research and specialist plugins — Advisory support:** may investigate documentation, review architecture, and prepare recommendations. They do not become extra production runtimes or receive database credentials by default.
- **Cloudflare — Optional edge/security services:** used only where an existing, explicitly configured Cloudflare service is part of the architecture. Vercel remains the current website host; do not create a competing deployment path.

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
- Work follows one shared loop: requirement → code change in GitHub → automated quality gate → Vercel preview → read-only browser QA → security/data review → owner-approved release.
- Specialists share findings through the same pull request, issue, or project document. Avoid parallel implementations of the same feature and resolve conflicts before merging.
- Use the smallest set of tools that can complete a task. A plugin is not added merely to increase the number of tools involved.
- Specialists may review one another's work, but no role may bypass authentication, row-level security, user consent or payment-provider controls.
- Keep Supabase as the only marketplace data source of truth. Do not copy customer, authentication or payment data into Floot.
- Never commit API keys, service-role keys, passwords, OTPs, tokens or private customer information.
- Never claim authentication, checkout, payments, wallet, delivery, messaging or AI is production-ready until the real integration has been configured and tested.
- Run the repository quality workflow on every push and pull request. Fix failures before release.
- Deploy through the connected Git-to-Vercel pipeline. Verify the exact commit, deployment state and smoke-test results before calling a release complete.
- If a deployment limit, provider configuration or missing secret blocks a release, report the blocker. Do not weaken security or switch providers silently to force a release.
- Preview access protection must remain enabled unless the owner explicitly authorizes a safe, temporary test-access method. Never ask for passwords or bypass tokens in chat.
- Each integration must have a documented owner, data boundary, failure mode, and test evidence. Do not connect two projects by copying their database secrets.

## Current known constraints

- The Vercel project is connected to GitHub and has a READY production deployment, but the latest source changes may be ahead of the live deployment.
- A previous Vercel deployment API request hit the free-plan daily deployment limit. Do not retry deployment creation until the limit resets; use read-only checks in the meantime.
- Supabase email delivery needs reliable SMTP configuration; Google OAuth is not enabled until configured by an eligible project administrator.
- Gemini model answers require a server-side key configured in Vercel. Without it, fallback responses are not model-generated answers.
- Account centre, checkout, payment, delivery and some messaging flows still require implementation and end-to-end verification.
