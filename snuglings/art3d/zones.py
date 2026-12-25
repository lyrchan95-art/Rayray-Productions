"""python zones.py OUT_DIR [--draft] [name ...]  Renders the five battle landscapes (portrait, 9:16)."""
import sys
import time
from pathlib import Path
from scenery import *

rnd = np.random.default_rng(11)
FEET = ((-1.15, 7.4), (1.9, 15.5))  # where your friend and the wild one stand
near = lambda x, y: sum(np.exp(-(((x - a) / (0.16 * b)) ** 2 + ((y - b) / (0.17 * b)) ** 2)) for a, b in FEET)
view = lambda y: 0.262 * y  # half width of the picture at a distance


def scatter(assets, n, y, ok, h, size, seed=0, side=0.0):
    q = np.random.default_rng(seed); k = 0
    for _ in range(n * 30):
        if k >= n:
            break
        yy = y[0] + (y[1] - y[0]) * q.random() ** 1.3; u = q.random() * 2 - 1; u = math.copysign(side + (1 - side) * abs(u), u); xx = u * view(yy)
        if ok(xx, yy):
            put(assets[q.integers(len(assets))], xx, yy, float(h(np.array(xx), np.array(yy))) - 0.02, size * (0.7 + 0.6 * q.random()), q.random() * 360); k += 1


clear = lambda x, y: near(x, y) < 0.18


def meadow():
    kit.HAZE = ('#ffe9c8', 22, 120, 0.72); sky([(0.45, '#ffeccb'), (0.62, '#c9e6f6'), (1.0, '#7fc0ee')], '#dcebff', 0.75); sun((0.55, 0.45, -0.62), 4.2, '#ffe0a8')
    h = lambda x, y: 1.1 * smooth(16, 40, y) * fbm(x * 0.08 + 5, y * 0.07, 3) + 5.5 * smooth(26, 70, y) * fbm(x * 0.05 + 2, y * 0.045 + 1, 3, 4) + 0.18 * fbm(x * 0.6, y * 0.6, 3)

    def col(x, y, z, s):
        c = mixc('#6fae45', '#b5d765', fbm(x * 0.5, y * 0.5, 4, 2)); wheat = smooth(0.5, 0.56, noise(x * 0.09 + 3, y * 0.06 + 8, 5)) * smooth(22, 28, y); c = mixc(c, rgb('#f2c65a'), wheat * 0.9)
        return mixc(c, rgb('#d9c07a'), np.clip(near(x, y) * 1.1 + 0.8 * np.exp(-((x - 0.55 * np.sin(y * 0.22) - 0.4) / (0.05 * y + 0.35)) ** 2) * smooth(9, 14, y), 0, 0.8))
    terrain(h, col, (-34, 34), (2, 110), 300, 480); grass(h, (view(3.5), view(26)), (3.5, 26), 150000, ('#6aa83e', '#d6e874'), 0.34, keep=lambda x, y: 1 - np.clip(near(x, y) * 1.5, 0, 0.93))
    T = [tree(seed=i, cols=c) for i, c in enumerate([('#3f8f46', '#a6d861'), ('#4a9440', '#c4de62'), ('#d9822e', '#ffd25e')])]; put(T[0], -5.0, 20, h(-5.0, 20), 2.9); put(T[1], 6.2, 24, h(6.2, 24), 2.9, 80); put(T[2], 5.6, 33, h(5.6, 33), 2.6, 30)
    for i, (x, y, s) in enumerate(((-12, 48, 3.6), (-8, 52, 3.2), (12, 46, 3.4), (16, 55, 4), (5, 60, 3), (-17, 60, 4), (1, 70, 3.4))):
        put(T[i % 3], x, y, h(x, y) - 0.1, s, i * 70)
    put(windmill(), -3.3, 34, h(-3.3, 34) - 0.05, 4.6, 14); put(cottage(), -0.3, 38, h(-0.3, 38), 2.2, -20); F = [bloom('#ff9fb6', r=24, col2='#ffd3dc'), bloom('#fff6ea', r=22, petals=8), bloom('#c3a4ee', r=20), bloom('#ff8f70', r=22, petals=6)]
    scatter(F, 85, (4.6, 17), clear, h, 1.0, 5, 0.3); sf = sunflower()
    for x, y, s, t in ((1.42, 6.0, 0.95, 18), (1.72, 6.9, 1.12, -6), (2.0, 8.2, 1.3, 10), (-2.35, 9.6, 1.35, -16), (-2.75, 10.8, 1.5, 6), (3.1, 12.6, 1.3, -14)):
        put(sf, x, y, h(x, y) - 0.05, s, t)
    scatter([bush(seed=1, bloom='#ff9fb6'), bush(seed=2)], 9, (13, 24), lambda x, y: clear(x, y) and abs(x) > 0.55 * view(y), h, 1.5, 3, 0.6)
    C = [cloud(i) for i in range(3)]; put(C[0], -13, 80, 27, 7.5); put(C[1], 14, 85, 22, 6.5); put(C[2], 5, 95, 40, 7.5)


