"""The first 24 companions. Each function builds a body and returns (face blob, face settings, yaw)."""
import kit
from kit import *

kit.TONE = 1.28

CREAM = '#fff4e4'
sheet = lambda p: (p[:, 0] * S + 256, 462 - p[:, 2] * S)


def away(cx, cy, down=0.6, back=0.5):
    """fur that flows outwards from the middle of the face, then down"""
    def f(p, n):
        x, y = sheet(p); v = np.stack([(x - cx) / 90, np.full(len(p), back), -(y - cy) / 90 - down], -1); return v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1)
    return f


def furry(b, eyes, count=95000, length=0.062, c=(256, 214), extra=(), **kw):
    cx, cy, gap, s = eyes
    add_blob(b, tone=0.8)
    add_fur(b, count, length, bald=[(cx - gap, cy, 25 * s, 27 * s), (cx + gap, cy, 25 * s, 27 * s), (cx, cy + 40 * s, 34 * s, 22 * s), *extra], flow=away(*c), **kw)


def ears(x, y, rx, ry, col, tilt, cx=256, d=8, tip=True):
    out = []
    for s in (-1, 1):
        out.append(ell(cx + s * (x - 256), y, d, rx, ry, 17, col, tilt=s * tilt, k=20, fur=0.55))
        if tip:
            t = math.radians(tilt); out.append(tube([(cx + s * (x - 256 + math.sin(t) * ry * 0.5), y - math.cos(t) * ry * 0.5, d), (cx + s * (x - 256 + math.sin(t) * ry * 1.32), y - math.cos(t) * ry * 1.32, d - 4)], [rx * 0.62, 5], col, k=14, fur=0.6))
    return out


def inner(x, y, rx, ry, col, tilt, cx=256):
    return [spot(cx + s * (x - 256), y, rx, ry, col, tilt=s * tilt, soft=0.3) for s in (-1, 1)]


MARK = {  # swept face markings and dark points, one deep tone per companion
    'emberkit': '#4a1f1c', 'emberlynx': '#46201d', 'emberlord': '#3d1a1a', 'sproutle': '#23502f', 'mossback': '#1f4a35', 'elderoot': '#3b4a2c', 'bubblit': '#8d2f55', 'puddlefin': '#3d3a86', 'tidequeen': '#3a4a9c',
    'petalit': '#6b4a5e', 'sparkit': '#4b3420', 'emberbee': '#3c1d22', 'flinty': '#3a343f', 'cindermole': '#3a2320', 'shroomie': '#8a4a3a', 'leafdeer': '#2f5b4a', 'shadowmoth': '#2b1f5c', 'bubble': '#1f5590', 'voltjelly': '#a8651a',
    'tidepup': '#27496f', 'frostnip': '#3f5f94', 'crystalcrab': '#8f4334', 'snowowl': '#4a5c8c', 'starling': '#3a2d80'}
WHO = 'emberkit'


def cheeks(cx, y, gap, *_, **__):
    """no blush: two slim streaks swept back from under each eye"""
    return [spot(cx + s * (gap + 8), y - 8 + k * 13, 21 - k * 5, 3.6, MARK[WHO], soft=0.35, a=0.85, tilt=s * -16) for s in (-1, 1) for k in (0, 1)]


def sitting(c, paw=None, by=374, bw=78, bh=80, spread=50):
    return [ell(256, by, 0, bw, bh, 74, c), ell(256 - spread, 434, 50, 26, 26, 32, paw or c, k=20), ell(256 + spread, 434, 50, 26, 26, 32, paw or c, k=20),
            ell(256 - bw, 430, -6, 38, 30, 52, c, k=24), ell(256 + bw, 430, -6, 38, 30, 52, c, k=24), tube([(256 - spread * 0.8, 356, 40), (256 - spread, 425, 50)], [24, 20], c, k=20), tube([(256 + spread * 0.8, 356, 40), (256 + spread, 425, 50)], [24, 20], c, k=20)]


def emberkit():
    O, D = '#ffa64f', '#ef7a26'
    b = Blob(sitting(O) + [ell(256, 218, 26, 122, 102, 98, O, k=30), ell(256, 254, 112, 40, 26, 26, O, k=26, fur=0.45), *ears(342, 128, 33, 46, O, 22),
                           tube(curve([(318, 412, -40), (384, 410, -60), (412, 364, -60), (404, 318, -50)]), np.linspace(23, 17, 43), O, fur=1.2)],
             [spot(256, 388, 48, 62, CREAM), spot(256, 268, 66, 40, CREAM), spot(204, 440, 30, 34, MARK[WHO], soft=0.5), spot(308, 440, 30, 34, MARK[WHO], soft=0.5), *inner(346, 122, 15, 36, '#8a3a2c', 22), *inner(360, 74, 22, 22, MARK[WHO], 22), *cheeks(256, 254, 84),
              spot(256, 146, 13, 36, D, a=0.8), spot(216, 152, 8, 24, D, tilt=-18, a=0.7), spot(296, 152, 8, 24, D, tilt=18, a=0.7), spot(148, 232, 24, 6, D, a=0.6), spot(364, 232, 24, 6, D, a=0.6)])
    furry(b, (256, 216, 52, 1.08))
    flame(256, 136, 46, 112, 30, tongues=4); flame(404, 336, -50, 138, 36, lean=0.05, seed=3, tongues=4)
    return b, dict(cx=256, cy=216, gap=52, s=1.08, iris='#d9782c', nose=248, my=262), 14


def emberlynx():
    O, D = '#fb973f', '#c9531f'
    b = Blob(sitting(O, bw=74, bh=88, by=368) + [ell(256, 214, 24, 112, 94, 92, O, k=30), ell(256, 250, 106, 38, 25, 26, O, k=24, fur=0.45), *ears(340, 122, 34, 62, O, 20),
                                                 ell(150, 256, 10, 34, 20, 20, CREAM, tilt=60, fur=1.9), ell(362, 256, 10, 34, 20, 20, CREAM, tilt=-60, fur=1.9),
                                                 tube(curve([(318, 410, -40), (404, 416, -60), (430, 350, -60), (400, 296, -50)]), np.linspace(24, 17, 43), O, fur=1.2)],
             [spot(256, 384, 46, 66, CREAM), spot(256, 262, 58, 36, CREAM), spot(204, 440, 30, 34, MARK[WHO], soft=0.5), spot(308, 440, 30, 34, MARK[WHO], soft=0.5), *inner(344, 114, 15, 48, '#8a3a2c', 20), *inner(362, 56, 22, 26, MARK[WHO], 20), *cheeks(256, 246, 76, a=0.4),
              *[spot(x, y, 10, 8, D, a=0.85) for x, y in [(188, 160), (210, 142), (324, 160), (302, 142), (190, 350), (178, 384), (196, 408), (322, 350), (334, 384), (316, 408)]], spot(256, 142, 10, 30, D, a=0.7)])
    furry(b, (256, 212, 48, 1.0), length=0.066)
    flame(151, 58, 4, 58, 15, tongues=2, seed=1); flame(361, 58, 4, 58, 15, tongues=2, seed=2); flame(256, 134, 44, 88, 24, tongues=3); flame(402, 312, -50, 150, 38, seed=4, tongues=4)
    return b, dict(cx=256, cy=212, gap=48, s=1.0, iris='#f0a52a', nose=243, my=258), 14


