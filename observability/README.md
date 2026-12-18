# Monitoring PayLite

    PayLite pods -> log files on the node -> Promtail (masks) -> Loki (stores, checks alert rules) -> Grafana (shows)

| Step | Command (from the repo root) |
|---|---|
| Install | `observability/scripts/install.sh` |
| Check | `observability/scripts/verify.sh` |
| Demo attack | `observability/scripts/simulate-attack.sh http://WORKER_IP:30090` |
| Open Grafana | `http://WORKER_IP:30091`, user `admin`, dashboard "PayLite security" |

Grafana password (do not paste it anywhere):

    kubectl -n monitoring get secret grafana-admin -o jsonpath='{.data.password}' | base64 -d; echo

## Alerts

| Alert | Fires when |
|---|---|
| `PayLiteBruteForce` | more than 10 failed logins in 5 minutes |
| `PayLiteSqlInjection` | a transaction search contains `'`, `--` or `union select`-style text |

Rules: `config/alert-rules.yaml`. Both clear by themselves about 5 minutes after the attack stops.

## Fields that must never appear in the logs (M7-07)

Passwords and password hashes, login tokens, the Authorization header, secrets, IBANs, email addresses.

1. The app redacts fields by name (`app/backend/src/lib/logger.js`).
2. Promtail masks emails, IBANs, tokens and passwords by pattern before storage (`config/promtail.yaml`).
3. `verify.sh` searches the stored logs for emails, IBANs and tokens.

## Limits

- The raw log files on the node still contain email addresses: the app logs them on a failed login, and
  masking happens afterwards. Removing the field in the app is the complete fix.
- Alerts are shown in Grafana, not sent by email or chat.
- The injection rule matches text patterns. It misses obfuscated attacks and flags names like O'Brien.
- The brute-force rule counts all users together, so it cannot tell which account is targeted.
- Promtail is end-of-life (no more security fixes). Grafana Alloy is its replacement.
- Promtail runs as root, because only root can read the node's log files. It has no Linux capabilities,
  a read-only filesystem, read-only access to the logs and no Kubernetes API access.
- Logs are kept for 7 days. Grafana changes made in the browser are lost when its pod restarts.
