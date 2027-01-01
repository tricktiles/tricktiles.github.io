/** Makes an element. Anything in [props] that starts with "on" is something to do. */
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v == null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else e.setAttribute(k === 'cls' ? 'class' : k, v === true ? '' : v);
  e.append(...kids.flat(Infinity).filter(k => k != null && k !== false)); return e;
}
export const button = (text, go, cls = '', props = {}) => el('button', { type: 'button', cls, onclick: go, ...props }, text);
/** Things kept in this browser. It works without them if the browser won't keep any. */
export const keep = {
  get(k, or = null) { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch { return or; } },
  put(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
let awake = null;
/** Stops the screen from turning off, where the browser can. */
export async function stayAwake(on) { try { if (on) awake ??= await navigator.wakeLock.request('screen'); else { await awake?.release(); awake = null; } } catch {} }
document.addEventListener('visibilitychange', async () => { if (awake && document.visibilityState === 'visible') { awake = null; stayAwake(true); } });
