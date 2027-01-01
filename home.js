// The front page: games for one, or games to play together.
import { el, keep } from './common.js';
import { mine } from './account.js';
import { ALONE, GAMES, card, solo } from './games.js';

const $ = id => document.getElementById(id), why = { closed: 'The host closed the room.', left: "You're not in that room any more." }[location.hash.slice(1)];
if (mine()) $('who').textContent = mine().name;
if (why) { $('why').textContent = why; $('why').hidden = false; history.replaceState(null, '', './'); }

const item = (href, game) => el('li', {}, card(el('a', { href }), game, false));
$('multi').firstChild.append(...Object.entries(GAMES).map(([id, game]) => item('together.html#' + id, game)));
const buttons = [...document.querySelectorAll('.switch button')];
/** Remembers which half somebody was on. Out of a room, it's the one with the rooms. */
function pick(half) { keep.put('half', half); for (const b of buttons) { const on = b.dataset.for === half; b.setAttribute('aria-pressed', String(on)); $(b.dataset.for).hidden = !on; } }
for (const b of buttons) b.addEventListener('click', () => pick(b.dataset.for));
pick(why ? 'multi' : keep.get('half', 'solo'));

const alone = [...(await solo()).map(g => [g.heading, 'app.html#' + g.id, [g.name, '', '', `<img src="app/card-${g.id}.webp" alt="" loading="lazy" width="400" height="200">`]]), ...Object.entries(ALONE).map(([page, [name, , , art]]) => ['Wellness and photos', page, [name, '', '', art]])];
for (const title of [...new Set(alone.map(g => g[0]))].sort()) $('solo').append(el('h2', {}, title), el('ul', { cls: 'games' }, alone.filter(g => g[0] === title).map(([, href, game]) => item(href, game))));