def ember():
    kit.HAZE = ('#ffc39a', 26, 120, 0.3); sky([(0.45, '#ffd9a6'), (0.62, '#ff9f7a'), (1.0, '#8f5a86')], '#ffd6c2', 0.62); sun((-0.6, 0.35, -0.5), 3.8, '#ffc07a')
    cone = lambda x, y: np.hypot((x - 5) / 1.0, (y - 74) / 1.0)
    h = lambda x, y: 0.25 * fbm(x * 0.6, y * 0.6, 3) + 1.6 * smooth(16, 36, y) * fbm(x * 0.12, y * 0.12, 4, 3, True) + np.where(cone(x, y) < 5, 25 + 0.4 * cone(x, y), 27 * np.exp(-(cone(x, y) - 5) / 15)) * (0.86 + 0.28 * fbm(x * 0.12 + 4, y * 0.12, 4, 7, True)) * smooth(28, 48, y) + 9 * smooth(38, 70, y) * smooth(4, 24, np.abs(x + 2)) * fbm(x * 0.07 + 1, y * 0.07, 4, 9, True)

    def lava(x, y):
        a = np.arctan2(y - 74, x - 5); r = cone(x, y); w = 0; n = fbm(x * 0.2, y * 0.2, 3, 5) - 0.5
        for k, b in ((-1.75, 0.09), (-1.3, 0.06), (-2.25, 0.07)):
            w = np.maximum(w, np.exp(-(((a - k + n * 0.55) * r) / (0.9 + b * r)) ** 2))
        return np.where(r < 5.4, 1, w * (1 - smooth(20, 36, r)))

    def col(x, y, z, s):
        g = mixc('#c07a58', '#eab183', fbm(x * 0.5, y * 0.5, 4, 2)); g = mixc(g, mixc('#5d3646', '#a8605a', fbm(x * 0.35, y * 0.35, 4, 8)), np.maximum(smooth(0.4, 1.3, s) * 0.85, smooth(24, 40, y) * 0.9)); g = mixc(g, rgb('#a7a24e'), smooth(0.55, 0.7, noise(x * 0.4, y * 0.4, 6)) * (1 - smooth(18, 30, y)) * 0.7); g = mixc(g, rgb('#f6c998'), np.clip(near(x, y), 0, 0.75)); return mixc(g, rgb('#ff8a24'), np.clip(lava(x, y) * 1.2, 0, 1) * smooth(35, 45, y))
    terrain(h, col, (-40, 45), (2, 110), 340, 480)
    X, Y = np.meshgrid(np.linspace(-20, 30, 260), np.linspace(40, 78, 240)); L = lava(X, Y); i = np.arange(239 * 260).reshape(239, 260)[:, :-1].ravel(); f = np.stack([i, i + 1, i + 261, i + 260], -1); f = f[(L.ravel()[f] > 0.55).all(1)]; mesh_fast(np.stack([X, Y, h(X, Y) + 0.14], -1).reshape(-1, 3), f, mat_skin(glow=0.75, sss=0), mixc('#ff3a08', '#ffa21f', smooth(0.6, 1, L)).reshape(-1, 3))
    grass(h, (view(3.5), view(22)), (3.5, 22), 42000, ('#a9702e', '#f0c45a'), 0.3, keep=lambda x, y: smooth(0.42, 0.62, noise(x * 0.7, y * 0.7, 6)) * (1 - np.clip(near(x, y) * 1.5, 0, 0.95)))
    k = kiln(); put(k, -3.5, 20.5, h(-3.5, 20.5) - 0.05, 2.5, 12); put(k, -5.6, 29, h(-5.6, 29) - 0.05, 2.6, 30); put(k, 6.0, 29, h(6.0, 29) - 0.05, 2.6, -14); R = [rock('#8a5a5e', '#d9a08c', i) for i in range(3)]
    scatter(R, 22, (6, 26), clear, h, 0.9, 4, 0.6); put(R[0], 2.05, 7.6, h(2.05, 7.6), 1.6, 30); put(R[1], -2.9, 11, h(-2.9, 11), 1.7, 100); T = [tree(seed=4, cols=('#c4502c', '#ffb04a'), trunk='#5f3d3a')]; put(T[0], 4.7, 18.5, h(4.7, 18.5), 2.5, 40); put(T[0], -8, 34, h(-8, 34), 3, 120)
    pot, teal = mat_flat('#e59a72', rough=0.35, coat=0.6), mat_flat('#7fc3bd', rough=0.25, coat=0.8)
    for x, y, s, m in ((-2.6, 17.4, 0.42, pot), (-2.0, 18, 0.32, teal), (-3.2, 16.6, 0.34, teal), (1.32, 6.0, 0.24, teal), (1.62, 6.7, 0.32, pot)):
        lathe([(0.5 * s, 0), (0.85 * s, 0.35 * s), (0.9 * s, 0.75 * s), (0.6 * s, 1.15 * s), (0.42 * s, 1.3 * s), (0.55 * s, 1.45 * s), (0.45 * s, 1.44 * s), (0.36 * s, 1.2 * s)], m, x, y, h(x, y))
    scatter([bloom('#ffb347', r=22, petals=6), bloom('#ff7a5c', r=20)], 34, (4.6, 14), clear, h, 0.95, 5, 0.4); s = [cloud(i + 4, '#ffcdb4', 0.25) for i in range(3)]; put(s[0], 5.5, 74, 28, 4.2); put(s[1], 9, 78, 33, 4.8); put(s[2], -15, 84, 30, 6.5)


