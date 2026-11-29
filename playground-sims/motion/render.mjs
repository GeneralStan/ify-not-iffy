/** node playground-sims/motion/render.mjs <page> <css w> <css h> <name> <out width[:suffix],...> [--at s,s dir]
 *  Renders each clip in the page's window.CLIPS ({name: [start, seconds]}) frame by frame at 60fps (or window.FPS). */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { execFileSync, spawn } from 'node:child_process'; import { pathToFileURL } from 'node:url';
const root = new URL('../../', import.meta.url).pathname, out = root + 'public/playground/';
const [page, W, H, name, widths, flag, times, dir] = process.argv.slice(2);
const sizes = widths.split(',').map((s) => { const [w, k = ''] = s.split(':'); return { w: +w, k }; });
const { chromium } = createRequire(root + 'playground-sims/leta-express/package.json')('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: sizes[0].w / +W });
p.on('pageerror', (e) => { console.error(String(e)); process.exit(1); });
await p.goto(pathToFileURL(root + page).href); await p.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load())); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); await window.ready; });
const shot = async (t) => { await p.evaluate((t) => new Promise((r) => { pose(t); requestAnimationFrame(() => requestAnimationFrame(r)); }), t); return p.screenshot({ type: 'png' }); };
if (flag === '--at') for (const t of times.split(',')) fs.writeFileSync(`${dir}/${name}-${t}.png`, await shot(+t));
else {
  const fps = (await p.evaluate(() => window.FPS)) ?? 60, clips = await p.evaluate(() => window.CLIPS), poster = await p.evaluate(() => window.POSTER ?? 0);
  fs.writeFileSync(out + name + '-poster.png', await shot(poster)); fs.writeFileSync(out + name + '-start.png', await shot(0));
  for (const [clip, [from, secs]] of Object.entries(clips)) {
    if (process.env.ONLY && process.env.ONLY !== clip) continue;
    const n = Math.round(secs * fps), tmp = `${out}${name}-${clip}.master.mkv`;
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-r', String(fps), '-c:v', 'png', '-i', '-', '-c:v', 'ffv1', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < n; i++) if (!ff.stdin.write(await shot(from + i / fps))) await new Promise((r) => ff.stdin.once('drain', r));
    ff.stdin.end(); await new Promise((r) => ff.on('close', r));
    for (const { w, k } of sizes) {
      const v = ['-vf', `scale=${w}:-2:flags=lanczos:out_color_matrix=bt709`, '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, ...v, '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-tune', 'animation', '-g', String(fps), '-movflags', '+faststart', `${out}${name}-${clip}${k}.mp4`]);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, ...v, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '24', '-row-mt', '1', '-cpu-used', '3', `${out}${name}-${clip}${k}.webm`]);
    }
    fs.unlinkSync(tmp); console.log(name, clip, n, 'frames');
  }
}
await b.close();
