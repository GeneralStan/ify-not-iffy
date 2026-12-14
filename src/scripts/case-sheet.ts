/**
 * Case study overlay. Every case study is its own page with its own address, drawn over Home:
 * - Desktop (1024+): a full-width sheet.
 * - Phones and tablets: a bottom sheet 56 from the top.
 * Opened from a card, the sheet opens out of the card's bounds while the card's image grows into the
 * hero and Home behind shrinks, rounds and dims (see "stage" and "Sheet morph" below); otherwise it
 * slides in (desktop from the right, phones from the bottom). Close with the glass ×, Escape, a tap
 * outside the sheet, or by dragging the handle down.
 *
 * Two ways in:
 * - From Home, tapping a card loads the case study in place: the address changes (shareable), and
 *   Back closes it (see the popstate guard in BaseLayout.astro); Forward opens it again.
 * - Opening the address directly renders Home with the overlay already there (CaseStudy.astro);
 *   it slides in on load, and closing it leaves you on Home at Selected projects.
 *
 * Motion (Emil Kowalski's drawer notes):
 * - The panel moves on one CSS transition (500ms, the Vaul curve), so a close mid-open reverses
 *   from where it is.
 * - Nothing heavy happens while it moves. The page is fetched on hover or touch, before the click;
 *   if it is not ready yet, a skeleton of the same layout slides in and the content replaces it
 *   only once the panel has stopped.
 * - The page underneath is not scroll-locked with overflow:hidden (that drops the scrollbar and
 *   reflows Home on desktop, and moves Safari's toolbar on iOS mid-slide). Instead the overlay
 *   swallows wheel and touch scrolling outside its own scroller. Home's videos and animations
 *   pause underneath, so the frosted backdrop is not re-blurred every frame.
 * - The card's image glides into the hero image box as the overlay opens, and back into the card
 *   as it closes (a fixed "ghost" copy above everything; see fly()).
 */

import { bindLazyVideos, disconnectLazyVideos } from './lazy-video';

const desktop = window.matchMedia('(min-width: 1024px)');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const DRAG_CLOSE_PX = 120;
const PANEL_MS = 500;
const PANEL_EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
/* The card-to-case-study morph (after Vlad Svirk's iOS-style sheet, Dec 14, 2026): the card's image
   grows into the hero while the sheet opens out of the card's bounds and the page behind shrinks,
   rounds and dims. One spring-like curve for all of it; closing runs it backwards. */
const MORPH_MS = 450;
const STAGE_SCALE = 0.95;
const STAGE_RADIUS = 14;
/* Reduced motion: no movement, the overlay and the dim just fade. */
const FADE_MS = 200;
const SVG_NS = 'http://www.w3.org/2000/svg';
const CLOSE_PATH =
  'M5.28 4.22a.75.75 0 0 0-1.06 1.06L6.94 8l-2.72 2.72a.75.75 0 1 0 1.06 1.06L8 9.06l2.72 2.72a.75.75 0 1 0 1.06-1.06L9.06 8l2.72-2.72a.75.75 0 0 0-1.06-1.06L8 6.94 5.28 4.22Z';

declare global {
  interface Window {
    __caseSheet?: { open: boolean; close: (fromHistory?: boolean) => void };
    /** BaseLayout.astro: focus the control for keyboard users, else the container (no ring). */
    __ifyFocus?: (control: HTMLElement | null, container?: HTMLElement | null) => void;
    __ifySkeleton?: (scope?: ParentNode) => void;
  }
}

const root = document.documentElement;
let sheet: HTMLElement | null = null;
let closing = false;
let lastFocus: HTMLElement | null = null;
let pageTitle = document.title;
let tocCleanup: (() => void) | null = null;
let ghost: Ghost | null = null;
let pausedVideos: HTMLVideoElement[] = [];

const exitMs = () => (reduced.matches ? FADE_MS : PANEL_MS);
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
const HERO_BOX = '.case-hero__media .study-media--hero';

/* Safari's top bar can't show a translucent colour, so while the overlay is open it takes the
   colour around the shrunken page (Stone/950). */
const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
const themeDefault = themeMeta?.content ?? '';

/** Analytics hooks (src/scripts/analytics.ts). Safe no-ops until PostHog loads. */
let studyOpenedAt = 0;
let studyMaxScroll = 0;
let studyScrollEl: HTMLElement | null = null;
let studyUrl = '';

const studySlug = (url: string) => {
  try {
    const parts = new URL(url, location.href).pathname.split('/').filter(Boolean);
    const work = parts.indexOf('work');
    return (work >= 0 && parts[work + 1] ? parts[work + 1] : parts.at(-1)) || '';
  } catch {
    return '';
  }
};

const scrollDepth = (el: HTMLElement | null) => {
  if (!el) return 0;
  const max = el.scrollHeight - el.clientHeight;
  if (max <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((el.scrollTop / max) * 100)));
};

const onStudyScroll = () => {
  studyMaxScroll = Math.max(studyMaxScroll, scrollDepth(studyScrollEl));
};

const stopStudyScroll = () => {
  studyScrollEl?.removeEventListener('scroll', onStudyScroll);
  studyScrollEl = null;
};

const startStudyTracking = (url: string, scroll: HTMLElement | null) => {
  stopStudyScroll();
  studyUrl = url;
  studyOpenedAt = Date.now();
  studyScrollEl = scroll;
  studyMaxScroll = scrollDepth(scroll);
  scroll?.addEventListener('scroll', onStudyScroll, { passive: true });
  window.dispatchEvent(new CustomEvent('ify:case-study-opened', { detail: { slug: studySlug(url) } }));
};

const emitStudyClosed = () => {
  if (!studyOpenedAt) return;
  onStudyScroll();
  const detail = {
    slug: studySlug(studyUrl),
    time_open_ms: Date.now() - studyOpenedAt,
    scroll_depth_percent: studyMaxScroll,
  };
  stopStudyScroll();
  studyOpenedAt = 0;
  window.dispatchEvent(new CustomEvent('ify:case-study-closed', { detail }));
};

