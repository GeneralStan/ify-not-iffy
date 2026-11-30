/** Pictures that fail are tried again, with growing waits and as soon as the connection returns, and stay out of
    sight until they load. Works for every <img> on the site, including ones added later. */
import { pause } from './connection';

const tries = new WeakMap<HTMLImageElement, number>();
const busy = new WeakSet<HTMLImageElement>();
const loaded = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

const blurOf = (img: HTMLImageElement) => {
  const before = (img.closest('picture') ?? img).previousElementSibling;
  return before?.classList.contains('blur-up') ? before : null;
};

async function retry(img: HTMLImageElement) {
  if (busy.has(img) || !img.getAttribute('src')) return;
  busy.add(img);
  img.classList.add('is-missing');
  const n = (tries.get(img) ?? 0) + 1;
  tries.set(img, n);
  await pause(n);
  busy.delete(img);
  if (!img.isConnected && n > 8) return;
  img.loading = 'eager';
  // Setting the same address again starts a new load, <picture> sources included.
  img.src = img.getAttribute('src')!;
}

function arrived(img: HTMLImageElement) {
  img.classList.remove('is-missing');
  const blur = blurOf(img);
  if (!blur || blur.classList.contains('is-done')) return;
  img.decode().catch(() => {}).then(() => blur.classList.add('is-done'));
}

/** Resolves once the picture is there, however many tries it takes. */
export const whenLoaded = (img: HTMLImageElement) =>
  new Promise<void>((resolve) => {
    if (loaded(img)) return resolve();
    img.addEventListener('load', () => resolve(), { once: true });
  });

/** Resolves when nothing near the screen is still loading (or `cap` ms have passed): clips wait for pictures. */
export function picturesPending(): boolean {
  return [...document.images].some((img) => {
    if (img.complete) return false;
    const box = img.getBoundingClientRect();
    return box.width > 0 && box.bottom > -innerHeight * 0.5 && box.top < innerHeight * 1.5;
  });
}
export async function picturesFirst(cap = 8000, unless = () => false): Promise<void> {
  const until = performance.now() + cap;
  while (picturesPending() && !unless() && performance.now() < until) await new Promise((r) => window.setTimeout(r, 120));
}

document.addEventListener('error', (e) => e.target instanceof HTMLImageElement && void retry(e.target), true);
document.addEventListener('load', (e) => e.target instanceof HTMLImageElement && arrived(e.target), true);
const scan = () => {
  for (const img of document.images) {
    if (loaded(img)) arrived(img);
    else if (img.complete && img.currentSrc) void retry(img);
  }
};
scan();
// Anything that failed before this script was here to hear it.
window.addEventListener('load', scan);