def emberlord():
    O, M = '#fba85a', '#de6326'
    mane = Blob([ell(256, 214, -18, 146, 138, 62, M, k=30), ell(256, 306, 24, 92, 60, 60, M, k=30)], [spot(256, 214, 118, 108, '#ffab3d', soft=0.5)])
    add_blob(mane, tone=0.7); add_fur(mane, 75000, 0.17, seed=4, flow=lambda p, n: np.stack([p[:, 0] * 2.2, np.full(len(p), 0.35), (p[:, 2] - 1.24) * 2.2 - 0.15], -1), lift=0.3, clump=0.6, thick=0.0056)
    b = Blob(sitting(O, bw=84, bh=88, by=374, spread=56) + [ell(256, 220, 34, 100, 86, 86, O, k=30), ell(256, 252, 108, 38, 26, 26, O, k=24, fur=0.4), *ears(330, 150, 26, 28, O, 28, d=34, tip=False),
                                                           tube(curve([(322, 414, -40), (414, 420, -60), (444, 356, -60), (424, 306, -50)]), np.linspace(24, 16, 43), O)],
             [spot(256, 400, 50, 54, CREAM), spot(256, 264, 58, 36, CREAM), spot(198, 440, 32, 34, MARK[WHO], soft=0.5), spot(314, 440, 32, 34, MARK[WHO], soft=0.5), *inner(332, 150, 14, 18, '#ffd3bd', 28), *cheeks(256, 248, 72, a=0.35)])
    furry(b, (256, 216, 43, 0.92), length=0.05, count=80000)
    gold = mat_flat('#f0b63a', rough=0.22, metal=0.9); wire([W(x, y, d) for x, y, d in curve([(176, 316, 58), (216, 338, 90), (256, 346, 97), (296, 338, 90), (336, 316, 58)])], 8 / S, gold, taper=False)
    ball(W(256, 366, 103), 19 / S, gold); ball(W(256, 378, 119), 4.5 / S, mat_flat('#3a2320')); flame(256, 142, 74, 92, 26, tongues=4); flame(424, 324, -50, 146, 38, seed=6, tongues=4)
    for i in range(9):
        a = math.radians(-120 + i * 30); flame(256 + 138 * math.sin(a), 214 - 130 * math.cos(a) + 16, -36, 58, 17, lean=0.25 * math.sin(a), seed=i, tongues=2)
    return b, dict(cx=256, cy=216, gap=43, s=0.92, iris='#f2b233', nose=246, my=261), 12


def turtle_shell(cx, cy, rx, ry, col, rimc, cells=True, moss=None):
    b = Blob([ell(cx, cy, -14, rx, ry, rx * 0.92, col)], []); c, _ = b.colour(b.v, b.normal(b.v)); x, y = sheet(b.v); q = np.random.default_rng(3)
    if cells:
        k = 34; zs = 1 - 2 * (np.arange(k) + 0.5) / k; seeds = np.stack([np.sqrt(1 - zs ** 2) * np.cos(np.arange(k) * 2.4), np.sqrt(1 - zs ** 2) * np.sin(np.arange(k) * 2.4), zs], -1); u = np.stack([(b.v[:, 0] * S + 256 - cx) / rx, (-b.v[:, 1] * S + 14) / (rx * 0.92), (b.v[:, 2] * S - 462 + cy) / ry], -1); d = np.sort(np.linalg.norm(u[:, None] - seeds[None], axis=-1), 1); e = d[:, 1] - d[:, 0]
        m = smooth(0.02, 0.12, e)[:, None]; c = c * (0.55 + 0.45 * m) * (1 + 0.25 * smooth(0.1, 0.4, e)[:, None]); b.v = b.v + b.normal(b.v) * (smooth(0.02, 0.16, e)[:, None] * 7 / S)
    keep = y < cy + ry * 0.42; f = b.f[keep[b.f].all(1)]
    if len(f):
        mesh(b.v, f, mat_skin(rough=0.38, coat=0.35, bump=0.15, scale=9), c * 0.95)
    if moss:
        add_fur(Blob([ell(cx, cy - 4, -14, rx * 0.99, ry * 0.99, rx * 0.91, moss)]), 50000, 0.06, lift=0.8, thick=0.006, tone=0.35, floor=cy + ry * 0.1, flow=lambda p, n: n)
    r = rx * 0.985; wire([W(cx + r * math.cos(a), cy + ry * 0.42, -14 + r * 0.92 * math.sin(a)) for a in np.linspace(0, 6.2832, 60)], 11 / S, mat_flat(rimc, rough=0.5, sss=0.2), taper=False)


SCALY = dict(rough=0.42, sss=0.3, coat=0.18, bump=0.1, scale=26, sheen=0.25)


def sproutle():
    G, L = '#74b64c', '#c9e59a'
    b = Blob([ell(256, 232, 40, 112, 98, 94, G, k=30), ell(256, 356, 16, 74, 62, 60, G, k=30), *[ell(x, 432, d, 32, 27, 34, G, k=18) for x, d in ((186, 46), (326, 46), (166, -36), (346, -36))], ell(256, 268, 116, 40, 24, 22, G, k=26)],
             [spot(256, 282, 86, 48, L, soft=0.6), spot(256, 370, 56, 50, L), *cheeks(256, 272, 78), *[spot(x, y, 6, 5, '#5fa63d', a=0.7) for x, y in ((190, 176), (206, 162), (316, 160), (330, 178), (318, 190))]])
    add_blob(b, mat_skin(**SCALY)); turtle_shell(256, 372, 118, 92, '#3f9a63', '#e9d9a8')
    wire([W(256, 142, 36), W(256, 116, 34), W(255, 100, 32)], 6 / S, mat_flat('#4c9a3c', sss=0.2), taper=False)
    leaf(255, 104, 32, 88, 34, -58, '#3f9f3a', col2='#8fdc4f', bend=0.1); leaf(255, 104, 32, 88, 34, 54, '#3f9f3a', col2='#8fdc4f', bend=0.1)
    return b, dict(cx=256, cy=228, gap=50, s=1.1, iris='#4f8f3a', my=268), 14


def mossback():
    G, L = '#7fbf5e', '#c4e59a'
    b = Blob([ell(282, 226, 76, 98, 88, 84, G, k=30), tube([(262, 340, 30), (276, 270, 60)], [48, 46], G, k=26), ell(250, 372, 10, 90, 50, 70, G), *[ell(x, 432, d, 37, 31, 40, G, k=18) for x, d in ((170, 52), (330, 56), (138, -40), (356, -40))], ell(282, 258, 146, 36, 22, 20, G, k=24)],
             [spot(282, 272, 74, 42, L, soft=0.6), *cheeks(282, 258, 70, a=0.45), *[spot(x, y, 6, 5, '#4d8f45', a=0.7) for x, y in ((226, 172), (240, 160), (326, 160), (338, 174))]])
    add_blob(b, mat_skin(**SCALY)); turtle_shell(236, 350, 146, 122, '#46915b', '#ead9a6', moss='#5fae4a')
    for x, y, d, r, c in ((140, 268, 58, 22, '#ff9fc0'), (188, 238, 40, 17, '#ffffff'), (118, 312, 70, 18, '#ffd15c')):
        flower(x, y, d, r, c, face_out=(-0.5, -1, 0.6))
    for t in (-44, 2, 46):
        leaf(280, 148, 70, 74 if t == 2 else 58, 24, t, '#3f9f3a', col2='#9be05a', bend=0.12)
    s = '#2f8f74'; wire([W(*q) for q in curve([(200, 306, 84), (240, 330, 128), (284, 336, 142), (330, 328, 128), (366, 300, 84)])], 15 / S, mat_flat(s, rough=0.85, sss=0.1), taper=False); leaf(262, 336, 146, -76, 18, 8, s, bend=0, coat=0); leaf(280, 338, 146, -62, 16, -14, '#3aa184', bend=0, coat=0)
    return b, dict(cx=282, cy=222, gap=44, s=1.0, iris='#3f7f4a', my=256), 12