const setTheme = (open: boolean) => themeMeta && (themeMeta.content = open ? '#0C0C05' : themeDefault);

/* ---------- Fetch ahead: on hover (desktop) or touch (phones), before the click lands ---------- */
const pages = new Map<string, Promise<Document | null>>();
const ready = new Map<string, Document>();

function load(url: string) {
  const key = new URL(url, location.href).pathname;
  let page = pages.get(key);
  if (!page) {
    page = fetch(url)
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
      .then((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        ready.set(key, doc);
        return doc;
      })
      .catch(() => {
        pages.delete(key);
        return null;
      });
    pages.set(key, page);
  }
  return page;
}

const cardLink = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLAnchorElement>('a[data-case-sheet]') : null;

document.addEventListener('pointerover', (event) => {
  const link = cardLink(event.target);
  if (link) load(link.href);
});
document.addEventListener(
  'pointerdown',
  (event) => {
    const link = cardLink(event.target);
    if (link) load(link.href);
  },
  { passive: true },
);

/** The card on Home that opens this address, if it is on the page. */
function cardFor(url: string) {
  if (!url) return undefined;
  const path = new URL(url, location.href).pathname;
  return [...document.querySelectorAll<HTMLAnchorElement>('a[data-case-sheet]')].find(
    (link) => new URL(link.href).pathname === path,
  );
}

/* ---------- The image glide between a card and the hero box ---------- */
interface Ghost {
  node: HTMLElement;
  card: HTMLElement;
}

const rectOf = (el: Element) => el.getBoundingClientRect();
const inView = (r: DOMRect) => r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;

/** A fixed copy of the card's media. Its content keeps the card's size and only scales uniformly,
    so nothing stretches while the box itself grows into the hero's shape. */
function makeGhost(card: HTMLElement, at: DOMRect, radius: string) {
  const node = document.createElement('div');
  node.className = 'case-ghost';
  node.setAttribute('aria-hidden', 'true');
  Object.assign(node.style, {
    left: `${at.left}px`,
    top: `${at.top}px`,
    width: `${at.width}px`,
    height: `${at.height}px`,
    borderRadius: radius,
  });
  const media = card.cloneNode(true) as HTMLElement;
  media.removeAttribute('data-skeleton');
  media.classList.remove('is-skeleton');
  media.classList.add('case-ghost__media');
  media.style.visibility = 'visible';
  const box = rectOf(card);
  media.style.width = `${box.width}px`;
  media.style.height = `${box.height}px`;
  node.append(media);
  document.body.append(node);
  return { node, media, box };
}

/* Where the browser window sits in its box, as shares of the box width (x, y, w). These match
   StudyMedia.astro: the work card (Case Study Card 4094:775) and the drawer hero (Figma 4192:24709);
   on phones the hero uses the card's composition. */
const CARD_WINDOW = { x: 24.5 / 572, y: 94 / 572, w: 523 / 572 };
const HERO_WINDOW_DESKTOP = { x: 125 / 1024, y: 95 / 1024, w: 774 / 1024 };
const phone = window.matchMedia('(max-width: 767px)');
const heroWindow = () => (phone.matches ? CARD_WINDOW : HERO_WINDOW_DESKTOP);
// Inside the box's 1px border, as the CSS places it (shares of the box's inner width).
const windowIn = (r: DOMRect, g: { x: number; y: number; w: number }) => {
  const inner = r.width - 2;
  return { left: 1 + inner * g.x, top: 1 + inner * g.y, width: inner * g.w };
};

/**
 * Fly a card whose media is a browser window: the box (Stone/100) morphs from one rect to the other
 * while a copy of the window moves from its spot in the first box to its spot in the second, so it
 * lands exactly where the hero's own window is (no jump when the real hero takes over). The window
 * is sized in container units, so its bar and screen scale with its width.
 */
function flyWindow(
  from: DOMRect,
  to: DOMRect,
  fromRadius: string,
  toRadius: string,
  card: HTMLElement,
  win: HTMLElement,
  opening: boolean,
) {
  const node = document.createElement('div');
  node.className = 'case-ghost case-ghost--window';
  node.setAttribute('aria-hidden', 'true');
  const copy = win.cloneNode(true) as HTMLElement;
  // A copied <video> starts blank: paint the card's current frame into a canvas instead.
  const video = win.querySelector('video');
  const copyVideo = copy.querySelector('video');
  if (video && copyVideo) {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1440;
    canvas.height = video.videoHeight || 810;
    try {
      if (video.readyState >= 2) canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    } catch {
      /* cross-origin or not ready: the poster below shows instead */
    }
    Object.assign(canvas.style, { display: 'block', width: '100%', height: 'auto' });
    if (video.readyState < 2 && video.poster) canvas.style.background = `center / cover url("${video.poster}")`;
    copyVideo.replaceWith(canvas);
  }
  copy.querySelector('.study-media__still')?.remove();
  copy.style.position = 'absolute';
  node.append(copy);
  document.body.append(node);

  const fromWin = windowIn(from, opening ? CARD_WINDOW : heroWindow());
  const toWin = windowIn(to, opening ? heroWindow() : CARD_WINDOW);
  const timing: KeyframeAnimationOptions = { duration: MORPH_MS, easing: PANEL_EASE, fill: 'forwards' };
  const box = (r: DOMRect, radius: string) => ({
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    borderRadius: radius,
  });
  const place = (w: { left: number; top: number; width: number }) => ({
    left: `${w.left}px`,
    top: `${w.top}px`,
    width: `${w.width}px`,
  });
  Object.assign(node.style, box(from, fromRadius));
  Object.assign(copy.style, place(fromWin));
  const outer = node.animate([box(from, fromRadius), box(to, toRadius)], timing);
  copy.animate([place(fromWin), place(toWin)], timing);
  const limit = new Promise((resolve) => window.setTimeout(resolve, Number(timing.duration) + 120));
  return { node, outer, landed: Promise.race([outer.finished.catch(() => undefined), limit]) };
}

