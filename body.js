// The people in the yoga poses: the same shapes, movement and drawing as the app's Yoga.kt and YogaArt.kt.
const { hypot, atan2, cos, sin, min, max, sqrt, PI } = Math, rad = d => d * PI / 180;
const P = (x, y) => ({ x, y }), mix = (a, b, u) => a + (b - a) * u, mixP = (a, b, u) => P(mix(a.x, b.x, u), mix(a.y, b.y, u)), half = (a, b) => mixP(a, b, .5);
const STAY = 1.1, GO = 1.2;

export class Body {
  constructor(hip, shoulder, mid, head, width, arms, legs, facing) {
    Object.assign(this, { hip, shoulder, mid, head, width, arms, legs, facing }); const all = [hip, shoulder, mid, head, ...arms.flat(), ...legs.flat()];
    this.left = min(...all.map(p => p.x - 4), head.x - 7); this.right = max(...all.map(p => p.x + 4), head.x + 7); this.top = max(...all.map(p => p.y + 4), head.y + 7);
  }
  back(u) { const a = (1 - u) ** 2, b = 2 * u * (1 - u), c = u * u; return P(a * this.hip.x + b * this.mid.x + c * this.shoulder.x, a * this.hip.y + b * this.mid.y + c * this.shoulder.y); }
  /** Part way to another body, for poses that move. */
  toward(o, u) { const all = (a, b) => a.map((l, i) => l.map((p, k) => mixP(p, b[i][k], u))); return new Body(mixP(this.hip, o.hip, u), mixP(this.shoulder, o.shoulder, u), mixP(this.mid, o.mid, u), mixP(this.head, o.head, u), this.width, all(this.arms, o.arms), all(this.legs, o.legs), this.facing); }
  /** Part way to another shape the way a body would go: limbs swing round their joints, and hands and feet on the floor stay there. */
  swing(o, u) {
    const turn = (a0, a1, b0, b1, from) => { const p = atan2(a1.y - a0.y, a1.x - a0.x); let gap = atan2(b1.y - b0.y, b1.x - b0.x) - p; if (gap > PI) gap -= 2 * PI; else if (gap < -PI) gap += 2 * PI; const r = mix(hypot(a1.x - a0.x, a1.y - a0.y), hypot(b1.x - b0.x, b1.y - b0.y), u), at = p + gap * u; return P(from.x + r * cos(at), from.y + r * sin(at)); };
    const hip = mixP(this.hip, o.hip, u), shoulder = turn(this.hip, this.shoulder, o.hip, o.shoulder, hip), bend = b => { const h = half(b.hip, b.shoulder); return P(b.mid.x - h.x, b.mid.y - h.y); }, m = half(hip, shoulder), bow = mixP(bend(this), bend(o), u);
    const far = (a, b) => hypot(b.x - a.x, b.y - a.y);
    const limb = (a, b, ra, rb, r) => {
      const root = P(r.x + mix(a[0].x - ra.x, b[0].x - rb.x, u), r.y + mix(a[0].y - ra.y, b[0].y - rb.y, u)); let joint = turn(a[0], a[1], b[0], b[1], root), end = turn(a[1], a[2], b[1], b[2], joint);
      if (far(a[2], b[2]) < 7 && max(a[2].y, b[2].y) < 9) {
        end = mixP(a[2], b[2], u); const p = mix(far(a[0], a[1]), far(b[0], b[1]), u), q = mix(far(a[1], a[2]), far(b[1], b[2]), u), dx = end.x - root.x, dy = end.y - root.y, d = max(.1, hypot(dx, dy)), along = min(p, max(-p, (d * d + p * p - q * q) / (2 * d)));
        // How far the joint sticks out to one side of the straight line. If it changes side, it passes through straight.
        const out = l => ((l[2].x - l[0].x) * (l[1].y - l[0].y) - (l[2].y - l[0].y) * (l[1].x - l[0].x)) / max(.1, far(l[0], l[2])), from = out(a), to = out(b), off = from * to < 0 ? mix(from, to, u) : sqrt(max(0, p * p - along * along)) * (from + to >= 0 ? 1 : -1);
        joint = P(root.x + dx / d * along - dy / d * off, root.y + dy / d * along + dx / d * off);
      }
      return a.length > 3 ? [root, joint, end, turn(a[2], a[3], b[2], b[3], end)] : [root, joint, end];
    };
    const b = new Body(hip, shoulder, P(m.x + bow.x, m.y + bow.y), turn(this.shoulder, this.head, o.shoulder, o.head, shoulder), mix(this.width, o.width, u), this.arms.map((a, i) => limb(a, o.arms[i], this.shoulder, o.shoulder, shoulder)), this.legs.map((l, i) => limb(l, o.legs[i], this.hip, o.hip, hip)), o.facing);
    // Nobody goes through the floor on the way.
    const low = b => min(...b.arms.flat().map(p => p.y), ...b.legs.flatMap(l => l.slice(0, 3)).map(p => p.y), b.hip.y, b.shoulder.y), sunk = min(mix(low(this), low(o), u), min(low(this), low(o)) + 1) - low(b);
    if (sunk <= 0) return b; const up = p => P(p.x, p.y + sunk); return new Body(up(b.hip), up(b.shoulder), up(b.mid), up(b.head), b.width, b.arms.map(l => l.map(up)), b.legs.map(l => l.map(up)), b.facing);
  }
  /** Reads a "fig" line; see the top of yoga.txt. */
  static read(line) {
    let s = P(0, 0), h = s, bow = 0, head = 0, sw = 0, hw = 0; const a = [], l = [];
    for (const t of line.trim().split(' ')) {
      const key = t.startsWith('bow') ? 'bow' : t.startsWith('head') ? 'head' : t[0], v = t.slice(key.length).split(',').map(Number); if (v.some(Number.isNaN)) throw new Error('Not a shape: ' + line);
      if (key === 's') s = P(...v); else if (key === 'h') h = P(...v); else if (key === 'w') [sw, hw] = v; else if (key === 'bow') bow = v[0]; else if (key === 'head') head = v[0]; else if ('aA'.includes(key)) a.push([key === 'A', v]); else if ('lL'.includes(key)) l.push([key === 'L', v]); else throw new Error('Not a shape: ' + line);
    }
    const long = hypot(s.x - h.x, s.y - h.y), nx = -(s.y - h.y) / long, ny = (s.x - h.x) / long, turn = (deg, r, from) => P(from.x + r * cos(rad(deg)), from.y + r * sin(rad(deg)));
    const limb = (root, part, given, v) => {
      if (given) return [root, P(v[0], v[1]), P(v[2], v[3])]; const dx = v[0] - root.x, dy = v[1] - root.y, d = hypot(dx, dy);
      if (d >= part * 2) return [root, P(root.x + dx / d * part, root.y + dy / d * part), P(root.x + dx / d * part * 2, root.y + dy / d * part * 2)];
      const out = sqrt(part * part - d * d / 4), bends = [1, -1].map(k => P(root.x + dx / 2 - dy / d * out * k, root.y + dy / 2 + dx / d * out * k)).sort((p, q) => p.x - q.x);
      return [root, v[2] > 0 === part > 16 ? bends[1] : bends[0], P(v[0], v[1])];
    };
    const arms = a.map(([given, v], i) => { const k = i ? -sw : sw; return limb(P(s.x + nx * k, s.y + ny * k), 14, given, v); }), legs = l.map(([given, v], i) => { const k = i ? -hw : hw, b = limb(P(h.x + nx * k, h.y + ny * k), 19, given, v); return [...b, turn(v.at(-1), 5, b[2])]; });
    return new Body(h, s, P((s.x + h.x) / 2 + nx * bow * 2, (s.y + h.y) / 2 + ny * bow * 2), turn(head, 11.5, s), sw, arms, legs, sw > 0);
  }
}

