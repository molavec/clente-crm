# syntax=docker/dockerfile:1
# Imagen de producción de Clente CRM: compila la app y la sirve con Node (Nitro).
# Al arrancar aplica las migraciones y crea los datos iniciales (server/plugins/bootstrap.ts).

FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS build
# Solo los manifiestos primero: la capa de dependencias se reutiliza si no cambian
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY landing/package.json landing/package.json
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter clentecrm
COPY . .
RUN pnpm build
# Comandos de administración (p. ej. restablecer una contraseña), en un solo archivo
RUN pnpm build:cli

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    NUXT_AUTO_MIGRATE=true \
    NUXT_MIGRATIONS_DIR=/app/migrations
COPY --from=build --chown=node:node /app/.output ./.output
COPY --from=build --chown=node:node /app/server/database/migrations ./migrations
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", ".output/server/index.mjs"]

LABEL org.opencontainers.image.title="Clente CRM" \
      org.opencontainers.image.description="CRM open source autoalojado: Kanban, listas y MCP" \
      org.opencontainers.image.source="https://github.com/molavec/clente-crm" \
      org.opencontainers.image.licenses="AGPL-3.0-only"
