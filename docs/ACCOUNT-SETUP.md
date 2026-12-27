# UNI-CO STORE — Account registration setup

This document describes the current passwordless email sign-in implementation and the provider settings still required before launch. It does not replace a real sign-in test.

## Implemented in the preview branch

- Email registration and sign-in use Supabase's one-time email link flow; users do not create or store a password in the UNI-CO interface.
- The same email form handles new-account creation and returning-user sign-in.
- Session refresh, sign-out and seller-session restoration are implemented.
- Social sign-in buttons are discovered from Supabase Auth settings and shown only when the provider is enabled.
- No OAuth provider is currently enabled in the connected Supabase project.
- The browser uses the public Supabase anon/publishable key. A service-role key must never be exposed to browser code.
- The auth callback uses the active deployment origin. That origin must be allowed by Supabase Auth URL configuration.

## Verified project configuration

- Vercel project: `uni-co-store`.
- Preview branch: `serverless-mumbai-runtime`.
- Supabase project: `uni-co-store`.
- Email provider setting: enabled.
- Phone and social providers: disabled.
- The Supabase public configuration endpoint responds successfully.
- The complete email-send → click-link → callback → authenticated seller-session journey has not yet been verified.

## Required owner-side configuration

These steps require the project owner's Supabase dashboard access; they cannot safely be completed by committing code.

1. In **Authentication → URL Configuration**, set the production Site URL to the canonical production domain.
2. Add the exact production callback URL and any intentionally used preview callback URLs to the Redirect URLs allow list. Avoid broad wildcard entries unless they are genuinely required.
3. Keep Email enabled. The UNI-CO frontend uses one-time email links; no password is required in the UNI-CO interface.
4. Configure reliable custom SMTP before public launch. Supabase's default email sender is rate-limited and is not intended for production traffic.
5. Enable a social provider only after its OAuth application is created and its client credentials and callback URL are configured directly in the provider and Supabase dashboards.
6. Never paste provider secrets, API keys, OTPs, or passwords into chat, source code, or browser JavaScript.
7. Test with a dedicated test mailbox before inviting customers or sellers.

## End-to-end test checklist

- A new email address can request a one-time sign-in link.
- A returning email address can request a one-time sign-in link.
- The link returns to the correct production or approved preview origin.
- The callback establishes a valid Supabase session.
- Session refresh works after the access token expires.
- The seller workspace loads only the signed-in user's stores and products.
- Signing out clears the local session.
- Unauthenticated users cannot access seller data or protected seller APIs.
- A social sign-in button appears only after its provider is genuinely enabled and has been tested.

## Current release status

Passwordless email UI and session-handling code are present. Email delivery and the complete callback journey are not yet verified. Social providers are disabled. The project must not be described as launch-ready until these tests pass and the remaining marketplace release gates in `SECURITY.md` are satisfied.
