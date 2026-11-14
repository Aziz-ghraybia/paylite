# syntax=docker/dockerfile:1

# ---- deps: install dependencies with the lockfile only (no source yet, better layer caching)
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

# ---- build: same base, used to run anything that needs devDependencies later (lint, build steps).
# Nothing to compile for this backend today; kept so the pattern is ready if that changes.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY src ./src

# ---- runtime: minimal final image, non-root, only what the app needs to run
FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Use the distro's own unprivileged user instead of creating a new one (one less thing to manage).
USER node

COPY --chown=node:node --from=deps /app/node_modules ./node_modules
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD node -e "require('http').get('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/v1/health', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "src/server.js"]
