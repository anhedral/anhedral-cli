# Contributing

Anhedral is maintainer-led. Small bug fixes, tests, and documentation corrections are welcome. Open an issue and obtain maintainer agreement before implementing new capabilities, architectural changes, or broad refactors. Unsolicited large changes may be closed.

Use the issue forms, search existing reports, and include the CLI version and a minimal reproduction. Keep credentials, customer data, and private deployment details out of issues, pull requests, screenshots, and logs. Report vulnerabilities through [private security reporting](https://github.com/anhedral/anhedral-cli/security/advisories/new).

External contributors should fork the repository, branch from `staging`, and target `staging`. Maintainers develop on local `staging` unless isolation is necessary. Run `pnpm install --frozen-lockfile`, `pnpm build`, focused `node --test tests/<affected>.test.mjs` checks and `pnpm lint`; describe the behavior and results. Include meaningful regression tests for code fixes. Keep unrelated formatting out of the diff. Full release checks belong at promotion, not every local edit.

Anhedral (`@anhedral`) is the primary maintainer account.
Anhedral and Ryan (`@rswearin`) may review and merge changes.
Review is shared among these maintainers; no rule requires Ryan's personal approval.
Required CI and CodeQL checks must pass; dependency updates are reviewed rather than automatically merged. Releases use verified artifacts and npm trusted publishing. Release credentials are never available to contribution workflows.

Contributions are licensed under this repository's Apache-2.0 license. Contributors must have the right to submit their work. Participate respectfully. Harassment, threats and disclosure of private information are unacceptable; report conduct concerns to support@anhedral.com. Maintenance is provided as capacity permits; an issue or pull request does not guarantee acceptance or a response deadline.

Documentation is part of each behavior change. Update the existing owning guide and remove obsolete claims; avoid overlapping guides. Keep exact versions, limits and defaults in source/configuration. Store dated development notes, audits and verification under `docs/agent-notes/`, with revision, checks, failures and remaining gaps. Keep raw generated reports in ignored `.artifacts/`. Edit canonical stack guides in `plugin/references/`; run `pnpm build` to refresh packaged CLI documentation. Shipped reference filenames remain compatibility entry points, not places for duplicate manuals.

For cleanup, flaky-test fixes and agent instruction changes, follow [evidence-driven maintenance](../README.md#evidence-driven-maintenance). Keep each change focused and include evidence for the claimed removal or root cause, affected public/generated consumers, and validation limits. Static analysis and passing tests alone do not prove that an operational path is unused.

## Branches and change size

- `main` is the stable release source. Keep it as the default branch.
- `staging` is the default maintainer development and validation branch. Make small coherent local commits there, run affected checks, and require staging CI to pass before release. Staging never automatically deploys production, provisions services, runs live provider tests or publishes packages.
- Keep one primary development checkout. Routine maintainer work stays on local `staging`; do not create a branch/worktree per task. GitHub currently requires a PR to update remote staging: publish a tested checkpoint through one temporary PR branch, then delete it after merging. This publication branch does not need its own checkout. Use a temporary `codex/<topic>` branch only for changes needing isolation or external contributions. Target `staging`, squash after review, and promptly remove the merged branch and checkout once unrelated/ignored material is preserved.
- Aim for a diff that can be understood in one review. Separate unrelated features, dependency upgrades, formatting, and refactors. About 400 non-generated lines is a review prompt, not a hard limit; explain a larger indivisible change. For isolated work, open a draft PR early. For routine staging work, push coherent checkpoints instead of every edit.
- Promote `staging` to `main` with a release PR once the intended changes are stable and their local and staging CI checks pass. Review its entire diff, list included behavior, validation and remaining gaps, then use a **merge commit**. Never squash or rebase the two long-lived branches.
- Stabilize and test `staging` before promoting it. Do not promote a branch with incomplete work or unresolved failures. Isolate a change only when it cannot safely share staging; keep that exception short-lived. Preserve existing active native/integrations work until its own review is complete, rather than folding it into cleanup.
- Fix urgent issues through staging and a small immediate release PR. Revert regressions through the same path. Do not rewrite published history, move release tags, or force-reset staging.

A staging branch is free Git history, not a second hosted environment. Use local isolated fixtures by default. Request a temporary provider preview only when it proves something local checks cannot; remove it after verification.

## Validation and cost controls

| Stage                                   | Checks                                                                                                                                                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Local development                       | Build required inputs and run tests for the changed behavior; run format/type checks before review.                                                                                                    |
| Documentation PR                        | Git whitespace validation; no dependency install, builds, browser matrix, or release artifacts. Executable instructions, configuration and generated contracts do not count as ordinary documentation. |
| Staging push / isolated PR into staging | One short Linux gate: formatting, static checks and fast contract smoke tests.                                                                                                                         |
| Staging → main                          | The same lightweight gate; no automatic full-suite or build matrix.                                                                                                                                    |
| Publication/deployment                  | Stable main source only; provider credentials never enter contribution checks.                                                                                                                         |

Require the stable **CI gate** status, rather than every matrix name. The gate always runs and fails if scope detection or an applicable check fails. Do not path-filter the whole required workflow: documentation-only PRs must also report a result. Keep fast static security checks, pinned Actions, read-only contribution permissions, timeouts and short artifact retention. Generated application runtime proofs are manual opt-ins, not routine merge gates. Enable `runtime_proof` when dispatching **CI** to run the Anhedral Stack proof with one-day measurements. Full suites, browser tests and platform/generated-app matrices run locally or through the optional **Full validation (manual)** workflow; they are not required hosted merge or publication gates. Avoid scheduled full matrices and topic-branch push matrices. Staging pushes run the one scoped CI gate; isolated PRs and release PRs retain their review gate.

Hosted checks validate source and isolated fixtures. They do not establish live provider, browser, native/store or production acceptance unless those were exercised separately. Builds/tests must never migrate a configured database.

## CLI release checks

Staging pushes and staging/main PRs run one Linux Node 24 **CI gate**: install with lifecycle scripts disabled, compile the CLI once, check formatting/source hygiene/static security/release policy, and run selected contract smoke tests including standalone checkout boundaries. Generated application builds, plugin installation, browser checks, advisory-network scans, full unit suites and OS/Node matrices stay outside the routine gate. Documentation changes retain secret/private-file checks and whitespace validation.

Run focused tests locally while developing. Before publishing, run `pnpm release:check` locally plus plugin/generated-profile checks relevant to the changed behavior, and record that evidence in the release PR. `pnpm plugin:check` also runs `claude plugin validate --strict` when the Claude Code CLI is installed; record a skipped validation as unavailable. Before the first release that carries the Claude files, install the built plugin once through `claude --plugin-dir plugin` and `codex plugin add` from a temporary local marketplace. The optional **Full validation (manual)** workflow retains the broader hosted tests for investigations; it never blocks routine merging or publishing merely because it has not been run.

For unified releases from 0.30 onward, follow the [reviewed archive procedure](../README.md#runtime-verification).
Verify the public package, both starters and the independent SHA-512 receipt.
Run **Release Reviewed Candidate** against the exact reviewed main commit with
`framework_version` and `cli_integrity`. Leave recovery and plugin fields empty.
The protected npm environment requires approval of each new candidate. Confirm
registry integrity before testing the published version and requesting separate
approval for the stable promotion to `latest`.

For the **agent plugin** matching an already published framework, keep
`plugin/references/framework.json`, both plugin manifests and marketplace tags
in sync. For 0.30 and later the finalization workflow checks both plugin manifests and the framework reference against the verified release. Earlier releases use the historical generator version. Run `pnpm plugin:check`,
`pnpm release:pack`, `pnpm release:artifact:verify` and `pnpm release:artifact:smoke`.
Verify clean installation and a marketplace upgrade in disposable Codex and Claude Code profiles.

After review and merge, manually dispatch **CI** on the exact `main` revision.
Review the `release-candidate` artifact, both reported SHA-512 integrities and the
registry identity. Confirm the immutable tags are available. For that candidate
only, run **Release Reviewed Candidate** with `finalize_only=true`, `release_sha`
and both `cli_integrity` and `plugin_integrity`. Leave `framework_version` and
`candidate_run_id` blank for a main CI candidate. This verifies npm and finalizes
the GitHub assets and immutable plugin source without publishing to npm.
Verify the tag, ZIP and both hosted installs before announcing availability.
Reserve a run ID for recovery of an original release workflow as described below.
Document changes, included PRs, validation and limitations in release notes.

Merge staging → main with a merge commit. The release action is the sole normal
publication entry point; main merges never publish npm automatically. Confirm npm
version/integrity and GitHub release assets in the workflow result after publication.

If publication succeeded but immutable tags/plugin assets were interrupted,
`finalize_only`, with the original automatic release’s `candidate_run_id`, exact SHA
and both integrities, can resume the exact accepted main ancestor only after verifying its
existing registry identity and trusted successful candidate preparation/upload. The
original release may have failed after preparation. Historical run recovery never
rebuilds artifacts; legacy standalone CI candidates remain supported without a run ID. It skips npm
publication and completes only that immutable candidate's release assets. New
publication still requires current main admission and separate authorization.

Main and staging must require `CI gate`, prevent force pushes/deletion, and require resolved conversations. Preserve main's CodeQL requirements and the shared maintainer review process; do not add a separate `rswearin review` rule. `CODEOWNERS` lists both maintainers for review routing. Enable merge commits alongside squash; do not enable automatic deletion of long-lived staging. New contribution PRs target staging; review and retarget existing PRs individually so unrelated or obsolete work is not silently included.

The entire repository is limited to 20 tracked Markdown files. Use existing guides
and the single `docs/agent-notes/README.md` log. Retired records stay in Git history;
do not add archives or duplicate manuals. CI checks the file budget on every run.

## Secret safety

The required CI gate runs the pinned credential scanner and private-file admission check on every PR and staging push, including documentation changes. Keep keys, populated environment files, database exports and private/generated artifacts outside Git. Scanner failure blocks the gate; findings print no secret values. `.github/secret-safety-baseline.txt` contains exact reviewed historical fixture/metadata fingerprints, never a path-wide exemption. For reviewed example manifest checksums, the scanner also matches the exact Git blob, path, rule and line across merge commits. New findings need private review; do not add credentials to the baseline or disable the check. See `.github/secret-safety.py` and the CI workflow for the enforced policy and scanner integrity pin.

After editing a generator or template, run `pnpm build` and `pnpm examples:refresh`. Review the cumulative `examples/progression/` snapshots (one CLI addition per step), combined API, database, and auth example, standalone Electron app, full managed workspace and self-hosted Docker Compose project, then run `pnpm examples:check` to verify their contents and the formatting of freshly generated TypeScript, JavaScript, and CSS.

When preparing a release, update the versioned examples link in the public README to the matching version tag. The packlist check compares that link with the version in `package.json`.
