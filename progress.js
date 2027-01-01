// Keeps how far somebody is in the games for one with their account, so it's there on every computer they log in on. Without an account it stays in this browser. Needs app/save.js.
import { keep } from './common.js';
import { api, count, mine } from './account.js';
import { played } from './games.js';
import { fit, merge, tidy } from './merge.js';

/** The most the server keeps for one person, in letters (BIGGEST in server/accounts.js). */
const MOST = 600_000;
/** What's on the server, which version of it that is, and what both had when they were last the same. */
let theirs = null, n = 0, base = null, busy = null;
const mark = text => { base = text; keep.put('synced', { who: mine().name, base }); };

/** The first games on this page kept their bests in another way. They go where the app's games look for them, once. Times count as an hour less what they took. */
function bringOver() {
  const old = keep.get('solo'); if (!old) return;
  const times = { mines: 'mines', 'mines-1': 'mines-medium', 'mines-2': 'mines-hard', fifteen: 'fifteen-small', 'fifteen-1': 'fifteen', 'fifteen-2': 'fifteen-big' };
  for (const [k, v] of Object.entries(old)) {
    if (k === 'extra') continue;
    const id = times[k] ?? { 'extra-level': 'extra', 'turf-1': 'turf-hard' }[k] ?? k, best = times[k] ? 3600 - v : k === 'extra-level' ? v - 1 : v, at = `arcade/best-${id}`;
    if (best > Number(trickSave.get(at)?.slice(2) ?? 0)) trickSave.set(at, 'i\t' + Math.round(best));
  }
  keep.put('solo', null);
}

/** Before the games start: gets what was done elsewhere, and puts it together with what's here. */
export async function load() {
  await trickSave.ready; bringOver(); count(() => played(location.hash.slice(1)));
  if (!mine()) return;
  const [c, r] = await api('my/saved'); if (c !== 200) return;
  const last = keep.get('synced'), here = tidy(trickSave.export()); n = r.n; theirs = r.data;
  // What's here from somebody else's account isn't theirs.
  const all = last && last.who !== mine().name ? tidy(theirs) : merge(last?.base, here, theirs);
  if (all !== here) await trickSave.import(all);
  // Until it's sent, the last thing both had is what the server has.
  mark(tidy(theirs)); trickSave.onChange = () => { clearTimeout(later); later = setTimeout(save, 3000); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  await save();
}
let later = 0;
/** Sends what's new, one at a time. */
export const save = () => busy ??= news().catch(() => { /* The next change tries again. */ }).finally(() => { busy = null; });
async function news() { const here = tidy(trickSave.export()); if (base !== null && mine() && here !== base) await send(here); }
async function send(here) {
  // Another computer may get in first. Then that goes in with this one, and it's tried again.
  for (let i = 0; i < 4; i++) {
    const data = fit(merge(base, here, theirs), MOST), [c, r] = await api('my/save', { n, data }); if (c !== 200) return;
    n = r.n; if (!r.late) { theirs = data; return mark(here); } theirs = r.data;
  }
}
