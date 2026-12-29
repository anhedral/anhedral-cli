---
name: scaffolding
description: "Create and run a new Anhedral web, mobile, desktop or browser extension project with the published framework. Use for choosing a single project or workspace."
---

# Start an Anhedral project

## Start with the project boundary

Use this skill for a new directory. In an existing app, read the project's `AGENTS.md`, manifest, lockfile and configuration first. Use development for features or migration for upgrades. Keep existing source and local changes intact.

This plugin describes [anhedral 0.30.1](../../references/framework.json). It supplies instructions. Run the CLI on the developer's machine using Node.js 24.22.3 or newer and pnpm. Follow the project's pinned package manager.

## Create one app

Default to SQLite and the single project. Substitute a free directory for `my-app`. No provider account is required for local startup.

```sh
npx --yes anhedral@0.30.1 init my-app
cd my-app
pnpm check
pnpm dev
```

Use `init my-app --workspace` for a Turborepo workspace. To use Postgres or Neon, add `--database postgres` or `--database neon` at creation and pass `DATABASE_URL` through the process environment. For an operator-managed Docker installation choose Postgres and follow deployment.

Read the startup table and open the named localhost URL. Use `PORT=0` if a port is busy. Resolve the first missing setting or file error before retrying. Use `pnpm dev --studio` for the optional local inspector.

## Make the first edit

Follow the starter counter from `app/page.tsx` through `components/counter.tsx` to `components/ui/button.tsx`. The API loader and action live in `api/`. Keep one React router across all clients. Web, extension and desktop WebView use React DOM. iOS and Android use React Native.

In a workspace, put pages in `apps/clients/src/`, handlers in `apps/api/src/` and controls in `packages/ui/src/components/ui/`. Export controls through `@repo/ui`.

Run `pnpm routes` and `pnpm check`. Verify a real interaction in the requested client and report the exact local URL, client tested and outstanding prerequisites. [Project structure](https://anhedral.com/developers/workspace)
