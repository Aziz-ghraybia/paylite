import { api } from '../api.js';
import { $, show, hide, bindToggle } from './common.js';

const form = $('#register-form'), name = $('#reg-name'), email = $('#reg-email'), pw = $('#password-field'), cf = $('#confirm-password-field');
const terms = $('#reg-terms'), err = $('#reg-error'), banner = $('#registration-banner');
const spans = [...document.querySelectorAll('span')], byText = t => spans.find(s => s.textContent.trim() === t);
const [nameOk, emailOk] = spans.filter(s => s.classList.contains('material-symbols-outlined') && s.textContent.trim() === 'check_circle');
const mismatch = byText('Passwords do not match').parentElement;
const row = byText('Password strength').parentElement, label = row.children[1], bars = [...row.nextElementSibling.children];

document.querySelectorAll('[data-toggle]').forEach(b => bindToggle(b, document.getElementById(b.dataset.toggle)));
$('[aria-label="Dismiss banner"]', banner).addEventListener('click', () => hide(banner));

const LEVELS = [['Enter a password', '#94a3b8'], ['Weak', '#ba1a1a'], ['Fair', '#d97706'], ['Good', '#0d9488'], ['Strong', '#059669']];
const score = p => !p ? 0 : Math.max(1, (p.length >= 8) + (/[a-z]/.test(p) && /[A-Z]/.test(p)) + /\d/.test(p) + /[^A-Za-z0-9]/.test(p));
const vis = (el, on) => { if (el) el.style.display = on ? '' : 'none'; };

function refresh() {
  const n = score(pw.value), [text, color] = LEVELS[n];
  bars.forEach((b, i) => { b.style.backgroundColor = i < n ? color : '#e2e8f0'; });
  label.lastChild.textContent = ' ' + text + ' '; label.style.color = color;
  if (label.firstElementChild) label.firstElementChild.style.backgroundColor = color;
  vis(nameOk, name.value.trim().length >= 2); vis(emailOk, email.value !== '' && email.validity.valid);
  (cf.value && cf.value !== pw.value ? show : hide)(mismatch);
}
[name, email, pw, cf].forEach(i => i.addEventListener('input', refresh)); refresh();

form.addEventListener('submit', async e => {
  e.preventDefault(); hide(err);
  const fail = m => { err.textContent = m; show(err); };
  if (name.value.trim().length < 2) return fail('Please enter your full name.');
  if (pw.value.length < 8) return fail('Password must be at least 8 characters.');
  if (pw.value !== cf.value) return fail('Passwords do not match.');
  if (!terms.checked) return fail('Please accept the terms to continue.');
  const btn = $('[type=submit]', form); btn.disabled = true;
  try {
    await api('/auth/register', { method: 'POST', body: { fullName: name.value.trim(), email: email.value.trim(), password: pw.value } });
    $('#reg-email-out').textContent = email.value.trim(); show(banner);
    form.querySelectorAll('input,button').forEach(x => { x.disabled = true; });
    setTimeout(() => { location.href = 'login.html'; }, 1800);
  } catch (x) { fail(x.message); btn.disabled = false; }
});
