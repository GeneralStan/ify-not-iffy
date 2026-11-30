/** Clips for the Playground on any connection. A clip is fetched whole before it plays, so it never stalls half way;
    one at a time, nearest to the screen first, after the pictures. A dropped download carries on from where it
    stopped, and a finished one is kept on the device. docs/slow-connections.md. */
import { carrying, isFar, isFast, isKnown, isModest, isSlow, lanes, meter, pause, rate, spare, wait, waited, waiting } from './connection';
import { picturesFirst, picturesPending } from './pictures';
import type { Encodings } from '../lib/media';

export interface Files {
  full: Encodings;
  phone?: Encodings;
}

const STORE = 'ify-clips-1';
const KEEP = 60; // clips kept on the device; the oldest go first
const PHONE = window.matchMedia('(max-width: 767px)');
const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent);

/* ----- Which encoding ----- */
const can = (type: string) => document.createElement('video').canPlayType(type) === 'probably';
async function decodes(contentType: string, width: number, height: number) {
  try {
    return await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType, width, height, bitrate: 900_000, framerate: 60 } });
  } catch {
    return null;
  }
}
const AV1 = 'video/mp4; codecs="av01.0.08M.08"';
const HEVC = 'video/mp4; codecs="hvc1.1.6.L123.B0"';
let order: Promise<(keyof Encodings)[]> | undefined;
/** Smallest first, of what this device plays smoothly: AV1 in hardware, or in software on a computer or
    unless the connection is fast; HEVC on Apple devices; else H.264, which everything plays. */
const ranked = () =>
  (order ??= (async () => {
    const list: (keyof Encodings)[] = [];
    if (can(AV1)) {
      const d = await decodes(AV1, PHONE.matches ? 720 : 1280, PHONE.matches ? 1280 : 720);
      if (d?.supported && d.smooth && (d.powerEfficient || !PHONE.matches || !isFast())) list.push('av1');
    }
    if (webkit && can(HEVC)) list.push('hevc');
    list.push('h264', 'vp9');
    return list;
  })());

async function addresses(files: Files): Promise<string[]> {
  const kinds = await ranked();
  const list = (set: Encodings) => kinds.map((kind) => set[kind]).filter((url): url is string => !!url);
  const full = list(files.full);
  const small = files.phone ? list(files.phone) : [];
  const first = PHONE.matches || isModest() ? [...small, ...full] : full;
  // One that is on the device already goes first, whatever the connection is like today.
  const here = await onDevice([...first, ...(isFast() ? [] : small)]);
  return here ? [here, ...first.filter((url) => url !== here)] : first;
}

/* ----- Fetching, with resume ----- */
interface Part {
  bytes: Uint8Array<ArrayBuffer>[];
  got: number;
}
const parts = new Map<string, Part>();
const done = new Map<string, Blob>();
let silent = false; // storage didn't answer once: not asked again on this page
const store = () => ('caches' in window ? caches.open(STORE).catch(() => null) : Promise.resolve(null));
/** The copy on this device. Storage can be broken, full or never answer: then it's as if there were none. */
async function stored(url: string): Promise<Blob | undefined> {
  const look = async () => {
    const blob = await (await (await store())?.match(url))?.blob();
    // Listed but unreadable (the browser cleared the space) would play nothing.
    return blob?.size && (await blob.slice(-1).arrayBuffer()).byteLength ? blob : undefined;
  };
  if (silent) return undefined;
  let timer = 0;
  const tooLong = new Promise<undefined>((resolve) => {
    timer = window.setTimeout(() => ((silent = true), resolve(undefined)), 1500);
  });
  return Promise.race([look().catch(() => undefined), tooLong]).finally(() => window.clearTimeout(timer));
}
async function onDevice(urls: string[]): Promise<string | undefined> {
  const ready = urls.find((url) => done.has(url));
  if (ready || silent) return ready;
  const look = async () => {
    const box = await store();
    for (const url of urls) if (await box?.match(url)) return url;
    return undefined;
  };
  let timer = 0;
  const tooLong = new Promise<undefined>((resolve) => (timer = window.setTimeout(() => ((silent = true), resolve(undefined)), 1500)));
  return Promise.race([look().catch(() => undefined), tooLong]).finally(() => window.clearTimeout(timer));
}
/** A clip that arrived but won't play isn't kept. */
async function forget(url: string) {
  done.delete(url);
  await (await store())?.delete(url).catch(() => false);
}

