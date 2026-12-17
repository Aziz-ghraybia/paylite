#!/usr/bin/env bash
# Deploys PayLite to the current kubectl context. Safe to run again.
set -euo pipefail
cd "$(dirname "$0")/../.."
ns=paylite
echo "Cluster: $(kubectl config current-context)"
if [[ "$(kubectl get storageclass -o yaml)" != *'is-default-class: "true"'* ]]; then
  echo "No default StorageClass: the database volume would stay Pending. See k8s/README.md, step 3." >&2
  exit 1
fi
kubectl apply -f k8s/manifests/00-namespace.yaml
k8s/scripts/create-secrets.sh
kubectl -n "$ns" create configmap db-init --from-file=app/db/init --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f k8s/manifests/
# Same image tag each time, so restart to pick up freshly loaded images.
kubectl -n "$ns" rollout restart deployment/backend deployment/frontend
kubectl -n "$ns" rollout status statefulset/db --timeout=5m
kubectl -n "$ns" rollout status deployment/backend --timeout=3m
kubectl -n "$ns" rollout status deployment/frontend --timeout=3m
kubectl -n "$ns" get pods,svc,pvc -o wide
