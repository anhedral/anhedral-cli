# Developing Anhedral

Use `anhedral init my-app --target self-hosted` for a single Linux host. This target includes TanStack Start on Node, Hono, PostgreSQL in `data/postgres/` and SeaweedFS in `data/seaweedfs/`. Follow the generated README to configure secrets, migrate and start Docker Compose. The project owns its source and persistent data. Managed add/update recipes apply to the default target.

This repository owns the Anhedral CLI, source generators and one plugin distribution for Codex and Claude Code with CLI usage skills. Read [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md) and the relevant section of [docs/software-factory.md](README.md#anhedral-cli-workflow) before changing them. Generated application conventions do not describe this repository's package layout.

- For maintenance, follow [evidence and review practices](README.md#evidence-driven-maintenance). Inspect current Git state and preserve unrelated work. Static findings identify candidates; verify runtime entrypoints, published exports, generated consumers and operational safeguards before deletion.
- Edit the stack guides in `plugin/references/`; `pnpm build` generates compatible npm documentation paths and the stack registry. Edit launch application guidance in `assets/launch/README.md.txt` and `assets/launch/AGENTS.md.txt`. Change the shipped skills in `plugin/skills/*/SKILL.md`; a local build does not update an installed plugin.
- Use `pnpm build` before tests that import `dist/`. Run focused `node --test tests/<affected>.test.mjs` checks during development, plus `pnpm typecheck` and relevant format/hygiene checks. Use the factory's full checks for release; document unavailable checks instead of weakening them.
- Keep one behavior or cleanup rationale per reviewable change. Report evidence, affected contracts and validation limits. Record dated results in `docs/agent-notes/`; keep enduring instructions here short and specific to demonstrated needs. Update the existing owning guide with behavior changes; link to source/configuration for exact defaults and avoid overlapping guides.

- Work on local `staging` for routine maintainer development and test that branch. Keep one primary development checkout; use a temporary `codex/<topic>` branch/worktree only when isolation is necessary or for an external contribution, then remove it after merging. `main` accepts stable release PRs from tested `staging`, merged with a merge commit; never squash the long-lived branches or push development directly to `main`. Where GitHub protects staging with a PR gate, publish one coherent staging checkpoint through a temporary PR branch and delete it after merging; do not bypass the gate or create a worktree per checkpoint. See the contributing guide for validation and release conventions.

The single current public stack is **Anhedral Stack**. There is one CLI generator and no public multi-stack registry or framework selector. The executable `init` creates a blank Turborepo. The source catalog defines available clients and services, and dependency expansion. See [additions](plugin/references/stack-additions.md). Shadcn is the default web UI; consumers may use any UI library. Only this stack is generated or composed; legacy generators, SDK exports and framework aliases are removed. Vite runs development and builds for generated TanStack Start applications. Keep the CLI limited to local init, add and stack workflows, help and completion. Platform operations are separate. See [UI ownership](plugin/references/web-ui.md). Do not restore legacy port code or whole-catalog parity gates into the active CLI. Recover selected work from the archive only through reviewed native extensions. Do not substitute unreleased source into Platform’s reviewed artifacts.

Capability composition and generated assets follow [the addition contract](plugin/references/stack-additions.md). Never report source installation as provider activation. Preserve journaled writes, the dependency patch gate, disabled-by-default auth methods and explicit source-only dry runs.

## Documentation budget

Keep at most 20 tracked Markdown files in the entire repository, including skills
and agent notes. Update an existing guide with behavior changes. Keep dated notes
in `docs/agent-notes/README.md`; older records remain in Git history. Do not create
parallel manuals or rename ordinary guides to evade the budget. Source-consumed
text assets and third-party license/provenance notices retain their owning paths.
