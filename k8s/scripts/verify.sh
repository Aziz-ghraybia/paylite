#!/usr/bin/env bash
# Checks the deployed app, the hardening and the segmentation (M6-03, M6-05, M6-06).
# Usage: k8s/scripts/verify.sh [http://NODE_IP:30090]
set -uo pipefail
ns=paylite fails=0
url=${1:-http://$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}'):30090}
check() { if [ "$2" = "$3" ]; then echo "PASS  $1"; else echo "FAIL  $1 (expected $3, got ${2:-nothing})"; fails=$((fails+1)); fi; }
code() { curl -s -m 10 -o /dev/null -w '%{http_code}' "$@"; }
ex() { kubectl -n "$ns" exec "$@" 2>/dev/null; }
tcp() { if ex deploy/frontend -- nc -z -w 4 "$1" "$2"; then echo open; else echo blocked; fi; }

echo "Testing $url"
for _ in $(seq 1 15); do [ "$(code "$url/")" = 200 ] && break; sleep 2; done
check "frontend page loads" "$(code "$url/")" 200
check "frontend reaches backend" "$(code "$url/api/v1/health")" 200
# Demo account from app/db/init/002_seed.sql (fictitious data). The token is never printed.
token=$(curl -s -m 10 -H 'Content-Type: application/json' \
  -d '{"email":"elena.rostova@example.com","password":"PayLite-Demo-1"}' \
  "$url/api/v1/auth/login" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
check "login works (backend reaches database)" "$([ -n "$token" ] && echo yes || echo no)" yes
check "wallet works with the token" "$(code -H "Authorization: Bearer $token" "$url/api/v1/wallet")" 200
check "wallet is refused without a token" "$(code "$url/api/v1/wallet")" 401

check "frontend user id" "$(ex deploy/frontend -- id -u)" 101
check "backend user id"  "$(ex deploy/backend -- id -u)" 1000
check "database user id" "$(ex statefulset/db -- id -u)" 999
check "backend filesystem is read-only" \
  "$(ex deploy/backend -- sh -c 'touch /app/x 2>/dev/null && echo writable || echo read-only')" read-only

ip() { kubectl -n "$ns" get svc "$1" -o jsonpath='{.spec.clusterIP}'; }
# The "open" check is the control: without it, "blocked" could just mean nc failed.
check "frontend -> backend:3000" "$(tcp "$(ip backend)" 3000)" open
check "frontend -> db:5432"      "$(tcp "$(ip db)" 5432)" blocked

echo; if [ "$fails" -eq 0 ]; then echo "All checks passed."; else echo "$fails check(s) failed."; exit 1; fi
