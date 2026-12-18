# shellcheck shell=bash
# Sourced by the other scripts: opens a temporary local connection to Loki.
loki=http://127.0.0.1:13100
kubectl -n monitoring port-forward svc/loki 13100:3100 >/dev/null 2>&1 &
pf=$!
trap 'kill "$pf" 2>/dev/null' EXIT
for _ in $(seq 1 20); do curl -sf -m 3 "$loki/ready" >/dev/null && break; sleep 1; done
curl -sf -m 3 "$loki/ready" >/dev/null || { echo "Cannot reach Loki. Is it running? kubectl -n monitoring get pods" >&2; exit 1; }

# Result of a counting query as a plain number: 0 when nothing matches, "error" if the query failed.
count() {
  local out
  out=$(curl -s -m 10 -G "$loki/loki/api/v1/query" --data-urlencode "query=$1")
  case "$out" in
    *'"status":"success"'*'"result":[]'*) echo 0 ;;
    *'"status":"success"'*'"value":['*) echo "$out" | sed -n 's/.*"value":\[[^,]*,"\([0-9]*\)"\].*/\1/p' ;;
    *) echo error ;;
  esac
}
firing() { curl -s -m 10 "$loki/prometheus/api/v1/alerts" | grep -q "\"alertname\":\"$1\""; }
