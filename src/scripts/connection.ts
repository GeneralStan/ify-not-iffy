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
/** The page's own files: how much came, and in how long. */
function pageFiles() {
  const got = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((e) => e.transferSize > 8_000);
  // Files arrive side by side, so time is counted once where they overlap.
  const spans = got.map((e) => [e.responseStart || e.startTime, e.responseEnd]).sort((a, b) => a[0] - b[0]);
  let busy = 0;
  let end = 0;
  for (const [from, to] of spans) {
    busy += Math.max(0, to - Math.max(from, end));
    end = Math.max(end, to);
  }
  const bytes = got.reduce((sum, e) => sum + e.transferSize, 0);
  return { bytes, busy };
}
export function rate(): number {
  if (clipRate) return clipRate;
  const { bytes, busy } = pageFiles();
  return busy > 200 && bytes > 60_000 ? (bytes * 8000) / busy : 0;
}
/** Enough has come, or come quickly enough, to say whether this is a very slow line. */
export const isKnown = () => !!clipRate || pageFiles().bytes > 60_000;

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

/** How long the server takes to start answering, in ms: from the clips so far, else from the page's own files. */
let clipWait = 0;
/** Whether a clip is arriving now. An answer is then also slowed by this line, so it can only lower the wait. */
export const carrying = () => open > 0;
export function waited(ms: number, alone: boolean) {
  if (alone) clipWait = clipWait ? (clipWait + ms) / 2 : ms;
  else if (ms < wait()) clipWait = ms;
}
/** A request that is still unanswered shows the wait is at least this long, up to a point: after that it is a drop. */
export function waiting(ms: number) {
  if (!carrying() && navigator.onLine && ms < 5000) clipWait = Math.max(wait(), ms);
}
export function wait(): number {
  if (clipWait) return clipWait;
  const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')] as PerformanceResourceTiming[];
  const waits = entries.filter((e) => e.transferSize > 0 && e.responseStart > e.requestStart && e.requestStart > 0).map((e) => e.responseStart - e.requestStart);
  // The quicker ones: the rest also waited behind other files on this line.
  return waits.sort((a, b) => a - b)[Math.floor(waits.length / 4)] ?? 0;
}
/** So long that asking again costs more than most clips take to arrive. */
export const isFar = () => wait() > 500;
/** An opening would come too late: the server is far, and it is being looked at already or the line is slow as well. */
export const skipOpening = (seen: boolean) => isFar() && (seen || isModest());
/** Clips (of 300 KB) this line could carry in the time one request waits for its answer. */
export const spare = () => Math.min(6, Math.round(((wait() / 1000) * (rate() || atLeast())) / 2_400_000));
/** Too little has come, too quickly, to know the speed: this is what it can't be under. */
const atLeast = () => Math.max(1_000_000, (pageFiles().bytes * 8000) / 200);
/** Clips fetched side by side: enough that a far-away server's wait isn't idle, few enough that the nearest comes first. */
export const lanes = () => Math.min(8, (isFast() ? 3 : rate() > 1_000_000 ? 2 : 1) + spare());

/** The wait before try number `tries` (1, 2, 4, 8, 15 seconds), cut short when the connection comes back. */
export function pause(tries: number): Promise<void> {
  return new Promise((resolve) => {
    const done = () => (window.clearTimeout(timer), window.removeEventListener('online', done), resolve());
    const timer = window.setTimeout(done, Math.min(1000 * 2 ** (tries - 1), 15_000) * (0.85 + Math.random() * 0.3));
    window.addEventListener('online', done);
  });
}
