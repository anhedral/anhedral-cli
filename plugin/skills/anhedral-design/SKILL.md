---
name: anhedral-design
description: "Design Anhedral Stack web applications with standard shadcn defaults or the consumer's chosen UI library."
---

# Web design

Read the app’s instructions, its existing components and the [Web UI guide](../../references/ui.md). A new web app starts with editable shadcn Button, Input and Label components. Keep the owner’s chosen UI library and preserve customized source.

For the default shadcn setup, run the upstream CLI from `apps/web`, using the tested 4.23.1 commands `pnpm dlx shadcn@4.23.1 add card` or `pnpm dlx shadcn@4.23.1 diff card`. Inspect upstream help and source changes before applying. Do not request automatic overwrite. Review dependencies and diffs and reconcile customized files explicitly.

Preserve semantic tokens, existing components and required upstream notices, including the starter's `LICENSE.shadcn` and `UPSTREAM.json`. Keep visible keyboard focus and browser interactions intact. Read version-matched framework guidance and validate actual browser behavior; source/type checks alone are not acceptance. Existing legacy UI metadata does not require a destructive migration.

UI does not require backend services. Add backend, storage or Stripe only for a demonstrated application need through current Anhedral Stack additions. Keep business/auth/resource work in Hono, communicate through scoped API bindings and never cross-import application source. See ../../references/capabilities.md. Use `add mobile` for the bare Expo app.
