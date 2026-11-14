const express = require('express');
const axios = require('axios');
const db = require('../../lib/db');
const { authenticate } = require('../../lib/auth');
const { HttpError, asyncHandler } = require('../../lib/errors');

const router = express.Router();
router.use(authenticate);
const mine = async (req) => {
  const l = (await db.query('SELECT * FROM links WHERE id = $1 AND user_id = $2', [parseInt(req.params.id, 10) || 0, req.user.id])).rows[0];
  if (!l) throw new HttpError(404, 'Link not found');
  return l;
};

router.get('/', asyncHandler(async (req, res) => {
  const r = await db.query('SELECT id, name, url, last_status FROM links WHERE user_id = $1 ORDER BY id', [req.user.id]);
  res.json(r.rows.map(l => ({ id: l.id, name: l.name, url: l.url, lastStatus: l.last_status })));
}));

router.post('/', asyncHandler(async (req, res) => {
  const { name, url } = req.body;
  if (!name || !url) throw new HttpError(400, 'Name and URL are required');
  try { new URL(url); } catch { throw new HttpError(400, 'Invalid URL'); }
  const r = await db.query('INSERT INTO links (user_id, name, url) VALUES ($1, $2, $3) RETURNING id', [req.user.id, String(name).slice(0, 100), url]);
  res.status(201).json({ id: r.rows[0].id });
}));

router.post('/:id/test', asyncHandler(async (req, res) => {
  const link = await mine(req), started = Date.now();
  let status = 'ok';
  try { await axios.get(link.url, { timeout: 5000 }); } catch { status = 'failed'; }
  await db.query('UPDATE links SET last_status = $1 WHERE id = $2', [status, link.id]);
  res.json({ status, responseTimeMs: Date.now() - started });
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  const link = await mine(req);
  await db.query('DELETE FROM links WHERE id = $1', [link.id]);
  res.status(204).end();
}));
module.exports = router;
