"""Pack rendered trees: pack_trees.py <raw dir> <web dir>. One sheet of trees and stumps, one of their shadows. Needs Pillow."""
import json, os, struct, sys
from PIL import Image
from pack_buildings import pack
raw, web = sys.argv[1:]; SCALE = float(os.environ['SCALE']); out = web + '/art/nature'; os.makedirs(out, exist_ok=True)
items, shadows, info = [], [], {}
for f in sorted(os.listdir(raw)):
    if not f.endswith('.raw'): continue
    d = open(f'{raw}/{f}', 'rb').read(); w, h, half, above, hh = struct.unpack('5i', d[:20]); k = f[:-4]; o = 20 + w * h * 4
    im = Image.frombytes('RGBA', (w, h), d[20:o]); b = im.getchannel('A').getbbox(); im = im.crop(b); sh = Image.frombytes('L', (half * 2, hh), d[o:]); s = sh.getbbox(); sh = sh.crop(s); sh = sh.resize((sh.width // 2, sh.height // 2), Image.BOX)
    items.append((k, im)); shadows.append((k, sh)); info[k] = [im.width, im.height, round(half * SCALE) - b[0], round(above * SCALE) - b[1]], [sh.width, sh.height, half - s[0], above - s[1]]
h, at = pack(items, 2048); big = Image.new('RGBA', (2048, h))
for k, im in items: big.paste(im, at[k])
big.save(f'{out}/trees.webp', quality=86, alpha_quality=92, method=5)
h, sat = pack(shadows, 1024); big = Image.new('RGBA', (1024, h), (16, 12, 6, 0))
for k, s in shadows: big.paste(Image.merge('RGBA', [Image.new('L', s.size, v) for v in (16, 12, 6)] + [s]), sat[k])
big.save(f'{out}/shadows.webp', quality=70, method=5)
open(web + '/trees.js', 'w').write('// Where each tree and its shadow sit in art/nature. Written by tools/figures/pack_trees.py.\nwindow.TREES=' + json.dumps({'scale': SCALE, 'at': {k: [*at[k], *a, *sat[k], *b] for k, (a, b) in info.items()}}, separators=(',', ':')) + ';\n')
