/* Ribbon sway: a drawn line's anchors drift, handles with them (so every joint stays smooth), each a little after the
   one before. The ends never move, so no cap shows. ribbon(track, {a px, dir deg, ph}) returns (t, grow) => bends it. */
function ribbon(T, o, loop = 6) {
  const k = T.d.match(/[MCL]|-?[\d.]+(?:e-?\d+)?/g); let pts = [], j = 0;
  while (j < k.length) { const c = k[j++]; if (c === 'M' || c === 'L') pts.push({ c, p: [[+k[j++], +k[j++]]] }); else pts.push({ c, p: [[+k[j++], +k[j++]], [+k[j++], +k[j++]], [+k[j++], +k[j++]]] }); }
  // A line with too few anchors to ripple is split in halves, which doesn't change its shape.
  while (pts.length < 4) {
    const out = [pts[0]]; const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    for (let i = 1; i < pts.length; i++) { const A = pts[i - 1].p.at(-1), [b, c, d] = pts[i].p, ab = m(A, b), bc = m(b, c), cd = m(c, d), x = m(ab, bc), y = m(bc, cd), z = m(x, y); out.push({ c: 'C', p: [ab, x, z] }, { c: 'C', p: [y, cd, d] }); }
    pts = out;
  }
  const [[a, c], [b, e]] = T.n.m, D = a * e - b * c, inv = (x, y) => [(e * x - c * y) / D, (-b * x + a * y) / D], N = pts.length - 1;
  const turn = (p, q, m) => { const dx = p[0] - q[0], dy = p[1] - q[1], C = Math.cos(m.r), S = Math.sin(m.r); return [q[0] + dx * C - dy * S + m.x, q[1] + dx * S + dy * C + m.y]; };
  return (t, grow) => {
    const move = pts.map((_, i) => {
      if (i === 0 || i === N) return { x: 0, y: 0, r: 0 };
      const ph = 2 * Math.PI * (t / loop + o.ph - i * (o.lag ?? 0.19)), th = (o.dir * Math.PI) / 180, u = o.a * grow * Math.sin(ph), v = o.a * 0.45 * grow * Math.sin(ph + 1.9);
      const [x, y] = inv(u * Math.cos(th) - v * Math.sin(th), u * Math.sin(th) + v * Math.cos(th));
      return { x, y, r: 0.05 * grow * Math.sin(ph + 0.9) };
    });
    T.p.setAttribute('d', pts.map(({ c, p }, i) => {
      const A = p.at(-1); if (c !== 'C') return c + turn(A, A, move[i]).join(' ');
      const B = pts[i - 1].p.at(-1);
      return 'C' + [turn(p[0], B, move[i - 1]), turn(p[1], A, move[i]), turn(A, A, move[i])].map((q) => q.join(' ')).join(' ');
    }).join(' '));
  };
}
const ribbonGrow = (t, start = 0.9, full = 2.4) => { const x = Math.min(1, Math.max(0, (t - start) / (full - start))); return x * x * x * (x * (6 * x - 15) + 10); };
