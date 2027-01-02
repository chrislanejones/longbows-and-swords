"""Film every model on a turntable: turntable.py <work dir> <web dir> [names...]. Needs g++, ffmpeg with VP9, Pillow and numpy.
Each film is one full turn in 192 pictures, 24 a second, or one round of the goat's mill in 128. Takes about an hour and a half on 4 cores."""
import os, struct, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
work, web, *only = sys.argv[1:]; here = os.path.dirname(os.path.abspath(__file__)); out = web + '/art/turn'; N, SIDE = 192, 576  # pictures in a turn, and pixels across
os.makedirs(work, exist_ok=True); os.makedirs(out, exist_ok=True)

# name: (program, what to draw, how many world pixels fit across, how many of them lie above the feet)
FILMS = {f'v{i}{c}': ('render', f'v{i}{c}', 58, 47) for c, who in (('b', range(6)), ('f', range(4, 8))) for i in who}
FILMS |= {f's{i}{c}': ('render', f's{i}{c}', 58, 47) for c in 'bf' for i in (2, 3, 4, 5, 7, 8, 9)}
FILMS |= {f's{i}{c}': ('render', f's{i}{c}', 100, 74) for c in 'bf' for i in (24, 25, 26)}
FILMS |= {f's46{c}': ('render', f's46{c}', 66, 52) for c in 'bf'} | {f's47{c}': ('render', f's47{c}', 118, 92) for c in 'bf'} | {f's48{c}': ('render', f's48{c}', 128, 82) for c in 'bf'}
FILMS |= {f's{i}{c}': ('render', f's{i}{c}', side, up) for c in 'bf' for i, side, up in ((37, 142, 96), (38, 138, 92), (39, 168, 122), (42, 128, 86), (43, 172, 124), (44, 192, 134), (49, 200, 142))}
FILMS |= {'stag': ('render', 'stag', 88, 62), 'doe': ('render', 'doe', 76, 50), 'goat': ('render', 'goat', 60, 40), 'dog': ('render', 'dog', 44, 28), 'hen': ('render', 'hen', 30, 19), 'gator': ('render', 'gator', 88, 52), 'duck': ('render', 'duck', 30, 19), 'boar': ('render', 'boar', 52, 34), 'fox': ('render', 'fox', 50, 31), 'hare': ('render', 'hare', 30, 20), 'goatmill': ('render', 'goatmill', 88, 52)}
SHORE = ('wreck', 'crabs', 'lobsters', 'mussels')
FILMS |= {'wreck': ('render', 'wreck', 176, 106)} | {k: ('render', k, 74, 42) for k in SHORE[1:]}
for k, (side, up) in {'town': (290, 190), 'town1': (290, 190), 'town2': (290, 190), 'town4': (306, 212), 'barr': (230, 142), 'range': (220, 125), 'stable': (230, 150), 'wall': (214, 128), 'gatex': (150, 108), 'tower': (212, 166), 'mill': (165, 112), 'lumber': (160, 95), 'mine': (160, 100), 'h6': (190, 142), 'chapel': (190, 134), 'school': (165, 108), 'monast': (240, 186), 'castle': (310, 250), 'wonder': (370, 300), 'smith': (236, 142), 'siege': (236, 150), 'dock': (226, 138), **{f'h{i}': (152, 102) for i in range(6)}}.items():
    for c in 'bf': FILMS[k + c] = ('buildings', f'{k} {c} 2', side, up)
FILMS['farm'] = ('buildings', 'farm b 4', 220, 118)
for i, up in enumerate([92, 96, 98, 106, 92, 104, 84, 116, 88, 66, 88, 82, 90, 60]): FILMS[f'tree{i}'] = ('trees', f'{i} 0', (up + 24) * 1.08, up)
for name, side, up in (('bush 0', 76, 44), ('gold 0', 74, 40), ('stone 0', 74, 40), ('rock 2', 62, 34), ('crag 1', 104, 62), ('fern 0', 56, 30), ('flower 2', 44, 25), ('reed 0', 56, 40), ('bird0', 54, 42), ('bird1', 50, 40), ('bird2', 66, 48), ('bird3', 64, 46)): FILMS[name.split()[0]] = ('land', name, side, up)

