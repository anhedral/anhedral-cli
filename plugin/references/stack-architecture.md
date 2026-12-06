# Anhedral Stack

**Anhedral Stack** is the single current stack. The CLI generates its editable source; Platform independently owns managed builds, resource admission, deployment and operations. There is no public multi-stack registry or framework selector.

The optional web application uses TanStack Start SSR/server functions and editable shadcn components. `anhedral init` creates a blank Turborepo; select web with `add web`. Use `add api` for Hono, or `add api db auth` to include Drizzle ORM and Better Auth. Add private R2 or Stripe subscriptions later when needed. See [additions](stack-additions.md).

When selected, Hono owns privileged business/auth/data/storage operations. Web server functions call its scoped service binding; application source is never imported across application boundaries. Keep resources private, enforce identity/ownership/limits and configure secrets per environment.

Auth methods and payment providers require explicit activation. Apply reviewed migrations separately from builds/startup. Source-owned UI preserves semantic tokens, consumer edits and upstream licensing; see [UI ownership](web-ui.md).

Recorded source provenance is not a hosting receipt. Runtime profile `anhedral-stack` identifies the current deployment contract; exact artifact/runtime policy, current authority and production approval still apply. Legacy generators, framework aliases and compatibility stack selection are removed. The generated web app uses Vite for development and builds.

The [README Stack overview](https://github.com/anhedral/anhedral-cli#anhedral-stack) uses Markdown. To refresh the PNG export of the standalone [stack artwork](https://github.com/anhedral/anhedral-cli/blob/main/docs/assets/anhedral-stack.svg), run `node docs/assets/render-stack.mjs --png` with sharp available in the checkout or through `DOCS_NODE_MODULES`.
