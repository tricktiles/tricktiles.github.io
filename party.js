// Between races, for both racing games: the same as on the app. Everybody does up their car and taps ready, the host picks the road, and off they go.
import { api, mine } from './account.js';
import { keep } from './common.js';
import { COLORS, DECOR, PARTS, TOPS, WINGS, portrait, stats } from './garage.js';
export const clock = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0');
export const nth = n => n + (['', 'st', 'nd', 'rd'][n] || 'th');
/** My car as I like it, {who, ride}: in this browser, and with my account if I'm logged in. [on] is the lobby it's been put on in. */
let car = keep.get('car'), on = null, late = 0;
const me_ = () => mine()?.name ?? null, store = c => { car = c; keep.put('car', c); }, send = () => api('my/ride', { ride: car.ride }).catch(() => {});
/** Gets the one from the account. A car done up before logging in goes along if the account has none. */
export async function fetchCar() {
  if (!mine()) { if (car?.who) store(null); return; }
  try { const [c, r] = await api('my/me'); if (c !== 200) return; if (r.ride) store({ who: r.name, ride: r.ride }); else if (car && !car.who) { store({ who: r.name, ride: car.ride }); send(); } else if (car?.who !== r.name) store(null); on = null; } catch {}
}
function park(E, s) {
  if (!s.ride) { on = null; return; } const lobby = s.code + s.game + s.id; if (on === lobby) return; on = lobby;
  // In Banana Rally everyone starts in the same car.
  if (s.game === 'race' && car && car.who === me_() && car.ride.join() !== s.ride.join()) setTimeout(() => E.act('ride', { ride: car.ride }));
}
/** Leaves the color out if it only changed because somebody else has mine. */
function keepCar(s, at, v) { if (s.game !== 'race') return; const ride = [...(car && car.who === me_() ? car.ride : s.ride)]; ride[at] = v; store({ who: me_(), ride }); if (mine()) { clearTimeout(late); late = setTimeout(send, 800); } }
/** Another game was picked, so the next lobby starts with a fresh car. */
export const unpark = () => { on = null; };
let shapes = null;
/** The road from above, and what's in the middle of a special one. */
function loop(E, s) {
  const c = E.el('canvas', { cls: 'loop' }); c.width = c.height = 260;
  const put = a => { const x = c.getContext('2d'), k = 236, l = 12 + (1 - Math.max(...a.map(p => p[0]))) * k / 2, t = 12 + (1 - Math.max(...a.map(p => p[1]))) * k / 2; x.beginPath(); for (const [u, v] of a) x.lineTo(l + u * k, t + v * k); x.closePath(); if (s.middle) { x.fillStyle = s.middle; x.fill(); } x.strokeStyle = '#fff'; x.lineWidth = 11; x.lineJoin = 'round'; x.stroke(); };
  (shapes ??= fetch('race/roads.json').then(r => r.json())).then(a => put(a.find(q => q.road === s.road).shape)).catch(() => { shapes = null; }); return c;
}
/** Somebody in the color of their car, with a picture of it. */
function racer(E, p, ...rest) { const c = COLORS[p.ride[0]]; return E.el('li', { cls: 'car' + (p.away ? ' away' : ''), style: `border-color:${c};background:${c}47` }, portrait(p.ride), E.el('span', {}, p.name), ...rest, p.ready ? E.el('b', { cls: 'yes' }, 'Ready ✓') : null); }

