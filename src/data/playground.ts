/**
 * Playground (Figma "Playground — layout explorations", Variation D: rows + filters).
 * A centred heading with filter pills, then the pieces laid out in rows. Each row is one of four
 * types, and the order of types is set per breakpoint below, so the rhythm can be changed freely:
 * - full:  one tile across the whole width
 * - two:   two tiles side by side
 * - three: three tiles, 32 apart (phones: a sideways swipe strip)
 * - bento: one big tile beside two stacked
 * Filtering keeps only the matching pieces and lays them out again with the same row order.
 *
 * Tiles (Figma component "Playground Tile"): Stone/50, the preview centred with at least 40 clear
 * around it on desktop, and a one-line caption 16 below it. Add a piece with `image` (an imported
 * asset) or `video` (files in public/, played by StudyMedia), and `aspect` (width / height of the
 * preview) so it sits in the tile uncropped.
 */
import type { ImageMetadata } from 'astro';

export const playgroundHead = {
  title: 'Built in my spare time',
  lead: '1M+ tokens burnt, 7,000 Github commits & counting',
};

export const categories = ['Motion', 'Product', '3D', 'Illustration'] as const;
export type Category = (typeof categories)[number];

export type RowType = 'full' | 'two' | 'three' | 'bento';

/** Row order, repeated as needed. Change these to try other rhythms. */
export const rowPattern: { desktop: RowType[]; mobile: RowType[] } = {
  desktop: ['full', 'two', 'full', 'bento', 'three'],
  mobile: ['full', 'two', 'full', 'bento', 'three'],
};

export interface Piece {
  title: string;
  categories: Category[];
  /** Preview width / height; the preview is fitted inside the tile without cropping. */
  aspect: number;
  image?: ImageMetadata;
  video?: { src: string; webm: string; poster: string };
  /** The media has no background of its own (an alpha video), so it sits straight on the tile. */
  transparent?: boolean;
  /** A stand-in until the real piece is added (an empty tile with its name). */
  placeholder?: boolean;
  /** The medal badges (Figma 4179:24004): gold, silver and bronze drifting across the tile, each
      turning like a coin. Fills the tile instead of sitting at `aspect`. */
  badges?: boolean;
  /** Takes a full row of its own wherever it falls, at every filter and screen size. */
  ownRow?: boolean;
  /** The media runs to the tile's edges, with no margin. Phones: the tile takes the media's shape. */
  edge?: boolean;
  /** The Sarge feature bento (src/components/SargeBento.astro), at its natural height. */
  sarge?: boolean;
}

const PHONE = 9 / 19.5;
const SCREEN = 16 / 10;

export const pieces: Piece[] = [
  {
    // Face scan: the "Start face scan" onboarding screen (wrinkle, acne and oily-skin nodes pinned to a
    // smiling, winking face) baked into an iPhone 17 Lavender bezel on the tile colour (#F6F6F1), the
    // same canvas shape as LETA Express (960x1232 is 640x822 at 1.5x). H.264 MP4 + VP9 WebM, 4 s loop,
    // rendered by playground-sims/face-scan/render.py. The bezel is Apple's: see playground-sims/face-scan/README.md.
    title: 'Face scan',
    categories: ['Motion', 'Product'],
    aspect: 960 / 1232,
    transparent: true,
    video: {
      src: '/playground/face-scan.mp4',
      webm: '/playground/face-scan.webm',
      poster: '/playground/face-scan-poster.webp',
    },
  },
  { title: 'Medal badges', categories: ['Motion', 'Illustration'], aspect: 1, badges: true },
  { title: '3D piece', categories: ['3D'], aspect: 1, placeholder: true },
  {
    // LETA Express home entrance, recorded from playground-sims/leta-express with no background:
    // VP9-alpha WebM and HEVC-alpha MP4, 640x822 (record.mjs --bg transparent).
    title: 'LETA Express home entrance',
    categories: ['Motion', 'Product'],
    aspect: 640 / 822,
    transparent: true,
    video: {
      src: '/playground/leta-express.mp4',
      webm: '/playground/leta-express.webm',
      poster: '/playground/leta-express-poster.webp',
    },
  },
  {
    // "Real plan(Final).mp4" (1200 x 676, 60fps), re-encoded. Frame K.
    title: 'A real plan for clear skin',
    categories: ['Motion'],
    aspect: 1200 / 676,
    ownRow: true,
    edge: true,
    video: {
      src: '/playground/real-plan.mp4',
      webm: '/playground/real-plan.webm',
      poster: '/playground/real-plan-poster.webp',
    },
  },
  { title: 'Sarge feature bento', categories: ['Motion', 'Product'], aspect: 1240 / 929, ownRow: true, sarge: true },
  { title: 'Motion piece', categories: ['Motion'], aspect: PHONE, placeholder: true },
  { title: 'Product piece', categories: ['Product'], aspect: PHONE, placeholder: true },
  { title: '3D piece', categories: ['3D'], aspect: SCREEN, placeholder: true },
  { title: 'Illustration', categories: ['Illustration'], aspect: SCREEN, placeholder: true },
  { title: 'Motion piece', categories: ['Motion'], aspect: SCREEN, placeholder: true },
];

const SIZE: Record<RowType, number> = { full: 1, two: 2, three: 3, bento: 3 };

/**
 * Split `count` tiles into rows following `pattern` (repeated). When fewer tiles are left than the
 * next row needs, the largest row type that fits takes them (three or bento → two → full).
 * Shared by the page (first render) and its script (filters and breakpoint changes).
 */
export function layoutRows(count: number, pattern: RowType[], own: boolean[] = []): Array<{ type: RowType; size: number }> {
  const rows: Array<{ type: RowType; size: number }> = [];
  let left = count;
  let i = 0;
  while (left > 0) {
    const at = count - left;
    if (own[at]) {
      // A piece with its own row takes the place of a full row if one is due, else it is added.
      if (pattern[i % pattern.length] === 'full') i += 1;
      rows.push({ type: 'full', size: 1 });
      left -= 1;
      continue;
    }
    // A row never runs past the next piece that needs its own.
    const next = own.indexOf(true, at);
    const room = next < 0 ? left : next - at;
    let type = pattern[i % pattern.length];
    i += 1;
    if (SIZE[type] > room) type = room >= 2 ? 'two' : 'full';
    rows.push({ type, size: SIZE[type] });
    left -= SIZE[type];
  }
  return rows;
}
