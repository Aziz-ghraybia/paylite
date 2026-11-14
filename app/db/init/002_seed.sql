-- Fictitious demo data only. Every demo account uses the same fictitious password (see README).
INSERT INTO users (id, full_name, email, password_hash, role, phone, created_at) VALUES
  (1, 'Elena Rostova', 'elena.rostova@example.com', '$2a$10$65nBtmLKdjfaETc0FCZ85eqsx0zwPqBect002izpp9JolWxXjr53W', 'user', '+33 6 12 34 56 78', '2026-01-10'),
  (2, 'Lucas Weber', 'lucas.weber@example.com', '$2a$10$65nBtmLKdjfaETc0FCZ85eqsx0zwPqBect002izpp9JolWxXjr53W', 'user', '+49 152 5550 0101', '2026-01-14'),
  (3, 'Sophie Martin', 'sophie.martin@example.com', '$2a$10$65nBtmLKdjfaETc0FCZ85eqsx0zwPqBect002izpp9JolWxXjr53W', 'user', '+33 6 98 76 54 32', '2026-02-02'),
  (4, 'Marco Rossi', 'marco.rossi@example.com', '$2a$10$65nBtmLKdjfaETc0FCZ85eqsx0zwPqBect002izpp9JolWxXjr53W', 'user', '+39 333 555 0142', '2026-02-19'),
  (5, 'Amira Haddad', 'amira.haddad@example.com', '$2a$10$65nBtmLKdjfaETc0FCZ85eqsx0zwPqBect002izpp9JolWxXjr53W', 'user', '+33 7 11 22 33 44', '2026-03-05'),
  (6, 'Admin Demo', 'admin@example.com', '$2a$10$65nBtmLKdjfaETc0FCZ85eqsx0zwPqBect002izpp9JolWxXjr53W', 'admin', '', '2026-01-02');

INSERT INTO wallets (id, user_id, iban, balance) VALUES
  (1, 1, 'FR76 3000 6000 0112 3456 7890 189', 4850.75),
  (2, 2, 'DE89 3704 0044 0532 0130 02', 920.10),
  (3, 3, 'FR76 3000 6000 0198 7654 3210 275', 1310.40),
  (4, 4, 'IT60 X054 2811 1010 0000 0123 457', 275.00),
  (5, 5, 'ES91 2100 0418 4502 0005 1333', 3120.00),
  (6, 6, 'FR76 3000 6000 0100 0000 0000 001', 0.00);

INSERT INTO transactions (id, from_wallet_id, to_wallet_id, amount, note, status, created_at) VALUES
  (1, 2, 1, 42.50, 'Dinner split', 'completed', now() - interval '0 days' - interval '0 hours'),
  (2, 1, 3, 17.99, 'Streaming subscription', 'completed', now() - interval '0 days' - interval '3 hours'),
  (3, 1, 4, 8.40, 'Coffee and pastries', 'completed', now() - interval '1 days' - interval '6 hours'),
  (4, 3, 1, 150.00, 'Concert tickets', 'completed', now() - interval '1 days' - interval '9 hours'),
  (5, 1, 2, 64.50, 'Train tickets', 'completed', now() - interval '2 days' - interval '12 hours'),
  (6, 5, 1, 1280.00, 'Freelance invoice 1042', 'completed', now() - interval '3 days' - interval '15 hours'),
  (7, 1, 5, 129.90, 'Electronics order', 'completed', now() - interval '3 days' - interval '18 hours'),
  (8, 4, 1, 89.95, 'Refund for returned item', 'completed', now() - interval '4 days' - interval '1 hours'),
  (9, 1, 3, 34.20, 'Groceries', 'completed', now() - interval '5 days' - interval '4 hours'),
  (10, 2, 1, 200.00, 'Rent share', 'completed', now() - interval '6 days' - interval '7 hours'),
  (11, 1, 2, 150.00, 'Weekend trip deposit', 'pending', now() - interval '6 days' - interval '10 hours'),
  (12, 3, 4, 60.00, 'Birthday gift', 'completed', now() - interval '7 days' - interval '13 hours'),
  (13, 1, 4, 25.00, 'Book club', 'completed', now() - interval '8 days' - interval '16 hours'),
  (14, 5, 2, 310.00, 'Project payment', 'completed', now() - interval '9 days' - interval '19 hours'),
  (15, 1, 3, 75.00, 'Gym membership', 'completed', now() - interval '10 days' - interval '2 hours'),
  (16, 2, 3, 18.50, 'Lunch', 'completed', now() - interval '11 days' - interval '5 hours'),
  (17, 1, 5, 500.00, 'Savings transfer', 'failed', now() - interval '12 days' - interval '8 hours'),
  (18, 4, 1, 45.00, 'Movie night', 'completed', now() - interval '13 days' - interval '11 hours'),
  (19, 1, 2, 22.00, 'Pizza', 'completed', now() - interval '14 days' - interval '14 hours'),
  (20, 3, 1, 95.00, 'Shared utilities', 'pending', now() - interval '15 days' - interval '17 hours'),
  (21, 5, 4, 140.00, 'Design work', 'completed', now() - interval '16 days' - interval '0 hours'),
  (22, 1, 4, 12.75, 'Parking', 'completed', now() - interval '18 days' - interval '3 hours'),
  (23, 2, 5, 80.00, 'Gift card', 'completed', now() - interval '20 days' - interval '6 hours'),
  (24, 1, 3, 300.00, 'Car repair share', 'pending', now() - interval '22 days' - interval '9 hours'),
  (25, 4, 2, 55.00, 'Board game', 'completed', now() - interval '25 days' - interval '12 hours');

INSERT INTO links (user_id, name, url, last_status) VALUES
  (1, 'Demo webhook', 'https://example.com/hook', 'ok'),
  (1, 'Sandbox status page', 'https://example.org/status', 'ok');

SELECT setval(pg_get_serial_sequence('users','id'), (SELECT max(id) FROM users));
SELECT setval(pg_get_serial_sequence('wallets','id'), (SELECT max(id) FROM wallets));
SELECT setval(pg_get_serial_sequence('transactions','id'), (SELECT max(id) FROM transactions));
