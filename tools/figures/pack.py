"""Pack rendered figures into sprite sheets: pack.py <raw dir> <web dir>. Needs Pillow."""
import json, os, re, struct, sys
from PIL import Image
raw, web = sys.argv[1:]
SCALE = float(os.environ.get('SCALE', 3.5))
os.makedirs(web + '/art/people', exist_ok=True)

FOOT = [0]
def frames(path):
    data, i = open(path, 'rb').read(), 0
    while i < len(data):
        anim, f, d, w, h = struct.unpack('5i', data[i:i + 20]); FOOT[0], = struct.unpack('i', data[i + 20:i + 24]); i += 24
        im = Image.frombytes('RGBA', (w, h), data[i:i + w * h * 4]); im.info['foot'] = FOOT[0]; yield anim, f, d, im; i += w * h * 4

def sheet(name, items, width, scale, folder='people'):  # items: (key, image); the feet stand in the middle, `foot` rows down
    cut = []
    for key, im in items:
        x0, y0, x1, y1 = im.getchannel('A').getbbox(); cut.append((key, im.crop((x0, y0, x1, y1)), im.width // 2 - x0, im.info.get('foot', FOOT[0]) - y0))
    cut.sort(key=lambda c: -c[1].height); x = y = row = 0; at = {}
    for key, im, ox, oy in cut:
        if x + im.width + 2 > width: x, y, row = 0, y + row + 2, 0
        at[key] = [x, y, im.width, im.height, ox, oy]; x += im.width + 2; row = max(row, im.height)
    out = Image.new('RGBA', (width, y + row))
    for key, im, *_ in cut: out.paste(im, tuple(at[key][:2]))
    out.save(f'{web}/art/{folder}/{name}.webp', quality=86, alpha_quality=92, method=5)
    return [n for k in sorted(at) for n in at[k]]

meta = {'scale': SCALE, 'big': 10, 'sheets': {}, 'beasts': {}}
if os.path.exists(web + '/people.js'): meta = json.loads(open(web + '/people.js').read().split('window.PEOPLE=')[1].rstrip().rstrip(';'))
sets = sorted({f.split('.')[0] for f in os.listdir(raw) if f[0] in 'vs' and f[1].isdigit() and f.endswith('.raw') and '.p.' not in f})
def one(s):
    out = {}
    for group, anims in ({'base': [0, 1], 'work': [*range(2, 9), 15, 16], 'load': range(9, 14), 'stone': [18], 'fall': [17]} if s[0] == 'v' else {'base': [0, 1, 14], 'fall': [17]}).items():
        if not all(os.path.exists(f'{raw}/{s}.{a}.raw') for a in anims): continue  # not rendered this time: the sheet stays as it is
        items = [((a, f, d), im) for a in anims for _, f, d, im in frames(f'{raw}/{s}.{a}.raw')]
        out[f'{s}-{group}'] = sheet(f'{s}-{group}', items, 1536 if re.match(r's\d[bf]|s2|s46|s47', s) else 2048, SCALE)
    return out
def beasts(s): # stag and doe in eight facings, with their own shadows; the goat's mill and the balloon in 128 steps
    if s in ('goatmill', 'balloonb', 'balloonf', 'wreck', 'crabs', 'lobsters', 'mussels'): return {s: sheet(s, [((f,), im) for _, f, _, im in frames(f'{raw}/{s}.0.raw')], 2048, SCALE, 'nature')}
    return {s: sheet(s, [((a, f, d), im) for a in range(4) if os.path.exists(f'{raw}/{s}.{a}.raw') for _, f, d, im in frames(f'{raw}/{s}.{a}.raw')], 2048, SCALE, 'nature')}
if __name__ == '__main__':
    os.makedirs(web + '/art/nature', exist_ok=True)
    from multiprocessing import Pool
    with Pool(4) as pool:
        for o in pool.map(one, sets): meta['sheets'].update(o)
        for o in pool.map(beasts, [s for s in ('stag', 'doe', 'goatmill', 'dog', 'hen', 'gator', 'duck', 'boar', 'fox', 'hare', 'goat', 'balloonb', 'balloonf', 'wreck', 'crabs', 'lobsters', 'mussels') if os.path.exists(f'{raw}/{s}.0.raw')]): meta['beasts'].update(o)
    sets = sorted({k.split('-')[0] for k in meta['sheets'] if '-' in k})  # everyone, whether rendered this time or not
    if all(os.path.exists(f'{raw}/{s}.p.raw') for s in sets):
        meta['sets'] = sets; meta['sheets']['portraits'] = sheet('portraits', [((i,), next(frames(f'{raw}/{s}.p.raw'))[3]) for i, s in enumerate(sets)], 2048, 10)
    open(web + '/people.js', 'w').write('// Where each frame sits in art/people. Written by tools/figures/pack.py.\nwindow.PEOPLE=' + json.dumps(meta, separators=(',', ':')) + ';\n')
