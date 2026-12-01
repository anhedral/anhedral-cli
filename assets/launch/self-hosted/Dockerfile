FROM node:24-bookworm-slim AS app
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile

FROM app AS api
ENTRYPOINT ["sh", "api-entrypoint.sh"]
CMD ["pnpm", "--dir", "apps/api", "start"]

FROM app AS build
RUN pnpm --dir apps/web build

FROM node:24-bookworm-slim AS web
WORKDIR /app
COPY --from=build /app/apps/web/.output ./.output
CMD ["node", ".output/server/index.mjs"]
