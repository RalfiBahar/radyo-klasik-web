import { fetchWithAuth } from "./token";

// One visit per source load. Count elapsed playback, and independently merge
// played time ranges so seeking or looping cannot manufacture a completion.
export function trackReplay(audio: HTMLAudioElement, recording: string) {
  const id = crypto.randomUUID();
  let seconds = 0;
  let last = audio.currentTime;
  let tick = performance.now();
  let sent = -1;
  let running = false;
  let ranges: number[][] = [];
  function report(force = false) {
    const elapsed = Math.floor(seconds);
    if (!force && (elapsed < 5 || (sent >= 5 && elapsed - sent < 10))) return;
    if (elapsed === sent && !force) return;
    sent = elapsed;
    const covered = Math.min(elapsed, Math.floor(ranges.reduce((n, [a,b]) => n + b - a, 0)));
    void fetchWithAuth(process.env.NEXT_PUBLIC_API_URL + "/recording/progress", {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, recording, seconds: elapsed, covered }),
    }).catch(() => { sent = -1; });
  }
  function sample() {
    const now = performance.now();
    const pos = audio.currentTime;
    const delta = pos - last;
    if (running && !audio.seeking && delta > 0 && delta <= (now - tick) / 1000 + .15) {
      seconds += delta;
      let a = last;
      let b = pos;
      ranges = ranges.filter(([x,y]) => {
        if (y < a || x > b) return true;
        a = Math.min(a, x); b = Math.max(b, y);
        return false;
      });
      ranges.push([a,b]);
    }
    tick = now;
    last = pos;
    report();
  }
  function playing() { tick = performance.now(); last = audio.currentTime; running = true; }
  function suspend() { sample(); running = false; report(true); }
  function flush() { sample(); report(true); }
  function seeking() { running = false; }
  function seeked() { if (!audio.paused) playing(); }
  const handlers = { playing, timeupdate: sample, seeking, seeked, pause: suspend, ended: suspend };
  for (const [event, handler] of Object.entries(handlers)) audio.addEventListener(event, handler);
  window.addEventListener("pagehide", flush);
  report(true);
  return () => {
    suspend();
    for (const [event, handler] of Object.entries(handlers)) audio.removeEventListener(event, handler);
    window.removeEventListener("pagehide", flush);
  };
}
