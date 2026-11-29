"""Godzilla poster: cleans the illustration layer's outer edge with the owner's own flat original.
python3 clean.py <illustration.png> <upper.png> <lower.png> <future.png> <flat original.jpg> <out dir>
Inside the picture nothing changes. In the border band, where no lettering covers the original, its torn edge
replaces the layer's cut edge; under the lettering the band is filled in from its neighbours."""
import sys, cv2, numpy as np
from PIL import Image
ill, up, low, fut = (np.array(Image.open(p).convert('RGBA')) for p in sys.argv[1:5]); jpg = cv2.imread(sys.argv[5]); out = sys.argv[6]
H, W = ill.shape[:2]
def over(*L):
    o = np.full((H, W, 3), 255, np.float32)
    for l in L: a = l[..., 3:] / 255.; o = o * (1 - a) + l[..., :3] * a
    return o.astype(np.uint8)
flat = over(ill, up, low, fut); g1 = cv2.cvtColor(flat, cv2.COLOR_RGB2GRAY); g2 = cv2.cvtColor(jpg, cv2.COLOR_BGR2GRAY)
M = np.float32([[1, 0, -652], [0, 1, -188]])
_, M = cv2.findTransformECC(g1, g2, np.float32(M), cv2.MOTION_AFFINE, (3, 300, 1e-7), None, 5); print('registered', np.round(M, 4).tolist())
orig = cv2.cvtColor(cv2.warpAffine(jpg, cv2.invertAffineTransform(M), (W, H), flags=cv2.INTER_CUBIC, borderValue=(255, 255, 255)), cv2.COLOR_BGR2RGB).astype(np.float32)
a = np.maximum.reduce([l[..., 3] for l in (up, low, fut)]); letters = cv2.dilate((a > 8).astype(np.uint8), np.ones((9, 9))) > 0
red = (orig[..., 0] > 150) & (orig[..., 1] < 90) & (orig[..., 2] < 90); letters |= cv2.dilate(red.astype(np.uint8), np.ones((9, 9))) > 0
core = np.zeros((H, W), np.uint8); cv2.fillPoly(core, [np.int32([(905, 376), (2030, 376), (2050, 400), (2050, 1060), (2020, 1150), (1900, 1245), (1860, 1262), (850, 1262), (806, 1235), (806, 520), (830, 445)])], 255)
near = np.zeros((H, W), np.uint8); cv2.rectangle(near, (725, 290), (2140, 1345), 255, -1)
mn = orig.min(2); oa = np.clip((250 - mn) / 175., 0, 1); oc = np.clip((orig - 255 * (1 - oa[..., None])) / np.maximum(oa[..., None], .06), 0, 255)
rgb = ill[..., :3].astype(np.float32).copy(); al = ill[..., 3] / 255.
band = (near > 0) & (core == 0); use = band & ~letters
rgb[use] = oc[use]; al[use] = oa[use]; al[near == 0] = 0
# the hidden part of the band: colour from the layer where it has any, else from its neighbours; coverage from its neighbours
hid = (band & letters).astype(np.uint8); blank = ((hid > 0) & (ill[..., 3] < 250)).astype(np.uint8)
k = .5; small = lambda x, i=cv2.INTER_AREA: cv2.resize(x, None, fx=k, fy=k, interpolation=i)
fa = cv2.resize(cv2.inpaint(small((al * 255).astype(np.uint8)), small(hid * 255, cv2.INTER_NEAREST), 9, cv2.INPAINT_TELEA), (W, H), interpolation=cv2.INTER_CUBIC) / 255.
fc = cv2.resize(cv2.inpaint(small(rgb.astype(np.uint8)), small(blank * 255, cv2.INTER_NEAREST), 9, cv2.INPAINT_TELEA), (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32)
h = hid > 0; al[h] = np.clip(fa[h], 0, 1); b = blank > 0; rgb[b] = fc[b]
# inside the core the layer is kept; what it lacks there comes from the original, or from its neighbours
miss = (core > 0) & (ill[..., 3] < 250); m1 = miss & ~letters; rgb[m1] = orig[m1]
m2 = (miss & letters).astype(np.uint8); fill = cv2.resize(cv2.inpaint(small(rgb.astype(np.uint8)), small(m2 * 255, cv2.INTER_NEAREST), 9, cv2.INPAINT_TELEA), (W, H), interpolation=cv2.INTER_CUBIC); rgb[m2 > 0] = fill[m2 > 0]
# drop dust
al[core > 0] = np.maximum(al[core > 0], 1.0); n, lab, st, _ = cv2.connectedComponentsWithStats((al > .05).astype(np.uint8)); keep = 1 + np.argmax(st[1:, 4]); al[lab != keep] = 0
res = np.dstack([np.clip(rgb, 0, 255), al * 255]).astype(np.uint8)
Image.fromarray(res).save(out + '/ill-clean.png')
# the lettering: drop the faint ghost beside the G (anything not touching solid letters), then export at 1280 x 800: bigger and the tilted layers shimmer
def tidy(l):
    solid = cv2.morphologyEx((l[..., 3] > 200).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5))); n, lab, st, _ = cv2.connectedComponentsWithStats(solid)
    keep = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 60]).astype(np.uint8); o = l.copy(); o[..., 3][cv2.dilate(keep, np.ones((11, 11))) == 0] = 0; return o
for name, l in (('upper', tidy(up)), ('lower', tidy(low)), ('future', fut)):
    Image.fromarray(l).resize((1280, 800), Image.LANCZOS).save(f'{out}/{name}.webp', quality=88, method=6)