def elderoot():
    G, L = '#8fb878', '#dcebc0'
    b = Blob([ell(300, 262, 92, 88, 80, 78, G, k=30), tube([(262, 360, 40), (290, 300, 72)], [54, 48], G, k=26), ell(244, 380, 8, 104, 44, 80, G), *[ell(x, 428, d, 42, 36, 44, G, k=18) for x, d in ((160, 56), (330, 62), (124, -44), (362, -44))], ell(300, 292, 156, 36, 22, 20, G, k=24)],
             [spot(300, 306, 66, 40, L, soft=0.6), *cheeks(300, 292, 62, a=0.4), spot(300, 208, 60, 18, '#74a06a', a=0.5)])
    add_blob(b, mat_skin(**{**SCALY, 'bump': 0.25})); turtle_shell(228, 356, 162, 124, '#8a6440', '#d9bd8a', moss='#6aa84a')
    bark = Blob([tube([(200, 250, -10), (206, 196, -12), (196, 150, -14)], [25, 18, 14], '#8d6440'), tube([(204, 196, -12), (246, 150, 4)], [13, 9], '#8d6440'), tube([(200, 180, -12), (152, 146, -10)], [12, 8], '#8d6440')]); add_blob(bark, mat_skin(rough=0.9, sss=0, bump=0.7, scale=22))
    crown = Blob([ell(196, 96, -10, 82, 58, 66, '#4f9a45', k=26), ell(134, 136, 4, 54, 42, 50, '#4f9a45', k=26), ell(262, 134, 14, 56, 42, 50, '#5dab4c', k=26)], [spot(180, 70, 80, 34, '#a6d95a', soft=0.8, a=0.8)]); add_blob(crown, tone=0.6)
    add_fur(crown, 26000, 0.085, lift=0.75, thick=0.012, tone=0.5, clump=0.8, flow=lambda p, n: n + np.array([0, 0, -0.4]))
    for x, y in ((140, 140), (186, 118), (232, 96), (258, 142), (206, 74), (164, 84)):
        ball(on(crown, x, y, 8), 7.5 / S, mat_flat('#e2503c', rough=0.2, coat=0.6))
    beard = Blob([ell(300, 344, 136, 28, 40, 18, '#f3f4e4')]); add_blob(beard); add_fur(beard, 16000, 0.13, lift=0.15, flow=lambda p, n: np.array([0, -0.1, -1.0]) + p * np.array([0.6, 0, 0]))
    for s in (-1, 1):
        br = Blob([ell(300 + s * 40, 226, 158, 25, 10, 10, '#f3f4e4', tilt=s * 14)]); add_fur(br, 6000, 0.075, lift=0.25, flow=lambda p, n, s=s: np.array([s * 0.9, 0, -0.5]))
    return b, dict(cx=300, cy=258, gap=40, s=0.9, iris='#5f7f3a', my=292), 12


WET = dict(rough=0.3, sss=0.45, coat=0.4, sheen=0.2)


def frill(cx, cy, d, side, col, tips, n=3, length=74, w=9, wool=True):
    for i in range(n):
        a = math.radians(-34 + i * (76 / (n - 1))); dx, dy = side * math.cos(a), math.sin(a); base = (cx, cy + i * 24 - 24, d)
        pts = curve([base, (cx + dx * length * 0.55, base[1] + dy * length * 0.45 - 8, d - 6), (cx + dx * length, base[1] + dy * length - 10, d - 16)]); st = Blob([tube(pts, np.linspace(w, w * 0.5, len(pts)), col)]); add_blob(st, mat_skin(**WET))
        if wool:
            ax = np.array([dx, 0, -dy]); add_fur(st, 1500, 0.11, lift=0.75, thick=0.013, clump=0.1, tone=0.12, flow=lambda p, n, ax=ax: np.broadcast_to(ax * 1.2, p.shape))
        ball(W(*pts[-1]), w * 0.85 / S, mat_flat(tips, rough=0.3, sss=0.4, coat=0.4))


def bubblit():
    P, L = '#ee7fa0', '#ffd9de'
    frill(154, 216, 0, -1, '#e2557c', '#ff86a4'); frill(358, 216, 0, 1, '#e2557c', '#ff86a4')
    b = Blob([ell(256, 226, 30, 126, 98, 92, P, k=30), ell(256, 370, 4, 72, 72, 66, P, k=30), ell(210, 432, 44, 28, 26, 34, P, k=18), ell(302, 432, 44, 28, 26, 34, P, k=18), ell(184, 366, 34, 18, 32, 20, P, tilt=28), ell(328, 366, 34, 18, 32, 20, P, tilt=-28), tube(curve([(300, 412, -40), (366, 414, -60), (412, 372, -66)]), np.linspace(32, 10, 29), P, k=20)],
             [spot(256, 382, 46, 56, L, soft=0.5), spot(256, 268, 80, 38, L, soft=0.8, a=0.7), *cheeks(256, 262, 92, '#ff6f8f', 0.55, 22), *[spot(x, y, 5, 4, '#e07b95', a=0.6) for x, y in ((192, 160), (210, 150), (304, 150), (322, 162), (334, 178))]])
    add_blob(b, mat_skin(**WET))
    w = mat_flat('#8fd6ff', rough=0.03, trans=0.85, coat=1, ior=1.33, emit=0.12); V, F = _drop(); mesh(V * np.array([21, 21, 58]) / S + W(256, 128, 40), F, w)
    return b, dict(cx=256, cy=222, gap=62, s=1.06, iris='#a8465f', my=256), 14


def _drop():
    import kit; V, F = kit._teardrop(); return V, F


def fin(x, y, d, tilt, col, tips, n=3, length=100, w=20, spread=24):
    for i in range(n):
        leaf(x, y, d - i * 4, length * (1 - 0.12 * abs(i - 1)), w, tilt + (i - (n - 1) / 2) * spread, col, col2=tips, bend=0.1, cup=0.12, coat=0.6)


def puddlefin():
    P, V, L = '#e79ac9', '#a990e0', '#fff0f7'
    fin(156, 212, 0, -64, '#5a9fe0', '#a8dcff', length=112); fin(356, 212, 0, 64, '#5a9fe0', '#a8dcff', length=112); fin(256, 138, 26, 0, '#5a9fe0', '#a8dcff', length=84, w=22, spread=32)
    b = Blob([ell(256, 218, 28, 114, 94, 90, P, k=30), ell(256, 366, 4, 68, 78, 62, V, k=34), ell(210, 432, 44, 29, 25, 34, V, k=18), ell(302, 432, 44, 29, 25, 34, V, k=18), ell(186, 356, 34, 17, 36, 20, V, tilt=30), ell(326, 356, 34, 17, 36, 20, V, tilt=-30), tube(curve([(300, 410, -40), (366, 410, -60), (408, 366, -66)]), np.linspace(30, 12, 29), V, k=20)],
             [spot(256, 378, 42, 60, L, soft=0.5), spot(256, 258, 74, 36, L, soft=0.8, a=0.6), *cheeks(256, 254, 82, '#ff6fa5', 0.5, 21), *[spot(x, y, 5, 4, '#b06ab8', a=0.6) for x, y in ((190, 170), (204, 156), (308, 156), (322, 170))]])
    add_blob(b, mat_skin(**WET)); fin(410, 372, -66, 40, '#5a9fe0', '#a8dcff', length=92, w=24, spread=34)
    gl = mat_flat('#bfe6ff', rough=0.03, trans=0.5, coat=1, ior=1.2, emit=0.45)
    for x, y, r in ((448, 280, 17), (424, 250, 10), (84, 330, 12)):
        ball(W(x, y, 0), r / S, gl)
    ball(on(b, 256, 150, 2), 10 / S, mat_flat('#bfe9ff', rough=0.05, coat=1, metal=0.3))
    return b, dict(cx=256, cy=214, gap=53, s=1.0, iris='#5a5fc0', my=250, lash=True), 14


