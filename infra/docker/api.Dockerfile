FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.0.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* ./
COPY apps/api/package.json ./apps/api/
COPY packages/contracts/package.json ./packages/contracts/
COPY packages/tsconfig/package.json ./packages/tsconfig/
RUN pnpm install --filter @tulpar/api... --frozen-lockfile || pnpm install --filter @tulpar/api...

FROM deps AS build
COPY packages/tsconfig ./packages/tsconfig
COPY packages/contracts ./packages/contracts
COPY apps/api ./apps/api
RUN pnpm --filter @tulpar/contracts build \
 && pnpm --filter @tulpar/api db:schema \
 && pnpm --filter @tulpar/api db:generate \
 && pnpm --filter @tulpar/api build

FROM node:22-alpine AS runtime
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=appuser:appgroup /app/node_modules ./node_modules
COPY --from=build --chown=appuser:appgroup /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=build --chown=appuser:appgroup /app/packages/contracts/package.json ./packages/contracts/package.json
COPY --from=build --chown=appuser:appgroup /app/apps/api/dist ./apps/api/dist
COPY --from=build --chown=appuser:appgroup /app/apps/api/package.json ./apps/api/package.json
COPY --from=build --chown=appuser:appgroup /app/apps/api/prisma ./apps/api/prisma
USER appuser
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3001/health/live || exit 1
CMD ["node", "apps/api/dist/main.js"]