def woods():
    kit.HAZE = ('#86a9c4', 13, 62, 0.86); sky([(0.4, '#a9c8d2'), (0.62, '#7d93bd'), (1.0, '#3f3b78')], '#b9c6f6', 0.95); sun((0.35, 0.5, -0.8), 2.4, '#dfe4ff')
    h = lambda x, y: 0.3 * fbm(x * 0.5, y * 0.5, 3) + 0.9 * smooth(1.5, 7, np.abs(x) * 9 / np.maximum(y, 5)) * smooth(9, 20, y) * fbm(x * 0.2, y * 0.2, 3, 2) * 2

    def col(x, y, z, s):
        c = mixc('#2f6f60', '#6fae7a', fbm(x * 0.6, y * 0.6, 4, 2)); c = mixc(c, rgb('#6a5a98'), smooth(0.52, 0.7, noise(x * 0.35, y * 0.35, 3)) * 0.6); return mixc(c, rgb('#b99a86'), np.clip(near(x, y) + 0.85 * np.exp(-((x - 0.7 * np.sin(y * 0.25)) / (0.045 * y + 0.3)) ** 2), 0, 0.8))
    terrain(h, col, (-30, 30), (2, 70), 260, 320); grass(h, (view(3.5), view(24)), (3.5, 24), 95000, ('#3d8f70', '#b0e09a'), 0.32, keep=lambda x, y: 1 - np.clip(near(x, y) * 1.5 + np.exp(-((x - 0.7 * np.sin(y * 0.25)) / (0.04 * y + 0.2)) ** 2), 0, 0.95))

    def trunk(seed):
        def build():
            q = np.random.default_rng(seed); b = Blob([tube([(256, G + 10, 0), (250 + q.normal() * 10, 260, 0), (256 + q.normal() * 14, 40, 0), (262, -260, 0)], [46, 33, 28, 24], '#6b5276')] + [tube([(256, G - 50, 0), (256 + math.cos(a) * 82, G + 10, math.sin(a) * 74)], [26, 8], '#5c4668', k=24) for a in np.arange(5) * 1.256 + seed], res=0.05); n = b.normal(b.v); b.v += n * ((fbm(b.v[:, 0] * 7 + 9, b.v[:, 2] * 1.6 + 9, 3, seed, True) - 0.5) * 0.09)[:, None]
            c = mixc('#5a4468', '#a08ab4', np.clip(0.5 - n[:, 0] * 0.4 + (fbm(b.v[:, 0] * 7 + 9, b.v[:, 2] * 1.6 + 9, 3, seed) - 0.5), 0, 1)); c = mixc(c, rgb('#5fa37a'), smooth(0.5, 0.75, noise(b.v[:, 0] * 3 + 5, b.v[:, 2] * 2.0 + 5, 7)) * 0.75); mesh(b.v, b.f, mat_skin(rough=0.9, sss=0), c)
        return asset(build)
    T = [trunk(i) for i in range(3)]
    for i, (x, y, s) in enumerate(((-3.3, 12.8, 2.2), (4.1, 15, 2.4), (-5.6, 21, 3), (6.0, 23, 3), (-3.6, 27, 2.6), (3.7, 29, 2.6), (-9, 30, 3), (10, 33, 3), (-1.4, 40, 2.8), (6, 42, 3), (-6, 44, 3), (1.6, 52, 3))):
        put(T[i % 3], x, y, h(x, y) - 0.1, (s, s, s * 1.5), i * 77)
    K = tree(seed=8, cols=('#2c5d6c', '#7fbfa2'), n=6000, size=0.16)
    for i, (x, y, z, s) in enumerate(((-3.6, 13, 7.2, 3.0), (4.8, 15, 7.6, 3.0), (0.6, 24, 11.5, 4.2), (-7, 24, 9.5, 4.4), (8, 26, 10, 4.4), (-2.6, 35, 13.5, 5), (5, 38, 14, 5))):
        put(K, x, y, z - s, s, i * 60)
    M = [mushroom('#e8584e'), mushroom('#9a7ae0', '#efe4ff', w=0.85, glow=0.25), mushroom('#4fb6b0', '#e2fff6', w=0.75, glow=0.3)]
    for m, x, y, s, t in ((0, -2.45, 11.2, 1.45, 8), (1, -1.75, 10.4, 0.8, -8), (1, 2.95, 12.2, 1.4, 6), (2, 2.3, 11.2, 0.8, 0), (0, 1.38, 6.0, 0.6, -10), (2, 1.05, 5.5, 0.4, 8), (0, 4.0, 19, 2.0, -6), (1, -3.7, 17.5, 1.8, 0), (2, -2.9, 22, 1.7, 0), (0, 2.5, 25, 1.7, 0)):
        put(M[m], x, y, h(x, y) - 0.03, s, 0, t)
    L = hanging_lamp(3, 26)
    for x, y, z in ((-2.2, 12, 4.2), (3.0, 14.5, 5.2), (0.3, 21, 6.3), (-4.6, 21, 5.4), (5.0, 26, 6.2), (-1.8, 31, 7.4)):
        put(L, x, y, z, 1.35 + y * 0.012)
    p = lantern_post(40); put(p, -2.3, 18.5, h(-2.3, 18.5), 1.9, 0); scatter([bloom('#c9b4ff', r=18), bloom('#8fe6d2', '#ffffff', r=16, petals=6)], 44, (4.6, 15), clear, h, 0.95, 5, 0.35); fl = mat_flat('#ffe9a0', emit=6)
    for _ in range(46):
        y = 6 + 22 * rnd.random(); ball(((rnd.random() * 2 - 1) * view(y), y, 0.5 + rnd.random() * 5.5), 0.022 + 0.0012 * y, fl, seg=10)


