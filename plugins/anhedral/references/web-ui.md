# Web UI

After `anhedral init <directory>`, run `anhedral add web` from the new workspace to create the web app with shadcn. The web addition creates `components.json`, the `cn` utility, semantic theme tokens, and editable Button, Input and Label source. These defaults are optional: consumers may extend, replace or remove them and use any UI library. There is no separate Anhedral UI library, catalog, ownership marker or `anhedral ui` command.

Use upstream shadcn directly from the web application:

```sh
cd apps/web
pnpm dlx shadcn@4.23.1 add card
pnpm dlx shadcn@4.23.1 diff card
```

Inspect the consuming project's instructions and existing source first. Review upstream changes and reconcile customized files; do not request automatic overwrite. Upstream installation can change dependencies and source, so inspect Git and run consumer checks afterward. Validate browser behavior, keyboard focus and interactions as well as types.

The shipped starter components remain MIT-licensed shadcn source. The web addition preserves their MIT notice in each copied component and records provenance in `apps/web/UPSTREAM.json`; customization and rebranding do not remove those notices. This is upstream attribution, not an Anhedral UI license. Preserve applicable licenses for any replacement dependencies too. Existing projects may retain `.anhedral-ui.json` or `ANHEDRAL_UI_LICENSES/`; do not delete authored source or required notices during migration. New initialization does not create those legacy paths.

UI selection does not activate backend services or hosting. See [stack additions](stack-additions.md). Web components belong to the web client. The optional Expo client starts with React Native primitives.

## Anhedral UI setup

Run these commands from a React or Expo app to target that app. At an Anhedral workspace root, the CLI detects `apps/web`, `apps/mobile`, or both.

```sh
anhedral add ui
anhedral add ui button
```

Web uses Vercel UI SDK with Tailwind CSS. Editable React source lives in `components/ui/react` under the web source directory. Expo uses the native registry and Uniwind. Source lives in `components/ui/react-native` in the Expo app. The CLI adds the theme and wires stylesheet entry points, including Metro for Expo. Setup preserves existing component edits. If a custom bundler configuration cannot be safely updated, resolve the reported conflict and rerun.

Button is available on both targets. Other native registry items can be added from an Expo app. Use `--dry-run` to inspect the targets without writing or fetching, and `--skip-install` to write UI source and configuration without running pnpm.

UI selection does not activate backend services or hosting. See [stack additions](stack-additions.md).

The former exhaustive shadcn-to-React-Native port is archived in Git history. Existing generated native applications remain consumer-owned.
