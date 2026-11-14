// One function per page: pages[route](viewElement, currentUser)
import { api } from './api.js';
import { icon, logoTile, initials, renderTransactionItem, clock, noteHtml, esc, money, chip, loading, empty, err, toast, confirmBox, txTable, bindTxDetails, day } from './ui.js';

const $ = (el, s) => el.querySelector(s);
const title = (t, sub = '') => `<h1 class="text-2xl font-bold">${t}</h1><p class="mb-6 text-sm text-on-surface-variant">${sub}</p>`;
const val = (f, n) => f.elements[n].value.trim();
// Submit helper: disables the button while sending, shows errors (or a custom banner) in [data-err].
// Also handles banner dismissal and password eye toggles by delegation (no inline handlers).
function onSubmit(el, sel, fn, show = err) {
  const f = $(el, sel);
  f.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) $(f, '[data-err]').innerHTML = '';
    const eye = e.target.closest('[data-eye]');
    if (eye) { const i = eye.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; eye.innerHTML = icon(i.type === 'password' ? 'eye' : 'eyeoff', 'w-4 h-4'); }
  });
  f.onsubmit = async e => {
    e.preventDefault(); const b = $(f, '[type=submit]'), m = $(f, '[data-err]'); b.disabled = true; m.innerHTML = '';
    try { await fn(f); } catch (x) { m.innerHTML = show(x.message); } b.disabled = !!f.dataset.done;
  };
}
const submit = t => `<div data-err class="mb-3"></div><button class="btn-p w-full" type="submit">${t}</button>`;

// ---- login / register: dark glow background comes from main.js, the card and fields are built here
const LBL = 'mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-600';
const INP = 'fld w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-10 text-sm text-slate-900 outline-none focus:border-[#312E81] focus:ring-2 focus:ring-[#312E81]/20';
const fld = (label, name, type, ic, { hint = '', pw = false, extra = '' } = {}) => `<div><label class="${LBL}">${label}<span class="font-normal normal-case tracking-normal text-slate-400">${hint}</span></label><div class="relative"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon(ic, 'w-4 h-4')}</span><input class="${INP}" name="${name}" type="${type}" required ${extra}>${pw ? `<button type="button" data-eye class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('eye', 'w-4 h-4')}</button>` : `<span data-ok class="absolute right-3 top-1/2 hidden -translate-y-1/2 text-emerald">${icon('checkc', 'w-4 h-4')}</span>`}</div></div>`;
const authBtn = t => `<button type="submit" class="flex w-full items-center justify-center gap-2 rounded-xl bg-[#312E81] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#312E81]/30 transition hover:bg-[#3b37a0] disabled:opacity-50">${t}${icon('arrow', 'w-4 h-4')}</button>`;
const social = t => `<div class="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400"><hr class="flex-1"><span>${t}</span><hr class="flex-1"></div><div class="grid grid-cols-2 gap-3">${['Google', 'Apple ID'].map(n => `<button type="button" disabled title="Not available in this demo" class="cursor-not-allowed rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-600 opacity-70">${n}</button>`).join('')}</div>`;
const banner = (bad, title, msg) => `<div class="mb-5 flex gap-3 rounded-2xl border p-4 text-sm ${bad ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald/30 bg-emerald/10 text-slate-800'}" role="alert"><span class="${bad ? 'text-red-500' : 'text-emerald'}">${icon(bad ? 'alert' : 'checkc')}</span><div class="flex-1"><p class="font-bold">${esc(title)}</p><p>${esc(msg)}</p></div><button type="button" data-x class="self-start text-slate-400">${icon('x', 'w-4 h-4')}</button></div>`;
const authCard = (title, sub, body, foot, center) => `<div class="w-full max-w-[26rem]"><div class="rounded-3xl bg-white p-8 text-slate-900 shadow-2xl"><div class="mb-6 ${center ? 'text-center' : ''}"><div class="${center ? 'mx-auto' : ''} mb-4 w-fit rounded-2xl bg-indigo-50 p-2">${logoTile('h-11 w-11')}</div><h1 class="text-2xl font-extrabold">${title}</h1><p class="text-sm text-slate-500">${sub}</p></div>${body}<p class="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">${foot}</p></div><p class="mt-5 flex justify-center gap-6 text-xs text-white/70"><span class="flex items-center gap-1.5 text-[#2DD4BF]">${icon('shield', 'w-3.5 h-3.5')}<span class="text-white/70">Demo environment</span></span><span class="flex items-center gap-1.5 text-[#2DD4BF]">${icon('lock', 'w-3.5 h-3.5')}<span class="text-white/70">Fictitious data only</span></span></p></div>`;
const teal = 'font-bold text-teal-700';

const pagerHtml = (page, total, limit) => {
  const pc = Math.max(1, Math.ceil(total / limit)), from = total ? (page - 1) * limit + 1 : 0, to = Math.min(page * limit, total);
  const nums = [...new Set([1, page - 1, page, page + 1, pc].filter(n => n >= 1 && n <= pc))].sort((a, b) => a - b);
  const pb = (n, t, on, off) => `<button type="button" data-pg="${n}" ${off ? 'disabled' : ''} class="grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-bold disabled:opacity-40 ${on ? 'bg-[#312E81] text-white' : 'hover:bg-slate-100'}">${t}</button>`;
  return `<span>Showing <b>${from}-${to}</b> of <b>${total}</b> transactions</span><div class="flex items-center gap-1">${pb(page - 1, '‹', false, page <= 1)}${nums.map((n, i) => (i && n - nums[i - 1] > 1 ? '<span class="px-1">…</span>' : '') + pb(n, n, n === page, false)).join('')}${pb(page + 1, '›', false, page >= pc)}</div>`;
};
const stat = (label, v, ic, cls) => `<div class="card flex items-center gap-4"><span class="grid h-12 w-12 shrink-0 place-items-center rounded-full ${cls}">${icon(ic)}</span><div><p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">${label}</p><p class="text-xl font-extrabold">${v}</p></div></div>`;
const searchBox = ph => `<div class="relative flex-1"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span><input class="inp pl-10" data-q placeholder="${ph}"></div>`;

