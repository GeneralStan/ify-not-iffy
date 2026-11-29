/* Plays Figma Motion keyframes outside Figma. A track is [time, value, [easing, params]]; an easing belongs to the
   keyframe it arrives at. Scale and rotation turn about the layer's centre; springs are Apple-style (bounce). */
const bez = (x1, y1, x2, y2) => (x) => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  let a = 0, b = 1, t = x;
  for (let i = 0; i < 30; i++) { t = (a + b) / 2; 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t < x ? (a = t) : (b = t); }
  return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
};
const spring = (bounce) => (x) => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  const z = 1 - bounce, w = 2 * Math.PI, d = w * Math.sqrt(1 - z * z);
  const f = (t) => (z >= 1 ? 1 - Math.exp(-w * t) * (1 + w * t) : 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t)));
  return f(x) + (1 - f(1)) * x * x * x; // lands exactly
};
const ease = (e) => {
  const [type, p] = e ?? [];
  if (type === 'HOLD') return (x) => (x >= 1 ? 1 : 0);
  if (type === 'CUSTOM_SPRING') return spring(p?.bounce ?? 0.25);
  if (type === 'GENTLE') return spring(0.25);
  if (p && 'x1' in p) return bez(p.x1, p.y1, p.x2, p.y2);
  return (x) => x;
};
const mix = (a, b, k) => (typeof a === 'object' ? Object.fromEntries(Object.keys(a).map((i) => [i, mix(a[i], b[i], k)])) : a + (b - a) * k);
const at = (track, t) => {
  if (t <= track[0][0]) return track[0][1];
  for (let i = 1; i < track.length; i++) {
    const [t1, v1, e] = track[i], [t0, v0] = track[i - 1];
    if (t < t1) return mix(v0, v1, ease(e)((t - t0) / (t1 - t0)));
  }
  return track[track.length - 1][1];
};