/** Fly a copy of the card's media from one box to another. */
function fly(from: DOMRect, to: DOMRect, fromRadius: string, toRadius: string, card: HTMLElement, opening: boolean) {
  const win = card.querySelector<HTMLElement>('.browser-frame');
  if (win) return flyWindow(from, to, fromRadius, toRadius, card, win, opening);
  const { node, media, box } = makeGhost(card, from, fromRadius);
  const scaleAt = (r: DOMRect) => Math.min(r.width / box.width, r.height / box.height);
  const timing: KeyframeAnimationOptions = { duration: MORPH_MS, easing: PANEL_EASE, fill: 'forwards' };
  const frame = (r: DOMRect, radius: string) => ({
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    borderRadius: radius,
  });
  const outer = node.animate([frame(from, fromRadius), frame(to, toRadius)], timing);
  // A card whose still differs from its hero (M-Pesa: the phones sit differently in the 572 and
  // 1024 boxes) fades into the hero image as it flies, so it lands exactly on the real hero.
  const heroSrc = card.dataset.hero;
  if (heroSrc) {
    const hero = document.createElement('img');
    hero.className = 'case-ghost__hero';
    hero.src = heroSrc;
    hero.alt = '';
    // As the hero box shows it: whole on desktop, cropped to the card's shape on phones.
    hero.style.objectFit = phone.matches ? 'cover' : 'contain';
    node.append(hero);
    hero.animate([{ opacity: opening ? 0 : 1 }, { opacity: opening ? 1 : 0 }], timing);
  }
  media.animate(
    [
      { transform: `translate(-50%, -50%) scale(${scaleAt(from)})` },
      { transform: `translate(-50%, -50%) scale(${scaleAt(to)})` },
    ],
    timing,
  );
  // Never wait on the animation alone (a background tab may not run it).
  const limit = new Promise((resolve) => window.setTimeout(resolve, Number(timing.duration) + 120));
  return { node, outer, landed: Promise.race([outer.finished.catch(() => undefined), limit]) };
}

function dropGhost(fade = true) {
  const current = ghost;
  ghost = null;
  if (!current) return;
  current.card.style.visibility = '';
  if (!fade || reduced.matches) {
    current.node.remove();
    return;
  }
  const remove = () => current.node.remove();
  current.node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }).finished.then(remove, remove);
}

/** After landing, the copy moves into the hero box (so it scrolls with it) and stands in as the
    hero image until the real content is there. */
function parkGhost(holder: HTMLElement | null) {
  if (!ghost || !holder) return;
  ghost.node.getAnimations().forEach((animation) => animation.cancel());
  Object.assign(ghost.node.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    width: '100%',
    height: '100%',
    borderRadius: '20px',
    zIndex: '2',
  });
  holder.style.position = 'relative';
  holder.append(ghost.node);
}

/* ---------- The page behind: shrinks, rounds its corners and dims while a case study is open ----------
   Home is not wrapped in anything, so its parts (hero, main, footer and the nav's fixed pieces) each
   scale about the middle of the window, which moves them together as one page. A fixed frame of the
   same size and scale sits over them: its dim layer darkens the page and its shadow fills the space
   around the shrunken page with Stone/950, which also rounds the page's corners. Transforms and
   opacity only, so nothing on Home is laid out again (no layout shift, no hedge clipping). */
interface Stage {
  els: HTMLElement[];
  frame: HTMLElement;
  dim: HTMLElement;
  anims: Animation[];
  cx: number;
  cy: number;
  token: number;
}
let stage: Stage | null = null;
const stageMin = () => (reduced.matches ? 1 : STAGE_SCALE);
const scaleAt = (p: number) => 1 - (1 - stageMin()) * p;

/** The parts of Home to scale. A part holding fixed children (the nav) is split into its children,
    since a transform on it would pin those to it instead of the window. */
function stageParts() {
  const parts: HTMLElement[] = [];
  const hasFixed = (node: HTMLElement) =>
    [...node.querySelectorAll<HTMLElement>('*')].some((child) => getComputedStyle(child).position === 'fixed');
  const take = (node: HTMLElement) => {
    if (getComputedStyle(node).position === 'fixed' || !hasFixed(node)) parts.push(node);
    else [...node.children].forEach((child) => child instanceof HTMLElement && take(child));
  };
  document.body.querySelectorAll<HTMLElement>(':scope > :is(.hero, main, .site-footer)').forEach((node) => parts.push(node));
  document.body.querySelectorAll<HTMLElement>(':scope > .site-nav').forEach(take);
  // A part that stays out of the window even at full shrink is left alone: scaling it would cost
  // frames (the hero's hedges especially) for nothing anyone can see.
  const w = window.innerWidth;
  const h = window.innerHeight;
  const s = STAGE_SCALE;
  return parts.filter((node) => {
    const r = node.getBoundingClientRect();
    const top = h / 2 + (r.top - h / 2) * s;
    const bottom = h / 2 + (r.bottom - h / 2) * s;
    const left = w / 2 + (r.left - w / 2) * s;
    const right = w / 2 + (r.right - w / 2) * s;
    return bottom > 0 && top < h && right > 0 && left < w;
  });
}

/** Every part scales about the middle of the window. */
function stageOrigins(s: Stage) {
  s.cx = s.frame.clientWidth / 2;
  s.cy = s.frame.clientHeight / 2;
  for (const node of s.els) {
    const transform = node.style.transform;
    node.style.transform = 'none';
    const r = node.getBoundingClientRect();
    node.style.transform = transform;
    node.style.transformOrigin = s.cx - r.left + 'px ' + (s.cy - r.top) + 'px';
  }
}

function stageFrames(p: number) {
  const s = scaleAt(p);
  return {
    page: { transform: 'scale(' + s + ')' },
    frame: { transform: 'scale(' + s + ')', borderRadius: (STAGE_RADIUS * p) / s + 'px' },
    dim: { opacity: String(p) },
  };
}

