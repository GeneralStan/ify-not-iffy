/* The three Oma screens (Figma 4430:13895): their own Figma Motion, plus the owner's additions (Nov 29, 2026):
   1. the logo draws itself along its own strokes; the lines sway once drawn; the avatar pops out to its corner at 4s and back in at 8s;
   2. the photos drift apart and together every 8.1s; the blue line sways once drawn;
   3. avatar, then the bubble growing from its tail and swinging down to level with the question, then the cards, then coins dropping in; every
      8s, over the splash's drifting blurs (24s, so three rounds make the loop). */
const TREE = SCREENS.find((t) => t.n === 'Mockup ' + SCREEN), svg = document.getElementById('s'), top2 = document.getElementById('top');
const find = (n, f) => (f(n) ? n : (n.c ?? []).reduce((a, c) => a ?? find(c, f), null));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const inOut = bez(0.42, 0, 0.58, 1), outE = bez(0, 0, 0.58, 1), seg = (t, a, d, e = (x) => x) => e(clamp((t - a) / d));
const bounce = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
const image = (n, g) => el('image', { href: n.id === '4430:13420' ? 'before.png' : 'after.png', width: n.w, height: n.h, preserveAspectRatio: 'xMidYMid slice' }, g);
const chrome = (n) => /^(Status bar|Home Indicator)$/.test(n.n);
const bubble = '4153:17386', avatar3 = '4153:17377', cards = ['4153:17397', '4153:17407', '4153:17419', '4153:17434', '4153:17454'];
const coins = cards.map((id) => { const card = find(TREE, (n) => n.id === id); const out = []; const walk = (n) => { if (n.n === 'Union') out.push(n.id); (n.c ?? []).forEach(walk); }; if (card) walk(card); return out; });
const wrap = SCREEN === 2 ? ['4430:13417', '4430:13422'] : SCREEN === 3 ? [bubble, avatar3, ...cards, ...coins.flat(), '4153:17455'] : [];
// Screen 1's avatar is moved here, not by the timeline: its slide-in repeats.
const av = MOTION['4430:13472'];
const motion = { ...MOTION }; const BLOBS = { '4153:17371': '4430:13464', '4153:17372': '4430:13465', '4153:17373': '4430:13466', '4153:17374': '4430:13467' };
if (SCREEN === 3) for (const id in BLOBS) motion[id] = MOTION[BLOBS[id]];
 if (SCREEN === 1) { delete motion['4430:13472']; delete motion['4430:13470']; } // avatar and logo: below
