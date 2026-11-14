const express = require('express');
const db = require('../../lib/db');
const paging = require('../../lib/paging');
const logger = require('../../lib/logger');
const { authenticate, requireAdmin } = require('../../lib/auth');
const { HttpError, asyncHandler } = require('../../lib/errors');

const router = express.Router();
router.use(authenticate);

const USER_SQL = 'SELECT u.id, u.full_name, u.email, u.role, u.status, u.created_at, COALESCE(w.balance, 0) AS balance FROM users u LEFT JOIN wallets w ON w.user_id = u.id';
const shape = u => ({ id: u.id, fullName: u.full_name, email: u.email, role: u.role, status: u.status, balance: Number(u.balance), createdAt: u.created_at });

router.get('/users', requireAdmin, asyncHandler(async (req, res) => {
  const r = await db.query(`${USER_SQL} WHERE (u.full_name ILIKE $1 OR u.email ILIKE $1) ORDER BY u.id`, [`%${req.query.search || ''}%`]);
  res.json(r.rows.map(shape));
}));

const setStatus = (status, action) => asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id, 10) || 0;
  const target = (await db.query('SELECT id, role FROM users WHERE id = $1', [id])).rows[0];
  if (!target) throw new HttpError(404, 'User not found');
  if (target.role === 'admin') throw new HttpError(400, 'Admin accounts cannot be frozen');
  await db.query('UPDATE users SET status = $1 WHERE id = $2', [status, id]);
  await db.query('INSERT INTO audit_log (admin_id, action, target_user_id, reason, note) VALUES ($1, $2, $3, $4, $5)',
    [req.user.id, action, id, String(req.body.reason || '').slice(0, 200), String(req.body.note || '').slice(0, 500)]);
  logger.info(`account ${action}`, { adminId: req.user.id, targetUserId: id });
  res.json(shape((await db.query(`${USER_SQL} WHERE u.id = $1`, [id])).rows[0]));
});
router.post('/users/:id/freeze', requireAdmin, setStatus('frozen', 'freeze'));
router.post('/users/:id/unfreeze', requireAdmin, setStatus('active', 'unfreeze'));

router.get('/transactions', asyncHandler(async (req, res) => {
  const { limit, offset } = paging(req.query), params = [`%${req.query.search || ''}%`];
  let where = '(t.note ILIKE $1 OR fu.full_name ILIKE $1 OR tu.full_name ILIKE $1)';
  if (['completed', 'pending', 'failed'].includes(req.query.status)) { params.push(req.query.status); where += ' AND t.status = $2'; }
  const from = `FROM transactions t JOIN wallets fw ON fw.id = t.from_wallet_id JOIN users fu ON fu.id = fw.user_id JOIN wallets tw ON tw.id = t.to_wallet_id JOIN users tu ON tu.id = tw.user_id WHERE ${where}`;
  const total = await db.query(`SELECT count(*)::int AS n ${from}`, params);
  const rows = await db.query(`SELECT t.id, t.created_at, t.amount, t.note, t.status, fu.full_name AS fname, tu.full_name AS tname ${from} ORDER BY t.created_at DESC, t.id DESC LIMIT ${limit} OFFSET ${offset}`, params);
  res.json({ total: total.rows[0].n, items: rows.rows.map(r => ({ id: r.id, createdAt: r.created_at, fromName: r.fname, toName: r.tname, amount: Number(r.amount), note: r.note, status: r.status })) });
}));
module.exports = router;