/** Hold the stage at p (0 = Home as it is, 1 = shrunk and dimmed), e.g. while dragging. */
function stageApply(p: number) {
  if (!stage) return;
  stage.anims.forEach((animation) => animation.cancel());
  stage.anims = [];
  const f = stageFrames(p);
  stage.els.forEach((node) => (node.style.transform = f.page.transform));
  Object.assign(stage.frame.style, f.frame);
  stage.dim.style.opacity = f.dim.opacity;
}

const stageNow = () => (stage ? Number(getComputedStyle(stage.dim).opacity) || 0 : 0);

/** Animate the stage from wherever it is now to p. */
function stageTo(p: number, ms: number, easing = PANEL_EASE) {
  const current = stage;
  if (!current) return Promise.resolve();
  const from = stageNow();
  stageApply(from);
  const token = ++current.token;
  if (ms <= 0) {
    stageApply(p);
    return Promise.resolve();
  }
  const a = stageFrames(from);
  const b = stageFrames(p);
  const timing: KeyframeAnimationOptions = { duration: ms, easing, fill: 'forwards' };
  current.anims = [
    ...current.els.map((node) => node.animate([a.page, b.page], timing)),
    current.frame.animate([a.frame, b.frame], timing),
    current.dim.animate([a.dim, b.dim], timing),
  ];
  return Promise.race([current.anims[0].finished.catch(() => undefined), wait(ms + 120)]).then(() => {
    if (stage === current && current.token === token) stageApply(p);
  });
}

function stageStart() {
  stageEnd();
  const frame = el('div', 'case-stage', { 'aria-hidden': 'true' });
  const dim = el('span', 'case-stage__dim');
  frame.append(dim);
  document.body.append(frame);
  stage = { els: stageParts(), frame, dim, anims: [], cx: 0, cy: 0, token: 0 };
  stageOrigins(stage);
  stageApply(0);
}

function stageEnd() {
  if (!stage) return;
  stage.anims.forEach((animation) => animation.cancel());
  stage.els.forEach((node) => {
    node.style.transform = '';
    node.style.transformOrigin = '';
  });
  stage.frame.remove();
  stage = null;
}

/** Where a rect on the shrunken page will be once the page is back at full size. */
function unscaled(r: DOMRect) {
  if (!stage) return r;
  const s = scaleAt(stageNow());
  const { cx, cy } = stage;
  return new DOMRect(cx + (r.left - cx) / s, cy + (r.top - cy) / s, r.width / s, r.height / s);
}

/* ---------- Sheet morph: the panel opens out of the card's bounds and closes back into them ---------- */
const OPEN_CLIP = 'inset(-64px 0px 0px 0px round 0px)';
let morphAnims: Animation[] = [];
let reveals: Animation[] = [];

/** A clip-path that cuts the panel (resting at panel) down to r. */
const clipTo = (r: DOMRect, panel: DOMRect, radius: string) =>
  'inset(' + (r.top - panel.top) + 'px ' + (panel.right - r.right) + 'px ' + (panel.bottom - r.bottom) + 'px ' + (r.left - panel.left) + 'px round ' + radius + ')';

/** The sheet's own controls, and the content on screen under the hero image. */
function revealTargets(node: HTMLElement) {
  const scroll = node.querySelector<HTMLElement>('[data-sheet-scroll]');
  const bottom = window.innerHeight;
  const inner = scroll
    ? [...scroll.querySelectorAll<HTMLElement>('.case-rail, .case-hero__text, .case-main > :not(.case-hero), .case-skeleton__body')]
        .filter((part) => part.getBoundingClientRect().top < bottom)
        .slice(0, 6)
    : [];
  const controls = [...node.querySelectorAll<HTMLElement>('.case-sheet__close, .case-sheet__grab, .case-progress')];
  return { inner, controls };
}

/** Secondary content fades in and rises a little once the image has mostly landed. */
function revealContent(node: HTMLElement, delay: number) {
  if (reduced.matches) return;
  const { inner, controls } = revealTargets(node);
  const timing = (i: number): KeyframeAnimationOptions => ({ duration: 380, delay: delay + i * 50, easing: PANEL_EASE, fill: 'backwards' });
  reveals.push(
    ...controls.map((part) => part.animate([{ opacity: 0 }, { opacity: 1 }], timing(0))),
    ...inner.map((part, i) => part.animate([{ opacity: 0, translate: '0 16px' }, { opacity: 1, translate: '0 0' }], timing(i))),
  );
}

