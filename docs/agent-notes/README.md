# Development notes

2026-12-29 — Prepared the six 0.30.1 agent skills against the verified npm archive. Local Codex and Claude Code upgrades from 0.27.11 passed. The release gate uses the framework reference for 0.30 onward and retains the generator version check for historical releases. Hosted verification follows publication.

2026-12-25 — Added one launcher for local development with an embedded PostgreSQL database. Verified sign-up, sessions and uploads without configuration, both phone simulators reaching the API, and cleanup after killed launchers on macOS. Windows was not run.

2026-12-18 — Removed Platform commands and deployment metadata writes from the CLI. Verified source scaffolding and rejected commands from a local tarball. Unit suite passed with two skips.

2026-12-16 — The CLI README uses the Developers stack layout and locally bundled logos from anhedral.com/developers. The table retains the optional RealtimeKit entry.

2026-12-16 — Added /weekly.json to the CLI download Worker for deferred chart updates. Verified complete and partial weeks against the cumulative series.

2026-12-16 — Verified the CLI download chart against npm and both deployed SVG themes. The README links to daily totals. The scheduled Worker in services/cli-downloads retains the last valid series in KV.

2026-12-15 — The catalog serves directory verification when configured. Local previews replace the standing staging deployment.

2026-12-02 — Added direct cloud and self-hosted deployment skills to the existing shared plugin. Public installation requires a coordinated release.

2026-12-01 — Generated a PostgreSQL app with the storage addition, installed the published bucket SDK, typechecked its schema, generated file metadata SQL and verified an authenticated upload/download against local bindings.

2026-11-29 — Verified self-hosted init with a Compose signup, private upload and fresh sign-in/download after container recreation. The target uses project-local PostgreSQL and SeaweedFS bind mounts.

2026-11-23 — Added a dedicated message watcher connection for the linked project. See the [CLI workflow](../../README.md#runtime-verification) for subscription, receiver and revocation semantics.

2026-11-22 — Workspace tools support private meeting transcript imports and project reads after sign-in. The CLI and MCP use the same Platform tool handlers. See [workspace access](../../README.md#authenticated-reports-and-handoffs).

2026-11-22 — Project reports use a scoped MCP connection and opt-in Codex, Claude Code and Pi handoff adapters. See [authenticated handoffs](../../README.md#authenticated-reports-and-handoffs).

2026-11-22 — New database and auth additions use Neon Postgres. Client sync uses account-scoped hibernating WebSockets. Local examples cover standalone Electron and full composition. See [stack additions](../../plugin/references/stack-additions.md).

2026-11-22 — Electron is the default for new desktop apps. Earlier Tauri projects retain their source checks and Rust lockfile updates. See [desktop setup](../../plugin/references/stack-additions.md#client-and-cloud-setup).

2026-11-22 — Existing projects can preview compatible dependency pins and lockfiles and apply the reviewed plan in one local transaction. See [updating an existing app](../../plugin/references/stack-additions.md#updating-an-existing-app).

2026-11-22 — Init and add select compatible stable registry versions, preserve existing pins and support explicit catalog baselines for offline fixtures. See [dependency selection](../../plugin/references/stack-additions.md).

2026-11-22 — Blank Turborepo initialization, independent client and backend recipes, Cloudflare Worker integration and v2 source recognition. See [stack additions](../../plugin/references/stack-additions.md) for configuration and runtime boundaries.

2026-11-21 — The generated examples check runs the four progressive CLI stages and verifies their source formatting and snapshot contents. The generated project README and agent instructions live in `assets/launch/`. See the [contributor guide](../../.github/CONTRIBUTING.md).

0.24.0 includes the source upload protections, dependency fixes, managed stack updates, and progressive examples from PR #164. Windows uploads require WSL. Private environment input files inside a project must use an always-excluded path.

2026-11-21: Restricted environment file inputs and anchored source-upload traversal at open directories. Ten focused tests passed on macOS and Linux. Native Windows uploads require WSL.

2026-11-21: Stack updates now refresh fingerprinted composition adapters and print the version-pinned apply command. Additions reject newer source versions before changing project files.

2026-11-21: Reviewed the CLI and progressive examples at `143a0c7`. Generated tooling resolved advisory-affected esbuild and minimatch versions. The updated generator scopes overrides to those versions. The runtime smoke now checks the generated lockfile and local feature tests. Private state, source ignore rules and deploy manifests use bounded descriptor reads.

2026-11-20: CLI and plugin 0.23.0 rename the storage and payment additions. Projects retain R2 and Stripe provider identifiers. The release audit required the backend generator to use the same audited Hono 4.13.18 pin as the CLI workspace.

2026-11-15: Updated CLI dependencies and TypeScript compiler; retained Node 20 types
for the supported minimum runtime. Generated dependency compositions, shipped patches
and runtime admission remain independently reviewed. No npm/plugin publication.

## 2026-11-11 Environment parser alignment

Starting CLI staging: `360f0b8`. Imported the licensed portable environment parser
from reviewed Platform main; provenance records the exact owner revision. File,
stdin and parser admission now share the exported byte limit. Typed parse errors
preserve value-free messages. Focused environment, deployment and boundary suites
passed 20 tests; TypeScript compilation, contract snapshots, source hygiene,
static security, release policy and changed-source formatting passed. No provider
operations, generated-app builds or publication were performed.

## 2026-11-08 Public API boundary

Removed internal deployment plan/source exports and synthetic internal plan fixtures
from the licensed public contract projection. Customer manifests and receipts remain.
This is a breaking removal for consumers importing those server plan exports;
use the CLI's versioned plan/prepare commands. README and plugin metadata describe
the API client and agent workflow. Exact owner revision and file hashes live in
`assets/contracts/deployment-provenance.json`.

Current staging reconciliation passed build, lint, unit tests, strict plugin
validation, dependency audit, patch regressions and packed CLI checks. Optional
real-host update acceptance remains separate. Publication and Platform/runtime
admission remain independent; these changes do not publish a new package.

## 2026-11-08 Coordinated 0.22.0 release

Breaking 0.x release: deployment plans and candidate receipts omit private runtime
metadata. Use the matching Platform API and refresh saved plans with `--new`.
Source versions and runtime admission remain independently reviewed. Release
preparation uses the existing action with exact artifact identities (#132).

Current source and release procedures are in [the workflow](../../README.md#runtime-verification).
Completed migration and verification narratives remain in Git history. Keep public
CLI notes within 100 lines and the repository within 20 Markdown files; private
operational evidence stays outside this repository.
