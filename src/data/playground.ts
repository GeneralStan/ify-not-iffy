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
 * around it on desktop. The caption sits 12 below the tile, outside it. Add a piece with `image` (an imported
 * asset) or `video` (files in public/, played by StudyMedia), and `aspect` (width / height of the
 * preview) so it sits in the tile uncropped.
 */
import type { ImageMetadata } from 'astro';
import type { Finish } from '../lib/device';

export const playgroundHead = {
  title: 'Playground',
  lead: 'Client work, side projects and explorations',
};

export const categories = ['Motion', 'Product', 'Illustration'] as const;
export type Category = (typeof categories)[number];

export type RowType = 'full' | 'two' | 'three' | 'bento';

/** Row order, repeated as needed. Change these to try other rhythms. */
export const rowPattern: { desktop: RowType[]; mobile: RowType[] } = {
  desktop: ['full', 'two', 'full', 'bento'],
  mobile: ['full', 'two', 'full', 'full'],
};

export interface Piece {
  title: string;
  /** The one line shown under the tile. */
  caption: string;
  categories: Category[];
  /** Preview width / height; the preview is fitted inside the tile without cropping. */
  aspect: number;
  image?: ImageMetadata;
  video?: { src: string; webm: string; poster: string };
  /** A picture in public/, with its own crop for phones. */
  still?: { src: string; phone: string };
  /** The video is a phone screen (402 x 874): the page draws the phone around it, `fit` of the preview's height. */
  device?: { finish: Finish; fit?: number };
  /** The video holds its first frame this long (ms) each time it is reached, then plays from the start. */
  hold?: number;
  /** The media has no background of its own (an alpha video), so it sits straight on the tile. */
  transparent?: boolean;
  /** A stand-in until the real piece is added (an empty tile with its name). */
  placeholder?: boolean;
  /** The medal badges (Figma 4179:24004): gold, silver and bronze drifting across the tile, each
      turning like a coin. Fills the tile instead of sitting at `aspect`. */
  badges?: boolean;
  /** Takes a full row of its own wherever it falls, at every filter and screen size. */
  ownRow?: boolean;
  /** The same, on phones only. */
  ownRowPhone?: boolean;
  /** The media runs to the tile's edges, with no margin. Phones: the tile takes the media's shape. */
  edge?: boolean;
  /** Two rendered clips, an opening then a loop (src/components/EnterLoop.astro): the files' name. */
  clips?: { name: string; phone?: boolean };
  /** A component of its own that fills the tile. */
  live?: 'voice' | 'godzilla' | 'oma' | 'safari';
  /** What a live piece is, for people who can't see it. */
  about?: string;
  /** Rises into place from a tilt, once, when it comes into view. */
  tilt?: boolean;
  /** The Sarge feature bento (src/components/SargeBento.astro), at its natural height. */
  sarge?: boolean;
}

const PHONE = 9 / 19.5;
const SCREEN = 16 / 10;

export const pieces: Piece[] = [
  {
    // Face scan: the "Start face scan" onboarding screen (wrinkle, acne and oily-skin nodes pinned to a
    // smiling, winking face), 4 s loop. The screen alone, cropped from playground-sims/face-scan's render.
    title: 'Face scan', caption: 'Onboarding face scan for a skincare app',
    categories: ['Motion', 'Product'],
    aspect: 960 / 1232,
    transparent: true,
    device: { finish: 'lavender', fit: 0.925 },
    tilt: true,
    video: {
      src: '/playground/face-scan.mp4',
      webm: '/playground/face-scan.webm',
      poster: '/playground/face-scan-poster.webp',
    },
  },
  { title: 'Medal badges', caption: 'Reward Badges', categories: ['Motion', 'Illustration'], aspect: 1, badges: true },
  {
    // Clutch app icon (owner's Icon Composer artwork) on a Home Screen, in our own phone frame, cropped to
    // its corner. playground-sims/clutch-icon. The phone crop is framed for its taller tile.
    title: 'Clutch app icon', caption: 'App icon for Clutch, made in Icon Composer',
    categories: ['Product', 'Illustration'],
    aspect: 604 / 520,
    edge: true,
    still: { src: '/playground/clutch-icon.webp', phone: '/playground/clutch-icon-phone.webp' },
  },
  {
    // LETA Express home entrance, recorded from playground-sims/leta-express with no background:
    // VP9-alpha WebM and HEVC-alpha MP4, 640x822 (record.mjs --bg transparent).
    title: 'LETA Express home entrance', caption: 'Opening animation for the LETA Express home screen',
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
    // Figma 4432:14571 re-rendered from its own layers and Motion keyframes at 2480 wide, plus a ribbon sway on
    // the lines (playground-sims/real-plan).
    title: 'A real plan for clear skin', caption: 'Skincare brand visual',
    categories: ['Motion'],
    aspect: 1200 / 675,
    ownRow: true,
    edge: true,
    clips: { name: 'real-plan' },
  },
  {
    // Drop-off PIN (Figma 4405:50433), rendered frame by frame by playground-sims/dropoff-pin.
    title: 'Drop-off PIN', caption: 'Vehicle maintenance app',
    categories: ['Motion', 'Product'],
    aspect: 1 / 2,
    transparent: true,
    ownRow: true,
    device: { finish: 'mist', fit: 0.98 },
    hold: 2500,
    video: {
      src: '/playground/dropoff-pin.mp4',
      poster: '/playground/dropoff-pin-poster.webp',
    },
  },
  { title: 'Voice recorder', caption: 'Record a voice note', categories: ['Product', 'Motion'], aspect: 375 / 400, live: 'voice', ownRowPhone: true },
  {
    title: 'Godzilla attacks the Motherland', caption: 'Hand drawn illustration',
    about: 'Poster: Godzilla wades towards a cable-stayed bridge in a lightning storm, under “Godzilla attacks the Motherland! The future”.',
    categories: ['Motion', 'Illustration'],
    aspect: 8 / 5,
    edge: true,
    live: 'godzilla', ownRowPhone: true,
  },
  {
    // Figma 4491:18910, drawn live from its own paths (src/components/TalentSafari.astro): the logo outline opens
    // out from the middle of its paths, then the wordmark and words rise in.
    title: 'Talent Safari', caption: 'Talent Safari branding',
    about: 'Talent Safari: the logo, a figure drawn in a lime outline, beside “One nest, diverse people” on dark green.',
    categories: ['Motion', 'Illustration'],
    aspect: 16 / 9,
    ownRow: true,
    edge: true,
    live: 'safari',
  },
  {
    title: 'Oma app', caption: 'Onboarding for a skin care app',
    about: 'Three Oma screens in phones: the splash, a before and after, and a budget question.',
    categories: ['Motion', 'Product'],
    aspect: 1160 / 560,
    ownRow: true,
    live: 'oma',
  },
  { title: 'Sarge feature bento', caption: 'Finance landing page bentos', categories: ['Motion', 'Product'], aspect: 1240 / 929, ownRow: true, sarge: true },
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