/** Closing: the same content goes first, quickly, so the sheet folds back into the card empty. */
function hideContent(node: HTMLElement) {
  reveals.forEach((animation) => animation.cancel());
  reveals = [];
  if (reduced.matches) return;
  const { inner, controls } = revealTargets(node);
  [...controls, ...inner].forEach((part) =>
    reveals.push(part.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' })),
  );
}

/** How far the panel has been dragged down (its inline translate). */
const dragOffset = (panel: HTMLElement) => Number.parseFloat(panel.style.translate.split(' ')[1] ?? '') || 0;

/* ---------- Drag the sheet down by its handle (desktop, phones and tablets) ---------- */
function attachDrag(panel: HTMLElement, onClose: () => void) {
  const grab = panel.querySelector<HTMLElement>('[data-sheet-grab]');
  if (!grab) return;
  let startY = 0;
  let lastY = 0;
  let lastT = 0;
  let velocity = 0;
  let dragging = false;
  let pointer: number | null = null;

  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    const dy = event.clientY - startY;
    if (!dragging) {
      if (Math.abs(dy) < 4) return;
      dragging = true;
      panel.classList.add('is-dragging');
    }
    const dt = Math.max(1, event.timeStamp - lastT);
    velocity = (event.clientY - lastY) / dt;
    lastY = event.clientY;
    lastT = event.timeStamp;
    // Down follows the finger; up (the wrong way) is damped, moving less the further you pull.
    const y = dy >= 0 ? dy : -8 * Math.log1p(-dy / 8);
    // Set the transform directly (no CSS variable), so a drag never restyles the content.
    panel.style.translate = `0 ${y}px`;
    // The page behind grows back as the sheet comes down.
    stageApply(1 - Math.max(0, y) / Math.max(1, panel.clientHeight));
  };

  const onUp = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    grab.removeEventListener('pointermove', onMove);
    if (!dragging) return;
    dragging = false;
    const dy = event.clientY - startY;
    // Transition back on, then move: a close carries on down from the finger (close() clears the
    // inline offset in the same frame the open state goes), a cancel springs back up. Clearing it
    // first made a closing sheet hop up before it fell.
    panel.classList.remove('is-dragging');
    if (dy > DRAG_CLOSE_PX || velocity > 0.6) onClose();
    else {
      panel.style.translate = '';
      void stageTo(1, PANEL_MS);
    }
  };

  grab.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (pointer !== null) return; // a second finger mid-drag is ignored
    pointer = event.pointerId;
    startY = lastY = event.clientY;
    lastT = event.timeStamp;
    velocity = 0;
    try {
      grab.setPointerCapture(event.pointerId);
    } catch {
      /* capture is a nicety */
    }
    grab.addEventListener('pointermove', onMove);
    grab.addEventListener('pointerup', onUp);
    grab.addEventListener('pointercancel', onUp);
  });
}

/* ---------- Side nav inside the overlay (desktop): current section, smooth jumps ---------- */
function bindToc(scope: HTMLElement, scroller: HTMLElement) {
  tocCleanup?.();
  const links = new Map<string, HTMLElement>();
  scope.querySelectorAll<HTMLElement>('[data-toc-link]').forEach((link) => links.set(link.dataset.tocLink!, link));
  const sections = scope.querySelectorAll<HTMLElement>('[data-toc-section]');
  if (!links.size || !sections.length) return;
  const setCurrent = (id: string) =>
    links.forEach((link, key) => (key === id ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')));
  setCurrent(sections[0].id);

  const onClick = (event: Event) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-toc-link]');
    if (!link) return;
    const target = scope.querySelector<HTMLElement>(`#${link.dataset.tocLink}`);
    if (!target) return;
    event.preventDefault();
    const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    scroller.scrollTo({ top, behavior: reduced.matches ? 'auto' : 'smooth' });
  };
  scope.addEventListener('click', onClick);

  let observer: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) setCurrent(visible[0].target.id);
      },
      { root: scroller, rootMargin: '-30% 0px -60% 0px' },
    );
    sections.forEach((section) => observer!.observe(section));
  }
  tocCleanup = () => {
    scope.removeEventListener('click', onClick);
    observer?.disconnect();
    tocCleanup = null;
  };
}

/* ---------- Overlay chrome for case studies opened from Home ---------- */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, attrs: Record<string, string> = {}) {
  const node = document.createElement(tag);
  node.className = className;
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function closeButton() {
  const button = el('button', 'overlay-close case-sheet__close', { type: 'button', 'aria-label': 'Close case study' });
  button.dataset.sheetClose = '';
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', CLOSE_PATH);
  svg.append(path);
  button.append(svg);
  return button;
}

/** Skeleton of the inner page, built from the same layout classes so its hero box sits exactly
    where the real one will (the card's image lands in it). */
function skeleton() {
  const layout = el('div', 'case-layout case-layout--loading', { role: 'status', 'aria-label': 'Loading case study' });
  const rail = el('aside', 'case-rail');
  for (let i = 0; i < 4; i++) rail.append(el('div', 'skel skel--toc'));
  const main = el('div', 'case-main');
  const hero = el('div', 'case-hero');
  const media = el('div', 'case-hero__media');
  media.append(el('div', 'study-media study-media--hero skel'));
  const text = el('div', 'case-hero__text');
  ['title', 'title-2', 'facts'].forEach((kind) => text.append(el('div', `skel skel--${kind}`)));
  hero.append(media, text);
  const body = el('div', 'case-skeleton__body');
  ['line', 'line', 'line', 'line-short'].forEach((kind) => body.append(el('div', `skel skel--${kind}`)));
  main.append(hero, body);
  layout.append(rail, main);
  return layout;
}

function chrome() {
  const node = el('div', 'case-sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Case study' });
  const backdrop = el('button', 'case-sheet__backdrop', { type: 'button', 'aria-label': 'Close case study', tabindex: '-1' });
  backdrop.dataset.sheetClose = '';
  const panel = el('div', 'case-sheet__panel');
  const grab = el('div', 'case-sheet__grab', { 'aria-hidden': 'true' });
  grab.dataset.sheetGrab = '';
  grab.append(el('span', 'case-sheet__handle'));
  const scroll = el('div', 'case-sheet__scroll', { tabindex: '-1' });
  scroll.dataset.sheetScroll = '';
  scroll.append(skeleton());
  const edge = (side: string) => {
    const node = el('span', `sheet-edge sheet-edge--${side}`, { 'aria-hidden': 'true' });
    node.append(el('span', ''), el('span', ''));
    return node;
  };
  // Reading progress (scaled by --read, which bindEdges sets).
  const progress = el('div', 'case-progress', { 'aria-hidden': 'true' });
  progress.append(el('span', ''));
  panel.append(grab, closeButton(), progress, edge('top'), edge('bottom'), scroll);
  node.append(backdrop, panel);
  return node;
}

