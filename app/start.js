// Gets the app's games going in the page: loads everything with a bar to show how far it is, and does for them what only the page can.
const net = window.fetch.bind(window), V = new URL(import.meta.url).search, here = new URL('.', import.meta.url), $ = id => document.getElementById(id), home = new URL('..', here) + './';
const sizes = {"assets.json":1581145,"fonts.bin":4526012,"skiko.wasm":7414882,"trick-web.wasm":7881653}, all = Object.values(sizes).reduce((a, b) => a + b), got = {};
const bar = $('bar'), moved = () => { bar.value = Object.values(got).reduce((a, b) => a + b, 0) / all * 0.97 };
const quiet = new URLSearchParams(location.search).has('list');
/** A file, counting as it comes in. */
async function load(name) {
  const r = await net(new URL(name + V, here)); if (!r.ok) throw new Error(name + ' ' + r.status);
  const read = r.body.getReader(), type = r.headers.get('content-type') ?? '';
  return new Response(new ReadableStream({async pull(c) { const {done, value} = await read.read(); if (done) { got[name] = sizes[name]; moved(); return c.close() } got[name] = Math.min(sizes[name], (got[name] ?? 0) + value.length); moved(); c.enqueue(value) }}), {headers: {'content-type': name.endsWith('.wasm') ? 'application/wasm' : type}});
}

let sound = null, going = false, backs = null, guarded = false;
const host = window.trickHost = {
  assets: {}, fonts: {}, pictures: {}, told: {},
  toast(s) { const n = $('note'); n.textContent = s; n.className = 'on'; clearTimeout(n.t); n.t = setTimeout(() => n.className = '', 2600) },
  /** Back to the website's home page. If that's where they came from, that's the page before this one. */
  leave() {
    if (going || quiet) return; going = true;
    let from = ''; try { from = document.referrer && new URL(document.referrer).origin === location.origin ? new URL(document.referrer).pathname : '' } catch {}
    const index = new URL(home).pathname;
    if (guarded && (from === index || from === index + 'index.html')) { const t = setTimeout(() => location.replace(home), 800); addEventListener('pagehide', () => clearTimeout(t)); history.go(-2) } else location.replace(home);
  },
  began() { bar.value = 1; $('wait').className = 'off'; document.querySelector('#game canvas, #game')?.focus?.(); host.ready = true },
  play(b, rate) {
    try {
      sound ??= new AudioContext(); sound.resume(); const s = new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1), a = sound.createBuffer(1, s.length, rate), to = a.getChannelData(0);
      for (let i = 0; i < s.length; i++) to[i] = s[i] / 32768;
      const n = sound.createBufferSource(); n.buffer = a; n.connect(sound.destination); n.start();
    } catch {}
  },
  keys(f) {
    const typing = () => { let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)) };
    // With a menu up, space or Enter is its main button. Compose lists what's on the page for screen readers, and those can be clicked.
    const main = which => {
      const all = []; (function go(n) { if (n.getAttribute?.('role') === 'button') all.push(n); for (const c of [...(n.shadowRoot?.children ?? []), ...n.children]) go(c) })($('game'));
      const b = all.find(b => which.test(b.textContent.trim())); if (b) b.click(); return !!b;
    };
    let tapped = -1e4;
    const on = down => e => { if (e.ctrlKey || e.metaKey || e.altKey || (typing() && e.code !== 'Escape')) return; 
      // Not straight after another one, or tapping away in a game would skip past how it ended.
      const tap = down && !e.repeat && /^(Space|Enter)$/.test(e.code), go = tap && e.timeStamp - tapped > 700; if (tap) tapped = e.timeStamp;
     
      if (go && main(/^(Keep (playing|going)|Resume|Play again|Try again|Next)/i) || f(e.code, down, e.repeat) || go && main(/^(Play|Start|Easy)\b/i)) { e.preventDefault(); e.stopPropagation() } };
    addEventListener('keydown', on(true), true); addEventListener('keyup', on(false), true);
  },
  focus(f) { addEventListener('blur', () => f(false)); addEventListener('focus', () => f(true)); document.addEventListener('visibilitychange', () => f(!document.hidden)) },
  /** The browser's own back button goes back a step in the game. */
  back(f) {
    addEventListener('popstate', () => { if (going) return; if (f()) { if (!going) history.pushState('game', '') } else host.leave() });
    addEventListener('pointerdown', () => { if (!guarded) { guarded = true; history.pushState('game', '') } }, {capture: true});
  },
  picture(n, type, b) { let s = ''; const u = new Uint8Array(b.buffer, b.byteOffset, b.byteLength); for (const x of u) s += String.fromCharCode(x); host.pictures[n] = btoa(s) },
  tell(n, s) { host.told[n] = s },
};
addEventListener('hashchange', () => { if (!going) location.reload() });
document.addEventListener('contextmenu', e => e.preventDefault());

const failed = (title, e) => { console.error(e); $('what').textContent = title; bar.replaceWith(Object.assign(document.createElement('a'), {href: home, textContent: 'Back to all the games'})) };
addEventListener('unhandledrejection', e => { if (!host.ready && !(e.reason instanceof DOMException)) failed("That didn't load. Try again in a bit", e.reason) });
// The games need a browser from the last couple of years.
const works = () => { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 95, 1, 120, 0])) && typeof WebAssembly.Tag === 'function' } catch { return false } };
/** What's been done here, with what somebody did on other computers with their account put in. The games start without that if it takes too long. */
const saved = async () => {
  if (quiet) return;
  const late = new Promise(r => setTimeout(r, 5000)), account = import(new URL('../progress.js', here)).then(p => p.load()).catch(e => console.warn('progress', String(e)));
  await Promise.race([account, late]);
};
if (!works()) failed('This game needs a newer browser', 'no WebAssembly GC');
else try {
  const [assets, fonts] = await Promise.all([load('assets.json').then(r => r.json()), load('fonts.bin').then(r => r.arrayBuffer()), saved()]);
  host.assets = assets; for (const [n, from, size] of [["black",0,53252],["bold",53252,53016],["emoji",106268,4306644],["medium",4412912,52704],["regular",4465616,52676],["signs",4518292,7720]]) host.fonts[n] = new Int8Array(fonts, from, size);
  // The programs fetch their own parts, so they're counted on the way past.
  window.fetch = (u, o) => { const n = ['skiko.wasm', 'trick-web.wasm'].find(n => String(u?.url ?? u).includes('/' + n)); return n ? load(n) : net(u, o) };
  host.running = true; await import(new URL('trick-web.mjs' + V, here));
} catch (e) { failed("That didn't load. Try again in a bit", e) }
