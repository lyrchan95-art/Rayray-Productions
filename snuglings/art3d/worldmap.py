"""python worldmap.py OUT_DIR [--draft]  Renders the one continuous world map and prints where each zone lands on it."""
import json
import sys
from pathlib import Path
from scenery import *
from bpy_extras.object_utils import world_to_camera_view
from zones import finish

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); draft = '--draft' in sys.argv
reset(); kit.HAZE = ('#d6ecfa', 20, 36, 0.2); sky([(0.70, '#eaf6ff'), (0.84, '#bfe2f8'), (1.0, '#8cc6f0')], '#dbe8ff', 0.8); sun((0.6, 0.45, -0.75), 4.0, '#ffe9c4')
PATH = np.array(curve([(-0.6, 17.2), (0.35, 15.6), (-0.15, 13.9), (0.75, 12.3), (0.1, 10.6), (-0.5, 9.0), (0.45, 7.2), (0.95, 5.4), (0.5, 3.6), (-0.4, 1.9), (0.1, 0.2), (0.9, -1.4), (0.5, -3)], 24))[:, :2]
to_path = lambda x, y: np.min(np.stack([np.hypot(x - a, y - b) for a, b in PATH[::4]]), 0)
VOL, LAKE, PEAK = (3.0, 15.2), (2.75, 7.6), (-2.75, 3.9)
rv = lambda x, y: np.hypot(x - VOL[0], (y - VOL[1]) * 0.95)
lake = lambda x, y: np.hypot((x - LAKE[0]) / 2.15, (y - LAKE[1]) / 2.35) + 0.28 * (fbm(x * 0.7, y * 0.7, 3, 5) - 0.5)
peak = lambda x, y: np.hypot((x - PEAK[0]) / 2.5, (y - PEAK[1]) / 2.5) + 0.35 * (fbm(x * 0.8, y * 0.8, 3, 7) - 0.5)

TOPS = [(-3.35, 5.0, 1.75, 1.5), (-2.2, 4.55, 1.35, 1.15), (-4.3, 3.9, 1.5, 1.35), (-3.0, 3.3, 1.15, 1.1), (-1.85, 3.25, 0.7, 0.8), (-4.5, 5.6, 1.2, 1.2)]


def tops(x, y):
    n = fbm(x * 1.5 + 3, y * 1.5, 4, 12, True) - 0.5; best = np.zeros_like(np.asarray(x, float)); part = best.copy()
    for a, b, H, R in TOPS:
        t = np.clip(1 - np.hypot(x - a, y - b) / R + n * 0.42, 0, 1.1); z = H * t ** 1.25; part = np.where(z > best, t, part); best = np.maximum(best, z)
    return best, part


def h(x, y):
    p = to_path(x, y); flat = smooth(0.2, 0.9, p); z = 0.35 * fbm(x * 0.6, y * 0.6, 3) * flat; r = rv(x, y); n = fbm(x * 0.9, y * 0.9, 5, 3, True)
    z = z + (np.where(r < 0.42, 2.75 + r * 0.6, 3.05 * np.exp(-(r - 0.42) / 1.25)) * (0.78 + 0.45 * n)) * smooth(3.6, 2.2, r) * flat; z = z + 0.7 * smooth(-1.2, -3.4, x) * smooth(12.6, 14.4, y) * (0.6 + 0.6 * fbm(x * 0.5, y * 0.5, 3, 2)) * flat
    k = 1 - smooth(0.35, 1.05, peak(x, y)); z = z + (k * 0.2 + tops(x, y)[0] * 1.15) * flat
    return z - 0.95 * (1 - smooth(0.62, 1.05, lake(x, y)))


def lava(x, y):
    a = np.arctan2(y - VOL[1], x - VOL[0]); r = rv(x, y); n = fbm(x * 1.6, y * 1.6, 3, 5) - 0.5; w = 0
    for k, b in ((-1.75, 0.1), (-1.15, 0.06), (-2.35, 0.07)):
        w = np.maximum(w, np.exp(-(((a - k + n * 0.8) * r) / (0.09 + b * r)) ** 2))
    return np.where(r < 0.46, 1, w * (1 - smooth(1.5, 2.3, r)))


