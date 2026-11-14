// Development only: serves public/ and forwards /api/* to the backend, the way nginx will do in Docker.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 8080;
const API = new URL(process.env.API_URL || 'http://localhost:3000');
const ROOT = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) {
    const proxy = http.request({ hostname: API.hostname, port: API.port, path: req.url, method: req.method, headers: req.headers }, r => {
      res.writeHead(r.statusCode, r.headers); r.pipe(res);
    });
    proxy.on('error', () => { res.writeHead(502, { 'Content-Type': 'text/plain' }); res.end('Backend unreachable'); });
    return req.pipe(proxy);
  }
  const rel = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(data);
  });
});

// If the port is busy, try the next ones (up to 10) and print the address that worked.
let port = PORT;
server.on('error', e => {
  if (e.code === 'EADDRINUSE' && port < PORT + 10) { console.log(`Port ${port} is busy, trying ${port + 1}...`); port += 1; server.listen(port); } else throw e;
});
server.on('listening', () => console.log(`PayLite frontend on http://localhost:${port} (API -> ${API.origin})`));
server.listen(port);
