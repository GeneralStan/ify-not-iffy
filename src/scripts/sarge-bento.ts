/**
 * Playground: the Sarge bento (Figma 4403:14442). Each card is an <img> of its vectors, which is also
 * what shows without JS or with reduced motion. Near the screen the same SVG is put inline and animated.
 * Entrances play once, cards 150ms apart; then only the actions loop, on periods that differ so they
 * drift out of step. Everything pauses off screen. Reference: the owner's "Bento Card animation.mov".
 * Every animation rests on the Figma drawing: nothing is drawn differently at the end.
 */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const ENTER = 'cubic-bezier(0.16, 1, 0.3, 1)';
const GLIDE = 'cubic-bezier(0.65, 0, 0.35, 1)';
const POP = 'cubic-bezier(0.34, 1.4, 0.64, 1)';
const NS = 'http://www.w3.org/2000/svg';
let clips = 0;

type Frames = Keyframe[];
interface Stage {
  svg: SVGSVGElement;
  all: (selector: string) => SVGGraphicsElement[];
  one: (selector: string) => SVGGraphicsElement;
  /** Entrance: held hidden until its turn, plays once. */
  enter: (el: SVGElement, frames: Frames, delay: number, duration?: number, easing?: string) => void;
  /** Rises from behind a mask of its own box, as in the reference. */
  mask: (el: SVGGraphicsElement, delay: number, duration?: number) => void;
  /** Action: loops from `start` (after the entrance). */
  loop: (el: SVGElement, frames: Frames, period: number, start: number, hidden?: boolean) => void;
}

function pivot(el: SVGElement, origin = 'center') {
  el.style.transformBox = 'fill-box';
  el.style.transformOrigin = origin;
}

const pop = (s: Stage, el: SVGElement, delay: number, turn = 0) => {
  pivot(el);
  s.enter(el, [{ transform: `scale(0) rotate(${turn}deg)` }, { transform: 'scale(1) rotate(0deg)' }], delay, 520, POP);
};