def shores():
    kit.HAZE = ('#dff3f4', 30, 150, 0.6); sky([(0.45, '#fff0d8'), (0.6, '#bfe8f4'), (1.0, '#5fb4e8')], '#d9f0ff', 0.85); sun((0.5, 0.5, -0.6), 4.0, '#fff0cf')
    edge = lambda x: 21.5 + 1.6 * np.sin(x * 0.3 + 0.6) - 0.06 * x * x * (x < 0)
    h = lambda x, y: 0.35 + 0.16 * fbm(x * 0.5, y * 0.5, 3) - 0.055 * (y - 4) * 0.55 - 1.4 * smooth(-3, 9, y - edge(x)) + 0.02 * np.sin(y * 7 + np.sin(x * 1.3) * 2) * (y < 21)
    col = lambda x, y, z, s: mixc(mixc('#f6d9a2', '#ffeecb', fbm(x * 0.7, y * 0.7, 4, 2)), rgb('#d9b27e'), np.clip(smooth(-4.5, -0.5, y - edge(x)) * 0.8 + near(x, y) * 0.18, 0, 1))
    terrain(h, col, (-34, 34), (2, 60), 300, 420); water(-0.62, (-90, 90), (15, 190), '#178fc6', '#8feadd', 1.4, lambda x, y: 1 - (y - edge(x) - 0.0) / 11)

    def palm(seed):
        def build():
            P = curve([(256, G + 6, 0), (270, 340, 0), (310, 200, 0), (330, 90, 0)]); add_blob(Blob([tube(P, np.linspace(17, 9, len(P)), '#b98a5e')], res=0.035), mat_skin(rough=0.85, bump=0.8, scale=8)); q = np.random.default_rng(seed)
            for i in range(11):
                a = i * 0.571 + q.random() * 0.2; d = np.array([math.cos(a), math.sin(a), 0]); L = 0.95 + 0.25 * q.random(); base = W(330, 92); mid = [base + d * L * t + np.array([0, 0, 0.42 * t - 0.95 * t * t]) for t in np.linspace(0, 1, 40)]; pp, nn = [], []
                for j, m in enumerate(mid[1:], 1):
                    for s in (-1, 1):
                        pp.append(m); nn.append(np.array([-d[1], d[0], 0]) * s + d * 0.55 + np.array([0, 0, -0.35]))
                pp, nn = np.array(pp), np.array(nn); nn /= np.linalg.norm(nn, axis=1, keepdims=True); leaves(np.repeat(pp, 2, 0), np.repeat(nn, 2, 0), mixc('#3a9a5a', '#a8dc6a', q.random(len(pp) * 2)), 0.17, seed + i, 0.25, 2.6, out=3.0); wire(mid, 0.012, mat_flat('#7fae52'))
            for i in range(3):
                ball(W(322 + i * 9, 104, 10 - i * 8), 0.05, mat_flat('#8a5b3c', rough=0.7), seg=16)
        return asset(build)
    A = palm(1); put(A, -4.3, 16.5, h(-4.3, 16.5), 3.8, -8); put(palm(5), -5.8, 20, h(-5.8, 20), 3.9, 30); put(A, 6.0, 19.5, h(6.0, 19.5), 3.6, 165); put(ship(), -1.6, 47, -0.75, 5.2, -14)
    R = [rock('#a98f8c', '#f0dccb', i, '#8fc08a') for i in range(3)]
    for x, y, s in ((7.2, 32, 3.2), (9.2, 34, 4.6), (11, 33, 3), (-13.5, 40, 4.5), (-2.6, 10.4, 1.3), (2.1, 8.6, 0.9), (6.5, 21.5, 2)):
        put(R[int(x * 7) % 3], x, y, (h(x, y) if y < 22 else -0.9), (s, s, s * 1.5) if y > 30 else s, x * 50)
    put(cottage('#6fb6d8'), 8.6, 34, 3.7, 1.7, -12); put(lantern_post(0), 7.1, 32, 1.6, 1.0)
    grass(h, (view(3.5), view(18)), (3.5, 18), 30000, ('#7aa648', '#d9dc80'), 0.55, keep=lambda x, y: smooth(0.62, 0.86, np.abs(x) / view(y)) * smooth(0.45, 0.6, noise(x, y, 5)) * 1.3)

    def shell(c):
        def build():
            for i in range(9):
                a = (i - 4) * 17; o = leaf(256, G - 4, 0, 46 - abs(i - 4) * 2.2, 8, a, c, bend=0.35, cup=0.7, col2='#fff4ec', vein=False); o.rotation_euler = (math.radians(-50), 0, 0)
        return asset(build)

    def star():
        add_blob(Blob([tube([(256, G - 6, 0), (256 + math.cos(a) * 50, G - 5, math.sin(a) * 50)], [16, 5], '#ff8f7a', k=8) for a in np.arange(5) * 1.2566 + 0.3], res=0.025), mat_skin(rough=0.7, bump=0.8, scale=60))
    scatter([shell('#ff9fae'), shell('#ffc48a'), shell('#b9a2ee'), asset(star)], 20, (4.7, 15), clear, h, 1.0, 9, 0.35); scatter([bush(seed=3, cols=('#4f9a5e', '#b4da78'), bloom='#ff9fb6')], 5, (6, 14), lambda x, y: clear(x, y), h, 1.0, 5, 0.85)
    C = [cloud(i + 8) for i in range(3)]; put(C[0], -16, 120, 30, 9); put(C[1], 19, 120, 40, 9); put(C[2], 4, 130, 52, 8); put(cloud(12, glow=0.45), 12, 140, 11, 6.5); g = mat_flat('#ffffff', emit=0.4)
    for x, z in ((-1.5, 12), (0.2, 13.1), (2.4, 11.6)):
        wire([(x - 0.7, 45, z + 0.25), (x - 0.3, 45, z + 0.38), (x, 45, z), (x + 0.3, 45, z + 0.38), (x + 0.7, 45, z + 0.25)], 0.06, g)


