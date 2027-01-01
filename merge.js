// Puts two people's-worth of progress together, when the same person played on two computers. The text is what trickSave.export() gives: group, key, kind and value, with tabs between.
const read = text => new Map((text ?? '').split('\n').filter(l => l && !l.startsWith('about\t')).map(l => { const p = l.split('\t'); return [p[0] + '\t' + p[1], p.slice(2).join('\t')]; }));
const write = all => ['about\tformat\ti\t1', ...[...all].sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => k + '\t' + v)].join('\n') + '\n';
/** The same text for the same progress, however it was written. */
export const tidy = text => write(read(text));
const number = v => /^[ilf]\t/.test(v ?? '') ? Number(v.slice(2)) : null;
/** [was] is what both started from. What only one of them changed stays changed. Where both did, diamonds won on each are added up, other numbers take the higher one, and anything else is how it is here.
 * A file that's only here may have been too big to send, so it never goes. */
export function merge(was, here, there) {
  const w = read(was), h = read(here), t = read(there), all = new Map();
  for (const k of new Set([...h.keys(), ...t.keys()])) {
    const a = h.get(k), b = t.get(k), o = w.get(k); let v = b === undefined && k.startsWith('file\t') ? a : a === o ? b : b === o || a === b ? a : null;
    if (v === null) {
      const x = number(a), y = number(b);
      v = x === null || y === null ? a ?? b : a.slice(0, 2) + (k.startsWith('wallet\tdiamonds') ? Math.max(0, x + y - (number(o) ?? Math.min(x, y))) : Math.max(x, y));
    }
    if (v !== undefined) all.set(k, v);
  }
  return write(all);
}
/** Leaves out the biggest files until the rest fits in [most] letters. Those stay on this computer. */
export function fit(text, most) {
  if (text.length <= most) return text;
  const all = read(text), files = [...all].filter(([k]) => k.startsWith('file\t')).sort((a, b) => b[1].length - a[1].length); let size = text.length;
  for (const [k, v] of files) { if (size <= most) break; all.delete(k); size -= k.length + v.length + 2; }
  return write(all);
}
