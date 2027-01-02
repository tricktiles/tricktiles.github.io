// Trick Tiles with any song on YouTube. Somebody pastes a link, picks the part they like and taps its beat once, and that makes the tiles.
// What's kept is the link, the part, the tiles and the best scores, with the rest of their progress.
import { button, el, stayAwake } from './common.js';
import { count } from './account.js';
import { open } from './player.js';
import { load } from './progress.js';
import { LANES, LEAST, LONGEST, Round, SHORTEST, SPEEDS, STEADY, beat, beats, link, paced, stars, tiles } from './tiles.js';

const app = document.getElementById('app'), KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], INK = ['#f0449a', '#46e0ff', '#ffcf4a', '#8df0a4'];
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, AT = 'arcade/song-', BEST = 'arcade/songbest-';
let player = null, off = new AbortController();

const songs = () => trickSave.keys(AT).map(id => { try { return { id, ...JSON.parse(trickSave.get(AT + id).slice(2)) }; } catch { return null; } }).filter(s => s?.tiles?.length).sort((a, b) => b.made - a.made);
const best = (s, speed) => Number(trickSave.get(`${BEST}${s.id}-${speed}`)?.slice(2) ?? 0);
const won = (s, speed) => stars(best(s, speed), paced(s.tiles, speed).length);
const row = n => [el('span', {}, '★'.repeat(n)), el('i', {}, '★'.repeat(3 - n))];

/** Clears the page for something else. Whatever listened for keys or kept drawing stops. */
function show(stage, title, back, ...kids) {
  off.abort(); off = new AbortController(); stayAwake(stage); document.body.classList.toggle('stage', stage);
  app.replaceChildren(el('div', { cls: 'bar' }, back ? button('‹', back, 'back', { 'aria-label': 'Back' }) : el('a', { href: './', 'aria-label': 'Home' }, '‹'), el('h1', {}, title)), ...kids.flat(Infinity).filter(Boolean));
}
const leave = () => home();
const keys = go => addEventListener('keydown', e => { if (!e.repeat && !e.metaKey && !e.ctrlKey && go(e.code)) e.preventDefault(); }, { signal: off.signal });
/** Runs on every frame until the page shows something else. */
const frames = go => { const { signal } = off, next = () => { if (!signal.aborted) { go(); requestAnimationFrame(next); } }; requestAnimationFrame(next); };
/** Opens the song's video in [box], or goes back and says why it couldn't. */
async function watch(box, id, at, state) {
  player?.close(); player = null; const { signal } = off;
  try { const p = await open(box, id, at, { state: s => signal.aborted || state?.(s), error: m => signal.aborted || home(m) }); if (signal.aborted) p.close(); else player = p; } catch (e) { if (!signal.aborted) home(e.message); }
  return !signal.aborted;
}

function home(wrong = '') {
  player?.close(); player = null;
  const box = el('input', { type: 'url', placeholder: 'Paste a YouTube link', 'aria-label': 'YouTube link', autocomplete: 'off' }), say = el('p', { cls: 'error', role: 'status' }, wrong), all = songs();
  const go = () => { const l = link(box.value); if (l) pick(l); else { say.textContent = "That isn't a link to a YouTube video"; box.focus(); } };
  show(false, 'Trick Tiles', null, el('form', { onsubmit: e => { e.preventDefault(); go(); } }, box, el('button', { cls: 'hot full' }, 'Next')), say,
    all.length ? [el('h2', {}, 'Your songs'), el('ul', { cls: 'list songs' }, all.map(s => { const n = Math.max(...SPEEDS.map((_, i) => won(s, i))), bin = button('🗑', () => { if (bin.textContent === 'Delete') { trickSave.set(AT + s.id, null); SPEEDS.forEach((_, i) => trickSave.set(`${BEST}${s.id}-${i}`, null)); return home(); } bin.textContent = 'Delete'; bin.classList.remove('icon'); }, 'icon', { 'aria-label': `Delete ${s.name}` });
      return el('li', {}, button('', () => song(s), '', {}), n ? el('span', { cls: 'gold' }, '★'.repeat(n)) : null, bin); }))] : null,
    el('p', { cls: 'muted small', style: 'margin-top:28px' }, 'Songs play from YouTube, under ', el('a', { href: 'https://www.youtube.com/t/terms', style: 'color:inherit' }, "YouTube's Terms"), ' and ', el('a', { href: 'https://policies.google.com/privacy', style: 'color:inherit' }, "Google's Privacy Policy"), '.'));
  app.querySelectorAll('.songs li > button:first-child').forEach((b, i) => b.append(all[i].name, el('small', {}, `${clock(all[i].from)} to ${clock(all[i].to)}`)));
}