def tidequeen():
    P, V = '#f5b3d2', '#a9a3ec'
    for s in (-1, 1):
        frill(256 + s * 106, 214, 0, s, '#e2608f', '#ffc2d6', length=66); 
        for k in range(3):
            pts = curve([(256 + s * 92, 166 + k * 8, 10 - k * 14), (256 + s * (146 + k * 8), 246, 8 - k * 14), (256 + s * (128 + k * 12), 330, 6 - k * 14), (256 + s * (166 + k * 8), 404 - k * 14, -k * 14)]); add_blob(Blob([tube(pts, np.interp(np.linspace(0, 1, len(pts)), [0, .3, .8, 1], [20, 25, 16, 3]), ['#6fb4ee', '#5a9fe0', '#8fcbf7'][k])]), mat_skin(**WET))
    fin(352, 414, -60, 62, '#4f97dd', '#b5e4ff', length=120, w=28, spread=32)
    b = Blob([ell(256, 220, 34, 110, 88, 88, P, k=30), ell(256, 340, 4, 46, 66, 44, V, k=24), ell(196, 352, 30, 15, 40, 18, P, tilt=26), ell(316, 352, 30, 15, 40, 18, P, tilt=-26)], [spot(256, 262, 74, 34, '#fff0f6', soft=0.8, a=0.6), *cheeks(256, 256, 84, '#ff6f9f', 0.5, 21)]); add_blob(b, mat_skin(**WET))
    add_blob(Blob([ell(256, 212, 0, 112, 92, 82, '#6fb4ee', k=30), ell(256, 300, -40, 66, 84, 34, '#5a9fe0', k=30)]), mat_skin(**WET))  # hair, seen from behind
    v, f, c = [], [], []; n = 72
    for i in range(15):
        t = i / 14
        for j in range(n):
            a = j / n * 6.2832; r = (40 + 56 * t ** 0.8) * (1 + 0.07 * t * math.sin(a * 9)); v.append(W(256 + r * math.cos(a), 330 + 118 * t + 5 * t * math.sin(a * 9 + 1), -r * 0.8 * math.sin(a))); c.append(rgb('#8d86de') * (1 - t) + rgb('#eae4ff') * t)
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(14) for j in range(n)]; mesh(np.array(v), f, mat_skin(rough=0.35, sss=0.1, coat=0.4), np.array(c))
    for s in (-1, 1):
        add_blob(Blob([ell(256 + s * 52, 160, 76, 74, 40, 52, '#6fb4ee', tilt=s * 26)]), mat_skin(**WET))
    gold = mat_flat('#f2c96a', rough=0.18, metal=0.95)
    wire([W(256 + 62 * math.cos(a), 124, 30 + 48 * math.sin(a)) for a in np.linspace(0, 6.2832, 50)], 7 / S, gold, taper=False); pearl = mat_flat('#fffaf2', rough=0.12, coat=1, sss=0.3)
    for i in range(9):
        a = math.radians(i * 40 - 90); x, d = 256 + 62 * math.cos(a), 30 - 48 * math.sin(a); h = 44 if i % 2 == 0 else 26; V2, F2 = _drop(); mesh(V2 * np.array([9, 6, h + 10]) / S + W(x, 126, d), F2, gold); ball(W(x, 126 - h - 10, d), (7 if i % 2 == 0 else 5) / S, pearl)
    ball(W(256, 118, 82), 9 / S, mat_flat('#ff7fa8', rough=0.05, coat=1))
    return b, dict(cx=256, cy=220, gap=54, s=0.98, iris='#3f7fd0', my=254, lash=True), 10


def petalit():
    C, K = '#fffaf3', '#ffc4d0'
    e = []
    for s, t in ((-1, 12), (1, 20)):
        r = math.radians(t); e += [tube(curve([(256 + s * 44, 158, 10), (256 + s * (44 + 60 * math.sin(r)), 96, 8), (256 + s * (44 + 118 * math.sin(r)), 34, -2)]), np.interp(np.linspace(0, 1, 29), [0, .5, 1], [19, 29, 9]), C, k=18, fur=0.6)]
    b = Blob(sitting(C, bw=72, bh=72, by=384, spread=46) + [ell(256, 234, 28, 112, 94, 90, C, k=30), ell(256, 264, 104, 36, 23, 24, C, k=24, fur=0.5), ell(338, 412, -56, 30, 30, 30, '#ffffff', fur=1.7)] + e,
             [spot(256, 392, 44, 50, '#ffffff'), *[spot(256 + s * (44 + 62 * math.sin(math.radians(t))), 92, 14, 52, '#ff9db5', tilt=s * t, soft=0.35) for s, t in ((-1, 12), (1, 20))], *cheeks(256, 268, 78, '#ff8fa5', 0.6), spot(256, 160, 40, 20, K, soft=0.8, a=0.5)])
    furry(b, (256, 230, 50, 1.08), length=0.07, c=(256, 230))
    for x, y, d, r, c in ((166, 178, 74, 25, '#ff9dbb'), (196, 152, 78, 19, '#ffd0de'), (148, 210, 66, 17, '#ffffff')):
        flower(x, y, d, r, c, face_out=(-0.35, -1, 0.35))
    leaf(150, 190, 60, 40, 12, -70, '#58ad4a', col2='#9fdc6a'); leaf(212, 150, 72, 34, 11, 30, '#58ad4a', col2='#9fdc6a')
    for i in range(7):
        a = math.radians(-70 + i * 23.3); flower(256 + 62 * math.sin(a), 322 + 14 * math.cos(a), 30 + 62 * math.cos(a), 13, ['#ff9dbb', '#ffffff', '#ffd76a'][i % 3], face_out=(math.sin(a), -math.cos(a), 0.3))
    return b, dict(cx=256, cy=230, gap=50, s=1.08, iris='#b8567a', nose=259, my=270, nose_col='#7a3a52'), 14


def sparkit():
    Y, L = '#ffcf45', '#fff3cf'
    ruff = Blob([ell(256, 240, 0, 126, 112, 50, '#fff0c0')]); add_blob(ruff, tone=0.8); add_fur(ruff, 42000, 0.2, seed=8, lift=0.35, clump=0.9, thick=0.0048, tone=0.1, flow=lambda p, n: np.stack([p[:, 0] * 2, np.full(len(p), 0.1), (p[:, 2] - 1.11) * 2], -1))
    b = Blob(sitting(Y, bw=68, bh=72, by=384, spread=44) + [ell(256, 232, 38, 100, 88, 84, Y, k=30), ell(256, 262, 108, 32, 21, 22, Y, k=22, fur=0.5), *ears(322, 156, 25, 28, Y, 30, d=34), tube(curve([(314, 416, -40), (368, 412, -60), (400, 372, -64)]), np.linspace(14, 9, 29), Y)],
             [spot(256, 396, 42, 48, L), spot(256, 270, 54, 32, L), *inner(328, 148, 12, 26, '#ffb48f', 30), *cheeks(256, 262, 72, '#ff9348', 0.65), spot(256, 168, 9, 26, '#e0912a', a=0.7), spot(228, 172, 6, 18, '#e0912a', tilt=-14, a=0.6), spot(284, 172, 6, 18, '#e0912a', tilt=14, a=0.6)])
    furry(b, (256, 230, 44, 1.0), length=0.052, count=85000, c=(256, 230))
    puff = Blob([ell(410, 346, -64, 26, 26, 26, '#fff6dc')]); add_fur(puff, 9000, 0.17, lift=1, clump=0.25, thick=0.004, flow=lambda p, n: n)
    glow = mat_flat('#fff0a0', emit=1.4)
    for x, y, d, a in ((372, 290, 20, 20), (446, 296, 0, -25), (128, 128, 40, -20), (100, 340, 30, 15)):
        z = [(0, 0), (9, -16), (1, -18), (11, -38), (-9, -14), (0, -12)]; t = math.radians(a); mesh(np.array([W(x + u * math.cos(t) - v * math.sin(t), y + u * math.sin(t) + v * math.cos(t), d) for u, v in z]), [(0, 1, 2, 3, 4, 5)], glow, smooth_shade=False)
    wire([W(*q) for q in curve([(256, 150, 40), (262, 122, 36), (256, 98, 34)])], 3.4 / S, mat_flat('#e0912a')); ball(W(256, 90, 34), 13 / S, mat_flat('#fff3b0', emit=1.5))
    return b, dict(cx=256, cy=230, gap=44, s=1.0, iris='#c07a1c', nose=257, my=269), 14


def emberbee():
    Y, B = '#ffc03a', '#5a2f35'
    for s in (-1, 1):
        for k, (l, w, t) in enumerate(((128, 40, 44), (88, 28, 74))):
            o = leaf(256 + s * 30, 190, -40 - k * 8, l, w, s * t, '#dff3ff', bend=0.1, vein=True); o.data.materials[0] = mat_flat('#cfeaff', rough=0.2, coat=1, sss=0.3)
    b = Blob([ell(256, 282, 10, 130, 112, 118, Y, k=30), ell(256, 306, 122, 34, 20, 16, Y, k=26, fur=0.5), ell(214, 402, 50, 17, 24, 17, B, k=10, fur=0.5), ell(298, 402, 50, 17, 24, 17, B, k=10, fur=0.5), ell(134, 300, 40, 16, 30, 16, B, tilt=36, k=10, fur=0.5), ell(378, 300, 40, 16, 30, 16, B, tilt=-36, k=10, fur=0.5)],
             [spot(256, 352, 260, 15, B, soft=0.25, front=None), spot(256, 196, 260, 13, B, soft=0.25, front=None), spot(256, 304, 66, 30, '#fff0c8', soft=0.6), *cheeks(256, 300, 86, '#ff7a45', 0.6)])
    furry(b, (256, 262, 56, 1.12), length=0.085, count=100000, c=(256, 270), clump=0.25)
    for s in (-1, 1):
        wire([W(*q) for q in curve([(256 + s * 30, 182, 50), (256 + s * 40, 140, 54), (256 + s * 66, 118, 60)])], 4 / S, mat_flat(B), taper=False); ball(W(256 + s * 66, 114, 60), 11 / S, mat_flat('#ffa33a', emit=1.2))
    flame(388, 356, -60, 84, 24, lean=0.35, tongues=3)
    return b, dict(cx=256, cy=262, gap=56, s=1.12, iris='#b86a1c', my=302), 14