/** Every pose, from yoga.txt, with the ways into them from yoga-ways.txt. */
export function readPoses(text, ways) {
  const poses = text.split(/\n\s*\n/).map(b => b.trim().split('\n').filter(l => l.trim() && !l.startsWith('#'))).filter(b => b.length).map(b => {
    const of = {}; for (const l of b.slice(1)) { const i = l.indexOf(' '); (of[i < 0 ? l : l.slice(0, i)] ??= []).push(i < 0 ? '' : l.slice(i + 1)); }
    const [sets, amount, count, each, sides] = of.time[0].split(' ');
    return { id: b[0], name: of.name[0], level: +of.level[0], sets: +sets, amount: +amount, count, each: +each, sides: +sides, works: of.works[0].split(', '), how: of.how[0], feel: of.feel[0], care: of.care[0], figs: of.fig.map(Body.read), wall: of.wall ? +of.wall[0] : null, blocks: of.blocks ? of.blocks[0].split(' ').map(Number) : [], top: 'top' in of, way: [] };
  });
  const lines = ways.split('\n').filter(l => l.trim() && !l.startsWith('#')), shapes = Object.fromEntries(poses.map(p => [p.id, p.figs[0]])), byId = Object.fromEntries(poses.map(p => [p.id, p])); let at = null;
  for (const l of lines) if (l.startsWith('fig ')) { const [, name, ...rest] = l.split(' '); shapes[name] = Body.read(rest.join(' ')); }
  for (const l of lines) if (l.startsWith('way ')) at = byId[l.slice(4)]; else if (!l.startsWith('fig ')) {
    const w = l.split(' '), n = w[0] === '.' || shapes[w[0]] ? 1 : w.findIndex(t => !/^(bow|head|[shwalAL])-?[0-9].*/.test(t));
    at.way.push({ body: w[0] === '.' ? shapes[at.id] : shapes[w[0]] ?? Body.read(w.slice(0, n).join(' ')), say: w.slice(n).join(' ') });
  }
  return poses;
}
/** How long showing the way into a pose takes, and where the body is [t] seconds in, with the move it's on. */
export const lesson = p => p.way.length * (STAY + GO) - GO;
export function learn(p, t) { const i = min(p.way.length - 1, max(0, Math.floor(t / (STAY + GO)))), u = min(1, max(0, (t - i * (STAY + GO) - STAY) / GO)); return i === p.way.length - 1 || u <= 0 ? [p.way[i].body, i] : [p.way[i].body.swing(p.way[i + 1].body, u * u * (3 - 2 * u)), i + 1]; }
/** The body while doing the pose, for ones that move back and forth. */
export const holding = (p, t) => p.figs.length > 1 ? p.figs[0].toward(p.figs[1], (1 - cos(t * 2 * PI / max(3, p.each))) / 2) : p.figs[0];