async function keep(url: string, blob: Blob) {
  const box = silent ? null : await store();
  if (!box) return;
  try {
    await box.put(url, new Response(blob, { headers: { 'Content-Type': blob.type } }));
    const all = await box.keys();
    const bare = new URL(url, location.href).pathname;
    for (const [i, request] of all.entries()) {
      const at = new URL(request.url);
      // Out go older versions of the same clip, and the oldest clips past the limit.
      if ((at.pathname === bare && request.url !== new URL(url, location.href).href) || i < all.length - KEEP) await box.delete(request);
    }
  } catch {
    /* No room: it plays all the same. */
  }
}

class Gone extends Error {}

async function download(url: string, stop: AbortSignal, near: Element, job: Job): Promise<Blob> {
  const ready = done.get(url);
  if (ready) return ready;
  const kept = await stored(url);
  if (kept) {
    done.set(url, kept);
    return kept;
  }
  for (let tries = 0; ; ) {
    if (stop.aborted) throw stop.reason;
    const part = parts.get(url) ?? { bytes: [], got: 0 };
    parts.set(url, part);
    const line = new AbortController();
    const cut = () => line.abort();
    stop.addEventListener('abort', cut);
    let quiet = window.setTimeout(cut, 20_000);
    const before = part.got;
    let count: ReturnType<typeof meter> | undefined;
    const asked = performance.now();
    const alone = !carrying();
    // A long silence is a far-away server: more can be asked for meanwhile.
    const hush = window.setInterval(() => (waiting(performance.now() - asked), widen(), void pump()), 600);
    try {
      const response = await fetch(url, { headers: part.got ? { Range: `bytes=${part.got}-` } : {}, signal: line.signal, // On screen it goes ahead of pictures further down the page, which browsers fetch early; else after them.
        priority: distance(near) || picturesPending() ? 'low' : 'high' });
      window.clearInterval(hush);
      waited(performance.now() - asked, alone && !carrying());
      widen();
      if (response.status === 404 || response.status === 403) throw new Gone();
      if (response.status === 416) throw ((part.bytes = []), (part.got = 0), new Error('range'));
      if (!response.ok || !response.body) throw new Error(String(response.status));
      if (response.status === 200 && part.got) (part.bytes = []), (part.got = 0);
      const total = response.status === 206 ? Number(response.headers.get('Content-Range')?.split('/')[1]) : Number(response.headers.get('Content-Length'));
      const reader = response.body.getReader();
      count = meter();
      job.left = () => (total || 600_000) - part.got;
      for (;;) {
        const { value, done: end } = await reader.read();
        if (end) break;
        part.bytes.push(value as Uint8Array<ArrayBuffer>);
        part.got += value.length;
        count(value.length);
        window.clearTimeout(quiet);
        quiet = window.setTimeout(cut, 20_000);
      }
      if (total && part.got < total) throw new Error('short');
      const blob = new Blob(part.bytes, { type: url.includes('.webm') ? 'video/webm' : 'video/mp4' });
      parts.delete(url);
      done.set(url, blob);
      void keep(url, blob);
      return blob;
    } catch (error) {
      if (stop.aborted || error instanceof Gone) throw error;
      // Getting somewhere between drops starts the waits over.
      tries = part.got > before ? 1 : tries + 1;
      await pause(tries);
    } finally {
      count?.();
      job.left = undefined;
      window.clearInterval(hush);
      window.clearTimeout(quiet);
      stop.removeEventListener('abort', cut);
    }
  }
}

/* ----- One at a time, nearest first ----- */
interface Job {
  near: Element;
  late: number; // 1: after everything else that is as near (a loop, after the openings)
  files: Files;
  stop: AbortController | null;
  resolve: (blob: Blob) => void;
  reject: (error: unknown) => void;
  bad: Set<string>; // addresses that are gone or won't play here
  url?: string; // the one being fetched; kept if it's put off, so what has arrived counts
  began?: number;
  cuts?: number;
  left?: () => number; // bytes still to come, once it is arriving
}
const jobs: Job[] = [];
const running = new Set<Job>();

