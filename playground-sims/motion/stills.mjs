/** node playground-sims/motion/stills.mjs — the phone-size stills (name-phone.webp) that show before a clip arrives.
 *  Run after a poster changes. */
import sharp from 'sharp';
const dir = new URL('../../public/playground/', import.meta.url).pathname;
const widths = { 'oma-1-poster': 360, 'oma-2-poster': 360, 'oma-3-poster': 360, 'dropoff-pin-poster': 560, 'real-plan-poster': 1080, 'sarge/expense': 884, 'sarge/invoice': 884, 'sarge/view360': 884, 'sarge/cash': 884, 'face-scan-poster': 420 };
for (const [name, width] of Object.entries(widths)) {
  const { size } = await sharp(`${dir}${name}.webp`).resize(width, null, { kernel: 'lanczos3' }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${dir}${name}-phone.webp`);
  console.log(name, width, `${Math.round(size / 1024)}K`);
}
