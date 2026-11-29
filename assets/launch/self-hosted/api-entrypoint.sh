#!/bin/sh
set -eu
export DATABASE_URL="$(node -e 'const url = new URL("postgres://app@postgres:5432/app"); url.password = process.env.POSTGRES_PASSWORD; process.stdout.write(url.href)')"
export DATABASE_URL_UNPOOLED="$DATABASE_URL"
exec "$@"
