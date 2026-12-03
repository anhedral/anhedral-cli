# Provider plugins for Codex and Claude Code

| Provider | Use alongside Anhedral for | Official installation and discovery |
| --- | --- | --- |
| Cloudflare | Wrangler environment selection, Worker service bindings, private R2, Durable Objects and deployment diagnostics | [Cloudflare agent skills](https://github.com/cloudflare/skills) |
| Neon | Selecting a project, branch and database; checking pooled runtime and direct migration connections; staging database verification | [Neon agent skills](https://neon.com/docs/ai/agent-skills) |
| Stripe | Test products and prices, Checkout, webhook setup and subscription troubleshooting | [Stripe AI tools and plugin](https://github.com/stripe/ai) |
| RevenueCat | Store product mapping, entitlements, offerings, paywalls, sandbox purchases and restore diagnostics | [RevenueCat plugin guide](https://www.revenuecat.com/docs/tools/ai-toolkit/plugins) |

## Install the selected provider

| Provider | Codex terminal | Claude Code terminal | Official source to add only if needed |
| --- | --- | --- | --- |
| Cloudflare | `codex plugin add cloudflare@cloudflare` | `claude plugin install cloudflare@cloudflare` | `cloudflare/skills` |
| Neon | Use `codex plugin add` with the exact official Neon Postgres ID returned by the Codex catalog. For example, use `codex plugin add neon-postgres@openai-curated-remote` only when that entry is listed. | `claude plugin install neon-postgres@neon` | Claude Code: `neondatabase/agent-skills` |
| Stripe | `codex plugin add stripe@openai-curated` when listed, or use the official Stripe ID in the active catalog. | `claude plugin install stripe@claude-plugins-official` | Use the host's official directory. |
| RevenueCat | `codex plugin add revenuecat@RevenueCat` | `claude plugin install revenuecat` after verifying the RevenueCat marketplace entry; qualify the ID if ambiguous. | `RevenueCat/ai-toolkit` |

For a missing provider marketplace, prepend `codex plugin marketplace add <owner/repo>` or `claude plugin marketplace add <owner/repo>` using the official source above. Skip this step for a registered marketplace. Check the linked provider instructions if catalog IDs or commands differ. If no verified install route is available, offer the documented standalone skills or existing provider CLI, explicitly identified as such.
