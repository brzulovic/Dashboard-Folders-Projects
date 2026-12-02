FROM oven/bun:1.2-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json bun.lockb* ./
RUN bun install --frozen-lockfile || bun install

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bun run build

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=4310
ENV HOSTNAME=0.0.0.0
ENV PROJECTS_ROOT=/projects

RUN apk add --no-cache tini curl

RUN addgroup -g 1001 appgroup && \
    adduser -u 1001 -G appgroup -D appuser

USER 1001:1001

COPY --from=builder --chown=1001:1001 /app/dist ./dist
COPY --from=builder --chown=1001:1001 /app/server.ts ./server.ts
COPY --from=builder --chown=1001:1001 /app/package.json ./package.json
COPY --from=builder --chown=1001:1001 /app/node_modules ./node_modules

EXPOSE 4310

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["bun", "server.ts"]
