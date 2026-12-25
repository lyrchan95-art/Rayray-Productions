"""usage: python pack_assets.py RENDERS BOXDIR PUBLIC DATA -> webp stickers (food + die-cut), scenes, geometry.json"""
import sys, glob, os, json
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter
R, B, PUB, DATA = sys.argv[1:]; PX = 110; PAD = 20
os.makedirs(f'{PUB}/food', exist_ok=True); os.makedirs(f'{PUB}/scene', exist_ok=True)
LIFT = {'rice': 1.14, 'panda': 1.14, 'floweregg': 1.05, 'sandwich': 1.05, 'onigiri': 1.14, 'kimbap': 1.06, 'cauliflower': 1.12, 'egg': 1.04, 'naruto': 1.05}


def solid(mask, color, a=1.):
    im = Image.new('RGBA', mask.size, color + (0,)); im.putalpha(mask.point(lambda v: int(v * a))); return im


def pack(f):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA')
    if n in LIFT:
        a = np.asarray(im).astype(float); a[..., :3] = np.clip(a[..., :3] * LIFT[n] * np.array([1.02, 1, .965]), 0, 255); im = Image.fromarray(a.astype('uint8'))
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
    c = Image.new('RGBA', (x1 - x0 + 2 * PAD, y1 - y0 + 2 * PAD)); c.paste(im.crop((x0, y0, x1, y1)), (PAD, PAD)); A = c.getchannel('A')
    # food: seated in the box, contact shadow baked so the DOM never needs a filter while dragging
    sh = A.filter(ImageFilter.GaussianBlur(7)); s = Image.new('L', c.size); s.paste(sh, (5, 8)); food = Image.alpha_composite(solid(s, (84, 58, 34), .5), c)
    # die-cut: smooth white border around the silhouette
    d = gaussian_filter(distance_transform_edt(np.asarray(A) <= 60), 2.2)
    e = Image.fromarray((np.clip(10.5 - d, 0, 1) * 255).astype('uint8'))
    k = e.filter(ImageFilter.GaussianBlur(4)); t = Image.new('L', c.size); t.paste(k, (1, 3))
    die = Image.alpha_composite(Image.alpha_composite(solid(t, (96, 68, 44), .42), solid(e, (255, 255, 255))), c)
    food.save(f'{PUB}/food/{n}.webp', quality=84, method=4); die.save(f'{PUB}/food/{n}.cut.webp', quality=80, method=4)
    return n, [round(c.width / PX, 3), round(c.height / PX, 3)]


with ThreadPoolExecutor(4) as ex: sizes = dict(ex.map(pack, sorted(glob.glob(R + '/*.png'))))
g = {'pad': PAD / PX, 'sizes': sizes}
for w in ('box', 'table'):
    m = json.load(open(f'{B}/{w}.json')); im = Image.open(f'{B}/{w}.png').convert('RGBA')
    if w == 'box':
        a = im.getchannel('A'); s = Image.new('L', im.size); s.paste(a.filter(ImageFilter.GaussianBlur(16)), (6, 16)); im = Image.alpha_composite(solid(s, (120, 90, 58), .45), im)
        im.save(f'{PUB}/scene/box.webp', quality=86, method=4)
    else: im.convert('RGB').save(f'{PUB}/scene/table.webp', quality=82, method=4)
    g['wells'] = m.pop('wells'); g[w] = {'aspect': m['w'] / m['h'], 'ox': m['ox'], 'oy': m['oy'], 'unit': m['unit']}
json.dump(g, open(f'{DATA}/geometry.json', 'w'), indent=1); print(len(sizes), 'packed')