/** Which part of the video. */
async function pick({ id, at }) {
  const video = el('div', { cls: 'video' }), rest = el('div', {}, el('p', { cls: 'muted center' }, 'Loading')); let from = at, to = at + 60;
  show(false, 'Pick the best part', leave, video, rest);
  if (!await watch(video, id, at)) return;
  const begin = (length, name) => {
    from = Math.min(from, Math.max(0, Math.floor(length) - SHORTEST)); to = Math.min(to, Math.floor(length));
    const title = el('input', { value: name || 'My song', maxlength: 80, 'aria-label': "The song's name" }), long = el('p', { cls: 'muted center' });
    const line = (text, get, set) => { const slide = el('input', { type: 'range', min: 0, max: Math.floor(length), 'aria-label': text, oninput: () => { set(+slide.value); fix(); } }), b = el('b'); return { es: [el('span', {}, text), slide, button('Now', () => { set(Math.round(player.time())); fix(); }, '', { 'aria-label': `${text} where the video is now`, title: 'Where the video is now' }), el('span'), b, el('span')], put() { slide.value = get(); b.textContent = clock(get()); } }; };
    const a = line('Start', () => from, v => { from = Math.min(v, Math.floor(length) - SHORTEST); to = Math.min(Math.max(to, from + SHORTEST), from + LONGEST); }), z = line('End', () => to, v => { to = Math.max(v, SHORTEST); from = Math.max(Math.min(from, to - SHORTEST), to - LONGEST); });
    const fix = () => { a.put(); z.put(); long.textContent = `${clock(to - from)} long`; };
    rest.replaceChildren(el('div', { cls: 'when' }, a.es), el('div', { cls: 'when' }, z.es), long, title, el('div', { cls: 'pair' }, button('Listen', () => player.play(from, to)), button('Next', () => tap({ id, from, to, name: title.value.trim() || 'My song' }), 'hot'))); fix();
  };
  // Some videos only say how long they are once they've played a bit.
  const { signal } = off; let tries = 0; const wait = () => { if (signal.aborted) return; const n = player.length; if (n >= SHORTEST + 1) begin(n, player.name); else if (n) home('That video is too short'); else { if (++tries === 12) rest.firstChild.textContent = 'Press play on the video'; setTimeout(wait, 250); } }; wait();
}

/** The video next to, or over, something to tap. */
const stage = (title, back, video, side) => show(true, title, back, el('div', { cls: 'both' }, video, el('div', { cls: 'side' }, side)));

/** Tapping along, once, to find the beat. Starting the video takes a whole click: phones don't let a page play sound for less. */
async function tap(s) {
  let taps = [], begun = false, done = false, used = false; const video = el('div', { cls: 'video' }), note = el('small'), word = el('span', {}, 'Start'), say = el('p', { cls: 'muted center' }, 'Tap along to the beat', el('span', { cls: 'keys' }, ', or use the space bar'));
  const make = button('Make the tiles', () => finish(), 'hot full', { disabled: true });
  const hit = () => {
    if (!player || done) return; if (!begun || player.state === 'ended') { begun = true; taps = []; player.play(s.from, s.to); word.textContent = 'Get ready'; return; }
    if (player.state === 'paused') player.play(); if (player.state !== 'playing') return;
    const t = player.time(); if (t < s.from - 1 || taps.length && t - taps.at(-1) < .12) return;
    // Going back in the video starts over.
    if (taps.length && t < taps.at(-1)) taps = []; taps.push(t); tell();
  };
  const tell = () => { const ok = taps.length >= STEADY && beat(taps); word.textContent = taps.length || 'Tap'; note.textContent = ok ? 'Got it. Stop now, or keep going to get closer' : taps.length < STEADY ? `${STEADY - taps.length} more` : 'Keep going to the end'; make.disabled = taps.length < LEAST; };
  const finish = () => { if (done || taps.length < LEAST) return; done = true; const made = { v: s.id, name: s.name, from: s.from, to: s.to, made: Date.now(), tiles: tiles(beats(taps, s.to)) }, id = `${s.id}-${made.made.toString(36)}`; trickSave.set(AT + id, 's\t' + JSON.stringify(made)); player.pause(); song({ id, ...made }); };
  stage('Tap the beat', leave, video, [say, el('button', { type: 'button', cls: 'beat', onpointerdown: () => { used = player?.state === 'playing'; if (used) hit(); }, onclick: () => { if (!used && player?.state !== 'playing') hit(); used = false; } }, word, note), make]);
  keys(c => c === 'Space' && (hit(), true));
  await watch(video, s.id, s.from, x => { if (x === 'playing' && !taps.length) { word.textContent = 'Tap'; note.textContent = `${STEADY} taps on the beat`; } if (x === 'ended') { if (taps.length >= STEADY) finish(); else { taps = []; word.textContent = 'Again'; note.textContent = 'A few more taps this time'; make.disabled = true; } } });
}

/** A song's own page: pick a speed. */
function song(s, last = null) {
  player?.close(); player = null;
  show(false, s.name, leave, last ? [el('div', { cls: 'big gold', 'aria-label': `${last.stars} of 3 stars` }, row(last.stars)), el('p', { cls: 'center', style: 'font-size:22px;font-weight:900' }, `${last.score} points`), el('p', { cls: 'center muted' }, last.record ? 'Your best yet!' : `${last.best} in a row`)] : el('p', { cls: 'muted' }, `${clock(s.from)} to ${clock(s.to)}`),
    SPEEDS.map(([name], i) => { const b = button('', () => play(s, i), i === (last?.speed ?? 1) ? 'hot full' : 'full'); b.append(name, el('span', { style: 'margin-left:10px' }, '★'.repeat(won(s, i))), best(s, i) ? el('span', { style: 'margin-left:10px;font-weight:600' }, best(s, i)) : ''); return b; }));
}

