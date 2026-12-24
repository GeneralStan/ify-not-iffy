/**
 * Glass toolbar (src/components/GlassNav.astro). Only runs when the glass nav is on.
 * - Phones and tablets: Menu stretches leftwards into the capsule; × (at its right end), Escape, a tap outside or
 *   following a link closes it. The header's .is-open also slides the name and role out.
 * - The selection pill sits behind the current page (hover only changes tab colours, in CSS). On
 *   Home it appears behind Work once Selected projects reaches the toolbar.
 * - Over the dark hero or footer, html.glass-on-dark switches the glass to its dark style.
 * - Chromium: each glass shape gets an SVG displacement map that bends what is behind it near the
 *   rim, like a thick glass edge. Safari and Firefox do not support SVG filters in backdrop-filter,
 *   so they keep the plain blur.
 */

const root = document.documentElement;

if (root.dataset.navstyle === 'glass') {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  const wrap = document.querySelector<HTMLElement>('[data-glass-nav]');
  const capsule = wrap?.querySelector<HTMLElement>('[data-glass-capsule]');
  const row = wrap?.querySelector<HTMLElement>('[data-glass-row]');
  const openButton = wrap?.querySelector<HTMLButtonElement>('[data-glass-open]');
  const closeButton = wrap?.querySelector<HTMLButtonElement>('[data-glass-close]');
  const pill = wrap?.querySelector<HTMLElement>('[data-glass-pill]');
  const items = [...(wrap?.querySelectorAll<HTMLElement>('[data-glass-item]') ?? [])];
  const pageItem = items.find((item) => item.getAttribute('aria-current') === 'page') ?? null;
  /* Home has no page item; once Selected projects reaches the toolbar, Work is selected. */
  const workItem = items.find((item) => item.getAttribute('href')?.endsWith('#work')) ?? null;

  /* Work lives on Home (Selected projects). On Home the Work tab glides down to it instead of
     reloading; from any other page it opens Home already scrolled there. */
  workItem?.addEventListener('click', (event) => {
    const target = root.dataset.page === 'home' ? document.querySelector<HTMLElement>('#work') : null;
    if (!target) return;
    event.preventDefault();
    if (nav?.classList.contains('is-open')) setOpen(false, false);
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    history.replaceState(history.state, '', '#work');
  });
  const projects = root.dataset.page === 'home' ? document.querySelector<HTMLElement>('#work') : null;
  let current = pageItem;
  const compact = window.matchMedia('(max-width: 1023px)');

  /* ---------- Open / close (phones and tablets) ---------- */
  // Whether the menu was opened from the keyboard: only then does the Menu button get its ring back.
  let menuByKeyboard = false;
  function setOpen(open: boolean, focus = true) {
    if (!nav || !openButton) return;
    if (open !== nav.classList.contains('is-open')) morph(open);
    nav.classList.toggle('is-open', open);
    openButton.setAttribute('aria-expanded', String(open));
    if (open) requestAnimationFrame(() => placePill(current, false));
    if (!focus) return;
    if (open) {
      menuByKeyboard = !!window.__ifyKeyboard;
      window.__ifyFocus?.(closeButton ?? null, capsule ?? null);
    } else window.__ifyReturnFocus?.(openButton, menuByKeyboard);
  }

  openButton?.addEventListener('click', () => setOpen(true));
  closeButton?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav?.classList.contains('is-open')) setOpen(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (!nav?.classList.contains('is-open') || !(event.target instanceof Node)) return;
    if (wrap?.contains(event.target)) return;
    setOpen(false, false);
  });
  compact.addEventListener('change', () => setOpen(false, false));

  /* The glass stretches between the Menu button's size and the full capsule: the right end stays put
     and the left end travels on the selection pill's curve, settling with no bounce. Closing is the
     same motion, quicker. Interrupting it carries on from wherever the end has got to. */
  const OPEN_MS = 420;
  const CLOSE_MS = 300;
  let morphing: Animation | null = null;

  function morph(open: boolean) {
    if (!wrap || !capsule || !row || !openButton) return;
    const full = { w: row.offsetWidth, h: row.offsetHeight };
    const shut = { w: openButton.offsetWidth, h: openButton.offsetHeight };
    const from = morphing ? { w: capsule.offsetWidth, h: capsule.offsetHeight } : open ? shut : full;
    const to = open ? full : shut;
    morphing?.cancel();
    morphing = null;
    wrap.classList.remove('is-morphing');
    if (!compact.matches || reducedMotion.matches || !shut.w) {
      [...items, pill].forEach((el) => el?.style.removeProperty('--reach'));
      return;
    }
    const duration = open ? OPEN_MS : CLOSE_MS;
    const steps = 30;
    const frames: Keyframe[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = easeOut(i / steps);
      frames.push({ width: `${from.w + (to.w - from.w) * t}px`, height: `${from.h + (to.h - from.h) * t}px` });
    }
    if (open) {
      /* When the left end passes the start of each tab's text. */
      const reach = (left: number) => {
        const t = (full.w - left - from.w) / (to.w - from.w);
        return t > 0 ? Math.round(duration * (1 - Math.pow(1 - Math.min(t, 1), 1 / EASE_POWER))) : 0;
      };
      items.forEach((item) => {
        const delay = `${reach(item.offsetLeft)}ms`;
        item.style.setProperty('--reach', delay);
        if (item === current) pill?.style.setProperty('--reach', delay);
      });
    }
    wrap.classList.add('is-morphing');
    const run = capsule.animate(frames, { duration, easing: 'linear' });
    morphing = run;
    run.onfinish = () => {
      if (morphing !== run) return;
      morphing = null;
      wrap.classList.remove('is-morphing');
    };
  }

  /* ---------- Selection pill ----------
     Moving between tabs, the pill's leading edge sets off first and the trailing edge follows 60ms
     later, so it stretches toward the target and settles there at the target's width, with no bounce.
     Every tab is its own page: clicking one saves where the pill is, and the new page starts its pill
     there and slides it to its own tab while the page cross-fades (base.css keeps the toolbar live). */
  const PILL_KEY = 'ify-nav-pill';
  const EDGE_MS = 360;
  const LAG_MS = 60;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pillAt: { left: number; width: number } | null = null;
  let sliding: Animation | null = null;
  let handoff = (() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(PILL_KEY) ?? 'null');
      sessionStorage.removeItem(PILL_KEY);
      return saved && Date.now() - saved.t < 2000 ? (saved as { left: number; width: number }) : null;
    } catch {
      return null;
    }
  })();

  /** The edges' shared curve: a fast start that eases out to a stop (no overshoot). */
  const EASE_POWER = 3.2;
  function easeOut(t: number) {
    return 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), EASE_POWER);
  }

  function slide(from: { left: number; width: number }, to: { left: number; width: number }) {
    if (!pill) return;
    const l0 = from.left;
    const r0 = from.left + from.width;
    const l1 = to.left;
    const r1 = to.left + to.width;
    const right = l1 + r1 > l0 + r0;
    const total = EDGE_MS + LAG_MS;
    const frames: Keyframe[] = [];
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const ms = (i / steps) * total;
      const lead = easeOut(ms / EDGE_MS);
      const trail = easeOut((ms - LAG_MS) / EDGE_MS);
      const l = l0 + (l1 - l0) * (right ? trail : lead);
      const r = r0 + (r1 - r0) * (right ? lead : trail);
      frames.push({ translate: `${l}px 0`, width: `${r - l}px` });
    }
    sliding?.cancel();
    sliding = pill.animate(frames, { duration: total, easing: 'linear' });
  }

  function placePill(target: HTMLElement | null, animate = true) {
    if (!pill || !capsule) return;
    items.forEach((item) => item.classList.toggle('is-target', item === target));
    if (!target) {
      pill.classList.remove('is-placed');
      pillAt = null;
      return;
    }
    const to = { left: target.offsetLeft, width: target.offsetWidth };
    if (!to.width) return;
    const from = handoff ?? (animate && pill.classList.contains('is-placed') ? pillAt : null);
    handoff = null;
    pill.style.width = `${to.width}px`;
    pill.style.translate = `${to.left}px 0`;
    const moved = from && (from.left !== to.left || from.width !== to.width);
    if (moved && !reducedMotion.matches) slide(from, to);
    if (from && !pill.classList.contains('is-placed')) {
      /* Arriving from another tab: the pill is already showing, so it doesn't fade in. */
      pill.style.transition = 'none';
      pill.classList.add('is-placed');
      pill.getBoundingClientRect();
      pill.style.transition = '';
    }
    pill.classList.add('is-placed');
    pillAt = to;
  }

  /* Hand the pill's place to the next page. */
  items.forEach((item) => {
    item.addEventListener('click', (event) => {
      if (!pillAt || compact.matches || item === current) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      try {
        sessionStorage.setItem(PILL_KEY, JSON.stringify({ ...pillAt, t: Date.now() }));
      } catch {
        /* Private mode: the pill just appears on its tab. */
      }
    });
  });

  /* ---------- Dark backgrounds under the toolbar ---------- */
  const darkZones = [...document.querySelectorAll<HTMLElement>('.hero, .site-footer')];
  function tone() {
    if (!wrap) return;
    const line = wrap.getBoundingClientRect().top + wrap.offsetHeight / 2;
    const dark = darkZones.some((zone) => {
      const r = zone.getBoundingClientRect();
      return r.top <= line && r.bottom >= line;
    });
    root.classList.toggle('glass-on-dark', dark);
    if (projects) {
      const inWork = projects.getBoundingClientRect().top <= line;
      const next = inWork ? workItem : null;
      if (next !== current) {
        current = next;
        placePill(current);
      }
    }
  }
  window.addEventListener('scroll', tone, { passive: true });

  /* ---------- Refraction (Chromium) ---------- */
  const chromium = 'chrome' in window && /Chrome\//.test(navigator.userAgent);
  const SVG = 'http://www.w3.org/2000/svg';
  let defs: SVGSVGElement | null = null;

  /** Displacement map for a w x h capsule: neutral grey inside, and within `edge` px of the rim
      the red/green channels push samples outward along the rim's normal, strongest at the edge. */
  function displacementMap(w: number, h: number, edge: number) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const image = ctx.createImageData(w, h);
    const r = h / 2;
    const sd = (x: number, y: number) => {
      const qx = Math.abs(x - w / 2) - (w / 2 - r);
      const qy = Math.abs(y - h / 2) - (h / 2 - r);
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
    };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const px = x + 0.5;
        const py = y + 0.5;
        const d = -sd(px, py);
        let red = 128;
        let green = 128;
        if (d > 0 && d < edge) {
          const nx = sd(px + 1, py) - sd(px - 1, py);
          const ny = sd(px, py + 1) - sd(px, py - 1);
          const len = Math.hypot(nx, ny) || 1;
          const m = Math.pow(1 - d / edge, 2);
          red = 128 + (nx / len) * m * 127;
          green = 128 + (ny / len) * m * 127;
        }
        image.data[i] = red;
        image.data[i + 1] = green;
        image.data[i + 2] = 128;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL();
  }

  function refract(el: HTMLElement, id: string) {
    /* The capsule's map is always made for its full size. It is pinned to the left end, so the bend
       travels with that end while the glass stretches. */
    const box = el === capsule && row ? row : el;
    const w = Math.round(box.offsetWidth);
    const h = Math.round(box.offsetHeight);
    if (!w || !h) return;
    const map = displacementMap(w, h, Math.min(14, h / 3));
    if (!map) return;
    if (!defs) {
      defs = document.createElementNS(SVG, 'svg');
      defs.setAttribute('width', '0');
      defs.setAttribute('height', '0');
      defs.setAttribute('aria-hidden', 'true');
      defs.style.position = 'absolute';
      document.body.append(defs);
    }
    defs.querySelector(`#${id}`)?.remove();
    const filter = document.createElementNS(SVG, 'filter');
    filter.id = id;
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    filter.setAttribute('x', '0');
    filter.setAttribute('y', '0');
    filter.setAttribute('width', String(w));
    filter.setAttribute('height', String(h));
    filter.setAttribute('filterUnits', 'userSpaceOnUse');
    const feImage = document.createElementNS(SVG, 'feImage');
    feImage.setAttribute('href', map);
    feImage.setAttribute('x', '0');
    feImage.setAttribute('y', '0');
    feImage.setAttribute('width', String(w));
    feImage.setAttribute('height', String(h));
    feImage.setAttribute('result', 'map');
    const displace = document.createElementNS(SVG, 'feDisplacementMap');
    displace.setAttribute('in', 'SourceGraphic');
    displace.setAttribute('in2', 'map');
    displace.setAttribute('scale', '18');
    displace.setAttribute('xChannelSelector', 'R');
    displace.setAttribute('yChannelSelector', 'G');
    filter.append(feImage, displace);
    defs.append(filter);
    const value = `blur(4px) url(#${id}) blur(17px)`;
    el.style.setProperty('backdrop-filter', value);
    el.style.setProperty('-webkit-backdrop-filter', value);
  }

  function refractAll() {
    if (!chromium) return;
    wrap?.querySelectorAll<HTMLElement>('[data-glass]').forEach((el, i) => {
      if (el.offsetWidth) refract(el, `glass-refract-${i}`);
    });
  }

  /* ---------- Start ---------- */
  function layout() {
    placePill(current, false);
    refractAll();
    tone();
  }
  document.fonts?.ready.then(layout);
  layout();
  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(layout, 150);
  });
}
