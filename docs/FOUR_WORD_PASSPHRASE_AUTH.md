# UNI-CO four-word passphrase sign-in

Status: implementation specification; not active authentication and not a production login change.

## User experience

- Use a minimal, lightweight sign-in screen inspired by uBlock Origin's plain, uncluttered layout. Keep UNI-CO branding and clear labels; do not copy uBlock Origin artwork or imply an affiliation.
- No Google, Apple, Facebook, or other social provider is required.
- Account creation asks for a unique username and generates a four-word passphrase using a cryptographically secure random generator and a large, curated word list. Users may regenerate it before confirming.
- Show the passphrase once at account creation and ask the user to confirm it. Never send it to ChatGPT, analytics, logs, email, or client-side error reporting.
- Sign-in asks for username and the four words. Normalize case/spacing consistently, but do not silently alter words.
- “Remember this device” stores only a revocable, rotating session credential in a Secure, HttpOnly, SameSite cookie. It must never save the passphrase in localStorage, sessionStorage, or a readable cookie.
- Provide sign-out from this device and “sign out all devices”.

## Security requirements

1. Generate each of the four words with a cryptographically secure random number generator from a list of at least 7,776 equally likely words (about 51.7 bits of entropy). Do not use Math.random or predictable word selection.
2. Treat the passphrase as a credential, not a memorable profile sentence. Do not let users choose a common sentence as their secret.
3. Store only a password-hashing verifier: Argon2id with a unique random salt and current OWASP-recommended parameters. Never store plaintext or reversible encryption of the passphrase.
4. Apply per-account and per-IP adaptive rate limits, progressive delays, generic failure messages, abuse monitoring, and alerting. Avoid permanent lockouts that attackers can trigger against victims.
5. Use TLS everywhere; protect login endpoints against CSRF, credential stuffing, enumeration, replay, and automated guessing.
6. Create high-entropy, opaque server-side sessions. Set cookies Secure, HttpOnly, and SameSite; rotate session identifiers after authentication and privilege changes; expire and revoke sessions server-side.
7. Do not place session secrets in localStorage or expose service-role/database admin keys in browser code.
8. Provide one-time recovery codes generated with a cryptographically secure RNG. Show them once, store only hashed verifiers, and let users revoke/regenerate them. A recovery code is required because there is no email or social account recovery in this design.
9. Offer optional device passkeys (WebAuthn) as stronger phishing-resistant protection, without requiring Google or another social provider.
10. Keep UNI-CO marketplace permissions separate from identity. A valid account session does not automatically grant seller, store-owner, moderator, or admin privileges.

## Existing-account migration and compatibility

- UNI-CO currently has seller flows that use Supabase Auth access/refresh tokens and Supabase RLS. Do not remove or bypass that path by changing only the login form.
- OMEGA ID integration is currently a proposal in PR #14, not a completed, tested identity bridge. The OMEGA ID service must first support the passphrase credential securely and expose a documented server-verifiable session contract.
- Add an explicit, proof-of-control account-link flow between the new identity and existing Supabase Auth user. Never auto-link based only on matching usernames or email strings.
- Keep existing sign-in available until the bridge, account linking, ownership checks, RLS behavior, recovery, and rollback have passed automated tests.
- Do not merge the UNI-CO and OMEGA databases. Marketplace records and seller authorization remain in UNI-CO's database.

## Acceptance tests before production

- Create account, sign in, sign out, remembered-device session, session rotation, and all-device revocation.
- Wrong username/passphrase, malformed input, rate limiting, enumeration resistance, and abuse throttling.
- Recovery-code use exactly once; recovery-code rotation and revocation.
- Passphrase never appears in logs, analytics, URLs, browser storage, error reports, or network telemetry.
- Expired/revoked sessions cannot access seller APIs.
- Linked and unlinked accounts cannot cross-read or cross-write seller/store records.
- Existing sellers retain their store ownership and RLS protections through migration and rollback.
- Run unit, integration, RLS, security, accessibility, and mobile-browser tests before enabling production accounts.

## Release rule

This document does not change the live sign-in system. Do not describe four-word passphrase sign-in as available until the backend, migration, security tests, and deployment have all passed.