def lava(b, lines, w=5):
    m = mat_flat('#ff8a2a', emit=3.2)
    for l in lines:
        wire([on(b, x, y, -0.6) for x, y in l], w / S, m)


def flinty():
    R = '#8d8794'; q = np.random.default_rng(2)
    b = Blob([ell(256, 222, 28, 112, 98, 90, R, k=14), ell(256, 374, 0, 80, 74, 70, '#807a88', k=14), ell(206, 434, 48, 30, 25, 34, R, k=8), ell(306, 434, 48, 30, 25, 34, R, k=8), ell(178, 430, -10, 36, 30, 46, R, k=8), ell(334, 430, -10, 36, 30, 46, R, k=8), ell(142, 226, 14, 27, 60, 26, '#6d6776', tilt=14, k=8), ell(370, 226, 14, 27, 60, 26, '#6d6776', tilt=-14, k=8), ell(256, 258, 108, 44, 30, 28, '#a9a3ae', k=16), tube([(320, 414, -44), (366, 396, -56), (378, 356, -56)], [17, 13, 8], '#6d6776', k=8)], [*cheeks(256, 262, 82, '#ff8a5a', 0.4)], res=0.02)
    n = b.normal(b.v); seeds = b.v[q.choice(len(b.v), 210)]; d = np.concatenate([np.sort(np.linalg.norm(b.v[i:i + 4000, None] - seeds[None], axis=-1), 1)[:, :2] for i in range(0, len(b.v), 4000)]); near = np.argmin(np.concatenate([np.linalg.norm(b.v[i:i + 4000, None] - seeds[None], axis=-1) for i in range(0, len(b.v), 4000)]), 1)
    c, _ = b.colour(b.v, n); edge = smooth(0, 0.035, d[:, 1] - d[:, 0])[:, None]; tint = (0.86 + 0.3 * q.random(210))[near][:, None]; sx, sy = sheet(b.v); calm = (np.maximum(smooth(0.8, 1.2, np.abs(sx - 256) / 88), smooth(0.8, 1.2, np.abs(sy - 238) / 58)) * (n[:, 1] < 0))[:, None] + (n[:, 1] >= 0)[:, None]
    mesh(b.v + n * (edge - 1) * calm * 5 / S, b.f, mat_skin(rough=0.78, sss=0, bump=0.55, scale=28, sheen=0), c * (1 - calm * (1 - (0.55 + 0.45 * edge) * tint)))
    lava(b, [[(256, 126), (246, 146), (264, 160), (254, 182)], [(216, 350), (234, 368), (222, 388), (240, 408)], [(296, 346), (286, 368), (304, 384), (292, 402)], [(334, 164), (320, 180), (330, 196)]]); flame(256, 134, 26, 70, 20, tongues=3)
    return b, dict(cx=256, cy=220, gap=50, s=1.04, iris='#e07a2c', nose=248, my=266, nose_col='#3c3440'), 14


def cindermole():
    B, L = '#a97a63', '#f3d3ad'
    b = Blob([ell(256, 300, 0, 108, 148, 92, B, k=30), ell(256, 206, 24, 92, 84, 82, B, k=36), ell(190, 140, 10, 20, 20, 14, B, k=10, fur=0.6), ell(322, 140, 10, 20, 20, 14, B, k=10, fur=0.6), ell(256, 246, 104, 42, 32, 32, B, k=24, fur=0.4), ell(204, 438, 46, 32, 22, 36, L, k=14, fur=0.25), ell(308, 438, 46, 32, 22, 36, L, k=14, fur=0.25), ell(150, 326, 52, 38, 28, 26, L, tilt=-14, k=16, fur=0.25), ell(362, 326, 52, 38, 28, 26, L, tilt=14, k=16, fur=0.25)],
             [spot(256, 372, 66, 74, L, soft=0.4), spot(256, 250, 50, 34, L), *cheeks(256, 244, 76, a=0.4)])
    furry(b, (256, 198, 46, 0.98), length=0.05, count=120000, c=(256, 200), tone=0.24)
    claw = mat_flat('#fff0d4', rough=0.25, coat=0.5)
    for s in (-1, 1):
        for i in range(3):
            x = 256 + s * (122 - i * 17); wire([W(x, 342, 70), W(x + s * 2, 350, 76), W(x + s * 1, 359, 72)], 4.2 / S, claw)
    ball(on(b, 256, 238, 6), np.array([17, 13, 13]) / S, mat_flat('#ff7a2a', rough=0.2, emit=0.55, coat=0.6))
    return b, dict(cx=256, cy=198, gap=46, s=0.98, iris='#c2662c', my=262), 14


def shroomie():
    C, R = '#fbe6cb', '#e0483f'
    b = Blob([ell(256, 356, 14, 86, 94, 80, C, k=30), ell(216, 440, 40, 28, 20, 30, C, k=16), ell(296, 440, 40, 28, 20, 30, C, k=16), ell(170, 372, 34, 18, 28, 18, C, tilt=26, k=14), ell(342, 372, 34, 18, 28, 18, C, tilt=-26, k=14)], [*cheeks(256, 366, 58, '#ff8a72', 0.6)]); add_blob(b, mat_skin(rough=0.55, sss=0.5, bump=0.06))
    cap = Blob([ell(256, 224, 0, 188, 154, 170, R)]); sx, sy = sheet(cap.v); n = cap.normal(cap.v); c, _ = cap.colour(cap.v, n)
    dots = [(256, 130, 118, 36), (170, 176, 122, 27), (346, 172, 122, 30), (242, 222, 168, 25), (112, 240, 92, 23), (404, 236, 92, 24), (318, 244, 152, 19), (190, 250, 146, 16)]; bump = np.zeros(len(c))
    for x, y, d, r in dots:
        p = on(cap, x, y); m = 1 - smooth(0.8, 1.05, np.linalg.norm(cap.v - p, axis=1) * S / r); c = c * (1 - m[:, None]) + rgb('#fff3e2') * m[:, None]; bump = np.maximum(bump, m)
    v = cap.v + n * bump[:, None] * 5 / S; z = v[:, 2]; cut = (462 - 268) / S; low = z < cut; r = np.linalg.norm(v[:, :2], axis=1); v[low, 2] = cut + 0.0 - 0.10 * smooth(0.55, 0.95, r[low]) + 0.04; c[low] = rgb('#f3d3ad') * (0.75 + 0.25 * np.sin(np.arctan2(v[low, 1], v[low, 0]) * 46))[:, None]
    mesh(v, cap.f, mat_skin(rough=0.5, sss=0.25, coat=0.12), c)
    return b, dict(cx=256, cy=346, gap=38, s=0.92, iris='#7a4a3a', my=378), 12


def leafdeer():
    M, L = '#b3e3c0', '#f9fdf0'
    b = Blob(sitting(M, paw='#7a5340', bw=70, bh=82, by=376, spread=42) + [ell(256, 224, 26, 100, 90, 86, M, k=30), ell(256, 258, 104, 38, 28, 28, M, k=26, fur=0.5), *[ell(256 + s * 122, 196, 8, 46, 21, 13, M, tilt=s * -16, k=16, fur=0.6) for s in (-1, 1)], ell(326, 408, -56, 22, 24, 22, L, fur=1.6)],
             [spot(256, 386, 42, 64, L), spot(256, 266, 48, 34, L), *[spot(256 + s * 124, 196, 30, 11, '#ffc0bd', tilt=s * -16) for s in (-1, 1)], *cheeks(256, 256, 74, a=0.45), *[spot(x, y, 7, 7, '#ffffff', soft=0.3) for x, y in ((214, 156), (238, 148), (274, 148), (298, 156), (256, 164), (190, 340), (184, 366), (196, 392), (322, 340), (328, 366), (316, 392))]])
    furry(b, (256, 220, 46, 1.05), length=0.055, c=(256, 220))
    bark = mat_flat('#8a5d3c', rough=0.8)
    for s in (-1, 1):
        a = [(256 + s * 32, 146, 26), (256 + s * 46, 108, 24), (256 + s * 76, 72, 20), (256 + s * 84, 38, 18)]; wire([W(*q) for q in curve(a)], 7.5 / S, bark); wire([W(*q) for q in curve([(256 + s * 46, 106, 24), (256 + s * 30, 76, 28), (256 + s * 28, 54, 28)])], 5.5 / S, bark); wire([W(*q) for q in curve([(256 + s * 66, 82, 22), (256 + s * 98, 74, 18), (256 + s * 114, 58, 16)])], 5 / S, bark)
        for x, y, t, l in ((84, 38, 10, 34), (80, 54, 60, 30), (28, 56, -20, 32), (30, 74, -64, 26), (114, 60, 50, 30), (96, 76, 100, 24), (74, 74, -30, 28)):
            leaf(256 + s * x, y, 22, l, l * 0.36, s * t, '#4ca04a', col2='#b5e06a', bend=0.15)
    return b, dict(cx=256, cy=220, gap=46, s=1.05, iris='#3f8f6a', nose=250, my=267, lash=True), 14


