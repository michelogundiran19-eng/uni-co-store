# UNI-CO ACCOUNT KEY — implementation specification

Status: design and engineering specification only. This document does not claim that five-word authentication is live.

## Product experience

Create a mobile-first account flow inspired by the supplied uBlockDNS reference, adapted to UNI-CO STORE's black-and-gold glass design.

- Registration fields: username, display name (optional), and a five-word account key.
- Provide a secure random five-word generator using a reviewed word list and a cryptographically secure random source.
- Allow users to enter their own five words only if the security implementation enforces strong entropy and clear warnings. Prefer generated keys as the default.
- Show the key only during creation. Include Copy and Save as File actions, a warning not to share it, and a five-word confirmation step.
- Login fields: username and all five key words. Provide show/hide controls and accessible labels.
- Keep the existing email/password sign-in available during migration. Do not silently convert, delete, or lock out existing users.
- One account can act as customer and seller. Role permissions are granted by trusted server-side logic, not by editable client metadata.
- Do not put account keys in URLs, analytics, logs, error reports, browser localStorage, or support messages.

## Authentication and security requirements

1. Do not implement account keys as a plaintext database password, reversible encryption, or a client-side-only check.
2. Use a trusted server-side authentication service. Derive a verifier with a memory-hard password KDF (Argon2id preferred; scrypt is an acceptable platform-supported alternative) with a unique random salt and reviewed parameters. Store only the verifier, salt, KDF version and parameters.
3. A five-word generated key must have adequate entropy from a cryptographically secure generator and an audited word list. Never use Math.random.
4. Username lookup must not reveal whether an account exists. Normalize usernames consistently and enforce uniqueness in the database.
5. Apply distributed rate limiting by account and IP, progressive delays, abuse monitoring, and generic login errors. Avoid lockout rules that attackers can use to deny service.
6. Use short-lived, revocable sessions in Secure, HttpOnly, SameSite cookies where the deployment architecture supports them. Protect state-changing requests against CSRF. Never store long-lived bearer tokens in localStorage.
7. Use TLS, strict input validation, output encoding, security headers, audit events without secrets, and least-privilege service credentials. Service-role keys must remain server-side.
8. Recovery cannot magically recreate a lost five-word secret. Offer a separately generated one-time recovery code or verified recovery method, hash recovery codes at rest, show them once, and require users to store them safely. Explain that loss of both key and recovery method can mean permanent loss.
9. A user-selected five-word phrase can be much weaker than a generated one. Do not present it as equally secure without entropy checks and throttling.
10. Complete threat modelling, security tests, rate-limit tests, session revocation tests, and independent review before production activation.

## Existing UNI-CO integration

The current marketplace database uses Supabase Auth user UUIDs as the identity referenced by profiles, stores, store_members, products, orders and related records. The current frontend in seller.js uses Supabase email/password and OAuth. The current public API exposes Supabase project URL and publishable/anon key only.

- Preserve existing auth.users UUIDs and all related marketplace records.
- Do not replace the current identity table or change foreign keys without a reviewed migration plan.
- Provide a staged, opt-in migration for existing users. Do not require users to disclose their old passwords or account keys.
- The account-key service must issue a trustworthy authenticated identity that can be mapped to the existing Supabase auth.users UUID before accessing marketplace data.
- Do not use a made-up email address as an identity shortcut unless a reviewed architecture proves compatibility, recovery, provider policy compliance, and session security.
- Do not disable email confirmation or change Supabase Auth project-wide settings without testing and an explicit rollout plan.
- Keep email/password and configured OAuth methods working during the transition.
- Do not deploy a custom auth implementation until required server-side secrets, hosting configuration, database schema, and monitoring are present.

## Required screens and states

- Create account: username, generate key, copy/save, confirm five words, acknowledge safe storage.
- Sign in: username, five word inputs, show/hide, submit, generic failure.
- Recovery: recovery-code or verified recovery flow; never reveal or email the old key.
- Session: account menu, profile, sign out, sign out all sessions.
- Legacy sign-in: existing email/password and enabled OAuth providers.
- Accessible loading, offline, rate-limited, invalid-input, service-unavailable and success states.

## Acceptance criteria

- No key or verifier appears in frontend source, browser storage, logs, analytics or URLs.
- A generated key is produced with a cryptographically secure random source.
- Five-word confirmation checks the exact normalized words in order.
- Login requests are server-verified and rate-limited.
- Existing users retain access and all marketplace data remains attached to the same identity.
- Recovery and session revocation are tested.
- Mobile layout works at 320px width and with keyboard/screen-reader navigation.
- No "live", "secure", or "production-ready" claim is made until deployment and end-to-end tests pass.