function distance(el: Element): number {
  const box = el.getBoundingClientRect();
  if (!box.width) return 1e9;
  const gap = Math.max(0, box.top - innerHeight, -box.bottom);
  return gap;
}
/** How far its middle is from the middle of the screen: what is being looked at comes first. */
const rank = (job: Job) => {
  const box = job.near.getBoundingClientRect();
  return box.width ? Math.abs(box.top + box.height / 2 - innerHeight / 2) + job.late * 8 : 1e9;
};

/** Putting a download off means asking again later. With a long wait that's only for one that isn't on screen, and has
    either just been asked for (once) or would hold the line for much longer than the wait. */
const putOff = (job: Job) => {
  if (isFar()) {
    const fresh = performance.now() - (job.began ?? 0) < 400 && !job.cuts;
    const long = job.left && (job.left() * 8000) / (rate() || 1_000_000) > wait() * 3;
    if (!distance(job.near) || !(fresh || long)) return;
    job.cuts = (job.cuts ?? 0) + 1;
  }
  job.stop?.abort('later');
};
/** Pictures go first, unless waiting for answers leaves the line idle: then both are asked for at once. */
const turn = () => picturesFirst(8000, () => isKnown() && (spare() > 0 || (isFar() && rate() > 600_000)));

let pumping = false;
async function pump() {
  if (pumping) return;
  pumping = true;
  // Pictures near the screen go ahead of a clip already on its way, unless there is room for both.
  if (!isFast() && picturesPending()) for (const job of running) putOff(job);
  await turn();
  pumping = false;
  jobs.sort((a, b) => rank(a) - rank(b));
  // What is being looked at goes ahead of a download that isn't; what that one has so far is kept.
  if (jobs[0] && distance(jobs[0].near) === 0 && !isFast())
    for (const job of running) if (rank(job) > rank(jobs[0]) + innerHeight * 0.2) putOff(job);
  while (jobs.length && running.size < lanes()) void run(jobs.shift()!);
}

async function run(job: Job) {
  running.add(job);
  job.began = performance.now();
  job.stop = new AbortController();
  const { signal } = job.stop;
  try {
    if (!job.url || job.bad.has(job.url)) job.url = (await addresses(job.files)).find((url) => !job.bad.has(url));
    if (!job.url) throw new Error('none plays here');
    job.resolve(await download(job.url, signal, job.near, job));
  } catch (error) {
    if (signal.aborted && signal.reason === 'later') jobs.push(job);
    else if (signal.aborted) job.reject(error);
    else if (error instanceof Gone) (job.bad.add(job.url!), jobs.push(job));
    else job.reject(error);
  } finally {
    running.delete(job);
    void pump();
  }
}

const urlsOf = new WeakMap<HTMLVideoElement, string>();
const filesOf = (video: HTMLVideoElement): Files => JSON.parse(video.dataset.files!);

/** Fetch a clip and have it ready to start. The promise settles only when it is (or when there is nothing to play).
    Calling it again while it loads is harmless: the same promise comes back. */
const wanted = new WeakMap<HTMLVideoElement, { ready: Promise<void>; job: Job }>();
export function load(video: HTMLVideoElement, late = 0): Promise<void> {
  const already = wanted.get(video);
  if (already) return already.ready;
  let job!: Job;
  let tried!: Job;
  const unplayable = new Set<string>();
  const attempt = (): Promise<void> =>
    new Promise<Blob>((resolve, reject) => {
      job = { near: video.closest('[data-play-tile]') ?? video, late, files: filesOf(video), stop: null, resolve, reject, bad: unplayable };
      const entry = wanted.get(video);
      if (entry) entry.job = job;
      tried = job;
      jobs.push(job);
      void pump();
    }).then(
      (blob) =>
        new Promise<void>((resolve, reject) => {
          release(video);
          const url = URL.createObjectURL(blob);
          urlsOf.set(video, url);
          const ok = () => (clear(), resolve());
          // This device can't play it after all: the next encoding.
          const bad = () => {
            clear();
            if (tried.url) unplayable.add(tried.url), void forget(tried.url);
            resolve(attempt());
          };
          const timer = window.setTimeout(ok, 4000); // iOS may hold back 'canplay' until play() is called
          const clear = () => (window.clearTimeout(timer), video.removeEventListener('canplay', ok), video.removeEventListener('error', bad));
          video.addEventListener('canplay', ok);
          video.addEventListener('error', bad);
          video.preload = 'auto';
          video.src = url;
          video.load();
        }),
    );
  const ready = attempt();
  wanted.set(video, { ready, job });
  return ready;
}

