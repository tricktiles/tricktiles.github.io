// Trick Tiles with any song on YouTube. Somebody pastes a link and picks the part they like. Then they tap its beat once, or let the page listen, and that makes the tiles.
// What's kept is the link, the part, the tiles and the best scores, with the rest of their progress.
import { button, el, keep, stayAwake } from './common.js';
import { count } from './account.js';
import { ask, canHear, enough, notes } from './listen.js';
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
  const video = el('div', { cls: 'video' }), rest = el('div', {}, el('p', { cls: 'muted center' }, 'Loading')); let from = 0, to = 0;
  show(false, 'Pick the best part', leave, video, rest);
  if (!await watch(video, id, at)) return;
  const begin = (length, name) => {
    // Without a time in the link it starts a third of the way in, where a song has usually got going.
    from = Math.min(at || Math.round(length / 3), Math.max(0, Math.floor(length) - 30)); to = Math.min(from + 30, Math.floor(length));
    const part = () => ({ id, from, to, name: title.value.trim() || 'My song' }), say = el('p', { cls: 'error center', role: 'status' }), title = el('input', { value: name || 'My song', maxlength: 80, 'aria-label': "The song's name" }), long = el('p', { cls: 'muted center' });
    // Plays from anywhere, and stops where the part ends.
    let until = false; const playAt = t => { until = true; player.seek(t); }, least = n => Math.max(0, n), whole = Math.floor(length);
    const line = (text, get, set, listen) => {
      const go = v => { set(Math.min(whole, least(v))); fix(); listen(); }, slide = el('input', { type: 'range', min: 0, max: whole, 'aria-label': text, oninput: () => { set(+slide.value); fix(); }, onchange: listen }), b = el('b');
      const small = (t, label, v) => button(t, () => go(v()), '', { 'aria-label': `${text} ${label}`, title: label });
      return { e: el('div', { cls: 'when' }, el('span', {}, text, ' ', b), el('span', {}, small('−1', 'a second earlier', () => get() - 1), small('+1', 'a second later', () => get() + 1), small('Now', 'where the video is now', () => Math.round(player.time()))), slide), put() { slide.value = get(); b.textContent = clock(get()); } };
    };
    const a = line('Start', () => from, v => { from = Math.min(v, whole - SHORTEST); to = Math.min(Math.max(to, from + SHORTEST), from + LONGEST); }, () => playAt(from)), z = line('End', () => to, v => { to = Math.max(v, SHORTEST); from = Math.max(Math.min(from, to - SHORTEST), to - LONGEST); }, () => playAt(Math.max(from, to - 4)));
    const strip = el('input', { type: 'range', step: .1, cls: 'strip', 'aria-label': 'Play from anywhere in your part', oninput: () => { held = performance.now(); move(+strip.value); }, onchange: () => playAt(+strip.value) }), where = el('b'), ends = [el('span'), el('span')]; let held = 0;
    const move = t => { const on = Math.min(to, Math.max(from, t)); strip.value = on; where.textContent = clock(on); strip.style.setProperty('--at', (on - from) / (to - from) * 100 + '%'); };
    const fix = () => { a.put(); z.put(); strip.min = from; strip.max = to; ends[0].textContent = clock(from); ends[1].textContent = clock(to); long.textContent = `${to - from} seconds. It can be ${SHORTEST} to ${LONGEST}`; move(player.time()); };
    frames(() => { if (!player) return; const t = player.time(); if (performance.now() - held > 600) move(t); if (until && player.state === 'playing' && t >= to && t < to + 1) { until = false; player.pause(); } toggle.textContent = player.state === 'playing' ? 'Pause' : 'Play'; });
    const toggle = button('Play', () => { if (player.state === 'playing') return player.pause(); const t = player.time(); playAt(t >= from && t < to - .3 ? t : from); });
    rest.replaceChildren(el('div', { cls: 'part' }, strip, el('div', { cls: 'ends' }, ends[0], where, ends[1])), el('div', { cls: 'pair' }, toggle, button('Hear the end', () => playAt(Math.max(from, to - 4)))), a.e, z.e, long, title,
      ...canHear() ? [button('Find the notes for me', () => hear(part(), m => { say.textContent = m; }), 'hot full'), el('p', { cls: 'muted small center' }, 'Your browser will ask to share this tab, so it can hear the song.')] : [], button('Tap the beat', () => tap(part()), canHear() ? 'full' : 'hot full'), say); fix();
  };
  // Some videos only say how long they are once they've played a bit.
  const { signal } = off; let tries = 0; const wait = () => { if (signal.aborted) return; const n = player.length; if (n >= SHORTEST + 1) begin(n, player.name); else if (n) home('That video is too short'); else { if (++tries === 12) rest.firstChild.textContent = 'Press play on the video'; setTimeout(wait, 250); } }; wait();
}

