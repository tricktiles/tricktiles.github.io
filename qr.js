// Draws a QR code for a short link (up to 106 letters), as rows of true and false.
const DATA = [19, 34, 55, 80, 108], FIX = [7, 10, 15, 20, 26];
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 285; }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;

export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], v = DATA.findIndex(n => bytes.length <= n - 2) + 1; if (!v) throw new Error('Too long for a code');
  // The words: what kind it is, how long, the text, then padding.
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map(b => b.toString(2).padStart(8, '0')).join('') + '0000';
  const data = bits.match(/.{8}/g).map(b => parseInt(b, 2)); for (let i = 0; data.length < DATA[v - 1]; i++) data.push(i % 2 ? 17 : 236);
  // The spare words that let a camera fix smudges.
  let gen = [1]; for (let i = 0; i < FIX[v - 1]; i++) { const next = Array(gen.length + 1).fill(0); gen.forEach((g, k) => { next[k] ^= g; next[k + 1] ^= mul(g, EXP[i]); }); gen = next; }
  const rest = [...data, ...Array(FIX[v - 1]).fill(0)]; for (let i = 0; i < data.length; i++) { const f = rest[i]; if (f) gen.forEach((g, k) => rest[i + k] ^= mul(g, f)); }
  const stream = [...data, ...rest.slice(data.length)].map(b => b.toString(2).padStart(8, '0')).join('');

  const n = 17 + v * 4, m = Array.from({ length: n }, () => Array(n).fill(null)), set = (x, y, on) => { if (x >= 0 && y >= 0 && x < n && y < n) m[y][x] = on; };
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  if (v > 1) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(n - 7 + x, n - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 8; i < n - 8; i++) { m[6][i] = i % 2 === 0; m[i][6] = i % 2 === 0; }
  const format = mask => {
    let r = (1 << 3 | mask) << 10; for (let i = 14; i >= 10; i--) if (r >> i & 1) r ^= 0b10100110111 << i - 10;
    const f = ((1 << 3 | mask) << 10 | r) ^ 0b101010000010010, on = i => !!(f >> i & 1);
    for (let i = 0; i < 6; i++) { m[i][8] = on(i); m[8][5 - i] = on(9 + i); } m[7][8] = on(6); m[8][8] = on(7); m[8][7] = on(8);
    for (let i = 0; i < 8; i++) m[8][n - 1 - i] = on(i); for (let i = 8; i < 15; i++) m[n - 15 + i][8] = on(i); m[n - 8][8] = true;
  };
  format(0);
  const free = []; for (let x = n - 1, up = true; x > 0; x -= 2, up = !up) { if (x === 6) x--; for (let i = 0; i < n; i++) for (const c of [x, x - 1]) { const y = up ? n - 1 - i : i; if (m[y][c] === null) free.push([c, y]); } }
  const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((y >> 1) + (x / 3 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  // The mask that leaves the fewest long runs and solid squares is easiest to read.
  const ugly = () => { let s = 0; for (let a = 0; a < n; a++) for (const get of [i => m[a][i], i => m[i][a]]) { let run = 1; for (let i = 1; i <= n; i++) if (i < n && get(i) === get(i - 1)) run++; else { if (run >= 5) s += run - 2; run = 1; } } for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; const dark = m.flat().filter(Boolean).length / n / n; return s + Math.floor(Math.abs(dark - .5) * 20) * 10; };
  let best = null;
  MASKS.forEach((mask, k) => { free.forEach(([x, y], i) => m[y][x] = (stream[i] === '1') !== (mask(x, y) === 0)); format(k); const s = ugly(); if (!best || s < best.s) best = { s, m: m.map(r => [...r]) }; });
  return best.m;
}
/** The code as an SVG, with the white edge cameras need. */
export function qrPicture(text) {
  const m = qr(text), n = m.length + 8, NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', `0 0 ${n} ${n}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'QR code to join this room'); s.setAttribute('shape-rendering', 'crispEdges'); s.style.cssText = 'background:#fff;border-radius:18px;display:block;width:100%';
  p.setAttribute('d', m.flatMap((r, y) => r.map((on, x) => on ? `M${x + 4} ${y + 4}h1v1h-1z` : '')).join('')); p.setAttribute('fill', '#1b1055'); s.append(p); return s;
}
