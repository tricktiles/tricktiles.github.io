import { el, button, keep, stayAwake } from './common.js';
import { qrPicture } from './qr.js';
import { SERVER, api, count, loginLink, mine } from './account.js';
import { enter as open_ } from './room.js';
import { GAMES, card } from './games.js';
import { spyBoard, spySetup } from './spy.js';
import * as doodle from './doodle.js'; import { headsBoard, stop as headsStop } from './heads.js';
import { fetchCar, grid, unpark } from './party.js';
import * as frame from './frame.js';
import * as race from './race.js'; import * as kart from './rally.js';

const app = document.getElementById('app'), NS = 'http://www.w3.org/2000/svg';
const COLORS = ['#ff4b4b', '#4d9bff', '#ffd93b', '#3fd16b', '#ff9330', '#c27bff', '#ff8fd0', '#3fe0e0', '#ffffff', '#b5e550', '#d9a066', '#a9b4c8', '#ff6f91', '#6f7bff', '#e0c3ff', '#2fb58a', '#ffc6a5', '#8fb8d8', '#c9566b', '#7fd6b0'];
/** Games started in the app have codes too. Those are on our server, wherever this page is. */
const fromApp = async code => { if (!/^[A-HJ-NP-Z2-9]{6}$/i.test(code)) return false; const at = `${SERVER}/${code.toUpperCase()}/`; try { if (!(await fetch(at)).ok) return false; } catch { return false; } location.href = at; return true; };
const RACES = { race, kart };
const wanted = () => { const [code, game] = location.hash.slice(1).split('/'); return { code: /^[B-DF-HJ-NP-TV-XZ]{4}(?:[B-DF-HJ-NP-TV-XZ]{2})?$/i.test(code) && !GAMES[code.toLowerCase()] ? code.toUpperCase() : '', game: Object.hasOwn(GAMES, code) ? code : Object.hasOwn(GAMES, game) ? game : null }; };
let me = null, s = null, drawn = '', pos = 50, base = new URL('.', location.href).href, room = null, endAt = null, hidden = false, inviting = false, naming = null;

const show = (...kids) => app.replaceChildren(...kids.flat(Infinity).filter(Boolean));
const say = text => { const e = document.getElementById('error'); if (e) e.textContent = text; };
/** What the racing games and Secret Spy need from here. */
export const E = { el, button, act: (w, d) => act(w, d), raw: (w, d) => room ? room.act(w, d) : Promise.reject(new Error('left')), got: r => got(r), say: t => say(t), doing: (...a) => doing(...a), who: (...a) => who(...a), left: () => left(), chips: (...a) => chips(...a), scores: g => scores(g), done: () => done(), remaining: () => endAt == null ? 0 : endAt - performance.now(), colors: COLORS, redraw: () => { drawn = ''; if (s) draw(); } };
race.use(E); kart.use(E); doodle.use(E);
/** Tells the room what I did. */
async function act(what, data = {}) { try { const [c, r] = await room.act(what, data); if (c === 200) r.gone ? home() : got(r); else if (c === 403) out(r.error); else say(r.error); } catch { say("Can't reach the room. Try again"); } }
const doing = (text, what, data, cls = 'hot full') => button(text, async e => { const b = e.currentTarget; b.disabled = true; await act(what, data?.()); b.disabled = false; }, cls);

