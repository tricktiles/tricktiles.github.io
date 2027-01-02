// Finds the notes in a song by listening to this tab while it plays. The browser asks first. Sound is only measured as it goes by: none of it is kept.
import { paced } from './tiles.js';
const SIZE = 1024, HOP = 512, BANDS = 24, LOW = 60, HIGH = 9000;

/** Whether this browser can hear its own tab. Only Chrome, Edge and the like can, on a computer. */
export const canHear = () => !!navigator.mediaDevices?.getDisplayMedia && !!navigator.userAgentData?.brands.some(b => b.brand === 'Chromium') && !navigator.userAgentData.mobile;

/** How loud each band is in the last [SIZE] samples, from low to high. */
function bands(x, rate) {
  const re = new Float32Array(SIZE), im = new Float32Array(SIZE), bits = Math.log2(SIZE);
  for (let i = 0; i < SIZE; i++) { let j = 0; for (let b = 0; b < bits; b++) j |= (i >> b & 1) << bits - 1 - b; re[j] = x[i] * (.5 - .5 * Math.cos(2 * Math.PI * i / SIZE)); }
  for (let n = 2; n <= SIZE; n *= 2) for (let k = 0; k < n / 2; k++) { const c = Math.cos(2 * Math.PI * k / n), s = -Math.sin(2 * Math.PI * k / n); for (let i = k; i < SIZE; i += n) { const j = i + n / 2, a = re[j] * c - im[j] * s, b = re[j] * s + im[j] * c; re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b; } }
  const out = new Float32Array(BANDS); for (let i = 1; i < SIZE / 2; i++) { const f = i * rate / SIZE; if (f >= LOW && f < HIGH) out[Math.floor(Math.log(f / LOW) / Math.log(HIGH / LOW) * BANDS)] += Math.hypot(re[i], im[i]); }
  return out.map(v => Math.log1p(v));
}
/** Takes sound a hop at a time, and notes how much got louder each time, and how high it was. */
export class Ear {
  constructor(rate) { this.rate = rate; this.x = new Float32Array(SIZE); this.was = null; this.frames = []; this.loudest = 0; this.skip(); }
  /** [t] is where the song is at the end of this hop. */
  hear(hop, t) {
    this.x.copyWithin(0, HOP); this.x.set(hop, HOP); for (const v of hop) this.loudest = Math.max(this.loudest, Math.abs(v));
    const now = bands(this.x, this.rate); let up = 0, high = 0; if (this.settle) this.settle--; else for (let i = 0; i < BANDS; i++) { const d = Math.max(0, now[i] - this.was[i]); up += d; high += d * i; }
    this.was = now; this.frames.push({ t: t - HOP / this.rate, up, high: up ? high / up : 0 });
  }
  /** After a gap, what comes next isn't a note just for being different. */
  skip() { this.settle = 3; }
}

/** The tiles for what an ear heard: [time, lane, speed] each. The strongest notes are there at every speed, and weaker ones from a faster speed on. Low notes are on the left. */
export function notes(frames, from, to) {
  const f = frames.filter(x => x.t >= from && x.t < to - .2).sort((a, b) => a.t - b.t), found = []; let a = 0, b = 0, sum = 0;
  for (let i = 0; i < f.length; i++) {
    while (b < f.length && f[b].t < f[i].t + .6) sum += f[b++].up; while (f[a].t < f[i].t - .6) sum -= f[a++].up; const usual = sum / (b - a);
    if (f[i].up > usual * 1.6 + .8 && f.slice(Math.max(0, i - 4), i + 5).every((x, k, near) => x.up <= f[i].up)) found.push({ ...f[i], by: f[i].up - usual });
  }
  found.sort((x, y) => y.by - x.by); const kept = [];
  [.55, .3, .17].forEach((gap, speed) => { for (const n of found) if (n.speed === undefined && kept.every(k => Math.abs(k.t - n.t) >= gap)) { n.speed = speed; kept.push(n); } });
  kept.sort((x, y) => x.t - y.t); const order = kept.map(n => n.high).sort((x, y) => x - y), last = [-1, -1, -1];
  return kept.map(n => {
    let lane = Math.min(3, Math.floor(order.indexOf(n.high) / order.length * 4));
    // Never the same lane twice running, at any speed it's in.
    const taken = last.slice(n.speed); if (taken.includes(lane)) lane = [0, 1, 2, 3].filter(l => !taken.includes(l)).sort((x, y) => Math.abs(x - lane) - Math.abs(y - lane))[0]; for (let s = n.speed; s < 3; s++) last[s] = lane;
    return [Math.round(n.t * 100) / 100, lane, n.speed];
  });
}
export const enough = all => paced(all, 1).length >= 8;

/** Asks to hear this tab. Gives back {start, stop}: [start] calls for the song's time, or null while it isn't playing. */
export async function ask() {
  let stream; try { stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false }, preferCurrentTab: true, selfBrowserSurface: 'include', systemAudio: 'exclude' }); } catch { throw new Error("It can't listen without that. You can tap the beat instead"); }
  const stop = () => stream.getTracks().forEach(t => t.stop());
  if (!stream.getAudioTracks().length) { stop(); throw new Error('The sound was left out. Try again with "Also share tab audio" on'); }
  const ctx = new AudioContext(), code = URL.createObjectURL(new Blob([`registerProcessor('hop', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(${HOP}); this.n = 0; } process([x]) { if (x.length) for (let i = 0; i < x[0].length; i++) { let v = 0; for (const c of x) v += c[i] / x.length; this.b[this.n++] = v; if (this.n === ${HOP}) { this.port.postMessage([this.b.slice(), currentTime + i / sampleRate]); this.n = 0; } } return true; } })`], { type: 'text/javascript' }));
  await ctx.audioWorklet.addModule(code); URL.revokeObjectURL(code); await ctx.resume(); const ear = new Ear(ctx.sampleRate), node = new AudioWorkletNode(ctx, 'hop', { numberOfOutputs: 0 });
  return { ear, start(time) { node.port.onmessage = ({ data: [hop, at] }) => { const t = time(); if (t == null) ear.skip(); else ear.hear(hop, t - Math.max(0, ctx.currentTime - at)); }; ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks())).connect(node); }, stop() { node.port.onmessage = null; stop(); ctx.close(); }, ended: f => stream.getAudioTracks()[0].addEventListener('ended', f) };
}
