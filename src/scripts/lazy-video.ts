/**
 * Case-study and project-card clips: download and play only while they are on screen, and pause
 * when they leave. One IntersectionObserver per root — the sheet scroller when the clip lives in
 * a case study overlay, otherwise the viewport (Home cards, or a page with no sheet).
 *
 * Safari (macOS and iOS, where every browser is WebKit) drops the WebM source: the MP4 is listed
 * first and is the one that actually plays there.
 */

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const webkit =
  /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent);

const observers = new Map<Element | 'viewport', IntersectionObserver>();

const rootKey = (root?: Element | null): Element | 'viewport' => root ?? 'viewport';

function observerFor(root?: Element | null): IntersectionObserver | null {
  if (!('IntersectionObserver' in window)) return null;
  const key = rootKey(root);
  let observer = observers.get(key);
  if (observer) return observer;
  // No rootMargin: only clips that actually intersect the scroller or viewport should play, so a
  // phone is not asked to decode several 1080p videos at once.
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting && !reduced.matches) {
          video.preload = 'auto';
          video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      }
    },
    { root: root ?? undefined, threshold: 0 },
  );
  observers.set(key, observer);
  return observer;
}

function bindOne(video: HTMLVideoElement, root?: Element | null) {
  if (video.dataset.bound !== undefined) return;
  if (webkit) video.querySelector('source[type="video/webm"]')?.remove();
  video.dataset.bound = '';
  const observer = observerFor(root);
  if (!observer) {
    video.preload = 'auto';
    if (!reduced.matches) video.play().catch(() => undefined);
    return;
  }
  observer.observe(video);
}

/** Bind every unbound `[data-lazy-video]` in `scope`. Clips inside `[data-sheet-scroll]` use that
    scroller as the observer root; everything else uses the viewport. */
export function bindLazyVideos(scope: ParentNode = document): void {
  scope.querySelectorAll<HTMLVideoElement>('video[data-lazy-video]:not([data-bound])').forEach((video) => {
    bindOne(video, video.closest('[data-sheet-scroll]'));
  });
}

/** Drop observers for a sheet scroller (or the viewport) when the sheet closes or its contents
    are about to be replaced, so a phone can release those decoders. */
export function disconnectLazyVideos(root?: Element | null): void {
  const key = rootKey(root);
  const observer = observers.get(key);
  if (!observer) return;
  observer.disconnect();
  observers.delete(key);
}