const cards: Record<string, (s: Stage) => void> = {
  expense(s) {
    s.mask(s.one('.chart'), 0, 800);
    s.all('.row').forEach((el, i) => s.mask(el, 260 + i * 80));
    s.all('.tile').forEach((el, i) => s.mask(el, 340 + i * 60));
    s.all('.icon').forEach((el, i) => pop(s, el, 620 + i * 70, -60));
    s.enter(s.one('.axis'), [{ transform: 'translateX(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 620, 600);
    const bars = s.all('.bar');
    bars.forEach((bar, i) => {
      pivot(bar, '50% 100%');
      s.enter(bar, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 900 + [2, 3, 8, 6, 1, 7, 9, 4, 0, 5].indexOf(i) * 45, 900);
    });
    // Two cursors: fade in, glide to a bar, colour it, pop the amount; move on, swap the amount.
    const T = 6400;
    const start = 1900;
    const cursor = (name: string, from: number[], a: number[], b: number[], barA: number, barB: number, shift: number) => {
      const g = s.one(`.${name}`);
      const at = (p: number[]) => `translate(${p[0]}px, ${p[1]}px)`;
      s.loop(g, [
        { offset: 0, opacity: 0, transform: at(from) },
        { offset: 0.07 + shift, opacity: 1, transform: at(from) },
        { offset: 0.13 + shift, opacity: 1, transform: at(from), easing: GLIDE },
        { offset: 0.22 + shift, opacity: 1, transform: at(a) },
        { offset: 0.5 + shift, opacity: 1, transform: at(a), easing: GLIDE },
        { offset: 0.59 + shift, opacity: 1, transform: at(b) },
        { offset: 0.93, opacity: 1, transform: at(b) },
        { offset: 1, opacity: 0, transform: at(b) },
      ], T, start, true);
      const label = g.querySelector<SVGGElement>('.label')!;
      pivot(label, name === 'blue' ? '0% 0%' : '100% 0%');
      s.loop(label, [
        { offset: 0, transform: 'scale(0)' },
        { offset: 0.23 + shift, transform: 'scale(0)', easing: POP },
        { offset: 0.29 + shift, transform: 'scale(1)' },
        { offset: 1, transform: 'scale(1)' },
      ], T, start, true);
      const swap = 0.63 + shift;
      const was = label.querySelector<SVGElement>('.was')!;
      const now = label.querySelector<SVGElement>('.now')!;
      pivot(was);
      was.style.transformOrigin = 'center';
      s.loop(was, [{ offset: 0, transform: 'scale(1)', opacity: 1 }, { offset: swap - 0.03, transform: 'scale(1)', opacity: 1 }, { offset: swap, transform: 'scale(0)', opacity: 0 }, { offset: 1, transform: 'scale(0)', opacity: 0 }], T, start);
      s.loop(now, [{ offset: 0, opacity: 0 }, { offset: swap, opacity: 0 }, { offset: swap + 0.03, opacity: 1 }, { offset: 1, opacity: 1 }], T, start);
      const lit = (bar: number, on: number, off: number) =>
        s.loop(bars[bar], [{ offset: 0, fill: '#C2B5D8' }, { offset: on, fill: '#C2B5D8' }, { offset: on + 0.02, fill: '#FF8A0F' }, { offset: off, fill: '#FF8A0F' }, { offset: Math.min(off + 0.02, 1), fill: '#C2B5D8' }, { offset: 1, fill: '#C2B5D8' }], T, start);
      lit(barA, 0.21 + shift, 0.5 + shift);
      lit(barB, 0.58 + shift, 0.94);
    };
    cursor('blue', [22, -4], [0, 0], [-53.3, 42], 3, 2, 0);
    cursor('pink', [4, -24], [19, 2], [72, 26], 8, 9, 0.02);
  },

  view360(s) {
    s.all('.arc').forEach((arc) => {
      const i = Number(/ a(\d)/.exec(arc.getAttribute('class')!)![1]);
      s.enter(arc, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], 100 + i * 160, 1500, GLIDE);
    });
    const order = [0, 1, 2, 3, 4];
    order.forEach((i) => {
      pop(s, s.one(`.n${i}`), 620 + i * 130, -60);
      pop(s, s.one(`.t${i}`), 820 + i * 130);
    });
    // A light runs along the outer arc; each icon's halo and its label answer as it passes.
    const T = 5600;
    const start = 2100;
    const light = s.one('.light');
    light.style.transformBox = 'view-box';
    light.style.transformOrigin = '296.5px 261px';
    s.loop(light, [
      { offset: 0, opacity: 0, transform: 'rotate(-78deg)' },
      { offset: 0.08, opacity: 1, transform: 'rotate(-64deg)' },
      { offset: 0.72, opacity: 1, transform: 'rotate(64deg)' },
      { offset: 0.8, opacity: 0, transform: 'rotate(78deg)' },
      { offset: 1, opacity: 0, transform: 'rotate(78deg)' },
    ], T, start, true);
    const angles = [-63.3, -32.8, -0.6, 28.5, 63];
    order.forEach((i) => {
      const at = 0.08 + ((angles[i] + 64) / 128) * 0.64;
      const beat = (from: string, to: string): Frames => [
        { offset: 0, transform: from },
        { offset: Math.max(at - 0.02, 0.01), transform: from, easing: 'ease-out' },
        { offset: at + 0.05, transform: to, easing: 'ease-in-out' },
        { offset: Math.min(at + 0.18, 0.99), transform: from },
        { offset: 1, transform: from },
      ];
      s.one(`.n${i}`).querySelectorAll<SVGElement>('.halo').forEach((halo, k) => {
        pivot(halo);
        s.loop(halo, beat('scale(1)', `scale(${1.22 + k * 0.16})`), T, start);
      });
      s.loop(s.one(`.t${i}`), beat('scale(1)', 'scale(1.1)'), T, start);
    });
  },

  invoice(s) {
    const back = s.one('.back');
    const front = s.one('.front');
    s.enter(front, [{ transform: 'translateY(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 0, 900);
    back.style.transformBox = 'fill-box';
    back.style.transformOrigin = '50% 100%';
    s.enter(back, [{ transform: 'translate(46px, 6px) rotate(9deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 420, 900);
    [front, back].forEach((sheet, k) =>
      sheet.querySelectorAll<SVGElement>('.line').forEach((line, i) => {
        pivot(line, '0% 50%');
        s.enter(line, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 420 + k * 320 + i * 110, 700);
      }),
    );
    [front, back].forEach((sheet, k) => pop(s, sheet.querySelector<SVGElement>('.button')!, 1000 + k * 320));
    // The orange cursor presses the back invoice's button, then the purple one presses Resolve.
    const T = 7000;
    const start = 1900;
    const act = (name: string, button: SVGElement, from: string, to: string, at: number) => {
      const g = s.one(`.${name}`);
      s.loop(g, [
        { offset: 0, opacity: 0, transform: from },
        { offset: at, opacity: 0, transform: from },
        { offset: at + 0.05, opacity: 1, transform: from, easing: GLIDE },
        { offset: at + 0.15, opacity: 1, transform: to },
        { offset: at + 0.24, opacity: 1, transform: to, easing: GLIDE },
        { offset: at + 0.33, opacity: 1, transform: 'translate(0px, 0px)' },
        { offset: 0.95, opacity: 1, transform: 'translate(0px, 0px)' },
        { offset: 1, opacity: 0, transform: 'translate(0px, 0px)' },
      ], T, start, true);
      const label = g.querySelector<SVGElement>('.label')!;
      pivot(label, name === 'orange' ? '70% 0%' : '0% 0%');
      s.loop(label, [{ offset: 0, transform: 'scale(0)' }, { offset: at + 0.15, transform: 'scale(0)', easing: POP }, { offset: at + 0.2, transform: 'scale(1)' }, { offset: 1, transform: 'scale(1)' }], T, start, true);
      s.loop(button, [{ offset: 0, transform: 'scale(1)' }, { offset: at + 0.17, transform: 'scale(1)', easing: 'ease-in' }, { offset: at + 0.19, transform: 'scale(0.93)', easing: POP }, { offset: at + 0.24, transform: 'scale(1)' }, { offset: 1, transform: 'scale(1)' }], T, start);
    };
    act('orange', back.querySelector<SVGElement>('.button')!, 'translate(-6px, 34px)', 'translate(2px, -14px)', 0.02);
    act('purple', front.querySelector<SVGElement>('.button')!, 'translate(24px, 34px)', 'translate(-6px, -30px)', 0.3);
  },

  cash(s) {
    s.all('.panel').forEach((panel, i) => s.mask(panel, [0, 140, 80][i], 850));
    s.all('.seg').forEach((seg, i) => {
      pivot(seg, '0% 50%');
      s.enter(seg, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 800 + i * 260, i ? 420 : 620, GLIDE);
    });
    s.all('.icon').forEach((icon, i) => pop(s, icon, 900 + i * 160, -60));
    s.all('.number').forEach((number) => {
      const big = number.querySelectorAll('.roll').length > 1 && Number(number.querySelector<SVGElement>('.roll')!.dataset.h) > 60;
      number.querySelectorAll<SVGElement>('.roll').forEach((roll, i) =>
        s.enter(roll, [{ transform: `translateY(${Number(roll.dataset.h)}px)` }, { transform: 'none' }], (big ? 800 : 950) + i * 120, big ? 1700 : 1100, GLIDE),
      );
    });
    const ring = s.one('.ring');
    s.enter(ring, [{ strokeDasharray: '1 1.2', strokeDashoffset: 1, opacity: 0 }, { strokeDasharray: '1 1.2', strokeDashoffset: 0.98, opacity: 1, offset: 0.02 }, { strokeDasharray: '1 1.2', strokeDashoffset: 0, opacity: 1 }], 800, 1700, GLIDE);
    const halos = s.all('.halo');
    halos.forEach((halo, i) => {
      pivot(halo);
      s.enter(halo, [{ transform: 'scale(0.6)', opacity: 0 }, {}], 1000 + i * 120, 900);
    });
    pop(s, s.one('.ai'), 2100);
    const T = 4600;
    const start = 3100;
    halos.forEach((halo, i) => {
      const a = 0.05 + i * 0.1;
      s.loop(halo, [{ offset: 0, transform: 'scale(1)' }, { offset: a, transform: 'scale(1)', easing: 'ease-out' }, { offset: a + 0.18, transform: 'scale(1.05)', easing: 'ease-in-out' }, { offset: a + 0.45, transform: 'scale(1)' }, { offset: 1, transform: 'scale(1)' }], T, start);
    });
    s.loop(ring, [{ opacity: 1, easing: 'ease-in-out' }, { opacity: 0.72, easing: 'ease-in-out' }, { opacity: 1 }], T, start);
    const stars = s.one('.stars');
    pivot(stars);
    s.loop(stars, [{ offset: 0, transform: 'none' }, { offset: 0.5, transform: 'none', easing: 'ease-in-out' }, { offset: 0.62, transform: 'scale(0.7) rotate(-18deg)', easing: POP }, { offset: 0.76, transform: 'none' }, { offset: 1, transform: 'none' }], T, start);
  },
};

function stage(svg: SVGSVGElement, offset: number) {
  const running: Animation[] = [];
  const s: Stage = {
    svg,
    all: (selector) => [...svg.querySelectorAll<SVGGraphicsElement>(selector)],
    one: (selector) => svg.querySelector<SVGGraphicsElement>(selector)!,
    enter(el, frames, delay, duration = 800, easing = ENTER) {
      running.push(el.animate(frames, { delay: delay + offset, duration, easing, fill: 'backwards' }));
    },
    mask(el, delay, duration = 700) {
      // A panel is as big as its own background: what it clips (Min / Max Delay) doesn't count.
      const box = (/panel|chart|tile/.test(el.getAttribute('class') ?? '') ? el.querySelector('rect')! : el).getBBox();
      const id = `sg-mask-${++clips}`;
      const clip = document.createElementNS(NS, 'clipPath');
      clip.id = id;
      const rect = document.createElementNS(NS, 'rect');
      for (const [k, v] of Object.entries({ x: box.x - 2, y: box.y - 2, width: box.width + 4, height: box.height + 4 })) rect.setAttribute(k, String(v));
      clip.append(rect);
      svg.append(clip);
      const wrap = document.createElementNS(NS, 'g');
      wrap.setAttribute('clip-path', `url(#${id})`);
      el.replaceWith(wrap);
      wrap.append(el);
      s.enter(el, [{ transform: `translateY(${box.height + 4}px)` }, { transform: 'none' }], delay, duration);
    },
    loop(el, frames, period, start, hidden = false) {
      // `hidden` parts (cursors, labels, the light) wait on their first frame; the rest must not, or
      // that frame would override their entrance.
      running.push(el.animate(frames, { delay: start + offset, duration: period, iterations: Infinity, fill: hidden ? 'backwards' : 'none' }));
    },
  };
  return { s, running };
}

async function play(card: HTMLElement, offset: number) {
  const image = card.querySelector('img');
  if (!image || card.dataset.bound) return;
  card.dataset.bound = '';
  const text = await fetch(image.src).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).catch(() => '');
  if (!text) return;
  const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement as unknown as SVGSVGElement;
  if (svg.nodeName !== 'svg') return;
  svg.setAttribute('aria-hidden', 'true');
  image.replaceWith(svg);
  const { s, running } = stage(svg, offset);
  cards[card.dataset.sarge!]?.(s);
  new IntersectionObserver((entries) => {
    const on = entries[entries.length - 1].isIntersecting;
    running.forEach((a) => (on ? a.playState === 'paused' && a.play() : a.playState === 'running' && a.pause()));
  }).observe(card);
}

/** Side by side they enter together, 150ms apart; stacked on a phone, each when it arrives. */
export function bindSarge() {
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  document.querySelectorAll<HTMLElement>('[data-sarge]:not([data-watched])').forEach((card) => {
    card.dataset.watched = '';
    // Fetched a screen ahead, so the entrance starts on time.
    const src = card.querySelector('img')?.src;
    const near = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      if (src) fetch(src).catch(() => undefined);
    }, { rootMargin: '100% 0px' });
    near.observe(card);
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      const stacked = window.matchMedia('(max-width: 767px)').matches;
      play(card, stacked ? 0 : Number(card.dataset.order) * 150);
    }, { threshold: 0.25 });
    seen.observe(card);
  });
}
