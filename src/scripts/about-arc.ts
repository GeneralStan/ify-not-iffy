/**
 * About polaroids on an arc (Figma About (Dec 3), Polaroids 4177:22981).
 *
 * The row drifts left to right as before (about 19px a second, one copy of the six photos per loop),
 * and each card's height follows its place on screen: level in the middle, dipping towards the edges.
 * The Figma frame sets the curve at 1440 wide: cards centred about 425px from the middle sit 47px
 * lower than the middle pair, and cards about 685px out sit about 218px lower. That fits
 * 47 * (u / 0.59)^3.2, where u is the distance from the middle over half the width; past about 230px
 * the dip eases off towards 300 so very wide screens don't drop cards into the copy.
 *
 * Desktop measures u against half of max(screen, 1440): on narrower desktops the curve keeps its
 * Figma size, so the cards over the copy stay clear of it. Phones and tablets measure u against half
 * the screen and use a shallower curve (0.22x, about 56px at the edges, for 120px cards) so the
 * full-width copy below keeps its place.
 *
 * Only transforms change. It pauses on hover, while a finger holds the row, and off screen.
 * Reduced motion: the row stays put (centred, as in CSS), still bent into the arc.
 * Without this script the CSS animation drifts the row straight.
 */
const SPEED = 19; // px per second, as the CSS drift
const PHONE_SCALE = 0.22;

function dip(u: number): number {
  const raw = 47 * Math.pow(u / 0.59, 3.2);
  return raw <= 230 ? raw : 230 + 70 * Math.tanh((raw - 230) / 70);
}

export function startAboutArc(strip: HTMLElement): void {
  const track = strip.querySelector<HTMLElement>('.about-strip__track');
  const slots = Array.from(strip.querySelectorAll<HTMLElement>('.about-strip__slot'));
  if (!track || slots.length < 7) return;

  const desktop = matchMedia('(min-width: 1024px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  let base: number[] = []; // each slot's centre, from the strip's left edge, with the track at 0
  let loop = 0; // one copy of the six photos
  let mid = 0;
  let half = 1;
  let scale = 1;
  let pos = 0;
  let last = 0;
  let raf = 0;
  let onScreen = false;
  let hovered = false;
  let held = false;

  const measure = () => {
    track.style.translate = '0px 0px';
    const left = strip.getBoundingClientRect().left;
    base = slots.map((slot) => {
      const r = slot.getBoundingClientRect();
      return r.left - left + r.width / 2;
    });
    loop = base[6] - base[0];
    const width = strip.clientWidth;
    mid = width / 2;
    half = desktop.matches ? Math.max(width, 1440) / 2 : width / 2;
    scale = desktop.matches ? 1 : PHONE_SCALE;
    pos = loop ? pos % loop : 0;
  };

  const place = () => {
    track.style.translate = `${pos.toFixed(2)}px 0px`;
    for (let i = 0; i < slots.length; i++) {
      const u = Math.abs(base[i] + pos - mid) / half;
      slots[i].style.translate = `0px ${(dip(u) * scale).toFixed(1)}px`;
    }
  };

  const moving = () => onScreen && !hovered && !held && !reduce.matches && document.visibilityState === 'visible';

  const frame = (now: number) => {
    raf = 0;
    if (!moving()) return;
    const dt = last ? Math.min(now - last, 100) / 1000 : 0;
    last = now;
    pos = (pos + SPEED * dt) % loop;
    place();
    raf = requestAnimationFrame(frame);
  };

  const run = () => {
    if (raf || !moving()) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  };

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  const refresh = () => {
    stop();
    measure();
    place();
    run();
  };

  strip.classList.add('is-arc');
  refresh();

  new ResizeObserver(refresh).observe(strip);
  desktop.addEventListener('change', refresh);
  reduce.addEventListener('change', () => {
    if (reduce.matches) pos = 0;
    refresh();
  });
  document.addEventListener('visibilitychange', () => (moving() ? run() : stop()));

  // The cards dip below the strip's box, so look a little past it.
  new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) run();
      else stop();
    },
    { rootMargin: '320px 0px' },
  ).observe(strip);

  // Hover pauses it (a mouse or pen); touch has no hover, so a finger held on the row pauses it.
  strip.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') {
      hovered = true;
      stop();
    }
  });
  strip.addEventListener('pointerleave', () => {
    hovered = false;
    held = false;
    run();
  });
  strip.addEventListener('pointerdown', () => {
    held = true;
    stop();
  });
  ['pointerup', 'pointercancel'].forEach((type) =>
    strip.addEventListener(type, () => {
      held = false;
      run();
    }),
  );
}
