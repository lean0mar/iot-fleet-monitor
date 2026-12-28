FROM node:24-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /repo

FROM base AS manifests
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/api/package.json apps/api/
COPY apps/simulator/package.json apps/simulator/
COPY apps/web/package.json apps/web/
COPY e2e/package.json e2e/

FROM manifests AS build
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter "!@fleet/e2e"
COPY . .
RUN pnpm --filter @fleet/contracts build \
 && pnpm --filter @fleet/api exec prisma generate \
 && pnpm --filter @fleet/api build \
 && pnpm --filter @fleet/simulator build \
 && pnpm --filter @fleet/web build

FROM manifests AS api-dependencies
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --prod --frozen-lockfile --filter "@fleet/api..."

FROM manifests AS simulator-dependencies
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --prod --frozen-lockfile --filter "@fleet/simulator..."

FROM node:24-alpine AS api
ENV NODE_ENV=production
WORKDIR /app/apps/api
COPY --from=api-dependencies --chown=node:node /repo /app
COPY --from=build --chown=node:node /repo/packages/contracts/dist /app/packages/contracts/dist
COPY --chown=node:node apps/api/prisma.config.ts ./
COPY --chown=node:node apps/api/prisma ./prisma
COPY --chown=node:node apps/api/src ./src
COPY --from=build --chown=node:node /repo/apps/api/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=5s --timeout=3s --start-period=20s --retries=12 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && node dist/prisma/seed.js && node dist/src/main.js"]

FROM node:24-alpine AS simulator
ENV NODE_ENV=production
WORKDIR /app/apps/simulator
COPY --from=simulator-dependencies --chown=node:node /repo /app
COPY --from=build --chown=node:node /repo/packages/contracts/dist /app/packages/contracts/dist
COPY --from=build --chown=node:node /repo/apps/simulator/dist ./dist
USER node
CMD ["node", "dist/main.js"]

FROM nginx:1.29-alpine AS web
COPY infra/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -qO- http://127.0.0.1/ > /dev/null || exit 1