/* Draws a dumped Figma tree as one SVG and returns pose(t) in seconds. */
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a = {}, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
let clips = 0;
function draw(tree, motion, svg, { text, image, skip, wrap = [] } = {}) {
  const live = [], tracks = [], wraps = {};
  const rgba = (c) => `rgba(${c[0]},${c[1]},${c[2]},${c[3] ?? 1})`;
  const grad = (f, n) => {
    const [type, gt, stops] = f, id = `g${++clips}`;
    const G = el(type.includes('RADIAL') ? 'radialGradient' : 'linearGradient', { id, gradientUnits: 'objectBoundingBox' }, svg);
    const [[a, c, e], [b, d, g]] = gt, D = a * d - b * c, inv = (x, y) => [(d * (x - e) - c * (y - g)) / D, (-b * (x - e) + a * (y - g)) / D];
    const [x1, y1] = inv(0, 0.5), [x2, y2] = inv(1, 0.5);
    for (const [k, v] of Object.entries({ x1, y1, x2, y2 })) G.setAttribute(k, v);
    stops.forEach((s) => el('stop', { offset: s[0], 'stop-color': rgba([s[1], s[2], s[3]].map((v) => Math.round(v * 255))), 'stop-opacity': s[4] ?? 1 }, G));
    return `url(#${id})`;
  };
  const paint = (f, n) => (f && f !== 'IMAGE' ? (typeof f[0] === 'string' ? grad(f, n) : rgba(f)) : 'none');
  const walk = (n, parent) => {
    if (skip?.(n)) return;
    if (wrap.includes(n.id)) parent = wraps[n.id] = el('g', {}, parent);
    if (n.t === 'GROUP') { // a group's children are placed in its parent's space
      const g = el('g', { opacity: n.op }, parent);
      const mask = (n.c ?? []).find((c) => c.mask); let into = g;
      if (mask) { const id = `c${++clips}`, cp = el('clipPath', { id }, g); const [[a, c, e], [b, d, f]] = mask.m; el('rect', { width: mask.w, height: mask.h, transform: `matrix(${a},${b},${c},${d},${e},${f})` }, cp); into = el('g', { 'clip-path': `url(#${id})` }, g); }
      (n.c ?? []).forEach((c) => c !== mask && walk(c, into)); if (motion[n.id]) live.push({ n, g, group: true, k: motion[n.id] }); return;
    }
    const [[a, c, e], [b, d, f]] = n.m, g = el('g', { opacity: n.op }, parent);
    const k = motion[n.id];
    g.setAttribute('transform', `matrix(${a},${b},${c},${d},${e},${f})`);
    if (k) live.push({ n, g, k, base: [a, b, c, d, e, f] });
    const sh = n.eff?.length && n.eff.find?.((x) => x.type === 'DROP_SHADOW'); if (sh && n.f?.length) g.style.filter = `drop-shadow(${sh.offset.x}px ${sh.offset.y}px ${sh.radius / 2}px rgba(${['r', 'g', 'b'].map((q) => Math.round(sh.color[q] * 255))},${sh.color.a}))`;
    let box = g;
    if (n.clip) { const id = `c${++clips}`, cp = el('clipPath', { id }, g); el('rect', { width: n.w, height: n.h, rx: n.r || 0 }, cp); box = el('g', { 'clip-path': `url(#${id})` }, g); }
    const fill = paint(n.f?.[n.f.length - 1], n);
    if (n.f?.[0] === 'IMAGE') image(n, box);
    else if (n.t === 'TEXT' && n.fg) n.fg.forEach(([p, r]) => el('path', { d: p, fill, 'fill-rule': r === 'EVENODD' ? 'evenodd' : 'nonzero' }, box));
    else if (n.t === 'TEXT') text(n, box);
    else if (n.t === 'ELLIPSE') el('ellipse', { cx: n.w / 2, cy: n.h / 2, rx: n.w / 2, ry: n.h / 2, fill }, box);
    else if (n.fg && n.t !== 'FRAME' && n.t !== 'INSTANCE' && n.t !== 'RECTANGLE' && (n.f?.length || n.fills)) n.fg.forEach(([p, r], i) => { el('path', { d: p, fill: n.fills ? paint(n.fills[i]) : fill, 'fill-rule': r === 'EVENODD' ? 'evenodd' : 'nonzero' }, box); }), n.s?.length && el('path', { d: (n.p ?? n.fg).map((p) => p[0]).join(' '), fill: 'none', stroke: paint(n.s[0]), 'stroke-width': Math.max(n.sw, 0.5) }, box);
    else if (n.p && n.s?.length && !n.f?.length) { const p = el('path', { d: n.p[0][0], fill: 'none', stroke: paint(n.s[0]), 'stroke-width': n.sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, box); tracks.push({ n, p, d: n.p[0][0] }); }
    else if (n.p) el('path', { d: n.p.map((p) => p[0]).join(' '), fill, 'fill-rule': n.p[0][1] === 'EVENODD' ? 'evenodd' : 'nonzero' }, box);
    else if (n.f?.length || (n.s?.length && n.t === 'RECTANGLE')) { const i = n.s?.length ? n.sw / 2 : 0; el('rect', { x: i, y: i, width: n.w - 2 * i, height: n.h - 2 * i, rx: Math.max(0, Math.min(n.r || 0, n.h / 2) - i), fill, ...(i ? { stroke: paint(n.s[0]), 'stroke-width': n.sw } : {}) }, box); }
    (n.c ?? []).forEach((ch) => walk(ch, box));
  };
  walk({ ...tree, m: [[1, 0, 0], [0, 1, 0]] }, svg);
  const pose = (t) => {
    for (const { n, g, k, base } of live) {
      const v = (name, or) => (k[name] ? at(k[name], t) : or);
      const xy = v('TRANSLATION_XY', null), s2 = v('SCALE_XY', null);
      const tx = xy ? xy.x : v('TRANSLATION_X', 0), ty = xy ? xy.y : v('TRANSLATION_Y', 0);
      const sx = s2 ? s2.x : v('SCALE_X', 1), sy = s2 ? s2.y : v('SCALE_Y', 1), rot = v('ROTATION', 0);
      if (k.OPACITY) g.setAttribute('opacity', v('OPACITY', 1) * n.op);
      const cx = n.w / 2, cy = n.h / 2;
      if (base) g.setAttribute('transform', `translate(${tx},${ty}) matrix(${base.join(',')}) translate(${cx},${cy}) rotate(${-rot}) scale(${sx},${sy}) translate(${-cx},${-cy})`);
      else { const X = n.m[0][0] * cx + n.m[0][1] * cy + n.m[0][2], Y = n.m[1][0] * cx + n.m[1][1] * cy + n.m[1][2]; g.setAttribute('transform', `translate(${tx},${ty}) translate(${X},${Y}) scale(${sx},${sy}) translate(${-X},${-Y})`); }
      if (k.fills) { const c = at(k.fills, t); g.firstElementChild.setAttribute('fill', `rgb(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)})`); }
    }
    for (const { n, p } of tracks) {
      const k = motion[n.id] ?? {}, L = p.getTotalLength(), a = k.PATH_TRIM_START ? at(k.PATH_TRIM_START, t) : 0, b = k.PATH_TRIM_END ? at(k.PATH_TRIM_END, t) : 1;
      p.setAttribute('visibility', b - a < 0.0005 ? 'hidden' : 'visible');
      p.setAttribute('stroke-dasharray', b - a > 0.9995 ? 'none' : `0 ${a * L} ${(b - a) * L} ${L * 2}`);
    }
  };
  return { pose, tracks, live, wraps };
}
