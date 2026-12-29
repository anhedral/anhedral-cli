---
name: development
description: "Implement, debug or test an Anhedral feature across React, React Native, the API and generated clients. Includes routes, components, data, native devices and offline behavior."
---

# Develop an Anhedral app

Read `AGENTS.md`, package manifests, project configuration and the matching [release](../../references/framework.json). If the installed version differs, follow that version's public APIs or plan a migration first. Keep generated `.build/` and `.anhedral/` files out of edits.

## Follow one feature end to end

| Purpose | Single project | Workspace |
| --- | --- | --- |
| Shared page | `app/tasks/page.tsx` | `apps/clients/src/tasks/page.tsx` |
| Page loader | `api/tasks/loader.ts` | `apps/api/src/tasks/loader.ts` |
| HTTP endpoint at /api/tasks | `api/tasks/route.ts` | `apps/api/src/api/tasks/route.ts` |
| Reusable controls | `components/ui/` | `packages/ui/src/components/ui/` |
| Migrations | `db/migrations/` | `packages/db/migrations/` |

Read page data with `route("/tasks").useLoaderData()`. Keep account checks, input validation and SQL on the server. Use `user(request)` from `anhedral/auth`, `readMutationBody` from `anhedral/server` and parameterized queries scoped to that user. Append numbered migrations. Use `auth.request` for authenticated client requests.

Use `jobs.every` in `jobs.ts` and `defineJobs` for schedules and queues in the neighboring `tasks.server.ts` under the API root. Use `tasks/<name>.ts` for a server-only SQLite operator command. Include it in tsconfig. Never expose it through a public route.

## Build controls in the project

Import the starter Button from `@/components/ui/button` or `@repo/ui`. Edit `button.tsx` for the shared control and `button.web.tsx` for HTML. Keep route files in the router, feature components in `components/` and reusable primitives in `components/ui/`. Share props and use unsuffixed imports. Initialize browser APIs in effects because web components can render on the server.

```sh
pnpm exec anhedral add ui --list
pnpm exec anhedral add ui checkbox --dry-run
pnpm exec anhedral add ui checkbox
```

Inspect the plan first. The CLI adds source and dependencies and preserves existing files. For paired entries choose `--expo` with the initial add to include native sources. Check dependencies, native styles and permissions. A gallery Button imports from `@/components/ui/button/index` and has a separate API from the starter control. In 0.30.1, Page can override the gallery Button’s colors and padding. Check both themes and use the [web wrapper](https://anhedral.com/ui?component=Button#button-colors) when needed.

Add other packages to the owning project. Give a DOM-only dependency a `.web.tsx` implementation and a shared fallback.

Hermes is the default mobile renderer. Direct React Native core imports belong in client `.native.tsx` files. For native modules use the Expo renderer and rebuild. For offline native pages use an opt-in `offlineLoader` with `read({params, location})` and `write(data, {params, location})`. Cache only permitted data, isolate private data per session, and test a cold restart, reconnection and account change.

## Verify the result

Run `pnpm routes`, `pnpm check` and `pnpm exec anhedral build`. Regenerate selected SDK, CLI and MCP outputs by running the check. Use `pnpm exec anhedral test -- node --test` for SQLite tests against the disposable `SITE` and `TEST_APP`. Run the relevant client using `pnpm web`, `pnpm ios`, `pnpm android`, `pnpm desktop` or `pnpm extension`. Separate successful builds from exercised interactions in the report.

[Framework guide](https://anhedral.com/developers/framework) · [Component gallery](https://anhedral.com/ui)
