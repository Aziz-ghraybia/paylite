#!/usr/bin/env bash
# Checks the configs with the real programs, then installs Loki, Promtail and Grafana.
# Safe to run again. Needs kubectl and Docker.
set -euo pipefail
cd "$(dirname "$0")/.."
ns=monitoring

echo "== Checking configs (downloads two images the first time)"
chmod a+rx config; chmod a+r config/*
docker run --rm -v "$PWD/config:/c:ro" grafana/loki:3.6.23 -config.file=/c/loki.yaml -verify-config
docker run --rm -v "$PWD/config:/c:ro" grafana/promtail:3.6.11 -config.file=/c/promtail.yaml -check-syntax

echo "== Installing"
kubectl apply -f manifests/00-namespace.yaml
if [ -z "$(kubectl -n "$ns" get secret grafana-admin --ignore-not-found -o name)" ]; then
  printf 'password=%s\n' "$(openssl rand -hex 12)" |
    kubectl -n "$ns" create secret generic grafana-admin --from-env-file=/dev/stdin
fi
configmap() { kubectl -n "$ns" create configmap "$@" --dry-run=client -o yaml | kubectl apply -f -; }
configmap loki-config --from-file=config/loki.yaml --from-file=config/alert-rules.yaml
configmap promtail-config --from-file=config/promtail.yaml
configmap grafana-config --from-file=config/grafana-datasource.yaml \
  --from-file=config/grafana-dashboards.yaml --from-file=config/dashboard-paylite.json
kubectl apply -f manifests/
kubectl -n "$ns" rollout restart deployment/loki daemonset/promtail deployment/grafana
for w in deployment/loki daemonset/promtail deployment/grafana; do
  kubectl -n "$ns" rollout status "$w" --timeout=5m
done
kubectl -n "$ns" get pods,svc,pvc
