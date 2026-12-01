# Anhedral CLI

> [!WARNING]
> **Under heavy construction.** CLI commands and generated app code may change.

Start with a blank pnpm/Turborepo workspace and add the clients and services your app needs. Generated applications are editable source.

![Anhedral Stack grouped by workspace, applications, shared UI, API and data model, Cloudflare services, payments, and the five-service Docker Compose stack.](docs/assets/anhedral-stack.svg)

[View the stack on the Developers page](https://anhedral.com/developers#stack).

Install the `anhedral` npm package to get both executables. Use `anhedral` for editable project source and `anhedral-platform` for account, project and deployment operations. For example, run `anhedral-platform login` to connect to a configured Platform.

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

Browse the [self-hosted Docker Compose project](https://github.com/anhedral/anhedral-cli/tree/staging/examples/self-hosted), the [full managed workspace](https://github.com/anhedral/anhedral-cli/tree/staging/examples/05-init-all), or the [managed progression](https://github.com/anhedral/anhedral-cli/tree/staging/examples/progression) from blank init through all 13 individual additions. For each command’s prerequisites, integrations and official documentation, see the [stack guide](docs/capabilities.md). Browse the [released examples](https://github.com/anhedral/anhedral-cli/tree/v0.26.0/examples).

Init and add resolve compatible stable dependencies at generation time and write exact pins. Use `--catalog-pins` to reproduce the catalog baseline.

For an existing project, run `anhedral stack update --dry-run --human` to compare installed stack pins with the proposed versions. The printed apply command updates the manifests and lockfiles together. [Updating an existing app](docs/capabilities.md#updating-an-existing-app)

Upgrading from 0.22.1? Replace `add r2` with `add storage` and `add stripe` with `add payment`. Existing projects keep their R2 and Stripe configuration.

### Command reference

**Upgrading from 0.25.x.** Switch scripts that call Platform commands, such as `anhedral deploy plan`, to `anhedral-platform deploy plan`. Existing credentials and project links carry over. Source commands still use `anhedral`.

For source commands, run `pnpm dlx anhedral@latest <command>`. For Platform commands, run `npm exec --package=anhedral@latest -- anhedral-platform <command>`. Both executables support `help <command>`.

| Task | Executable | Commands |
| --- | --- | --- |
| Generate source | `anhedral` | `init`, `add` |
| Inspect or update the stack | `anhedral` | `stack list`, `stack status`, `stack doctor`, `stack update` |
| Manage your session | `anhedral-platform` | `login`, `whoami`, `logout` |
| Connect a project | `anhedral-platform` | `projects list`, `projects create`, `link`, `unlink` |
| Contribute to project Messages | `anhedral-platform` | `messages list`, `messages read`, `messages post` |
| Share handoffs with agents | `anhedral-platform` | `reports brief`, `reports submit`, `reports connect`, `reports dispatch` |
| Upload source | `anhedral-platform` | `source upload`, `source status` |
| Configure environment variables | `anhedral-platform` | `env list`, `env set`, `env import` |
| Prepare a deployment | `anhedral-platform` | `deploy plan`, `deploy prepare`, `deploy status` |
| Deploy to staging | `anhedral-platform` | `staging deploy`, `staging status` |
| Publish to production | `anhedral-platform` | `production deploy`, `production status` |
| Read runtime logs | `anhedral-platform` | `logs` |
| Get help and shell completions | Either | `help`, `--version`, `completion bash`, `completion zsh` |

Use the CLI directly or through the Codex and Claude Code plugin. To host on Anhedral, sign in, link a project, upload source, and deploy. [Platform workflow](docs/software-factory.md) · [Stack reference](docs/stack-standard.md)

Apache-2.0. Retain the included third-party notices when distributing generated source.
