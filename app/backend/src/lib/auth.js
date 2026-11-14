const jwt = require('jsonwebtoken');
const config = require('./config');
const { HttpError } = require('./errors');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, 'Authentication required'));
  try { req.user = jwt.verify(token, config.jwtSecret); next(); } catch { next(new HttpError(401, 'Session expired')); }
}
const requireAdmin = (req, res, next) => (req.user.role === 'admin' ? next() : next(new HttpError(403, 'Forbidden')));
module.exports = { authenticate, requireAdmin };
