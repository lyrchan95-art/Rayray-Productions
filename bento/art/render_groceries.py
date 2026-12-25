"""Compose the sample grocery photo and app icon from packed art. usage: python render_groceries.py PUBLIC DATA BOXDIR"""
import sys, json
from PIL import Image, ImageFilter
P, D, B = sys.argv[1:]
t = Image.open(f'{B}/table.png').convert('RGB').crop((0, 0, 1200, 175)); W, H = 1080, 900
im = Image.new('RGB', (W, H)); strip = t.crop((0, 0, 720, 170)).resize((1080, 255), Image.LANCZOS)
for i in range(4): im.paste(strip if i % 2 == 0 else strip.transpose(Image.FLIP_TOP_BOTTOM), (0, i * 255))
spots = [('salmon', 250, 190, 1.0, -8), ('broccoli', 640, 200, 1.0, 5), ('avocado', 930, 210, .85, 0), ('egg', 215, 480, .95, 0), ('strawberry', 545, 480, 1.0, 10), ('corn', 870, 480, .9, -12), ('tomato', 230, 740, .95, 0), ('orange', 545, 750, .95, 0), ('tofu', 870, 745, 1.0, 6)]
tags = []
for n, x, y, s, r in spots:
    f = Image.open(f'{P}/food/{n}.webp').convert('RGBA'); f = f.resize((int(f.width * s), int(f.height * s)), Image.LANCZOS).rotate(r, expand=True, resample=Image.BICUBIC)
    sh = Image.new('RGBA', im.size); a = Image.new('L', im.size); a.paste(f.getchannel('A'), (x - f.width // 2 + 10, y - f.height // 2 + 16)); sh = Image.composite(Image.new('RGB', im.size, (70, 42, 20)), im, a.filter(ImageFilter.GaussianBlur(12)).point(lambda v: int(v * .5)))
    im = sh; im.paste(f, (x - f.width // 2, y - f.height // 2), f); tags.append({'id': n, 'x': round(x / W, 3), 'y': round(y / H, 3), 'r': round(min(f.width, f.height) * .5 / W, 3)})
im.save(f'{P}/scene/groceries.webp', quality=82, method=4); json.dump(tags, open(f'{D}/sampleTags.json', 'w'), indent=1)
o = Image.open(f'{P}/food/onigiri.cut.webp').convert('RGBA')
for s in (192, 512):
    ic = Image.new('RGB', (s, s), '#F2564A'); k = s * .66 / o.width; q = o.resize((int(o.width * k), int(o.height * k)), Image.LANCZOS); ic.paste(q, ((s - q.width) // 2, (s - q.height) // 2), q); ic.save(f'{P}/icon-{s}.png')
