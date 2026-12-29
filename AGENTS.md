# Developing Anhedral

Use the [published framework](README.md#create-a-project) and [plugin release reference](plugin/references/framework.json) for new apps. The shared React router uses `app/` and reusable controls live in `components/ui/`. In a workspace use `apps/clients/src/`, `apps/api/src/` and `packages/ui/src/components/ui/`.

This repository maintains the Codex and Claude Code plugin, public release verification and the historical Stack generator. Read [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md) and [runtime verification](README.md#runtime-verification) before changing them. The source generator’s package version stays independent of the public framework and plugin.

- For maintenance, follow [evidence and review practices](README.md#evidence-driven-maintenance). Inspect current Git state and preserve unrelated work. Static findings identify candidates; verify runtime entrypoints, published exports, generated consumers and operational safeguards before deletion.
- Edit the historical Stack guides in `assets/stack-guides/`; `pnpm build` generates compatible npm documentation paths and the stack registry. Edit launch application guidance in `assets/launch/README.md.txt` and `assets/launch/AGENTS.md.txt`. Change the shipped skills in `plugin/skills/*/SKILL.md`; a local build does not update an installed plugin.
- Use `pnpm build` before tests that import `dist/`. Run focused `node --test tests/<affected>.test.mjs` checks during development, plus `pnpm typecheck` and relevant format/hygiene checks. Use the factory's full checks for release; document unavailable checks instead of weakening them.
- Keep one behavior or cleanup rationale per reviewable change. Report evidence, affected contracts and validation limits. Record dated results in `docs/agent-notes/`; keep enduring instructions here short and specific to demonstrated needs. Update the existing owning guide with behavior changes; link to source/configuration for exact defaults and avoid overlapping guides.

- Work on local `staging` for routine maintainer development and test that branch. Keep one primary development checkout; use a temporary `codex/<topic>` branch/worktree only when isolation is necessary or for an external contribution, then remove it after merging. `main` accepts stable release PRs from tested `staging`, merged with a merge commit; never squash the long-lived branches or push development directly to `main`. Where GitHub protects staging with a PR gate, publish one coherent staging checkpoint through a temporary PR branch and delete it after merging; do not bypass the gate or create a worktree per checkpoint. See the contributing guide for validation and release conventions.

For the historical generator only, `init`, `add` and `stack` implement source composition. Preserve the [addition contract](assets/stack-guides/stack-additions.md), [UI ownership](assets/stack-guides/web-ui.md), journaled writes, dependency patch gate, disabled-by-default auth methods and explicit dry runs. Source installation does not activate providers. Keep prior archives available for recovery and only use reviewed release artifacts for distribution.

## Documentation budget

Keep at most 20 tracked Markdown files in the entire repository, including skills
and agent notes. Update an existing guide with behavior changes. Keep dated notes
in `docs/agent-notes/README.md`; older records remain in Git history. Do not create
parallel manuals or rename ordinary guides to evade the budget. Source-consumed
text assets and third-party license/provenance notices retain their owning paths.