// ---- Getting in ----
/** Rooms this page has tried by itself, so it never goes round in circles. */ const tried = new Set();
function door(note = '') {
  s = null; drawn = ''; stayAwake(false); quiet(); const { code, game } = wanted(), G = GAMES[game]; document.title = G?.[0] ?? 'Host a room';
  const error = el('p', { id: 'error', cls: 'error center', role: 'alert' }, note), top = (text, to = './') => el('div', { cls: 'bar' }, el('a', { href: to, 'aria-label': 'Home' }, '‹'), text ? el('h1', {}, text) : null), joining = !!code || location.hash === '#join', starting = !!G || location.hash === '#new';
  // Starting and joining never share a page. With neither picked yet, that's the only thing to choose.
  if (!joining && !starting) return show(top(''), error, el('a', { cls: 'button hot', href: '#new' }, 'Host a room'), el('a', { cls: 'button', href: '#join' }, 'Join'));
  const name = el('input', { placeholder: 'Your name', maxlength: 16, 'aria-label': 'Your name', autocomplete: 'nickname', value: mine()?.name || keep.get('called', keep.get('name')) || '' }), box_ = mine() ? null : name;
  const enter = async (path, data) => {
    if (!name.value.trim() && !data.watch) { name.focus(); return say('Write your name first'); }
    if (!mine()) keep.put('called', name.value.trim()); say('');
    try { const [c, r] = await api('room/' + path, { name: name.value, ...data }); if (c !== 200) { if (path === 'join' && await fromApp(data.code)) return; if (c === 401) door(r.error); return say(r.error); } me = r; keep.put('room', me); history.replaceState(null, '', '#' + me.code); listen(); } catch { say("Can't reach the server. Try again"); }
  };
  const enterKey = (i, b) => i.addEventListener('keydown', e => { if (e.key === 'Enter') b.click(); });
  if (joining) {
    const box = code ? null : el('input', { placeholder: 'Room code', maxlength: 6, 'aria-label': 'Room code', autocapitalize: 'characters', autocomplete: 'off', cls: 'caps' });
    const join = button('Join', () => { const c = code || box.value.trim(); [4, 6].includes(c.length) ? enter('join', { code: c }) : say('The code has 6 letters'); }, 'hot full'); enterKey(name, join); if (box) enterKey(box, join);
    // Nothing to fill in when the link has the code and this browser knows the name. It can be changed once they're in.
    if (box) box.addEventListener('input', () => { if (box.value.trim().length === 6) name.value.trim() ? join.click() : name.focus(); });
    if (code && name.value.trim() && !note && !tried.has(code)) { tried.add(code); join.click(); }
    return show(top(code ? 'Join room ' + code : 'Join'), box, box_, join, error, el('p', { cls: 'muted small center' }, mine() ? `You're playing as ${mine().name}.` : "You don't need an account to join."));
  }
  if (!mine()) return show(top(G ? '' : 'Host a room'), G ? title(game) : null, error, loginLink('Log in to host a room'));
  const screen = el('input', { type: 'checkbox' }), open = button('Host a room', () => enter('new', { watch: screen.checked, game }), 'hot full'); enterKey(name, open);
  show(top(G ? '' : 'Host a room'), G ? title(game) : null, box_, error, open, el('label', { cls: 'check small' }, screen, 'This is a shared screen, like a TV'));
}
/** Which game this is, big enough that nobody can miss it, and only its own rules. */
const title = (g, about = true) => el('div', { cls: 'title' }, card(el('div'), GAMES[g], false).firstChild, el('div', {}, el('h1', {}, GAMES[g][0]), el('p', { cls: 'muted small' }, GAMES[g][1])), about ? el('p', { cls: 'about' }, GAMES[g][2]) : null);
/** Puts the road away. */
const quiet = (still = false) => { if (!still) frame.close(); for (const g of Object.values(RACES)) g.leave(); document.body.classList.remove('race'); };
function out(note) { quiet(); room?.close(); room = null; me = null; keep.put('room', null); history.replaceState(null, '', 'together.html'); door(note); }

/** Back to the front page, once we're out of the room. */
function home(why = '') { quiet(); room?.close(); room = null; me = null; s = null; keep.put('room', null); location.href = './' + (why && '#' + why); }

function listen() {
  room?.close(); s = null; drawn = ''; stayAwake(true); show(el('h1', { cls: 'center' }, 'Looking for the room…'), el('p', { id: 'error', cls: 'error center', role: 'alert' }));
  room = open_(me, { news: r => { say(''); got(r); }, gone: (note, closed) => s ? home(closed ? 'closed' : 'left') : out(note), ink: m => doodle.ink(m), patch: p => frame.patch(p), lost: () => say('Trying to reach the room again…') });
}
function got(r) { if (s && r.v < s.v) return; s = r; endAt = r.time == null ? null : performance.now() + r.time; draw(); }
const seconds = () => endAt == null ? '' : `${Math.max(0, Math.ceil((endAt - performance.now()) / 1000))} seconds left`;
setInterval(() => { const l = document.getElementById('left'); if (l) l.textContent = seconds(); }, 250);

