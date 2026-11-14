import { api } from '../api.js';
import { $, show, hide, bindToggle, saveSession } from './common.js';

const form = $('#login-form'), banner = $('#login-error'), msg = $('p', banner);
$('button', banner).addEventListener('click', () => hide(banner));
bindToggle($('#togglePasswordBtn'), $('#password'));

form.addEventListener('submit', async e => {
  e.preventDefault(); hide(banner);
  const btn = $('[type=submit]', form); btn.disabled = true;
  try {
    saveSession(await api('/auth/login', { method: 'POST', body: { email: form.email.value.trim(), password: form.password.value } }));
    location.href = 'dashboard.html';
  } catch (x) { msg.textContent = x.message; show(banner); btn.disabled = false; }
});
