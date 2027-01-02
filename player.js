// A YouTube video on the page, in YouTube's own player. The music only ever comes from there: nothing of it is kept.
import { Clock } from './tiles.js';

const WHY = { 2: "That link doesn't work", 5: "This browser can't play that video", 100: "That video isn't there any more", 101: "Whoever made that video doesn't let it play on other sites. Try another one of the song", 150: "Whoever made that video doesn't let it play on other sites. Try another one of the song", 153: "YouTube won't play here. Try another browser" };
let api = null;
const ready = () => api ??= new Promise((yes, no) => {
  if (window.YT?.Player) return yes(window.YT); const s = document.createElement('script'), lost = () => { api = null; s.remove(); no(new Error("Can't reach YouTube")); };
  window.onYouTubeIframeAPIReady = () => yes(window.YT); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = lost; setTimeout(lost, 15_000); document.head.append(s);
});
/** Opens a video inside [box]. [on.state] hears 'playing', 'paused', 'ended' or 'waiting', and [on.error] what went wrong. */
export async function open(box, id, at, on) {
  const YT = await ready(), e = document.createElement('div'), clock = new Clock(); box.replaceChildren(e); let p = null, state = 'waiting';
  await new Promise((yes, no) => { p = new YT.Player(e, { videoId: id, width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, disablekb: 1, start: Math.floor(at), origin: location.origin }, events: {
    onReady: yes, onError: x => { const m = WHY[x.data] ?? "That video won't play"; no(new Error(m)); on.error?.(m); },
    onStateChange: x => { state = { 0: 'ended', 1: 'playing', 2: 'paused' }[x.data] ?? 'waiting'; on.state?.(state); },
  } }); });
  return {
    get state() { return state; }, get length() { return p.getDuration() || 0; }, get name() { return p.getVideoData?.()?.title || ''; },
    /** Where the music is right now. */
    time() { const now = performance.now() / 1000; clock.hear(p.getCurrentTime() || 0, now, state === 'playing'); return clock.time(now); },
    play(from, to) { if (from == null) p.playVideo(); else p.loadVideoById({ videoId: id, startSeconds: from, ...(to ? { endSeconds: to } : {}) }); },
    /** Plays on from somewhere else in the video. */
    seek(t) { p.seekTo(t, true); p.playVideo(); },
    pause() { p.pauseVideo(); }, close() { p.destroy(); },
  };
}
