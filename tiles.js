// The working-out behind Trick Tiles with YouTube songs: links, beats, tiles and points. Nothing here touches the page. Times are in seconds into the video.
export const LANES = 4, LEAST = 8, STEADY = 16, LONGEST = 40, SHORTEST = 10;
/** Each speed: its name, how many seconds a tile takes to come down, and how many tiles tall the place to tap them in is. */
export const SPEEDS = [['Easy', 2.2, 5], ['Normal', 1.7, 3], ['Hard', 1.3, 2]];
const round = t => Math.round(t * 100) / 100;

/** The video a link is for, and where it starts, or null. */
export function link(text) {
  let u; try { u = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : 'https://' + text.trim()); } catch { return null; }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, ''), [, first, second] = u.pathname.split('/');
  const id = host === 'youtu.be' ? first : host === 'youtube.com' || host === 'youtube-nocookie.com' ? first === 'watch' ? u.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(first) ? second : null : null;
  if (!/^[\w-]{11}$/.test(id ?? '')) return null;
  const [, h, m, s] = (u.searchParams.get('t') ?? u.searchParams.get('start') ?? '').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) ?? [];
  return { id, at: (h | 0) * 3600 + (m | 0) * 60 + (s | 0) };
}

/** The beat somebody's taps are on, {start, gap}, or null while they're too few or too uneven. Missed beats are fine. */
export function beat(taps) {
  if (taps.length < LEAST) return null;
  const gaps = taps.slice(1).map((t, i) => t - taps[i]), middle = [...gaps].sort((a, b) => a - b)[gaps.length >> 1]; let k = 0;
  const at = [0, ...gaps.map(g => k += Math.max(1, Math.round(g / middle)))], n = taps.length, mk = at.reduce((a, b) => a + b) / n, mt = taps.reduce((a, b) => a + b) / n;
  const gap = at.reduce((s, x, i) => s + (x - mk) * (taps[i] - mt), 0) / at.reduce((s, x) => s + (x - mk) ** 2, 0), start = mt - gap * mk;
  const off = Math.sqrt(at.reduce((s, x, i) => s + (start + gap * x - taps[i]) ** 2, 0) / n);
  return off < gap * .13 ? { start, gap } : null;
}

/** Every beat up to [to]: the steady ones carry on to the end, and uneven ones stay where they were tapped. */
export function beats(taps, to) {
  const b = beat(taps); if (!b || taps.length < STEADY) return taps.filter((t, i) => t < to && (!i || t - taps[i - 1] > .12)).map(round);
  // Most songs have a whole number of beats a minute. When the taps are that close to one, it's a better guess than the taps, and less far off by the end.
  const minute = 60 / b.gap, whole = Math.round(minute), gap = Math.abs(minute - whole) < .35 && taps.length < 60 ? 60 / whole : b.gap, middle = (taps.length - 1) / 2, start = b.start + middle * (b.gap - gap);
  return Array.from({ length: Math.max(0, Math.floor((to - .2 - start) / gap) + 1) }, (_, i) => round(start + i * gap));
}

/** The tiles for some beats: [time, lane] each. They're made once and kept. Neighbors are never in the same lane. */
export function tiles(times, random = Math.random) { let last = -1; return times.map(t => { let l = Math.floor(random() * (last < 0 ? LANES : LANES - 1)); if (last >= 0 && l >= last) l++; last = l; return [t, l]; }); }
/** The same tiles at another speed: every other one, or with more in between. Ones made by listening say which speed they start at. */
export function paced(all, speed) {
  if (all[0]?.length === 3) return all.filter(n => n[2] <= speed);
  if (speed === 0) return all.filter((_, i) => i % 2 === 0); if (speed === 1) return all;
  return all.flatMap(([t, l], i) => { const next = all[i + 1]; return !next || next[0] - t < .3 || next[0] - t > 1.5 ? [[t, l]] : [[t, l], [round((t + next[0]) / 2), [0, 1, 2, 3].filter(x => x !== l && x !== next[1])[i % 2]]]; });
}

/** One go at a song. Right on the beat is worth 100, and anywhere else it may be tapped is worth 50. */
export class Round {
  constructor(all) { this.all = all.map(([t, lane]) => ({ t, lane, got: null })); this.score = this.run = this.best = 0; /* How many seconds ahead a tile may be tapped. */ this.early = .17; }
  /** A tap in a lane: what it was worth, or 0 when there's nothing there, which costs nothing. */
  tap(lane, t) {
    const n = this.all.find(n => n.got === null && n.lane === lane && n.t - t < this.early && t - n.t < .17); if (!n) return 0;
    n.got = Math.abs(n.t - t) < .08 ? 100 : 50; n.when = t; this.score += n.got; this.best = Math.max(this.best, ++this.run); return n.got;
  }
  /** Lets go of the ones that went by. */
  pass(t) { for (const n of this.all) if (n.got === null && n.t < t - .17) { n.got = 0; this.run = 0; } }
  get stars() { return stars(this.score, this.all.length); }
}
export const stars = (score, tiles) => [.5, .7, .9].filter(x => tiles && score >= tiles * 100 * x).length;

/** The player only says now and then where the video is. This keeps time in between, and waits when the video does. */
export class Clock {
  constructor() { this.seen = null; this.off = 0; this.moving = false; this.last = 0; }
  /** The player says it's at [video]. [now] is this computer's time. */
  hear(video, now, playing) {
    if (!playing) { this.moving = false; this.last = video; this.seen = null; return; }
    if (video === this.seen) return;
    const off = video - now; this.off = this.moving && Math.abs(off - this.off) < .25 ? this.off + (off - this.off) * .12 : off; this.seen = video; this.at = now; this.moving = true;
  }
  time(now) { return this.moving ? this.last = Math.min(now, this.at + .8) + this.off : this.last; }
}
