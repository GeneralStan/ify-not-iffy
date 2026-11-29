/** Build-time helpers for media in public/: versioned addresses, the encodings a clip comes in, and previews small
    enough to ship inside the page. docs/slow-connections.md. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { withBase } from './url';

const onDisk = (src: string) => path.join(process.cwd(), 'public', src);
const versions = new Map<string, string>();

/** The file's address with its content in it (?v=), so a device can keep it for good and never show an old one. */
export function asset(src: string): string {
  const file = onDisk(src);
  const key = `${file}:${fs.statSync(file).mtimeMs}`;
  if (!versions.has(key)) versions.set(key, createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8));
  return `${withBase(src)}?v=${versions.get(key)}`;
}

/** The phone-size still beside a poster, if there is one (playground-sims/motion/stills.mjs). */
export function phoneStill(src: string): string | undefined {
  const phone = src.replace(/\.webp$/, '-phone.webp');
  return fs.existsSync(onDisk(phone)) ? asset(phone) : undefined;
}

export type Encodings = Partial<Record<'av1' | 'hevc' | 'h264' | 'vp9', string>>;

/** Every encoding a clip exists in: name.av1.mp4, name.hevc.mp4, name.mp4 (H.264) and name.webm (VP9), and the same
    with -phone for smaller screens. */
export function clipFiles(name: string): { full: Encodings; phone?: Encodings } {
  const set = (stem: string): Encodings => {
    const found: Encodings = {};
    for (const [kind, ext] of [['av1', '.av1.mp4'], ['hevc', '.hevc.mp4'], ['h264', '.mp4'], ['vp9', '.webm']] as const) {
      if (fs.existsSync(onDisk(stem + ext))) found[kind] = asset(stem + ext);
    }
    return found;
  };
  const phone = set(`${name}-phone`);
  return Object.keys(phone).length ? { full: set(name), phone } : { full: set(name) };
}

const previews = new Map<string, Promise<string>>();

/** A 24px picture as a data URI (about 300 bytes): what shows, blurred, before the real one arrives. */
export function preview(src: string): Promise<string> {
  if (!previews.has(src))
    previews.set(
      src,
      sharp(onDisk(src))
        .resize(24, 24, { fit: 'inside' })
        .webp({ quality: 45, alphaQuality: 60 })
        .toBuffer()
        .then((data) => `data:image/webp;base64,${data.toString('base64')}`),
    );
  return previews.get(src)!;
}

/** The same for pictures stacked on one canvas (the Godzilla poster's layers). */
export function previewStack(srcs: string[]): Promise<string> {
  const key = srcs.join('|');
  if (!previews.has(key))
    previews.set(
      key,
      sharp(onDisk(srcs[0]))
        .composite(srcs.slice(1).map((src) => ({ input: onDisk(src) })))
        .png()
        .toBuffer()
        .then((flat) => sharp(flat).resize(24, 24, { fit: 'inside' }).webp({ quality: 45, alphaQuality: 60 }).toBuffer())
        .then((data) => `data:image/webp;base64,${data.toString('base64')}`),
    );
  return previews.get(key)!;
}
