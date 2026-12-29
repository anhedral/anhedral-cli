---
name: provider-plugins
description: "Configure typed environment settings, external providers and app-generated agent clients in Anhedral. Distinguish project MCP tools from this development plugin."
---

# Configure integrations

Read the [version record](../../references/framework.json), app manifest, declared providers and the project's generated guidance. Identify whether the user wants settings for a service, a client dependency or an agent integration.

## Provider configuration

Declare typed app settings in `anhedral.config.ts` or workspace `anhedral.json`. Keep values in `.env.local` for development. Only explicitly public settings may reach clients. Supply infrastructure variables such as `DATABASE_URL` and `ANHEDRAL_FILER_URL` in the server process. Verify configuration by name and presence without printing secrets. Restart the development service after process settings change.

For Google and GitHub sign-in, use `pnpm providers setup google github` to inspect callbacks and `pnpm providers check google github` to validate settings for the configured providers. Register callbacks in the intended provider account with approval. Test sign-in, denial and return to the correct local or hosted origin.

## Dependencies and agent tools

For components, inspect `pnpm exec anhedral add ui --list` and add source to `components/ui/`. For an external library install it in the importing package. Put browser-only code in `.web.tsx`, native modules behind Expo, server SDKs in server code. Public dependency assets require an explicit assets entry in the app config.

For application tools, expose only intended API operations to the chosen clients, enforce authorization in handlers and run `pnpm check`. Inspect the generated SDK, CLI and `.anhedral/agent.mjs` when enabled. Verify a read-only operation first using a test identity. This plugin provides instructions. Each application's MCP server, provider accounts and local tools have their own access controls. Never enable unrelated tools or request private credentials in chat.

[Client tools](https://anhedral.com/developers/clients/cli) · [Accounts](https://anhedral.com/developers/auth)
