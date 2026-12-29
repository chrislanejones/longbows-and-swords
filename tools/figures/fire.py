"""Paint the looping fire and smoke: fire.py <web dir>. Needs Pillow and numpy."""
import sys
import numpy as np
from PIL import Image
FR, rng = 16, np.random.default_rng(5)

def noise(x, y, period, grid):  # value noise, repeating every `period` cells upwards so that the loop has no seam
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); a, b = x - x0, y - y0; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    g = lambda i, j: grid[(y0 + j) % period, (x0 + i) % grid.shape[1]]
    return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b

def field(x, y, t, grids):  # three octaves, the finer ones rising faster
    return sum(noise(x * k + 40, y * k - t * p, p, gr) * w for k, p, w, gr in grids)

def fire(w, h, seed):
    r = np.random.default_rng(seed); grids = [(3, 3, .5, r.random((3, 97))), (6.5, 7, .32, r.random((7, 97))), (13, 14, .18, r.random((14, 97)))]
    X, Y = np.meshgrid((np.arange(w) + .5) / w * 2 - 1, 1 - (np.arange(h) + .5) / h); out = []
    for f in range(FR):
        t = f / FR; n = field(X * .9, Y * 1.5, t, grids); sway = (field(X * .2 + 7, Y * .8, t, grids[:1]) - .25) * Y * .9; x = X + sway
        body = np.sqrt(np.clip(Y * 9, 0, 1)) * np.clip(1.02 - Y, 0, 1) ** .8 * .72; edge = body * (.35 + n * 1.25) - np.abs(x) - np.clip(Y - .25, 0, 1) * (1 - n) * .55
        c = np.clip(edge * 4.2, 0, 1); heat = np.clip(edge * 1.55 + (n - .5) * .75 + .34 - Y * .42, 0, 1) * c
        rgb = np.stack([np.clip(heat * 2.1 + .25, 0, 1), np.clip(heat ** 1.35 * 1.12, 0, 1), np.clip(heat ** 3.2 * .8, 0, 1)], -1); a = c ** .8 * np.clip((1 - np.abs(X)) * 6, 0, 1) * np.clip((1 - Y) * 5, 0, 1)
        out.append(np.dstack([rgb, a]))
    return out

def smoke(w, h, seed):
    r = np.random.default_rng(seed); grids = [(2, 2, .5, r.random((2, 97))), (4.5, 5, .32, r.random((5, 97))), (9, 9, .18, r.random((9, 97)))]
    X, Y = np.meshgrid((np.arange(w) + .5) / w * 2 - 1, 1 - (np.arange(h) + .5) / h); out = []
    for f in range(FR):
        t = f / FR; n = field(X * .8, Y * 1.6, t, grids); drift = Y * .32 + (field(X * .2 + 3, Y * .7, t, grids[:1]) - .25) * .6 * Y; d = np.abs(X + .3 - drift * 1.5) / (.13 + Y * .5)
        a = np.clip((1.05 - d) * 1.2 + (n - .5) * 2.4, 0, 1) * np.clip(Y * 5, 0, 1) * np.clip((1 - Y) * 1.7, 0, 1) * np.clip((1 - np.abs(X)) * 4, 0, 1) * .8; g = .05 + n * .2 + Y * .12; out.append(np.dstack([g * 1.04, g, g * .97, a]))
    return out

rows = [np.hstack(fire(100, 150, 3)), np.hstack(fire(100, 150, 11)), np.hstack(smoke(100, 150, 4))]
Image.fromarray((np.vstack(rows) * 255).astype('uint8'), 'RGBA').save(sys.argv[1] + '/art/fire.webp', quality=88, method=5)
