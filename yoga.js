import { el, button, keep, stayAwake } from './common.js';
import { count, loginLink, mine } from './account.js';
import { amountText, figure, holding, learn, length, lesson, more, phases, readPoses, step, suggest } from './body.js';

/** In a room (together.html), what's needed to do it together. */ const ROOM = parent !== window && location.search === '?room' ? parent.ROOM : null;
const app = document.getElementById('app'), LEVELS = ['Easy', 'Medium', 'Harder', 'Advanced'];
const poses = readPoses(...await Promise.all(['yoga.txt', 'yoga-ways.txt'].map(async f => (await fetch(f)).text()))), by = id => poses.find(p => p.id === id);
/** Ids of shortlisted poses, saved practices as [name, [[pose, sets, amount]]], and what's been done. */
let stars = keep.get('yoga-stars', []).filter(by), flows = keep.get('yoga-flows', []), done = keep.get('yoga-done', { day: -1, streak: 0, best: 0, sessions: 0, minutes: 0 });
let steps = [], named = '', hardest = keep.get('yoga-level', 2), only = 0, stop = null;
const pack = s => s.map(t => [t.p.id, t.sets, t.amount]), unpack = s => s.filter(t => by(t[0])).map(([id, sets, amount]) => step(by(id), sets, amount));
const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }, streak = () => today() - done.day <= 1 ? done.streak : 0;
const mins = s => { const m = Math.max(1, Math.round(length(s) / 60)); return `${m} ${m === 1 ? 'minute' : 'minutes'}`; };

function show(title, back, ...kids) { stop?.(); stop = null; shared = null; app.replaceChildren(el('div', { cls: 'bar' }, [back ? button('‹', back, 'back', { 'aria-label': 'Back' }) : ROOM ? null : el('a', { href: './', 'aria-label': 'Home' }, '‹'), el('h1', {}, title), ROOM?.s.host && !back ? button('Pick another game', () => ROOM.act('menu'), 'small') : null].filter(Boolean)), ...[joinIn()].filter(Boolean), ...kids.flat().filter(Boolean)); scrollTo(0, 0); }
/** Everybody's practice that's going on, if it isn't the one on screen: [the one it is, whether I've left it]. */
let shared = null, away = 0, busy = false;
function joinIn() { const f = ROOM?.s.flow; return f ? el('button', { type: 'button', cls: 'full hot join', onclick: () => { away = 0; play(f); } }, `${f.who} is doing ${f.name} with everyone. Join in`) : ROOM ? el('i', { cls: 'join', hidden: true }) : null; }
/** News from the room. Everyone goes into a practice when it starts, apart from whoever is in the middle of their own. */
function news(s) {
  const f = s.flow; if (f && shared?.n === f.n) { shared.news(f); return; } if (!f && shared) return shared.stop();
  if (f && f.n !== away && !busy) return play(f); const e = app.querySelector('.join'); if (e && !!f === e.hidden) e.replaceWith(joinIn()); }