async function play(s, speed) {
  const r = new Round(paced(s.tiles, speed)), fall = SPEEDS[speed][1], video = el('div', { cls: 'video' }), score = el('b', {}, '0'), run = el('span'), go = button('Start', () => begin(), 'hot full', { disabled: true }), lanes = el('canvas', { cls: 'lanes', 'aria-label': 'The tiles' }), g = lanes.getContext('2d'), flash = Array(LANES).fill(null); let over = false;
  const begin = () => { if (player.state === 'playing') player.pause(); else if (begun) player.play(); else { begun = true; player.play(s.from, s.to); } }; let begun = false;
  const end = () => { if (over) return; over = true; r.pass(Infinity); const record = r.score > best(s, speed); if (record) trickSave.set(`${BEST}${s.id}-${speed}`, 'i\t' + r.score); song(s, { ...r, stars: r.stars, speed, record }); };
  const hit = l => { if (!player || player.state !== 'playing') return; const got = r.tap(l, player.time()); flash[l] = { got, at: performance.now() }; if (got) { score.textContent = r.score; run.textContent = r.run > 2 ? `${r.run} in a row` : ''; } };
  stage(s.name, () => song(s), video, [el('div', { cls: 'tally' }, score, run, el('span', {}, SPEEDS[speed][0])), lanes, go]);
  lanes.addEventListener('pointerdown', e => { e.preventDefault(); const b = lanes.getBoundingClientRect(); hit(Math.min(LANES - 1, Math.max(0, Math.floor((e.clientX - b.left) / b.width * LANES)))); });
  keys(c => { const l = KEYS.indexOf(c); if (l >= 0) hit(l); else if (c === 'Space' && !go.disabled) begin(); else return false; return true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) player?.pause(); }, { signal: off.signal });
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches, draw = () => {
    const k = Math.min(3, devicePixelRatio || 1), W = lanes.clientWidth, H = lanes.clientHeight; if (lanes.width !== Math.round(W * k) || lanes.height !== Math.round(H * k)) { lanes.width = Math.round(W * k); lanes.height = Math.round(H * k); }
    const t = player && begun ? player.time() : s.from - 9, line = H * .84, w = W / LANES, tall = Math.min(64, H * .16), now = performance.now(); if (begun && player) { const was = r.run; r.pass(t); if (was && !r.run) run.textContent = ''; }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = '#ffffff1f'; for (let i = 1; i < LANES; i++) g.fillRect(w * i - .5, 0, 1, H);
    for (let l = 0; l < LANES; l++) { const f = flash[l], a = f ? 1 - (now - f.at) / 260 : 0; if (a > 0) { g.globalAlpha = a * .4; g.fillStyle = f.got ? INK[l] : '#fff'; g.fillRect(w * l, 0, w, H); g.globalAlpha = 1; } g.strokeStyle = INK[l]; g.lineWidth = 3; g.beginPath(); g.roundRect(w * l + 6, line - tall / 2, w - 12, tall, 12); g.stroke(); if (mouse) { g.fillStyle = '#ffffffa0'; g.font = '800 15px system-ui'; g.textAlign = 'center'; g.fillText(KEYS[l][3], w * (l + .5), Math.min(H - 6, line + tall / 2 + 20)); } }
    for (const n of r.all) { const y = line - (n.t - t) / fall * line; if (y < -tall || y > H + tall) continue; if (n.got) { const a = 1 - (t - n.when) / .22; if (a <= 0) continue; g.globalAlpha = Math.min(1, a); const grow = (1 - a) * 14; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(w * n.lane + 8 - grow, line - tall / 2 - grow, w - 16 + grow * 2, tall + grow * 2, 14); g.fill(); g.globalAlpha = 1; if (n.got === 100) { g.fillStyle = '#25155e'; g.font = '900 15px system-ui'; g.textAlign = 'center'; g.fillText('Perfect', w * (n.lane + .5), line + 5); } continue; }
      g.globalAlpha = n.got === 0 ? .3 : 1; g.fillStyle = INK[n.lane]; g.beginPath(); g.roundRect(w * n.lane + 8, y - tall / 2, w - 16, tall, 12); g.fill(); g.globalAlpha = 1; }
    if (begun && player && t >= s.to - .05) end();
  };
  if (!await watch(video, s.v, s.from, x => { if (x === 'ended' && begun) end(); go.textContent = x === 'playing' && begun ? 'Pause' : begun ? 'Keep going' : 'Start'; })) return;
  go.disabled = false; frames(draw);
}

count(() => document.body.classList.contains('stage') ? 'tiles' : null);
home(); load().then(() => { if (!document.body.classList.contains('stage') && app.querySelector('form') && !app.querySelector('input').value) home(app.querySelector('.error')?.textContent); }).catch(() => {});
