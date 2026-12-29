"""Pack the rendered land: pack_land.py <raw dir> <web dir>. Eight patches of ground, one sheet of rocks and plants, one of
their shadows, and one of birds. The ground goes into a script, web/soil.js, because its pixels are read by the page, which
browsers forbid for picture files when the game is opened straight from disk. Needs Pillow."""
import base64, io, json, os, struct, sys
from PIL import Image
from pack_buildings import pack
raw, web = sys.argv[1:]; SCALE = float(os.environ['SCALE']); out = web + '/art/nature'; os.makedirs(out, exist_ok=True)
GROUND = ['grass', 'dry', 'meadow', 'road', 'cobbles', 'bank', 'water', 'rock']
def read(k):
    d = open(f'{raw}/{k}.raw', 'rb').read(); w, h, half, above, hh = struct.unpack('5i', d[:20]); o = 20 + w * h * 4; return Image.frombytes('RGBA', (w, h), d[20:o]), half, above, hh, d[o:]
soil = {}
for i, name in enumerate(GROUND):  # the picture, and under it at half the size how high each spot stands
    im = read(f'ground{i}.0')[0]; h = im.getchannel('A').resize((im.width // 2, im.height // 2), Image.BOX); big = Image.new('RGB', (im.width, im.height * 3 // 2)); big.paste(im.convert('RGB'), (0, 0)); big.paste(Image.merge('RGB', [h] * 3), (0, im.height)); f = io.BytesIO(); big.save(f, 'webp', quality=72, method=6); soil[name] = 'data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode()
open(web + '/soil.js', 'w').write('// The eight patches of ground. Written by tools/figures/pack_land.py.\nwindow.SOIL=' + json.dumps(soil) + ';\n')
def sheet(items, name, width, quality):
    h, at = pack(items, width); big = Image.new('RGBA', (width, h))
    for k, im in items: big.paste(im, at[k])
    big.save(f'{out}/{name}.webp', quality=quality, alpha_quality=92, method=5); return at
things, birds, shadows, info = [], [], [], {}
for f in sorted(os.listdir(raw)):
    if not f.endswith('.raw') or f.startswith('ground'): continue
    k = f[:-4]; im, half, above, hh, s = read(k); b = im.getchannel('A').getbbox(); im = im.crop(b); (birds if k.startswith('bird') else things).append((k, im)); info[k] = [im.width, im.height, round(half * SCALE) - b[0], round(above * SCALE) - b[1]]
    sh = Image.frombytes('L', (half * 2, hh), s); q = sh.getbbox(); sh = sh.crop(q); sh = sh.resize((max(1, sh.width // 2), max(1, sh.height // 2)), Image.BOX); shadows.append((k, sh)); info[k] += [sh.width, sh.height, half - q[0], above - q[1]]
at = sheet(things, 'land', 1536, 88) | sheet(birds, 'birds', 2048, 84)
h, sat = pack(shadows, 1024); big = Image.new('RGBA', (1024, h), (16, 12, 6, 0))
for k, s in shadows: big.paste(Image.merge('RGBA', [Image.new('L', s.size, v) for v in (16, 12, 6)] + [s]), sat[k])
big.save(f'{out}/shade.webp', quality=70, method=5)
open(web + '/land.js', 'w').write('// Where the rocks, plants, birds and their shadows sit in art/nature. Written by tools/figures/pack_land.py.\nwindow.LAND=' + json.dumps({'scale': SCALE, 'at': {k: [*at[k], *v[:4], *sat[k], *v[4:]] for k, v in info.items()}}, separators=(',', ':')) + ';\n')
