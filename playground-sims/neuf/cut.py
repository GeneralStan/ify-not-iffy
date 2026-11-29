"""Cut the nine Neuf frames out of their white: the background and the open gaps between the arms go clear, the arms
and rings keep their white, so the construction drawing behind shows only where the design is open.
usage: cut.py <dir with the original neuf-N.webp> <output dir>   (numpy, Pillow, scipy)"""
import sys
import numpy as np
from math import cos, sin, radians
from PIL import Image
from scipy import ndimage as nd
src, out = sys.argv[1:3]
C, NORMAL, RING3 = (557.2, 302.7), 29.25, (554.3, 306.2)
for i in range(1, 10):
    rgb = np.asarray(Image.open(f'{src}/neuf-{i}.webp').convert('RGB')).astype(float)
    grey = np.asarray(Image.open(f'{src}/neuf-{i}.webp').convert('L')).astype(float)
    H, W = grey.shape
    Y, X = np.mgrid[:H, :W]
    dx, dy = X - C[0], Y - C[1]
    band = np.zeros((H, W), bool)
    for k in range(9):
        t = radians(NORMAL + 40 * k)
        q = dx * cos(t) + dy * sin(t)
        band |= (q > 27) & (q < 48)
    lab, n = nd.label(grey > 150)
    ids = range(n + 1)
    border = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    size, frac = nd.sum(lab > 0, lab, ids), nd.mean(band, lab, ids)
    ring = np.hypot(X - RING3[0], Y - RING3[1])
    inring = nd.mean(((ring > 141) & (ring < 176)) | ((ring > 86) & (ring < 110)), lab, ids)
    opens = np.zeros(n + 1, bool)
    for j in range(1, n + 1):
        opens[j] = j in border or (size[j] > 100 and frac[j] < 0.5 and not (i == 3 and inring[j] > 0.7))
    # Every ink pixel takes the side of the white nearest to it, so edges are cut with their own softness.
    near = nd.distance_transform_edt(lab == 0, return_distances=False, return_indices=True)
    open_px = opens[lab[near[0], near[1]]]
    ink = np.clip((254 - grey) / (254 - 22), 0, 1)
    ink[ink < 0.08] = 0
    # Dust: specks of ink that touch nothing, well clear of the design.
    dust, m = nd.label(ink > 0.08)
    ds = nd.sum(ink > 0, dust, range(m + 1))
    dr = nd.minimum(np.hypot(dx, dy), dust, range(m + 1))
    reach = 178 if i in (2, 4, 6) else 250
    ink[np.isin(dust, [j for j in range(1, m + 1) if dr[j] > reach or (ds[j] < 6 and dr[j] > 60)])] = 0
    navy = np.median(rgb[grey < 40], axis=0)
    a = np.where(open_px, ink, 1.0)
    a = np.where((np.hypot(dx, dy) > 262) & (ink == 0), 0, a)
    col = np.where(open_px[..., None], navy, rgb)
    img = Image.fromarray(np.dstack([col, a * 255]).round().astype(np.uint8))
    img.save(f'{out}/neuf-{i}.webp', quality=88, alpha_quality=95, method=6, exact=False)
    print(i, 'navy', navy, 'clear %.2f' % (a == 0).mean())