def shadowmoth():
    V, D = '#a08ae0', '#6a54b4'
    q = lambda s, pts, col, d, sp: _wing(s, pts, col, d, sp)
    for s in (-1, 1):
        q(s, [(30, 262), (74, 176), (140, 132), (204, 138), (222, 196), (196, 256), (130, 290), (50, 292)], ('#6a53b8', '#b9a4f2'), -30, (150, 200, 21)); q(s, [(30, 290), (110, 292), (168, 318), (178, 366), (142, 408), (92, 400), (50, 348)], ('#4d3a96', '#9079d9'), -18, (120, 350, 16))
    b = Blob([ell(256, 214, 34, 92, 82, 80, V, k=30), ell(256, 358, 6, 46, 84, 44, D, k=20, fur=0.6), ell(256, 296, 10, 66, 34, 56, '#f4eeff', k=18, fur=2.0)], [spot(256, 250, 60, 32, '#d9ccfb', soft=0.8, a=0.7), *cheeks(256, 248, 66, '#ff7fb0', 0.5), *[spot(256, y, 60, 6, '#b9a4f2', soft=0.4) for y in (344, 372, 400)]])
    furry(b, (256, 212, 42, 1.02), length=0.06, count=80000, c=(256, 214))
    for s in (-1, 1):
        a = Blob([tube(curve([(256 + s * 28, 142, 40), (256 + s * 46, 96, 40), (256 + s * 92, 74, 40)]), np.linspace(5, 3, 29), D)]); add_blob(a); add_fur(a, 3200, 0.09, lift=0.9, clump=0.1, flow=lambda p, n: n, thick=0.005); ball(W(256 + s * 96, 73, 40), 9 / S, mat_flat('#ffe9a0', emit=1.6))
    return b, dict(cx=256, cy=212, gap=42, s=1.02, iris='#d9a52c', my=246), 10


def _wing(s, pts, cols, d, moon):
    P = curve(pts + [pts[0]], 8)[:-1]; cx, cy = np.mean(P, 0)[:2]; n = len(P); v, c = [W(256 + s * cx, cy, d + 10)], [rgb(cols[1])]; f = []
    for k in range(1, 9):
        for i, p in enumerate(P):
            t = k / 8; x, y = cx + (p[0] - cx) * t, cy + (p[1] - cy) * t; v.append(W(256 + s * x, y, d + 10 * (1 - t * t) - abs(x) * 0.18)); m = np.exp(-(((x - moon[0]) ** 2 + (y - moon[1]) ** 2) / moon[2] ** 2) ** 3); m2 = np.exp(-(((x - moon[0] + 9) ** 2 + (y - moon[1] + 5) ** 2) / (moon[2] * 0.85) ** 2) ** 3)
            col = rgb(cols[1]) * (1 - t) + rgb(cols[0]) * t; col = col * (0.55 if k == 8 else 1); w = max(m - m2, 0); c.append(col * (1 - w) + rgb('#ffe9a0') * w)
    f = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + (k - 1) * n + i, 1 + k * n + i, 1 + k * n + (i + 1) % n, 1 + (k - 1) * n + (i + 1) % n) for k in range(1, 8) for i in range(n)]
    o = mesh(np.array(v), f, mat_skin(rough=0.6, sss=0, sheen=0.9), np.array(c)); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = 5 / S


def bubble():
    B, L = '#59b4ee', '#f2fbff'
    b = Blob([ell(262, 282, 10, 118, 100, 96, B, k=30), ell(262, 312, 96, 40, 24, 18, B, k=26), ell(168, 320, 50, 30, 16, 12, '#3f97d9', tilt=-34, k=12), ell(356, 320, 50, 30, 16, 12, '#3f97d9', tilt=34, k=12)], [spot(262, 344, 100, 52, L, soft=0.4), *cheeks(262, 304, 78, '#ff8fb0', 0.5), *[spot(x, y, 6, 5, '#8fd6ff', a=0.8) for x, y in ((210, 206), (228, 196), (300, 196), (316, 208))]]); add_blob(b, mat_skin(**WET))
    fin(262, 196, 0, 8, '#3f97d9', '#9fe0ff', length=62, w=18, spread=30); fin(150, 280, -40, -84, '#3f97d9', '#9fe0ff', length=72, w=24, spread=40)
    return b, dict(cx=262, cy=272, gap=52, s=1.02, iris='#2f74b8', my=308), 10


def voltjelly():
    Y = '#ffcb3d'
    b = Blob([ell(256, 214, 0, 152, 138, 138, Y)], [spot(256, 238, 110, 60, '#fff6cf', soft=0.9, a=0.6), *cheeks(256, 254, 88, '#ff9a4a', 0.6, 22)]); n = b.normal(b.v); c, _ = b.colour(b.v, n); v = b.v.copy(); a = np.arctan2(v[:, 1], v[:, 0]); cut = (462 - 278) / S; low = v[:, 2] < cut; v[low, 2] = cut + (v[low, 2] - cut) * 0.16; rr = np.linalg.norm(v[:, :2], axis=1); k = smooth(cut + 0.14, cut, v[:, 2]); v[:, 2] += k * smooth(0.45, 0.7, rr) * 0.05 * np.sin(a * 11); v[:, :2] *= (1 + 0.06 * k)[:, None]
    mesh(v, b.f, mat_skin(rough=0.12, sss=0.7, coat=0.9, glow=0.34), c)
    for i in range(9):
        t = -1 + i / 4; x = 256 + t * 104; d = 40 * math.cos(t * 1.5) * (1 if i % 2 else -1); col = ['#ffe27a', '#7fd0ff'][i % 2]; pts = curve([(x, 276, d), (x + 14 * math.sin(i * 2.1), 330, d), (x - 14 * math.sin(i * 2.1 + 0.6), 382, d), (x + 9 * math.sin(i), 430 - 12 * abs(t) * 2, d)]); add_blob(Blob([tube(pts, np.linspace(9.5, 3, len(pts)), col)]), mat_skin(rough=0.15, sss=0.5, coat=0.8, glow=0.5))
    glow = mat_flat('#fff3a0', emit=2.2)
    for x, y, a in ((112, 352, 16), (404, 344, -18), (384, 412, 10)):
        z = [(0, 0), (11, -20), (2, -22), (14, -46), (-11, -17), (0, -15)]; t = math.radians(a); mesh(np.array([W(x + u * math.cos(t) - q * math.sin(t), y + u * math.sin(t) + q * math.cos(t), 10) for u, q in z]), [(0, 1, 2, 3, 4, 5)], glow, smooth_shade=False)
    return b, dict(cx=256, cy=222, gap=54, s=1.08, iris='#c07f1c', my=260), 12


