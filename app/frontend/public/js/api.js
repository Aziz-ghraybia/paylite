// All API calls go through here. If the backend is unreachable, a small in-memory mock answers (UI demo only).
const BASE = '/api/v1';
const goLogin = () => (location.pathname.includes('/pages/') ? (location.href = 'login.html') : (location.hash = '#/login'));
export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    const tk = sessionStorage.getItem('token');
    res = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: 'Bearer ' + tk } : {}) }, body: body && JSON.stringify(body) });
  } catch { return mock(method, path, body); }
  // A static file server (no backend) answers /api calls with an HTML 404/502: use the mock then.
  if (!(res.headers.get('content-type') || '').includes('json') && [404, 502, 503, 504].includes(res.status)) return mock(method, path, body);
  if (res.status === 401 && !path.startsWith('/auth/')) { sessionStorage.clear(); goLogin(); throw new Error('Session expired'); }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message || 'Request failed');
  return data;
}

const names = ['Sophie Martin', 'Lucas Weber', 'Marco Rossi'];
const U = [['Elena Rostova', 'elena@example.com', 'user', 4850.75], ['Admin Demo', 'admin@example.com', 'admin', 0], ['Lucas Weber', 'lucas@example.com', 'user', 920.1]]
  .map(([fullName, email, role, balance], i) => ({ id: i + 1, fullName, email, role, balance, status: 'active', createdAt: '2026-01-1' + i }));
const T = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, createdAt: new Date(Date.now() - i * 864e5).toISOString(), direction: i % 3 ? 'out' : 'in', counterpartyName: names[i % 3], counterpartyIban: 'FR76 3000 0000 ' + (1000 + i), amount: +(10 + i * 7.35).toFixed(2), note: 'Demo payment ' + (i + 1), status: i % 9 === 4 ? 'pending' : 'completed' }));
let L = [{ id: 1, name: 'Demo webhook', url: 'https://example.com/hook', lastStatus: 'ok' }];
let PR = { email: 'elena@example.com', role: 'user', createdAt: '2026-01-10', fullName: 'Elena Rostova', phone: '+33 6 00 00 00 00', preferences: { currency: 'EUR', language: 'en', notifications: { transactions: true, security: true, marketing: false } } };
function page(list, q) { const l = +q.get('limit') || 10, p = +q.get('page') || 1; return { items: list.slice((p - 1) * l, p * l), total: list.length }; }
function mock(m, p, b) {
  const [path, qs] = p.split('?'), q = new URLSearchParams(qs || ''), s = (q.get('search') || '').toLowerCase();
  const me = JSON.parse(sessionStorage.getItem('user') || 'null');
  if (!path.startsWith('/auth')) {
    if (!me) { sessionStorage.clear(); goLogin(); throw new Error('Session expired'); }
    if (path.startsWith('/admin') && me.role !== 'admin') throw new Error('Forbidden');
  }
  if (path === '/auth/login') { const a = b.email.startsWith('admin'); return { token: 'mock', user: { id: a ? 2 : 1, email: b.email, fullName: a ? 'Admin Demo' : 'Elena Rostova', role: a ? 'admin' : 'user' } }; }
  if (path === '/auth/register') return { id: 99 };
  if (path === '/wallet') return { walletId: 1, iban: 'FR76 3000 0000 1234 5678 9012 345', balance: 4850.75, currency: 'EUR', status: 'active' };
  if (path.endsWith('/transactions') && !path.includes('admin')) { const d = q.get('direction'); return page(T.filter(t => (!d || d === 'all' || t.direction === (d === 'sent' ? 'out' : 'in')) && (!q.get('status') || t.status === q.get('status')) && (t.note + t.counterpartyName).toLowerCase().includes(s)), q); }
  if (path === '/admin/transactions') return page(T.map(t => ({ id: t.id, createdAt: t.createdAt, fromName: t.direction === 'out' ? 'Elena Rostova' : t.counterpartyName, toName: t.direction === 'out' ? t.counterpartyName : 'Elena Rostova', amount: t.amount, note: t.note, status: t.status })).filter(t => (!q.get('status') || t.status === q.get('status')) && (t.note + t.fromName + t.toName).toLowerCase().includes(s)), q);
  if (path === '/transfers') return { id: 100, reference: 'TX-100', createdAt: new Date().toISOString() };
  if (path === '/profile') { if (m === 'PUT') PR = { ...PR, ...b }; return PR; }
  if (path === '/links') { if (m === 'POST') L.push({ id: L.length + 10, ...b, lastStatus: 'ok' }); return m === 'POST' ? { id: 1 } : L; }
  if (/^\/links\/\d+\/test$/.test(path)) return { status: 'ok', responseTimeMs: 42 };
  if (/^\/links\/\d+$/.test(path)) { L = L.filter(l => l.id !== +path.split('/')[2]); return null; }
  if (path === '/admin/users') return U.filter(u => (u.fullName + u.email).toLowerCase().includes(s));
  if (/^\/admin\/users\/\d+\/(un)?freeze$/.test(path)) { const u = U.find(x => x.id === +path.split('/')[3]); u.status = path.endsWith('unfreeze') ? 'active' : 'frozen'; return u; }
  throw new Error('Not found');
}
