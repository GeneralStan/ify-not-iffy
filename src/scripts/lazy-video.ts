/**
 * Case-study and project-card clips: download and play only while they are on screen, and pause
 * when they leave. One IntersectionObserver per root — the sheet scroller when the clip lives in
 * a case study overlay, otherwise the viewport (Home cards, or a page with no sheet).
 *
 * Safari (macOS and iOS, where every browser is WebKit) drops the WebM source: the MP4 is listed
 * first and is the one that actually plays there. After removing a <source>, load() is called so
 * the element reselects the remaining MP4 — removing a source after parse does not reselect.
 *
 * If autoplay is blocked (Low Power Mode, Reduce Motion, or a rejected play()), a tap-to-play
 * button sits over the poster. A tap starts playback; if the observer later pauses the clip
 * off-screen, coming back on screen tries to resume and shows the button again if that is blocked.
 */

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const webkit =
  /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent);

const observers = new Map<Element | 'viewport', IntersectionObserver>();

/** Clips the visitor asked to play (tap on the button). Survives an off-screen pause so they resume. */
const requested = new WeakSet<HTMLVideoElement>();

const rootKey = (root?: Element | null): Element | 'viewport' => root ?? 'viewport';

function playButton(video: HTMLVideoElement): HTMLButtonElement | null {
  const wrap = video.closest('.lazy-video-wrap');
  return wrap?.querySelector('.lazy-video-play') ?? null;
}

function showPlayButton(video: HTMLVideoElement) {
  const button = playButton(video);
  if (button) button.hidden = false;
}

function hidePlayButton(video: HTMLVideoElement) {
  const button = playButton(video);
  if (button) button.hidden = true;
}

function decorate(video: HTMLVideoElement) {
  if (video.parentElement?.classList.contains('lazy-video-wrap')) return;

  const wrap = document.createElement('div');
  wrap.className = 'lazy-video-wrap';
  video.replaceWith(wrap);
  wrap.append(video);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'lazy-video-play';
  button.setAttribute('aria-label', 'Play video');
  button.hidden = true;
  button.innerHTML =
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 5.14v13.72L19.5 12 8 5.14z"/></svg>';
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    requested.add(video);
    void tryPlay(video);
  });
  wrap.append(button);

  // Pause a playing clip with a tap, then show the button again. Cards are links, so a tap
  // there still opens the case study instead of toggling playback.
  if (!video.closest('a')) {
    video.addEventListener('click', (event) => {
      if (video.paused) return;
      event.preventDefault();
      event.stopPropagation();
      requested.delete(video);
      video.pause();
      showPlayButton(video);
    });
  }
}

/** Prefer the MP4 on WebKit, and force the element to reselect after the WebM source is dropped. */
function preferMp4OnWebKit(video: HTMLVideoElement) {
  // iOS always uses WebKit (Safari, Chrome/CriOS, Firefox/FxiOS). The check leaves those UAs
  // in so the WebM is dropped — iOS cannot decode it, and a stale WebM selection would stall.
  if (!webkit) return;
  const webm = video.querySelector('source[type="video/webm"]');
  if (!webm) return;
  webm.remove();
  video.load();
}

function tryPlay(video: HTMLVideoElement): Promise<void> {
  video.playsInline = true;
  video.preload = 'auto';
  // preload=none (and dropping the WebM source) can leave currentSrc empty. play() then
  // fails on some WebKit builds unless load() reruns resource selection first.
  if (!video.currentSrc) video.load();
  return video
    .play()
    .then(() => {
      hidePlayButton(video);
    })
    .catch(() => {
      showPlayButton(video);
    });
}

function onVisibility(video: HTMLVideoElement, visible: boolean) {
  if (!visible) {
    video.pause();
    return;
  }
  // Reduce Motion skips autoplay until the visitor taps. After a tap, resume when the clip
  // comes back on screen; if the phone still blocks play(), the button returns.
  if (requested.has(video) || !reduced.matches) {
    void tryPlay(video);
  } else {
    showPlayButton(video);
  }
}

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
        onVisibility(entry.target as HTMLVideoElement, entry.isIntersecting);
      }
    },
    { root: root ?? undefined, threshold: 0 },
  );
  observers.set(key, observer);
  return observer;
}

function bindOne(video: HTMLVideoElement, root?: Element | null) {
  if (video.dataset.bound !== undefined) return;
  preferMp4OnWebKit(video);
  decorate(video);
  video.playsInline = true;
  video.dataset.bound = '';
  const observer = observerFor(root);
  if (!observer) {
    onVisibility(video, true);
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
