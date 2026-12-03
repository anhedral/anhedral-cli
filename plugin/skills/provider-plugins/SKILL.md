---
name: provider-plugins
description: "Detect installed provider plugins and offer host-specific installation of missing official Cloudflare, Neon, Stripe and RevenueCat agent plugins or skills alongside Anhedral in Codex or Claude Code."
---

# Provider plugins

Run this check when the user asks about companion plugins or a provider task would benefit from one. Provider plugins are optional. Use the active agent host and workspace; the presence of both CLI binaries does not identify which host the user is using.

## Inspect the app and the host

1. Inspect the requested task, deployment destination, manifests and configuration. In an Anhedral workspace, use `anhedral stack status`. Match Cloudflare to direct Workers, R2 or Durable Object work; Neon to a selected Neon database; Stripe to web payments; and RevenueCat to native purchases or restores. An intended new integration counts even before its source is generated. A library name, generic PostgreSQL connection or unused example file alone is insufficient. A local UI change may need none.
2. In **Codex**, run `codex plugin list --json` for installed plugins. Use `codex plugin list --available --json` to resolve missing plugins and `codex plugin marketplace list --json` to check registered sources. In **Claude Code**, use `claude plugin list --json`, `claude plugin list --available --json` and `claude plugin marketplace list --json`, respectively. Check the active project's scope and the current session's available skills and tools.
3. Match the official provider and capabilities as well as the identifier. Some directory IDs are opaque, and a provider can appear under more than one marketplace. Treat an active equivalent as already available. If an installed plugin is disabled, suggest enabling it. If enabled but unloaded, suggest reloading the host. If tools need sign-in, report the connection step. Standalone skills can satisfy a guidance-only task. Never infer that an empty or failed inventory means every plugin is missing: check host-visible plugins or inspect the relevant marketplace separately. Report uncertainty if neither source can establish the state.

## Offer the smallest installation

Report the relevant providers already available, then offer **only** the confirmed missing ones with a reason and a ready-to-run command for this host. If none are missing, say so and continue. Listing a marketplace entry is evidence of availability, not installation. When the active catalog lists an official provider, prefer its exact qualified ID. Substitute it into `codex plugin add <id>@<marketplace>` or `claude plugin install <id>@<marketplace>` before presenting the command.

Use the [provider catalog and install commands](references/installation.md) to identify the official source and resolve the current host command.

Show the user the selected commands and ask whether to install the missing plugins unless they already requested installation. Run only the selected installs. Recheck installed and enabled status in the same host and scope after each install or partial failure; keep successful installs and retry only what remains missing. Verify skill/tool discovery after a reload or new session if needed. Account authorization is a separate step when provider tools require it. Never ask for provider credentials in chat.

Use Anhedral to inspect or generate project source and select its release workflow. Use the provider integration for its side of the same task. For example, inspect the generated `FILES` binding with Anhedral, then use Cloudflare tooling to verify the staging bucket it points to. For mobile subscriptions, read the entitlement expected by Hono, then use RevenueCat to inspect the offering and product mapping. If a companion plugin is unavailable, continue with the owner's established CLI, dashboard or infrastructure-as-code and say which provider state you could verify.
