// The front page: games for one, games to play together, and the ones somebody put a star on.
import { button, el, keep } from './common.js';
import { mine } from './account.js';
import { ALONE, GAMES, card, solo } from './games.js';
import { load } from './progress.js';

const $ = id => document.getElementById(id), why = { closed: 'The host closed the room.', left: "You're not in that room any more." }[location.hash.slice(1)];
if (mine()) $('who').textContent = mine().name;
if (why) { $('why').textContent = why; $('why').hidden = false; history.replaceState(null, '', './'); }

const STAR = document.querySelector('[data-for=favs]').innerHTML;
/** Every game's card, by what it's kept as when it's a favorite. Some are both for one and for a room, so that says which. */
const all = new Map(), starred = id => trickSave.get('arcade/fav-' + id) !== null;
function item(id, href, game) { const b = button('', () => star(id), 'star', { 'aria-label': `Favorite: ${game[0]}` }); b.innerHTML = STAR; return el('li', { 'data-id': id }, card(el('a', { href }), game, false), b); }
const add = (id, href, game) => { all.set(id, [href, game]); return item(id, href, game); };
/** Favorites are kept with the games' own progress, so they go along with somebody's account. */
function star(id) { trickSave.set('arcade/fav-' + id, starred(id) ? null : 'b\ttrue'); stars(); }
function stars() {
  const favs = [...all].filter(([id]) => starred(id)); $('favs').firstChild.replaceChildren(...favs.map(([id, [href, game]]) => item(id, href, game))); $('none').hidden = favs.length > 0;
  for (const li of document.querySelectorAll('[data-id]')) li.querySelector('.star').setAttribute('aria-pressed', String(starred(li.dataset.id)));
}
$('multi').firstChild.append(...Object.entries(GAMES).map(([id, game]) => add('room-' + id, 'together.html#' + id, game)));
const buttons = [...document.querySelectorAll('.switch button')];
/** Remembers which part somebody was on. Out of a room, it's the one with the rooms. */
function pick(part) { keep.put('half', part); for (const b of buttons) { const on = b.dataset.for === part; b.setAttribute('aria-pressed', String(on)); $(b.dataset.for).hidden = !on; } }
for (const b of buttons) b.addEventListener('click', () => pick(b.dataset.for));
pick(why ? 'multi' : keep.get('half', 'solo'));

// A tap with two fingers does the same as the star. On a touchpad that's a right click.
const on = e => e.target.closest('[data-id]')?.dataset.id; let two = null;
addEventListener('contextmenu', e => { if (on(e)) { e.preventDefault(); star(on(e)); } });
addEventListener('touchstart', e => { two = e.touches.length === 2 && on(e) ? { id: on(e), at: e.timeStamp, x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
addEventListener('touchmove', e => { if (two && Math.hypot(e.touches[0].clientX - two.x, e.touches[0].clientY - two.y) > 12) two = null; }, { passive: true });
addEventListener('touchend', e => { if (!two) return; e.preventDefault(); if (e.timeStamp - two.at < 400) star(two.id); two = null; }, { passive: false });
// Coming back to this page, what's been done since is there too.
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

const alone = [...(await solo()).map(g => [g.heading, 'one-' + g.id, 'app.html#' + g.id, [g.name, '', '', `<img src="app/card-${g.id}.webp" alt="" loading="lazy" width="400" height="200">`]]), ...Object.entries(ALONE).map(([page, [name, , , art]]) => ['Wellness and photos', 'one-' + page, page, [name, '', '', art]])];
for (const title of [...new Set(alone.map(g => g[0]))].sort()) $('solo').append(el('h2', {}, title), el('ul', { cls: 'games' }, alone.filter(g => g[0] === title).map(([, ...game]) => add(...game))));
stars(); await load().catch(() => {}); stars();
