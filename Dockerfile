ARG NODE_VERSION=24-alpine

# ---------- deps: install exactly what the lockfile says ----------
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# ---------- builder: produce the standalone server bundle ----------
FROM node:${NODE_VERSION} AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
ARG JSONPLACEHOLDER_URL=https://jsonplaceholder.typicode.com
ARG SITE_URL=http://localhost:3000
ENV JSONPLACEHOLDER_URL=${JSONPLACEHOLDER_URL} SITE_URL=${SITE_URL}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Prerendering fetches from JSONPlaceholder, so the build needs network access.
RUN --mount=type=cache,target=/app/.next/cache npm run build

# ---------- runner: minimal, non-root runtime image ----------
FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

# `output: "standalone"` traces only the files the server needs; the npm
# `postbuild` step has already copied .next/static and public into it, so the
# container runs exactly what `npm start` runs locally.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/robots.txt').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
