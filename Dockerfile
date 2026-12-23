FROM node:24-alpine AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/contracts/package.json packages/contracts/
COPY apps/api/package.json apps/api/
COPY apps/simulator/package.json apps/simulator/
COPY apps/web/package.json apps/web/
COPY e2e/package.json e2e/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @fleet/contracts build \
 && pnpm --filter @fleet/api exec prisma generate \
 && pnpm --filter @fleet/api build \
 && pnpm --filter @fleet/simulator build \
 && pnpm --filter @fleet/web build
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm --filter @fleet/api deploy --prod --legacy /out/api \
 && pnpm --filter @fleet/simulator deploy --prod --legacy /out/simulator

FROM node:24-alpine AS api
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out/api ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=5s --timeout=3s --start-period=20s --retries=12 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && node dist/prisma/seed.js && node dist/src/main.js"]

FROM node:24-alpine AS simulator
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out/simulator ./
USER node
CMD ["node", "dist/main.js"]

FROM nginx:1.29-alpine AS web
COPY infra/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD wget -qO- http://127.0.0.1/ > /dev/null || exit 1
