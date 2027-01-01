// Photobooth and Yoga in a room are their own pages, inside this one. They find what they need in window.ROOM.
import { SERVER } from './account.js';
const PAGES = { booth: ['booth.html?room', 'Photobooth'], yoga: ['yoga.html?room', 'Yoga'] }; let e = null, on = '';
export const framed = s => Object.hasOwn(PAGES, s?.game ?? '') && s.phase !== 'LOBBY' && !s.late;
/** Shows the page for this game, or only tells it the news if it's there already. [me] is the room's code and my key. */
export function open(s, E, me) {
  const shot = (n, body) => fetch(`${SERVER}/shot/${me.code}/${n}`, { method: 'POST', headers: { authorization: 'Room ' + me.key, ...(body ? { 'content-type': 'image/jpeg' } : {}) }, body });
  if (on !== s.game) { close(); on = s.game; window.ROOM = { colors: E.colors, act: E.act, raw: E.raw, shot, news: null, patch: null }; Object.assign(window.ROOM, { s, at: Date.now() }); e = E.el('iframe', { id: 'frame', src: PAGES[on][0], title: PAGES[on][1], allow: 'camera; autoplay; screen-wake-lock; web-share; clipboard-write' }); document.body.append(e); document.body.classList.add('framed'); return; }
  Object.assign(window.ROOM, { s, at: Date.now() }); window.ROOM.news?.(s);
}
export const patch = p => window.ROOM?.patch?.(p);
export function close() { if (!on) return; on = ''; e.remove(); e = null; window.ROOM = null; document.body.classList.remove('framed'); }