yy, xx = np.mgrid[0:SIDE, 0:SIDE] / SIDE; r = np.clip(np.hypot(xx - .5, (yy - .42) * 1.1) / .72, 0, 1)[..., None]
BACK = np.array([150, 163, 98]) * (1 - r) + np.array([70, 82, 40]) * r

SEA = np.array([104, 150, 164]) * (1 - r) + np.array([34, 68, 84]) * r

SAND = np.array([205, 188, 146]) * (1 - r) + np.array([126, 110, 78]) * r

def place(im, foot_x, foot_y, up, BACK=BACK):  # put the picture on the meadow, or the sea, feet where they belong
    big = Image.new('RGBA', (SIDE, SIDE)); big.paste(im, (round(SIDE / 2 - foot_x), round(up - foot_y))); a = np.asarray(big, float); k = a[..., 3:] / 255
    return (a[..., :3] * k + BACK * (1 - k)).clip(0, 255).astype('uint8').tobytes()

def frame(job):
    name, i = job; prog, what, side, up = FILMS[name]; k = SIDE / side; f = f'{work}/{name}.{i}.raw'
    if what.startswith('bird'): what += f' {i // 2 % 8}'  # one beat of the wings in eight pictures
    cmd = [*what.split(), f, k, i * 360 / N]
    subprocess.run([f'{work}/{prog}', *map(str, cmd)], check=True); d = open(f, 'rb').read(); os.remove(f)
    w, h, half, above = struct.unpack('4i', d[:16]); o = 20
    if prog == 'buildings':
        o = 24 + struct.unpack('i', d[20:24])[0] * 8
        for _ in range(2): o += 4 + struct.unpack('i', d[o:o + 4])[0] * 8
    return place(Image.frombytes('RGBA', (w, h), d[o:o + w * h * 4]), half * k, above * k, up * k, SEA if name[:4] == 'dock' else BACK)

def figure(job):  # people and animals: a process draws a run of frames
    name, i = job; _, what, side, up = FILMS[name]; k = SIDE / side; f = f'{work}/{name}.{i}.raw'
    subprocess.run([f'{work}/render', what, f, str(k), '0' if name == 'goatmill' else '99', str(i)], check=True); d = open(f, 'rb').read(); os.remove(f)
    *_, w, h, oy = struct.unpack('6i', d[:24]); return place(Image.frombytes('RGBA', (w, h), d[24:]), w // 2, oy, up * k, SAND if name in SHORE else SEA if name[:3] in ('s42', 's43', 's44', 's49') else BACK)

if __name__ == '__main__':
    for p in 'render', 'buildings', 'trees', 'land': subprocess.run(['g++', '-O3', '-march=native', '-ffast-math', '-o', f'{work}/{p}', f'{here}/{p}.cpp'], check=True)
    with Pool(int(os.environ.get('JOBS', os.cpu_count()))) as pool:
        for name in only or FILMS:
            if not only and os.path.exists(f'{out}/{name}.webm'): continue
            enc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{SIDE}x{SIDE}', '-r', '16' if name == 'goatmill' else '24', '-i', '-', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuv420p', '-crf', os.environ.get('CRF', '35'), '-b:v', '0', '-g', '24', '-row-mt', '1', '-threads', '4', f'{work}/{name}.webm'], stdin=subprocess.PIPE)
            for pic in pool.imap(figure if FILMS[name][0] == 'render' else frame, [(name, i) for i in range(128 if name == 'goatmill' else N)]): enc.stdin.write(pic)
            enc.stdin.close(); assert enc.wait() == 0; os.replace(f'{work}/{name}.webm', f'{out}/{name}.webm'); print(name, os.path.getsize(f'{out}/{name}.webm') // 1024, 'kB', flush=True)
