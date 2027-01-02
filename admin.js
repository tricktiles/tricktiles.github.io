// What people play, for whoever runs Trick Tiles. The server only answers the admin.
import { el, button } from './common.js';
import { played, solo } from './games.js';
import { api, loginLink, mine } from './account.js';
const app = document.getElementById('app'), bar = () => el('div', { cls: 'bar' }, el('a', { href: './', 'aria-label': 'Home' }, '‹'), el('h1', {}, 'User stats'));
const WEB = { ...Object.fromEntries((await solo()).map(g => [played(g.id), g.name])), wave: 'Wavelength', imposter: 'Imposter', scatter: 'Scattergories', spy: 'Secret Spy', doodle: 'Pictionary', heads: 'Heads Up', race: 'Turbo Tour Party', kart: 'Banana Rally Party', yoga: 'Yoga', booth: 'Photobooth', tiles: 'Trick Tiles' }, APP = { Extra: 'Bubble Blast Extra', Muncher: 'Maze Muncher', Mines: 'Minesweeper', Blaster: 'Star Blaster', Keep: 'Coin Keep', Slide: 'Number Slide', Leap: 'Last Leap', Orbit: 'Word Orbit', Hex: 'Hex Guess', Three: 'Mix Three', Pour: 'Pour Order', Blobs: 'Blob Blend', Flood: 'Color Flood', Spy: 'Secret Spy', Doodle: 'Pictionary', Acorn: 'Acorn Drop', Blast: 'Bubble Splash', Books: 'Bookshelf', Booth: 'Photobooth', Boxes: 'Dots & Boxes', Brain: 'Brain Boost', BrainDuel: 'Brain Duel', Cafe: 'Bean There', Cake: 'Layer Cake', Calm: 'Meditation', Cloud: 'Cloud Monkey', Clues: 'Who Has What', Coloring: 'Color by Number', Craft: 'Block Builder', Crawl: 'Caterpillar', Dash: 'Duckling Dash', Dressy: 'Dressy Impressy', Escape: 'Locked In', Farm: 'Datacenter', Game: 'Trick Tiles', HeadsUp: 'Heads Up', Hop: 'Hedgehog Hop', Imposter: 'Imposter', Isle: 'Bicycle Island', Kart: 'Banana Rally', KartRace: 'Banana Rally Party', Library: 'Trick Tiles', Loop: 'Car Loop', Merge: 'Berry Merge', Monkey: 'Bubble Blast', Nono: 'Picture Logic', Parking: 'Parking Escape', Pip: "Pip's Pipes", Pointers: 'Pointers', Poly: 'Poly Twist', Pool: 'Pool', Pop: 'Bubble Pop', Quilt: 'Patchwork', Rally: 'Ping Pong', Road: 'Coast Run', Roam: 'Big Little World', Rope: 'Snip Snack', Rows: 'Multi Block Tetris', Sand: 'Sand Stack', Scatter: 'Scattergories', Selfie: 'Daily Selfie', Slice: 'Fruit Slice', Snap: 'Filter Camera', Song: 'Trick Tiles', Stick: 'Stick Walk', Swing: 'Stick Swing', Tales: 'Unread', Tetris: '4 Block Tetris', Tiles: 'Trick Tiles', Trail: 'Jelly Trail', TrailLevel: 'Jelly Trail', Turbo: 'Turbo Tour', TurboRace: 'Turbo Tour Party', Turf: 'Turf Bugs', Wave: 'Wavelength', Wheel: 'Color Wheel', Yoga: 'Yoga' };
const title = g => WEB[g] ?? APP[g] ?? g.replace(/([a-z])([A-Z])/g, '$1 $2'), time = s => s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`, date = t => t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never';
const sum = (rows, by) => { const m = new Map(); for (const r of rows) m.set(by(r), (m.get(by(r)) ?? 0) + r.seconds); return m; }, big = m => [...m].sort((a, b) => b[1] - a[1]);
const table = (heads, rows, numbers = []) => rows.length ? el('div', { cls: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, heads.map((h, i) => el('th', { cls: numbers.includes(i) ? 'n' : '' }, h)))), el('tbody', {}, rows.map(r => el('tr', {}, r.map((c, i) => el('td', { cls: numbers.includes(i) ? 'n' : '' }, c ?? ''))))))) : el('p', { cls: 'muted' }, 'Nothing yet.');
/** A spreadsheet would run anything that starts like a formula, so those get a quote mark in front. */
const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
const sheet = (name, heads, rows) => button(name, () => { const a = el('a', { download: `trick-tiles-${name.toLowerCase().replaceAll(' ', '-')}.csv`, href: URL.createObjectURL(new Blob(['\ufeff' + [heads, ...rows].map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })) }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });

// ---- The charts ----
const COLORS = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'], REST = '#8c86a6', DAY = 864e5, REST_NAME = 'All others';
const RANGES = [['all', 'All time'], [365, '1 year'], [91, '3 months'], [30, '1 month'], [5, '5 days'], [1, '1 day']];
let data = null, side = 'web', range = 'all', by = 'game', as = 'own', order = 'made';
const svg = (tag, props = {}, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); e.append(...kids); return e; };
const pad = n => String(n).padStart(2, '0'), local = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, at = day => new Date(day + 'T12:00'), plus = (day, n) => { const d = at(day); d.setDate(d.getDate() + n); return local(d); }, gap = (a, b) => Math.round((at(b) - at(a)) / DAY);
const short = day => at(day).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), clock = h => new Date(2020, 0, 1, h).toLocaleTimeString(undefined, { hour: 'numeric' });
const who = r => side === 'web' ? r.name : 'Phone ' + r.phone, key = r => by === 'game' ? title(r.game) : who(r);
/** Each game and person keeps its color whatever time is picked: the most played ever get one of their own, and the others share a gray. */
function paints(rows) { const all = big(sum(rows, key)).map(([k]) => k), own = all.length > COLORS.length ? all.slice(0, COLORS.length - 1) : all; return { own, of: k => own.includes(k) ? k : REST_NAME, color: k => COLORS[own.indexOf(k)] ?? REST, names: own.length < all.length ? [...own, REST_NAME] : own }; }

const tip = el('div', { cls: 'tip', hidden: true });
function point(e, head, rows) {
  tip.replaceChildren(el('b', {}, head), ...rows.map(([c, k, v]) => el('div', {}, el('i', { style: 'background:' + c }), el('strong', {}, v), ' ', k))); tip.hidden = false;
  const b = e.currentTarget.getBoundingClientRect(), x = e.clientX || b.left + b.width / 2, y = e.clientY || b.top, w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 14)) + 'px'; tip.style.top = Math.max(8, y - h - 12) + 'px';
}
const unpoint = () => { tip.hidden = true; };
const hover = (head, rows) => { const go = e => point(e, head, rows()); return { onpointermove: go, onpointerdown: go, onfocus: go, onpointerleave: unpoint, onblur: unpoint, tabindex: 0, role: 'img', 'aria-label': head + ': ' + rows().map(([, k, v]) => `${k} ${v}`).join(', ') }; };

function pie(rows, p) {
  const m = sum(rows, r => p.of(key(r))), all = rows.reduce((n, r) => n + r.seconds, 0), parts = p.names.filter(k => m.get(k)).map(k => [k, m.get(k)]).sort((a, b) => (a[0] === REST_NAME) - (b[0] === REST_NAME) || b[1] - a[1]);
  const mid = svg('text', { x: 0, y: 2, 'text-anchor': 'middle', class: 'mid' }), sub = svg('text', { x: 0, y: 19, 'text-anchor': 'middle', class: 'sub' }), rest = () => { mid.textContent = time(all); sub.textContent = 'in total'; }; rest();
  const list = new Map(), slices = new Map(), mark = (k, on) => { for (const [n, e] of slices) e.classList.toggle('dim', on && n !== k); list.get(k)?.classList.toggle('on', on); if (on) { mid.textContent = time(m.get(k)); sub.textContent = Math.round(m.get(k) / all * 100) + '%'; } else rest(); };
  let a = -Math.PI / 2; const s = svg('svg', { viewBox: '-100 -100 200 200', class: 'pie' });
  for (const [k, v] of parts) {
    const b = a + Math.min(v / all * 2 * Math.PI, 2 * Math.PI - .0001), big_ = b - a > Math.PI ? 1 : 0, P = (r, t) => `${(r * Math.cos(t)).toFixed(3)} ${(r * Math.sin(t)).toFixed(3)}`;
    const h = hover(k, () => [[p.color(k), Math.round(v / all * 100) + '%', time(v)]]);
    const e = svg('path', { d: `M${P(96, a)}A96 96 0 ${big_} 1 ${P(96, b)}L${P(52, b)}A52 52 0 ${big_} 0 ${P(52, a)}Z`, fill: p.color(k), ...h, onpointerenter: () => mark(k, true) }); e.addEventListener('pointerleave', () => mark(k, false)); e.addEventListener('focus', () => mark(k, true)); e.addEventListener('blur', () => mark(k, false));
    slices.set(k, e); s.append(e); a = b;
  }
  s.append(mid, sub);
  return el('div', { cls: 'pies' }, s, el('ul', { cls: 'key' }, parts.map(([k, v]) => { const l = el('li', { onpointerenter: () => mark(k, true), onpointerleave: () => mark(k, false) }, el('i', { style: 'background:' + p.color(k) }), el('span', {}, k), el('b', {}, time(v))); list.set(k, l); return l; })));
}
/** Stacked bars. [slots] is [name under the bar, name when pointed at], and [slot] says which one a row goes in. */
function bars(rows, p, slots, slot, alone = false) {
  const cells = slots.map(() => new Map()); for (const r of rows) { const c = cells[slot(r)], k = p.of(key(r)); if (c) c.set(k, (c.get(k) ?? 0) + r.seconds); }
  const totals = cells.map(c => [...c.values()].reduce((a, b) => a + b, 0)), most = Math.max(...totals, 60), step = [60, 120, 300, 600, 900, 1800, 3600, 7200, 18000, 36000, 72000, 180000, 360000, 720000, 1800000].find(n => most / n <= 4) ?? 3600000, top = Math.ceil(most / step) * step;
  const full_ = app.clientWidth - 32, W = (full_ >= 768 && !alone ? (full_ - 10) / 2 : full_) - 28, H = 150, L = 46, B = 24, y = v => H - B - v / top * (H - B - 10), w = (W - L) / slots.length, thick = Math.min(26, Math.max(2, w - 2)), s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'bars', width: W, height: H });
  for (let v = 0; v <= top; v += step) s.append(svg('line', { x1: L, x2: W, y1: y(v), y2: y(v), class: 'grid' }), svg('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, v ? step < 3600 && v < 3600 ? v / 60 + ' min' : +(v / 3600).toFixed(1) + ' h' : '0'));
  const every = Math.ceil(slots.length / Math.max(1, Math.floor((W - L) / 52)));
  slots.forEach(([under, full], i) => {
    const x = L + w * i + (w - thick) / 2, g = svg('g', { class: 'bar_' }); let v = 0; const has = p.names.filter(k => cells[i].get(k));
    has.forEach((k, n) => { const a = y(v), b = y(v += cells[i].get(k)), tall = Math.max(1, a - b - (n ? 2 : 0)), last = n === has.length - 1, q = last ? Math.min(4, tall, thick / 2) : 0, t = b, u = t + tall; g.append(svg('path', { d: `M${x} ${u}V${t + q}Q${x} ${t} ${x + q} ${t}H${x + thick - q}Q${x + thick} ${t} ${x + thick} ${t + q}V${u}Z`, fill: p.color(k) })); });
    if (i % every === 0) s.append(svg('text', { x: L + w * (i + .5), y: H - 6, 'text-anchor': 'middle' }, under));
    if (totals[i]) g.append(svg('rect', { x: L + w * i, y: 0, width: w, height: H - B, fill: 'transparent', ...hover(`${full}, ${time(totals[i])}`, () => [...has].reverse().map(k => [p.color(k), k, time(cells[i].get(k))])) }));
    s.append(g);
  });
  return el('div', {}, s, el('details', { cls: 'small' }, el('summary', {}, 'As a table'), table(['When', ...p.names], slots.map(([, full], i) => [full, ...p.names.map(k => cells[i].has(k) ? time(cells[i].get(k)) : '')]).filter((_, i) => totals[i]), p.names.map((_, i) => i + 1))));
}
/** The bars to split a stretch of time into: hours, days, weeks or months. */
function split(rows, from, today) {
  if (range === 1) { const now = new Date(), h = now.getHours(), slots = Array.from({ length: 24 }, (_, i) => { const t = (h + 1 + i) % 24; return [clock(t), clock(t) + (i < 23 - h ? ' yesterday' : ' today')]; }); return [slots, r => Math.min(23, 23 - h + r.hour - gap(r.day, today) * 24)]; }
  const days = gap(from, today) + 1;
  if (days <= 45) return [Array.from({ length: days }, (_, i) => { const d = plus(from, i); return [short(d), at(d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })]; }), r => Math.min(days - 1, gap(from, r.day))];
  if (days <= 200) { const n = Math.ceil(days / 7), first = plus(today, 1 - n * 7); return [Array.from({ length: n }, (_, i) => { const d = plus(first, i * 7); return [short(d), `${short(d)} to ${short(plus(d, 6))}`]; }), r => Math.min(n - 1, Math.floor(gap(first, r.day) / 7))]; }
  const month = d => at(d).getFullYear() * 12 + at(d).getMonth(), a = month(from), n = month(today) - a + 1;
  return [Array.from({ length: n }, (_, i) => { const d = new Date(Math.floor((a + i) / 12), (a + i) % 12, 1); return [d.toLocaleDateString(undefined, n > 12 ? { month: 'short', year: '2-digit' } : { month: 'short' }), d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })]; }), r => Math.min(n - 1, month(r.day) - a)];
}
const pick = (label, now, options, set) => el('div', { cls: 'chips', role: 'group', 'aria-label': label }, options.map(([v, n]) => button(n, () => { set(v); charts(); }, '', { 'aria-pressed': String(v === now) })));
const box = el('div');
function charts() {
  unpoint(); const party = side === 'web' && as === 'host', every = side === 'app' ? data.app : party ? data.hosted.map(r => ({ ...r, name: r.host })) : [...data.plays, ...data.hosted.filter(r => r.name == null).map(r => ({ ...r, name: 'Guests' }))], today = local(new Date()), from = range === 'all' ? every.reduce((a, r) => r.day < a ? r.day : a, today) : range === 1 ? plus(today, -1) : plus(today, 1 - range), h = new Date().getHours();
  const rows = every.filter(r => r.day >= from && (range !== 1 || r.day > from || r.hour > h)), p = paints(every), [slots, slot] = split(rows, from, today), n = new Set(rows.map(who)).size, tile = (v, t) => el('div', {}, el('b', {}, v), el('span', {}, t)), one = party ? ['host', 'hosts'] : side === 'web' ? ['person', 'people'] : ['phone', 'phones'];
  box.replaceChildren(
    el('div', { cls: 'filters' }, pick('Time', range, RANGES, v => range = v), pick('Where', side, [['web', 'Website'], ['app', 'App']], v => side = v), side === 'web' ? pick('Whose time', as, [['own', 'Own time'], ['host', 'Parties hosted']], v => as = v) : '', pick('Split by', by, [['game', 'By game'], ['who', party ? 'By host' : side === 'web' ? 'By person' : 'By phone']], v => by = v)),
    el('div', { cls: 'tiles' }, tile(time(rows.reduce((a, r) => a + r.seconds, 0)), party ? 'played at parties' : 'played'), tile(n, one[+(n !== 1)]), tile(new Set(rows.map(r => title(r.game))).size, 'games')),
    ...(rows.length ? [el('div', { cls: 'charts' }, el('div', { cls: 'panel chart' }, pie(rows, p)), el('div', { cls: 'panel chart' }, el('h2', {}, range === 1 ? 'Last 24 hours' : 'Over time'), bars(rows, p, slots, slot, range === 1)), range === 1 ? '' : el('div', { cls: 'panel chart' }, el('h2', {}, 'Time of day'), bars(rows, p, Array.from({ length: 24 }, (_, i) => [clock(i), clock(i)]), r => r.hour)))] : [el('p', { cls: 'panel chart center muted' }, 'Nobody played in this time.')]));
}
let wide = 0; addEventListener('resize', () => { if (data && innerWidth !== wide) { wide = innerWidth; charts(); } }); addEventListener('scroll', unpoint, { passive: true });
const fold = (name, open, ...kids) => el('details', { cls: 'panel fold', open }, el('summary', {}, name), kids);
/** Everybody's account, with whoever joined last, played most or hosted most at the top. */
function people(r) {
  const e = el('div'), go = () => e.replaceChildren(el('div', { cls: 'filters' }, el('div', { cls: 'chips', role: 'group', 'aria-label': 'Sort by' }, [['made', 'Newest'], ['seconds', 'Own time'], ['hosted', 'Party time']].map(([k, n]) => button(n, () => { order = k; go(); }, '', { 'aria-pressed': String(order === k) })))),
    table(['Username', 'Own time', 'Party time', 'Days', 'Last here', 'Joined', 'Email'], [...r.people].sort((a, b) => b[order] - a[order]).map(p => [p.name + (p.admin ? ' (you)' : ''), time(p.seconds), time(p.hosted), p.days, date(p.seen), date(p.made), p.email]), [1, 2, 3])); go(); return e;
}
async function draw() {
  if (!mine()) return app.replaceChildren(bar(), loginLink('Log in'));
  let c, r; try { [c, r] = await api('admin/stats'); } catch { return app.replaceChildren(bar(), el('p', { cls: 'error' }, "Can't reach the server. Try again")); }
  if (c !== 200) return app.replaceChildren(bar(), el('p', {}, 'This page is only for the admin.'), mine() ? '' : loginLink('Log in'));
  const iso = t => t ? new Date(t).toISOString().slice(0, 16).replace('T', ' ') : '', left = r.wishes.filter(w => !w.done).length, asked = document.querySelector('details.asked')?.open; data = r; wide = innerWidth;
  const wishes = fold(`Requests (${left})`, asked ?? left > 0, r.wishes.length ? el('ul', { cls: 'list' }, r.wishes.map(w => el('li', {}, el('span', { cls: w.done ? 'away' : '' }, w.text, el('span', { cls: 'muted small', style: 'display:block' }, `${w.name}, ${date(w.made)}`)), button(w.done ? 'Not done' : 'Done', async e => { e.currentTarget.disabled = true; await api('admin/done', { n: w.n, done: !w.done }).catch(() => {}); draw(); }, 'plain')))) : el('p', { cls: 'muted' }, 'Nothing yet.')); wishes.classList.add('asked');
  app.replaceChildren(bar(), box, wishes,
    fold(`Accounts (${r.people.length})`, false, people(r)),
    fold('Download for Google Sheets', false, el('div', { cls: 'chips' }, sheet('People', ['Username', 'Email', 'Joined', 'Last here', 'Days played', 'Seconds', 'Seconds at their parties'], r.people.map(p => [p.name, p.email, iso(p.made), iso(p.seen), p.days, p.seconds, p.hosted])), sheet('Parties', ['Host', 'Player', 'Day', 'Hour', 'Game', 'Seconds'], r.hosted.map(x => [x.host, x.name ?? 'Guest', x.day, x.hour, title(x.game), x.seconds])), sheet('Website play', ['Username', 'Day', 'Hour', 'Game', 'Seconds'], r.plays.map(x => [x.name, x.day, x.hour, title(x.game), x.seconds])), sheet('App play', ['Day', 'Hour', 'Game', 'Seconds', 'Phone'], r.app.map(x => [x.day, x.hour, title(x.game), x.seconds, x.phone])), sheet('Requests', ['Who', 'When', 'Request', 'Done'], r.wishes.map(w => [w.name, iso(w.made), w.text, w.done ? 'Yes' : ''])))), tip);
  charts();
}
draw();
