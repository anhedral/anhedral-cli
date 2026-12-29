---
name: billing
description: "Implement or review Anhedral Stripe checkout, native store purchases and server-side subscription access. Use test credentials and explicit account boundaries."
---

# Implement payments

Read the project's [framework version](../../references/framework.json), public payment types, configured products, server handlers, migrations and provider settings. Ask which product and client require access only if the app does not establish them.

- Use Stripe on web and desktop and the supported store flow on iOS and Android. Keep provider secrets and webhook verification on the server. Use test or sandbox products during development.
- In a user-initiated action call `billing.purchase(productId)` from `anhedral` with a configured product identifier. Handle cancellation, errors and delayed confirmation. Keep the UI responsive while verification is pending.
- On every protected server operation read `entitlements(request)` from `anhedral/payments`. Enforce access for the signed-in account before reading private results. A client callback or cached flag cannot authorize a purchase.
- Verify account changes, duplicate delivery, successful and canceled checkout, restoration, expiration and refunds. For native purchases test the store integration on a supported signed build. Report any untested provider or device explicitly.

Run `pnpm check` and `pnpm exec anhedral build`. Keep live provider changes, charges and refunds outside a local test. [Payment guide](https://anhedral.com/developers/payments)