def tidepup():
    B, L = '#93cbee', '#f8fcff'
    b = Blob([ell(256, 230, 40, 106, 92, 90, B, k=30), ell(256, 384, 0, 104, 70, 84, B, k=34), ell(256, 262, 126, 44, 28, 24, L, k=20, fur=0.4), ell(158, 420, 50, 50, 17, 26, B, tilt=-24, k=16, fur=0.5), ell(354, 420, 50, 50, 17, 26, B, tilt=24, k=16, fur=0.5), ell(116, 398, -50, 34, 14, 18, B, tilt=36, fur=0.5), ell(108, 424, -50, 34, 13, 18, B, tilt=-10, fur=0.5)],
             [spot(256, 398, 62, 54, L, soft=0.5), spot(256, 266, 60, 34, L), *cheeks(256, 264, 80, '#ff8f9a', 0.5), *[spot(x, y, 7, 6, '#4a8cc0', a=0.6) for x, y in ((204, 168), (222, 158), (296, 160), (312, 172), (176, 360), (190, 346), (330, 352))]])
    furry(b, (256, 226, 50, 1.14), length=0.03, count=150000, c=(256, 226), lift=0.3, clump=0.15)
    wk = mat_flat('#ffffff', rough=0.4)
    for s in (-1, 1):
        for k in (-1, 0, 1):
            wire([W(256 + s * 34, 266 + k * 7, 146), W(256 + s * 74, 262 + k * 13, 142), W(256 + s * 104, 268 + k * 20, 122)], 1.5 / S, wk)
    v, f, c = [], [], []
    for i in range(9):
        for j in range(25):
            a = math.radians(-78 + j * 6.5); r = 27 * i / 8; v.append(W(330 + r * math.sin(a), 176 - r * math.cos(a) * 1.02, 86 + 5 * math.sin(i / 8 * 3.1) + 1.8 * math.cos(j * 1.57) * i / 8)); c.append(rgb('#ffd9c2') * (0.8 + 0.2 * math.cos(j * 1.57)) + rgb('#ff8f7a') * (0.35 if i in (4, 7) else 0))
    f = [(i * 25 + j, i * 25 + j + 1, (i + 1) * 25 + j + 1, (i + 1) * 25 + j) for i in range(8) for j in range(24)]; o = mesh(np.array(v), f, mat_skin(rough=0.25, coat=0.7), np.clip(np.array(c), 0, 1)); o.modifiers.new('t', 'SOLIDIFY').thickness = 5 / S
    return b, dict(cx=256, cy=226, gap=50, s=1.14, iris='#2f5f94', nose=250, my=270, nose_col='#26262f'), 14


def flake(b, x, y, r, out=5):
    m = mat_flat('#7fd0ff', emit=0.7, rough=0.2); p = on(b, x, y, out)
    for i in range(3):
        a = math.radians(i * 60 + 30); u = np.array([math.cos(a), 0, math.sin(a)]) * r / S; wire([p - u, p + u], 2.2 / S, m, taper=False)
        for s in (-1, 1):
            for k in (-1, 1):
                a2 = a + k * 0.8; wire([p + u * s * 0.55, p + u * s * 0.55 + s * np.array([math.cos(a2), 0, math.sin(a2)]) * r * 0.36 / S], 1.7 / S, m, taper=False)


def frostnip():
    F, I = '#f3f8ff', '#8fcdf5'
    b = Blob(sitting(F, bw=68, bh=80, by=376, spread=44) + [ell(256, 222, 26, 108, 90, 88, F, k=30), ell(256, 256, 108, 34, 23, 26, F, k=22, fur=0.5), *ears(336, 128, 33, 52, F, 18), ell(160, 256, 14, 30, 20, 20, F, tilt=54, fur=1.7), ell(352, 256, 14, 30, 20, 20, F, tilt=-54, fur=1.7),
                                                       tube(curve([(310, 416, -40), (378, 416, -56), (420, 370, -60), (418, 312, -56)]), np.interp(np.linspace(0, 1, 43), [0, .6, 1], [22, 40, 14]), F, fur=1.6)],
             [*inner(340, 120, 17, 44, '#8fcdf5', 18), spot(204, 440, 30, 34, MARK[WHO], soft=0.5), spot(308, 440, 30, 34, MARK[WHO], soft=0.5), *cheeks(256, 256, 78, '#ff9fbc', 0.5), spot(420, 306, 60, 46, I, soft=0.5), spot(158, 78, 20, 26, I, soft=0.6), spot(354, 78, 20, 26, I, soft=0.6), spot(256, 160, 60, 22, '#cfe6fb', soft=0.8, a=0.7)])
    furry(b, (256, 220, 50, 1.06), length=0.08, c=(256, 220), tone=0.08); flake(b, 256, 166, 17, 12)
    return b, dict(cx=256, cy=220, gap=50, s=1.06, iris='#2f8fd0', nose=250, my=265, nose_col='#3a3f5a'), 14


def crystal(x, y, d, h, w, tilt, col, turn=20):
    n = 6; v = [(0, 0, 0)]
    for z, r in ((0, 0.72), (0.62, 1.0)):
        v += [(math.cos(i * 6.2832 / n + 0.3) * w * r, math.sin(i * 6.2832 / n + 0.3) * w * r, z * h) for i in range(n)]
    v.append((w * 0.12, 0, h)); f = [(1 + i, 1 + (i + 1) % n, 7 + (i + 1) % n, 7 + i) for i in range(n)] + [(7 + i, 7 + (i + 1) % n, 13) for i in range(n)]; M = rot((tilt, 0, turn))
    mesh(np.array([M @ np.array(q) / S for q in v]) + W(x, y, d), f, nodes('crystal', lambda nt: pbsdf(nt, Base_Color=(*rgb(col), 1), Roughness=0.08, Transmission_Weight=0.35, IOR=1.4, Coat_Weight=1, Emission_Color=(*rgb(col), 1), Emission_Strength=0.38).outputs[0]), smooth_shade=False)


def crystalcrab():
    C, L = '#f0a588', '#ffe9da'
    for i, (x, h, t) in enumerate(((256, 128, 0), (212, 96, -14), (300, 96, 14), (172, 70, -28), (340, 70, 28), (234, 74, -6), (278, 74, 8))):
        crystal(x, 250, -14 if i < 5 else 34, h, 20 if i < 5 else 14, t, ['#a98cf0', '#c4adff', '#c4adff', '#8f9bf5', '#8f9bf5', '#e0c9ff', '#e0c9ff'][i], turn=i * 17)
    b = Blob([ell(256, 330, 20, 128, 92, 94, C, k=30), *[tube(curve([(256 + s * 96, 372 + k * 8, 16 - k * 26), (256 + s * (150 + k * 6), 388, 20 - k * 30), (256 + s * (166 + k * 16), 448 - k * 5, 24 - k * 34)]), np.linspace(14, 6, 29), C, k=10) for s in (-1, 1) for k in range(3)], *[tube(curve([(256 + s * 104, 310, 34), (256 + s * 158, 286, 44), (256 + s * 164, 232, 44)]), np.linspace(18, 15, 29), C, k=12) for s in (-1, 1)]],
             [spot(256, 384, 84, 34, L, soft=0.5), *cheeks(256, 352, 84, '#ff6f5a', 0.55, 22), *[spot(x, y, 6, 5, '#d97a5c', a=0.6) for x, y in ((186, 270), (206, 260), (306, 260), (326, 270))]]); add_blob(b, mat_skin(rough=0.35, sss=0.3, coat=0.5, bump=0.12, scale=22))
    for s in (-1, 1):
        crystal(256 + s * 158, 238, 48, 104, 27, s * -12, '#7fd6ff', 10); crystal(256 + s * 186, 232, 44, 78, 21, s * 26, '#a8e8ff', 40); crystal(256 + s * 138, 226, 40, 56, 15, s * -34, '#d0f4ff', 70)
    return b, dict(cx=256, cy=322, gap=52, s=1.06, iris='#3f7fd0', my=358), 10