/* ---------- Scroll edges: blur only where there is more to scroll; reading progress ---------- */
function bindEdges(panel: HTMLElement) {
  const scroller = panel.querySelector<HTMLElement>('[data-sheet-scroll]');
  if (!scroller) return () => undefined;
  let frame = 0;
  const update = () => {
    frame = 0;
    const { scrollTop, scrollHeight, clientHeight } = scroller;
    panel.classList.toggle('has-above', scrollTop > 2);
    panel.classList.toggle('has-below', scrollTop + clientHeight < scrollHeight - 2);
    // Reading progress, 0 to 1 through the case study (the bar at the top edge scales by it).
    const max = scrollHeight - clientHeight;
    panel.style.setProperty('--read', max > 0 ? Math.min(1, Math.max(0, scrollTop / max)).toFixed(4) : '0');
  };
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  scroller.addEventListener('scroll', queue, { passive: true });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(queue);
    observer.observe(scroller);
    // The content is replaced once loaded; watch whatever is inside now.
    new MutationObserver(() => {
      observer.disconnect();
      observer.observe(scroller);
      if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
      queue();
    }).observe(scroller, { childList: true });
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
  }
  update();
  return queue;
}

/* ---------- Keep Home still underneath ---------- */
function holdHome(hold: boolean, overlay: HTMLElement | null) {
  if (hold) {
    pausedVideos = [...document.querySelectorAll<HTMLVideoElement>('video')].filter(
      (video) => !video.paused && !overlay?.contains(video),
    );
    pausedVideos.forEach((video) => video.pause());
  } else {
    pausedVideos.forEach((video) => video.isConnected && video.play().catch(() => undefined));
    pausedVideos = [];
  }
}

/** Scrolling over the overlay never reaches Home: wheel and touch moves outside the sheet's own
    scroller are swallowed (the scroller itself has overscroll-behavior: contain). */
function containScroll(node: HTMLElement) {
  const outside = (event: Event) => {
    const scroller = node.querySelector('[data-sheet-scroll]');
    if (!scroller || !(event.target instanceof Node) || !scroller.contains(event.target)) event.preventDefault();
  };
  node.addEventListener('wheel', outside, { passive: false });
  node.addEventListener('touchmove', outside, { passive: false });
}

/** Resolves once the panel has finished sliding in (straight away with reduced motion). */
function settled(panel: HTMLElement) {
  return new Promise<void>((resolve) => {
    if (reduced.matches) return resolve();
    const done = () => {
      panel.removeEventListener('transitionend', onEnd);
      window.clearTimeout(timer);
      resolve();
    };
    const onEnd = (event: TransitionEvent) => event.target === panel && done();
    const timer = window.setTimeout(done, PANEL_MS + 80);
    panel.addEventListener('transitionend', onEnd);
  });
}

/** Wire an overlay (built here or rendered by the page) and bring it in. A morph passes the promise
    that settles when the sheet has opened out of the card; otherwise the panel slides in. */
function wire(node: HTMLElement, morph?: Promise<unknown>) {
  sheet = node;
  closing = false;
  root.classList.add('has-case-sheet');
  holdHome(true, node);
  setTheme(true);
  window.__caseSheet = { open: true, close };
  node.querySelectorAll<HTMLElement>('[data-sheet-close]').forEach((control) =>
    control.addEventListener('click', (event) => {
      event.preventDefault();
      close();
    }),
  );
  containScroll(node);
  const panel = node.querySelector<HTMLElement>('.case-sheet__panel')!;
  attachDrag(panel, () => close());
  bindEdges(panel);
  // The page behind shrinks and dims with the sheet (just dims, on a fade, with reduced motion).
  stageStart();
  void stageTo(1, reduced.matches ? FADE_MS : morph ? MORPH_MS : PANEL_MS);
  const opened = morph ?? settled(panel);
  requestAnimationFrame(() => requestAnimationFrame(() => node.classList.add('is-open')));
  opened.then(() => sheet === node && !closing && node.classList.add('is-settled'));
  window.__ifyFocus?.(node.querySelector<HTMLElement>('.case-sheet__close'), node.querySelector<HTMLElement>('[data-sheet-scroll]'));
  startStudyTracking(node.dataset.caseUrl ?? location.href, node.querySelector<HTMLElement>('[data-sheet-scroll]'));
  return opened;
}

function finishClose() {
  const wasStatic = sheet?.hasAttribute('data-case-static');
  const homeHref = sheet?.dataset.homeHref;
  const homeTitle = sheet?.dataset.homeTitle;
  tocCleanup?.();
  dropGhost(false);
  morphAnims.forEach((animation) => animation.cancel());
  morphAnims = [];
  reveals = [];
  sheet?.remove();
  stageEnd();
  sheet = null;
  closing = false;
  root.classList.remove('has-case-sheet');
  holdHome(false, null);
  setTheme(false);
  if (window.__caseSheet) window.__caseSheet.open = false;
  if (wasStatic) {
    // Opened by its own address: what's left is Home, so the address and title become Home's.
    if (homeHref) history.replaceState(null, '', homeHref);
    if (homeTitle) document.title = homeTitle;
  } else {
    document.title = pageTitle;
    lastFocus?.focus({ preventScroll: true });
  }
}

