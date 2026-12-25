# __APP_NAME__

A Turborepo workspace with a TanStack Start web application. Run `anhedral stack status` in this directory to see the installed clients and services.

## Run locally

Use the Node.js and pnpm versions declared in `package.json`. If you skipped installation during setup, run `pnpm install` first.

```sh
pnpm dev
```

This starts every installed service. Open http://localhost:3000. Edit `apps/web/src/routes/index.tsx` for the home page and `apps/web/src/routes/__root.tsx` for the shared layout. UI components live in `apps/web/src/components/ui`. You can use any UI library.

Each installed part also has its own command:

| Command | Runs |
| --- | --- |
| `pnpm dev` | Every installed service: web, API, database and file storage |
| `pnpm web` | The same services, then opens the browser |
| `pnpm api` | The API with its database and storage |
| `pnpm db` | The local PostgreSQL database alone |
| `pnpm storage` | Lists locally stored files |
| `pnpm ios`, `pnpm android`, `pnpm desktop` | The app, starting the API when it is not running |

The first run fills blank local settings in `apps/api/.dev.vars`. Values you set stay as they are. Local data is in `.anhedral/` and `apps/api/.wrangler/`.

## Check your changes

```sh
pnpm check       # Lint, typecheck, test, and build
pnpm audit:deps  # Audit installed dependencies
```

## Add services

Select services individually or use `add backend` for the API, database and authentication together.

```sh
pnpm dlx anhedral@latest add api db auth  # Hono, Drizzle ORM on Neon Postgres and Better Auth
pnpm dlx anhedral@latest add storage  # Private files on R2
pnpm dlx anhedral@latest add payment  # Stripe subscriptions
```

`pnpm dev` runs new projects against a local database with their migrations applied. After changing the schema or adding payment, run `pnpm db:generate`, review the SQL and restart `pnpm dev`. [Service setup](https://github.com/anhedral/anhedral-cli/blob/v__CLI_VERSION__/plugin/references/stack-additions.md#local-setup-and-validation)

## Update the stack

```sh
pnpm dlx anhedral@latest stack update --dry-run --human
```

Review the current and proposed dependency pins, lockfiles and source changes. Run the apply command printed by the preview, then run `pnpm install --frozen-lockfile` and `pnpm check`.
