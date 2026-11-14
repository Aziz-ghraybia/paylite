const express = require('express');
const db = require('../../lib/db');
const { authenticate } = require('../../lib/auth');
const { HttpError, asyncHandler } = require('../../lib/errors');

const router = express.Router();
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const w = (await db.query('SELECT w.id, w.iban, w.balance, w.currency, u.status FROM wallets w JOIN users u ON u.id = w.user_id WHERE w.user_id = $1', [req.user.id])).rows[0];
  if (!w) throw new HttpError(404, 'Wallet not found');
  res.json({ walletId: w.id, iban: w.iban, balance: Number(w.balance), currency: w.currency, status: w.status });
}));
module.exports = router;
