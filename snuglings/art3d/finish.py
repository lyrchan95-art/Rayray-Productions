"""python finish.py RAW_DIR ASSET_DIR         Joins faces, adds the contact shadow (and Bubble's bubble), saves WebP.
python finish.py SPIN_DIR ASSET_DIR --spin   Joins 24 angles into one 6 by 4 sheet per companion, for the profile page."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from kit import ZOOM

raw, out = Path(sys.argv[1]), Path(sys.argv[2]); SPIN = '--spin' in sys.argv; N = 384 if SPIN else 576; k = N / 512
FRAMES, ACROSS = 24, 6
at = lambda v: (256 + (v - 256) / ZOOM) * k


def lift(p):
    """open up the mid tones a little, so white fur reads as white"""
    a = np.asarray(Image.open(p).convert('RGBA'), float) / 255; a[..., :3] = a[..., :3] ** 0.88; return Image.fromarray((a * 255).round().astype(np.uint8), 'RGBA')


def shadow(im, name):
    a = np.asarray(im)[:, :, 3] / 255; low = a[int(N * 0.78):].max(0); xs = np.nonzero(low > 0.5)[0]
    x0, x1 = (xs.min(), xs.max()) if len(xs) else (N * 0.3, N * 0.7)
    s = Image.new('L', (N, N)); d = ImageDraw.Draw(s); y = at(456); w = (x1 - x0) * 0.5; c = (x0 + x1) / 2
    d.ellipse((c - w * 1.02, y - 13 * k, c + w * 1.02, y + 12 * k), fill=120); s = s.filter(ImageFilter.GaussianBlur(9 * k)); base = Image.new('RGBA', (N, N), (52, 32, 62, 0)); base.putalpha(s)
    return Image.alpha_composite(base, im)


def glass(im):
    y, x = np.mgrid[0:N, 0:N].astype(float); r = np.hypot(x - at(256), y - at(268)) / (186 * k / ZOOM); u, v = (x - at(256)) / (186 * k / ZOOM), (y - at(268)) / (186 * k / ZOOM)
    edge = np.clip((1 - r) * 60, 0, 1); a = (0.05 + 0.62 * np.clip(r, 0, 1) ** 9) * edge; tint = np.stack([200 + 40 * u, 228 + 0 * u, 255 + 0 * u], -1)
    hi = np.exp(-((np.hypot(u, v) - 0.82) / 0.05) ** 2) * np.exp(-((np.arctan2(v, u) + 2.35) / 0.42) ** 4) + 0.7 * np.exp(-((np.hypot(u, v) - 0.86) / 0.03) ** 2) * np.exp(-((np.arctan2(v, u) - 0.75) / 0.25) ** 4) + np.exp(-((u + 0.28) ** 2 + (v + 0.76) ** 2) / 0.0016)
    a = np.clip(a + hi * 0.85, 0, 1); col = np.clip(tint + hi[..., None] * 70, 0, 255); return Image.alpha_composite(im, Image.fromarray(np.dstack([col, a * 255]).astype(np.uint8), 'RGBA'))


def spin(name):
    sheet = Image.new('RGBA', (N * ACROSS, N * (FRAMES // ACROSS)))
    for i in range(FRAMES):
        im = lift(raw / f'{name}_{i:02d}.png')
        sheet.paste(shadow(glass(im) if name == 'bubble' else im, name), (i % ACROSS * N, i // ACROSS * N))
    sheet.save(out / f'{name}.webp', quality=74, alpha_quality=80, method=6)


if SPIN:
    for last in sorted(raw.glob(f'*_{FRAMES - 1:02d}.png')):
        spin(last.stem.rsplit('_', 1)[0])

for box in [] if SPIN else sorted(raw.glob('*.box')):
    name = box.stem; base = lift(raw / f'{name}.png'); b = [at(float(v)) for v in box.read_text().split()]
    m = Image.new('L', (N, N)); ImageDraw.Draw(m).rectangle((b[0] + 9, b[1] + 9, b[2] - 9, b[3] - 9), fill=255); m = m.filter(ImageFilter.GaussianBlur(3))
    for kind in ('', '-happy', '-asleep', '-hurt'):
        f = raw / f'{name}{kind}.png'
        if not f.exists():
            continue
        im = Image.composite(lift(f), base, m) if kind else base
        if name == 'bubble':
            im = glass(im)
        shadow(im, name).save(out / f'{name}{kind}.webp', quality=84, alpha_quality=85, method=6)
