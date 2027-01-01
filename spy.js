// Secret Spy's screens. The rules, and who may see what, are on the server (rooms.js). One tap says "I think it's this one", and a second quick tap opens it.
const TEAMS = { pink: 'Pink', blue: 'Blue' }, MARK = { pink: '●', blue: '●', none: '–', trap: '💣' };
let last = { i: -1, at: 0 }, draft = '', much = '1';

/** One team: how many words are left, who's on it, and joining it. */
function side(E, s, t) {
  const { el, button, act } = E, on = s.players.filter(p => p.team === t), chief = on.find(p => p.chief), me = s.players.find(p => p.id === s.id), playing = s.phase === 'PLAY', name = p => p.name + (p.id === s.id ? ' (you)' : '') + (p.away ? ' · away' : '');
  const go = (text, c) => button(text, () => act('team', { team: t, chief: c }));
  return el('div', { cls: `team ${t}${playing && s.turn === t ? ' turn' : ''}` }, s.words ? el('span', { cls: 'n', 'aria-label': s.words[t] + ' words left' }, s.words[t]) : null, el('h2', {}, TEAMS[t]), el('small', {}, 'Chief'), chief ? el('p', {}, '🕵️ ' + name(chief)) : s.sits ? go('Be the chief', 1) : el('p', {}, '–'),
    el('small', {}, 'Agents'), on.filter(p => !p.chief).map(p => el('p', {}, name(p))), s.sits && s.phase !== 'DONE' && !(me?.team === t && !me.chief) && !(playing && me?.chief) ? go('Join as an agent', 0) : null);
}
export const spySetup = (E, s) => [E.el('div', { cls: 'two sides' }, side(E, s, 'pink'), side(E, s, 'blue')), s.host ? E.el('p', { cls: 'center' }, E.button('🔀 Mix the teams', () => E.act('mix'), 'small')) : null];

export function spyBoard(E, s) {
  const { el, button, act } = E, me = s.players.find(p => p.id === s.id), team = TEAMS[s.turn], done = s.phase === 'DONE';
  const said = done ? el('p', { cls: 'said', style: 'font-size:34px' }, `🏆 ${TEAMS[s.won]} wins!`) : s.clue ? el('p', { cls: 'said' }, el('b', {}, s.clue.word), ' ', s.clue.n ?? '∞') : el('p', { cls: 'said' }, s.clueing ? 'Give your team a clue' : `${team}'s chief is thinking…`);
  const how = done ? el('p', { cls: 'center muted' }, s.why) : s.guesser ? el('p', { cls: 'center gold small' }, 'Tap to suggest. Double tap to open.') : s.clue ? el('p', { cls: 'center muted small' }, me?.team === s.turn && me.chief ? 'Keep a straight face!' : `${team} is guessing`) : null;
  const tap = i => { const now = performance.now(), twice = last.i === i && now - last.at < 450; last = twice ? { i: -1, at: 0 } : { i, at: now }; twice ? act('open', { i, turn: s.moves }) : act('mark', { i }); };
  const words = el('div', { cls: 'words' }, s.cards.map((c, i) => el('button', { type: 'button', cls: [c.kind ?? '', c.open ? 'open' : '', !c.open && s.guesser ? 'can' : '', c.word.length > 8 ? 'long' : ''].join(' '), disabled: c.open || !s.guesser, 'data-mark': MARK[c.kind] ?? '', onclick: () => tap(i), 'aria-label': c.word + (c.kind ? ', ' + { none: 'nobody', trap: 'the trap' }[c.kind] || TEAMS[c.kind] : '') },
    c.word, c.marks.length ? el('span', { cls: 'marks' }, c.marks.map(id => s.players.find(p => p.id === id)).filter(Boolean).map(p => el('i', { style: 'background:' + (E.colors[p.color] ?? '#fff') }, p.name))) : null)));
  let give = null;
  if (s.clueing) {
    const i = el('input', { placeholder: 'One word', maxlength: 30, 'aria-label': 'Your clue', autocomplete: 'off', value: draft, oninput: e => draft = e.target.value }), n = el('select', { 'aria-label': 'How many words', onchange: e => { much = e.target.value; e.target.blur(); } }, [...'0123456789', 'any'].map(v => el('option', { value: v, selected: v === much }, v === 'any' ? '∞' : v)));
    const b = button('Send', async () => { await act('clue', { word: i.value, n: n.value }); }, 'hot'); i.addEventListener('keydown', e => { if (e.key === 'Enter') b.click(); }); give = el('div', { cls: 'give' }, i, n, b);
  } else { draft = ''; much = '1'; }
  const log = s.log.length ? el('details', { cls: 'panel log', open: done }, el('summary', {}, 'Game history'), s.log.map(l => el('p', {}, el('b', { cls: l.team }, l.note ? TEAMS[l.team] : l.by), l.note ? ' ' + l.note : [` ${l.word.toUpperCase()} ${l.n ?? '∞'}`, l.got.map(([w, k]) => [' · ', el('span', { cls: k }, w)]).flat()]))) : null;
  return el('div', { cls: 'spy' }, side(E, s, 'pink'), el('div', { cls: 'mid' }, said, how, E.left(), words, el('div', { style: 'margin-top:12px' }, give, s.guesser ? button('End guessing', () => act('pass'), 'full') : null, done && s.host ? E.doing('Play again', 'lobby') : null, log)), side(E, s, 'blue'));
}