export const pages = {
  async '/login'(el) {
    el.innerHTML = authCard('Welcome to PayLite', 'The modern digital wallet for instant money transfers',
      `<form class="space-y-4"><div data-err></div>${fld('Email address', 'email', 'email', 'mail', { hint: 'e.g. elena.rostova@example.com' })}${fld('Password', 'password', 'password', 'lock', { pw: true, hint: '<span class="cursor-default font-semibold text-teal-700" title="Not available in this demo">Forgot password?</span>' })}${authBtn('Sign in')}</form>${social('Or continue with')}`,
      `Don't have a wallet yet? <a class="${teal}" href="#/register">Create an account</a>`, true);
    const form = $(el, 'form'); form.addEventListener('input', e => e.target.classList.remove('!border-red-300', '!bg-red-50'));
    onSubmit(el, 'form', async f => { const r = await api('/auth/login', { method: 'POST', body: { email: val(f, 'email'), password: f.elements.password.value } }); sessionStorage.setItem('token', r.token); sessionStorage.setItem('user', JSON.stringify(r.user)); location.hash = '#/dashboard'; },
      m => { el.querySelectorAll('.fld').forEach(i => i.classList.add('!border-red-300', '!bg-red-50')); return banner(true, 'Authentication failed', m); });
  },
  async '/register'(el) {
    el.innerHTML = authCard('Create your PayLite account', 'Create a demo wallet to send and receive money.',
      `<form class="space-y-4"><div data-err></div>${fld('Full legal name', 'fullName', 'text', 'user', { extra: 'minlength="2" autocomplete="name"' })}${fld('Email address', 'email', 'email', 'mail')}${fld('Create master password', 'password', 'password', 'lock', { pw: true, extra: 'minlength="8"' })}
      <div><div class="mb-1 flex justify-between text-xs text-slate-500"><span>Password strength</span><b data-sl></b></div><div class="grid grid-cols-4 gap-1.5">${'<i data-sb class="h-1.5 rounded-full bg-slate-200"></i>'.repeat(4)}</div><p class="mt-1 text-xs text-slate-500">Minimum 8 characters with letters, numbers &amp; symbols.</p></div>
      ${fld('Confirm password', 'confirm', 'password', 'lock', { pw: true })}<p data-mm class="hidden text-xs font-semibold text-red-600">${icon('alert', 'w-3.5 h-3.5 inline')} Passwords do not match</p>
      <label class="flex gap-2 text-sm text-slate-600"><input type="checkbox" name="terms" required class="mt-1 accent-[#312E81]">I agree to the PayLite Terms of Service and Privacy Policy (demo only).</label>${authBtn('Create account')}</form>${social('Or sign up with')}`,
      `Already have an account? <a class="${teal}" href="#/login">Sign in</a>`);
    const f = $(el, 'form'), pw = f.elements.password, cf = f.elements.confirm;
    f.addEventListener('input', () => {
      const v = pw.value, sc = v ? Math.max(1, (v.length >= 8) + (/[a-z]/.test(v) && /[A-Z]/.test(v)) + /\d/.test(v) + /[^A-Za-z0-9]/.test(v)) : 0;
      const col = ['', 'bg-red-500', 'bg-amber-400', 'bg-emerald/70', 'bg-emerald'][sc];
      el.querySelectorAll('[data-sb]').forEach((b, i) => b.className = 'h-1.5 rounded-full ' + (i < sc ? col : 'bg-slate-200'));
      $(el, '[data-sl]').textContent = ['', 'Weak', 'Fair', 'Good', 'Strong'][sc];
      const bad = cf.value && cf.value !== pw.value; $(el, '[data-mm]').classList.toggle('hidden', !bad); cf.classList.toggle('!border-red-300', !!bad);
      f.querySelectorAll('[data-ok]').forEach(s => s.classList.toggle('hidden', !(s.parentElement.querySelector('input').value && s.parentElement.querySelector('input').checkValidity())));
    });
    onSubmit(el, 'form', async f => {
      if (pw.value !== cf.value) throw new Error('Passwords do not match');
      await api('/auth/register', { method: 'POST', body: { fullName: val(f, 'fullName'), email: val(f, 'email'), password: pw.value } });
      $(el, '[data-err]').innerHTML = banner(false, 'Account created', 'You can now sign in with your email and password.'); f.dataset.done = 1; setTimeout(() => { location.hash = '#/login'; }, 1500);
    });
  },
  async '/dashboard'(el, u) {
    el.innerHTML = loading;
    const w = await api('/wallet'), r = await api(`/wallets/${w.walletId}/transactions?limit=20`), items = r.items;
    const recipients = [...new Map(items.filter(t => t.direction === 'out').map(t => [t.counterpartyIban, t])).values()].slice(0, 4);
    const sum = d => items.filter(t => t.direction === d).reduce((a, t) => a + Number(t.amount), 0), inn = sum('in'), out = sum('out'), mx = Math.max(inn, out, 1);
    const bar = (label, v, c) => `<div class="mb-4"><div class="mb-1 flex justify-between text-sm"><span>${label}</span><b>${money(v)}</b></div><div class="h-2 rounded-full bg-slate-100"><div class="h-2 rounded-full ${c}" data-w="${Math.round(v / mx * 100)}"></div></div></div>`;
    el.innerHTML = `<div class="mb-6 flex items-end justify-between"><div><h1 class="text-3xl font-extrabold">Welcome back, ${esc(u.fullName.split(' ')[0])}</h1><p class="text-sm text-on-surface-variant">${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>${chip(w.status)}</div>
    ${w.status === 'frozen' ? '<div class="mb-4 rounded-xl bg-amber-100 p-4 text-sm font-semibold text-amber-800">Your account is frozen. Contact support.</div>' : ''}
    <div class="mb-6 rounded-3xl bg-gradient-to-br from-indigo-deep via-[#312E81] to-[#4338CA] p-8 text-white shadow-xl">
      <p class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/70">Total balance <span class="rounded-full bg-white/15 px-2 py-0.5 normal-case tracking-normal">Default ${esc(w.currency)}</span></p>
      <p class="mt-2 text-6xl font-extrabold">${money(w.balance)}</p>
      <p class="mt-2 flex items-center gap-2 text-sm text-white/80">${esc(w.iban)}<button class="rounded-lg p-1 hover:bg-white/10" data-copy title="Copy IBAN">${icon('copy', 'w-4 h-4')}</button></p>
      <div class="mt-6 flex gap-3"><a href="#/send" class="flex items-center gap-2 rounded-xl bg-[#7A0F2E] px-6 py-3 text-sm font-bold hover:bg-[#930f35]">${icon('send', 'w-4 h-4')}Send money</a><a href="#/activity" class="rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold hover:bg-white/20">View activity</a></div>
    </div>
    <div class="grid grid-cols-3 gap-6"><div class="col-span-2 space-y-6">
      <div class="card"><div class="mb-4 flex items-center justify-between"><h2 class="text-lg font-bold">Quick send</h2><a class="text-sm font-bold text-teal-700" href="#/send">New transfer</a></div>
        ${recipients.length ? `<div class="flex gap-6">${recipients.map(t => `<button class="flex flex-col items-center gap-2" data-to="${esc(t.counterpartyIban)}"><span class="grid h-14 w-14 place-items-center rounded-full bg-indigo-100 text-lg font-bold text-[#312E81]">${esc(initials(t.counterpartyName))}</span><span class="text-xs font-semibold">${esc(t.counterpartyName.split(' ')[0])}</span></button>`).join('')}</div>` : empty('Your recent recipients will appear here')}</div>
      <div class="card p-0"><div class="flex items-center justify-between p-6 pb-3"><div><h2 class="text-lg font-bold">Recent activity</h2><p class="text-xs text-on-surface-variant">Latest movements on your wallet</p></div><a class="text-sm font-bold text-teal-700" href="#/activity">View all (${r.total})</a></div>${items.length ? items.slice(0, 5).map(renderTransactionItem).join('') : empty('No transactions yet')}</div>
    </div><div class="space-y-6"><div class="card"><h2 class="text-lg font-bold">Cash flow</h2><p class="mb-4 text-xs text-on-surface-variant">Last ${items.length} transactions</p>${bar('Received', inn, 'bg-emerald')}${bar('Sent', out, 'bg-[#312E81]')}<div class="flex justify-between rounded-xl bg-slate-50 p-3 text-sm"><span>Net</span><b class="${inn >= out ? 'text-emerald' : ''}">${money(inn - out)}</b></div></div></div></div>`;
    el.querySelectorAll('[data-w]').forEach(b => { b.style.width = b.dataset.w + '%'; });
    el.querySelectorAll('[data-to]').forEach(b => { b.onclick = () => { sessionStorage.setItem('toIban', b.dataset.to); location.hash = '#/send'; }; });
    $(el, '[data-copy]').onclick = async () => { try { await navigator.clipboard.writeText(w.iban); toast('IBAN copied'); } catch { toast('Copy failed', true); } };
    bindTxDetails(el);
  },
  async '/send'(el, u) {
    el.innerHTML = loading;
    const w = await api('/wallet'), tx = await api(`/wallets/${w.walletId}/transactions?limit=20`);
    const known = [...new Map(tx.items.filter(t => t.direction === 'out').map(t => [t.counterpartyIban, t])).values()].slice(0, 4);
    const d = { toIban: sessionStorage.getItem('toIban') || '', amount: '', note: '' }; sessionStorage.removeItem('toIban');
    const who = () => known.find(k => k.counterpartyIban === d.toIban);
    const card = (n, t, body) => `<div class="card"><h2 class="mb-4 flex items-center gap-3 text-lg font-bold"><span class="grid h-7 w-7 place-items-center rounded-full bg-indigo-100 text-sm text-[#312E81]">${n}</span>${t}</h2>${body}</div>`;
    const row = (k, v, a = '') => `<div class="flex justify-between"><span class="text-on-surface-variant">${k}</span><b ${a}>${v}</b></div>`;
    el.innerHTML = title('Send money', 'Transfer euros to another PayLite wallet') + `<div class="grid grid-cols-3 gap-6"><div class="col-span-2 space-y-6">
      ${card(1, 'Recipient', `<div class="relative"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span><input class="inp pl-10" name="toIban" placeholder="Recipient IBAN" autocomplete="off"></div><div data-who class="mt-3"></div>${known.length ? `<p class="mb-2 mt-4 text-xs font-semibold text-on-surface-variant">Or select a recent recipient</p><div class="flex gap-5">${known.map(t => `<button type="button" class="flex flex-col items-center gap-1" data-pick="${esc(t.counterpartyIban)}"><span class="grid h-12 w-12 place-items-center rounded-full bg-indigo-100 font-bold text-[#312E81]">${esc(initials(t.counterpartyName))}</span><span class="text-xs font-semibold">${esc(t.counterpartyName.split(' ')[0])}</span></button>`).join('')}</div>` : ''}`)}
      ${card(2, 'Amount', `<div class="rounded-2xl bg-surface-container-low p-6 text-center"><p class="text-xs font-semibold uppercase text-on-surface-variant">You are sending</p><div class="flex items-center justify-center gap-2"><span class="text-4xl font-extrabold text-[#312E81]">€</span><input name="amount" type="number" step="0.01" min="0.01" placeholder="0.00" class="w-48 bg-transparent text-center text-5xl font-extrabold text-[#312E81] outline-none"></div><p class="mt-2 text-sm text-on-surface-variant">Available balance: <b>${money(w.balance)}</b></p><p data-low class="mt-1 hidden text-xs font-semibold text-red-600">Insufficient balance</p></div><div class="mt-4 flex gap-2">${[25, 50, 100, 250].map(n => `<button type="button" class="btn-s" data-add="${n}">+€${n}</button>`).join('')}<button type="button" class="btn-s" data-max>Max</button></div>`)}
      ${card(3, 'Note', `<textarea class="inp" name="note" maxlength="140" rows="2" placeholder="Add a reference (optional)"></textarea><p class="mt-1 text-right text-xs text-on-surface-variant" data-count>0/140</p>`)}
    </div><div class="sticky top-24 space-y-4 self-start">
      <div class="rounded-3xl bg-gradient-to-br from-indigo-deep via-[#312E81] to-[#4338CA] p-6 text-white shadow-xl"><p class="text-xs font-bold uppercase tracking-wider text-white/70">Transfer overview</p><div class="my-4 flex items-center gap-3"><span data-s-av class="grid h-11 w-11 place-items-center rounded-full bg-white/15 font-bold">?</span><div class="min-w-0"><p class="text-xs text-white/60">Sending to</p><p data-s-to class="truncate font-bold">-</p></div></div><p class="text-xs text-white/60">Transfer total</p><p data-s-total class="text-4xl font-extrabold">€0.00</p></div>
      <div class="card space-y-3 text-sm">${row('Transfer amount', '€0.00', 'data-s-amt')}${row('Fee', '€0.00 (demo)')}${row('Funding source', 'PayLite wallet')}${row('Recipient receives', '€0.00', 'data-s-rcv')}<div data-err></div><button type="button" class="btn-p w-full" data-send disabled>Send money</button><p class="text-center text-xs text-on-surface-variant">Demo transfer: no real money moves.</p></div></div></div>`;
    const btn = $(el, '[data-send]'), setIn = n => { $(el, `[name=${n}]`).value = d[n]; };
    const sync = () => {
      const a = Number(d.amount) || 0, k = who(), ok = d.toIban.trim().length >= 8 && a > 0 && a <= w.balance;
      $(el, '[data-who]').innerHTML = k ? `<div class="flex items-center gap-3 rounded-xl bg-surface-container-low p-3"><span class="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 font-bold text-[#312E81]">${esc(initials(k.counterpartyName))}</span><div><p class="font-semibold">${esc(k.counterpartyName)}</p><p class="text-xs text-on-surface-variant">${esc(k.counterpartyIban)}</p></div></div>` : '';
      $(el, '[data-s-to]').textContent = k ? k.counterpartyName : (d.toIban || '-'); $(el, '[data-s-av]').textContent = k ? initials(k.counterpartyName) : '?';
      ['[data-s-total]', '[data-s-amt]', '[data-s-rcv]'].forEach(q => { $(el, q).textContent = money(a); });
      $(el, '[data-low]').classList.toggle('hidden', a <= w.balance); $(el, '[data-count]').textContent = `${d.note.length}/140`;
      btn.disabled = !ok; btn.textContent = a > 0 ? `Send ${money(a)} now` : 'Send money';
    };
    el.addEventListener('input', e => { if (e.target.name in d) { d[e.target.name] = e.target.value; sync(); } });
    el.querySelectorAll('[data-pick]').forEach(b => { b.onclick = () => { d.toIban = b.dataset.pick; setIn('toIban'); sync(); }; });
    el.querySelectorAll('[data-add]').forEach(b => { b.onclick = () => { d.amount = ((Number(d.amount) || 0) + Number(b.dataset.add)).toFixed(2); setIn('amount'); sync(); }; });
    $(el, '[data-max]').onclick = () => { d.amount = Number(w.balance).toFixed(2); setIn('amount'); sync(); };
    const done = r => {
      el.innerHTML = `<div class="mx-auto max-w-lg text-center"><div class="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full bg-emerald/10 text-emerald">${icon('checkc', 'w-10 h-10')}</div><h1 class="text-3xl font-extrabold">Money sent</h1><p class="mb-6 text-sm text-on-surface-variant">Your transfer was submitted.</p><div class="card mb-6 space-y-3 text-left text-sm">${row('Amount', money(d.amount))}${row('To', esc(who()?.counterpartyName || d.toIban))}${row('Reference', esc(r.reference))}${row('Date', day(r.createdAt))}</div><button class="btn-s" data-again>Send another</button> <a class="btn-p ml-2 inline-block" href="#/dashboard">Back to dashboard</a></div>`;
      $(el, '[data-again]').onclick = () => pages['/send'](el, u); window.dispatchEvent(new Event('wallet-changed'));
    };
    btn.onclick = async () => {
      if (!(await confirmBox(`Send ${money(d.amount)} to ${who()?.counterpartyName || d.toIban}?`))) return;
      btn.disabled = true; $(el, '[data-err]').innerHTML = '';
      try { done(await api('/transfers', { method: 'POST', body: { toIban: d.toIban.trim(), amount: Number(d.amount), note: d.note.trim() } })); } catch (x) { $(el, '[data-err]').innerHTML = err(x.message); sync(); }
    };
    setIn('toIban'); sync();
  },
  async '/activity'(el) {
    const s = { search: sessionStorage.getItem('q') || '', filter: 'all', page: 1 }, limit = 8; sessionStorage.removeItem('q');
    const w = await api('/wallet');
    const FILTERS = [['all', 'All'], ['received', 'Incoming (+)'], ['sent', 'Outgoing (-)'], ['pending', 'Pending']];
    const stat = (label, v, ic, cls, txt = '') => `<div class="card"><div class="mb-3 flex items-center gap-2 text-sm font-semibold text-on-surface-variant"><span class="grid h-8 w-8 place-items-center rounded-full ${cls}">${icon(ic, 'w-4 h-4')}</span>${label}</div><p class="text-3xl font-extrabold ${txt}">${v}</p><p class="mt-1 text-xs text-on-surface-variant">On this page</p></div>`;
    const when = d => { const diff = Math.round((new Date(new Date().toDateString()) - new Date(new Date(d).toDateString())) / 864e5); return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : day(d); };
    el.innerHTML = title('Activity', 'Search, filter and review your transactions') + `<div class="mb-6 grid grid-cols-3 gap-4" data-stats></div>
      <div class="card mb-6 flex items-center gap-4 p-4"><div class="relative flex-1"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span><input class="inp pl-10" data-q placeholder="Search by recipient, business or note"></div><div class="flex gap-2" data-chips></div></div>
      <div data-list></div><div class="card mt-2 flex items-center justify-between p-4 text-sm" data-pager></div>`;
    $(el, '[data-q]').value = s.search;
    const load = async () => {
      const l = $(el, '[data-list]'); l.innerHTML = loading;
      $(el, '[data-chips]').innerHTML = FILTERS.map(([k, t]) => `<button type="button" data-f="${k}" class="rounded-full px-4 py-2 text-xs font-bold ${s.filter === k ? 'bg-[#312E81] text-white' : 'border border-outline-variant bg-white text-slate-600 hover:bg-slate-50'}">${t}</button>`).join('');
      const dir = s.filter === 'pending' ? 'all' : s.filter, st = s.filter === 'pending' ? '&status=pending' : '';
      const r = await api(`/wallets/${w.walletId}/transactions?search=${encodeURIComponent(s.search)}&direction=${dir}${st}&page=${s.page}&limit=${limit}`), items = r.items;
      const inn = items.filter(t => t.direction === 'in').reduce((a, t) => a + Number(t.amount), 0), out = items.filter(t => t.direction === 'out').reduce((a, t) => a + Number(t.amount), 0);
      $(el, '[data-stats]').innerHTML = stat('Inflow', '+' + money(inn), 'down', 'bg-emerald/10 text-emerald', 'text-emerald') + stat('Outflow', '-' + money(out), 'up', 'bg-indigo-50 text-[#312E81]') + stat('Net', (inn >= out ? '+' : '-') + money(Math.abs(inn - out)), 'list', 'bg-slate-100 text-slate-600');
      const groups = []; items.forEach(t => { const k = new Date(t.createdAt).toDateString(); let g = groups.find(x => x.k === k); if (!g) groups.push(g = { k, d: t.createdAt, items: [] }); g.items.push(t); });
      l.innerHTML = groups.length ? groups.map(g => { const net = g.items.reduce((a, t) => a + (t.direction === 'in' ? 1 : -1) * Number(t.amount), 0);
        return `<div class="mb-6"><div class="mb-2 flex justify-between px-1 text-xs font-bold uppercase tracking-wider text-on-surface-variant"><span>${when(g.d)}</span><span class="normal-case">Net: ${net < 0 ? '-' : '+'}${money(Math.abs(net))}</span></div><div class="card overflow-hidden p-0">${g.items.map(t => renderTransactionItem(t, true)).join('')}</div></div>`; }).join('') : `<div class="card">${empty('No transactions found')}</div>`;
      bindTxDetails(l);
      const pc = Math.max(1, Math.ceil(r.total / limit)), from = r.total ? (s.page - 1) * limit + 1 : 0, to = Math.min(s.page * limit, r.total);
      const nums = [...new Set([1, s.page - 1, s.page, s.page + 1, pc].filter(n => n >= 1 && n <= pc))].sort((a, b) => a - b);
      const pb = (n, t, on, off) => `<button type="button" data-pg="${n}" ${off ? 'disabled' : ''} class="grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-bold disabled:opacity-40 ${on ? 'bg-[#312E81] text-white' : 'hover:bg-slate-100'}">${t}</button>`;
      $(el, '[data-pager]').innerHTML = `<span>Showing <b>${from}-${to}</b> of <b>${r.total}</b> transactions</span><div class="flex items-center gap-1">${pb(s.page - 1, '‹', false, s.page <= 1)}${nums.map((n, i) => (i && n - nums[i - 1] > 1 ? '<span class="px-1">…</span>' : '') + pb(n, n, n === s.page, false)).join('')}${pb(s.page + 1, '›', false, s.page >= pc)}</div>`;
    };
    let timer; $(el, '[data-q]').oninput = e => { clearTimeout(timer); timer = setTimeout(() => { s.search = e.target.value; s.page = 1; load(); }, 300); };
    el.addEventListener('click', e => {
      const f = e.target.closest('[data-f]'), p = e.target.closest('[data-pg]');
      if (f) { s.filter = f.dataset.f; s.page = 1; load(); } else if (p && !p.disabled) { s.page = Number(p.dataset.pg); load(); }
    });
    load();
  },
  async '/profile'(el, u) {
    const p = await api('/profile'), pr = p.preferences || {};
    const nf = pr.notifications && typeof pr.notifications === 'object' ? pr.notifications : { transactions: !!pr.notifications, security: true, marketing: false };
    const opt = (v, cur, t) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${t}</option>`;
    const ro = (label, v, ic) => `<div class="rounded-xl border border-outline-variant/60 bg-slate-50 p-4"><p class="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">${label}</p><p class="flex items-center justify-between font-semibold">${esc(v)}<span class="text-slate-400">${icon(ic, 'w-4 h-4')}</span></p></div>`;
    const tog = (name, ic, t, d, on) => `<div class="flex items-center gap-4 rounded-2xl bg-slate-50 p-4"><span class="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-100 text-[#312E81]">${icon(ic)}</span><div class="flex-1"><p class="font-bold">${t}</p><p class="text-sm text-on-surface-variant">${d}</p></div><label class="relative inline-flex cursor-pointer"><input type="checkbox" class="peer sr-only" name="${name}" ${on ? 'checked' : ''}><span class="block h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-[#312E81] after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5"></span></label></div>`;
    el.innerHTML = title('Profile & preferences', 'Manage your personal details and notification settings') + `<div class="grid grid-cols-3 gap-6">
      <div class="space-y-6"><div class="card"><div class="flex items-center gap-4"><span class="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#0F766E] to-[#312E81] text-2xl font-bold text-white">${esc(initials(p.fullName))}</span><div class="min-w-0"><p class="flex items-center gap-2 text-xl font-extrabold">${esc(p.fullName)}</p><p class="truncate text-sm text-on-surface-variant">${esc(p.email)}</p><p class="mt-1 text-xs"><span class="rounded-full bg-indigo-100 px-2 py-0.5 font-bold text-[#312E81]">${esc(p.role)}</span> · Personal EUR wallet</p></div></div></div>
        <div class="card space-y-3"><h2 class="mb-1 text-lg font-bold">Account information</h2>${ro('Primary email', p.email, 'lock')}${ro('Account role', p.role, 'user')}${ro('Member since', day(p.createdAt), 'list')}<p class="rounded-xl bg-indigo-50 p-3 text-xs text-slate-600">To change your email or role, contact support. (Not available in this demo.)</p></div></div>
      <form class="card col-span-2 space-y-6"><div><h2 class="text-lg font-bold">Personal details</h2><p class="text-sm text-on-surface-variant">Update how you appear to others and your wallet defaults.</p></div>
        <div class="grid grid-cols-2 gap-4"><div><label class="lbl">Legal full name</label><input class="inp" name="fullName" value="${esc(p.fullName)}" required></div><div><label class="lbl">Phone number</label><input class="inp" name="phone" value="${esc(p.phone)}"></div><div><label class="lbl">Default currency</label><select class="inp" name="currency">${opt('EUR', pr.currency, 'EUR (€) Euro')}${opt('USD', pr.currency, 'USD ($) US Dollar')}</select></div><div><label class="lbl">Interface language</label><select class="inp" name="language">${opt('en', pr.language, 'English (UK)')}${opt('fr', pr.language, 'Français')}</select></div></div>
        <div><h2 class="text-lg font-bold">Notification preferences</h2><p class="mb-3 text-sm text-on-surface-variant">Choose which messages you receive.</p><div class="space-y-3">${tog('transactions', 'send', 'Transaction alerts', 'Notifications for incoming and outgoing payments.', nf.transactions)}${tog('security', 'shield', 'Security &amp; login alerts', 'Notifications about new logins and account changes.', nf.security)}${tog('marketing', 'mail', 'Product updates', 'Occasional news about new features.', nf.marketing)}</div></div>
        <div data-err></div><div class="flex justify-end gap-3"><button type="button" class="btn-s" data-discard>Discard changes</button><button type="submit" class="btn-p">Save changes</button></div></form></div>`;
    $(el, '[data-discard]').onclick = () => pages['/profile'](el, u);
    onSubmit(el, 'form', async f => {
      await api('/profile', { method: 'PUT', body: { fullName: val(f, 'fullName'), phone: val(f, 'phone'), preferences: { currency: f.elements.currency.value, language: f.elements.language.value, notifications: { transactions: f.elements.transactions.checked, security: f.elements.security.checked, marketing: f.elements.marketing.checked } } } });
      const su = JSON.parse(sessionStorage.getItem('user') || '{}'); su.fullName = val(f, 'fullName'); sessionStorage.setItem('user', JSON.stringify(su)); toast('Profile updated');
    });
  },
  async '/links'(el) {
    let links = await api('/links'); const results = {};
    const stat = (label, big, tag, ic, cls) => `<div class="card flex items-center gap-4"><span class="grid h-12 w-12 place-items-center rounded-full ${cls}">${icon(ic)}</span><div><p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">${label}</p><p class="text-xl font-extrabold">${big}</p></div></div>`;
    const item = k => { const r = results[k.id], bad = k.lastStatus !== 'ok';
      return `<div class="card mb-4" data-id="${k.id}"><div class="flex items-center gap-4"><span class="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-indigo-50 text-[#312E81]">${icon('link')}</span><div class="min-w-0 flex-1"><p class="flex items-center gap-2 text-lg font-bold">${esc(k.name)}${chip(k.lastStatus)}</p><p class="truncate font-mono text-xs text-on-surface-variant">${esc(k.url)}</p></div>
        ${r ? `<div class="text-right"><p class="text-[10px] font-bold uppercase text-slate-400">${r.ok ? 'Latency' : 'Error'}</p><p class="font-mono font-bold ${r.ok ? '' : 'text-red-600'}">${r.ok ? r.ms + ' ms' : 'Failed'}</p></div>` : ''}
        <button class="btn-s" data-test>${bad ? 'Retry connection' : 'Test connection'}</button><button class="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" data-del title="Delete">${icon('trash')}</button></div>
        ${r ? `<div class="mt-4 flex items-center gap-3 rounded-xl p-4 text-sm ${r.ok ? 'bg-emerald/10' : 'bg-red-50 text-red-700'}"><span class="${r.ok ? 'text-emerald' : 'text-red-500'}">${icon(r.ok ? 'checkc' : 'alert')}</span><div><p class="font-bold">${esc(r.msg)}</p><p class="text-xs opacity-80">Checked at ${clock(r.at)}</p></div></div>` : ''}</div>`; };
    el.innerHTML = `<div class="flex items-start justify-between"><div>${title('Linked accounts', 'Manage the endpoints PayLite can notify or check')}</div><button class="flex items-center gap-2 rounded-xl bg-[#7A0F2E] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#930f35]" data-add>${icon('plus', 'w-4 h-4')}Add link</button></div>
      <div class="mb-6 grid grid-cols-3 gap-4" data-stats></div><div class="card mb-6 p-4"><div class="relative"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">${icon('search', 'w-4 h-4')}</span><input class="inp pl-10" data-q placeholder="Filter by name or URL"></div></div><div data-list></div>`;
    const draw = () => {
      const ok = links.filter(k => k.lastStatus === 'ok').length, q = $(el, '[data-q]').value.toLowerCase();
      $(el, '[data-stats]').innerHTML = stat('Total endpoints', `${links.length} configured`, '', 'link', 'bg-indigo-50 text-[#312E81]') + stat('Active & healthy', `${ok} verified`, '', 'checkc', 'bg-emerald/10 text-emerald') + stat('Attention required', `${links.length - ok} failing`, '', 'alert', 'bg-red-50 text-red-500');
      const shown = links.filter(k => (k.name + k.url).toLowerCase().includes(q));
      $(el, '[data-list]').innerHTML = shown.length ? shown.map(item).join('') : `<div class="card">${empty(links.length ? 'No links match your filter' : 'No linked accounts yet')}</div>`;
    };
    const addDialog = () => {
      const o = document.createElement('div'); o.dataset.overlay = 1; o.className = 'fixed inset-0 z-50 grid place-items-center bg-black/40';
      o.innerHTML = `<form class="card w-[28rem] space-y-4"><h2 class="text-lg font-bold">Add link</h2><div><label class="lbl">Name</label><input class="inp" name="name" required></div><div><label class="lbl">URL</label><input class="inp" name="url" type="url" required placeholder="https://example.com/hook"></div><div data-err></div><div class="flex justify-end gap-2"><button type="button" class="btn-s" data-cancel>Cancel</button><button type="submit" class="btn-p">Add link</button></div></form>`;
      document.body.appendChild(o); $(o, '[data-cancel]').onclick = () => o.remove();
      onSubmit(o, 'form', async f => { await api('/links', { method: 'POST', body: { name: val(f, 'name'), url: val(f, 'url') } }); o.remove(); toast('Link added'); links = await api('/links'); draw(); });
    };
    el.addEventListener('click', async e => {
      if (e.target.closest('[data-add]')) return addDialog();
      const row = e.target.closest('[data-id]'); if (!row) return;
      const id = row.dataset.id, k = links.find(l => String(l.id) === id);
      if (e.target.closest('[data-test]')) {
        e.target.closest('[data-test]').disabled = true;
        try { const t = await api(`/links/${id}/test`, { method: 'POST' }); k.lastStatus = t.status; results[id] = { ok: t.status === 'ok', ms: t.responseTimeMs, msg: `Endpoint responded: ${t.status}`, at: Date.now() }; } catch (x) { k.lastStatus = 'failed'; results[id] = { ok: false, msg: x.message, at: Date.now() }; }
        draw();
      } else if (e.target.closest('[data-del]') && await confirmBox(`Delete "${k.name}"?`)) { await api('/links/' + id, { method: 'DELETE' }); links = links.filter(l => String(l.id) !== id); draw(); }
    });
    $(el, '[data-q]').oninput = draw; draw();
  },
  async '/admin/users'(el) {
    let users = await api('/admin/users');
    el.innerHTML = title('User management', 'Review accounts and balances, and freeze accounts when needed') + `<div class="mb-6 grid grid-cols-4 gap-4" data-stats></div><div class="card mb-6 p-4">${searchBox('Search by name or email')}</div><div class="card overflow-hidden p-0" data-list></div>`;
    const draw = () => {
      const frozen = users.filter(x => x.status === 'frozen').length;
      $(el, '[data-stats]').innerHTML = stat('Users in view', users.length, 'users', 'bg-indigo-50 text-[#312E81]') + stat('Active', users.length - frozen, 'checkc', 'bg-emerald/10 text-emerald') + stat('Frozen', frozen, 'alert', 'bg-red-50 text-red-500') + stat('Total balances', money(users.reduce((a, x) => a + Number(x.balance), 0)), 'send', 'bg-slate-100 text-slate-600');
      $(el, '[data-list]').innerHTML = users.length ? `<table class="w-full text-left"><thead><tr class="text-xs uppercase text-on-surface-variant"><th class="px-6 py-3">User</th><th>Role</th><th>Status</th><th class="text-right">Balance</th><th class="px-6">Created</th><th></th></tr></thead><tbody>${users.map(x => `<tr class="border-t border-outline-variant/40"><td class="px-6 py-3"><div class="flex items-center gap-3"><span class="grid h-10 w-10 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-[#312E81]">${esc(initials(x.fullName))}</span><div><p class="font-semibold">${esc(x.fullName)}</p><p class="text-xs text-on-surface-variant">${esc(x.email)}</p></div></div></td><td class="text-sm">${esc(x.role)}</td><td>${chip(x.status)}</td><td class="text-right text-sm font-bold">${money(x.balance)}</td><td class="px-6 text-sm">${day(x.createdAt)}</td><td class="px-6 text-right"><button class="btn-s" data-act="${x.id}">${x.status === 'frozen' ? 'Unfreeze' : 'Freeze'}</button></td></tr>`).join('')}</tbody></table>` : empty('No users found');
    };
    const reload = async () => { users = await api('/admin/users?search=' + encodeURIComponent($(el, '[data-q]').value)); draw(); };
    const freezeDialog = x => {
      const o = document.createElement('div'); o.dataset.overlay = 1; o.className = 'fixed inset-0 z-50 grid place-items-center bg-black/40';
      o.innerHTML = `<form class="card w-[30rem] space-y-4"><div class="flex items-start gap-4"><span class="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-red-50 text-red-500">${icon('alert')}</span><div class="flex-1"><h2 class="text-lg font-extrabold">Freeze user account</h2><p class="text-xs font-bold uppercase text-red-600">High-impact action</p></div><button type="button" data-cancel class="text-slate-400">${icon('x', 'w-5 h-5')}</button></div>
        <p class="text-sm text-slate-600">Freeze the account of <b>${esc(x.fullName)}</b> (<code class="rounded bg-slate-100 px-1">${esc(x.email)}</code>)? The user will be blocked from sending money until it is unfrozen.</p>
        <div><label class="lbl">Reason (recorded in the audit log)</label><select class="inp" name="reason"><option>Unusual transaction activity</option><option>Suspected account takeover</option><option>Customer request</option><option>Other</option></select></div>
        <div><label class="lbl">Notes</label><textarea class="inp" name="note" rows="3" placeholder="Reference or short explanation (optional)"></textarea></div><div data-err></div>
        <div class="flex justify-end gap-3"><button type="button" class="btn-s" data-cancel>Cancel</button><button type="submit" class="btn bg-red-600 text-white hover:bg-red-700">Confirm &amp; freeze account</button></div></form>`;
      document.body.appendChild(o); o.querySelectorAll('[data-cancel]').forEach(b => { b.onclick = () => o.remove(); });
      onSubmit(o, 'form', async f => { await api(`/admin/users/${x.id}/freeze`, { method: 'POST', body: { reason: f.elements.reason.value, note: val(f, 'note') } }); o.remove(); toast('Account frozen'); reload(); });
    };
    $(el, '[data-list]').addEventListener('click', async e => {
      const b = e.target.closest('[data-act]'); if (!b) return; const x = users.find(u => String(u.id) === b.dataset.act);
      if (x.status === 'frozen') { if (await confirmBox(`Unfreeze ${x.fullName}'s account?`)) { await api(`/admin/users/${x.id}/unfreeze`, { method: 'POST' }); toast('Account unfrozen'); reload(); } } else freezeDialog(x);
    });
    let timer; $(el, '[data-q]').oninput = () => { clearTimeout(timer); timer = setTimeout(reload, 300); }; draw();
  },
  async '/admin/transactions'(el) {
    const s = { search: '', status: 'all', page: 1 }, limit = 10;
    el.innerHTML = title('All transactions', 'Every transfer on the platform') + `<div class="mb-6 grid grid-cols-3 gap-4" data-stats></div><div class="card mb-6 flex items-center gap-4 p-4">${searchBox('Search by name or note')}<select class="inp max-w-44" data-s><option value="all">All statuses</option><option value="completed">Completed</option><option value="pending">Pending</option><option value="failed">Failed</option></select></div><div class="card overflow-hidden p-0" data-list></div><div class="card mt-2 flex items-center justify-between p-4 text-sm" data-pager></div>`;
    const load = async () => {
      $(el, '[data-list]').innerHTML = loading;
      const r = await api(`/admin/transactions?search=${encodeURIComponent(s.search)}&status=${s.status === 'all' ? '' : s.status}&page=${s.page}&limit=${limit}`), items = r.items;
      $(el, '[data-stats]').innerHTML = stat('Total transactions', r.total, 'list', 'bg-indigo-50 text-[#312E81]') + stat('Volume on this page', money(items.reduce((a, t) => a + Number(t.amount), 0)), 'send', 'bg-slate-100 text-slate-600') + stat('Pending on this page', items.filter(t => t.status === 'pending').length, 'alert', 'bg-amber-100 text-amber-700');
      $(el, '[data-list]').innerHTML = items.length ? `<table class="w-full text-left"><thead><tr class="text-xs uppercase text-on-surface-variant"><th class="px-6 py-3">Transaction</th><th>From</th><th>To</th><th>Note</th><th class="text-right">Amount</th><th class="px-6">Status</th></tr></thead><tbody>${items.map(t => `<tr class="border-t border-outline-variant/40"><td class="px-6 py-3"><p class="font-mono text-sm font-bold text-[#312E81]">#TX-${esc(t.id)}</p><p class="text-xs text-on-surface-variant">${day(t.createdAt)} · ${clock(t.createdAt)}</p></td><td class="text-sm font-semibold">${esc(t.fromName)}</td><td class="text-sm font-semibold">${esc(t.toName)}</td><td class="text-sm text-on-surface-variant">${noteHtml(t)}</td><td class="text-right text-sm font-bold">${money(t.amount)}</td><td class="px-6">${chip(t.status)}</td></tr>`).join('')}</tbody></table>` : empty('No transactions found');
      $(el, '[data-pager]').innerHTML = pagerHtml(s.page, r.total, limit);
    };
    let timer; $(el, '[data-q]').oninput = e => { clearTimeout(timer); timer = setTimeout(() => { s.search = e.target.value; s.page = 1; load(); }, 300); };
    $(el, '[data-s]').onchange = e => { s.status = e.target.value; s.page = 1; load(); };
    $(el, '[data-pager]').addEventListener('click', e => { const p = e.target.closest('[data-pg]'); if (p && !p.disabled) { s.page = Number(p.dataset.pg); load(); } });
    load();
  }
};
