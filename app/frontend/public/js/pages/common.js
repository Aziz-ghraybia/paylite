// Small helpers shared by the page scripts (no inline handlers in the HTML).
export const $ = (s, r = document) => r.querySelector(s);
export const show = el => el.classList.remove('hidden');
export const hide = el => el.classList.add('hidden');
export const saveSession = r => { sessionStorage.setItem('token', r.token); sessionStorage.setItem('user', JSON.stringify(r.user)); };

// Show/hide password button. Works with Font Awesome <i> icons and Material Symbols <span> icons.
export function bindToggle(btn, input) {
  const apply = () => {
    const shown = input.type === 'text', i = btn.querySelector('i');
    if (i) { i.classList.toggle('fa-eye', !shown); i.classList.toggle('fa-eye-slash', shown); }
    else { const s = btn.querySelector('span'); if (s) s.textContent = shown ? 'visibility_off' : 'visibility'; }
  };
  btn.addEventListener('click', () => { input.type = input.type === 'password' ? 'text' : 'password'; apply(); });
  apply();
}
