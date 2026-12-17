# PayLite on Kubernetes

    browser -> NodePort 30090 -> frontend (nginx) -> backend:3000 -> db:5432 (PostgreSQL, 1 Gi volume)

Run everything from the repo root, on the machine that has Docker and the code.
Replace `USER`, `CONTROL_IP` and `WORKER_IP` with your own values.

## 1. Start the VMs and connect kubectl

    virsh start k8s-control; virsh start k8s-worker1
    virsh domifaddr k8s-control; virsh domifaddr k8s-worker1

    mkdir -p ~/.kube
    scp USER@CONTROL_IP:.kube/config ~/.kube/paylite-config
    chmod 600 ~/.kube/paylite-config
    export KUBECONFIG=~/.kube/paylite-config
    kubectl get nodes

Every node must be `Ready`. If kubectl is missing here, copy the cluster's own version:
`scp USER@CONTROL_IP:/usr/bin/kubectl /tmp/ && sudo install /tmp/kubectl /usr/local/bin/kubectl`.
The kubeconfig is an admin credential: never commit it.

## 2. Build the images and load them on the nodes

    k8s/scripts/load-images.sh USER@WORKER_IP

List every node that can run pods. Pods use `imagePullPolicy: Never`, so a node without the images
shows `ErrImageNeverPull`. No registry is involved, so the vulnerable images are never published.

## 3. Storage (once)

    kubectl get storageclass

If none is marked `(default)`, install Rancher's local-path provisioner:

    kubectl apply -f https://raw.githubusercontent.com/rancher/local-path-provisioner/v0.0.32/deploy/local-path-storage.yaml
    kubectl patch storageclass local-path -p '{"metadata":{"annotations":{"storageclass.kubernetes.io/is-default-class":"true"}}}'

## 4. Deploy and check

    k8s/scripts/deploy.sh
    k8s/scripts/verify.sh http://WORKER_IP:30090

Then open `http://WORKER_IP:30090`. Both scripts can be run again at any time. After a code change,
repeat step 2, then `deploy.sh`.

## Hardening

| Backlog | Where |
|---|---|
| M6-01 namespace | `00-namespace.yaml`, with Pod Security "restricted" enforced |
| M6-02 manifests and probes | `10-`, `20-`, `30-*.yaml`; the API's health path is `/api/v1/health` |
| M6-03 securityContext | every pod: non-root, no privilege escalation, all capabilities dropped, read-only root filesystem |
| M6-04 runtime secrets | `scripts/create-secrets.sh`: random values, created in the cluster, never in a file |
| M6-05 segmentation | `40-network-policies.yaml`: default deny, then only the paths in the diagram |
| M6-06 still works | `scripts/verify.sh` |

**Limits.** NetworkPolicies only work if the network plugin enforces them (Calico and Cilium do,
plain Flannel does not): `verify.sh` fails its last check if not. Secrets are only base64-encoded in
etcd unless encryption at rest is enabled. `/api/v1/health` does not check the database. The backend
may reach public web addresses on ports 80/443, because the "links" feature needs it; private ranges are blocked.

## If something fails

    kubectl -n paylite get pods
    kubectl -n paylite describe pod POD
    kubectl -n paylite logs POD

| Symptom | Likely cause |
|---|---|
| `ErrImageNeverPull` | images not loaded on that node (step 2) |
| db `Pending` | no default StorageClass (step 3) |
| page loads but the API returns 502 | frontend image built before the `BACKEND_HOST` change; repeat step 2 and deploy |
| db `ImagePullBackOff` | the node has no internet access to pull `postgres:16` |

To reset the demo data (**this deletes the database**): `kubectl delete namespace paylite`, then run `deploy.sh`.
