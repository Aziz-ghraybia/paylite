#!/usr/bin/env bash
# Generates random runtime secrets straight into the cluster. Nothing is printed or written to disk.
set -euo pipefail
ns=paylite
have() { [ -n "$(kubectl -n "$ns" get secret "$1" --ignore-not-found -o name)" ]; }
if have db-credentials && have backend-secrets; then
  echo "Secrets already exist, keeping them."; exit 0
fi
if have db-credentials || have backend-secrets; then
  echo "Only one of db-credentials / backend-secrets exists. Delete it and run this again" >&2
  echo "(if the database volume already exists, its password must also be reset)." >&2; exit 1
fi
pw=$(openssl rand -hex 24)   # hex: safe inside DATABASE_URL
kubectl -n "$ns" create secret generic db-credentials --from-env-file=/dev/stdin <<EOF
POSTGRES_USER=paylite
POSTGRES_PASSWORD=$pw
POSTGRES_DB=paylite
EOF
kubectl -n "$ns" create secret generic backend-secrets --from-env-file=/dev/stdin <<EOF
DATABASE_URL=postgres://paylite:$pw@db:5432/paylite
JWT_SECRET=$(openssl rand -hex 32)
EOF
