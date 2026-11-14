// Hash router + layout shell. Public pages get a centered card, signed-in pages get sidebar + top bar.
import { pages } from './pages.js';
import { icon, esc, err, logoTile, initials, money } from './ui.js';
import { api } from './api.js';

const user = () => JSON.parse(sessionStorage.getItem('user') || 'null');
const NAV = [['/dashboard', 'Dashboard', 'home'], ['/send', 'Send money', 'send'], ['/activity', 'Activity', 'list'], ['/profile', 'Profile', 'user'], ['/links', 'Linked accounts', 'link']];
const ADMIN = [['/admin/users', 'Users', 'users'], ['/admin/transactions', 'All transactions', 'list']];
const item = cur => ([p, t, i]) => `<a href="#${p}" class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${p === cur ? 'bg-[#312E81] text-white shadow' : 'text-slate-600 hover:bg-slate-100'}">${icon(i)}${t}</a>`;

const dot = '<i class="h-2 w-2 rounded-full bg-[#2DD4BF]"></i>';
const pubShell = () => `<div class="auth-bg flex min-h-screen flex-col text-white">
  <header class="flex items-center justify-between px-8 py-5"><div class="flex items-center gap-3">${logoTile()}<span class="text-2xl font-extrabold">Pay<span class="text-[#2DD4BF]">Lite</span></span><span class="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">Personal</span></div>
  <div class="flex items-center gap-5 text-sm"><span class="flex items-center gap-2 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 px-3 py-1 text-xs text-[#2DD4BF]">${dot}Demo environment · Sandbox</span><span class="text-white/70">Help &amp; Support</span></div></header>
  <main id="view" class="grid flex-1 place-items-center px-4 py-8"></main>
  <footer class="flex items-center justify-between border-t border-white/10 px-8 py-5 text-xs"><span class="flex items-center gap-2 font-semibold">${dot}PayLite is a demo app. All data is fictitious.</span><span class="text-white/50">Simulated electronic money institution platform sandbox · © PayLite Demo</span></footer></div>`;

const shell = (u, path) => `<div class="flex min-h-screen">
  <aside class="fixed inset-y-0 left-0 flex w-64 flex-col border-r border-slate-200 bg-white p-4">
    <div class="mb-8 flex items-center gap-3 px-2">${logoTile('h-10 w-10')}<div><p class="text-xl font-extrabold leading-none text-[#1E1B4B]">Pay<span class="text-teal-600">Lite</span></p><p class="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Personal wallet</p></div></div>
    <nav class="space-y-1">${NAV.map(item(path)).join('')}</nav>
    ${u.role === 'admin' ? `<p class="mb-1 mt-6 px-3 text-xs font-bold uppercase text-slate-400">Admin</p><nav class="space-y-1">${ADMIN.map(item(path)).join('')}</nav>` : ''}
    <div class="mt-auto flex items-center gap-3 rounded-2xl bg-slate-50 p-3"><span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-[#312E81]">${esc(initials(u.fullName))}</span><div class="min-w-0 flex-1"><p class="truncate text-sm font-bold">${esc(u.fullName)}${u.role === 'admin' ? ' <span class="rounded-full bg-indigo-100 px-1.5 text-[10px] text-[#312E81]">admin</span>' : ''}</p><p class="truncate text-xs text-slate-500">${esc(u.email)}</p></div><button class="text-slate-400 hover:text-slate-700" data-logout title="Log out">${icon('out', 'w-4 h-4')}</button></div>
  </aside>
  <div class="ml-64 flex-1">
    <header class="sticky top-0 z-30 flex items-center gap-4 border-b border-slate-200 bg-white/90 px-8 py-3 backdrop-blur">
      <form id="top-search" class="relative max-w-md flex-1"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span><input name="q" class="inp pl-10" placeholder="Search transactions..."></form>
      <span class="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-[#312E81]">BALANCE <span id="balance-pill">...</span></span>
      <a href="#/send" class="flex items-center gap-2 rounded-xl bg-[#7A0F2E] px-4 py-2 text-sm font-bold text-white hover:bg-[#930f35]">${icon('send', 'w-4 h-4')}Send money</a>
    </header>
    <main id="view" class="mx-auto max-w-6xl p-8"></main>
    <footer class="pb-6 text-center text-xs text-outline">PayLite is a demo app. All data is fictitious.</footer>
  </div></div>`;

const refreshPill = () => api('/wallet').then(w => { const p = document.getElementById('balance-pill'); if (p) p.textContent = money(w.balance); }).catch(() => {});
window.addEventListener('wallet-changed', refreshPill);

// Fills the parts of the shell that need data: balance pill and the top search box.
function hydrate() {
  refreshPill();
  document.getElementById('top-search').onsubmit = e => {
    e.preventDefault(); sessionStorage.setItem('q', e.target.elements.q.value.trim());
    if (location.hash === '#/activity') route(); else location.hash = '#/activity';
  };
}

async function route() {
  document.querySelectorAll('[data-overlay]').forEach(n => n.remove()); // nothing from the previous page or session stays on screen
  const path = location.hash.slice(1) || '/dashboard', app = document.getElementById('app'), u = user();
  const pub = path === '/login' || path === '/register';
  if (!pub && !u) { location.hash = '#/login'; return; }
  if (path.startsWith('/admin') && u?.role !== 'admin') { location.hash = '#/dashboard'; return; }
  app.innerHTML = pub ? pubShell() : shell(u, path);
  const view = document.getElementById('view');
  if (!pub) hydrate();
  if (!pages[path]) { view.innerHTML = '<h1 class="text-2xl font-bold">Page not found</h1><a class="font-semibold text-secondary" href="#/dashboard">Back to dashboard</a>'; return; }
  try { await pages[path](view, u); } catch (e) { view.innerHTML = err(e.message); }
}
document.addEventListener('click', e => { if (e.target.closest('[data-logout]')) { sessionStorage.clear(); location.hash = '#/login'; } });
window.addEventListener('hashchange', route);
route();
