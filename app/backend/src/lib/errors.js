const logger = require('./logger');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
// Lets route handlers be async functions without try/catch.
const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  logger.error('request failed', { path: req.path, status });
  res.status(status).json({ error: { message: err.message, stack: err.stack } });
}
module.exports = { HttpError, asyncHandler, errorHandler };
