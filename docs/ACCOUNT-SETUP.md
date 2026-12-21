# UNI-CO STORE — Account registration setup

This document records the account setup for the existing UNI-CO STORE frontend and Supabase project. It does not replace provider-side configuration or a real signup test.

## Already present in the repository

- Seller workspace includes email/password registration and sign-in.
- Password recovery, confirmation resend, magic-link sign-in, sign-out and session refresh are implemented.
- OAuth buttons are discovered from Supabase Auth settings; a provider appears only when it is enabled.
- The browser uses the public Supabase publishable/anon key. No service-role key belongs in browser code.
- The frontend creates/uses the existing profile record through the existing database trigger and seller API flow.
- The frontend expects the canonical site URL: `https://uni-co-store.vercel.app`.

## Verified deployment configuration

- Vercel project: `uni-co-store`.
- The production environment has `SUPABASE_URL` and `SUPABASE_ANON_KEY` configured.
- The live public configuration endpoint reports Supabase as configured.
- The Supabase project URL matches the existing UNI-CO STORE database project.

## Required Supabase dashboard actions

These steps require the project owner's Supabase dashboard access; they cannot safely be completed by committing code.

1. In **Authentication → URL Configuration**, set the Site URL to `https://uni-co-store.vercel.app`.
2. Add `https://uni-co-store.vercel.app/**` to the Redirect URLs allow list. Add only specific preview URLs if preview OAuth is intentionally needed.
3. In **Authentication → Providers**, enable Email and keep email confirmation required.
4. Configure a reliable custom SMTP provider under **Authentication → SMTP Settings** before public launch. Supabase's default email service is rate-limited and is not intended for production traffic.
5. Enable Google only after configuring the Google OAuth client ID and client secret in Supabase. Use the callback URL shown by Supabase for the Google OAuth client. Do not put the Google client secret in GitHub or frontend code.
6. Save the settings and test with a dedicated test mailbox before inviting real users.

## Test checklist

- New email/password signup returns a confirmation-required state and sends an email.
- The confirmation link returns to the canonical UNI-CO STORE URL.
- An unconfirmed account cannot access the seller workspace.
- Confirmed account can sign in, refresh its session, load only its own seller data, and sign out.
- Password reset returns to the canonical URL and allows a new password.
- Google sign-in button appears only after Google is enabled; OAuth returns to the canonical URL.
- RLS prevents one seller from reading or changing another seller's private records.

## Current release status

The frontend auth flows and Vercel Supabase connection are present. This does **not** prove that email delivery, Google OAuth, or a complete signup/login journey is working. Provider dashboard configuration and an end-to-end test with a test mailbox are still required. Do not collect real payment or sensitive identity data until the remaining production release gates in `SECURITY.md` are passed.