function close(fromHistory = false) {
  if (!sheet || closing) return;
  closing = true;
  const node = sheet;
  const scroll = node.querySelector<HTMLElement>('[data-sheet-scroll]');
  emitStudyClosed();
  if (scroll) {
    scroll.querySelectorAll<HTMLVideoElement>('video').forEach((video) => video.pause());
    disconnectLazyVideos(scroll);
  }
  const isStatic = node.hasAttribute('data-case-static');
  const url = node.dataset.caseUrl ?? location.href;
  if (!fromHistory && !isStatic && history.state?.caseSheet) {
    // Step back over the entry we pushed. The overlay starts closing now instead of waiting for
    // popstate; the guard's close(true) then finds it already closing.
    history.back();
  }
  const panel = node.querySelector<HTMLElement>('.case-sheet__panel');
  node.classList.remove('is-settled');

  // Closed while it is still opening: run the opening backwards from where it is.
  const growing = morphAnims.find((animation) => animation.playState === 'running');
  if (growing) {
    const left = Math.max(60, Number(growing.currentTime) || MORPH_MS);
    morphAnims.forEach((animation) => animation.reverse());
    ghost?.node.getAnimations({ subtree: true }).forEach((animation) => animation.reverse());
    hideContent(node);
    void stageTo(0, left);
    window.setTimeout(finishClose, left);
    return;
  }

  // Opened by its address, Home sits at its top underneath: bring Selected projects into place
  // first (behind the panel), so the close lands on the card.
  if (isStatic) {
    const work = document.querySelector<HTMLElement>('#work');
    work?.querySelectorAll('[data-reveal]').forEach((item) => item.classList.add('is-in'));
    work?.scrollIntoView({ block: 'start' });
    if (stage) stageOrigins(stage);
  }

  dropGhost(false);
  const hero = node.querySelector<HTMLElement>(HERO_BOX);
  const card = cardFor(url)?.querySelector<HTMLElement>('.project-card__media');
  // Where the card will be once the page is back at full size.
  const home = card ? unscaled(rectOf(card)) : null;

  if (!reduced.matches && panel && card && home && inView(home)) {
    // The sheet folds back into the card: content out first, then the panel's clip shrinks onto the
    // card (from wherever a drag left it) while the hero image flies home and the page grows back.
    node.classList.add('case-sheet--morph');
    const radius = getComputedStyle(card).borderRadius;
    const dy = dragOffset(panel);
    const now = rectOf(panel);
    const rest = new DOMRect(now.left, now.top - dy, now.width, now.height);
    hideContent(node);
    const flies = !!hero && inView(rectOf(hero));
    if (hero && flies) {
      const flight = fly(rectOf(hero), home, '20px', radius, card, false);
      ghost = { node: flight.node, card };
      hero.style.visibility = 'hidden';
      card.style.visibility = 'hidden';
    }
    panel.style.translate = '';
    const frames: Keyframe[] = [
      { clipPath: OPEN_CLIP, translate: '0 ' + dy + 'px', opacity: 1 },
      { clipPath: clipTo(home, rest, radius), translate: '0 0', opacity: 1 },
    ];
    // With no image to carry home, the empty sheet fades out over the card as it lands.
    if (!flies) {
      frames.splice(1, 0, { opacity: 1, offset: 0.55 });
      frames[2].opacity = 0;
    }
    morphAnims = [panel.animate(frames, { duration: MORPH_MS, easing: PANEL_EASE, fill: 'forwards' })];
    void stageTo(0, MORPH_MS);
    node.classList.remove('is-open');
    window.setTimeout(finishClose, MORPH_MS);
    return;
  }

  // No card to go back to (or reduced motion): the sheet slides away (fades, with reduced motion).
  node.classList.remove('case-sheet--morph', 'is-open');
  if (panel) panel.style.translate = '';
  void stageTo(0, exitMs());
  window.setTimeout(finishClose, exitMs());
}

function fillFrom(doc: Document, node: HTMLElement, scroll: HTMLElement) {
  const layout = doc.querySelector('[data-case-layout]');
  if (!layout) return false;
  node.setAttribute('aria-label', doc.title.split(' — ')[0] || 'Case study');
  document.title = doc.title;
  disconnectLazyVideos(scroll);
  scroll.replaceChildren(document.importNode(layout, true));
  // Scripts inserted this way never run, and the layout carries Astro's island loader (the Leta
  // light/dark compare is a React island). Recreate each one so it runs and the island hydrates;
  // the loader guards its own custom element, so opening a case study twice is safe.
  scroll.querySelectorAll('script').forEach((old) => {
    const script = document.createElement('script');
    for (const { name, value } of old.attributes) script.setAttribute(name, value);
    script.textContent = old.textContent;
    old.replaceWith(script);
  });
  window.__ifySkeleton?.(scroll);
  window.__ifyMediaReveal?.(scroll);
  bindToc(scroll, scroll);
  // Play only clips that are on screen in this scroller; the leftover play-everything call
  // started all nine Leta demos at once and iOS could not keep up.
  bindLazyVideos(scroll);
  return true;
}

async function open(url: string, push = true) {
  if (sheet) return;
  lastFocus = document.activeElement as HTMLElement | null;
  pageTitle = document.title;
  const key = new URL(url, location.href).pathname;
  const page = load(url);
  const node = chrome();
  node.dataset.caseUrl = url;
  const scroll = node.querySelector<HTMLElement>('[data-sheet-scroll]')!;
  // Already fetched (hovered or touched first): it opens with the real content.
  const early = ready.get(key);
  const filled = early ? fillFrom(early, node, scroll) : false;
  const card = cardFor(url)?.querySelector<HTMLElement>('.project-card__media');
  const hero = node.querySelector<HTMLElement>(HERO_BOX);
  const panel = node.querySelector<HTMLElement>('.case-sheet__panel')!;
  // The card is on screen: the sheet opens out of it (else it slides in, as before).
  const morphs = !reduced.matches && !!card && !!hero && inView(rectOf(card));
  if (morphs) node.classList.add('case-sheet--morph');
  document.body.append(node);
  if (push) history.pushState({ ...history.state, caseSheet: true }, '', url);

  let landed: Promise<unknown> = Promise.resolve();
  let morph: Promise<unknown> | undefined;
  if (morphs && card && hero) {
    const from = rectOf(card);
    const radius = getComputedStyle(card).borderRadius;
    const grow = panel.animate([{ clipPath: clipTo(from, rectOf(panel), radius) }, { clipPath: OPEN_CLIP }], {
      duration: MORPH_MS,
      easing: PANEL_EASE,
      fill: 'both',
    });
    morphAnims = [grow];
    // The card's image grows into the hero box at the same time.
    const flight = fly(from, rectOf(hero), radius, '20px', card, true);
    ghost = { node: flight.node, card };
    card.style.visibility = 'hidden';
    hero.style.visibility = 'hidden';
    landed = flight.landed;
    morph = Promise.race([grow.finished.catch(() => undefined), wait(MORPH_MS + 120)]).then(() => {
      // Opened: drop the clip (the panel's own shape takes over), unless it is closing.
      if (sheet === node && !closing) {
        grow.cancel();
        morphAnims = [];
      }
    });
    // The text and the rest follow once the image has mostly landed.
    revealContent(node, MORPH_MS * 0.45);
  }

  const opened = wire(node, morph);
  await Promise.all([opened, landed]);
  if (sheet !== node || closing) return;
  if (hero) hero.style.visibility = '';
  parkGhost(hero?.parentElement ?? null);

  if (!filled) {
    const doc = await page;
    if (sheet !== node || closing) return;
    if (!doc || !fillFrom(doc, node, scroll)) {
      // Could not load it in place: go to its page instead (which draws the same overlay).
      location.href = url;
      return;
    }
    parkGhost(scroll.querySelector<HTMLElement>('.case-hero__media'));
    // The real content replaces the skeleton with the same fade.
    reveals = [];
    revealContent(node, 0);
  }
  // The real hero is in place: the copy fades away over it.
  window.setTimeout(() => sheet === node && !closing && dropGhost(), 60);
}

