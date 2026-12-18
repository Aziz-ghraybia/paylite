#!/usr/bin/env bash
# Runs every PayLite check in order and saves the output as evidence.
#
#   scripts/check-all.sh           cluster, app, monitoring, fake attack and detection
#   scripts/check-all.sh --quick   cluster, app and monitoring only (no attack)
#   scripts/check-all.sh --drill   everything, then blocks the attacker and recovers
#
# Only targets our own cluster. The drill always removes its block, even after Ctrl+C.
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
mode=${1:-}
case "$mode" in ''|--quick|--drill) ;; *) sed -n '2,8s/^# \{0,1\}//p' "$0"; exit 1 ;; esac
export KUBECONFIG=${KUBECONFIG:-$HOME/.kube/paylite-config}

out=$HOME/paylite-evidence
mkdir -p "$out"
log=$out/check-$(date +%Y%m%d-%H%M%S).txt
exec > >(tee -i "$log") 2>&1

names=() results=()
record() { names+=("$1"); results+=("$2"); echo "--> $2: $1"; }
step() { local name=$1; shift; echo; echo "=== $name"; if "$@"; then record "$name" PASS; else record "$name" FAIL; fi; }
finish() {
  local i failed=0
  echo; echo "=== Summary, $(date '+%Y-%m-%d %H:%M:%S')"
  for i in "${!names[@]}"; do
    printf '%-5s %s\n' "${results[$i]}" "${names[$i]}"
    [ "${results[$i]}" = PASS ] || failed=1
  done
  echo "Saved in $log"
  exit "$failed"
}

cluster_ready() {
  local nodes pods
  nodes=$(kubectl get nodes --no-headers --request-timeout=10s) || {
    echo "Cannot reach the cluster. Start it with: virsh start k8s-control; virsh start k8s-worker1"
    echo "Then wait two minutes and run this again."; return 1; }
  echo "$nodes"
  pods=$(kubectl -n paylite get pods --no-headers; kubectl -n monitoring get pods --no-headers)
  echo "$pods"
  [ "$(echo "$nodes" | awk '$2 != "Ready"' | wc -l)" -eq 0 ] &&
    [ "$(echo "$pods" | grep -c ' 1/1 *Running ')" -ge 6 ]
}

# Prints "active", "clear" or "error". Runs in a subshell so the connection to Loki closes each time.
alerts() (
  # shellcheck source=/dev/null
  . observability/scripts/loki-lib.sh || exit 1
  if firing PayLiteBruteForce || firing PayLiteSqlInjection; then echo active; else echo clear; fi
)
# An alert left over from an earlier attack would make the detection test pass by itself.
alerts_clear() {
  local state
  for _ in $(seq 1 28); do
    state=$(alerts); [ "$state" = clear ] && { echo "No alert is active."; return 0; }
    [ "$state" = active ] || { echo "Cannot read the alerts from Loki."; return 1; }
    echo "An alert from an earlier attack is still active. Waiting 15 s (about 5 minutes at most)..."
    sleep 15
  done
  return 1
}

attack_detected() { observability/scripts/simulate-attack.sh "$url"; }
attack_logged() {
  local lines n
  lines=$(kubectl -n paylite logs deployment/backend --since-time="$started" | grep '"msg":"login failed"')
  n=$(echo "$lines" | grep -c .)
  echo "$n failed logins logged since the attack started. Last one:"; echo "$lines" | tail -1
  [ "$n" -ge 25 ] && [[ "$lines" != *@* ]]
}

reachable() { [ "$(curl -s -m 5 -o /dev/null -w '%{http_code}' "$url/")" = 200 ]; }
unblock() { kubectl apply -f k8s/manifests/40-network-policies.yaml >/dev/null; }
attacker_blocked() {
  local me
  me=$(ip route get "$host" | sed -n 's/.* src \([0-9.]*\).*/\1/p')
  [ -n "$me" ] && reachable || { echo "The app must be reachable before the block."; return 1; }
  echo "Blocking the attacker, $me (this machine)"
  trap 'unblock; exit 130' INT TERM
  kubectl -n paylite patch networkpolicy frontend --type=json \
    -p "[{\"op\":\"add\",\"path\":\"/spec/ingress/0/from\",\"value\":[{\"ipBlock\":{\"cidr\":\"0.0.0.0/0\",\"except\":[\"$me/32\"]}}]}]" || return 1
  for _ in $(seq 1 5); do sleep 2; reachable || { echo "The attacker can no longer reach PayLite."; return 0; }; done
  echo "PayLite still answers."; return 1
}
recovered() {
  unblock || return 1
  trap - INT TERM
  for _ in $(seq 1 15); do reachable && { echo "PayLite answers again."; return 0; }; sleep 2; done
  return 1
}

echo "PayLite checks, $(date '+%Y-%m-%d %H:%M:%S')"
step "Cluster and pods are running" cluster_ready
[ "${results[0]}" = PASS ] || finish

host=$(kubectl -n paylite get pods -l app=frontend -o jsonpath='{.items[0].status.hostIP}')
port=$(kubectl -n paylite get service frontend -o jsonpath='{.spec.ports[0].nodePort}')
url=http://$host:$port

step "App, hardening and network rules" k8s/scripts/verify.sh "$url"
step "Logs, masking and alert rules" observability/scripts/verify.sh
[ "$mode" = --quick ] && finish

step "No alert before the attack" alerts_clear
# One minute of margin, in case the VM's clock differs slightly from this machine's.
started=$(date -u -d '1 minute ago' +%Y-%m-%dT%H:%M:%SZ) t0=$SECONDS
step "Both attacks are detected" attack_detected
echo "Detection took $((SECONDS - t0)) s from the start of the attack."
step "Attack is logged without email addresses" attack_logged
if [ "$mode" = --drill ]; then
  # attacker_blocked and recovered always run as a pair, so the block never stays.
  step "Attacker is blocked" attacker_blocked
  echo "Blocked $((SECONDS - t0)) s after the start of the attack."
  step "App recovers after the block is removed" recovered
  echo "Recovered $((SECONDS - t0)) s after the start of the attack."
fi
finish
