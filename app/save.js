// What people have done in the app's games, kept in this browser's localStorage under names starting "app-".
// It works by itself, without the games, so another page can load it to read or swap someone's progress:
//   const text = trickSave.export(); trickSave.import(text); trickSave.onChange = () => …
// The text is the same as progress.txt in the app's own progress file: one value to a line, with tabs between which group, the key, its kind and the value.
window.trickSave = (() => {
  const P = 'app-', GROUPS = ['arcade', 'wallet', 'wellbeing', 'workout', 'gifts', 'books'], FORMAT = 1;
  const quote = s => s.replace(/[\\\n\r\t\u0001]/g, c => ({'\\': '\\\\', '\n': '\\n', '\r': '\\r', '\t': '\\t', '\u0001': '\\s'})[c]);
  const plain = s => s.replace(/\\(.)/g, (_, c) => ({n: '\n', r: '\r', t: '\t', s: '\u0001'})[c] ?? c);
  // With storage blocked or full the game still runs, and forgets everything when the page is closed.
  const memory = new Map(); let blocked = false;
  const store = (() => { try { const s = localStorage, k = P + 'try'; s.setItem(k, '1'); s.removeItem(k); return s } catch { blocked = true; return null } })();
  if (store) for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k.startsWith(P) && k.includes('/')) memory.set(k.slice(P.length), store.getItem(k)) }
  let later = 0, hearing = true;
  const changed = () => { if (!hearing) return; clearTimeout(later); later = setTimeout(() => { later = 0; try { api.onChange?.() } catch (e) { console.error(e) } }, 400) };

  const api = {
    onChange: null, get blocked() { return blocked },
    get: k => memory.get(k) ?? null,
    set(k, v) { if (v == null) memory.delete(k); else memory.set(k, v); try { v == null ? store?.removeItem(P + k) : store?.setItem(P + k, v) } catch { blocked = true } changed() },
    keys: of => [...memory.keys()].filter(k => k.startsWith(of)).map(k => k.slice(of.length)),
    export() {
      const line = (g, k, kind, v) => `${g}\t${quote(k)}\t${kind}\t${v}\n`;
      let out = line('about', 'format', 'i', FORMAT) + line('about', 'savedAt', 'l', Date.now()) + line('about', 'version', 'l', 0);
      for (const g of GROUPS) for (const k of api.keys(g + '/').sort()) { const v = memory.get(g + '/' + k), kind = v[0], x = v.slice(2); out += line(g, k, kind, kind === 's' ? quote(x) : kind === 'S' ? x.split('\u0001').sort().map(quote).join('\u0001') : x) }
      return out;
    },
    /** Swaps everything for what's in the text. Games that are open have to start again after, so this reloads the page if one is. Before that it only swaps them. */
    import(text) {
      const values = []; let known = false;
      for (const l of text.split('\n')) {
        const p = l.split('\t'); if (p.length !== 4) continue; const k = plain(p[1]);
        if (p[0] === 'about') { known = true; if (k === 'format' && +p[3] > FORMAT) throw new Error("That's from a newer version") }
        else if (GROUPS.includes(p[0]) && 'ilfbsS'.includes(p[2])) values.push([p[0] + '/' + k, p[2] + '\t' + (p[2] === 's' ? plain(p[3]) : p[2] === 'S' ? p[3].split('\u0001').map(plain).join('\u0001') : p[3])]);
      }
      if (!known) throw new Error("That isn't Trick Tiles progress");
      hearing = false;
      try {
        for (const k of [...memory.keys()]) api.set(k, null); for (const [k, v] of values) api.set(k, v);
      } finally { hearing = true }
      if (window.trickHost?.running) location.reload();
    },
  };
  return api;
})();
