const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../lib/db');
const config = require('../../lib/config');
const logger = require('../../lib/logger');
const { HttpError, asyncHandler } = require('../../lib/errors');

const router = express.Router();
const fakeIban = () => 'FR76 3000 6000 ' + Array.from({ length: 4 }, () => String(Math.floor(Math.random() * 10000)).padStart(4, '0')).join(' ') + ' 000';
const clean = e => String(e || '').toLowerCase().trim();

router.post('/register', asyncHandler(async (req, res) => {
  const { fullName, password } = req.body, email = clean(req.body.email);
  if (!fullName || !email || !password) throw new HttpError(400, 'Full name, email and password are required');
  if ((await db.query('SELECT 1 FROM users WHERE email = $1', [email])).rowCount) throw new HttpError(409, 'Email already registered');
  const hash = await bcrypt.hash(String(password), 10);
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const u = await client.query('INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING id', [fullName, email, hash]);
    await client.query('INSERT INTO wallets (user_id, iban) VALUES ($1, $2)', [u.rows[0].id, fakeIban()]);
    await client.query('COMMIT');
    res.status(201).json({ id: u.rows[0].id });
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
}));

router.post('/login', asyncHandler(async (req, res) => {
  const email = clean(req.body.email);
  const u = (await db.query('SELECT id, full_name, email, password_hash, role FROM users WHERE email = $1', [email])).rows[0];
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.password_hash))) {
    logger.warn('login failed', { userId: u?.id, ip: req.ip });
    throw new HttpError(401, 'Invalid email or password');
  }
  const token = jwt.sign({ id: u.id, role: u.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  logger.info('login ok', { userId: u.id });
  res.json({ token, user: { id: u.id, email: u.email, fullName: u.full_name, role: u.role } });
}));
module.exports = router;