def snowowl():
    F, G = '#fbfbff', '#c4d3ee'
    b = Blob([ell(256, 320, 0, 118, 138, 98, F, k=30), ell(256, 212, 26, 112, 88, 88, F, k=36), *ears(326, 142, 24, 34, F, 24, d=20), ell(146, 330, 4, 34, 96, 62, G, tilt=8, k=16), ell(366, 330, 4, 34, 96, 62, G, tilt=-8, k=16)],
             [spot(214, 216, 48, 50, '#ffffff', soft=0.2), spot(298, 216, 48, 50, '#ffffff', soft=0.2), spot(256, 160, 70, 22, '#a9bde4', soft=0.8, a=0.7), *cheeks(256, 254, 76, '#ff9fb5', 0.4), *[spot(x, y, 9, 5, '#8fa9dc', soft=0.5) for r, y in enumerate((316, 340, 364, 388, 410)) for x in range(196 + (r % 2) * 15, 322, 30)]])
    furry(b, (256, 214, 44, 1.14), length=0.075, count=110000, c=(256, 214), clump=0.7, thick=0.006, tone=0.1, extra=[(256, 246, 18, 18)])
    bk = Blob([ell(256, 246, 118, 13, 19, 16, '#f0a93a', k=6), tube([(256, 248, 126), (256, 264, 124)], [10, 3], '#e08f22', k=6)]); add_blob(bk, mat_skin(rough=0.25, coat=0.6)); gold = mat_flat('#f0a93a', rough=0.4)
    for s in (-1, 1):
        for k in (-1, 0, 1):
            ball(W(256 + s * 42 + k * 15, 452, 72), np.array([8, 17, 9]) / S, gold)
    star(256, 148, 104, 21); 
    for r in (50, 58):
        wire([W(214 + r * 0 + 45 * math.cos(a), 214 + 47 * math.sin(a), 0) * np.array([1, 0, 1]) + np.array([0, on(b, 214 + 45 * math.cos(a), 214 + 47 * math.sin(a), 13)[1], 0]) for a in np.linspace(0, 6.2832, 40)], 2.4 / S, mat_flat('#d9b25a', rough=0.2, metal=0.9), taper=False) if r == 50 else wire([W(298 + 45 * math.cos(a), 214 + 47 * math.sin(a), 0) * np.array([1, 0, 1]) + np.array([0, on(b, 298 + 45 * math.cos(a), 214 + 47 * math.sin(a), 13)[1], 0]) for a in np.linspace(0, 6.2832, 40)], 2.4 / S, mat_flat('#d9b25a', rough=0.2, metal=0.9), taper=False)
    return b, dict(cx=256, cy=214, gap=43, s=1.14, iris='#e8a020', mouth='none', my=262), 12


def star(x, y, d, r, col='#ffd35a', emit=1.2, tilt=0):
    v = [W(x, y, d + r * 0.36), W(x, y, d - r * 0.36)] + [W(x + (r if i % 2 == 0 else r * 0.5) * math.sin(math.radians(i * 36 + tilt)), y - (r if i % 2 == 0 else r * 0.5) * math.cos(math.radians(i * 36 + tilt)), d) for i in range(10)]
    o = mesh(np.array(v), [(0, 2 + (i + 1) % 10, 2 + i) for i in range(10)] + [(1, 2 + i, 2 + (i + 1) % 10) for i in range(10)], mat_flat(col, rough=0.2, emit=emit * 0.5, coat=1), smooth_shade=False); m = o.modifiers.new('b', 'BEVEL'); m.width = r * 0.12 / S; m.segments = 3


def starling():
    V, L = '#a394ea', '#fff6ea'
    b = Blob([ell(256, 226, 34, 100, 90, 88, V, k=30), ell(256, 354, 0, 110, 92, 92, V, k=36), ell(154, 356, 14, 30, 74, 62, '#7461c9', tilt=10, k=12), ell(358, 356, 14, 30, 74, 62, '#7461c9', tilt=-10, k=12), ell(380, 416, -60, 62, 15, 26, '#7461c9', tilt=24, k=14), ell(376, 432, -60, 56, 13, 24, '#7461c9', tilt=4, k=14)],
             [spot(256, 250, 70, 56, L, soft=0.4), spot(256, 382, 72, 62, L, soft=0.5), *cheeks(256, 262, 72, '#ff8fa5', 0.6), *[spot(x, y, 5, 5, '#ffe9a0', soft=0.3) for x, y in ((196, 160), (222, 148), (292, 148), (318, 162), (150, 330), (156, 360), (150, 388), (362, 330), (356, 360), (364, 388), (184, 184), (328, 184))]])
    furry(b, (256, 222, 44, 1.08), length=0.065, count=105000, c=(256, 222), clump=0.55, extra=[(256, 250, 16, 14)])
    bk = Blob([ell(256, 250, 124, 16, 11, 20, '#f2a93c', k=6), tube([(256, 249, 132), (256, 256, 152)], [10, 3], '#f2a93c', k=6)]); add_blob(bk, mat_skin(rough=0.25, coat=0.6))
    for t, l in ((-24, 52), (6, 66), (34, 50)):
        leaf(256, 142, 26, l, 11, t, '#6a57c4', col2='#c4b6ff', bend=0.2, coat=0.1)
    star(264, 72, 30, 24, tilt=12)
    leg = mat_flat('#d98f34', rough=0.5)
    for s in (-1, 1):
        for k in (-1, 0, 1):
            ball(W(256 + s * 34 + k * 11, 454, 58), np.array([6, 14, 6]) / S, leg)
    for x, y, r in ((112, 190, 9), (420, 214, 12), (92, 268, 6), (440, 306, 7)):
        star(x, y, 0, r, emit=2)
    return b, dict(cx=256, cy=222, gap=44, s=1.08, iris='#d9952c', mouth='none', my=262), 14


ALL = [emberkit, emberlynx, emberlord, sproutle, mossback, elderoot, bubblit, puddlefin, tidequeen, petalit, sparkit, emberbee, flinty, cindermole, shroomie, leafdeer, shadowmoth, bubble, voltjelly, tidepup, frostnip, crystalcrab, snowowl, starling]

# where the neck is, and how far each body stretches: (neck, head, body, width)
SHAPE = {n: (318, 0.84, 1.26, 0.96) for n in ('emberkit', 'emberlynx', 'petalit', 'sparkit', 'leafdeer', 'frostnip')}
SHAPE |= {'emberlord': (320, 0.88, 1.2, 1.06), 'sproutle': (322, 0.84, 1.22, 1.0), 'mossback': (312, 0.86, 1.18, 1.0), 'elderoot': (322, 0.9, 1.12, 1.0), 'bubblit': (318, 0.84, 1.26, 0.98), 'puddlefin': (308, 0.84, 1.24, 0.98), 'tidequeen': (300, 0.84, 1.2, 1.0),
          'flinty': (312, 0.84, 1.24, 1.1), 'cindermole': (290, 0.88, 1.12, 1.08), 'tidepup': (312, 0.84, 1.22, 1.0), 'snowowl': (290, 0.86, 1.14, 1.0), 'starling': (300, 0.86, 1.16, 1.0), 'shadowmoth': (290, 0.86, 1.2, 1.0), 'shroomie': (268, 0.86, 1.2, 1.0)}
FACE = {'emberkit': dict(iris='#ffb21f', fang=1), 'emberlynx': dict(iris='#ffc21f', fang=1, mouth='smirk'), 'emberlord': dict(iris='#ffb000', fang=2), 'sproutle': dict(iris='#c6e02c', mouth='smirk'), 'mossback': dict(iris='#d3c23a', lid=0.2), 'elderoot': dict(iris='#e0b83a', lid=0.12, slit=1.0), 'bubblit': dict(iris='#ff5f8f', slit=1.0), 'puddlefin': dict(iris='#4fd0ff', mouth='smirk'), 'tidequeen': dict(iris='#45c8ff'),
        'petalit': dict(iris='#e0487f', mouth='smirk'), 'sparkit': dict(iris='#4fc3ff', mouth='smirk', fang=1), 'emberbee': dict(iris='#ff9a1f', mouth='smirk'), 'flinty': dict(iris='#ff7a1f'), 'cindermole': dict(iris='#ff9a3a', mouth='smirk', lid=0.18), 'shroomie': dict(iris='#e8a03a', lid=0.12), 'leafdeer': dict(iris='#3fd09a'), 'shadowmoth': dict(iris='#ffcf2f'), 'bubble': dict(iris='#ffd23a', mouth='smirk'), 'voltjelly': dict(iris='#2fa8ff'), 'tidepup': dict(iris='#4fb0ff'),
        'frostnip': dict(iris='#3fc0ff', mouth='smirk'), 'crystalcrab': dict(iris='#5fd0ff'), 'snowowl': dict(iris='#ffb21f'), 'starling': dict(iris='#ffd23a', mouth='smirk')}


TINT = {}  # filled in by grand.py: how a grown form repaints the companion it comes from


def build(make):
    """a companion ready to shoot: (face blob, face settings, yaw, warp settings)"""
    global WHO
    WHO = make.__name__; kit.SHIFT = TINT.get(WHO); b, f, yaw = make(); kit.SHIFT = None; return b, {**f, **FACE[WHO]}, yaw, SHAPE.get(WHO)