// ---- Pieces ----
const dot = c => el('i', { cls: 'dot', style: 'background:' + (COLORS[c] ?? '#8d7fc4') });
const who = p => el('span', { cls: p.away ? 'away' : '' }, dot(p.color), p.name, p.id === s.id ? ' (you)' : '', p.away ? ' · away' : '');
const left = () => endAt == null ? null : el('p', { id: 'left', cls: 'gold center', role: 'timer' }, seconds());
const waiting = () => el('p', { id: 'wait', cls: 'muted center' }, waitText());
const waitText = () => s.waiting?.length ? 'Waiting for ' + s.waiting.join(', ') : '';
const scores = gains => el('ul', { cls: 'list' }, [...s.players].sort((a, b) => b.score - a.score).map(p => el('li', {}, who(p), gains ? el('span', { cls: 'plus' }, '+' + p.gain) : null, el('span', {}, p.score))));
const hurry = text => s.host ? doing(text, 'hurry', null, 'full') : null;
function chips(label, key, options) { return [el('div', { cls: 'small muted' }, label), el('div', { cls: 'chips', role: 'group', 'aria-label': label }, options.map(([v, t]) => button(t, () => act('set', { [key]: v }), '', { 'aria-pressed': String(s.opts[key] === v) })))]; }

const at = (p, r) => { const a = Math.PI * (1 - p / 100); return [200 + r * Math.cos(a), 200 - r * Math.sin(a)]; };
const svg = (tag, props) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, v); return e; };
function wedge(a, b, fill) { const [x, y] = at(Math.max(0, a), 180), [u, v] = at(Math.min(100, b), 180); return svg('path', { d: `M200 200L${x} ${y}A180 180 0 0 1 ${u} ${v}Z`, fill }); }
function hand(p, stroke, width) { const [x2, y2] = at(p, 172); return svg('line', { x1: 200, y1: 200, x2, y2, stroke, 'stroke-width': width, 'stroke-linecap': 'round' }); }
/** First letters, stepping inward where markers are close together so each one can be read. */
function badges(list) {
  const placed = [], all = [];
  for (const g of [...list].sort((a, b) => a.at - b.at)) { let r = 166, c = at(g.at, r); while (r > 60 && placed.some(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < 27)) c = at(g.at, r -= 14); placed.push(c); const t = svg('text', { x: c[0], y: c[1] + 6, fill: '#1c0f55', 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 900 }); t.textContent = [...g.name][0].toUpperCase(); all.push(svg('circle', { cx: c[0], cy: c[1], r: 13.5, fill: COLORS[g.color], stroke: '#1c0f55', 'stroke-width': 2 }), t); }
  return all;
}
/** 0 is the left end, 100 the right. */
function dial({ target, guesses = [], move } = {}) {
  const e = svg('svg', { viewBox: '0 0 400 215', class: 'dial' }); e.append(wedge(0, 100, '#25155e'));
  if (target != null) s.bands.map((w, i) => [w, ['#4be1ff', '#ff8a3c', '#ffc547'][i]]).reverse().forEach(([w, c]) => e.append(wedge(target - w, target + w, c)));
  for (const g of guesses) e.append(hand(g.at, '#1c0f55', 10), hand(g.at, COLORS[g.color], 7)); e.append(...badges(guesses));
  if (move) {
    let h = hand(pos, '#fff', 7); e.append(h); e.setAttribute('role', 'slider'); e.setAttribute('tabindex', 0); e.setAttribute('aria-label', `Your guess, from ${s.left} to ${s.right}`); e.setAttribute('aria-valuemin', 0); e.setAttribute('aria-valuemax', 100);
    const put = p => { pos = Math.min(100, Math.max(0, p)); e.setAttribute('aria-valuenow', pos); const n = hand(pos, '#fff', 7); h.replaceWith(n); h = n; }, go = ev => { const r = e.getBoundingClientRect(), k = 400 / r.width; put(Math.round(100 * (1 - Math.atan2(Math.max(200 - (ev.clientY - r.top) * k, 0), (ev.clientX - r.left) * k - 200) / Math.PI))); };
    put(pos); e.onpointerdown = ev => { e.setPointerCapture(ev.pointerId); go(ev); }; e.onpointermove = ev => { if (e.hasPointerCapture(ev.pointerId)) go(ev); };
    e.onkeydown = ev => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key]; if (d) { ev.preventDefault(); put(pos + d * (ev.shiftKey ? 5 : 1)); } };
  }
  e.append(svg('circle', { cx: 200, cy: 200, r: 14, fill: '#f0449a' })); return [e, el('div', { cls: 'ends' }, el('span', {}, '←\u00a0' + s.left), el('span', {}, s.right + '\u00a0→'))];
}

