"""Make the pictures on the start screen's cards: cards.py <work dir> <web dir>. Needs Pillow.
The work dir holds screenshots of the game without its panels: c-m0.png to c-m2.png (each map whole, 2000 x 1100, zoom .3),
c-n0.png and c-n1.png (a British and a French town, 1500 x 1300, zoom 2.6); and hb.raw and hf.raw, from LOW=1 render s5b / s5f <file> 16 14 3 1."""
import os, struct, sys
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter
work, web = sys.argv[1:]; out = web + '/art/cards'; os.makedirs(out, exist_ok=True); W, H = 900, 660

def shade(im, deep):  # darker towards the edges
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).ellipse((-W * .2, -H * .25, W * 1.2, H * 1.2), fill=255); m = m.filter(ImageFilter.GaussianBlur(120))
    return Image.composite(im, ImageEnhance.Brightness(im).enhance(deep), m)
def save(im, name): im.save(f'{out}/{name}.webp', quality=86, method=6); print(name, os.path.getsize(f'{out}/{name}.webp') // 1024, 'kB')

for i in 0, 1, 2:
    if not os.path.exists(f'{work}/c-m{i}.png'): continue
    im = Image.open(f'{work}/c-m{i}.png').convert('RGB'); x0, x1, y0, y1 = 155, 1845, 36, 882; land = im.crop((x0, y0, x1, y1)); w, h = land.size
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).polygon([(w / 2, 6), (w - 12, h / 2), (w / 2, h - 6), (12, h / 2)], fill=255)
    back = ImageEnhance.Brightness(land.crop((w // 2 - 330, h // 2 - 242, w // 2 + 330, h // 2 + 242)).resize((W, H)).filter(ImageFilter.GaussianBlur(26))).enhance(.42)
    size = (860, round(860 * h / w)); at = (20, (H - size[1]) // 2 - 6); land = ImageEnhance.Contrast(ImageEnhance.Brightness(land).enhance(1.12)).enhance(1.06).resize(size, Image.LANCZOS); m = m.resize(size, Image.LANCZOS)
    for drop, soft, dark in ((34, 16, .75), (14, 1, 1)):  # its shadow, and the thickness of the slab
        s = Image.new('L', (W, H), 0); [s.paste(255, (at[0], at[1] + d), m) for d in range(0, drop, 2)]; s = s.filter(ImageFilter.GaussianBlur(soft)).point(lambda v: int(v * dark)); back.paste((10, 7, 3) if soft > 1 else (74, 50, 26), (0, 0), s)
    back.paste(land, at, m); save(back, f'map{i}')

for i, box in ((0, (330, 212, 1066, 752)), (1, (470, 206, 1050, 631))):
    im = Image.open(f'{work}/c-n{i}.png').convert('RGB').crop(box).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6)); im = shade(ImageEnhance.Brightness(im).enhance(.95), .45)
    d = open(f'{work}/h{"bf"[i]}.raw', 'rb').read(); *_, w, h, _ = struct.unpack('6i', d[:24]); who = Image.frombytes('RGBA', (w, h), d[24:]); a = who.getchannel('A').getbbox(); who = who.crop(a)
    k = (1110, 900)[i] / who.height; who = who.resize((round(who.width * k), round(who.height * k)), Image.LANCZOS); at = ((12, -120), (40, 18))[i]
    s = Image.new('L', (W, H), 0); s.paste(who.getchannel('A'), (at[0] + 14, at[1] + 16)); im.paste((8, 6, 3), (0, 0), s.filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * .55)))
    im.paste(who, at, who);
    save(im, f'side{i}')

# How hard the computer plays: one slinger, two friends, a pair of swordsmen, a knight with his men, a line of knights. level.<who>.raw from LOW=1 render <who> <file> 9 0 0 1.
def man(name):
    d = open(f'{work}/level.{name}.raw', 'rb').read(); *_, w, h, _ = struct.unpack('6i', d[:24]); im = Image.frombytes('RGBA', (w, h), d[24:]); return im.crop(im.getchannel('A').getbbox())
for i, (src, box, tone, light, crowd) in enumerate((
        (0, (330, 212, 1066, 752), (255, 246, 214), .95, [('s4f', 610, 300, 40)]),
        (0, (290, 300, 1026, 840), (255, 236, 184), .85, [('s4f', 560, 150, 60), ('s3f', 600, 470, 40)]),
        (1, (470, 206, 1050, 631), (255, 205, 140), .72, [('s2f', 560, 90, 70), ('s2f', 640, 420, 30)]),
        (1, (380, 250, 1036, 731), (255, 160, 110), .56, [('s2f', 480, 80, 60), ('s2f', 480, 610, 60), ('s7f', 640, 320, 20)]),
        (1, (300, 300, 1036, 840), (255, 120, 90), .42, [('s7f', 420, 40, 30), ('s7f', 420, 330, 0), ('s7f', 420, 620, 30), ('s7f', 610, 130, 90), ('s7f', 610, 470, 100)]))):
    im = Image.open(f'{work}/c-n{src}.png').convert('RGB').crop(box).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)); im = shade(ImageEnhance.Brightness(ImageChops.multiply(im, Image.new('RGB', im.size, tone))).enhance(light), .4)
    for name, tall, x, y in crowd:
        who = man(name); k = tall / who.height; who = who.resize((round(who.width * k), round(tall)), Image.LANCZOS); s = Image.new('L', (W, H), 0); s.paste(who.getchannel('A'), (x + 12, y + 14)); im.paste((8, 6, 3), (0, 0), s.filter(ImageFilter.GaussianBlur(14)).point(lambda v: int(v * .6))); im.paste(who, (x, y), who)
    save(im, f'level{i}')
