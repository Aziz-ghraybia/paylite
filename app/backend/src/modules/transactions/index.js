const express = require('express');
const db = require('../../lib/db');
const paging = require('../../lib/paging');
const { authenticate } = require('../../lib/auth');
const { HttpError, asyncHandler } = require('../../lib/errors');

const router = express.Router();
router.get('/wallets/:walletId/transactions', authenticate, asyncHandler(async (req, res) => {
  const wid = parseInt(req.params.walletId, 10);
  if (!wid) throw new HttpError(400, 'Invalid wallet id');
  const { limit, offset } = paging(req.query), params = [wid], dir = req.query.direction;
  let where = dir === 'sent' ? ' AND t.from_wallet_id = $1' : dir === 'received' ? ' AND t.to_wallet_id = $1' : '';
  if (['completed', 'pending', 'failed'].includes(req.query.status)) { params.push(req.query.status); where += ` AND t.status = $${params.length}`; }
  const search = req.query.search || '';
  if (search) where += ` AND (t.note ILIKE '%${search}%' OR cu.full_name ILIKE '%${search}%')`;
  const from = `FROM transactions t JOIN wallets cw ON cw.id = CASE WHEN t.from_wallet_id = $1 THEN t.to_wallet_id ELSE t.from_wallet_id END JOIN users cu ON cu.id = cw.user_id WHERE (t.from_wallet_id = $1 OR t.to_wallet_id = $1)${where}`;
  const total = await db.query(`SELECT count(*)::int AS n ${from}`, params);
  const rows = await db.query(`SELECT t.id, t.created_at, t.amount, t.note, t.status, t.from_wallet_id, cu.full_name AS cname, cw.iban AS ciban ${from} ORDER BY t.created_at DESC, t.id DESC LIMIT ${limit} OFFSET ${offset}`, params);
  res.json({
    total: total.rows[0].n,
    items: rows.rows.map(r => ({ id: r.id, createdAt: r.created_at, direction: r.from_wallet_id === wid ? 'out' : 'in', counterpartyName: r.cname, counterpartyIban: r.ciban, amount: Number(r.amount), currency: 'EUR', note: r.note, status: r.status }))
  });
}));
module.exports = router;
