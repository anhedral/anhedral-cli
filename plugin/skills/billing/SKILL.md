---
name: billing
description: "Add and test paid access in Anhedral apps using Stripe web subscriptions, RevenueCat mobile purchases and restores, or both."
---

# Billing

Start with the product decision: which feature is paid, which clients sell it, and what a customer keeps when a subscription expires? Inspect the existing checkout, account IDs, entitlement rules, installed additions and hosting target. Use the existing billing integration where present. The CLI additions in these guides apply to supported default-target workspaces; for a custom or self-hosted API, inspect its runtime and implement the equivalent integration explicitly.

- [Web subscriptions with Stripe](references/stripe.md)
- [Mobile purchases with RevenueCat](references/revenuecat.md)

**One account across web and mobile.** Select the intended server access policy with `BILLING_PROVIDER` set to `stripe`, `revenuecat` or `either`. When either provider grants the same feature, test one account entitled only through Stripe, one only through RevenueCat and one through neither. Confirm expiry behavior and that signing into another account cannot inherit the previous account's access. Keep sandbox and production products, keys and webhook endpoints separate. Report the environment, entitlement and scenarios verified. Live pricing, store publication and real charges require the owner's release decision.

Use [Provider plugins](../provider-plugins/SKILL.md) for provider setup and the [capabilities reference](../../references/stack-additions.md) for generated integration details.
