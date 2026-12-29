"""Pack rendered figures into sprite sheets: pack.py <raw dir> <web dir>. Needs Pillow."""
import json, os, struct, sys
from PIL import Image
raw, web = sys.argv[1:]
SCALE = float(os.environ.get('SCALE', 3.5))
os.makedirs(web + '/art/people', exist_ok=True)

def frames(path):
    data, i = open(path, 'rb').read(), 0
    while i < len(data):
        anim, f, d, w, h = struct.unpack('5i', data[i:i + 20]); i += 20
        yield anim, f, d, Image.frombytes('RGBA', (w, h), data[i:i + w * h * 4]); i += w * h * 4

def sheet(name, items, width, scale):  # items: (key, image); the feet stand at 29, 56 in world pixels
    cut = []
    for key, im in items:
        x0, y0, x1, y1 = im.getchannel('A').getbbox(); cut.append((key, im.crop((x0, y0, x1, y1)), int(29 * scale) - x0, int(56 * scale) - y0))
    cut.sort(key=lambda c: -c[1].height); x = y = row = 0; at = {}
    for key, im, ox, oy in cut:
        if x + im.width + 2 > width: x, y, row = 0, y + row + 2, 0
        at[key] = [x, y, im.width, im.height, ox, oy]; x += im.width + 2; row = max(row, im.height)
    out = Image.new('RGBA', (width, y + row))
    for key, im, *_ in cut: out.paste(im, tuple(at[key][:2]))
    out.save(f'{web}/art/people/{name}.webp', quality=86, alpha_quality=92, method=5)
    return [n for k in sorted(at) for n in at[k]]

meta = {'scale': SCALE, 'big': 10, 'sheets': {}}; portraits = []
only = os.environ.get('ONLY')
sets = sorted({f.split('.')[0] for f in os.listdir(raw) if f[0] in 'vs' and f.endswith('.raw') and '.p.' not in f})
def one(s):
    out = {}
    for group, anims in ({'base': [0, 1], 'work': range(2, 9), 'load': range(9, 14)} if s[0] == 'v' else {'base': [0, 1, 14]}).items():
        items = [((a, f, d), im) for a in anims for _, f, d, im in frames(f'{raw}/{s}.{a}.raw')]
        out[f'{s}-{group}'] = sheet(f'{s}-{group}', items, 2048 if s[0] == 'v' else 1536, SCALE)
    return out
if __name__ == '__main__':
    from multiprocessing import Pool
    with Pool(4) as pool:
        for o in pool.map(one, sets): meta['sheets'].update(o)
    meta['sheets']['portraits'] = sheet('portraits', [((i,), next(frames(f'{raw}/{s}.p.raw'))[3]) for i, s in enumerate(sets)], 2048, 10)
    meta['sets'] = sets
    open(web + '/people.js', 'w').write('// Where each frame sits in art/people. Written by tools/figures/pack.py.\nwindow.PEOPLE=' + json.dumps(meta, separators=(',', ':')) + ';\n')
