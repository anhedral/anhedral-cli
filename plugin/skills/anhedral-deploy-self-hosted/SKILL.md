---
name: anhedral-deploy-self-hosted
description: Deploy an Anhedral self-hosted application on Linux using its Docker Compose scaffold. Use for staging or production setup, HTTPS ingress, PostgreSQL and SeaweedFS persistence, backups, and release verification.
---

# Self-hosted deployment

Read the generated README, Compose file, Caddyfile, migrations and existing operator configuration. For a new project, run `anhedral init <directory> --target self-hosted`. This target generates TanStack Start and Hono on Node, Better Auth, PostgreSQL, SeaweedFS and Caddy together. Preserve the source and deployment workflow of an existing application.

The supported self-hosted scaffold covers the web app, API, authentication, PostgreSQL and SeaweedFS. Keep any additional clients, external integrations or custom infrastructure on their own release paths. Use the owner’s existing host-management tooling. Cloudflare and Neon plugins are optional for separate provider resources.

1. Identify the owner's Linux host, HTTPS origin and ingress for each requested environment. Give staging and production separate secrets, persistent directories and Compose project identities. If they share a host, allocate distinct host ports. Keep PostgreSQL internal and the unrestricted SeaweedFS Filer admin port on loopback.
2. Configure each environment from its example file. Generate separate PostgreSQL and Better Auth secrets; the scaffold expects a URL-safe hex database password. Set `PUBLIC_APP_URL` to the public HTTPS origin and configure TLS at the designated ingress. The generated Caddyfile initially serves HTTP. Enable the sign-in methods the owner wants.
3. Use the project's lockfile and run its checks and dependency audit. Follow the generated README: build the images, review the SQL, run `pnpm db:migrate` against the intended installation, then `docker compose up -d`. Verify sign-in and the app's main workflow through its public origin. Verify accounts and uploaded files survive a staging restart.
4. Use the operator's backup and restore system, or follow the generated cold-backup procedure: stop services, securely copy the environment configuration and both data directories with permissions preserved, then restart. Test restore into an isolated installation using a compatible PostgreSQL major version. Promote the tested revision under the owner's release policy. Report the deployed revision, endpoints, backup procedure and rollback limits, including migration compatibility.
