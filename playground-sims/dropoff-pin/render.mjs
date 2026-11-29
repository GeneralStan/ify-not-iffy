/** node playground-sims/dropoff-pin/render.mjs [--at ms,ms out-dir]. The screen only: the page draws the phone (src/lib/device.ts). */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { execFileSync, spawn } from 'node:child_process'; import { pathToFileURL } from 'node:url';
const here = new URL('./', import.meta.url).pathname, root = here + '../../', out = root + 'public/playground/';
const { chromium } = createRequire(root + 'playground-sims/leta-express/package.json')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
await p.goto(pathToFileURL(here + 'index.html').href);
const shot = async (t) => { await p.evaluate((t) => new Promise((r) => { pose(t); requestAnimationFrame(() => requestAnimationFrame(r)); }), t); return p.screenshot({ type: 'png' }); };
if (process.argv[2] === '--at') { for (const t of process.argv[3].split(',').map(Number)) fs.writeFileSync(`${process.argv[4]}/t${t}.png`, await shot(t)); }
else {
  const n = Math.round((await p.evaluate(() => DURATION)) * 60 / 1000), tmp = here + 'master.mkv';
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-r', '60', '-c:v', 'png', '-i', '-', '-c:v', 'ffv1', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) { const png = await shot((i * 1000) / 60); if (i === 0) fs.writeFileSync(here + 'poster.png', png); if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  const col = ['-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', ...col, '-movflags', '+faststart', out + 'dropoff-pin.mp4']);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '33', '-row-mt', '1', '-cpu-used', '3', ...col, out + 'dropoff-pin.webm']);
  fs.unlinkSync(tmp); console.log(n, 'frames');
}
await b.close();
