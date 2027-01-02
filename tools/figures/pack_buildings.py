"""Pack rendered buildings: pack_buildings.py <raw dir> <web dir>. One sheet for each side and stage, and one of shadows. Needs Pillow."""
import json, os, struct, sys
from multiprocessing import Pool
from PIL import Image
raw, web = sys.argv[1:]; SCALE = float(os.environ['SCALE']); out = web + '/art/buildings'; os.makedirs(out, exist_ok=True)
PAD = 70  # as in buildings.cpp
NAMES = ['town', 'barr', 'range', 'stable', 'mill', 'lumber', 'mine', 'chapel', 'school', 'monast', 'castle', 'wonder', 'smith', 'siege', 'dock'] + [f'h{i}' for i in range(7)] + [f'wa{i}' for i in range(18)] + ['lad0', 'lad1', 'lad2', 'gatex', 'gatexo', 'gatey', 'gateyo', 'tower']

def load(name, civ, st):
    d = open(f'{raw}/{name}.{civ}.{st}.raw', 'rb').read(); w, h, half, above, hh, n = struct.unpack('6i', d[:24]); fires = struct.unpack(f'{n * 2}f', d[24:24 + n * 8]); o = 24 + n * 8; spots = []
    for _ in range(2): k, = struct.unpack('i', d[o:o + 4]); spots.append([round(v, 1) for v in struct.unpack(f'{k * 2}f', d[o + 4:o + 4 + k * 8])]); o += 4 + k * 8
    return Image.frombytes('RGBA', (w, h), d[o:o + w * h * 4]), Image.frombytes('L', ((half + PAD) * 2, hh), d[o + w * h * 4:]), half, above, [[round(v, 1) for v in fires], *spots]

def pack(items, width):  # tallest first, in rows; returns the sheet size and {key: (x, y)}
    x = y = row = 0; at = {}
    for key, im in sorted(items, key=lambda i: -i[1].height):
        if x + im.width + 2 > width: x, y, row = 0, y + row + 2, 0
        at[key] = (x, y); x += im.width + 2; row = max(row, im.height)
    return y + row, at

def sheet(job):
    name, keys = job; items, info, shadows = [], {}, []
    for k in keys:
        im, sh, half, above, fires = load(*k); b = im.getchannel('A').getbbox(); im = im.crop(b); items.append((k, im)); s = sh.getbbox() or (0, 0, 1, 1); sh = sh.crop(s); sh = sh.resize((max(1, sh.width // 2), max(1, sh.height // 2)), Image.BOX); shadows.append((k, sh)); info[k] = [im.width, im.height, round(half * SCALE) - b[0], round(above * SCALE) - b[1], half + PAD - s[0], above - s[1], *fires]
    h, at = pack(items, 2048); big = Image.new('RGBA', (2048, h))
    for k, im in items: big.paste(im, at[k])
    big.save(f'{out}/{name}.webp', quality=86, alpha_quality=92, method=5); return name, at, info, shadows

if __name__ == '__main__':
    jobs = [(f'{c}{s}', [(n, c, s) for n in NAMES]) for c in 'bf' for s in range(7)] + [(f'{c}t{t}', [(f'town{t}', c, s) for s in range(7)]) for c in 'bf' for t in (1, 2, 4)] + [('farm', [('farm', 'b', s) for s in range(5)]), ('flags', [('flag', c, s) for c in 'bf' for s in range(16)])]
    meta, shadows = {'scale': SCALE, 'at': {}}, []
    with Pool(4) as pool: done = pool.map(sheet, jobs)
    for *_, sh in done: shadows += [s for s in sh if s[0][0] != 'flag']
    h, sat = pack(shadows, 2048); im = Image.new('RGBA', (2048, h), (16, 12, 6, 0))
    for k, s in shadows: im.paste(Image.merge('RGBA', [Image.new('L', s.size, v) for v in (16, 12, 6)] + [s]), sat[k])
    im.save(f'{out}/shadows.webp', quality=70, method=5); size = dict((k, s.size) for k, s in shadows)
    for name, at, info, _ in done:
        if name == 'flags': meta['flags'] = {c: [[*at['flag', c, s], *info['flag', c, s][:4]] for s in range(16)] for c in 'bf'}; continue
        for k, v in info.items(): meta['at'][f'{k[0]}.{k[1]}.{k[2]}'] = [name, *at[k], *v[:4], *sat[k], *size[k], *v[4:]]
    open(web + '/buildings.js', 'w').write('// Where each building stage sits in art/buildings, its shadow, and where its fires burn. Written by tools/figures/pack_buildings.py.\nwindow.BUILDINGS=' + json.dumps(meta, separators=(',', ':')) + ';\n')
