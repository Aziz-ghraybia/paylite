#!/usr/bin/env bash
# Fictitious attack on OUR OWN PayLite instance, to show that it is detected (M7-09).
# Usage: observability/scripts/simulate-attack.sh http://WORKER_IP:30090
set -euo pipefail
url=${1:?Usage: $0 http://WORKER_IP:30090}
if ! [[ "$url" =~ ^http://(127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)[0-9.]*:[0-9]+$ ]]; then
  echo "Refused: only a private address such as http://192.168.122.196:30090 is allowed." >&2; exit 1
fi
[ "$(curl -s -m 5 "$url/api/v1/health")" = '{"status":"ok"}' ] || { echo "PayLite does not answer at $url" >&2; exit 1; }
# shellcheck source=loki-lib.sh
. "$(dirname "$0")/loki-lib.sh"

echo "Attack 1: 25 logins with wrong passwords"
for i in $(seq 1 25); do
  curl -s -m 10 -o /dev/null -H 'Content-Type: application/json' \
    -d "{\"email\":\"elena.rostova@example.com\",\"password\":\"wrong-$i\"}" "$url/api/v1/auth/login"
  printf .
done
echo
echo "Attack 2: SQL injection pattern in the search (no login, so it is refused, but logged)"
curl -s -m 10 -o /dev/null "$url/api/v1/wallets/1/transactions?search=%27%20OR%201%3D1--"

for alert in PayLiteBruteForce PayLiteSqlInjection; do
  for _ in $(seq 1 30); do firing "$alert" && break; sleep 3; done
  if firing "$alert"; then echo "ALERT FIRING  $alert"; else echo "NOT DETECTED  $alert"; bad=1; fi
done
exit "${bad:-0}"
