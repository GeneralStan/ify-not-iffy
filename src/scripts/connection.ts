/** What the visitor's connection is like, and waiting it out. */
interface Info extends EventTarget {
  saveData?: boolean;
  effectiveType?: string;
}
const info = (navigator as Navigator & { connection?: Info }).connection;

/** Bits per second, from everything fetched so far; 0 until enough has arrived to tell. Safari has no other way. */
let clipRate = 0;
let open = 0;
let since = 0;
let busyMs = 0;
let busyBytes = 0;
/** Clips arrive side by side, so they are measured together, and only while bytes are coming: neither sharing the
    line nor a far-away server's wait makes it look slow. Call when a clip's first byte is here; the result takes
    each piece's size, and nothing when it ends. */
export function meter() {
  if (!open++) since = performance.now();
  return (bytes = -1) => {
    const now = performance.now();
    busyMs += now - since;
    since = now;
    if (bytes >= 0) busyBytes += bytes;
    else open--;
    if (busyMs < 200 || busyBytes < 60_000) return;
    const seen = (busyBytes * 8000) / busyMs;
    clipRate = clipRate ? (clipRate + seen) / 2 : seen;
    busyMs = busyBytes = 0;
  };
}
export function rate(): number {
  if (clipRate) return clipRate;
  const got = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((e) => e.transferSize > 8_000);
  if (!got.length) return 0;
  // Files arrive side by side, so time is counted once where they overlap.
  const spans = got.map((e) => [e.responseStart || e.startTime, e.responseEnd]).sort((a, b) => a[0] - b[0]);
  let busy = 0;
  let end = 0;
  for (const [from, to] of spans) {
    busy += Math.max(0, to - Math.max(from, end));
    end = Math.max(end, to);
  }
  const bytes = got.reduce((sum, e) => sum + e.transferSize, 0);
  return busy > 200 && bytes > 60_000 ? (bytes * 8000) / busy : 0;
}

/** Data saver on, 2G, or under 150 kbps: pictures only, and a clip plays when asked for. */
export function isSlow(): boolean {
  if (info?.saveData || /2g/.test(info?.effectiveType ?? '')) return true;
  const bps = rate();
  return bps > 0 && bps < 150_000;
}

/** Fast enough that fetching two clips at once doesn't hold up the one on screen. */
export const isFast = () => rate() > 4_000_000;
/** So slow that a computer should get the phone's smaller clips. */
export const isModest = () => !!info?.saveData || (rate() > 0 && rate() < 2_500_000);
/** Clips fetched side by side: enough that a far-away server's wait isn't idle, few enough that the nearest comes first. */
export const lanes = () => (isFast() ? 3 : rate() > 1_000_000 ? 2 : 1);

/** The wait before try number `tries` (1, 2, 4, 8, 15 seconds), cut short when the connection comes back. */
export function pause(tries: number): Promise<void> {
  return new Promise((resolve) => {
    const done = () => (window.clearTimeout(timer), window.removeEventListener('online', done), resolve());
    const timer = window.setTimeout(done, Math.min(1000 * 2 ** (tries - 1), 15_000) * (0.85 + Math.random() * 0.3));
    window.addEventListener('online', done);
  });
}