/** Something to tap, and the video under it. */
function stage(title, back, video, side) {
  const both = el('div', { cls: 'both' }, video, el('div', { cls: 'side' }, side)), size = button('', () => { keep.put('small video', !keep.get('small video', true)); fit(); }, 'size');
  const fit = () => { const small = keep.get('small video', true); both.classList.toggle('mini', small); size.textContent = small ? 'Bigger video' : 'Smaller video'; };
  fit(); show(true, title, back, both); app.firstChild.append(size);
}

/** Keeps a new song, and shows it. */
function make(s, all) { const made = { v: s.id, name: s.name, from: s.from, to: s.to, made: Date.now(), tiles: all }, id = `${s.id}-${made.made.toString(36)}`; trickSave.set(AT + id, 's\t' + JSON.stringify(made)); song({ id, ...made }); }

/** Listening to the part once, to find its notes. [sorry] hears why it couldn't, before the page changes. */
async function hear(s, sorry) {
  let ears; try { ears = await ask(); } catch (e) { return sorry(e.message); }
  const video = el('div', { cls: 'video' }), bar = el('progress', { max: s.to - s.from, value: 0, 'aria-label': 'How far it is' }), found = el('b', {}, '0'), word = el('p', { cls: 'center', role: 'status' }, 'Starting'); let begun = false, over = false;
  stage('Listening', leave, video, [el('p', { cls: 'muted center' }, 'Leave the sound on'), el('div', { cls: 'found' }, found, 'notes', bar, word), button('Tap the beat instead', () => tap(s), 'full')]);
  const { signal } = off; signal.addEventListener('abort', ears.stop);
  const end = () => {
    if (over || signal.aborted) return; over = true; const all = notes(ears.ear.frames, s.from, s.to); if (enough(all)) return make(s, all);
    player.pause(); ears.stop(); word.textContent = ears.ear.loudest < .002 ? "It couldn't hear anything. Is the video muted?" : "It couldn't find enough notes in that part. Try tapping the beat";
  };
  ears.ended(end);
  if (!await watch(video, s.id, s.from, x => { if (x === 'ended' && begun) end(); else if (!over) word.textContent = { playing: 'Listening', paused: 'Paused' }[x] ?? 'Waiting for the video'; })) return;
  ears.start(() => player?.state === 'playing' ? player.time() : null); begun = true; player.play(s.from, s.to); let shown = 0;
  frames(() => { if (over || !player) return; const t = player.time(); if (t >= s.to - .05) return end(); if (performance.now() - shown > 500) { shown = performance.now(); bar.value = Math.max(0, t - s.from); found.textContent = paced(notes(ears.ear.frames, s.from, s.to), 1).length; } });
}

