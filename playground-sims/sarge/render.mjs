/** Renders each card frame by frame: node playground-sims/sarge/render.mjs.
 *  Every frame sets every animation's time, so a slow screenshot can't drop or repeat one. 60fps, captured at 3x and
 *  encoded at 1178 wide (2x desktop, 3x phone): bigger clips made Safari drop frames with several playing. */
import { createRequire, stripTypeScriptTypes } from 'node:module'; import fs from 'node:fs'; import { execFileSync, spawn } from 'node:child_process';
const root = new URL('../../', import.meta.url).pathname;
const { chromium } = createRequire(root + 'playground-sims/leta-express/package.json')('playwright');
const js = stripTypeScriptTypes(fs.readFileSync(root + 'playground-sims/sarge/timeline.ts', 'utf8')).replace(/export (const|function)/g, '$1') + '\nwindow.T = { stage, cards, ENTER_MS, LOOP_MS };';
const H = { expense: 473, view360: 371, invoice: 392, cash: 494 }, FPS = 60, W = 589, DPR = 3;
const out = root + 'public/playground/sarge/'; fs.mkdirSync(out, { recursive: true });
const only = process.argv[2]?.split(','); const b = await chromium.launch();
for (const [k, h] of Object.entries(H).filter(([k]) => !only || only.includes(k))) {
  const p = await b.newPage({ viewport: { width: W, height: h }, deviceScaleFactor: DPR });
  await p.setContent(`<body style="margin:0;background:#05040f;overflow:hidden">${fs.readFileSync(`${root}playground-sims/sarge/svg/${k}.svg`, 'utf8')}`);
  await p.addScriptTag({ content: js });
  const { ENTER_MS, LOOP_MS } = await p.evaluate((k) => { const svg = document.querySelector('svg'); svg.style.display = 'block'; const { s, running } = T.stage(svg); T.cards[k](s); window.R = running; running.forEach((a) => a.pause()); return { ENTER_MS: T.ENTER_MS, LOOP_MS: T.LOOP_MS }; }, k);
  const shot = async (ms) => { await p.evaluate((ms) => new Promise((r) => { window.R.forEach((a) => (a.currentTime = ms)); requestAnimationFrame(() => requestAnimationFrame(r)); }), ms); return p.screenshot({ type: 'png' }); };
  for (const [name, from, ms] of [['enter', 0, ENTER_MS], ['loop', ENTER_MS, LOOP_MS]]) {
    const even = ['-vf', 'scale=1178:-2:flags=lanczos'];
    const col = ['-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
    const tmp = `${out}${k}-${name}.master.mkv`;
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-r', String(FPS), '-c:v', 'png', '-i', '-', '-c:v', 'ffv1', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round((ms / 1000) * FPS);
    for (let i = 0; i < n; i++) { const png = await shot(from + (i * 1000) / FPS); if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, ...even, '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-tune', 'animation', '-g', '60', ...col, '-movflags', '+faststart', `${out}${k}-${name}.mp4`]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, ...even, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '24', '-row-mt', '1', '-cpu-used', '3', ...col, `${out}${k}-${name}.webm`]);
    fs.unlinkSync(tmp); console.log(k, name, n, 'frames');
  }
  await p.close();
}
await b.close();
