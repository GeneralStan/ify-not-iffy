"""Godzilla poster: splits the cleaned illustration (clean.py) into sky, lightning, three helicopters and Godzilla.
python3 split.py <ill-clean.png> <out dir> [preview.png]. What a part covered is filled from around it; it only shows as
slivers while the poster turns. Stacked flat, the layers add up to the illustration."""
import sys, cv2, numpy as np
from PIL import Image
im = np.array(Image.open(sys.argv[1]).convert('RGBA')); out = sys.argv[2]
rgb, A = im[..., :3].copy(), im[..., 3]; H, W = A.shape; hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV); mx, mn = rgb.max(2).astype(int), rgb.min(2).astype(int)
E = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
def area(x, y, X, Y): z = np.zeros((H, W), np.uint8); z[y:Y, x:X] = 1; return z
def big(m, least): n, l, st, _ = cv2.connectedComponentsWithStats(m); return np.isin(l, [i for i in range(1, n) if st[i, 4] >= least]).astype(np.uint8)
def holes(m, most):
    inv = 1 - m; n, l, st, _ = cv2.connectedComponentsWithStats(inv); return m | np.isin(l, [i for i in range(1, n) if st[i, 4] < most]).astype(np.uint8)
blur = lambda m, s: cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)
# Godzilla: the green, and the ink that touches it
z = area(1490, 490, 2125, 1300); green = big(((hsv[..., 0] > 52) & (hsv[..., 0] < 88) & (hsv[..., 1] > 60) & (mx > 45) & (A > 120)).astype(np.uint8) & z, 120)
ink = ((mx < 46) & (A > 120)).astype(np.uint8) & z & cv2.dilate(green, E(23))
god = cv2.morphologyEx(green | ink, cv2.MORPH_CLOSE, E(11)); god[(mn > 120) & (np.arange(W)[None] < 1660)] = 0
god = big(god, 350); god = holes(god, 2500); god = cv2.morphologyEx(god, cv2.MORPH_OPEN, E(5)); god[A < 60] = 0
bridge = area(1480, 1000, 1648, 1095); god[(bridge > 0) & (cv2.dilate(green, E(9)) == 0)] = 0; god = big(god, 350)
# a feathered skirt of water at the legs, so the waves stay in front of them
skirt = cv2.dilate(god, E(91)) & area(1440, 1060, 1800, 1260) & (1 - god); wet = ((hsv[..., 0] > 85) & (hsv[..., 0] < 125) & (mx > 90)).astype(np.uint8)
dist = cv2.distanceTransform(1 - god, cv2.DIST_L2, 5); skirtA = np.clip(1 - dist / 44., 0, 1) * blur(cv2.morphologyEx(wet, cv2.MORPH_CLOSE, E(15)), 3) * area(1440, 1060, 1800, 1260) * (A / 255.); skirtA[god > 0] = 0
godA = np.maximum(blur(god, .9), skirtA) * np.clip((2096 - np.arange(W)[None]) / 46., 0, 1)
# helicopters, one layer each
copters = {}
for name, r in (('heli-near', (790, 555, 1150, 775)), ('heli-mid', (1325, 450, 1540, 615)), ('heli-far', (1800, 375, 2045, 510))):
    warm = (rgb[..., 2].astype(int) - rgb[..., 0].astype(int) < 20) | (mx < 40)
    m = (warm & (mn < 105)).astype(np.uint8) & area(*r); m = big(cv2.morphologyEx(m, cv2.MORPH_CLOSE, E(5)), 150); m = holes(m, 700); copters[name] = m
