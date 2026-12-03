---
name: scaffolding
description: "Scaffold a TypeScript web app with optional sign-in, a database, and other clients, then preview it locally."
---

# Scaffolding

For an existing non-Anhedral app, follow [Migration](../migration/SKILL.md). Check the destination for existing source and confirm the CLI version with `anhedral --version`. Preview `anhedral init <directory> --dry-run --json`, then apply the same options. `--catalog-pins --skip-install --no-git` generates offline. Default dependency resolution uses the registry. Init creates a blank Turborepo. Select clients and services using `anhedral stack list`. Use `anhedral add web` for TanStack Start SSR/server functions and editable shadcn components. For a web-only app with sign-in and persistent data, use `anhedral add web backend` to wire the web app to Hono, Better Auth and Drizzle on Neon PostgreSQL. Select other clients and services as needed. Use `anhedral init all my-app` to generate every client and service in one workspace. Preview it with `anhedral init all my-app --dry-run --json`.

Use `anhedral init my-app --target self-hosted` for a single Linux host. This target includes TanStack Start on Node, Hono, PostgreSQL in `data/postgres/` and SeaweedFS in `data/seaweedfs/`. Follow the generated README to configure secrets, migrate and start Docker Compose. The project owns its source and persistent data. Managed add/update recipes apply to the default target.

This plugin provides CLI instructions for hosts with a terminal and filesystem. Use the public catalog tool `get_stack_release` for published versions and artifact links. Use `get_stack_capability` with that version to see why an addition is used, or omit its name to discover the web quickstarts and available additions. Both tools work without sign-in. Install the matching released Anhedral CLI separately.

After selecting web, run `pnpm dev`. Observe its actual URL and validate browser behavior before reporting it working. Use upstream shadcn directly for additional default UI components, or choose another UI library. Use `anhedral stack list` to see available additions, `anhedral stack status` to inspect installed capabilities and `anhedral stack doctor` to check the workspace. Use `anhedral add mobile` for Expo.

When required, preview/apply `anhedral add backend` to compose Hono, Better Auth and Drizzle ORM on Neon Postgres together. Add `storage` for private storage or `payment` for subscriptions; `--with-dependencies` includes missing backend prerequisites. Preserve customized composition files. Configure private API environment values, deliberately review/apply local SQL with `pnpm db:migrate --local`, and explicitly enable selected auth methods after email/credential/policy setup. The generated web app uses OJ for development and builds; the Hono API uses Wrangler for local development. Follow the generated package scripts.

Hono owns privileged business/auth/database/storage work. Web server functions call scoped API bindings; never import another application's source or expose provider secrets in public variables. For subscriptions, follow [Billing](../billing/SKILL.md). Source generation never provisions, migrates, activates payments or deploys.

Keep historical generators, native/client recipes and protocol values as compatibility details. Do not advertise them as current options or restore retired auth/ship/provider-management commands. See ../../references/stack-additions.md, ../../references/stack-architecture.md and ../development/SKILL.md.

Use [Deployment](../deployment/SKILL.md) to choose a hosting destination and verify a release.
