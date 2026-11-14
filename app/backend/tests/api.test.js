// Functional API tests. They need a freshly seeded database (they change data), so they only run when DATABASE_URL is set.
const test = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

const skip = !process.env.DATABASE_URL && 'DATABASE_URL not set';
let base, server;
const call = async (method, path, body, token) => {
  const r = await fetch(base + '/api/v1' + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, body: r.status === 204 ? null : await r.json() };
};
const login = async (email) => (await call('POST', '/auth/login', { email, password: 'PayLite-Demo-1' })).body.token;

test.before(async () => { server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`; });
test.after(async () => { server.close(); if (!skip) await require('../src/lib/db').pool.end(); });

test('auth: login, bad password, register', { skip }, async () => {
  const ok = await call('POST', '/auth/login', { email: 'elena.rostova@example.com', password: 'PayLite-Demo-1' });
  assert.strictEqual(ok.status, 200); assert.ok(ok.body.token); assert.strictEqual(ok.body.user.role, 'user');
  assert.strictEqual((await call('POST', '/auth/login', { email: 'elena.rostova@example.com', password: 'wrong' })).status, 401);
  assert.strictEqual((await call('POST', '/auth/register', { fullName: 'New Person', email: 'new.person@example.com', password: 'a-fake-pass-1' })).status, 201);
  assert.strictEqual((await call('POST', '/auth/register', { fullName: 'New Person', email: 'new.person@example.com', password: 'a-fake-pass-1' })).status, 409);
  assert.strictEqual((await call('GET', '/wallet')).status, 401);
});

test('wallet and transactions', { skip }, async () => {
  const t = await login('elena.rostova@example.com');
  const w = (await call('GET', '/wallet', null, t)).body;
  assert.strictEqual(w.balance, 4850.75); assert.strictEqual(w.status, 'active');
  const all = (await call('GET', `/wallets/${w.walletId}/transactions?limit=5`, null, t)).body;
  assert.strictEqual(all.items.length, 5); assert.ok(all.total > 5);
  assert.ok(['in', 'out'].includes(all.items[0].direction));
  const found = (await call('GET', `/wallets/${w.walletId}/transactions?search=Dinner`, null, t)).body;
  assert.strictEqual(found.total, 1);
  const pending = (await call('GET', `/wallets/${w.walletId}/transactions?status=pending`, null, t)).body;
  assert.ok(pending.items.every(i => i.status === 'pending'));
});

test('transfers: success, insufficient balance, unknown recipient', { skip }, async () => {
  const t = await login('elena.rostova@example.com');
  const lucas = 'DE89 3704 0044 0532 0130 02';
  const ok = await call('POST', '/transfers', { toIban: lucas, amount: 10.5, note: 'test' }, t);
  assert.strictEqual(ok.status, 201); assert.match(ok.body.reference, /^TX-\d+$/);
  assert.strictEqual((await call('GET', '/wallet', null, t)).body.balance, 4840.25);
  assert.strictEqual((await call('POST', '/transfers', { toIban: lucas, amount: 99999 }, t)).status, 400);
  assert.strictEqual((await call('POST', '/transfers', { toIban: 'XX00 0000', amount: 1 }, t)).status, 404);
});

test('profile: read and update', { skip }, async () => {
  const t = await login('lucas.weber@example.com');
  const p = (await call('GET', '/profile', null, t)).body;
  assert.strictEqual(p.fullName, 'Lucas Weber');
  const u = await call('PUT', '/profile', { fullName: 'Lucas W.', phone: '+49 1', preferences: { language: 'fr', notifications: { marketing: true } } }, t);
  assert.strictEqual(u.body.fullName, 'Lucas W.'); assert.strictEqual(u.body.preferences.language, 'fr');
  assert.strictEqual(u.body.preferences.notifications.marketing, true); assert.strictEqual(u.body.preferences.notifications.security, true);
});

test('links: create, list, delete', { skip }, async () => {
  const t = await login('sophie.martin@example.com');
  const c = await call('POST', '/links', { name: 'Test hook', url: 'https://example.com/x' }, t);
  assert.strictEqual(c.status, 201);
  assert.ok((await call('GET', '/links', null, t)).body.some(l => l.id === c.body.id));
  assert.strictEqual((await call('POST', '/links', { name: 'Bad', url: 'not a url' }, t)).status, 400);
  assert.strictEqual((await call('DELETE', `/links/${c.body.id}`, null, t)).status, 204);
});

test('admin: roles, freeze and unfreeze, frozen user cannot send', { skip }, async () => {
  const user = await login('marco.rossi@example.com'), admin = await login('admin@example.com');
  assert.strictEqual((await call('GET', '/admin/users', null, user)).status, 403);
  const users = (await call('GET', '/admin/users', null, admin)).body;
  assert.ok(users.length >= 6);
  const marco = users.find(u => u.email === 'marco.rossi@example.com');
  assert.strictEqual((await call('POST', `/admin/users/${marco.id}/freeze`, { reason: 'Test', note: 'n' }, admin)).body.status, 'frozen');
  assert.strictEqual((await call('POST', '/transfers', { toIban: 'DE89 3704 0044 0532 0130 02', amount: 1 }, user)).status, 403);
  assert.strictEqual((await call('POST', `/admin/users/${marco.id}/unfreeze`, {}, admin)).body.status, 'active');
  const tx = (await call('GET', '/admin/transactions?limit=3', null, admin)).body;
  assert.strictEqual(tx.items.length, 3); assert.ok(tx.items[0].fromName && tx.items[0].toName);
});