hel = np.maximum.reduce(list(copters.values()))
# lightning: what is brighter than the sky around it
sky = cv2.GaussianBlur(cv2.medianBlur(np.where(cv2.dilate(hel, E(13))[..., None] > 0, cv2.medianBlur(rgb, 101), rgb).max(2), 151), (0, 0), 24).astype(int)
la = np.clip((mx - sky - 26) / 110., 0, 1) * area(850, 372, 1800, 800) * (1 - area(1180, 722, 1360, 800)) * (1 - cv2.dilate(hel, E(3))) * (1 - cv2.dilate(god, E(9)))
core = big((la > .2).astype(np.uint8), 420); core[:384, :1190] = 0; la = la * blur(cv2.dilate(core, E(27)), 5); la[la < .02] = 0
# what is left: fill behind every part
hole = (cv2.dilate(god, E(27)) * (1 - bridge * (1 - cv2.dilate(god, E(9))))) | cv2.dilate(cv2.morphologyEx(hel, cv2.MORPH_CLOSE, E(21)), E(21)) | cv2.dilate((la > .03).astype(np.uint8), E(15))
src = rgb.copy(); dark = (A < 250); src[dark] = cv2.medianBlur(rgb, 21)[dark]
k = .5; s = lambda a, i=cv2.INTER_AREA: cv2.resize(a, None, fx=k, fy=k, interpolation=i)
near = cv2.resize(cv2.inpaint(s(src), s(hole * 255, cv2.INTER_NEAREST), 7, cv2.INPAINT_TELEA), (W, H), interpolation=cv2.INTER_CUBIC)
# behind Godzilla: the sky and sea of the same height, so no far-away colour or ink is dragged in
blue = (hsv[..., 0] > 95) & (hsv[..., 0] < 125) & (A > 250) & (hole == 0) & (hsv[..., 1] > 90) & (mx < 215); row = np.zeros((H, 3), np.float32)
for y in range(300, 1320):
    p = rgb[y, 1240:1490][blue[y, 1240:1490]]; row[y] = np.median(p, 0) if len(p) > 12 and not 985 < y < 1105 else row[y - 1]
row = cv2.GaussianBlur(row[:, None], (1, 0), 0, sigmaY=10)[:, 0] if False else np.stack([np.convolve(np.pad(row[:, c], 20, 'edge'), np.hanning(41) / np.hanning(41).sum(), 'valid') for c in range(3)], 1)
behind = blur(cv2.dilate(god, E(27)) * (1 - bridge * (1 - cv2.dilate(god, E(9)))), 4)[..., None]; near = near * (1 - behind) + np.repeat(row[:, None], W, 1) * behind
bg = np.where(hole[..., None] > 0, near, rgb)
layers = {'sky': (bg, A / 255.), 'lightning': (np.clip((rgb - bg * (1 - la[..., None])) / np.maximum(la[..., None], .12), 0, 255), la)}
for name, m in copters.items(): layers[name] = (rgb, blur(m, .9))
layers['godzilla'] = (rgb, godA * np.where(god > 0, np.maximum(A / 255., .0), 1))
flat = np.zeros((H, W, 3), np.float32) + (247, 194, 100)
for name, (c, a) in layers.items():
    a = np.clip(a, 0, 1).astype(np.float32); c = np.clip(c, 0, 255).astype(np.float32); flat = flat * (1 - a[..., None]) + c * a[..., None]
    Image.fromarray(np.dstack([c, a * 255]).astype(np.uint8)).resize((1280, 800), Image.LANCZOS).save(f'{out}/{name}.webp', quality=88, method=6); layers[name] = (c, a)
want = rgb * (A[..., None] / 255.) + np.float32((247, 194, 100)) * (1 - A[..., None] / 255.); d = np.abs(flat - want).max(2); print('flat pose: pixels off by more than 24: %.3f%%' % ((d > 24).mean() * 100))
if len(sys.argv) > 3:
    o = Image.new('RGB', (1500, 1060)); grp = [(['sky'], (247, 194, 100)), (['godzilla'], (255, 0, 255)), (['heli-near', 'heli-mid', 'heli-far'], (255, 255, 255)), (['lightning'], (20, 24, 60))]
    for j, (ns, c) in enumerate(grp):
        b = np.zeros((H, W, 3), np.float32) + c
        for n in ns: b = b * (1 - layers[n][1][..., None]) + layers[n][0] * layers[n][1][..., None]
        o.paste(Image.fromarray(b.astype(np.uint8)).crop((700, 290, 2200, 1350)).resize((750, 530)), ((j % 2) * 750, (j // 2) * 530))
    o.save(sys.argv[3])
