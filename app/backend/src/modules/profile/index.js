const express = require('express');
const _ = require('lodash');
const db = require('../../lib/db');
const { authenticate } = require('../../lib/auth');
const { HttpError, asyncHandler } = require('../../lib/errors');

const DEFAULTS = { currency: 'EUR', language: 'en', notifications: { transactions: true, security: true, marketing: false } };
const shape = u => ({ email: u.email, role: u.role, createdAt: u.created_at, fullName: u.full_name, phone: u.phone, preferences: u.preferences });
const router = express.Router();

router.get('/', authenticate, asyncHandler(async (req, res) => {
  const u = (await db.query('SELECT * FROM users WHERE id = $1', [req.user.id])).rows[0];
  if (!u) throw new HttpError(404, 'User not found');
  res.json(shape(u));
}));

// Applies each preference as a path, e.g. { "notifications.marketing": true }, or a nested object
// such as { notifications: { marketing: true } } flattened the same way. Lets the frontend update a
// single nested setting without resending the whole preferences object.
function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj || {})) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, path, out); else out[path] = v;
  }
  return out;
}

router.put('/', authenticate, asyncHandler(async (req, res) => {
  const { fullName, phone, preferences } = req.body;
  if (!fullName || typeof fullName !== 'string') throw new HttpError(400, 'Full name is required');
  const current = (await db.query('SELECT preferences FROM users WHERE id = $1', [req.user.id])).rows[0];
  const prefs = _.cloneDeep(current.preferences || DEFAULTS);
  for (const [path, value] of Object.entries(flatten(preferences))) _.set(prefs, path, value);
  const r = await db.query('UPDATE users SET full_name = $1, phone = $2, preferences = $3 WHERE id = $4 RETURNING *', [fullName, String(phone || ''), JSON.stringify(prefs), req.user.id]);
  res.json(shape(r.rows[0]));
}));
module.exports = router;
