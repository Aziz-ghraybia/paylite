const express = require('express');
const db = require('../../lib/db');
const logger = require('../../lib/logger');
const { authenticate } = require('../../lib/auth');
const { HttpError, asyncHandler } = require('../../lib/errors');

const router = express.Router();
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount), note = String(req.body.note || '').slice(0, 140);
  if (!Number.isFinite(amount)) throw new HttpError(400, 'Invalid amount');
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const s = (await client.query('SELECT w.id, w.balance, u.status FROM wallets w JOIN users u ON u.id = w.user_id WHERE w.user_id = $1 FOR UPDATE OF w', [req.user.id])).rows[0];
    if (!s) throw new HttpError(404, 'Wallet not found');
    if (s.status === 'frozen') throw new HttpError(403, 'Your account is frozen');
    const r = (await client.query('SELECT id FROM wallets WHERE iban = $1', [String(req.body.toIban || '').trim()])).rows[0];
    if (!r) throw new HttpError(404, 'Recipient not found');
    if (r.id === s.id) throw new HttpError(400, 'You cannot send money to yourself');
    if (Number(s.balance) < amount) throw new HttpError(400, 'Insufficient balance');
    await client.query('UPDATE wallets SET balance = balance - $1 WHERE id = $2', [amount, s.id]);
    await client.query('UPDATE wallets SET balance = balance + $1 WHERE id = $2', [amount, r.id]);
    const t = (await client.query('INSERT INTO transactions (from_wallet_id, to_wallet_id, amount, note) VALUES ($1, $2, $3, $4) RETURNING id, created_at', [s.id, r.id, amount, note])).rows[0];
    await client.query('COMMIT');
    logger.info('transfer completed', { transactionId: t.id, amount });
    res.status(201).json({ id: t.id, reference: `TX-${t.id}`, createdAt: t.created_at });
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
}));
module.exports = router;