/** Runs [draw] with the seconds since it started, until the screen changes. */
function animate(draw) { let on = true, from = null; const go = t => { if (!on) return; from ??= t; draw((t - from) / 1000); requestAnimationFrame(go); }; requestAnimationFrame(go); return () => on = false; }
function star(p, after) { const b = button('', () => { stars = stars.includes(p.id) ? stars.filter(i => i !== p.id) : [...stars, p.id]; keep.put('yoga-stars', stars); mark(); after?.(); }, 'icon star'), mark = () => { const on = stars.includes(p.id); b.textContent = on ? '★' : '☆'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', (on ? 'Take off the shortlist: ' : 'Shortlist ') + p.name); }; mark(); return b; }

function home() {
  const s = streak(), list = el('div', { cls: 'poses' }), short = el('div');
  const fill = () => {
    const shown = poses.filter(p => only === 0 || (only === 'star' ? stars.includes(p.id) : p.level === only));
    list.replaceChildren(...shown.map(p => { const c = el('canvas'); return el('div', { cls: 'pose' }, el('button', { type: 'button', onclick: () => detail(p) }, c, p.name, el('span', { cls: 'small muted' }, `${LEVELS[p.level - 1]} · ${p.works.join(', ')}`)), star(p, () => { shortlist(); if (only === 'star') fill(); })); }));
    shown.forEach((p, i) => figure(list.children[i].querySelector('canvas'), p, p.figs[0])); if (!shown.length) list.append(el('p', { cls: 'muted' }, 'Tap ☆ on a pose to put it here.'));
  };
  const shortlist = () => short.replaceChildren(...stars.length ? [button(`★ Practice my shortlist · ${mins(stars.map(i => step(by(i))))}`, () => { steps = stars.map(i => step(by(i))); named = 'My shortlist'; edit(); }, 'full')] : []);
  const filter = el('div', { cls: 'chips', role: 'group', 'aria-label': 'Show' }), chips = () => filter.replaceChildren(...[[0, 'All'], ['star', '★ Shortlist'], ...LEVELS.map((l, i) => [i + 1, l])].map(([v, t]) => button(t, () => { only = v; chips(); fill(); }, '', { 'aria-pressed': String(v === only) })));
  const level = el('div', { cls: 'chips', role: 'group', 'aria-label': 'Hardest poses' }), levels = () => level.replaceChildren(...LEVELS.map((l, i) => button(i ? 'Up to ' + l.toLowerCase() : l, () => { hardest = i + 1; keep.put('yoga-level', hardest); levels(); }, '', { 'aria-pressed': String(i + 1 === hardest) })));
  shortlist(); chips(); levels();
  show('Yoga', null, el('p', { cls: 'gold' }, s ? `🔥 ${s} ${s === 1 ? 'day' : 'days'} in a row` : 'Start a streak today'), done.sessions ? el('p', { cls: 'muted small' }, `${done.sessions} ${done.sessions === 1 ? 'session' : 'sessions'} · ${done.minutes} ${done.minutes === 1 ? 'minute' : 'minutes'} · best streak ${done.best}`) : null,
    el('div', { cls: 'panel' }, el('h2', { style: 'margin-top:0' }, 'Make me a practice'), level, el('div', { cls: 'row' }, [5, 10, 15, 20, 30].map(m => button(m + ' min', () => { steps = suggest(m, poses, hardest); named = m + ' minutes'; edit(); }))), short),
    flows.length ? [el('h2', {}, 'My practices'), el('ul', { cls: 'list' }, flows.map(([name, f], i) => el('li', {}, el('span', {}, name, el('span', { cls: 'muted small', style: 'display:block' }, `${f.length} poses · ${mins(unpack(f))}`)), button('Open', () => { steps = unpack(f); named = name; edit(); }), button('✕', e => { const b = e.currentTarget; if (b.textContent === '✕') { b.textContent = 'Delete?'; setTimeout(() => b.textContent = '✕', 3000); } else { flows = flows.filter((_, k) => k !== i); keep.put('yoga-flows', flows); home(); } }, 'plain', { 'aria-label': 'Delete ' + name }))))] : null,
    el('h2', {}, 'Poses'), filter, list); fill();
}
function detail(p) {
  const c = el('canvas', { cls: 'stage', role: 'img', 'aria-label': 'Someone doing ' + p.name }), say = el('p', { cls: 'center gold', style: 'min-height:3em' }), all = [...p.way.map(w => w.body), ...p.figs], end = p.way.length ? lesson(p) + 1 : 0;
  show(p.name, home, el('div', { cls: 'panel', style: 'position:relative' }, c, say, star(p)), el('p', { cls: 'muted' }, `${LEVELS[p.level - 1]} · ${amountText(step(p))}`), el('p', {}, p.how), el('p', {}, el('b', {}, 'Works: '), p.works.join(', ')), el('p', {}, el('b', {}, 'You should feel: '), p.feel), el('p', {}, el('b', {}, 'Take care: '), p.care),
    button('Do this pose', () => { steps = [step(p)]; named = p.name; play(); }, 'hot full'), button(steps.length ? `Add to my practice (${steps.length})` : 'Start a practice with it', () => { steps.push(step(p)); edit(); }, 'full'));
  // Shows the way in, then the pose with what it works lit up, over and over.
  stop = animate(t => { const u = t % (end + 7); if (u < end) { const [b, i] = learn(p, u); figure(c, p, b, { all }); if (say.textContent !== p.way[i].say) say.textContent = p.way[i].say; } else { figure(c, p, holding(p, u - end), { all, glow: .6 + .2 * (1 - Math.cos(u * 2.4)) }); if (say.textContent !== p.name) say.textContent = p.name; } });
}
/** A practice before it starts: change it, save it or play it. */
function edit() {
  const name = el('input', { value: named, maxlength: 30, 'aria-label': 'Name of this practice' }), note = el('p', { cls: 'gold center', role: 'status' }), again = () => { named = name.value; const y = scrollY; edit(); scrollTo(0, y); };
  const small = (t, label, go) => button(t, go, 'icon', { 'aria-label': label });
  show('Practice', home, el('p', { cls: 'muted' }, steps.length ? `${steps.length} ${steps.length === 1 ? 'pose' : 'poses'} · about ${mins(steps)}` : 'Add some poses to start.'), ROOM ? [button('Start for everyone', async () => { named = name.value; away = 0; await ROOM.act('share', { name: named, steps: pack(steps), total: length(steps) }); }, 'hot full', { disabled: !steps.length || !!ROOM.s.flow }), button('Start on my own', () => { named = name.value; play(); }, 'full', { disabled: !steps.length })] : button('Start', () => { named = name.value; play(); }, 'hot full', { disabled: !steps.length }),
    el('ul', { cls: 'list steps' }, steps.map((s, i) => el('li', {}, el('span', {}, s.p.name, el('span', { cls: 'muted small', style: 'display:block' }, amountText(s))), el('span', { cls: 'row', style: 'gap:6px' },
      small('−', 'Less ' + s.p.name, () => { s.amount = more(s.p, s.amount, false); again(); }), small('+', 'More ' + s.p.name, () => { s.amount = more(s.p, s.amount, true); again(); }), small('↑', `Move ${s.p.name} up`, () => { if (i) { [steps[i - 1], steps[i]] = [steps[i], steps[i - 1]]; again(); } }), small('✕', 'Remove ' + s.p.name, () => { steps.splice(i, 1); again(); }))))),
    button('Add more poses', () => { named = name.value; home(); app.querySelector('.poses').scrollIntoView(); }, 'full'), el('div', { cls: 'panel' }, el('b', {}, 'Save this practice'), name, button('Save', () => { const n = name.value.trim() || 'My practice'; if (!steps.length) return; named = n; flows = [[n, pack(steps)], ...flows.filter(f => f[0] !== n)]; keep.put('yoga-flows', flows); note.textContent = 'Saved'; }, 'full'), note));
}

let audio = null;
/** A tiny singing-bowl ting. */
function ting(pitch, loud = .13) { if (!audio || keep.get('yoga-quiet')) return; const t = audio.currentTime; for (const [k, v, long] of [[1, 1, 2.2], [2.76, .35, 1], [5.4, .12, .5]]) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = pitch * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + long); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + long); } }
/** Plays my practice, or [flow], which the whole room does in step. */
function play(flow = null) {
  if (flow) { steps = unpack(flow.steps); named = flow.name; } if (!steps.length) return home();
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
  const all = phases(steps), total = length(steps); let n = 0, t = 0, on = true, last = performance.now(), word = '', spent = 0, over = false;
  const c = el('canvas', { cls: 'stage' }), title = el('h1', { cls: 'center' }), sub = el('p', { cls: 'center muted', style: 'min-height:3em' }), time = el('div', { cls: 'time center', role: 'timer' }), breath = el('p', { cls: 'center gold', style: 'font-size:22px;min-height:1.5em' }), bar = el('i');
  let runs = flow?.runs; const from = f => Date.now() - f.at * 1000; let zero = flow && from({ at: flow.at + (Date.now() - ROOM.at) / 1000 * flow.on }); if (flow) on = flow.on;
  const before = k => all.slice(0, k).reduce((a, b) => a + b.seconds, 0), place = () => { let u = (Date.now() - zero) / 1000, k = 0; while (k < all.length && u >= all[k].seconds) u -= all[k++].seconds; return [k, u]; };
  const pause = button(on ? 'Pause' : 'Keep going', () => { if (flow) return ROOM.act('pause'); on = !on; pause.textContent = on ? 'Pause' : 'Keep going'; stayAwake(on); }, 'hot grow'), quiet = button('', () => { keep.put('yoga-quiet', !keep.get('yoga-quiet')); sound(); }, 'plain'), sound = () => quiet.textContent = keep.get('yoga-quiet') ? 'Sound is off' : 'Sound is on'; sound();
  const jump = d => { // to the start of a pose
    if (flow) { const i = Math.max(0, all[n].i + (d < 0 && (all[n].kind !== 'ready' || t > 2) ? 0 : d)), k = all.findIndex(p => p.i === i); return ROOM.act('jump', { at: k < 0 ? total : before(k) }); }
    const i = all[n].i + (d < 0 && (all[n].kind !== 'ready' || t > 2) ? 0 : d); if (i >= steps.length) return finish(); n = Math.max(0, all.findIndex(p => p.i === Math.max(0, i))); t = 0; word = '';
  };
  const keys = el('div', { cls: 'row' }), row = () => keys.replaceChildren(...!flow || runs ? [button('‹‹', () => jump(-1), '', { 'aria-label': 'Back a pose' }), pause, button('››', () => jump(1), '', { 'aria-label': 'Next pose' })] : []); row();
  show(named || 'Practice', () => { stayAwake(false); if (flow) { away = flow.n; busy = false; return home(); } busy = false; edit(); }, el('div', { cls: 'panel' }, c), title, sub, time, breath, el('div', { cls: 'bar2' }, bar), keys, el('p', { cls: 'center' }, quiet, flow?.runs ? button('Stop for everyone', () => ROOM.act('stop'), 'plain') : null)); app.querySelector('.join')?.remove(); stayAwake(true); busy = !flow;
  if (flow) shared = { n: flow.n, stop: () => place()[0] >= all.length || spent > total - 5 ? finish() : (stayAwake(false), home()), news: f => { zero = from(f); on = f.on; pause.textContent = on ? 'Pause' : 'Keep going'; if (runs !== f.runs) { runs = f.runs; row(); } } };
  function finish() {
    if (over) return; over = true; busy = false; if (flow) away = flow.n; stop?.(); stop = null; stayAwake(false); if (spent < 20) return edit();
    const d = today(); if (d !== done.day) done.streak = streak() + 1; done = { ...done, day: d, best: Math.max(done.best, done.streak), sessions: done.sessions + 1, minutes: done.minutes + Math.max(1, Math.round(spent / 60)) }; keep.put('yoga-done', done); ting(528, .2);
    show('Well done', home, el('p', { cls: 'center', style: 'font-size:72px;margin:20px 0 0' }, '🧘'), el('h1', { cls: 'center' }, `${Math.max(1, Math.round(spent / 60))} ${Math.round(spent / 60) > 1 ? 'minutes' : 'minute'} of yoga`), el('p', { cls: 'center gold' }, `🔥 ${done.streak} ${done.streak === 1 ? 'day' : 'days'} in a row`), button('Done', home, 'hot full'), button('Save or change this practice', edit, 'full'));
  }
  // On a timer too, so it carries on while the page is in the background.
  function tick() {
    const now = performance.now(), dt = (now - last) / 1000; last = now; if (over) return; if (on) { t += dt; spent += dt; }
    if (flow) { if (!on) zero += dt * 1000; const [k, u] = place(); if (k >= all.length) return finish(); if (k !== n) { word = ''; if (all[k].kind !== 'hold') ting(784); } n = k; t = u; }
    while (t >= all[n].seconds) { t -= all[n].seconds; if (++n >= all.length) return finish(); word = ''; if (all[n].kind !== 'hold') ting(784); }
    const q = all[n], s = steps[q.i], p = s.p, flip = q.side === 1 || q.kind === 'switch', left = Math.ceil(q.seconds - t), set = (e, v) => { if (e.textContent !== v) e.textContent = v; };
    const next = q.kind === 'hold' ? [p.count === 'sec' ? 8 : p.each] : null; let say = '';
    if (next) { const k = Math.floor(t / (next[0] / 2)), w = k % 2 ? 'Breathe out' : 'Breathe in'; if (word !== w + k) { word = w + k; ting(k % 2 ? 784 : 1174.7); } say = w; }
    set(title, p.name); set(time, String(left)); set(breath, q.kind === 'hold' ? say : { ready: 'Get ready', rest: 'Rest', switch: 'Switch sides' }[q.kind]);
    let body = holding(p, q.kind === 'hold' ? t : 0), text = p.how;
    if (q.kind === 'ready' && p.way.length) { const [b, i] = learn(p, t * Math.max(1, lesson(p) / (q.seconds - 1))); body = b; text = p.way[i].say; } else if (q.kind === 'hold') text = [s.sets > 1 ? `Set ${q.set + 1} of ${s.sets}` : '', p.sides === 2 ? (q.side ? 'Second side' : 'First side') : '', p.count !== 'sec' ? `${Math.min(s.amount, Math.floor(t / p.each) + 1)} of ${s.amount} ${p.count}` : ''].filter(Boolean).join(' · ') || p.feel;
    set(sub, text); figure(c, p, body, { flip, all: [...p.way.map(w => w.body), ...p.figs] }); bar.style.width = 100 * (all.slice(0, n).reduce((a, b) => a + b.seconds, 0) + t) / total + '%';
  }
  const timer = setInterval(() => document.hidden && tick(), 1000), end = animate(tick); stop = () => { clearInterval(timer); end(); };
}
if (ROOM) { addEventListener('pointerdown', () => audio?.resume()); ROOM.news = news; home(); news(ROOM.s); }
else if (mine()) { count(() => 'yoga'); home(); } else show('Yoga', null, el('p', { cls: 'muted' }, 'Pick your poses, or a ready-made set, and follow along.'), loginLink('Log in to start'));
