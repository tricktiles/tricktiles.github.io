// How somebody's car is done up: the app's Ride and Garage (TurboArt.kt and Tune.kt). A ride is a list of places in COLORS, DECOR, TOPS and each of
// PARTS. The pages draw cars with it and the server checks them with it, so keep it in step with the app.
export const COLORS = ['#f0449a', '#e8323c', '#ff7a3c', '#ffb92e', '#4cc96b', '#1f9e8f', '#35b6f0', '#3a5be0', '#9b62f2', '#f4f4fa', '#33304a', '#ffb3d1'];
export const DECOR = ['Stripe', 'Racing stripes', 'Flames', 'Stars', 'Hearts', 'Checkers', 'Lightning', 'Flowers', 'Plain'];
export const TOPS = ['Nothing', 'Cat ears', 'Crown', 'Surfboard', 'Flag', 'Rubber duck', 'Lip spoiler', 'Street wing', 'Race wing', 'Roof scoop', 'Shark fin', 'Long tail'];
/** From here on they change how the air goes past. */
export const WINGS = 6;
// Top speed, pull, grip, grip on loose roads (the same, if it's left out) and how much rough ground slows it.
const t = (top = 1, pull = 1, grip = 1, loose = grip, rough = 1) => [top, pull, grip, loose, rough];
const AIR = [t(), t(), t(), t(), t(), t(), t(1.005, .98, 1.01), t(.99, 1.03, 1.03), t(.98, 1.08, 1.06), t(.99, 1.09), t(1.01, .94), t(1.025, .88, .98)];
export const PARTS = [
  ['Engine', [['Standard', t()], ['Rev-happy', t(.985, 1.18)], ['Big V8', t(1.025, .9)], ['Electric', t(.975, 1.4)], ['Twin-turbo V12', t(1.045, .8)]]],
  ['Gearbox', [['Standard', t()], ['Short', t(.98, 1.15)], ['Long', t(1.02, .88)]]],
  ['Suspension', [['Standard', t()], ['Low and stiff', t(1.01, .97, 1.03, .96, 1.2)], ['Soft', t(1, 1.05, .97, 1.01, .8)], ['Rally', t(.985, 1, .98, 1.05, .5)]]],
  ['Tires', [['Standard', t()], ['Soft slicks', t(.985, 1.06, 1.05, .94)], ['Hard', t(1.015, .97, .96)], ['Knobbly', t(.98, 1, .97, 1.07, .7)]]],
];
const SIZES = [COLORS.length, DECOR.length, TOPS.length, ...PARTS.map(([, l]) => l.length)];
/** Whatever was sent, as a ride that exists. */
export const tidyRide = r => SIZES.map((n, i) => { const v = Math.round(Number(Array.isArray(r) ? r[i] : 0)); return v >= 0 && v < n ? v : 0; });
export const tune = r => PARTS.reduce((a, [, l], i) => a.map((v, k) => v * l[r[3 + i]][1][k]), AIR[r[2]]);
/** km/h, g, and seconds from 0 to 200. */
export function stats(r) { const [top, pull] = tune(r), M = 54, K = 290 / M, end = M * top + .6 / .42; return [Math.floor(top * 290 + .5), (.42 * M * top + .6) * pull * K / 3.6 / 9.81, Math.log(end / (end - 200 / K)) / (.42 * pull)]; }

