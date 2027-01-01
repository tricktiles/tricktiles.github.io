// Heads Up's screens: one guesses, and everyone else gives clues. The rules are on the server (rooms.js).
let feel = null, wait = 0;
const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
/** Leaning the phone: its screen to the floor is right, to the ceiling is a pass. Upright again before the next one. */
function lean(go) { let ready = false; const f = e => { const z = (e.accelerationIncludingGravity?.z ?? 0) * (apple ? -1 : 1); if (Math.abs(z) < 3.5) ready = true; if (ready && Math.abs(z) > 7) { ready = false; go(z < 0); } }; addEventListener('devicemotion', f); return () => removeEventListener('devicemotion', f); }
export function stop() { feel?.(); feel = null; clearTimeout(wait); }

export function headsBoard(E, s) {
  const { el, button, act } = E, hold = !!s.opts.hold, mark = ok => { navigator.vibrate?.(ok ? 80 : [40, 60, 40]); act('mark', { n: s.n, ok: ok ? 1 : 0 }); }; stop();
  if (s.phase === 'DONE') return E.done();
  if (s.phase === 'READY') {
    const go = async () => { try { if (hold) await globalThis.DeviceMotionEvent?.requestPermission?.(); } catch {} act('go'); };
    return [el('h1', { cls: 'center', style: 'margin-top:26px' }, s.guesser ? "You're guessing!" : `${s.by} is guessing`), el('p', { cls: 'center muted' }, s.guesser ? hold ? 'Hold your phone to your forehead, facing everyone. Lean it down when you get one, or up to pass.' : "Everyone else sees a word and gives you clues. Don't peek at their screens!" : hold ? `Read the word off ${s.by}'s phone and give clues.` : `You'll see a word. Get ${s.by} to say it, without saying it yourself.`),
      s.guesser ? button('Start', go, 'hot full go') : s.host ? button(`Start for ${s.by}`, () => act('go'), 'full') : null, s.players.some(p => p.score) ? E.scores(false) : null, s.host ? E.doing(`Skip ${s.by}`, 'hurry', null, 'plain') : null];
  }
  if (s.phase === 'TURN') {
    const early = E.remaining() - s.opts.headTime * 1000; if (early > 0) { wait = setTimeout(E.redraw, early + 60); return [el('h1', { cls: 'center', style: 'margin-top:60px;font-size:44px' }, 'Get ready!'), el('p', { cls: 'center muted' }, hold && s.guesser ? 'Phone to your forehead' : `${s.by} is guessing`)]; }
    if (hold && s.guesser) feel = lean(mark);
    const keys = el('div', { cls: 'two' }, button('Pass', () => mark(false), 'full'), button('Got it ✓', () => mark(true), 'full yes'));
    return [E.left(), el('div', { cls: 'forehead' + (s.word ? '' : ' dark'), style: s.word ? 'background:' + s.deck[2] : '' }, el('small', {}, s.deck[0] + ' ' + s.deck[1]), el('b', {}, s.word ?? (s.guesser ? 'Listen to the clues' : `Look at ${s.by}'s phone`)), el('small', {}, s.right + ' right')), s.guesser && !hold ? null : keys, s.host ? E.doing('End this turn', 'hurry', null, 'plain') : null];
  }
  return [el('h1', { cls: 'center' }, `${s.by} got ${s.right}`), E.doing(s.last ? 'See the scores' : 'Next person', 'next', () => ({ round: s.round })), s.list.length ? el('ul', { cls: 'list' }, s.list.map(([w, ok]) => el('li', { style: ok ? '' : 'opacity:.6' }, el('span', {}, w), el('b', { cls: ok ? 'yes' : '' }, ok ? '✓' : 'Passed')))) : null, E.scores(false)];
}