def col(x, y, z, s):
    c = mixc('#5fa544', '#a5d25c', fbm(x * 0.9, y * 0.9, 4, 2)); c = mixc(c, rgb('#4f9a78'), smooth(1.6, 0.6, np.hypot((x + 2.6) / 1.6, (y - 9.6) / 1.6)) * 0.7)
    r = rv(x, y); g = mixc('#b9684a', '#6a3f48', smooth(0.35, 1.0, s)); g = mixc(g, rgb('#e2a06a'), smooth(2.0, 3.2, r)); c = mixc(c, g, smooth(3.7, 2.7, r + 0.8 * (fbm(x, y, 3, 9) - 0.5)))
    k = peak(x, y); part = tops(x, y)[1] + 0.35 * (fbm(x * 3, y * 3, 3, 4) - 0.5); m = mixc('#d9b9ee', '#f6e2f4', fbm(x * 1.4, y * 1.4, 3, 4)); m = mixc(m, mixc('#7a68c0', '#b08fdc', fbm(x * 2.5, y * 2.5, 3, 6)), smooth(0.08, 0.25, part)); m = mixc(m, rgb('#fff6fb'), smooth(0.48, 0.6, part)); c = mixc(c, m, smooth(1.12, 0.88, k))
    l = lake(x, y); c = mixc(c, rgb('#f7e3b0'), smooth(1.16, 1.06, l)); p = to_path(x, y); c = mixc(c, rgb('#e9cf95'), smooth(0.36, 0.27, p)); c = mixc(c, rgb('#ff6a14'), np.clip(lava(x, y) * 1.2, 0, 1)); return c


terrain(h, col, (-7.5, 7.5), (-2.5, 19.5), 560, 820, mat_skin(rough=0.85, sss=0, sheen=0.1, bump=0.3, scale=8))
X, Y = np.meshgrid(np.linspace(0, 6, 240), np.linspace(11.5, 17, 240)); L = lava(X, Y); i = np.arange(239 * 240).reshape(239, 240)[:, :-1].ravel(); f = np.stack([i, i + 1, i + 241, i + 240], -1); f = f[(L.ravel()[f] > 0.5).all(1)]; mesh_fast(np.stack([X, Y, h(X, Y) + 0.025], -1).reshape(-1, 3), f, mat_skin(glow=0.8, sss=0), mixc('#ff3a08', '#ffae2a', smooth(0.55, 1, L)).reshape(-1, 3))
water(-0.16, (0.2, 7.4), (4.4, 11), '#1c8ed0', '#86e6e2', 5, lambda x, y: smooth(0.5, 1.02, lake(x, y)))
# stitched path
d = np.cumsum(np.r_[0, np.hypot(*np.diff(PATH, axis=0).T)]); dash = mat_flat('#fffdf6', rough=0.7, emit=0.15)
for s in np.arange(0.1, d[-1], 0.42):
    q = [(np.interp(t, d, PATH[:, 0]), np.interp(t, d, PATH[:, 1])) for t in np.linspace(s, s + 0.24, 7)]; wire([(a, b, float(h(np.array(a), np.array(b))) + 0.03) for a, b in q], 0.036, dash, taper=False)


def many(assets, n, ok, size, seed, box_=((-6, 6), (-1, 18.4))):
    q = np.random.default_rng(seed); k = 0; seen = []
    for _ in range(n * 60):
        if k >= n:
            break
        x, y = q.uniform(*box_[0]), q.uniform(*box_[1])
        if ok(x, y) and to_path(np.array(x), np.array(y)) > 0.5 and all(math.hypot(x - a, y - b) > size * 0.34 for a, b in seen):
            put(assets[q.integers(len(assets))], x, y, float(h(np.array(x), np.array(y))) - 0.02, size * (0.75 + 0.5 * q.random()), q.random() * 360); seen.append((x, y)); k += 1


dry = lambda x, y: lake(np.array(x), np.array(y)) > 1.2 and rv(np.array(x), np.array(y)) > 3.4 and peak(np.array(x), np.array(y)) > 1.12
wood = lambda x, y: math.hypot((x + 2.7) / 1.95, (y - 9.6) / 1.75) < 1
G1 = [tree(seed=i, cols=c, n=3500, size=0.16) for i, c in enumerate([('#3f8f46', '#a6d861'), ('#4a9440', '#c4de62')])]
W1 = [pine(('#2f6f66', '#74b99a'), seed=1, n=3500), pine(('#5a4a9a', '#a48fe0'), seed=2, n=3500), pine(('#3a7f58', '#8fcf8a'), seed=3, n=3500)]; many(W1, 40, wood, 0.55, 2); M = [mushroom(), mushroom('#9a7ae0', '#efe4ff')]
for k, (x, y, s) in enumerate(((-1.35, 8.05, 0.62), (-1.0, 8.5, 0.42), (-3.0, 7.75, 0.6), (-2.2, 7.6, 0.42), (-3.8, 8.0, 0.5))):
    put(M[k % 2], x, y, float(h(np.array(x), np.array(y))), s)
