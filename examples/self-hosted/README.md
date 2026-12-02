# Self-hosted Anhedral app

Install Docker with Compose, Node.js 24 and pnpm. If you skipped dependency installation, run `pnpm install` to create the lockfile before building.

1. Create the local configuration with `cp .env.example .env`. Set POSTGRES_PASSWORD and BETTER_AUTH_SECRET to separate values generated with `openssl rand -hex 32`. Use hex for the database password because Compose includes it in the connection URL.
2. To allow local accounts, enable emailPassword in `apps/api/src/auth-features.ts`.
3. Run `docker compose build`. Review the SQL in `packages/db/drizzle`, then run `pnpm db:migrate` to apply it explicitly.
4. Run `docker compose up -d`. Open http://localhost:8080 for the app. Use /sign-in for accounts and /storage for private files.

PostgreSQL stores its database in `data/postgres/`. Inspect tables with `docker compose exec postgres psql -U app`. SeaweedFS stores file contents and directory metadata in `data/seaweedfs/`. Browse files through the local admin Filer at http://localhost:8888. Keep its unrestricted admin port on loopback.

Set PUBLIC_APP_URL to the public HTTPS origin when configuring a TLS reverse proxy. APP_BIND and APP_PORT control where Caddy listens on the host. Keep credentials and data out of source control. Preserve both data directories: deleting them removes the database and uploaded files. For a consistent cold backup, stop all services, copy the project including .env and both data directories with permissions preserved, then restart. Restore with the same PostgreSQL major version.