def peaks():
    kit.HAZE = ('#d9b8ee', 24, 130, 0.6); sky([(0.42, '#ffd2e0'), (0.56, '#c9a2ea'), (0.76, '#6f62c0'), (1.0, '#2f2c74')], '#c9c2ff', 0.72); sun((0.6, 0.3, -0.42), 2.7, '#ffc9d6')
    h = lambda x, y: 0.3 * fbm(x * 0.4, y * 0.4, 3) + 1.4 * smooth(16, 34, y) * fbm(x * 0.12, y * 0.1, 3, 3) + smooth(38, 80, y) * (8 + 34 * np.maximum(fbm(x * 0.045 + 3.3, y * 0.035 + 1.5, 6, 21, True) - 0.32, 0)) * (0.55 + 0.45 * smooth(2, 20, np.abs(x + 1)))

    def col(x, y, z, s):
        c = mixc('#d9d2f6', '#ffffff', fbm(x * 0.4, y * 0.4, 4, 2)); c = mixc(c, rgb('#7a6cb8'), smooth(0.85, 1.6, s + (fbm(x * 0.4, y * 0.4, 3, 8) - 0.5)) * smooth(36, 46, y) * 0.9); return mixc(c, rgb('#b9b4ee'), np.clip(near(x, y) * 0.65, 0, 0.6))
    terrain(h, col, (-55, 55), (2, 130), 420, 620, mat_skin(rough=0.65, sss=0.2, sheen=0.4, bump=0.2, scale=5))
    T = [pine(('#3f6f86', '#8fb8c4'), 0.5, seed=i) for i in range(2)]
    for i, (x, y, s) in enumerate(((-3.5, 14.5, 2.4), (-4.9, 17.5, 3), (4.7, 19, 2.5), (6.0, 22, 3.1), (-7.5, 23, 3.2), (4.2, 28, 2.6), (9, 29, 3.4), (-9.6, 31, 3.4), (6.5, 34, 3), (-4.6, 33, 2.6), (-2.5, 10.2, 1.0), (2.2, 8.4, 0.75))):
        put(T[i % 2], x, y, h(x, y) - 0.05, s, i * 50)
    put(observatory(), -1.9, 29, h(-1.9, 29) - 0.1, 2.9, 12); K = [crystal(seed=i) for i in range(2)]; put(K[0], 1.35, 6.0, h(1.35, 6.0), 0.75); put(K[1], -2.6, 12.4, h(-2.6, 12.4), 1.5); put(K[0], 3.3, 13.4, h(3.3, 13.4), 1.3, 40); scatter(K, 7, (8, 22), clear, h, 1.0, 6, 0.6)
    R = [rock('#8f84c4', '#f4f0ff', i, '#ffffff') for i in range(2)]; scatter(R, 12, (5, 24), clear, h, 1.0, 4, 0.5); scatter([bloom('#dff2ff', '#ffe08a', r=20, petals=6, stem='#8fb8c4'), bloom('#ffd0ea', '#ffe08a', r=18, stem='#8fb8c4')], 30, (4.6, 13), clear, h, 0.9, 8, 0.35); st = mat_flat('#fff6da', emit=5)
    for i in range(150):
        y = 300; z = 45 + rnd.random() * 130; ball(((rnd.random() * 2 - 1) * 95, y, z), 0.22 + 0.5 * rnd.random() ** 5, st, seg=8)
    m = ball((30, 280, 76), 7, mat_flat('#fff0d8', emit=1.4), seg=40); C = [cloud(i + 14, '#f3d3f0', 0.2) for i in range(2)]; put(C[0], -17, 95, 27, 7); put(C[1], 21, 100, 22, 7); sn = mat_flat('#ffffff', emit=0.9)
    for _ in range(90):
        y = 5 + 20 * rnd.random(); ball(((rnd.random() * 2 - 1) * view(y), y, rnd.random() * 0.5 * y), 0.012 + 0.0012 * y, sn, seg=8)


