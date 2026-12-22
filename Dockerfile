# syntax=docker/dockerfile:1
# Production image: Next.js standalone output on the Bun runtime.
# The default command starts the app. The command "bun migrate.js" applies the database migrations.
ARG BUN_VERSION=1.5.0

FROM oven/bun:${BUN_VERSION} AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM oven/bun:${BUN_VERSION} AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The prerender step reads the env schema. The local defaults satisfy it. They are not in the runtime image.
RUN set -a && . ./.env.example && set +a \
  && bun --bun next build \
  && bun build infra/docker/migrate.ts --target=bun --outfile=dist/migrate.js

FROM oven/bun:${BUN_VERSION}-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
  NEXT_TELEMETRY_DISABLED=1 \
  PORT=3000 \
  HOSTNAME=0.0.0.0
COPY --from=build --chown=bun:bun /app/.next/standalone ./
COPY --from=build --chown=bun:bun /app/.next/static ./.next/static
COPY --from=build --chown=bun:bun /app/drizzle ./drizzle
COPY --from=build --chown=bun:bun /app/dist/migrate.js ./migrate.js
USER bun
EXPOSE 3000
CMD ["bun", "server.js"]
