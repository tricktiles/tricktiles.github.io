// The line to a room. News comes in by itself, and act() says what we did and gives back [status, how it looks now].
import { SERVER } from './account.js';
export function enter({ code, key }, { news, gone, lost, ink, patch }) {
  let ws, n = 0, over = false, wait = 500, ping, up = false; const asked = new Map();
  const drop = () => { for (const [, no] of asked.values()) no(new Error('lost')); asked.clear(); };
  const send = o => new Promise((ok, no) => { if (ws?.readyState !== 1) return no(new Error('lost')); o.ask = ++n; asked.set(n, [ok, no]); ws.send(JSON.stringify(o)); });
  function open() {
    const w = ws = new WebSocket(`${SERVER.replace('http', 'ws')}/ws/${code}`); let heard = Date.now();
    w.onopen = async () => { try { const [c, r] = await send({ do: 'hello', key }); if (over || w !== ws) return; if (c === 403) return end(r.error); up = true; wait = 500; news(r); } catch {} };
    w.onmessage = e => { heard = Date.now(); if (w !== ws || e.data === 'pong') return; const m = JSON.parse(e.data); if (m.gone) return end('', m.closed); if (m.state) return news(m.state); if (m.ink) return ink?.(m.ink); if (m.patch) return patch?.(m.patch); const a = asked.get(m.ask); asked.delete(m.ask); a?.[0]([m.status, m.body]); };
    clearInterval(ping); ping = setInterval(() => { if (Date.now() - heard > 25_000) again(w); else if (w.readyState === 1) w.send('ping'); }, 10_000);
    w.onclose = () => again(w);
  }
  function again(w) { if (w !== ws || over) return; ws = null; clearInterval(ping); w.onclose = null; try { w.close(); } catch {} drop(); lost(up); setTimeout(() => { if (!over && !ws) open(); }, wait); wait = Math.min(8000, wait * 2); }
  function end(note, closed) { if (over) return; close(); gone(note, closed); }
  function close() { over = true; clearInterval(ping); drop(); try { ws?.close(); } catch {} ws = null; }
  // Coming back to the page tries straight away instead of waiting its turn.
  document.addEventListener('visibilitychange', () => { if (!over && document.visibilityState === 'visible') { if (ws?.readyState === 1) ws.send('ping'); else if (!ws) open(); } });
  open(); return { act: (what, data = {}) => send({ ...data, do: what }), close };
}
