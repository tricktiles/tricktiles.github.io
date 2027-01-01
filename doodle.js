// Pictionary's screens. The rules are on the server (rooms.js). Lines go out as they're drawn, and come in through ink().
const INKS = ['#1b1424', '#7d7a8c', '#e8283c', '#ff8a1f', '#ffd21f', '#2fae4e', '#8fdc5a', '#1f7de0', '#5cc8ff', '#7a3fd0', '#ff7fb8', '#8a5230', '#f3c49a', '#0f766e', '#c9184a', '#ffffff'], SIZES = [['Thin', 6, 7], ['Medium', 16, 14], ['Thick', 38, 24]], W = 1000, H = 800;
let E, s = null, lines = [], n = 0, round = -1, color = 0, width = 16, rub = false, parts = null, asking = false, now_ = null, next = 1, last = '', heard = 0;
export const use = e => { E = e; };
const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = W; cv.height = H; cv.className = 'paper';
/** What was just said, over the top right of the paper on a phone. Each one fades away by itself. */ const pops = document.createElement('div'); pops.className = 'pops'; pops.setAttribute('aria-hidden', 'true');
function stroke(l, from = 3) { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INKS[l[1]] ?? '#000'; c.lineWidth = l[2]; c.beginPath(); const i = Math.max(3, from - 2); c.moveTo(l[i], l[i + 1]); if (l.length - i < 4) c.lineTo(l[i] + .1, l[i + 1]); for (let k = i + 2; k < l.length; k += 2) c.lineTo(l[k], l[k + 1]); c.stroke(); }
function paint() { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); for (const l of lines) stroke(l); }
function apply(m) { if (m.op === 'undo') { lines.pop(); return paint(); } if (m.op === 'clear') { lines = []; return paint(); } let l = lines.at(-1); if (l?.[0] !== m.line) lines.push(l = [m.line, m.color, m.width]); const from = l.length; l.push(...m.at); stroke(l, from); }
/** The whole drawing, for somebody who has just come in or missed a bit. */
async function fetch_() { if (asking) return; asking = true; try { const [code, r] = await E.raw('canvas'); if (code === 200 && r.round === s?.round) { round = r.round; n = r.n; lines = r.ink; next = (lines.at(-1)?.[0] ?? 0) + 1; paint(); } } catch {} asking = false; }
/** Somebody drew a bit more. */
export function ink(m) { if (s?.game !== 'doodle' || m.round !== s.round) return; if (m.round !== round || m.n !== n + 1) return fetch_(); n = m.n; apply(m); }