/** Skin, the same further away, and hair. Each pose always has the same person, as in the app (YogaArt.kt). */
const PEOPLE = [['#c68e5f', '#a4764f', '#2b1d22'], ['#ffd7aa', '#d4b28d', '#7a452b'], ['#edb98f', '#c59a77', '#3a2430'], ['#a66e45', '#8a5b39', '#2b1d22'], ['#8a5638', '#73472e', '#1f171c']];
/** Draws someone. [all] is every shape that has to fit, [glow] lights up what the pose works, and [flip] shows the other side. */
export function figure(canvas, p, b, { glow = 0, flip = false, all = p.figs } = {}) {
  const r = canvas.getBoundingClientRect(), k = min(3, devicePixelRatio || 1), W = r.width || 120, H = r.height || 90, g = canvas.getContext('2d'); if (canvas.width !== Math.round(W * k) || canvas.height !== Math.round(H * k)) { canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
  let left = min(...all.map(f => f.left)); if (p.wall != null) left = min(left, p.wall - 4); const right = max(...all.map(f => f.right)), top = max(...all.map(f => f.top)), low = p.top ? min(...all.flatMap(f => [...f.arms, ...f.legs].flat().map(q => q.y))) - 4 : -3;
  const s = min(W / (right - left + 6), H / (top - low + 4), min(W, H) / 66), floor = p.top ? H / 2 + (top + low) / 2 * s : min((H + (top + low) * s * .75) / 2 + (top - low) * s * .12, H + low * s - 2);
  const at = q => P(W / 2 + (q.x - (left + right) / 2) * s * (flip ? -1 : 1), floor - q.y * s), line = (a, z, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(z.x, z.y); g.stroke(); }, bone = (a, z, w, c) => line(at(a), at(z), w * s, c), circle = (q, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); }, box = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  if (!p.top) line(P(W * .04, floor + 1.5 * s), P(W * .96, floor + 1.5 * s), 1.2 * s, '#ffffff66'); else { const q = at(P(flip ? right + 2 : left - 2, 61)); box(q.x, q.y, (right - left + 4) * s, 42 * s, 6 * s, '#ffffff26'); }
  if (p.wall != null) line(at(P(p.wall, 0)), at(P(p.wall, top)), 2 * s, '#ffffff66'); for (const x of p.blocks) { const q = at(P(x, 8)); box(q.x - 5 * s, q.y, 10 * s, 8 * s, 1.5 * s, '#ffc547'); }
  const [SKIN, SHADE, HAIR] = PEOPLE[[...p.id].reduce((n, c) => n + c.charCodeAt(0), p.id.length) % PEOPLE.length], SHIRT = '#ff6fa8', TIGHTS = '#35c6d8', away = !b.facing, leg = (l, c, foot) => { bone(l[2], l[3], 4, foot); bone(l[0], l[1], 7.8, c); bone(l[1], l[2], 6.4, c); }, arm = (a, c) => { bone(a[0], a[1], 5.6, c); bone(a[1], a[2], 4.8, c); };
  leg(b.legs[1], away ? '#2391a6' : TIGHTS, away ? SHADE : SKIN); arm(b.arms[1], away ? SHADE : SKIN); leg(b.legs[0], TIGHTS, SKIN); bone(b.shoulder, b.head, 4.5, SKIN);
  let last = b.hip; for (let i = 1; i <= 14; i++) { const u = i / 14, q = b.back(u); bone(last, q, 11 + max(0, b.width - 3) * u, u < .2 ? TIGHTS : SHIRT); last = q; }
  const h = at(b.head), n = at(P(2 * b.head.x - b.shoulder.x, 2 * b.head.y - b.shoulder.y)), nl = hypot(n.x - h.x, n.y - h.y), nx = (n.x - h.x) / nl, ny = (n.y - h.y) / nl; circle(h, 7.2 * s, HAIR); circle(P(h.x + nx * 8.5 * s, h.y + ny * 8.5 * s), 3.2 * s, HAIR); circle(P(h.x - nx * 1.2 * s, h.y - ny * 1.2 * s), 5.9 * s, SKIN); arm(b.arms[0], SKIN);
  if (glow > 0) for (const q of spots(p, b).map(at)) { const c = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, 9 * s); c.addColorStop(0, `rgba(255,59,59,${.85 * glow})`); c.addColorStop(1, 'rgba(255,59,59,0)'); circle(q, 9 * s, c); }
}
function spots(p, b) {
  return p.works.flatMap(w => /back|spine/.test(w) || w === 'posture' || w === 'twist' ? [b.back(w.includes('lower') ? .25 : w.includes('upper') ? .8 : .5)] : w.includes('core') || w === 'obliques' || w === 'sides' ? [b.back(.38)] : w === 'chest' || w === 'front body' ? [b.back(.78)] : w === 'shoulders' ? b.arms.map(a => a[0]) : w === 'arms' ? b.arms.map(a => half(a[0], a[1])) : ['hips', 'glutes', 'hip flexors'].includes(w) ? [b.hip] : ['legs', 'quads', 'hamstrings', 'inner thighs'].includes(w) ? b.legs.map(l => half(l[0], l[1])) : w === 'ankles' || w === 'balance' ? [[...b.legs].sort((x, y) => x[2].y - y[2].y)[0][2]] : []);
}