/** Tapping along, once, to find the beat. Starting the video takes a whole click: phones don't let a page play sound for less. */
async function tap(s) {
  let taps = [], begun = false, done = false, used = false; const video = el('div', { cls: 'video' }), note = el('small'), word = el('span', {}, 'Start'), say = el('p', { cls: 'muted center' }, 'Tap along to the beat', el('span', { cls: 'keys' }, ', or use the space bar'));
  const ready = button('Make the tiles', () => finish(), 'hot full', { disabled: true });
  const hit = () => {
    if (!player || done) return; if (!begun || player.state === 'ended') { begun = true; taps = []; player.play(s.from, s.to); word.textContent = 'Get ready'; return; }
    if (player.state === 'paused') player.play(); if (player.state !== 'playing') return;
    const t = player.time(); if (t < s.from - 1 || taps.length && t - taps.at(-1) < .12) return;
    // Going back in the video starts over.
    if (taps.length && t < taps.at(-1)) taps = []; taps.push(t); tell();
  };
  const tell = () => { const ok = taps.length >= STEADY && beat(taps); word.textContent = taps.length || 'Tap'; note.textContent = ok ? 'Got it. Stop now, or keep going to get closer' : taps.length < STEADY ? `${STEADY - taps.length} more` : 'Keep going to the end'; ready.disabled = taps.length < LEAST; };
  const finish = () => { if (done || taps.length < LEAST) return; done = true; make(s, tiles(beats(taps, s.to))); };
  stage('Tap the beat', leave, video, [say, el('button', { type: 'button', cls: 'beat', onpointerdown: () => { used = player?.state === 'playing'; if (used) hit(); }, onclick: () => { if (!used && player?.state !== 'playing') hit(); used = false; } }, word, note), ready]);
  keys(c => c === 'Space' && (hit(), true));
  await watch(video, s.id, s.from, x => { if (x === 'playing' && !taps.length) { word.textContent = 'Tap'; note.textContent = `${STEADY} taps on the beat`; } if (x === 'ended') { /* A short, slow part may not have more beats than this. */ if (taps.length >= LEAST) finish(); else { taps = []; word.textContent = 'Again'; note.textContent = 'A few more taps this time'; ready.disabled = true; } } });
}

/** A song's own page: pick a speed. */
function song(s, last = null) {
  player?.close(); player = null;
  show(false, s.name, leave, last ? [el('div', { cls: 'big gold', 'aria-label': `${last.stars} of 3 stars` }, row(last.stars)), el('p', { cls: 'center', style: 'font-size:22px;font-weight:900' }, `${last.score} points`), el('p', { cls: 'center muted' }, last.record ? 'Your best yet!' : `${last.best} in a row`)] : el('p', { cls: 'muted' }, `${clock(s.from)} to ${clock(s.to)}`),
    SPEEDS.map(([name], i) => { const b = button('', () => play(s, i), i === (last?.speed ?? 1) ? 'hot full' : 'full'); b.append(name, el('span', { style: 'margin-left:10px' }, '★'.repeat(won(s, i))), best(s, i) ? el('span', { style: 'margin-left:10px;font-weight:600' }, best(s, i)) : ''); return b; }));
}