SCENES = {'sunpetal-meadow': meadow, 'ember-ridge': ember, 'whisper-woods': woods, 'dewdrop-shores': shores, 'starlight-peaks': peaks}


def finish(src, dst, bloom_=0.3, q=80):
    from PIL import Image, ImageFilter
    im = Image.open(src).convert('RGB'); a = np.asarray(im, float) / 255; hot = np.clip((a.max(-1, keepdims=True) - 0.86) / 0.14, 0, 1) * a; g = np.asarray(Image.fromarray((hot * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(im.width / 45)), float) / 255; a = 1 - (1 - a) * (1 - g * bloom_); Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(dst, quality=q, method=6)


if __name__ == '__main__':
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); draft = '--draft' in sys.argv; ids = [a for a in sys.argv[2:] if a[0] != '-']
    for name, make in SCENES.items():
        if ids and name not in ids:
            continue
        t = time.time(); reset(); kit.HAZE = None; make(); camera((0, 0, 2.7), (0, 10, 2.45), lens=39, res=(360, 640) if draft else (900, 1600), samples=16 if draft else 40); bpy.context.scene.render.filepath = str(out / f'{name}.png'); bpy.ops.render.render(write_still=True); finish(out / f'{name}.png', out / f'{name}.webp'); print('DONE', name, round(time.time() - t, 1), flush=True)