// ---- Practices: a list of steps, each a pose with sets and an amount ----
export const step = (p, sets = p.sets, amount = p.amount) => ({ p, sets, amount });
export const amountText = s => { const one = { sec: 'second', reps: 'rep', breaths: 'breath' }[s.p.count], many = { sec: 'seconds', reps: 'reps', breaths: 'breaths' }[s.p.count]; return (s.sets > 1 ? s.sets + ' × ' : '') + (s.p.count === 'sec' && s.amount >= 60 && s.amount % 60 === 0 ? s.amount / 60 + ' min' : `${s.amount} ${s.amount === 1 ? one : many}`) + (s.p.sides === 2 ? ' each side' : ''); };
export const more = (p, from, up) => min(p.count === 'sec' ? 600 : 30, max(p.count === 'sec' ? 5 : 1, from + (p.count !== 'sec' ? 1 : from > 60 || from === 60 && up ? 15 : 5) * (up ? 1 : -1)));
/** The stretches of a practice on the clock. */
export const phases = steps => steps.flatMap((s, i) => [{ kind: 'ready', i, set: 0, side: 0, seconds: 8 }, ...Array.from({ length: s.sets }, (_, set) => [...(set ? [{ kind: 'rest', i, set, side: 0, seconds: 10 }] : []), ...Array.from({ length: s.p.sides }, (_, side) => [...(side ? [{ kind: 'switch', i, set, side, seconds: 5 }] : []), { kind: 'hold', i, set, side, seconds: s.amount * s.p.each }]).flat()]).flat()]);
export const length = steps => phases(steps).reduce((n, p) => n + p.seconds, 0);
/** About [minutes] long: a warm-up, a mix that gets harder, then a wind-down that uses what's left. */
export function suggest(minutes, poses, hardest, random = Math.random) {
  const by = id => poses.find(p => p.id === id), CALM = ['childs-pose', 'supine-twist', 'legs-up-wall', 'happy-baby'], calm = CALM.filter(by), warm = step(by('cat-cow')), end = step(by(calm[Math.floor(random() * calm.length)])), rest = by('corpse'), main = [], total = extra => length([warm, ...main, ...extra, end, step(rest, 1, 30)]);
  for (const p of poses.filter(p => p.level <= hardest).map(p => [random(), p]).sort((a, b) => a[0] - b[0]).map(a => a[1])) if (!CALM.includes(p.id) && p.id !== 'cat-cow' && p.id !== 'corpse' && total([step(p)]) <= minutes * 60) main.push(step(p));
  main.sort((a, b) => a.p.level - b.p.level); return [warm, ...main, end, step(rest, 1, Math.floor(min(180, max(30, 30 + minutes * 60 - total([]))) / 5) * 5)];
}