/** Give up on a clip that hasn't arrived (what did arrive is kept for another time). */
export function cancel(video: HTMLVideoElement) {
  const entry = wanted.get(video);
  if (!entry) return;
  wanted.delete(video);
  entry.ready.catch(() => {});
  const i = jobs.indexOf(entry.job);
  if (i >= 0) jobs.splice(i, 1);
  entry.job.stop?.abort('cancel');
  entry.job.reject(new Error('cancelled'));
}

/** Empty a video and give its decoder and memory back. */
export function release(video: HTMLVideoElement) {
  const url = urlsOf.get(video);
  if (!url) return;
  urlsOf.delete(video);
  video.removeAttribute('src');
  video.load();
  URL.revokeObjectURL(url);
}

/** Once the video has painted a frame, so nothing flashes. */
export const painted = (video: HTMLVideoElement) =>
  new Promise<void>((resolve) => {
    if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(() => resolve());
    window.setTimeout(resolve, 500);
  });

/* ----- When to start ----- */
const upcoming = new Map<Element, () => void>();
let reach = 1; // screens ahead
let watcher: IntersectionObserver | undefined;
const watch = () => {
  watcher?.disconnect();
  watcher = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const go = upcoming.get(e.target);
        upcoming.delete(e.target);
        watcher!.unobserve(e.target);
        go?.();
      }),
    { rootMargin: `${reach * 100}% 0px` },
  );
  upcoming.forEach((_, el) => watcher!.observe(el));
};
/** A long wait for every answer: look three screens ahead instead of one. */
function widen() {
  if (reach === 3 || !isFar() || spare() < 2) return;
  reach = 3;
  if (watcher) watch();
}
/** Call `go` once, when the element is close enough that its clips should be on their way. */
export function whenNear(el: Element, go: () => void) {
  upcoming.set(el, go);
  widen();
  if (watcher) watcher.observe(el);
  else watch();
}

/* ----- Slow mode: a tile's clips wait for a tap ----- */
const asked = new WeakMap<Element, { go: (() => void)[]; on: boolean }>();
/** Start now, or put a play button on the tile if the connection is too slow (or data saver is on). */
export async function startOrAsk(el: Element, go: () => void) {
  await turn();
  const tile = el.closest('[data-play-tile]');
  if (!tile || !isSlow()) return go();
  let ask = asked.get(tile);
  if (ask) return ask.on ? go() : void ask.go.push(go);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'play-ask text-label-md';
  button.innerHTML = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 1.6v8.8a.6.6 0 0 0 .92.5l6.9-4.4a.6.6 0 0 0 0-1L3.92 1.1A.6.6 0 0 0 3 1.6Z" fill="currentColor"/></svg><span>Play animation</span>';
  ask = { go: [go], on: false };
  asked.set(tile, ask);
  // role="img" would hide the button from screen readers.
  if (tile.getAttribute('role') === 'img') tile.setAttribute('role', 'group');
  button.addEventListener('click', () => {
    button.disabled = true;
    button.querySelector('span')!.textContent = 'Loading…';
    ask!.on = true;
    ask!.go.splice(0).forEach((run) => run());
    const video = [...tile.querySelectorAll('video')];
    const over = () => button.remove();
    video.forEach((v) => v.addEventListener('playing', over, { once: true }));
  });
  tile.append(button);
}
document.addEventListener('visibilitychange', () => !document.hidden && void pump());
// What is on screen changes as the visitor scrolls, and the queue with it.
let scrolled = 0;
window.addEventListener('scroll', () => {
  if (scrolled || !(jobs.length || running.size)) return;
  scrolled = window.setTimeout(() => ((scrolled = 0), void pump()), 250);
}, { passive: true });
