# UNI-CO AI Bridge — Safe Implementation Plan

## Purpose

Provide an optional collaboration workspace inside UNI-CO STORE where the project owner can submit a task to two separately configured AI providers, review their responses side by side, and manually choose what to keep. This is not a merger of ChatGPT and Claude and does not grant either provider access to the user's private ChatGPT/Claude conversations.

## Important provider boundary

- ChatGPT in this conversation cannot send a private message to Claude or invoke the user's Claude account.
- An application bridge can call the OpenAI API and Anthropic API separately, using API credentials configured by an authorised project administrator.
- API calls are separate from ChatGPT and Claude subscriptions. API billing/quotas are provider-specific and may incur charges.
- Do not enable paid provider calls by default. Do not ask a minor to create paid API accounts or enter payment details; an authorised adult/project administrator must approve provider accounts, billing, and credentials.
- Until both provider credentials are configured and tested, show the bridge as "Not connected" and do not claim that either model has replied.

## First release scope

1. Private admin-only page/panel named "UNI-CO AI Bridge".
2. A single task composer with explicit submit action.
3. A provider selector: OpenAI, Anthropic, or both. Default to neither until configured.
4. When both are selected, send the same user-approved task to both providers independently and display responses in separate panels.
5. Include a comparison/review step. Never auto-merge model output, execute generated code, publish content, merge pull requests, or deploy.
6. Store task history only if the user explicitly enables it. Provide a clear delete-history action.
7. Do not include store customer records, account credentials, checkout/payment data, private seller messages, personal identity data, or secrets in prompts.
8. Rate-limit requests, set input/output size limits, apply timeouts, handle provider errors independently, and avoid logging prompts or responses by default.
9. Protect endpoints with the existing verified admin authorization mechanism. Do not rely on hiding a frontend button.
10. Keep all provider keys server-side in encrypted deployment environment variables. Never place keys in HTML, browser JavaScript, local storage, or Git.

## Suggested server configuration

- ANTHROPIC_API_KEY — optional, supplied directly by an authorised administrator in the hosting provider's encrypted environment settings.
- OPENAI_API_KEY — optional, supplied directly by an authorised administrator in the hosting provider's encrypted environment settings.
- UNICO_AI_BRIDGE_ENABLED=false — remains false until access control, usage limits, and provider tests pass.
- UNICO_AI_BRIDGE_ALLOW_BOTH=false — remains false until an administrator explicitly approves dual-provider requests.
- Model IDs must be selected from each provider's currently supported model catalogue and documented; do not hard-code speculative model IDs.

No secrets belong in this repository. Never ask the user to paste API keys into chat or commit them to GitHub.

## Implementation sequence

### Phase 1 — inspect and design
- Inspect existing api/ai-answer.js, admin authorization, frontend routing, and deployment configuration.
- Reuse the existing provider conventions where safe; do not replace the current UNI-CO AI answer endpoint.
- Add an admin-only bridge endpoint and isolated UI.
- Keep bridge history off by default.

### Phase 2 — secure provider adapters
- Add separate OpenAI and Anthropic server-side adapters.
- Validate request schema and reject oversized/empty prompts.
- Apply per-admin rate limits and conservative output limits.
- Use independent timeout/error handling so one provider failure does not hide the other result.
- Never expose provider error payloads that may contain secrets.
- Avoid prompt logging and redact operational diagnostics.

### Phase 3 — verification
- Unit-test input validation, authorization denial, provider selection, timeouts, partial failures, and disabled-by-default behavior.
- Test with mocked providers before using real credentials.
- Test real provider calls only after an authorised administrator configures credentials and approves any associated costs.
- Verify that existing customer sign-in, seller APIs, cart, and catalogue remain unaffected.

### Phase 4 — release
- Open a pull request with a clear test report.
- Deploy to preview only after review.
- Do not enable production or paid provider usage without explicit approval from the project owner and authorised administrator.

## Definition of done

- Unauthenticated/non-admin users cannot access bridge endpoints or UI data.
- No API key appears in client bundles, network responses, logs, or Git history.
- OpenAI and Anthropic responses are clearly labelled as separate provider outputs.
- Both-provider mode makes two distinct provider requests only after explicit selection.
- Partial provider failures are shown accurately.
- No generated output is executed, auto-merged, or deployed.
- Bridge disabled state is safe and understandable.
- Existing store auth and data tests continue to pass.
