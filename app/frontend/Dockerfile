# syntax=docker/dockerfile:1

# ---- build: compile Tailwind to one static CSS file. Nothing from this stage except public/
# (now including public/css/app.css) is kept in the final image.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json tailwind.config.js ./
RUN npm ci --no-audit --no-fund
COPY src ./src
COPY public ./public
RUN npm run build:css

# ---- runtime: nginx, non-root. Static files only; nginx forwards /api/* to the backend.
FROM nginx:1.27-alpine AS runtime

# hadolint ignore=DL3018
RUN apk add --no-cache gettext \
  # A plain "nginx:alpine" image still starts as root by default; the three lines below are what
  # actually make it run unprivileged (own the directories it writes to, drop root, bind >1024).
  && mkdir -p /tmp/nginx /etc/nginx/templates \
  && chown -R nginx:nginx /usr/share/nginx/html /tmp/nginx /var/cache/nginx /etc/nginx

COPY --chown=nginx:nginx nginx.conf.template /etc/nginx/templates/nginx.conf.template
COPY --chown=nginx:nginx docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh
COPY --chown=nginx:nginx --from=build /app/public /usr/share/nginx/html

USER nginx
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1

ENTRYPOINT ["docker-entrypoint.sh"]
