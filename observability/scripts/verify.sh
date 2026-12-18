#!/usr/bin/env bash
# Checks that logs arrive, contain no sensitive values, and that the alert rules are loaded.
set -uo pipefail
# shellcheck source=loki-lib.sh
. "$(dirname "$0")/loki-lib.sh"
fails=0
ok() { if [ "$2" = yes ]; then echo "PASS  $1"; else echo "FAIL  $1"; fails=$((fails+1)); fi; }
some() { [[ "$(count "$1")" =~ ^[1-9] ]] && echo yes || echo no; }
none() { [ "$(count "$1")" = 0 ] && echo yes || echo no; }

for app in frontend backend postgres; do
  ok "$app logs reach Loki" "$(some "sum(count_over_time({app=\"$app\"}[168h]))")"
done
ok "no email address in the logs" "$(none 'sum(count_over_time({namespace="paylite"} |~ `[A-Za-z0-9._-]+(@|%40)[a-z0-9-]+\.[a-z]+` [24h]))')"
ok "no login token in the logs" "$(none 'sum(count_over_time({namespace="paylite"} |~ `eyJ[A-Za-z0-9_-]+\.` [24h]))')"
ok "no IBAN in the logs" "$(none 'sum(count_over_time({namespace="paylite"} |~ `[A-Z]{2}[0-9]{2} ?[A-Z0-9]{4} ?[A-Z0-9]{4} ?[A-Z0-9]{4}` [24h]))')"
rules=$(curl -s -m 10 "$loki/prometheus/api/v1/rules")
for r in PayLiteBruteForce PayLiteSqlInjection; do
  ok "alert rule $r is loaded" "$([[ "$rules" == *"$r"* ]] && echo yes || echo no)"
done
echo; if [ "$fails" -eq 0 ]; then echo "All checks passed."; else echo "$fails check(s) failed."; exit 1; fi