/* ---------- Previous / Next: swap the case study in place, sliding in from its side ----------
   Previous comes in from the left, Next from the right (desktop and phones). The two studies move
   together like adjoining pages, so the sheet is never empty: the current one is lifted into a
   layer of its own at the scroll position it was left at and leaves by the other side. The address
   is replaced, not pushed, so Back and the × still close the case study. Reduced motion: instant. */
const pagerLink = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLAnchorElement>('a.case-pager__move') : null;

// Fetch ahead, hero image included, so the study slides in with its picture and not an empty box.
const heroImages = new Map<string, Promise<unknown>>();
function loadHero(doc: Document | null) {
  const src = doc?.querySelector('.case-hero__media img')?.getAttribute('src');
  if (!src) return Promise.resolve();
  let ready = heroImages.get(src);
  if (!ready) {
    const image = new Image();
    image.src = src;
    ready = image.decode().catch(() => undefined);
    heroImages.set(src, ready);
  }
  return ready;
}
const prefetchPager = (event: Event) => {
  const link = pagerLink(event.target);
  if (link) load(link.href).then(loadHero);
};
document.addEventListener('pointerover', prefetchPager);
document.addEventListener('pointerdown', prefetchPager, { passive: true });

const SWITCH_MS = 560;
let switching = false;
async function switchStudy(link: HTMLAnchorElement) {
  const node = sheet;
  const panel = node?.querySelector<HTMLElement>('.case-sheet__panel');
  const scroll = panel?.querySelector<HTMLElement>('[data-sheet-scroll]');
  if (!node || !panel || !scroll || switching || closing) return;
  switching = true;
  const url = link.href;
  const forward = link.classList.contains('case-pager__move--next');
  // Nothing moves until the target is here.
  const doc = await load(url);
  if (sheet !== node || closing) {
    switching = false;
    return;
  }
  if (!doc?.querySelector('[data-case-layout]')) {
    switching = false;
    location.href = url;
    return;
  }

  // Wait for the picture, but not long: a slow connection slides in without it.
  await Promise.race([loadHero(doc), new Promise((resolve) => window.setTimeout(resolve, 500))]);
  if (sheet !== node || closing) {
    switching = false;
    return;
  }

  scroll.querySelectorAll<HTMLVideoElement>('video').forEach((video) => video.pause());
  const from = scroll.scrollTop;
  const leaving = el('div', 'case-sheet__leaving', { 'aria-hidden': 'true', inert: '' });
  leaving.style.top = `${scroll.offsetTop}px`;
  leaving.append(...scroll.childNodes);
  panel.insertBefore(leaving, scroll);
  leaving.scrollTop = from;

  emitStudyClosed();
  fillFrom(doc, node, scroll);
  // The hero arrives with the page; only what is further down reveals on scroll.
  scroll.querySelectorAll('.case-hero__media [data-media-reveal]').forEach((media) => media.classList.add('is-in'));
  scroll.scrollTop = 0;
  history.replaceState(history.state, '', url);
  node.dataset.caseUrl = url;
  startStudyTracking(url, scroll);
  scroll.focus({ preventScroll: true });

  if (!reduced.matches) {
    const side = forward ? 100 : -100;
    const timing: KeyframeAnimationOptions = { duration: SWITCH_MS, easing: PANEL_EASE, fill: 'both' };
    panel.classList.add('is-switching');
    const moves = [
      leaving.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-side}%)` }], timing),
      scroll.animate([{ transform: `translateX(${side}%)` }, { transform: 'translateX(0)' }], timing),
    ];
    // Never wait on the animation alone (a background tab may not run it).
    await Promise.race([
      Promise.all(moves.map((move) => move.finished.catch(() => undefined))),
      new Promise((resolve) => window.setTimeout(resolve, SWITCH_MS + 120)),
    ]);
    moves.forEach((move) => move.cancel());
    panel.classList.remove('is-switching');
  }
  leaving.remove();
  switching = false;
}

document.addEventListener('click', (event) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = pagerLink(event.target);
  if (!link || !sheet) return;
  event.preventDefault();
  switchStudy(link);
});

/* ---------- Start ---------- */

/* Opened by its own address: the page already holds the overlay. */
const staticSheet = document.querySelector<HTMLElement>('[data-case-static]');
if (staticSheet) {
  wire(staticSheet);
  const scroll = staticSheet.querySelector<HTMLElement>('[data-sheet-scroll]');
  if (scroll) {
    bindToc(scroll, scroll);
    bindLazyVideos(scroll);
  }
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && sheet) close();
});

/* Cards on Home open the overlay in place (any screen size); modified clicks open a new tab. */
document.addEventListener(
  'click',
  (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = cardLink(event.target);
    if (!link || sheet) return;
    event.preventDefault();
    event.stopPropagation();
    open(link.href);
  },
  true,
);

/* Forward into a case study entry after closing it with Back: open it again in place. */
window.addEventListener('case-sheet:reopen', () => open(location.href, false));
