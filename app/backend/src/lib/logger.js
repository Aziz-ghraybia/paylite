// One structured JSON logger. Sensitive field names are never written.
const FORBIDDEN = new Set(['password', 'passwordhash', 'password_hash', 'token', 'authorization', 'secret', 'jwt', 'iban']);

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, FORBIDDEN.has(k.toLowerCase()) ? '[redacted]' : redact(v)]));
  }
  return value;
}
const write = (level, msg, fields = {}) =>
  process.stdout.write(JSON.stringify({ ts: new Date().toISOString(), level, msg, ...redact(fields) }) + '\n');

module.exports = { info: (m, f) => write('info', m, f), warn: (m, f) => write('warn', m, f), error: (m, f) => write('error', m, f) };
