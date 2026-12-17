#!/bin/sh
# With no arguments (the normal case), fills ${RESOLVER_IP} in the nginx config from this
# container's own DNS server and ${BACKEND_HOST} (default: backend, as in Compose) and starts
# nginx. With arguments (e.g. `docker run paylite-frontend id` or `... sh`), runs that command
# instead, so the image stays usable for debugging and for one-off checks.
set -eu
if [ "$#" -gt 0 ]; then
  exec "$@"
fi
RESOLVER_IP=$(awk '/^nameserver/ { print $2; exit }' /etc/resolv.conf)
BACKEND_HOST=${BACKEND_HOST:-backend}
export RESOLVER_IP BACKEND_HOST
envsubst '${RESOLVER_IP} ${BACKEND_HOST}' < /etc/nginx/templates/nginx.conf.template > /tmp/nginx.conf
exec nginx -g 'daemon off;' -c /tmp/nginx.conf
