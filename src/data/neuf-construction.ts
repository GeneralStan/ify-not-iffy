/** The drawing the Neuf mark is built on, measured from the nine hand-drawn frames (1112 x 592 canvas).
    Every arm edge lies on one of three parallel lines (27.4, 37.1 and 47.2 from the centre), repeated every 40°, and
    every end and ring lies on a circle round the same centre. `frames` lists the designs (1-9) that use each part. */
export const W = 1112;
export const H = 592;
const CX = 556.9;
const CY = 302.8;
const NORMAL = 29.25;
const OFFSETS = [27.4, 37.1, 47.2];
/** Long enough to leave the canvas from anywhere in it. */
const REACH = 900;

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const LONG = [1, 3, 5, 7, 8, 9];
const SHORT = [1, 2, 4, 6];
/** An arm crosses two of the lines' halves: designs 5 and 9 draw only the first, design 6 only the second. */
const FIRST = [1, 2, 3, 4, 5, 7, 8, 9];
const SECOND = [1, 2, 3, 4, 6, 7, 8];

const rad = (deg: number) => (deg * Math.PI) / 180;
const r2 = (n: number) => Math.round(n * 100) / 100;
const at = (r: number, deg: number) => ({ x: r2(CX + r * Math.cos(rad(deg))), y: r2(CY + r * Math.sin(rad(deg))) });

export const centre = { x: CX, y: CY };

/** Concentric circles, from the middle out. */
export const circles: { r: number; frames: number[] }[] = [
  { r: 19, frames: [3, 4] },
  { r: 28, frames: ALL },
  { r: 47.2, frames: ALL },
  { r: 64, frames: [6, 9] },
  { r: 80, frames: [7] },
  { r: 110, frames: [3] },
  { r: 143, frames: [3] },
  { r: 157, frames: [7] },
  { r: 171.2, frames: [1, 2, 4, 5, 6, 7] },
  { r: 243, frames: LONG },
  { r: 271.8, frames: [] },
];

/** Each line as two rays from its closest point to the centre, so a half that a design doesn't use can stay faint. */
export const rays = Array.from({ length: 9 }, (_, k) => NORMAL + 40 * k).flatMap((deg) =>
  OFFSETS.flatMap((q) =>
    [1, -1].map((side) => {
      const foot = at(q, deg);
      return {
        x1: foot.x,
        y1: foot.y,
        x2: r2(foot.x - side * Math.sin(rad(deg)) * REACH),
        y2: r2(foot.y + side * Math.cos(rad(deg)) * REACH),
        frames: side === 1 ? FIRST : SECOND,
      };
    }),
  ),
);

/** Where the outer lines meet a circle, on the side a design uses. */
const corners = (r: number, side: 1 | -1, frames: number[]) =>
  Array.from({ length: 9 }, (_, k) => ({
    ...at(r, NORMAL + 40 * k + (side * Math.acos(47.2 / r) * 180) / Math.PI),
    r,
    frames,
  }));
const both = (a: number[], b: number[]) => a.filter((n) => b.includes(n));

/** Points: the arms' corners, and where the outer lines cross beyond each tip. */
export const points = [
  ...corners(171.2, 1, both(SHORT, FIRST)),
  ...corners(171.2, -1, both(SHORT, SECOND)),
  ...corners(243, 1, both(LONG, FIRST)),
  ...corners(243, -1, both(LONG, SECOND)),
  ...Array.from({ length: 9 }, (_, k) => ({ ...at(47.2 / Math.cos(rad(80)), NORMAL + 40 * k + 80), r: 271.8, frames: [] as number[] })),
];
