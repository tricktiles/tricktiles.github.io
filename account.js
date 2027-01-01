// Talking to our server, and who's logged in. Every page uses it.
import { el, keep } from './common.js';
const here = ['localhost', '127.0.0.1'].includes(location.hostname);
const online = 'https://tricktiles-web.hi-bubbles.workers.dev';
export const SERVER = here ? 'http://127.0.0.1:8788' : online;
/** {token, name, admin}, or null. */
export const mine = () => keep.get('login');
if (mine()?.admin && mine().name === 'login') keep.put('login', { ...mine(), name: 'admin' });
export async function api(path, data = {}, more = {}) {
  const r = await fetch(`${SERVER}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(mine() ? { authorization: 'Bearer ' + mine().token } : {}) }, body: JSON.stringify(data), ...more }), body = await r.json();
  if (r.status === 401 && mine()) keep.put('login', null); return [r.status, body];
}
/** The password never leaves this browser. What's sent is this, which takes far too long to work back from. */
export async function stretch(name, password) {
  // The admin used to be called "login", and keeps the password from then.
  if (name.trim().toLowerCase() === 'admin') name = 'login';
  const t = new TextEncoder(), key = await crypto.subtle.importKey('raw', t.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: t.encode('trick tiles ' + name.trim().toLowerCase()), iterations: 600_000 }, key, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export const loginLink = text => el('a', { cls: 'button hot full', href: 'account.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.hash) }, text);

/** Adds up time while the page is showing. [game] says which it is, or null for none. [tell] sends it off: without one it's for somebody who's logged in. */
export function count(game, tell = d => mine() && api('my/played', d, { keepalive: true })) {
  let secs = 0, was = null;
  const send = () => { if (!was || secs < 5) return; const d = new Date(), two = n => String(n).padStart(2, '0'); Promise.resolve(tell({ game: was, day: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, hour: d.getHours(), seconds: Math.min(120, secs) })).catch(() => {}); secs = 0; };
  setInterval(() => { const g = document.visibilityState === 'visible' ? game() : null; if (g && g !== was) { send(); secs = 0; was = g; } if (g) secs++; if (secs >= 60) send(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send(); });
}