export function grid(E, s, kick) {
  const { el, button, act } = E, me = s.players.find(p => p.id === s.id), over = s.phase === 'DONE', result = over && s.results.find(r => r.player === s.id), kids = [], side = [];
  park(E, s);
  const points = p => el('em', {}, p.score + (p.score === 1 ? ' point' : ' points'));
  if (over) kids.push(el('h1', { cls: 'center' }, result ? result.time != null ? nth(result.place) + ' place!' : 'Race over' : 'Race over'), el('ul', { cls: 'list' }, s.results.map(r => el('li', { style: r.player == null ? 'opacity:.65' : '' }, el('span', {}, el('i', { cls: 'dot', style: 'background:' + r.color }), r.name), el('em', {}, r.time == null ? r.player == null ? '' : "didn't finish" : clock(r.time)), r.player == null ? null : el('b', { cls: 'yes' }, '+' + r.points)))));
  if (me) kids.push(button(me.ready ? 'Ready ✓  Tap to wait' : "I'm ready!", e => { e.currentTarget.disabled = true; act('ready', { on: me.ready ? 0 : 1 }); }, 'hot full go' + (me.ready ? ' on' : '')), el('p', { cls: 'center muted small' }, `${over ? 'The next race' : 'The race'} starts when everyone's ready.`));
  kids.push(el('ul', { cls: 'list' }, [...s.players].sort((a, b) => b.score - a.score).map(p => racer(E, p, s.round ? points(p) : null, kick(p)))));
  if (me) {
    const set = (at, v) => { const ride = [...s.ride]; ride[at] = +v; keepCar(s, at, +v); act('ride', { ride }); }, [kmh, g, to200] = stats(s.ride), race = s.game === 'race';
    const list = (name, at, options) => el('label', {}, name, el('select', { onchange: e => { e.target.blur(); set(at, e.target.value); }, onblur: () => E.redraw() }, options.map(([v, n]) => el('option', { value: v, selected: s.ride[at] === v }, n))));
    const tops = TOPS.map((n, i) => [i, n]);
    side.push(el('div', { cls: 'panel' }, el('h2', { style: 'margin-top:0' }, 'Your car'), el('div', { style: 'text-align:center' }, portrait(s.ride, 150)), race ? el('p', { cls: 'center small muted' }, `${kmh} km/h · ${g.toFixed(1)} g · 0 to 200 in ${to200.toFixed(1)} s`) : null,
      el('div', { cls: 'paints' }, COLORS.map((c, i) => button(s.taken.includes(i) ? '✕' : '', () => set(0, i), '', { style: 'background:' + c, disabled: s.taken.includes(i), 'aria-label': 'Color ' + (i + 1), 'aria-pressed': String(s.ride[0] === i) }))),
      el('div', { cls: 'garage', style: 'margin-top:12px' }, list('Decor', 1, DECOR.map((n, i) => [i, n])), list(race ? 'Wings' : 'On the roof', 2, race ? tops.filter(([i]) => !i || i >= WINGS || i === s.ride[2]) : tops), race ? PARTS.map(([n, l], k) => list(n, 3 + k, l.map(([o], i) => [i, o]))) : null)));
  }
  /** How many of something there are, from 0 to 10. Only the host can change it. */
  const count = (name, what) => { const n = s.many[what], by = (d, t) => button(t, () => act('count', { what, n: n + d }), 'icon', { disabled: n + d < 0 || n + d > 10, 'aria-label': `${d < 0 ? 'Fewer' : 'More'}: ${name}` }); return el('div', {}, el('span', {}, name), s.host ? by(-1, '−') : null, el('b', {}, n), s.host ? by(1, '+') : null); };
  const turn = by => s.host ? button(by < 0 ? '‹' : '›', () => act('road', { road: s.at + by }), 'icon', { 'aria-label': by < 0 ? 'The road before' : 'The next road' }) : null;
  kids.push(el('div', { cls: 'panel' }, el('div', { cls: 'way' }, turn(-1), el('div', {}, s.game === 'race' ? loop(E, s) : el('div', { style: 'font-size:44px' }, '🏁'), el('div', { style: 'font-weight:900;font-size:19px' }, s.title), el('div', { cls: 'muted small' }, s.about)), turn(1)),
    s.many ? el('div', { cls: 'many' }, count('Obstacles', 'blocks'), count('Traffic', 'traffic')) : s.host ? el('div', { cls: 'chips', style: 'justify-content:center;margin:12px 0 0' }, button('Others make it up to 8', () => act('option', { on: s.option ? 0 : 1 }), '', { 'aria-pressed': String(s.option) })) : null));
  return el('div', { cls: side.length ? 'pits' : '' }, el('div', {}, kids), side.length ? el('div', {}, side) : null);
}