async function play(s, speed) {
  const r = new Round(paced(s.tiles, speed)), [, fall, high] = SPEEDS[speed], video = el('div', { cls: 'video' }), score = el('b', {}, '0'), run = el('span'), go = button('Start', () => begin(), 'hot full', { disabled: true }), lanes = el('canvas', { cls: 'lanes', 'aria-label': 'The tiles' }), g = lanes.getContext('2d'), flash = Array(LANES).fill(null); let over = false;
  const begin = () => { if (player.state === 'playing') player.pause(); else if (begun) player.play(); else { begun = true; player.play(s.from, s.to); } }; let begun = false;
  const end = () => { if (over) return; over = true; r.pass(Infinity); const record = r.score > best(s, speed); if (record) trickSave.set(`${BEST}${s.id}-${speed}`, 'i\t' + r.score); song(s, { ...r, stars: r.stars, speed, record }); };
  const hit = l => { if (!player || player.state !== 'playing') return; const got = r.tap(l, player.time()); flash[l] = { got, at: performance.now() }; if (got) { score.textContent = r.score; run.textContent = r.run > 2 ? `${r.run} in a row` : ''; } };
  stage(s.name, () => song(s), video, [el('div', { cls: 'tally' }, score, run, el('span', {}, SPEEDS[speed][0])), lanes, go]);
  lanes.addEventListener('pointerdown', e => { e.preventDefault(); const b = lanes.getBoundingClientRect(); hit(Math.min(LANES - 1, Math.max(0, Math.floor((e.clientX - b.left) / b.width * LANES)))); });
  keys(c => { const l = KEYS.indexOf(c); if (l >= 0) hit(l); else if (c === 'Space' && !go.disabled) begin(); else return false; return true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) player?.pause(); }, { signal: off.signal });
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches, draw = () => {
    const k = Math.min(3, devicePixelRatio || 1), W = lanes.clientWidth, H = lanes.clientHeight; if (lanes.width !== Math.round(W * k) || lanes.height !== Math.round(H * k)) { lanes.width = Math.round(W * k); lanes.height = Math.round(H * k); }
    const t = player && begun ? player.time() : s.from - 9, line = H * .84, w = W / LANES, tall = Math.min(64, H * .13), now = performance.now(), top = line + tall / 2 - tall * high; r.early = Math.max(.17, (high - .5) * tall / line * fall); if (begun && player) { const was = r.run; r.pass(t); if (was && !r.run) run.textContent = ''; }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = '#ffffff1f'; for (let i = 1; i < LANES; i++) g.fillRect(w * i - .5, 0, 1, H);
    // Anywhere in here is fine for a tap. The boxes at the bottom are the beat itself.
    g.fillStyle = '#ffffff1c'; g.beginPath(); g.roundRect(3, top, W - 6, tall * high, 14); g.fill();
    for (let l = 0; l < LANES; l++) { const f = flash[l], a = f ? 1 - (now - f.at) / 260 : 0; if (a > 0) { g.globalAlpha = a * .4; g.fillStyle = f.got ? INK[l] : '#fff'; g.fillRect(w * l, 0, w, H); g.globalAlpha = 1; } g.strokeStyle = INK[l]; g.lineWidth = 3; g.beginPath(); g.roundRect(w * l + 6, line - tall / 2, w - 12, tall, 12); g.stroke(); if (mouse) { g.fillStyle = '#ffffffa0'; g.font = '800 15px system-ui'; g.textAlign = 'center'; g.fillText(KEYS[l][3], w * (l + .5), Math.min(H - 6, line + tall / 2 + 20)); } }
    for (const n of r.all) { const y = line - (n.t - t) / fall * line; if (y < -tall || y > H + tall) continue; if (n.got) { const a = 1 - (t - n.when) / .22; if (a <= 0) continue; g.globalAlpha = Math.min(1, a); const grow = (1 - a) * 14, at = line - (n.t - n.when) / fall * line; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(w * n.lane + 8 - grow, at - tall / 2 - grow, w - 16 + grow * 2, tall + grow * 2, 14); g.fill(); g.globalAlpha = 1; g.fillStyle = '#25155e'; g.font = '900 15px system-ui'; g.textAlign = 'center'; g.fillText(n.got === 100 ? 'Perfect' : 'Good', w * (n.lane + .5), at + 5); continue; }
      g.globalAlpha = n.got === 0 ? .3 : 1; g.fillStyle = INK[n.lane]; g.beginPath(); g.roundRect(w * n.lane + 8, y - tall / 2, w - 16, tall, 12); g.fill(); g.globalAlpha = 1; }
    if (begun && player && t >= s.to - .05) end();
  };
  if (!await watch(video, s.v, s.from, x => { if (x === 'ended' && begun) end(); go.textContent = x === 'playing' && begun ? 'Pause' : begun ? 'Keep going' : 'Start'; })) return;
  go.disabled = false; frames(draw);
}

count(() => document.body.classList.contains('stage') ? 'tiles' : null);
home(); load().then(() => { if (!document.body.classList.contains('stage') && app.querySelector('form') && !app.querySelector('input').value) home(app.querySelector('.error')?.textContent); }).catch(() => {});
