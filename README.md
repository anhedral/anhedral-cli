# Anhedral

Build web, mobile, desktop and browser extension clients with one React router and a typed API. [Anhedral 0.30.1](https://www.npmjs.com/package/anhedral/v/0.30.1) includes the framework, CLI and two starters. Generated applications are editable source.

## Create a project

Use Node.js 24.22.3 or newer and pnpm. Start with an empty directory name.

```sh
npx --yes anhedral@0.30.1 init my-app
cd my-app
pnpm check
pnpm dev
```

Open the local URL printed by the CLI. The counter uses SQLite and runs without a provider account. Try `pnpm dev --studio` for local database, storage, request and route inspection.

Use `init my-app --workspace` for Turborepo. Both layouts share the same page across clients.

| Edit | Single project | Workspace |
| --- | --- | --- |
| Home screen | `app/page.tsx` | `apps/clients/src/page.tsx` |
| Read and write data | `api/loader.ts` and `api/action.ts` | `apps/api/src/loader.ts` and `apps/api/src/action.ts` |
| Reusable controls | `components/ui/` | `packages/ui/src/components/ui/` |

Follow the counter to the starter Button. Import it from `@/components/ui/button` or the workspace’s `@repo/ui`. Edit `button.tsx` for the shared control and `button.web.tsx` for its HTML. The web, extension and default desktop clients use React DOM. iOS and Android use React Native. Add editable source and dependencies from the gallery with the project CLI.

```sh
pnpm exec anhedral add ui --list
pnpm exec anhedral add ui checkbox --dry-run
pnpm exec anhedral add ui checkbox
```

For Docker Compose with Postgres and SeaweedFS, create a project with `--database postgres`, then run `pnpm host`. Follow the generated instructions to configure and start the services. [Framework guides](https://anhedral.com/developers) · [Self-hosting](https://anhedral.com/developers/self-hosting)

## Update an existing framework app

In a compatible 0.30 project, preview the proposed changes. Review compatibility, your changes and the lockfile before applying.

```sh
npx --yes anhedral@0.30.1 update --version 0.30.1
npx --yes anhedral@0.30.1 update --version 0.30.1 --apply
pnpm check
pnpm exec anhedral build
```

For an older Stack project, keep its original toolchain and lockfile. Create a sibling project and migrate one tested feature at a time. Plan any data or provider changes separately.

## Use the agent plugin

The plugin supplies six skills for Codex and Claude Code. Install the CLI separately or use the commands above. Check that the installed plugin version matches your project before using it.

### Codex

```sh
codex plugin marketplace add https://github.com/anhedral/anhedral-cli.git
codex plugin add anhedral@anhedral
```

### Claude Code

```sh
claude plugin marketplace add anhedral/anhedral-cli
claude plugin install anhedral@anhedral
```

[Plugin updates](#updating-existing-source) · [Release verification](#runtime-verification) · [Contributing](https://github.com/anhedral/anhedral-cli/blob/main/.github/CONTRIBUTING.md)

<details>
<summary>Historical Stack generator (0.28 source checkout only)</summary>

The following commands describe the unpublished generator in this repository. Use the instructions above for new projects. Keep published Stack apps on their original CLI release and local builds on their original archive.

Start with a blank pnpm/Turborepo workspace and add the clients and services your app needs. Generated applications are editable source.

<a href="https://anhedral-cli-downloads.anhedral.workers.dev/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://anhedral-cli-downloads.anhedral.workers.dev/dark.svg">
    <img src="https://anhedral-cli-downloads.anhedral.workers.dev/light.svg" alt="Cumulative npm downloads for the Anhedral CLI since April 2026. Explore daily totals." width="800">
  </picture>
</a>

**Breaking change in 0.28.0** — Use `init`, `add` and `stack` for local project source. Platform commands, the handoff executable and the deployment export have been removed. Manage hosting and releases separately. Existing deployment files are preserved.

## Anhedral Stack

<!-- Logos from https://anhedral.com/developers#stack -->
<table>
  <tr><th>Icon</th><th align="left">Tool</th><th align="left">Purpose</th></tr>
  <tr><th colspan="3" align="left">Workspace</th></tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/pnpm.webp" alt="" width="22" height="22" align="middle"><br><img src="docs/assets/stack/turborepo.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>pnpm + Turborepo</strong></td>
    <td>Manage packages and run tasks</td>
  </tr>
  <tr><th colspan="3" align="left">Applications</th></tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/tanstack-start.webp" alt="" width="22" height="22" align="middle"><br><img src="docs/assets/stack/shadcn.svg" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>TanStack Start + shadcn/ui</strong></td>
    <td>Web app and editable UI</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/expo.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Expo</strong></td>
    <td>iOS and Android apps</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/electron.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Electron</strong></td>
    <td>Desktop app</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/wxt.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>WXT</strong></td>
    <td>Browser extension</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/nodejs.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Commander on Node.js</strong></td>
    <td>CLI</td>
  </tr>
  <tr><th colspan="3" align="left">Shared UI</th></tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/anhedral.svg" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Anhedral UI</strong></td>
    <td>Cross-platform UI library</td>
  </tr>
  <tr><th colspan="3" align="left">API and data model</th></tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/hono.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Hono</strong></td>
    <td>HTTP API and data access</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/better-auth.svg" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Better Auth</strong></td>
    <td>Accounts, sessions and sign-in</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/drizzle.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Drizzle ORM</strong></td>
    <td>Tables, relations and SQL migrations</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/anhedral.svg" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Bucket</strong></td>
    <td>Drizzle tables and typed file paths in one <code>schema.ts</code></td>
  </tr>
  <tr><th colspan="3" align="left">Cloudflare stack</th></tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/cloudflare.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Cloudflare Workers</strong></td>
    <td>Hosts the web app and API</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/neon.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Neon PostgreSQL</strong></td>
    <td>Relational database</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/cloudflare.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Cloudflare R2</strong></td>
    <td>Private object storage</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/cloudflare.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Durable Objects</strong></td>
    <td>Optional live account sync</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/cloudflare.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Cloudflare RealtimeKit</strong></td>
    <td>Optional web and mobile calls</td>
  </tr>
  <tr><th colspan="3" align="left">Payments</th></tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/stripe.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Stripe</strong></td>
    <td>Optional checkout, billing and access plans</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/revenuecat.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>RevenueCat</strong></td>
    <td>Optional mobile purchases and restores</td>
  </tr>
  <tr><th colspan="3" align="left">Self-hosted stack</th></tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/docker.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Docker Compose</strong></td>
    <td>Five services on one Linux host</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/caddy.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Caddy</strong></td>
    <td>Routes pages to the web app and <code>/api</code> to Hono</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/tanstack-start.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>TanStack Start</strong></td>
    <td>Web service on Node.js</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/hono.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>Hono</strong></td>
    <td>API service with Better Auth and Drizzle</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/postgresql.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>PostgreSQL</strong></td>
    <td>Relational database</td>
  </tr>
  <tr>
    <td align="center" valign="middle" width="50"><img src="docs/assets/stack/seaweedfs.webp" alt="" width="22" height="22" align="middle"></td>
    <td valign="middle"><strong>SeaweedFS</strong></td>
    <td>Private files via HTTP Filer</td>
  </tr>
</table>

On Cloudflare, Durable Objects sync over WebSockets. Run `anhedral add rtc` to enable RealtimeKit calls. Stripe supports checkout, subscriptions and entitlements.

On a self-hosted installation, PostgreSQL stores data in `data/postgres/` and SeaweedFS stores files in `data/seaweedfs/`.

[View the stack on the Developers page](https://anhedral.com/developers#stack).

### CLI guide

Create a workspace, add clients and services, and look up commands.

[Read the CLI guide](https://anhedral.com/developers/cli)

## Build a project

```sh
anhedral init my-app
cd my-app
anhedral add web api db auth
anhedral add mobile desktop web-extension
anhedral add storage client-sync
anhedral stack doctor
```

Add clients before or after the backend. Once both sides are present, the CLI wires them together. Signed-in clients subscribe to the same account’s events. After a successful mutation, Hono can notify the account’s Durable Object. Connected clients update immediately and refetch current state when they reconnect.

Use `add cli` for a TypeScript Commander executable, `add payment` for Stripe, `add in-app-purchases` for RevenueCat, or `add rtc` for RealtimeKit calls. To generate everything at once, run `anhedral init all my-app`. Preview either path with `--dry-run --json`.

Use `anhedral init my-app --target self-hosted` for a single Linux host. This target includes TanStack Start on Node, Hono, PostgreSQL in `data/postgres/` and SeaweedFS in `data/seaweedfs/`. Follow the generated README to configure secrets, migrate and start Docker Compose. The project owns its source and persistent data. Managed add/update recipes apply to the default target.

Browse the [self-hosted Docker Compose project](https://github.com/anhedral/anhedral-cli/tree/2531997b397a92c2d56a988d270c013cb0356eca/examples/self-hosted), the [full managed workspace](https://github.com/anhedral/anhedral-cli/tree/2531997b397a92c2d56a988d270c013cb0356eca/examples/05-init-all), or the [managed progression](https://github.com/anhedral/anhedral-cli/tree/2531997b397a92c2d56a988d270c013cb0356eca/examples/progression) from blank init through all 13 individual additions. For each command’s prerequisites, integrations and official documentation, see the [stack guide](https://github.com/anhedral/anhedral-cli/blob/main/assets/stack-guides/stack-additions.md). Browse the [historical examples](https://github.com/anhedral/anhedral-cli/tree/2531997b397a92c2d56a988d270c013cb0356eca/examples).

Init and add resolve compatible stable dependencies at generation time and write exact pins. Use `--catalog-pins` to reproduce the catalog baseline.

For an existing project, run `anhedral stack update --dry-run --human` to compare installed stack pins with the proposed versions. The printed apply command updates the manifests and lockfiles together. [Updating an existing app](https://github.com/anhedral/anhedral-cli/blob/main/assets/stack-guides/stack-additions.md#updating-an-existing-app)

Upgrading from 0.22.1? Replace `add r2` with `add storage` and `add stripe` with `add payment`. Existing projects keep their R2 and Stripe configuration.

### Command reference

Use the original pinned Stack CLI for this project. Run `pnpm exec anhedral help <command>` for its arguments.

| Task | Commands |
| --- | --- |
| Generate source | `init`, `add` |
| Inspect or update the stack | `stack list`, `stack status`, `stack doctor`, `stack update` |
| Get help and shell completions | `help`, `--version`, `completion bash`, `completion zsh` |

Use the matching historical CLI directly. [Stack reference](https://github.com/anhedral/anhedral-cli/blob/main/assets/stack-guides/stack-architecture.md)

Apache-2.0. Retain the included third-party notices when distributing generated source.

## Self-hosted Anhedral app

Install Docker with Compose, Node.js 24 and pnpm. If you skipped dependency installation, run `pnpm install` to create the lockfile before building.

1. Create the local configuration with `cp .env.example .env`. Set POSTGRES_PASSWORD and BETTER_AUTH_SECRET to separate values generated with `openssl rand -hex 32`. Use hex for the database password because Compose includes it in the connection URL.
2. To allow local accounts, enable emailPassword in `apps/api/src/auth-features.ts`.
3. Run `docker compose build`. Review the SQL in `packages/db/drizzle`, then run `pnpm db:migrate` to apply it explicitly.
4. Run `docker compose up -d`. Open http://localhost:8080 for the app. Use /sign-in for accounts and /storage for private files.

PostgreSQL stores its database in `data/postgres/`. Inspect tables with `docker compose exec postgres psql -U app`. SeaweedFS stores file contents and directory metadata in `data/seaweedfs/`. Browse files through the local admin Filer at http://localhost:8888. Keep its unrestricted admin port on loopback.

Set PUBLIC_APP_URL to the public HTTPS origin when configuring a TLS reverse proxy. APP_BIND and APP_PORT control where Caddy listens on the host. Keep credentials and data out of source control. Preserve both data directories: deleting them removes the database and uploaded files. For a consistent cold backup, stop all services, copy the project including .env and both data directories with permissions preserved, then restart. Restore with the same PostgreSQL major version.

## Anhedral CLI workflow
Use `anhedral add ui` to set up React UI SDK and Expo Uniwind in the apps that exist. Use `anhedral add ui button` to install editable Button source. See the [UI setup guide](https://github.com/anhedral/anhedral-cli/blob/main/plugin/references/web-ui.md#anhedral-ui-setup).


Use `anhedral init my-app --target self-hosted` for a single Linux host. This target includes TanStack Start on Node, Hono, PostgreSQL in `data/postgres/` and SeaweedFS in `data/seaweedfs/`. Follow the generated README to configure secrets, migrate and start Docker Compose. The project owns its source and persistent data. Managed add/update recipes apply to the default target.

The CLI generates the Anhedral Stack with a blank Turborepo and independent client, API and service additions. Local source generation works without a Platform account.

1. Preview an empty destination with `anhedral init my-app --dry-run --json`, then
   run `anhedral init my-app`. Select the first app with `anhedral add web`, for example.
2. Check `anhedral stack status`. The web addition includes a README and agent instructions.
   Service additions include the relevant environment examples and Wrangler configuration.
3. Preview and add [capabilities](https://github.com/anhedral/anhedral-cli/blob/main/assets/stack-guides/stack-additions.md) as needed. Configure selected
   providers/auth methods, apply reviewed migrations and validate actual runtime
   behavior before deployment. Source installation is not provider activation.
4. Choose or extend [web UI](https://github.com/anhedral/anhedral-cli/blob/main/assets/stack-guides/web-ui.md), implement features and run consumer checks.

## Source ownership

`src/composition/` owns
progressive source additions and updates. Foundation generation lives in
`src/scaffold/` with the launch entrypoint. `src/transactions/` owns journaled
source writes and durable filesystem operations; `src/process/` owns child-process
execution. Internal moves update
`scripts/checks/public-package-policy.json` and packed-artifact tests together; public
package exports and CLI commands stay stable. Tooling is grouped under
`scripts/build`, `checks`, `plugin`, `release`, `runtime` and `security`;
root script helpers are shared infrastructure for those owners.

</details>

## Evidence-driven maintenance

Inspect current Git state and preserve unrelated work. Verify runtime entrypoints,
exports, generated consumers and operational safeguards before removing source;
static findings and passing tests alone do not prove a path is unused.

Update the existing owning guide with behavior changes. Keep exact versions and
defaults in manifests/source, not duplicated narratives. Store dated development,
audit and verification notes in
[docs/agent-notes](https://github.com/anhedral/anhedral-cli/tree/main/docs/agent-notes),
with revision, checks, failures and remaining gaps. Keep raw reports in ignored
`.artifacts/`. Historical notes are not current instructions.

Edit the current skills in `plugin/skills/`. The release reference in
`plugin/references/framework.json` identifies the npm package the plugin supports.
The standalone generator’s guides live in `assets/stack-guides/`. `pnpm build`
prepares its own docs without rewriting the plugin or marketplace manifests.
Preserve shipped
reference paths, source-generation safety, dependency patch gates, UI provenance,
licenses and exact-artifact packaging. A build does not publish npm or update an
installed plugin. See [Contributing](https://github.com/anhedral/anhedral-cli/blob/main/.github/CONTRIBUTING.md)
for staging, release identity and validation tiers.

This repository also works as a Git submodule. Its own `pnpm-workspace.yaml`,
lockfile and safe `.npmrc` keep installs independent of a parent workspace;
the parent must exclude the CLI from its package graph. Run install/build/tests
inside this checkout with its pinned package manager. Commit public changes here
separately, then update the parent's Git pointer only after that commit is reviewed
and available in this repository. Never copy parent configuration, credentials or
implementation into this checkout. Public CI checks out only this repository,
without recursive submodules; publishing rejects calls from another repository.
These checks do not make a submodule a security sandbox: review tracked files,
package contents, inherited environment and publication authority independently.

The reviewed public module inventory in `scripts/checks/public-package-policy.json` and
`pnpm check:boundaries` constrain compilation and package preparation; an unexpected
dist module or private import requires explicit review. Plugin packaging accepts its explicit reviewed
plugin file set, refuses linked distribution roots and verifies the bounded
publisher archive format before npm publication. Oversized unscanned text is an
explicit review failure, not a clean secret scan.

## Runtime verification

For local development, `pnpm test` builds once and runs unit tests; `pnpm lint`
checks source without emitting a build. `pnpm release:check` builds and type-checks
once, then runs the full source, security, advisory, unit, patch and package checks.
The standalone 0.28 generator remains available for historical checks.
`pnpm release:pack` pairs the plugin with the exact published framework in its release
reference. It verifies the npm tarball and both digests before packaging. Set
`ANHEDRAL_FRAMEWORK_ARCHIVE` to verify an identical local copy. Use
`pnpm release:artifact:verify` and `pnpm release:artifact:smoke` on that pair.
Follow the [plugin finalization steps](https://github.com/anhedral/anhedral-cli/blob/main/.github/CONTRIBUTING.md#cli-release-checks) for a published framework.

For 0.30 and later the framework build supplies one reviewed Apache-2.0
archive containing the runtime, CLI and both starters. Check the source revision,
test results, file list and independent SHA-512 receipt before staging the approved
tarball as `anhedral-<version>.tgz` on the GitHub prerelease `framework-<version>`.
Never upload the private checkout. Dispatch Release Reviewed Candidate on the
reviewed main SHA with framework_version and cli_integrity from the receipt.
Leave plugin and recovery inputs empty. The protected npm job checks the bytes,
publishes with provenance to next or candidate and compares registry integrity.
Re-running an identical publication is safe. A different digest requires a new version.
Promote the tested stable version to latest only after separate acceptance and
approval. Record the old latest version for rollback. Plugin finalization verifies the existing registry bytes and skips npm publication.

Routine CI compiles the CLI once and runs fast source/security checks and selected
contract tests. Generated applications are not installed or built in that path.
Dispatch [CI](https://github.com/anhedral/anhedral-cli/blob/main/.github/workflows/ci.yml) with `runtime_proof` enabled for the
Anhedral Stack proof and one-day measurements. Broader compatibility and generated
application matrices remain in [Full validation](https://github.com/anhedral/anhedral-cli/blob/main/.github/workflows/validation.yml).

`node scripts/runtime/tanstack-runtime-smoke.mjs` installs a disposable Anhedral Stack
application and exercises local workerd, SSR/server functions, progressive backend,
private storage and the generated Stripe build/migration path. The compiled web
and API Workers run together with the disposable local PostgreSQL fixture. Bundle measurements
follow the Cloudflare Vite plugin’s generated Worker configuration and count its runtime modules. It uses
isolated local data, never a configured database or live payment provider. Preserve source/tool/lock identities and distinguish prepared,
passed and failed evidence. Tests are not provider deployment acceptance. Run
`node tests/test-generated-config-lint.mjs <installed-workspace>` to exercise the
generated web ESLint policy; runtime proof checks both web-only and composed source.
`node tests/test-generated-router.mjs <installed-workspace>` temporarily replaces
the example route, runs the generated web typecheck and restores the route. The
router imports its own Start augmentation so ordinary page edits remain type-safe.

Backend server entries call TanStack’s `createStartHandler(defaultStreamHandler)` directly to pass request-local API bindings through Start. Source additions repair the exact previous owned adapter and preserve customer edits.

Generated workspaces explicitly allow dependency build scripts only for esbuild and workerd through the pnpm `allowBuilds` map. This keeps installation noninteractive under the pinned pnpm release and pnpm11 without allowing arbitrary dependency scripts.

## Updating existing source

Plugin updates refresh agent guidance. Upgrade the project separately using the [framework commands](#update-an-existing-framework-app).
Codex refreshes its configured marketplace with
`codex plugin marketplace upgrade <marketplace>` and installs the refreshed
`codex plugin add anhedral@<marketplace>`; Claude Code uses
`claude plugin marketplace update <marketplace>` and
`claude plugin update anhedral@<marketplace>`. Verify the installed manifest version
and reload/restart the host when required before relying on its new guidance.

### Historical Stack apps only

Use the matching CLI. Run `stack update --dry-run --json`, review the current and proposed pins, lockfile digests, source diffs and conflicts,
then apply `stack update --expect-plan <planId> --json`. The plan binds the dependency inputs and resolved lockfiles, source changes and target generator. A stale plan requires
a new preview. Existing `deployment.json` files are left untouched. Fingerprinted adapters retain local edits when their release
baseline is unchanged. Divergent edits to the same adapter require reconciliation.
The application owns its routes and assets. This operation uses the existing journaled transaction
without installing dependencies or running project scripts. Resolve source
conflicts before another preview. After applying, run `pnpm install --frozen-lockfile` and the application checks. See [dependency updates](https://github.com/anhedral/anhedral-cli/blob/main/assets/stack-guides/stack-additions.md#updating-an-existing-app). It never changes authentication or deployment authority.

## Development evidence

See the [dated verification records](https://github.com/anhedral/anhedral-cli/tree/main/docs/agent-notes) for tested revisions and remaining gaps.
