// Shared UI helpers. No inline handlers anywhere: events are bound from JS files.
const P = {
  home: 'M3 12l9-9 9 9M5 10v10h14V10', send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  out: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', check: 'M20 6L9 17l-5-5', bolt: 'M13 2L3 14h9l-1 8 10-12h-9l1-8z',
  mail: 'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zM22 6l-10 7L2 6',
  lock: 'M5 11h14v10H5zM7 11V7a5 5 0 0 1 10 0v4', eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  eyeoff: 'M17.9 17.9A10.9 10.9 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22',
  alert: 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01', x: 'M18 6L6 18M6 6l12 12',
  arrow: 'M5 12h14M12 5l7 7-7 7', checkc: 'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4L12 14l-3-3', shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6', plus: 'M12 5v14M5 12h14',
  up: 'M7 17L17 7M7 7h10v10', down: 'M17 7L7 17M17 17H7V7'
};
export const icon = (n, c = 'w-5 h-5') => `<svg class="${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${P[n]}"/></svg>`;
export const logoTile = (c = 'h-10 w-10') => `<span class="grid ${c} place-items-center rounded-xl bg-gradient-to-br from-[#0F766E] to-[#312E81] text-white ring-1 ring-white/20">${icon('bolt', 'w-1/2 h-1/2')}</span>`;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const CURRENCY = 'EUR';
export const money = n => new Intl.NumberFormat('en-IE', { style: 'currency', currency: CURRENCY }).format(n);
export const day = d => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
export const chip = s => `<span class="rounded-full px-2.5 py-0.5 text-xs font-semibold ${({ completed: 'bg-emerald/10 text-emerald', active: 'bg-emerald/10 text-emerald', ok: 'bg-emerald/10 text-emerald', pending: 'bg-amber-100 text-amber-700', frozen: 'bg-error-container text-on-error-container', failed: 'bg-error-container text-on-error-container' }[s] || 'bg-surface-container')}">${esc(s)}</span>`;
export const loading = '<p class="p-6 text-sm text-on-surface-variant">Loading…</p>';
export const empty = t => `<p class="p-8 text-center text-sm text-on-surface-variant">${esc(t)}</p>`;
export const err = m => `<div class="rounded-xl bg-error-container p-3 text-sm text-on-error-container" role="alert">${esc(m)}</div>`;

export function toast(msg, bad) {
  const t = document.createElement('div');
  t.className = `fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${bad ? 'bg-error' : 'bg-secondary'}`;
  t.dataset.overlay = 1; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3000);
}

// Confirmation dialog; with {note:true} it also asks for a short note. Resolves to false / true / note text.
export function confirmBox(text, { note = false } = {}) {
  return new Promise(res => {
    const o = document.createElement('div');
    o.dataset.overlay = 1; o.className = 'fixed inset-0 z-50 grid place-items-center bg-black/40';
    o.innerHTML = `<div class="card w-96"><p class="mb-4 text-sm"></p>${note ? '<input class="inp mb-4" placeholder="Note (optional)">' : ''}<div class="flex justify-end gap-2"><button class="btn-s" data-n>Cancel</button><button class="btn-p" data-y>Confirm</button></div></div>`;
    o.querySelector('p').textContent = text;
    const done = v => { o.remove(); res(v); };
    o.querySelector('[data-n]').onclick = () => done(false);
    o.querySelector('[data-y]').onclick = () => done(note ? (o.querySelector('input').value || true) : true);
    document.body.appendChild(o);
  });
}

// A transaction note becomes HTML in this one function only (used by the table row and the list item below).
export const noteHtml = t => esc(t.note);
// Table row (activity, admin) – the list item further down is the dashboard variant.
export const renderTransactionRow = t => `<tr class="cursor-pointer border-t border-outline-variant/40 hover:bg-surface-container-low" data-tx='${esc(JSON.stringify(t))}'>
  <td class="px-4 py-3 text-sm">${day(t.createdAt)}</td>
  <td class="px-4 py-3 text-sm font-semibold">${esc(t.counterpartyName)}</td>
  <td class="px-4 py-3 text-sm text-on-surface-variant">${noteHtml(t)}</td>
  <td class="px-4 py-3 text-right text-sm font-bold ${t.direction === 'in' ? 'text-emerald' : ''}">${t.direction === 'in' ? '+' : '-'}${money(t.amount)}</td>
  <td class="px-4 py-3">${chip(t.status)}</td></tr>`;
export const txTable = rows => `<table class="w-full text-left"><thead><tr class="text-xs uppercase text-on-surface-variant"><th class="px-4 py-2">Date</th><th class="px-4 py-2">Counterparty</th><th class="px-4 py-2">Note</th><th class="px-4 py-2 text-right">Amount</th><th class="px-4 py-2">Status</th></tr></thead><tbody>${rows.map(renderTransactionRow).join('')}</tbody></table>`;

// Click a row -> side detail panel.
export function bindTxDetails(root) {
  root.querySelectorAll('[data-tx]').forEach(tr => tr.onclick = () => {
    const t = JSON.parse(tr.dataset.tx), p = document.createElement('aside');
    p.dataset.overlay = 1; p.className = 'fixed inset-y-0 right-0 z-40 w-96 border-l border-outline-variant bg-white p-6 shadow-xl';
    p.innerHTML = `<button class="btn-s float-right" data-x>Close</button><h2 class="mb-4 text-lg font-bold">Transaction</h2><dl class="space-y-3 text-sm">${[['Reference', 'TX-' + t.id], ['Date', day(t.createdAt)], ['Counterparty', t.counterpartyName], ['IBAN', t.counterpartyIban], ['Amount', money(t.amount)], ['Note', t.note], ['Status', t.status]].map(([k, v]) => `<div><dt class="lbl">${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
    p.querySelector('[data-x]').onclick = () => p.remove(); document.body.appendChild(p);
  });
}

export const initials = n => String(n || '?').split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase();
export const clock = d => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
export const renderTransactionItem = (t, full) => `<div class="flex cursor-pointer items-center gap-4 border-t border-outline-variant/40 px-6 py-4 first:border-0 hover:bg-surface-container-low" data-tx='${esc(JSON.stringify(t))}'><span class="grid h-11 w-11 place-items-center rounded-full ${t.direction === 'in' ? 'bg-emerald/10 text-emerald' : 'bg-indigo-50 text-[#312E81]'}">${icon(t.direction === 'in' ? 'down' : 'up')}</span><div class="min-w-0 flex-1"><p class="font-semibold">${esc(t.counterpartyName)}</p><p class="truncate text-xs text-on-surface-variant">${full ? `${esc(t.counterpartyIban)} \u00b7 ${clock(t.createdAt)} \u00b7 ` : ''}${noteHtml(t)}${full ? '' : ` \u00b7 ${day(t.createdAt)}`}</p></div><div class="text-right"><p class="font-bold ${t.direction === 'in' ? 'text-emerald' : ''}">${t.direction === 'in' ? '+' : '-'}${money(t.amount)}</p>${chip(t.status)}</div></div>`;
