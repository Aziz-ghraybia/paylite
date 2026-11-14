CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user'   CHECK (role IN ('user', 'admin')),
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'frozen')),
  phone         TEXT NOT NULL DEFAULT '',
  preferences   JSONB NOT NULL DEFAULT '{"currency":"EUR","language":"en","notifications":{"transactions":true,"security":true,"marketing":false}}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE wallets (
  id       SERIAL PRIMARY KEY,
  user_id  INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  iban     TEXT NOT NULL UNIQUE,
  balance  NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'EUR'
);

CREATE TABLE transactions (
  id             SERIAL PRIMARY KEY,
  from_wallet_id INTEGER NOT NULL REFERENCES wallets(id),
  to_wallet_id   INTEGER NOT NULL REFERENCES wallets(id),
  amount         NUMERIC(12,2) NOT NULL,
  note           TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'pending', 'failed')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX transactions_from_idx ON transactions(from_wallet_id);
CREATE INDEX transactions_to_idx   ON transactions(to_wallet_id);

CREATE TABLE links (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  url         TEXT NOT NULL,
  last_status TEXT NOT NULL DEFAULT 'ok'
);

CREATE TABLE audit_log (
  id             SERIAL PRIMARY KEY,
  admin_id       INTEGER NOT NULL REFERENCES users(id),
  action         TEXT NOT NULL,
  target_user_id INTEGER NOT NULL REFERENCES users(id),
  reason         TEXT NOT NULL DEFAULT '',
  note           TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