grass(h, (6.5, 6.5), (-2.4, 18.5), 230000, ('#5aa040', '#c2e070'), 0.11, keep=lambda x, y: (to_path(x, y) > 0.36) * (lake(x, y) > 1.2) * (rv(x, y) > 3.3) * (peak(x, y) > 1.1) * 1.0, thick=0.007)
many(G1, 12, lambda x, y: dry(x, y) and x < -0.8 and y > 12.2, 0.72, 3); many(G1, 26, lambda x, y: dry(x, y) and not wood(x, y) and (y < 5.4 and x > 1.7 or (y < 1.2 and x < -1.2) or (y > 11 and y < 12.6)), 0.62, 5)
B = [bush(seed=i, bloom=c, n=900) for i, c in enumerate(('#ff9fb6', '#fff0f4', '#ffc24a'))]; many(B, 80, lambda x, y: dry(x, y) and not wood(x, y), 0.36, 8); F = [bloom('#ff9fb6', r=30, col2='#ffd3dc'), bloom('#ffffff', r=28, petals=7), bloom('#ff8f70', r=30)]; many(F, 330, lambda x, y: dry(x, y) and not wood(x, y), 0.62, 4)
at = lambda x, y, o=0.0: float(h(np.array(x), np.array(y))) + o
put(windmill(), -2.5, 14.9, at(-2.5, 14.9, -0.05), 0.95, 16); put(cottage(), -3.7, 13.9, at(-3.7, 13.9), 0.75, 20); sf = sunflower()
for k in range(14):
    x, y = -1.65 - 0.27 * (k % 7), 13.05 + 0.32 * (k // 7) + 0.05 * (k % 2); put(sf, x, y, at(x, y, -0.02), 0.42, k * 7 - 40)
put(kiln(), 1.35, 13.1, at(1.35, 13.1, -0.03), 0.62, 6); put(kiln(), 4.35, 12.35, at(4.35, 12.35, -0.03), 0.55, -14); many([rock('#8a5a5e', '#d9a08c', i) for i in range(2)], 14, lambda x, y: 2.2 < rv(np.array(x), np.array(y)) < 3.5, 0.42, 6)
put(ship(), 3.35, 8.3, -0.24, 0.72, -18); put(lantern_post(0), 0.75, 8.9, at(0.75, 8.9), 0.5); put(lantern_post(0), -1.05, 10.5, at(-1.05, 10.5), 0.5); many([rock('#b0a09c', '#f0dccb', 3, '#8fc08a')], 8, lambda x, y: 1.02 < lake(np.array(x), np.array(y)) < 1.2, 0.34, 9)
x, y = -1.15, 4.6; put(observatory(), x, y, at(x, y, -0.05), 0.62, 10); many([pine(('#3f6f86', '#a8c8d4'), 0.5, seed=5, n=3000)], 16, lambda x, y: 0.82 < peak(np.array(x), np.array(y)) < 1.1, 0.42, 12); many([crystal(seed=1)], 6, lambda x, y: 0.75 < peak(np.array(x), np.array(y)) < 1.1, 0.42, 14)
C = [cloud(i) for i in range(3)]
for x, y, z, s in ((-6.5, 20.5, 0.4, 1.5), (-3.4, 21, 0.2, 1.7), (0, 21.5, 0.2, 1.8), (3.8, 21, 0.4, 1.7), (7, 20.5, 0.3, 1.6), (-0.9, 20, 2.6, 0.75), (-4.8, 13, 2.2, 0.55), (4.9, 6.0, 1.7, 0.5)):
    put(C[int(abs(x) * 3) % 3], x, y, z, s)
put(cloud(9, '#ffc9b0', 0.25), VOL[0] + 0.15, VOL[1] + 0.2, 3.55, 0.62)
cam = camera((0, -9.2, 13.2), (0, 7.6, 0.3), lens=48, res=(360, 640) if draft else (1000, 1778), samples=16 if draft else 40)
bpy.context.view_layer.update(); at_ = {}
for k, (x, y, z) in {'sunpetal-meadow': (-2.4, 13.6, 0.4), 'ember-ridge': (2.9, 13.2, 0.8), 'whisper-woods': (-2.3, 8.6, 0.4), 'dewdrop-shores': (2.75, 7.2, 0), 'starlight-peaks': (-2.3, 3.4, 0.7)}.items():
    v = world_to_camera_view(bpy.context.scene, cam, Vector((x, y, z))); at_[k] = (round(v.x * 100, 1), round((1 - v.y) * 100, 1))
print('AT', json.dumps(at_)); bpy.context.scene.render.filepath = str(out / 'world-map.png'); bpy.ops.render.render(write_still=True); finish(out / 'world-map.png', out / 'world-map.webp', 0.2, 82); print('DONE map', flush=True)
