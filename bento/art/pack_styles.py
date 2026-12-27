"""usage: python pack_styles.py STYLEDIR PUBLIC DATA -> scene/<style>-box.webp, scene/<style>-table.webp, wells in geometry.json"""
import sys, os, json
from PIL import Image, ImageFilter
B, PUB, DATA = sys.argv[1:]; p = f'{DATA}/geometry.json'; g = json.load(open(p)); g['styles'] = {}
for s in ('cedar', 'lacquer', 'tin', 'tiers', 'kitty'):
    for w in ('box', 'table'):
        m = json.load(open(f'{B}/{s}-{w}.json')); im = Image.open(f'{B}/{s}-{w}.png').convert('RGBA')
        assert all(abs(m[k] - g[w][k]) < 1e-3 for k in ('ox', 'oy', 'unit')), 'styles must share the classic camera'
        if w == 'box':
            a = im.getchannel('A'); sh = Image.new('L', im.size); sh.paste(a.filter(ImageFilter.GaussianBlur(16)), (6, 16))
            k = Image.new('RGBA', im.size, (120, 90, 58, 0)); k.putalpha(sh.point(lambda v: int(v * .45))); Image.alpha_composite(k, im).save(f'{PUB}/scene/{s}-box.webp', quality=86, method=4)
        else: im.convert('RGB').save(f'{PUB}/scene/{s}-table.webp', quality=82, method=4)
    g['styles'][s] = m['wells']
json.dump(g, open(p, 'w'), indent=1); print('ok', os.listdir(f'{PUB}/scene'))
