# Secrets: handling and rotation

No secret is stored in this repository. Every value in the repo (`.env`, seed data, `JWT_SECRET`
examples) is **fictitious** and only used for local Docker Compose. This folder holds documentation only.

## 1. Where secrets live

| Secret | Keys | Created by | Used by |
|---|---|---|---|
| `db-credentials` | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | `k8s/scripts/create-secrets.sh` | db (StatefulSet) |
| `backend-secrets` | `DATABASE_URL`, `JWT_SECRET` | `k8s/scripts/create-secrets.sh` | backend (Deployment) |

- Values are random (`openssl rand -hex`) and are created **directly in the cluster**. They are never
  written to a file and never printed.
- Pods receive them as environment variables (`envFrom: secretRef`). No manifest contains a value.
- CI/CD runtime variables are stored as **protected, masked GitLab CI/CD variables**, not in `.gitlab-ci.yml`.
- Never paste a secret value into a log, a report, a screenshot or the defense. Show key names only.

## 2. Planned rotation (no incident)

Order: **replace, restart, verify.**

```bash
# 1. Replace: delete both secrets so create-secrets.sh generates new random ones
kubectl -n paylite delete secret backend-secrets db-credentials

# 2. The database keeps the OLD password inside its volume, so the demo database is reset
#    (demo data only; it is re-seeded from app/db/init)
kubectl -n paylite delete statefulset db
kubectl -n paylite delete pvc data-db-0

# 3. Recreate everything: new secrets, db re-initialised, backend and frontend restarted
bash k8s/scripts/deploy.sh

# 4. Verify
bash k8s/scripts/verify.sh http://localhost:30090
```

Effects: all issued JWTs become invalid (everyone must log in again) and the demo data is reset.

### Variant that keeps the data (not yet tested by the team: test before relying on it)

```bash
pw=$(openssl rand -hex 24)
# change the password inside PostgreSQL (via stdin, so it is not visible in process arguments)
echo "ALTER USER paylite PASSWORD '$pw';" | kubectl -n paylite exec -i db-0 -- psql -U paylite -d paylite
# update both secrets, then restart the backend
kubectl -n paylite create secret generic db-credentials \
  --from-literal=POSTGRES_USER=paylite --from-literal=POSTGRES_PASSWORD="$pw" --from-literal=POSTGRES_DB=paylite \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n paylite create secret generic backend-secrets \
  --from-literal=DATABASE_URL="postgres://paylite:$pw@db:5432/paylite" --from-literal=JWT_SECRET="$(openssl rand -hex 32)" \
  --dry-run=client -o yaml | kubectl apply -f -
kubectl -n paylite rollout restart deployment/backend
unset pw
```

## 3. Exposed secret (incident procedure)

A fictitious secret was committed to the repository (this is also the demo case for the pipeline).
**The order matters: revoke first, clean second, confirm third.**

1. **Revoke / replace first.** Assume the value is compromised the moment it was pushed. Rotate it as
   in section 2, and update the protected CI/CD variable if it was used there. Cleaning the history
   first would leave a still-valid secret in every clone and fork.
2. **Remove it from the code.** Replace the hardcoded value with a read from the environment
   (for example `process.env.JWT_SECRET`) in a normal merge request.
3. **Clean the git history.** Deleting the file in a new commit is not enough, the old commits still
   contain it.
   ```bash
   git filter-repo --replace-text <(echo 'THE_EXPOSED_VALUE==>REMOVED')   # or BFG Repo-Cleaner
   git push --force --all && git push --force --tags
   ```
   Then every teammate re-clones (old clones still hold the secret). Ask GitLab to expire cached
   views and run housekeeping if the project is hosted.
4. **Confirm with the scanner** (history included, values redacted in the output):
   ```bash
   gitleaks detect --source . --config ci/.gitleaks.toml --redact
   ```
   Expected result: no leaks found, and the pipeline's secrets stage is green again.
5. **Record it.** Add the date, what was exposed (name only), when it was replaced and who did it
   to the incident log (`security/incident-response.md`).

## 4. Verification checklist

- [ ] `kubectl -n paylite get secret` shows both secrets with a new age
- [ ] `verify.sh` ends with "All checks passed"
- [ ] An old JWT is rejected (401), a new login works
- [ ] `gitleaks detect --redact` reports no leaks
- [ ] `git grep` for the old value returns nothing (do not paste the value in the report)

## 5. Known limits (state them in the report)

- Kubernetes Secrets are only **base64-encoded** in etcd unless encryption at rest is enabled. Anyone
  with `get secret` rights in the namespace can read them.
- Pods read secrets as environment variables, which can leak through crash dumps or `/proc`. Mounting
  them as files is slightly safer.
- Rotation here is manual. A production setup would use an external secret manager (Vault, External
  Secrets, Sealed Secrets) with automatic rotation.
- `create-secrets.sh` refuses to run if only one of the two secrets exists, to avoid a password
  mismatch between the backend and the database.
