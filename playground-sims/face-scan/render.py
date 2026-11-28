#!/usr/bin/env python3
"""
Bake the Face scan clip into an iPhone 17 Lavender bezel for the Playground card.

  python3 render.py <screen.mp4> <bezel.png> <out-dir>

- screen.mp4: the 4 s looping screen recording (804x1748, 1.5x the iPhone 17 screen).
- bezel.png:  Apple Design Resources "iPhone 17 / Lavender" portrait bezel (1350x2760, screen slot
              +72+69, 1206x2622). Not stored in this repo (see README.md for the licence).
- Output: face-scan.mp4, face-scan.webm, face-scan-poster.webp in <out-dir>.

Same canvas shape and tile colour as LETA Express (960x1232 is 640x822 at 1.5x), phone about 92% of
the canvas height, soft shadow, background #F6F6F1 (--color-stone-50, the Playground tile).
"""
import subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

src, bezel_path, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)

W, H = 960, 1232
BG = (246, 246, 241, 255)
PHONE_H = round(H * 0.925)
SLOT = (72, 69, 1206, 2622)

bezel = Image.open(bezel_path).convert('RGBA')
scale = PHONE_H / bezel.height
bw, bh = round(bezel.width * scale), PHONE_H
bezel_s = bezel.resize((bw, bh), Image.Resampling.LANCZOS)
sx, sy, sw, sh = (round(v * scale) for v in SLOT)
ox, oy = (W - bw) // 2, (H - bh) // 2

# The bezel's screen hole has rounded corners but the slot is a rectangle, so mask the screen to the
# hole itself (flood-fill the transparent area from the centre, grown 2 px so it tucks under the bezel).
hole = bezel.split()[-1].point(lambda v: 255 if v < 20 else 0)
ImageDraw.floodfill(hole, (bezel.width // 2, bezel.height // 2), 128)
hole = hole.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(5))
mask = hole.resize((bw, bh), Image.Resampling.LANCZOS)

# Shadow (same family as the LETA phone: soft, low, bluish).
shadow_layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
a = bezel_s.split()[-1].point(lambda v: int(v * 0.30))
sh_img = Image.new('RGBA', bezel_s.size, (16, 24, 40, 0))
sh_img.putalpha(a)
shadow_layer.paste(sh_img, (ox, oy + 22), sh_img)
shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(22))
base = Image.alpha_composite(Image.new('RGBA', (W, H), BG), shadow_layer)

tmp = Path(tempfile.mkdtemp())
raw = tmp / 'raw'; comp = tmp / 'comp'; raw.mkdir(); comp.mkdir()
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(src), str(raw / 'f%04d.png')], check=True)
frames = sorted(raw.glob('f*.png'))
print('frames', len(frames))
for i, f in enumerate(frames):
    scr = Image.open(f).convert('RGBA').resize((sw, sh), Image.Resampling.LANCZOS)
    dev = Image.new('RGBA', (bw, bh), (0, 0, 0, 0))
    dev.paste(scr, (sx, sy))
    dev.putalpha(ImageChops.multiply(dev.split()[-1], mask))
    dev = Image.alpha_composite(dev, bezel_s)
    frame = base.copy()
    frame.alpha_composite(dev, (ox, oy))
    frame.convert('RGB').save(comp / f'f{i+1:04d}.png')

fps = '24'
common = ['-framerate', fps, '-i', str(comp / 'f%04d.png'), '-vf', 'format=yuv420p', '-an']
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *common, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20',
                '-tune', 'animation', '-movflags', '+faststart', str(out / 'face-scan.mp4')], check=True)
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *common, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0',
                '-row-mt', '1', '-deadline', 'good', str(out / 'face-scan.webm')], check=True)
# Poster: the settled wink-free neutral-to-smile frame (1.3 s), for <video poster> and reduced motion.
Image.open(comp / f'f{round(1.3 * 24) + 1:04d}.png').save(out / 'face-scan-poster.webp', 'WEBP', quality=88)
print('done', out)
