# UNI-CO STORE — Google-only account setup

This document records the selected account experience and the remaining provider-side setup. The storefront uses one UNI-CO identity for shopping and selling.

## Selected account experience

- Google account sign-in only.
- No email/password form, email magic link, Facebook login or other social provider is offered in the UNI-CO interface.
- The browser checks Supabase Auth settings before enabling the Google sign-in button.
- The browser uses only the public Supabase publishable/anon key. A Supabase service-role key and Google client secret must never be sent to the browser.
- The canonical production site is `https://uni-co-store.vercel.app`.

## Verified application configuration

- Vercel project: `uni-co-store`.
- Production environment has `SUPABASE_URL` and `SUPABASE_ANON_KEY` configured.
- The production `/api/stores?config=1` endpoint returns the expected Supabase project URL.
- Supabase project `caiaqpeygshmxlmgaugo` is ACTIVE_HEALTHY.
- Google OAuth is not enabled in Supabase Auth. The app therefore keeps the Google button disabled and explains the blocker rather than pretending login works.

## Required owner-controlled Google setup

These actions require the authorised owner of the Google and Supabase projects. They cannot be completed by changing website code alone.

1. Create or select a Google Cloud project and configure its OAuth consent screen.
2. Create a Web application OAuth client.
3. In the Google client, add the exact callback URL displayed in the Supabase project's Google provider settings. It will be the Supabase Auth callback, not the UNI-CO website URL.
4. In Supabase Dashboard → Authentication → Providers → Google, enable Google and enter the Web client ID and client secret.
5. In Supabase Dashboard → Authentication → URL Configuration, set the Site URL to `https://uni-co-store.vercel.app` and add that exact production URL to the redirect allow list.
6. Save the settings, then verify the public Auth settings response reports `external.google: true`.
7. Test sign-in and account creation with an approved test Google account, including sign-out and session restoration.

Never put a Google client secret, Supabase service-role key, OTP or password in GitHub, frontend JavaScript or chat.

## Security and release checks

- Review Supabase Auth security settings and enable leaked-password protection where supported.
- Confirm production redirect URLs are exact and HTTPS.
- Verify the seller API enforces ownership through server-side session validation and database RLS.
- Test that a signed-in seller can only see and manage their own stores and products.
- Do not announce account access as operational until the real Google OAuth round trip succeeds.

## Current release status

The Google-only user interface is deployed. Google OAuth itself is not yet configured, and a full live sign-in test has not passed. Do not collect payment details or sensitive identity information until the production release gates in `SECURITY.md` are passed.