// ---- Drawing it ----
const shade = (c, k) => '#' + [1, 3, 5].map(i => Math.floor(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
function pens(c) {
  const box = (k, l, t, r, b, round = 0) => { c.fillStyle = k; c.beginPath(); c.roundRect(l, t, r - l, b - t, Math.min(round, (r - l) / 2, (b - t) / 2)); c.fill(); };
  const dot = (k, x, y, rx, ry = rx) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  const shape = (k, ...p) => { c.fillStyle = k; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
  const rod = (k, x, y, x2, y2, w) => { c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); };
  return { box, dot, shape, rod };
}
function decor(c, ride) {
  const { box, dot, shape } = pens(c), pale = [9, 11, 3].includes(ride[0]), ink = pale ? '#f0449a' : '#ffffff', heart = (k, x, y, r) => { dot(k, x - r * .45, y - r * .3, r * .55); dot(k, x + r * .45, y - r * .3, r * .55); shape(k, x - r * .95, y - r * .08, x + r * .95, y - r * .08, x, y + r); };
  const star = (k, x, y, r) => shape(k, ...Array.from({ length: 10 }, (_, i) => { const a = -1.5708 + i * .62832, q = i % 2 ? r * .45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }).flat());
  switch (DECOR[ride[1]]) {
    case 'Stripe': box(pale ? '#3a5be0' : '#ffffffe6', -.2, -1.36, .2, -.66); break;
    case 'Racing stripes': for (const x of [-.36, .1]) { box(ink, x, -1.38, x + .26, -.64); box(ink, x, -2.14, x + .26, -1.96); box(ink, x, -1.87, x + .26, -1.67); } break;
    case 'Flames': for (const [k, s] of [['#ff5a1f', 1], ['#ffd23f', .6]]) for (let i = 0; i < 6; i++) { const x = -1.5 + i * .6; shape(k, x - .3, -.64, x + .02, -.64 - (i % 2 ? .5 : .7) * s, x + .3, -.64); } break;
    case 'Stars': for (const [x, y, s] of [[-.72, -1.02, .3], [0, -1, .34], [.72, -1.02, .3]]) star(pale ? '#f0449a' : '#ffe066', x, y, s); break;
    case 'Hearts': for (const [x, r] of [[-.66, .26], [.66, .26], [0, .32]]) heart(ride[0] < 2 ? '#ffffff' : '#ff3d7f', x, -1, r); break;
    case 'Checkers': for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) box((i + j) % 2 ? '#1d1b34' : '#ffffff', -.88 + i * .22, -1.36 + j * .22, -.66 + i * .22, -1.14 + j * .22); break;
    case 'Lightning': for (const x of [-.7, 0, .7]) shape(pale ? '#3a5be0' : '#ffe066', x + .12, -1.38, x - .22, -.95, x - .02, -.95, x - .12, -.64, x + .24, -1.08, x + .03, -1.08); break;
    case 'Flowers': for (const [x, k] of [[-.72, '#ffffff'], [0, '#ffe066'], [.72, '#ffffff']]) { for (let i = 0; i < 5; i++) dot(pale && k === '#ffffff' ? '#f0449a' : k, x + Math.cos(i * 1.257) * .17, -1 + Math.sin(i * 1.257) * .17, .13); dot('#ff7a3c', x, -1, .1); }
  }
}
function topper(c, top) {
  const { box, dot, shape, rod } = pens(c);
  switch (TOPS[top]) {
    case 'Cat ears': for (const k of [-1, 1]) { shape('#33304a', k * .75, .04, k * .66, -.62, k * .2, .04); shape('#ffb3d1', k * .64, 0, k * .6, -.4, k * .35, 0); } break;
    case 'Crown': shape('#ffc530', -.5, .02, -.6, -.62, -.27, -.3, 0, -.75, .27, -.3, .6, -.62, .5, .02); for (const [x, y, k] of [[-.6, -.62, '#f0449a'], [0, -.75, '#35b6f0'], [.6, -.62, '#f0449a']]) dot(k, x, y, .1); break;
    case 'Surfboard': box('#33304a', -.7, -.12, -.6, .03); box('#33304a', .6, -.12, .7, .03); dot('#2fd6c3', 0, -.2, 1.25, .16); dot('#ffffff', 0, -.22, .95, .05); break;
    case 'Flag': rod('#e8ecf8', 0, 0, 0, -1.35, .08); shape('#ff5c7a', 0, -1.35, .5, -1.25, .95, -1.1, .5, -.95, 0, -.85); break;
    case 'Rubber duck': dot('#ffd23f', 0, -.24, .42, .27); dot('#ffd23f', 0, -.62, .25); shape('#ff8a3c', .18, -.66, .46, -.57, .18, -.5); dot('#25204a', .1, -.68, .045); break;
    // These sit on the tail, which is lower down.
    case 'Lip spoiler': box('#1d1b34', -1.5, .12, 1.5, .34, .1); box('#ff5c7a', -1.5, .28, 1.5, .36, .04); break;
    case 'Street wing': for (const k of [-1, 1]) box('#33304a', k * .95 - .08, -.3, k * .95 + .08, .5); box('#1d1b34', -1.6, -.48, 1.6, -.24, .1); box('#ffffff', -1.6, -.3, 1.6, -.24, .03); break;
    case 'Race wing': for (const k of [-1, 1]) { box('#33304a', k * .7 - .07, -.85, k * .7 + .07, .6); box('#ff5c7a', k * 1.86 - .1, -1.2, k * 1.86 + .1, -.45, .05); } box('#1d1b34', -1.85, -1.02, 1.85, -.76, .08); box('#35b6f0', -1.85, -.7, 1.85, -.58, .04); break;
    case 'Roof scoop': box('#33304a', -.62, -.42, .62, .04, .16); box('#0b0a16', -.48, -.32, .48, -.06, .1); break;
    case 'Shark fin': shape('#33304a', -.09, .5, -.06, -.85, .06, -.85, .09, .5); shape('#ffb92e', -.07, -.5, -.06, -.85, .06, -.85, .07, -.5); break;
    case 'Long tail': shape('#1d1b34', -1.7, .95, -1.35, .3, 1.35, .3, 1.7, .95); for (let k = -2; k < 3; k++) box('#55506e', k * .5 - .04, .4, k * .5 + .04, .9);
  }
}
/** A car from behind, standing at 0,0. [turn] is from -1 to 1. */
function car(c, ride, turn) {
  const { box, dot, shape } = pens(c), body = COLORS[ride[0]], dark = shade(body, .68), lean = turn * .32, a = Math.abs(turn);
  dot('#00000059', 0, -.05, 2, .3); for (const x of [-1.38, 1.38]) box('#15131f', x - .36, -.85, x + .36, 0, .14);
  // The side that shows in a turn.
  if (a > .15) { const k = turn > 0 ? -1 : 1; shape(dark, k * 1.6, -.35, k * 1.6, -1.25, k * (1.6 + .5 * a), -1.15, k * (1.6 + .5 * a), -.45); }
  box(dark, -1.72, -1.35, 1.72, -.3, .3); box(body, -1.72, -1.42, 1.72, -.62, .32);
  shape('#1c2348', -1.15 + lean, -1.35, -.82 + lean * 2, -2.02, .82 + lean * 2, -2.02, 1.15 + lean, -1.35); shape('#ffffff40', -.9 + lean, -1.42, -.68 + lean * 2, -1.94, -.2 + lean * 2, -1.94, -.5 + lean, -1.42);
  box(body, -.9 + lean * 2, -2.16, .9 + lean * 2, -1.94, .12);
  box(dark, -1.35 + lean, -1.75, -1.2 + lean, -1.3); box(dark, 1.2 + lean, -1.75, 1.35 + lean, -1.3); box(body, -1.62 + lean, -1.88, 1.62 + lean, -1.66, .1);
  decor(c, ride); c.save(); c.translate(lean * 2, -2.14); topper(c, ride[2]); c.restore();
  for (const k of [-1, 1]) box('#c22236', k * 1.25 - .34, -1.14, k * 1.25 + .34, -.84, .1); box('#fff3c4', -.42, -.6, .42, -.34, .05);
}
export const CAR_W = 5, CAR_H = 4.4;
const RES = 48, made = new Map();
/** Five pictures in a row, from hard left to hard right. */
export function sheet(ride) {
  const key = ride.slice(0, 3).join(); let b = made.get(key); if (b) return b;
  b = document.createElement('canvas'); b.width = CAR_W * RES * 5; b.height = Math.round(CAR_H * RES); const c = b.getContext('2d'); c.scale(RES, RES);
  for (let k = 0; k < 5; k++) { c.save(); c.translate((k + .5) * CAR_W, CAR_H - .4); car(c, ride, (k - 2) / 2); c.restore(); }
  if (made.size > 60) made.clear(); made.set(key, b); return b;
}
/** Draws one so its wheels are at x, y, with [s] dots to a piece of road. */
export function drawCar(g, sheet, turn, x, y, s) { const w = sheet.width / 5, k = Math.round(Math.min(1, Math.max(-1, turn)) * 2) + 2; g.drawImage(sheet, k * w, 0, w, sheet.height, x - CAR_W / 2 * s, y - (CAR_H - .4) * s, CAR_W * s, CAR_H * s); }
/** Just the car, for a list. */
export function portrait(ride, w = 62) { const c = document.createElement('canvas'), s = sheet(ride); c.width = s.width / 5; c.height = s.height; c.style.cssText = `width:${w}px;height:${w * CAR_H / CAR_W}px;flex:none`; drawCar(c.getContext('2d'), s, 0, c.width / 2, c.height - .4 * RES, RES); return c; }
