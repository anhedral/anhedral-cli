---
name: migration
description: "Review Anhedral version compatibility, update a unified project, or move an older Stack or third-party application into a separate Anhedral starter."
---

# Upgrade or migrate an app

Read the manifest and lockfile, look for local archives or patches and inspect the project's own guidance. Record current versions, existing changes and the passing test baseline. Preserve a rollback point. The [release record](../../references/framework.json) identifies the package for this plugin.

## Upgrade a unified 0.30 app

Use the patched CLI for an upgrade from 0.30.0, including with npm 12. Run this preview in the project root.

```sh
npx --yes anhedral@0.30.1 update --version 0.30.1
```

Review compatibility, file changes, local dependency pins and any migration steps. Stop on unknown conflicts. Do not replace a newer version or discard edited app files. When the user has authorized the reviewed update, run the same command with `--apply`.

```sh
npx --yes anhedral@0.30.1 update --version 0.30.1 --apply
pnpm check
pnpm exec anhedral build
```

Repeat the preview to confirm the installed result. Review the manifest, lockfile, native locks and app diff. Retain original archives until restore and acceptance are verified. Test authentication, data, offline edits and any device or storage integrations the app uses.

## Move an earlier project

For pre-0.30 Stack or another framework, retain the existing CLI, source and lockfile. Use the original archive for an unpublished generator. Create a sibling app with the scaffolding skill. Port a small feature including loader, UI, API handler and tests first. Share a single router, place controls in `components/ui/` or `packages/ui/src/components/ui/` and install each dependency in the owning package. Port data and providers explicitly. Validate migrations on a disposable copy. Keep the original service running until a separate cutover is approved.

[Update commands](https://anhedral.com/developers/commands#existing)
