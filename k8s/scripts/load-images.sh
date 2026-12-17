#!/usr/bin/env bash
# Builds both images here and copies them into containerd on each node.
# Usage: k8s/scripts/load-images.sh user@NODE_IP [user@NODE_IP ...]
set -euo pipefail
[ "$#" -gt 0 ] || { echo "Usage: $0 user@NODE_IP [user@NODE_IP ...]" >&2; exit 1; }
cd "$(dirname "$0")/../.."
docker build -t paylite/backend:v0 app/backend
docker build -t paylite/frontend:v0 app/frontend
tar=$(mktemp --suffix=.tar)
trap 'rm -f "$tar"' EXIT
docker save -o "$tar" paylite/backend:v0 paylite/frontend:v0
for node in "$@"; do
  echo "== $node"
  scp "$tar" "$node:paylite-images.tar"
  ssh -t "$node" 'sudo ctr -n k8s.io images import paylite-images.tar && rm -f paylite-images.tar'
done