let out = [], timer = 0;
function send(end) { clearTimeout(timer); timer = 0; if (!now_ || !out.length) return; for (let i = 0; i < out.length; i += 200) E.raw('ink', { line: now_[0], color: now_[1], width: now_[2], at: out.slice(i, i + 200), end: end && i + 200 >= out.length ? 1 : 0 }).catch(() => {}); out = []; }
const spot = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * W), Math.round((e.clientY - r.top) / r.height * H)].map((v, i) => Math.max(-50, Math.min((i ? H : W) + 50, v))); };
const may = () => s?.game === 'doodle' && s.artist && s.phase === 'DRAW';
cv.addEventListener('pointerdown', e => { if (!may() || now_ || e.button) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = spot(e); now_ = [next++, rub ? 15 : color, rub ? 70 : width, ...p]; now_.by = e.pointerId; lines.push(now_); stroke(now_); out = [...p]; timer = setTimeout(send, 60); });
cv.addEventListener('pointermove', e => { if (!now_ || e.pointerId !== now_.by) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = spot(q); if (Math.hypot(p[0] - now_.at(-2), p[1] - now_.at(-1)) < 5) continue; const from = now_.length; now_.push(...p); out.push(...p); stroke(now_, from); } timer ||= setTimeout(send, 60); });
const up = e => { if (!now_ || e.pointerId !== now_.by) return; if (!out.length) out = now_.slice(-2); send(true); now_ = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const op = what => { if (now_ || !lines.length) return; apply({ op: what }); E.raw('ink', { op: what }).catch(() => {}); };

function tools() {
  const { el, button } = E, all = el('div', { cls: 'tools' }), draw = () => all.replaceChildren(
    el('div', { cls: 'inks' }, INKS.slice(0, 15).map((k, i) => button('', () => { color = i; rub = false; draw(); }, '', { style: 'background:' + k, 'aria-label': 'Color ' + (i + 1), 'aria-pressed': String(!rub && color === i) }))),
    el('div', { cls: 'pens' }, SIZES.map(([t, w, d]) => button('', () => { width = w; rub = false; draw(); }, '', { style: `--d:${d}px`, 'aria-label': t, 'aria-pressed': String(!rub && width === w) })), button('Eraser', () => { rub = !rub; draw(); }, '', { 'aria-pressed': String(rub) }), button('Undo', () => op('undo')), button('Clear', () => op('clear')))); draw(); return all;
}
/** The page for this turn. update() then changes only what's new, so nobody loses what they're typing. */
export function board(state) {
  s = state; const { el, button, act } = E;
  if (s.phase === 'DONE') return E.done();
  if (s.phase === 'PICK') return s.choices ? [el('h1', { cls: 'center' }, 'Pick what to draw'), E.left(), el('div', { cls: 'picks' }, s.choices.map((w, i) => button(w, () => act('choose', { i }), 'full')))] : [el('h1', { cls: 'center', style: 'margin-top:40px' }, `${s.by} is picking a word`), E.left(), s.players.some(p => p.score) ? E.scores(false) : null];
  if (round !== s.round) { lines = []; n = 0; round = s.round; next = 1; now_ = null; paint(); if (s.inked) fetch_(); }
  const over = s.phase === 'REVEAL', word = el('div', { cls: 'word' }), said = el('div', { cls: 'said_', 'aria-live': 'polite' }), give = el('div', { cls: 'chips give_' }); parts = { word, said, give }; last = ''; heard = s.heard; pops.replaceChildren();
  let guess = null; if (s.guessing) { const i = el('input', { placeholder: 'What is it?', maxlength: 40, 'aria-label': 'Your guess', autocomplete: 'off', autocapitalize: 'off', enterkeyhint: 'send' }), go = () => { const text = i.value.trim(); if (text) { i.value = ''; act('say', { text }); } i.focus(); }; i.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); guess = el('div', { cls: 'give mine' }, i, button('Guess', go, 'hot')); if (matchMedia('(hover: hover)').matches) setTimeout(() => i.focus(), 0); }
  const page = el('div', { cls: 'doodle ' + (may() ? 'draws' : guess ? 'guesses' : 'looks') }, el('div', { cls: 'art' }, el('div', { cls: 'over' }, word, E.left()), el('div', { cls: 'sheet' }, cv, pops)), may() ? tools() : guess,
    el('div', { cls: 'talk' }, may() ? el('div', {}, el('div', { cls: 'small muted' }, 'Somebody shouted it out? Tap their name.'), give) : null, over ? E.doing(s.last ? 'See the scores' : 'Next drawing', 'next', () => ({ round: s.round })) : null, said, over ? E.scores(true) : null, s.host && s.phase === 'DRAW' ? E.doing('End this turn', 'hurry', null, 'plain') : null));
  update(s); return page;
}
export function update(state) {
  s = state; if (!parts || !['DRAW', 'REVEAL'].includes(s.phase)) return; const { el, button } = E, sig = JSON.stringify([s.word, s.blanks, s.said, s.got, s.players.map(p => p.id)]);
  if (!s.artist && s.inked !== n && s.phase === 'DRAW' && s.round === round && s.inked > n) fetch_();
  for (const m of s.heard > heard ? s.said.slice(-Math.min(4, s.heard - heard)) : []) { const e = el('p', { cls: m.got ? 'got' : '' }, el('b', {}, m.name), m.got ? ' got it!' : ' ' + m.text); e.addEventListener('animationend', () => e.remove()); setTimeout(() => e.remove(), 5000); pops.append(e); while (pops.children.length > 4) pops.firstChild.remove(); } heard = s.heard;
  if (sig === last) return; last = sig;
  parts.word.replaceChildren(...(s.word ? [el('b', {}, s.word)] : s.blanks.split(' ').map(w => el('span', { 'aria-label': w.length + ' letters' }, [...w].map(l => el('i', {}, l === '_' ? '' : l))))), s.artist ? '' : el('small', {}, s.phase === 'REVEAL' ? `${s.by} drew it` : s.word ? 'You got it!' : `${s.by} is drawing`));
  parts.said.replaceChildren(...s.said.map(m => el('p', { cls: m.got ? 'plus' : '' }, el('b', {}, m.name), m.got ? ' got it!' : ' ' + m.text)).reverse());
  parts.give.replaceChildren(...s.players.filter(p => p.id !== s.id && !s.got.includes(p.id)).map(p => button(p.name, () => E.act('give', { id: p.id }))));
}
paint();
