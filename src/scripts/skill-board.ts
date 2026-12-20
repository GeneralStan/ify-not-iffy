/**
 * Skills board (src/components/SkillBoard.astro).
 * - Entrance: html.skills-ready hides the papers; when the board comes into view it gets .is-pinned
 *   and they are pressed on one after another (CSS, staggered by --i).
 * - Tap or click: the paper swings on its pin, away from the side that was touched, and settles.
 * - Drag: with a mouse or pen as soon as it moves 4px; with a finger after holding still for 300ms
 *   (a swipe still scrolls the page). While held it leans with the movement; dropped, it stays put
 *   (kept inside the board) and swings.
 * - Reduced motion: no entrance and no swinging; dragging still works.
 */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const HOLD_MS = 300;

function swing(el: HTMLElement, base: number, push: number) {
  if (reduced.matches) return;
  const a = Math.max(-14, Math.min(14, push));
  const steps = [a, -a * 0.6, a * 0.35, -a * 0.18, a * 0.07, 0];
  el.getAnimations().forEach((x) => x.cancel());
  el.animate(
    [{ rotate: `${base}deg` }, ...steps.map((d) => ({ rotate: `${base + d}deg` }))],
    { duration: 1300, easing: 'cubic-bezier(0.25, 0.6, 0.35, 1)' },
  );
}

export function startSkillBoard(board: HTMLElement) {
  const papers = [...board.querySelectorAll<HTMLElement>('[data-skill]')];

  /* ----- Entrance ----- */
  if (!reduced.matches && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('skills-ready');
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        board.classList.add('is-pinned');
      },
      { threshold: 0.25 },
    );
    watch.observe(board);
  } else {
    board.classList.add('is-pinned');
  }

  let top = 0;
  for (const paper of papers) {
    const swingEl = paper.querySelector<HTMLElement>('[data-skill-swing]')!;
    const base = () => parseFloat(getComputedStyle(paper).getPropertyValue('--r')) || 0;
    let dx = 0;
    let dy = 0;
    let start: { x: number; y: number; dx: number; dy: number } | null = null;
    let dragging = false;
    let holdTimer = 0;
    let lastX = 0;
    let lean = 0;

    const bringFront = () => paper.style.setProperty('--z', String(10 + ++top));

    const beginDrag = () => {
      dragging = true;
      paper.classList.add('is-held');
      bringFront();
    };

    const end = () => {
      window.clearTimeout(holdTimer);
      paper.classList.remove('is-held');
      start = null;
    };

    paper.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      start = { x: event.clientX, y: event.clientY, dx, dy };
      lastX = event.clientX;
      dragging = false;
      paper.setPointerCapture(event.pointerId);
      if (event.pointerType === 'touch') holdTimer = window.setTimeout(beginDrag, HOLD_MS);
    });

    paper.addEventListener('pointermove', (event) => {
      if (!start) return;
      const mx = event.clientX - start.x;
      const my = event.clientY - start.y;
      if (!dragging) {
        if (event.pointerType === 'touch') {
          // Moved before the hold finished: it's a scroll, not a drag.
          if (Math.hypot(mx, my) > 8) end();
          return;
        }
        if (Math.hypot(mx, my) < 4) return;
        beginDrag();
      }
      // Kept inside the board.
      const b = board.getBoundingClientRect();
      const r = paper.getBoundingClientRect();
      const left0 = r.left - dx;
      const top0 = r.top - dy;
      dx = Math.min(Math.max(start.dx + mx, b.left - left0), b.right - (left0 + r.width));
      dy = Math.min(Math.max(start.dy + my, b.top - top0 + 18), b.bottom - (top0 + r.height));
      paper.style.setProperty('--dx', `${dx}px`);
      paper.style.setProperty('--dy', `${dy}px`);
      // Leans against the movement, as if hanging from the pin.
      lean = Math.max(-12, Math.min(12, -(event.clientX - lastX) * 0.8));
      lastX = event.clientX;
      if (!reduced.matches) {
        swingEl.getAnimations().forEach((x) => x.cancel());
        swingEl.style.rotate = `${base() + lean}deg`;
      }
    });

    const release = (event: PointerEvent) => {
      if (!start) return;
      const wasDrag = dragging;
      const sx = start.x;
      end();
      swingEl.style.rotate = '';
      if (wasDrag) {
        swing(swingEl, base(), lean || 6);
        lean = 0;
        dragging = false;
        return;
      }
      // A tap: swing away from the side that was touched.
      const r = paper.getBoundingClientRect();
      const side = sx < r.left + r.width * 0.55 ? 1 : -1;
      bringFront();
      swing(swingEl, base(), 10 * side);
      void event;
    };
    paper.addEventListener('pointerup', release);
    paper.addEventListener('pointercancel', () => {
      end();
      dragging = false;
      swingEl.style.rotate = '';
    });

    // Once a finger has picked the paper up, the page must not scroll under it.
    paper.addEventListener(
      'touchmove',
      (event) => {
        if (dragging) event.preventDefault();
      },
      { passive: false },
    );
    paper.addEventListener('contextmenu', (event) => event.preventDefault());
  }
}
