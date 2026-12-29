---
name: deployment
description: "Prepare or verify a deployment for an Anhedral project using a gated Cloudflare preview or self-hosted Node, Postgres and SeaweedFS with Docker Compose."
---

# Prepare an Anhedral deployment

Inspect the project's [framework version](../../references/framework.json), hosting target, database, storage, environment names and release instructions. Default to a local build and dry run. Confirm the exact scope before remote writes, migrations, public exposure or changes to traffic. Keep all credentials, raw receipts containing secrets and one-time codes out of chat and source.

## Local acceptance

Run `pnpm check`, `pnpm exec anhedral build` and `pnpm preview`. Check the requested page, a real API response and a private access denial. Test services in isolated fixtures. Keep signing, native builds and store submission separate.

## Protected Cloudflare preview

Use distinct preview resources. Review `anhedral.preview.json` for the account, worker, D1 identifier, bucket, profile, username and optional diagnostics. Confirm the worker differs from the production app slug. Supply the matching environment for both steps.

```sh
pnpm run deploy dry-run --target preview
```

Verify the receipt, bindings, assets and access policy. Use its exact confirmation with `pnpm run deploy package --target preview --confirm "$CONFIRMATION"` in the unchanged checkout. This creates local `.cloudflare/output/v1`. At authorized deployment, supply `PREVIEW_PASSWORD` as a Worker secret. Check anonymous denial, authorized content, private caching, no-index policy and the served revision. For test access use the explicitly targeted preview invite in a private terminal. Avoid any fallback to production.

## Self-host on an operator-managed server

Start with `--database postgres`, and leave storage unset or use SeaweedFS. An adapter change alone does not migrate data. In a clean project run `pnpm host` once and inspect the Dockerfile, Compose file, Caddyfile, ignore rules and private `.env`. The developer operates the services.

```sh
docker compose build
docker compose run --rm app npm run db -- status --postgres
```

Review the database target, pending SQL, backup and restore plan. Only after approval set `DIGEST` from that plan, run `docker compose run --rm app npm run db -- migrate --postgres --confirm "$DIGEST"` and then `docker compose up -d`. Check `docker compose ps`, the loopback app on port 8080, a persisted write and an authorized file round trip. Keep Postgres and the filer private. Configure HTTPS and the correct origin before public exposure.

[Self-hosting](https://anhedral.com/developers/self-hosting) · [Commands](https://anhedral.com/developers/commands)
