# Incident response plan (M7-10)

What the team does when PayLite is attacked. Run commands from the repo root, in a terminal where
`kubectl get nodes` works. Order matters: **save evidence before changing anything**.

## 1. Detect

| Alert (Grafana: Alerting, Alert rules) | Meaning | Severity |
|---|---|---|
| `PayLiteBruteForce` | more than 10 failed logins in 5 minutes | High. Critical if a login then succeeded |
| `PayLiteSqlInjection` | injection text in a transaction search | Critical if answered with status 200 or 500, High if 401 |

On the "PayLite security" dashboard, note:

- **Start time** of the red bars.
- **Attacker address**, in "Refused logins by source address".
- **Did it work?** Brute force: a successful login during the attack. Injection: the status in the log line.

Save the evidence. This folder contains personal data, so it stays outside the repo:

    mkdir -p ~/incident && chmod 700 ~/incident
    kubectl -n paylite logs deployment/frontend --timestamps > ~/incident/frontend.log
    kubectl -n paylite logs deployment/backend --timestamps > ~/incident/backend.log
    kubectl -n paylite exec statefulset/db -- pg_dump -U paylite paylite > ~/incident/database.sql

## 2. Contain

**Block the attacker's address.** Change the first line:

    ATTACKER=192.168.122.1
    kubectl -n paylite patch networkpolicy frontend --type=json -p "[{\"op\":\"add\",\"path\":\"/spec/ingress/0/from\",\"value\":[{\"ipBlock\":{\"cidr\":\"0.0.0.0/0\",\"except\":[\"$ATTACKER/32\"]}}]}]"

In our demo the attacker is the Mint host itself, so PayLite stops answering there until step 4.
`kubectl` keeps working.

**Freeze a targeted account:** log in as admin and use the user list, or:

    kubectl -n paylite exec statefulset/db -- psql -U paylite -d paylite -c "UPDATE users SET status='frozen' WHERE email='elena.rostova@example.com'"

A frozen account cannot send money, but can still log in and read its data.

**If the attack worked or is still going on,** take the site offline. The data is kept:

    kubectl -n paylite scale deployment/frontend --replicas=0

## 3. Eradicate

**Sign everyone out** by replacing the key that signs login tokens. Stolen tokens stop working:

    kubectl -n paylite patch secret backend-secrets -p "{\"stringData\":{\"JWT_SECRET\":\"$(openssl rand -hex 32)\"}}"
    kubectl -n paylite rollout restart deployment/backend

**If the database may have been read,** also replace its password. Run the block in one go:

    PW=$(openssl rand -hex 24)
    echo "ALTER USER paylite PASSWORD '$PW'" | kubectl -n paylite exec -i statefulset/db -- psql -q -U paylite -d paylite
    kubectl -n paylite patch secret db-credentials -p "{\"stringData\":{\"POSTGRES_PASSWORD\":\"$PW\"}}"
    kubectl -n paylite patch secret backend-secrets -p "{\"stringData\":{\"DATABASE_URL\":\"postgres://paylite:$PW@db:5432/paylite\"}}"
    kubectl -n paylite rollout restart deployment/backend
    unset PW

**Fix the cause in the code**, through a reviewed pull request:

| Attack | Fix |
|---|---|
| Brute force | limit login attempts per address and per account |
| SQL injection | pass the search text as a query parameter in `app/backend/src/modules/transactions/index.js` |

## 4. Recover

1. After a code fix, load the new images: `k8s/scripts/load-images.sh USER@WORKER_IP`
2. Redeploy. This also removes the address block and puts the frontend back online: `k8s/scripts/deploy.sh`
3. Check the app and its protections: `k8s/scripts/verify.sh http://WORKER_IP:30090`
4. Check the monitoring: `observability/scripts/verify.sh`
5. Look for money moved during the attack:

       kubectl -n paylite exec statefulset/db -- psql -U paylite -d paylite -c "SELECT id, from_wallet_id, to_wallet_id, amount, created_at FROM transactions WHERE created_at > now() - interval '1 day' ORDER BY id"

6. Unfreeze accounts once their owner has a new password. The app has no password reset yet.
7. Watch the dashboard for an hour.

## 5. Lessons learned

Within two days, the team fills this in:

| Question | Answer |
|---|---|
| When did it start, and when was it detected? | |
| How long until it was contained? | |
| What did the attacker reach? | |
| Why was it possible? | |
| What worked, and what was slow or missing? | |
| Actions, owners and dates | |

## Who does what

| Task | Owner |
|---|---|
| Detect, contain, recover | R4 |
| Find the cause and measure the impact | R2 |
| Fix the code | R3 |
| Review the fix and run the pipeline | R1 |

## Known limits

- Alerts appear in Grafana only. Nobody is notified by email or chat.
- Blocking one address does not stop an attacker who uses several.
- Freezing an account does not block its login.
