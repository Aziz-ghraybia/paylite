const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const app = require('../src/app');

const get = (port, path) => new Promise((resolve, reject) => {
  http.get({ port, path }, res => {
    let data = ''; res.on('data', c => { data += c; });
    res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
  }).on('error', reject);
});

test('GET /api/v1/health returns ok', async () => {
  const server = app.listen(0); const { port } = server.address();
  const r = await get(port, '/api/v1/health'); server.close();
  assert.strictEqual(r.status, 200); assert.strictEqual(r.body.status, 'ok');
});

test('unknown route returns a JSON 404', async () => {
  const server = app.listen(0); const { port } = server.address();
  const r = await get(port, '/api/v1/nope'); server.close();
  assert.strictEqual(r.status, 404); assert.ok(r.body.error.message);
});