// ---- Screens ----
function draw() {
  if (s.phase === 'RACE' && !s.late) { if (drawn) inviting = false; strip(); if (RACES[s.game].drive(s)) { drawn = ''; naming = null; pause(); return; } }
  const inside = frame.framed(s); quiet(inside); if (inside) frame.open(s, E, me); const racing = Object.hasOwn(RACES, s.game ?? '');
  // Only start the page over when it should look different, so nobody loses what they're typing or a list that's open.
  if (!s.game) unpark();
  const sig = inside ? JSON.stringify([s.game, 'inside', s.host, inviting, !!naming, s.rename, s.me]) : JSON.stringify([s.game, s.phase, s.round, s.host, s.sits, inviting, !!naming, s.rename, s.me, s.id, !s.game || racing || ['spy', 'heads'].includes(s.game) ? { ...s, v: 0, time: 0, cars: 0, t: 0, who: 0, news: 0, off: 0, moved: 0, hops: 0, drops: 0, shots: 0, wait: 0 } : [s.guessing, s.phase === 'GUESS' ? s.guess : 0, s.wrote, s.phase === 'ANSWER' ? s.answer : 0, s.answers, s.mine, ['LOBBY', 'DONE', 'REVEAL'].includes(s.phase) ? [s.players, s.people, s.opts] : 0]]);
  if (sig === drawn) { if (s.game === 'doodle') doodle.update(s); const w = document.getElementById('wait'); if (w) w.textContent = waitText(); return; }
  if (document.activeElement?.tagName === 'SELECT' && drawn) return;
  if (!drawn || s.phase === 'CLUE') pos = 50; if (s.phase !== 'WORDS') hidden = false; drawn = sig; const typing = naming?.contains(document.activeElement); if (!s.rename) naming = null; document.title = GAMES[s.game]?.[0] ?? 'Room ' + s.code; const y = scrollY;
  zoom(s.game === 'doodle' && s.phase === 'DRAW' && !s.late); const leave = wayOut();
  headsStop(); app.className = !s.game || inside || s.game === 'spy' || racing && s.sits && !s.late || s.game === 'doodle' && ['DRAW', 'REVEAL'].includes(s.phase) ? 'wide' : '';
  show(el('div', { cls: 'bar room' }, leave, el('button', { type: 'button', cls: 'code_', onclick: () => { inviting = !inviting; naming = null; draw(); }, 'aria-expanded': String(inviting), 'aria-label': `Room ${s.code}. How to join` }, el('span', { cls: 'muted' }, 'Room'), el('b', {}, s.code), el('i', {}, inviting ? '▴' : '▾')), inviting ? invite() : null, el('span', { cls: 'gap' }), s.rename ? el('button', { type: 'button', cls: 'code_ mine_', onclick: () => { naming = naming ? null : nameBox(); inviting = false; draw(); naming?.querySelector('input').select(); }, 'aria-expanded': String(!!naming), 'aria-label': 'Change your name' }, el('span', {}, s.me), '✏️') : s.screen ? null : el('span', { cls: 'muted small me_' }, s.me), naming), el('p', { id: 'error', cls: 'error center', role: 'alert' }),
    inside ? null : !s.game ? menu() : s.late ? late() : s.phase === 'LOBBY' || racing ? lobby(racing) : { wave, imposter, scatter, spy: () => spyBoard(E, s), doodle: () => doodle.board(s), heads: () => headsBoard(E, s) }[s.game](),
    s.game && !inside ? el('p', { cls: 'center' }, s.host && (!racing || s.late) && !['LOBBY', 'DONE'].includes(s.phase) ? button('End this game', () => act(racing ? 'end' : 'lobby'), 'plain') : null, s.host ? button('Pick another game', () => act('menu'), 'plain') : null, !s.sits && !s.screen && s.phase !== 'LOBBY' && s.people?.filter(p => p.sits).length < s.seats ? button('Take a seat', () => act('sit'), 'plain') : null) : null);
  if (typing) naming?.querySelector('input').focus(); scrollTo(0, y);
}
document.addEventListener('pointerdown', e => { if ((inviting || naming) && s && !e.target.closest?.('.bar.room')) { inviting = false; naming = null; draw(); } });
/** Where somebody changes their name. It's kept as it is while other news comes in. */
function nameBox() {
  const i = el('input', { maxlength: 16, 'aria-label': 'Your name', value: s.me, autocomplete: 'nickname' }), go = async () => { const name = i.value.trim(); if (!name) return i.focus(); naming = null; keep.put('called', name); await act('name', { name }); draw(); };
  i.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); return el('div', { cls: 'invite named' }, i, button('Save', go, 'small'));
}
/** For somebody who came in the middle of a race. */
const late = () => [title(s.game, false), el('h2', { cls: 'center' }, 'The race is on'), el('p', { cls: 'center muted' }, s.sits ? "You're in the next one." : 'Take a seat to be in the next one.'), el('ul', { cls: 'list' }, s.racing.map(n => el('li', {}, el('span', {}, n))))];
/** What each key does, at the top right on a computer. */
function keysGuide() {
  const e = document.getElementById('keys'); if (e.dataset.for === s.game) return; e.dataset.for = s.game; const row = (what, ...ways) => el('div', {}, el('b', {}, what), ways.map((w, i) => [i ? el('i', {}, 'or') : null, w.map(k => el('kbd', {}, k))]));
  e.replaceChildren(row('Steer', ['←', '→'], ['A', 'D'], ['🖱 Mouse']), ...(s.game === 'kart' ? [row('Use your gift', ['Space'], ['Click']), row('Throw it ahead', ['↑'], ['W'], ['Right click'])] : [row('Turbo, when full', ['Space'], ['↑'], ['Click'])]), row('Brake', ['↓'], ['S']));
}
/** The slim bar over a race: the way out, the room's code and my name, the same as on every other page. It's there before the road is measured. */
function strip() {
  document.body.classList.add('race'); const e = document.getElementById('strip'), sig = [s.code, s.host, s.me, inviting].join(); if (e.dataset.for === sig) return; e.dataset.for = sig;
  e.replaceChildren(el('div', { cls: 'bar room' }, button('‹', () => { const b = document.querySelector('#pause .panel'); b.hidden = !b.hidden; }, 'back', { 'aria-label': 'Stop or leave' }), el('button', { type: 'button', cls: 'code_', onclick: () => { inviting = !inviting; strip(); }, 'aria-expanded': String(inviting), 'aria-label': `Room ${s.code}. How to join` }, el('span', { cls: 'muted' }, 'Room'), el('b', {}, s.code), el('i', {}, inviting ? '▴' : '▾')), inviting ? invite() : null, el('span', { cls: 'gap' }), el('span', { cls: 'muted small me_' }, s.me)));
}
/** The way out of a race, with the same choices as everywhere else. */
function pause() {
  keysGuide(); const e = document.getElementById('pause'), sig = [s.code, s.host].join(); if (e.dataset.for === sig) return; e.dataset.for = sig; const pick = (text, go, cls = 'full') => button(text, () => { box.hidden = true; go(); }, cls);
  const box = el('div', { cls: 'panel', hidden: true }, pick('Keep racing', () => {}, 'hot full'), s.host ? pick('End this game', () => act('end')) : null, s.host ? pick('Pick another game', () => act('menu')) : null, pick(s.host ? 'Close the room' : 'Leave the room', () => act('leave')));
  e.replaceChildren(box);
}
/** Closes the room if it's mine, and leaves it if not. Asks once more, on the button itself. */
let sure = 0;
function wayOut() {
  const b = button('', () => { if (sure > performance.now()) { sure = 0; return act('leave'); } sure = performance.now() + 3000; name(); setTimeout(name, 3050); }, 'out'), name = () => { const on = sure > performance.now(); b.textContent = on ? 'Tap again' : s?.host ? 'Close room' : 'Leave'; b.setAttribute('aria-label', (on ? 'Tap again to ' : '') + (s?.host ? 'close the room for everyone' : 'leave the room')); b.classList.toggle('sure', on); };
  name(); return b;
}
/** While drawing, quick taps mustn't zoom the page. It's back to normal everywhere else. */
function zoom(off) { const m = document.querySelector('meta[name=viewport]'), want = 'width=device-width, initial-scale=1, viewport-fit=cover' + (off ? ', maximum-scale=1' : ''); if (m.content !== want) m.content = want; }
const kick = p => s.host && p.id !== s.id ? button('✕', () => act('kick', { id: p.id }), 'plain', { 'aria-label': 'Remove ' + p.name }) : null;
function invite() {
  const link = `${base}together.html#${s.code}`, text = el('div', { cls: 'link' }, link), copy = button('Copy', async () => { try { await navigator.clipboard.writeText(link); copy.textContent = 'Copied ✓'; } catch { getSelection().selectAllChildren(text); } }, 'small');
  return el('div', { cls: 'invite' }, el('div', { cls: 'qr' }, qrPicture(link)), el('div', {}, text, copy));
}
/** Between games: who's here, and the games to pick from. */
function menu() {
  const list = el('div', {}, el('h2', {}, `${s.people.length} here`), el('ul', { cls: 'list' }, s.people.map(p => el('li', {}, who(p), p.name === s.hostName ? el('span', { cls: 'muted small' }, 'host') : null, kick(p)))));
  return el('div', { cls: 'hall' }, list, el('div', {}, el('h1', {}, s.host ? 'Pick a game' : `${s.hostName} is picking a game`), el('div', { cls: 'cards' }, Object.entries(GAMES).map(([g, game]) => card(s.host ? button('', () => act('pick', { game: g })) : el('div'), game, false)))));
}
/** Before a game starts. */
function lobby(racing) {
  const least = { imposter: 3, spy: 4, booth: 1, yoga: 1 }[s.game] ?? 2, short = least - s.players.length, watching = s.people.filter(p => !p.sits && !p.screen), full = s.players.length >= s.seats;
  const seat = s.screen ? null : s.sits ? watching.length || full ? button('Give up my seat', () => act('stand'), 'plain') : null : button(full ? 'All the seats are taken' : 'Take a seat', () => act('sit'), 'hot full', full ? { disabled: true } : {});
  const seats = watching.length || full ? el('p', { cls: 'center gold' }, `${s.players.length} of ${s.seats} seats taken`) : null, need = short > 0 ? el('p', { cls: 'gold center' }, `${short} more ${short === 1 ? 'player' : 'players'} needed`) : null, wait = watching.length ? el('p', { cls: 'muted small center' }, 'Watching: ' + watching.map(p => p.name).join(', ')) : null;
  if (racing) return [title(s.game, !s.round), seats, s.sits ? null : seat, grid(E, s, kick), need, wait, s.sits ? el('p', { cls: 'center' }, seat) : null];
  const start = s.host ? doing('Start', 'start') : el('p', { cls: 'center muted' }, `${s.hostName} starts it when everyone's here.`);
  if (s.game === 'spy') return [title('spy'), seats, seat, spySetup(E, s), need, s.host ? el('div', { cls: 'panel' }, times(), start) : start, wait];
  return [title(s.game), seats, s.sits ? null : seat, el('ul', { cls: 'list' }, s.players.map(p => el('li', {}, who(p), kick(p)))), need, wait, s.game === 'booth' ? el('p', { cls: 'muted small center' }, 'Photos go through our server to everyone in the room, and are deleted when the strip is started over or the room closes.') : null,
    el('div', { cls: 'panel' }, s.host ? [
      s.game === 'wave' ? [...chips('Clues each', 'rounds', [1, 2, 3, 5].map(n => [n, n])), ...chips('Target', 'size', [['big', 'Big'], ['normal', 'Normal'], ['small', 'Small']]), ...chips('Time to guess', 'limit', [[0, 'No limit'], [30, '30 s'], [60, '60 s']])] : null,
      s.game === 'scatter' ? [...chips('Cards', 'cards', [5, 8, 12, 20].map(n => [n, n])), ...chips('Time for each', 'seconds', [30, 45, 60, 90].map(n => [n, n + ' s']))] : null,
      ['doodle', 'heads'].includes(s.game) ? chips('Turns each', 'turns', [1, 2, 3].map(n => [n, n])) : null,
      s.game === 'doodle' ? chips('Time to draw', 'drawTime', [60, 90, 120, 180].map(n => [n, n + ' s'])) : null,
      s.game === 'heads' ? [...chips('Time for a turn', 'headTime', [30, 60, 90].map(n => [n, n + ' s'])), ...chips('Where the word shows', 'hold', [[0, "Everyone else's screen"], [1, "The guesser's forehead"]]), ...chips('Words', 'deck', [[-1, 'Everything'], ...s.decks.map(([i, n], k) => [k, i + ' ' + n])])] : null] : null, start), s.sits ? el('p', { cls: 'center' }, seat) : null];
}
const times = () => [['Time for a clue', 'clueTime'], ['Time to guess', 'guessTime']].flatMap(([n, k]) => chips(n, k, [[0, 'No limit'], [30, '30 s'], [60, '1 min'], [120, '2 min'], [180, '3 min']]));
function done() {
  const top = Math.max(...s.players.map(p => p.score)), won = s.players.filter(p => p.score === top).map(p => p.name);
  return [el('p', { cls: 'center', style: 'font-size:64px;margin:0' }, '🏆'), el('h1', { cls: 'center' }, won.length === 1 ? won[0] + ' wins!' : won.join(' and ') + ' tie!'), scores(), s.host ? doing('Play again', 'lobby') : null];
}
function wave() {
  const lap = el('p', { cls: 'center muted' }, `Round ${s.lap} of ${s.rounds}`), title = t => el('h1', { cls: 'center' }, t), clue = el('div', { cls: 'clue' }, s.clue);
  if (s.phase === 'DONE') return done();
  if (s.phase === 'WRITE' && s.wrote >= 0) { const n = s.wrote, i = el('input', { placeholder: 'Your clue', maxlength: 60, 'aria-label': 'Your clue' }), b = doing(n + 1 < s.rounds ? 'Next' : 'Finish', 'write', () => ({ n, text: i.value })); i.onkeydown = e => { if (e.key === 'Enter' && i.value.trim()) b.click(); }; return [el('p', { cls: 'center muted' }, `Clue ${n + 1} of ${s.rounds}`), title('Write your clues'), el('p', { cls: 'center muted' }, 'Only you can see the target. Think of something that sits right there.'), ...dial({ target: s.target }), i, b]; }
  if (s.phase === 'WRITE') return [title(s.watch ? 'Everyone is writing their clues' : 'Your clues are in'), waiting(), hurry("Don't wait any longer")];
  if (s.phase === 'CLUE' && s.giver) { const i = el('input', { placeholder: 'Your clue', maxlength: 60, 'aria-label': 'Your clue' }), b = doing('Send it', 'clue', () => ({ text: i.value })); i.onkeydown = e => { if (e.key === 'Enter' && i.value.trim()) b.click(); }; return [lap, title('Your turn to give a clue'), el('p', { cls: 'center muted' }, 'Only you can see the target. Think of something that sits right there.'), ...dial({ target: s.target }), i, b]; }
  if (s.phase === 'CLUE') return [lap, title(s.psychic + ' is thinking of a clue'), ...dial(), scores(), hurry('Skip their turn')];
  if (s.phase === 'GUESS' && (s.giver || s.guess != null || s.watch)) return [title(s.giver ? 'Keep a straight face!' : s.watch ? s.psychic + "'s clue" : 'Locked in'), clue, ...dial({ target: s.target, guesses: s.guess != null ? [{ at: s.guess, color: s.players.find(p => p.id === s.id).color, name: s.me }] : [] }), left(), waiting(), hurry("Don't wait any longer")];
  if (s.phase === 'GUESS') return [el('p', { cls: 'center muted' }, s.psychic + "'s clue"), clue, left(), ...dial({ move: true }), el('p', { cls: 'center muted' }, 'Drag to where you think it is.'), doing('Lock it in', 'guess', () => ({ at: pos })), waiting(), hurry("Don't wait any longer")];
  const by = id => s.players.find(p => p.id === id); return [clue, ...dial({ target: s.target, guesses: s.guesses.filter(g => by(g.id)).map(g => ({ at: g.at, name: by(g.id).name, color: by(g.id).color })) }), scores(true), doing(s.last ? 'See the final scores' : 'Next clue', 'next', () => ({ round: s.round }))];
}
function imposter() {
  if (s.phase === 'REVEAL') return [el('p', { cls: 'center muted', style: 'margin-top:30px' }, 'The imposter was'), el('div', { cls: 'clue', style: 'font-size:44px' }, s.imposter), el('p', { cls: 'center' }, 'Their word: ', el('b', { style: 'color:var(--pink)' }, s.odd)), el('p', { cls: 'center' }, 'Everyone else: ', el('b', { cls: 'plus' }, s.word)), doing('Next round', 'next', () => ({ round: s.round }))];
  const how = [el('h1', { cls: 'center' }, s.starter + ' starts'), el('p', { cls: 'center muted' }, "Take turns describing your word without saying it. One of you has a different word, and might not know it. When you've agreed who it is, the host shows the answer."), s.host ? doing('Reveal the imposter', 'reveal') : null];
  if (s.mine == null) return s.watch ? how : [el('h1', { cls: 'center' }, 'Hang on'), el('p', { cls: 'center muted' }, "You'll get a word next round."), s.host ? doing('Reveal the imposter', 'reveal') : null];
  const w = el('div', { cls: 'clue', style: 'font-size:44px' }, hidden ? '•••' : s.mine); return [el('p', { cls: 'center muted', style: 'margin-top:24px' }, 'Your word is'), w, el('p', { cls: 'center' }, button('Hide or show', () => { hidden = !hidden; w.textContent = hidden ? '•••' : s.mine; })), ...how];
}
function scatter() {
  if (s.phase === 'DONE') return done();
  const head = [el('p', { cls: 'center muted' }, `Card ${s.round} of ${s.cards}`), el('div', { cls: 'letter' }, s.letter), el('h1', { cls: 'center' }, s.category)];
  if (s.phase === 'ANSWER') {
    if (s.watch) return [...head, left(), waiting(), hurry('Show the answers')];
    if (s.answer != null) return [...head, left(), el('div', { cls: 'clue' }, s.answer), waiting(), hurry('Show the answers')];
    const i = el('input', { placeholder: `Something with ${s.letter}`, maxlength: 40, 'aria-label': 'Your answer', autocomplete: 'off' }), b = doing('Send it', 'answer', () => ({ text: i.value })); i.onkeydown = e => { if (e.key === 'Enter' && i.value.trim()) b.click(); }; setTimeout(() => i.focus(), 0); return [...head, left(), i, b, waiting(), hurry('Show the answers')];
  }
  const by = id => s.players.find(p => p.id === id);
  return [el('h1', { cls: 'center' }, `${s.letter} · ${s.category}`), el('ul', { cls: 'list' }, s.answers.filter(a => by(a.id)).map(a => el('li', {}, el('span', {}, dot(by(a.id).color), el('b', { style: a.why ? 'text-decoration:line-through;opacity:.65' : '' }, a.text || '–'), el('span', { cls: 'muted small', style: 'display:block' }, by(a.id).name + (a.why ? ' · ' + a.why : ''))), a.why ? null : el('span', { cls: 'plus' }, '+1'), s.host && a.text && ['', 'Crossed out'].includes(a.why) ? button(a.why ? 'Bring back' : '✕', () => act('strike', { id: a.id }), 'plain', { 'aria-label': a.why ? 'Bring back ' + a.text : 'Cross out ' + a.text }) : null))),
    s.host ? el('p', { cls: 'center muted small' }, "✕ crosses out an answer the group won't accept.") : null, el('h2', {}, 'Scores'), scores(), doing(s.last ? 'See the final scores' : 'Next card', 'next', () => ({ round: s.round }))];
}

// Everybody's own page counts their time, logged in or not, so a room of five playing for an hour is five hours.
count(() => s && s.game && s.sits && !s.late && s.phase !== 'LOBBY' ? s.game : null, d => E.raw('played', d));
function begin() {
  me = keep.get('room'); const { code, game } = wanted(), fresh = ['#new', '#join'].includes(location.hash);
  // A link to another room wins over the one we were in, and so does picking a game on the home page.
  if (me?.key && (code ? code === me.code : !game && !fresh)) listen(); else { me = null; door(); }
}
begin(); fetchCar().then(() => E.redraw()); addEventListener('hashchange', () => { const c = wanted().code; if (c && c !== me?.code) { quiet(); room?.close(); room = null; me = null; door(); } else if (!room) door(); });
