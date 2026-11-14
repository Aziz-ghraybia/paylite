#!/bin/sh
# With no arguments (the normal case), fills ${RESOLVER_IP} in the nginx config from this
# container's own DNS server (works unchanged in Docker Compose and in Kubernetes) and starts
# nginx. With arguments (e.g. `docker run paylite-frontend id` or `... sh`), runs that command
# instead, so the image stays usable for debugging and for one-off checks.
set -eu
if [ "$#" -gt 0 ]; then
  exec "$@"
fi
RESOLVER_IP=$(awk '/^nameserver/ { print $2; exit }' /etc/resolv.conf)
export RESOLVER_IP
envsubst '${RESOLVER_IP}' < /etc/nginx/templates/nginx.conf.template > /tmp/nginx.conf
exec nginx -g 'daemon off;' -c /tmp/nginx.conf