const topSection = '4153:17460', edges = ['4153:17461', '4153:17466'];
const main = draw(TREE, motion, svg, { image, wrap: SCREEN === 1 ? ['4430:13472'] : wrap, skip: (n) => chrome(n) || n.id === topSection || n.id === edges[1] || n.n === 'Rectangle 40' || n.n === 'Glass Effect' || n.n === 'Symbol' });
const over = { ...TREE, c: [] }; const collect = (n) => { if (chrome(n) || n.id === topSection) over.c.push(n); else if (n.t === 'FRAME') (n.c ?? []).forEach(collect); }; collect(TREE);
draw(over, {}, top2, { image, skip: (n) => n.n === 'Gradient Mask' || n.n === 'Blur' || n.n === 'Glass Effect' });
// The body is two halves; a hair of its own colour closes the line between them.
svg.querySelectorAll('path[fill="rgba(216,180,254,1)"]').forEach((p) => (p.setAttribute('stroke', '#d8b4fe'), p.setAttribute('stroke-width', 0.8)));
// The frosted background: the blobs, blurred, under the 20% wash.
if (SCREEN !== 2) {
  const f = el('filter', { id: 'frost', filterUnits: 'userSpaceOnUse', x: -300, y: -300, width: 1002, height: 1474 }, svg); el('feGaussianBlur', { stdDeviation: SCREEN === 1 ? 46 : 60 }, f);
  const bg = find(TREE, (n) => n.n === 'BG'); const first = svg.querySelector('path'); const box = first.closest('g').parentNode; const g = el('g', { filter: 'url(#frost)' });
  [...box.children].filter((c) => c.tagName === 'g').forEach((c) => g.append(c)); box.append(g);
}
if (SCREEN === 3) { const e = document.getElementById('edge'); e.style.display = 'block'; e.innerHTML = [[0.6, 5, 35], [1.2, 30, 60], [2.2, 55, 90]].map(([b, a, z]) => `<i style="--b:${b}px;--a:${a}%;--z:${z}%"></i>`).join(''); }
// Screen 1's lines sway once drawn, as in Real Plan, smaller. 6s fits the 24s loop.
const SWAY = { 1: [{ a: 9, dir: 160, ph: 0.2 }, { a: 9, dir: 40, ph: 0.55 }, { a: 6, dir: 110, ph: 0.85, lag: 0.08 }], 2: [{ a: 10, dir: 35, ph: 0.3, lag: 0.12 }] }[SCREEN];
const bend = SWAY ? main.tracks.map((T, i) => ribbon(T, SWAY[i], SCREEN === 2 ? 6.075 : 6)) : [];
const sway = (t) => { bend.forEach((f) => f(t, ribbonGrow(t))); main.pose(t); };
// Screen 3's blurs drift as screen 1's do (the same four shapes, the same keyframes).
const drift = main.live.filter((l) => l.n.id in BLOBS);
// A coin's centre and foot, in its own space's parent.
const place = (id) => { const n = find(TREE, (q) => q.id === id), [[a, c, e], [b, d, f]] = n.m, x = n.w / 2, y = n.h / 2; return { x: a * x + c * y + e, y: b * x + d * y + f }; };
const stacks = coins.map((ids) => ids.map((id) => ({ id, ...place(id) })).sort((p, q) => q.y - p.y)); // lowest lands first
/* A dropped coin: falls, squashes as it lands, hops twice, smaller each time, and stops rocking. */
const FALL = 0.36, HOPS = [[0.24, 9], [0.16, 3.2]];
function coinAt(u, side) {
  if (u <= 0) return { y: -1, r: 0, q: 1 };
  if (u < FALL) return { y: -(1 - (u / FALL) ** 2), r: side * 34 * (1 - u / FALL), q: 1.06 };
  let v = u - FALL, rock = side * 7 * Math.exp(-v * 7) * Math.sin(v * 22), q = 1 - 0.3 * Math.exp(-v * 16) * Math.cos(v * 30);
  for (const [d, h] of HOPS) { if (v < d) return { hop: h * 4 * (v / d) * (1 - v / d), y: 0, r: rock, q }; v -= d; }
  return { y: 0, r: rock, q };
}
// Screen 1's logo draws itself in place: a brush in each letter's mask travels along the letter's own strokes
// (logo-strokes.js), all three letters at once, over 1.1s from 0.15s. The brush runs slim so it doesn't touch the next
// stroke, and fills out once its stroke is done. It replaces the file's scale-in and plays once, in the opening.
const pens = [], LOGO_AT = 0.15, LOGO_END = 1.35;
let logoPaths = [];
if (SCREEN === 1) {
  const logo = find(TREE, (n) => n.n === 'Oma Logo Vector');
  logoPaths = [...svg.querySelectorAll('path')].filter((p) => logo.fg.some(([d]) => d === p.getAttribute('d'))).sort((p, q) => p.getBBox().x - q.getBBox().x);
  // [start, seconds, when it fills out] for each stroke, in logo-strokes.js order
  const TIMES = [[0, 1.1, 0.55], [0, 0.35, 0.5], [0.3, 0.4, 0.66], [0.65, 0.45, 0.94], [0, 0.65, 0.96], [0.55, 0.55, 0.96]];
  'Oma'.split('').forEach((c, i) => {
    const m = el('mask', { id: 'pen-' + c, maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: 170, height: 90 }, svg);
    STROKES.forEach(([letter, P], k) => { if (letter === c) { const e = el('path', { d: smoothPath(P), fill: 'none', stroke: '#fff', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, m); pens.push({ e, len: e.getTotalLength(), time: TIMES[k], slim: c === 'O' ? 7.6 : 6.7 }); } });
  });
}
const reveal = (t) => {
  logoPaths.forEach((p, i) => (t < LOGO_END ? p.setAttribute('mask', `url(#pen-${'Oma'[i]})`) : p.removeAttribute('mask')));
  pens.forEach(({ e, len, time: [at0, d, full], slim }) => {
    const k = seg(t - LOGO_AT, at0, d, inOut);
    e.setAttribute('visibility', k <= 0 ? 'hidden' : 'visible'); e.setAttribute('stroke-dasharray', k >= 1 ? 'none' : `${k * len} 9999`);
    e.setAttribute('stroke-width', lerp(slim, 9.4, seg(t - LOGO_AT, full, 0.16, inOut)));
  });
};
const W = main.wraps, tf = (id, s) => W[id] && W[id].setAttribute('transform', s), op = (id, v) => W[id] && W[id].setAttribute('opacity', v);
window.CLIPS = { 1: { open: [0, 8], loop: [8, 24] }, 2: { open: [0, 8.1], loop: [8.1, 24.3] }, 3: { loop: [0, 24] } }[SCREEN];
window.POSTER = { 1: 3, 2: 3, 3: 5 }[SCREEN];
window.pose = (t) => {
  if (SCREEN === 1) {
    // blobs loop every 24s; eyes every 6s from each arrival; lines and logo draw once
    main.pose(t); sway(t); reveal(t); const blink = t % 8;
    for (const { n, g, k, base } of main.live) {
      const eye = n.id === '4430:13476' || n.id === '4430:13477', blob = n.n.startsWith('Ellipse'); if (!eye && !blob) continue;
      const u = blob ? t % 24 : blink % 6, v = (q, o) => (k[q] ? at(k[q], u) : o), xy = v('TRANSLATION_XY', { x: 0, y: v('TRANSLATION_Y', 0) }), s = v('SCALE_XY', { x: v('SCALE_X', 1), y: v('SCALE_Y', 1) });
      g.setAttribute('transform', `translate(${xy.x},${xy.y}) matrix(${base.join(',')}) translate(${n.w / 2},${n.h / 2}) scale(${s.x},${s.y}) translate(${-n.w / 2},${-n.h / 2})`);
    }
    const u = t % 8, inn = u < 0.7 ? at(av.TRANSLATION_X, u) / 300 : 0, out = seg(u, 4, 0.7, inOut), away = u >= 4 ? out : inn;
    const b = u % 6, ty = u < 0.7 ? 0 : at(av.TRANSLATION_Y, b < 0.7 ? 6 : b), sx = at(av.SCALE_X, b), sy = at(av.SCALE_Y, b);
    tf('4430:13472', `translate(${300 * away},${250 * away + (u >= 0.7 ? ty : 0)}) translate(342,882) scale(${sx},${sy}) translate(-342,-882)`);
    op('4430:13472', u < 0.15 ? at(av.OPACITY, u) : 1);
  }
  if (SCREEN === 2) {
    main.pose(t); sway(t); const k = (1 - Math.cos((2 * Math.PI * t) / 8.1)) / 2;
    tf('4430:13417', `translate(${-34 * k},${-5 * k}) rotate(${-4 * k} 95 331)`); tf('4430:13422', `translate(${34 * k},${4 * k}) rotate(${4 * k} 310 330)`);
  }
  if (SCREEN === 3) {
    main.pose(t % 6); const all = t; t = t % 8;
    const exit = (d) => seg(t, 7.05 + d, 0.55, bez(0.5, 0, 0.75, 0));
    const a = 1 - seg(t, 0.15, 0.75, spring(0.4)) + exit(0.25); tf(avatar3, `translate(${130 * a},0)`);
    // The bubble grows out of its tail while it swings down to level: one slow ease each, no bounce, and the swing
    // lands a little after the size. Size is set from how far its left edge may reach, so a tilted bubble (whose
    // corner reaches further) stays inside the 16px margin without ever being clamped, which is what used to jerk.
    const grow = seg(t, 0.7, 0.312, bez(0.3, 0.2, 0.5, 1)), fall = seg(t, 0.718, 0.384, bez(0.36, 0.1, 0.5, 1)), leave = exit(0.2);
    const deg = 20 * (1 - fall) + 14 * leave, th = (deg * Math.PI) / 180, reach = 333 / (333 * Math.cos(th) + 172.6 * Math.sin(th));
    const size = Math.max(1e-4, grow * reach * (1 - leave));
    tf(bubble, `translate(333.5,6) rotate(${deg}) scale(${size}) translate(-333,-6)`); op(bubble, seg(t, 0.7, 0.16) * (1 - seg(t, 7.6, 0.15)));
    cards.forEach((id, i) => {
      const at0 = 0.98 + i * 0.13, k = 1 - seg(t, at0, 0.8, spring(0.3)), x = exit((4 - i) * 0.04), s = 1 - 0.08 * Math.max(0, k);
      const c = find(TREE, (n) => n.id === id), cx = 184, cy = c.m[1][2] + c.h / 2;
      tf(id, `translate(0,${260 * k + 420 * x}) translate(${cx},${cy}) scale(${s}) translate(${-cx},${-cy})`); op(id, seg(t, at0, 0.18) * (1 - seg(t, 7.35 + (4 - i) * 0.04, 0.2)));
      stacks[i].forEach((coin, j) => {
        const p = coinAt(t - (at0 + 0.62 + j * 0.1), j % 2 ? -1 : 1), foot = coin.y + 6;
        tf(coin.id, `translate(0,${78 * p.y - (p.hop ?? 0)}) translate(${coin.x},${foot}) scale(${2 - p.q > 1 ? 1 + (1 - p.q) * 0.45 : 1},${p.q}) rotate(${p.r} 0 -6) translate(${-coin.x},${-foot})`);
      });
    });
    const p = seg(t, 2.55, 0.5, spring(0.4)); tf('4153:17455', `translate(31,29) scale(${Math.max(p, 0.0001)}) translate(-31,-29)`);
    drift.forEach(({ n, g, k, base }) => { const xy = at(k.TRANSLATION_XY, all % 24), q = at(k.SCALE_XY, all % 24); g.setAttribute('transform', `translate(${xy.x},${xy.y}) matrix(${base.join(',')}) translate(${n.w / 2},${n.h / 2}) scale(${q.x},${q.y}) translate(${-n.w / 2},${-n.h / 2})`); });
  }
};
pose(0);
