// Logging in, making an account, and getting back in with the secret color and animal. The admin's first password is a temporary one from admin.mjs.
import { el, button, keep } from './common.js';
import { api, mine, stretch } from './account.js';
import { ANIMALS, COLORS } from './secret.js';
const app = document.getElementById('app'), asked = new URLSearchParams(location.search).get('next') ?? '', next = /^(together|race|yoga|admin)\.html(#[A-Za-z/]{0,20})?$/.test(asked) ? asked : './';
let name = '', note = '', temp = '';
/** What's wrong with a new password, if anything. */
const weak = (a, b) => [...a].length < 8 ? 'Your password needs at least 8 characters' : !/\p{L}/u.test(a) ? 'Your password needs a letter' : !/\p{N}/u.test(a) ? 'Your password needs a number' : !/[^\p{L}\p{N}\s]/u.test(a) ? 'Your password needs a special character, like ! or ?' : a.toLowerCase().includes(name.toLowerCase()) ? 'Leave your username out of it' : a !== b ? "The two passwords aren't the same" : '';
const field = (label, props) => { const i = el('input', { 'aria-label': label, placeholder: label, ...props }); return i; };
const user = () => field('Username', { autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', maxlength: 20, value: name });
const pass = (label, how) => field(label, { type: 'password', autocomplete: how, maxlength: 200 });
const mail = () => field('Email', { type: 'email', autocomplete: 'email', maxlength: 120 });
const NEEDS = [['At least 8 characters', p => [...p].length >= 8], ['1 letter', p => /\p{L}/u.test(p)], ['1 number', p => /\p{N}/u.test(p)], ['1 special character (! ? # …)', p => /[^\p{L}\p{N}\s]/u.test(p)]];
/** The box around a new password, saying what it needs and ticking that off as it's typed. */
const needs = a => { const all = NEEDS.map(([text, ok]) => [el('li', {}, text), ok]); a.addEventListener('input', () => { for (const [li, ok] of all) li.className = ok(a.value) ? 'ok' : ''; }); return el('div', { cls: 'needs' }, a, el('ul', {}, all.map(([li]) => li))); };
/** A color and an animal to pick. */
function secret(title, about) {
  let c = '', a = ''; const said = el('p', { cls: 'gold center', role: 'status' }), row = (label, all, draw, set) => { const bs = Object.entries(all).map(([k, v]) => { const b = button(draw(v), () => { set(k); for (const o of bs) o.setAttribute('aria-pressed', String(o === b)); said.textContent = c && a ? `${c[0].toUpperCase()}${c.slice(1)} ${a}` : ''; }, '', { 'aria-label': k, title: k, 'aria-pressed': 'false' }); if (v[0] === '#') b.style.background = v; return b; }); return el('div', { cls: 'pick6', role: 'group', 'aria-label': label }, bs); };
  return { box: el('div', { cls: 'panel' }, el('b', {}, title), el('p', { cls: 'muted small' }, about), row('Color', COLORS, () => '', k => c = k), row('Animal', ANIMALS, v => v, k => a = k), said), pick: () => c && a && `${c} ${a}` };
}
const go = hash => { location.hash = hash; };
/** A page with some boxes and one thing to do with them. */
function form(title, about, boxes, text, act, ...more) {
  const error = el('p', { id: 'error', cls: 'error', role: 'alert' }), b = el('button', { type: 'submit', cls: 'hot full' }, text), f = el('form', {}, boxes, error, b);
  f.onsubmit = async e => { e.preventDefault(); b.disabled = true; error.textContent = ''; try { error.textContent = await act() ?? ''; } catch { error.textContent = "Can't reach the server. Try again"; } b.disabled = false; };
  app.replaceChildren(el('div', { cls: 'bar' }, el('a', { href: './', 'aria-label': 'Home' }, '‹'), el('h1', {}, title)), note ? el('p', { cls: 'gold' }, note) : '', about ? el('p', { cls: 'muted' }, about) : '', f, ...more); note = ''; (boxes.find(i => !i.value) ?? boxes[0])?.focus();
}
const link = (text, hash) => button(text, () => { name = app.querySelector('input[autocomplete=username]')?.value ?? name; go(hash); }, 'plain');
const enter = r => { keep.put('login', { token: r.token, name: r.name, admin: r.admin }); location.replace(r.admin && next === './' ? 'admin.html' : next); };
const pages = {
  login() { const u = user(), p = pass('Password', 'current-password'); form('Log in', '', [u, p], 'Log in', async () => { name = u.value; if (!u.value.trim() || !p.value) return 'Type your username and password'; const [c, r] = await api('door/login', { name, pass: await stretch(name, p.value) }); if (c === 200) return enter(r); const t = p.value.trim().toLowerCase(); if (c === 403 && /^[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}$/.test(t)) { temp = t; return go('choose'); } return r.error; }, el('p', { cls: 'center' }, link('Make an account', 'signup'), link('Forgot it?', 'reset'))); },
  signup() {
    const u = user(), e = mail(), a = pass('Password', 'new-password'), b = pass('The same again', 'new-password'), s = secret('Pick a secret color and animal', "You'll need them if you forget your password, so remember them and don't tell anyone.");
    form('Make an account', "Your username can't be changed later.", [u, e, needs(a), b, s.box], 'Make my account', async () => { name = u.value.trim(); if (!name || !e.value.trim()) return 'Type a username and your email'; const w = weak(a.value, b.value); if (w) return w; if (!s.pick()) return 'Pick a color and an animal'; const [c, r] = await api('door/signup', { name, email: e.value, secret: s.pick(), pass: await stretch(name, a.value) }); if (c !== 200) return r.error; enter(r); },
      el('p', { cls: 'muted small' }, 'We keep your username, your email, and how your car looks, and which games you play here, when and for how long, and how long people play in rooms you open, so whoever runs Trick Tiles can see what people like. We never email you: your email is only for getting back in. You can delete it all at any time.'), el('p', { cls: 'center' }, link('I have an account', 'login')));
  },
  reset() {
    const u = user(), e = mail(), a = pass('Your new password', 'new-password'), b = pass('The same again', 'new-password'), s = secret('Your secret color and animal', 'The ones you picked when you made your account.');
    form('Forgot your password?', 'Tell us these, and pick a new one.', [u, e, s.box, needs(a), b], 'Save and log in', async () => { name = u.value.trim(); if (!name || !e.value.trim()) return 'Type your username and email'; if (!s.pick()) return 'Pick your color and animal'; const w = weak(a.value, b.value); if (w) return w; const [c, r] = await api('door/reset', { name, email: e.value, secret: s.pick(), pass: await stretch(name, a.value) }); if (c !== 200) return r.error; enter(r); }, el('p', { cls: 'center' }, link('Back to logging in', 'login')));
  },
  choose() {
    const u = user(), t = field('Temporary password', { autocomplete: 'one-time-code', autocapitalize: 'none', spellcheck: 'false', maxlength: 20, value: temp }), a = pass('Your new password', 'new-password'), b = pass('The same again', 'new-password');
    form('Choose a password', '', [u, t, needs(a), b], 'Save and log in', async () => { name = u.value.trim(); if (!name || !t.value.trim()) return 'Type your username and the temporary password'; const w = weak(a.value, b.value); if (w) return w; const [c, r] = await api('door/choose', { name, temp: t.value, pass: await stretch(name, a.value) }); if (c !== 200) return r.error; enter(r); });
  },
  password() {
    name = mine().name; const o = pass('Your password now', 'current-password'), a = pass('Your new password', 'new-password'), b = pass('The same again', 'new-password');
    form('Change password', '', [o, needs(a), b], 'Save', async () => { if (!o.value) return 'Type the password you have now'; const w = weak(a.value, b.value); if (w) return w; const [c, r] = await api('my/password', { old: await stretch(name, o.value), pass: await stretch(name, a.value) }); if (c === 401) return go('login'); if (c !== 200) return r.error; note = 'Your password is changed.'; go('me'); }, el('p', { cls: 'center' }, link('Back', 'me')));
  },
  async me() {
    let r; try { let c; [c, r] = await api('my/me'); if (c !== 200) return go('login'); } catch { r = { name: mine().name, email: '' }; }
    let sure = false; setTimeout(() => note = ''); const say = el('p', { cls: 'error', role: 'alert' }), code = el('b', { cls: 'mycode' }, r.code ?? ''), leave = () => { keep.put('login', null); location.replace('./'); };
    app.replaceChildren(el('div', { cls: 'bar' }, el('a', { href: './', 'aria-label': 'Home' }, '‹'), el('h1', {}, r.name)), note ? el('p', { cls: 'gold' }, note) : '', el('p', { cls: 'muted' }, r.email), r.admin ? el('a', { cls: 'button hot full', href: 'admin.html' }, 'User stats') : '', button('Change password', () => go('password'), 'full'),
      el('p', { cls: 'muted' }, 'Your room code is ', code), el('div', { cls: 'pair' }, button('Reset room code', async () => { try { const [c, x] = await api('my/code'); if (c === 200) { code.textContent = x.code; say.textContent = ''; } else say.textContent = x.error; } catch { say.textContent = "Can't reach the server. Try again"; } }), button('Log out', async () => { try { await api('my/logout'); } catch {} leave(); })), r.admin ? '' : button('Delete my account', async e => { if (!sure) { sure = true; e.currentTarget.textContent = 'Really delete it, for good?'; return; } try { const [c, x] = await api('my/gone'); if (c === 200) leave(); else say.textContent = x.error; } catch { say.textContent = "Can't reach the server. Try again"; } }, 'plain full'), say);
  },
};
let drew = ''; function draw() { const h = location.hash.slice(1); drew = Object.hasOwn(pages, h) && (mine() || !['me', 'password'].includes(h)) ? h : mine() ? 'me' : 'login'; pages[drew](); }
addEventListener('hashchange', draw); draw();
