"""python props.py OUT_DIR [--draft] [name ...]  Items, room keepsakes, zone medallions and picture icons."""
import sys
import time
import traceback
from pathlib import Path
from scenery import *
from PIL import Image, ImageDraw, ImageFilter

M = lambda c, rough=0.35, coat=0.4, **k: mat_flat(c, rough=rough, coat=coat, **k)
GOLD = dict(rough=0.22, metal=0.75, coat=0.3)
V = lambda x, y, d=0: tuple(W(x, y, d))


def extrude(pts, depth, mat, bevel=7, d=0, col=None):
    """a puffy shape cut from sheet points"""
    c = bpy.data.curves.new('e', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(depth / 2 - bevel, 0.1) / S; c.bevel_depth = bevel / S; c.bevel_resolution = 6; s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
    for p, (x, y) in zip(s.points, pts):
        q = W(x, y); p.co = (q[0], q[2], 0, 1)
    c.materials.append(mat); o = link(bpy.data.objects.new('e', c)); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, -d / S, 0); return o



def puffy(pts, depth, mat, bevel=20, d=0, tilt=0):
    """an inflated cushion of any outline, safe for clefts and sharp tips"""
    from scipy.ndimage import distance_transform_edt, gaussian_filter
    P = np.array(pts, float); c0 = (P.min(0) + P.max(0)) / 2; size = (P.max(0) - P.min(0)).max(); n = 132; pad = 10; k = (n - 2 * pad) / size; im = Image.new('L', (n * 4, n * 4)); ImageDraw.Draw(im).polygon([tuple(((p - c0) * k + n / 2) * 4) for p in P], fill=255); m = np.asarray(im.resize((n, n), Image.BOX), float) / 255 > 0.5
    di, do = distance_transform_edt(m) / k, distance_transform_edt(~m) / k; B = min(bevel * 1.6, di.max()); z = depth / 2 * np.sqrt(np.clip(1 - (1 - np.clip(di / B, 0, 1)) ** 2, 0, 1)); z = gaussian_filter(np.where(m, z, -do), 1.3); N = 40; D = np.linspace(-depth * 0.62 - 2, depth * 0.62 + 2, N)
    v, f, _, _ = measure.marching_cubes(np.abs(D)[None, None, :] - z[:, :, None], 0); p = np.stack([(v[:, 1] - n / 2) / k, np.interp(v[:, 2], np.arange(N), D), -(v[:, 0] - n / 2) / k], -1) / S
    o = mesh(p, f, mat); o.location = W(c0[0], c0[1], d); o.rotation_euler = (0, math.radians(tilt), 0); return o


def heart(cx, cy, r):
    t = np.linspace(0, 2 * math.pi, 72, endpoint=False); return [(cx + r * 16 * math.sin(a) ** 3 / 16, cy - r * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) / 16) for a in t]


def star(cx, cy, R, r, n=5, rot_=0.0, round_=6):
    P = [(cx + (R if i % 2 == 0 else r) * math.sin(i * math.pi / n + rot_), cy - (R if i % 2 == 0 else r) * math.cos(i * math.pi / n + rot_)) for i in range(2 * n)]; out = []
    for i, p in enumerate(P):
        a, b = P[i - 1], P[(i + 1) % len(P)]; p = np.array(p); u = p + (np.array(a) - p) * 0.16; v = p + (np.array(b) - p) * 0.16
        out += [tuple((1 - t) ** 2 * u + 2 * t * (1 - t) * p + t * t * v) for t in np.linspace(0, 1, round_)]
    return out


def disc(cx, cy, rx, ry=None, n=64, a0=0, a1=2 * math.pi):
    return [(cx + rx * math.cos(a), cy + (ry or rx) * math.sin(a)) for a in np.linspace(a0, a1, n, endpoint=False)]


def lathe_at(prof, mat, x=256, y=462, d=0, col=None):
    o = W(x, y, d); return lathe([(r / S, z / S) for r, z in prof], mat, o[0], o[1], o[2], 72, col)


GLASS = lambda c='#eaf6ff', a=0.28: nodes('glass', lambda nt: _glass(nt, c, a))


def _glass(nt, c, a):
    g = pbsdf(nt, Base_Color=(*rgb(c), 1), Roughness=0.05, Coat_Weight=1.0); t = nt.nodes.new('ShaderNodeBsdfTransparent'); m = nt.nodes.new('ShaderNodeMixShader'); l = nt.nodes.new('ShaderNodeLayerWeight'); l.inputs[0].default_value = 0.35; r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value = a * 0.35; r.inputs[4].default_value = min(1, a * 3); nt.links.new(l.outputs['Facing'], r.inputs[0]); nt.links.new(r.outputs[0], m.inputs[0]); nt.links.new(t.outputs[0], m.inputs[1]); nt.links.new(g.outputs[0], m.inputs[2]); return m.outputs[0]


# ---- food
def berry_snack():
    lathe_at([(60, 0), (70, 6), (112, 44), (134, 92), (140, 96), (134, 100), (124, 92), (100, 60), (0, 40)], M('#a9d3f0', 0.2, 0.9), y=440); q = np.random.default_rng(1)
    for x, y, d in ((196, 332, 30), (256, 326, 58), (318, 334, 30), (224, 336, -30), (290, 336, -36), (226, 284, 24), (286, 282, 22), (256, 290, -30), (256, 240, 8)):
        b = Blob([ell(x, y, d, 37, 35, 36, '#e94a63')], res=0.02); n = b.normal(b.v); b.v += n * (0.012 * np.sin(b.v[:, 0:1] * 60) * np.sin(b.v[:, 2:3] * 60)); add_blob(b, mat_skin(rough=0.25, coat=0.7, sss=0.35)); [leaf(x, y - 32, d, 17, 6, t, '#5fae58', vein=False) for t in (-60, 0, 60)]


def veggie_bento():
    box(V(106, 440, 100), V(406, 300, -100), M('#ef8f85', 0.25, 0.8), 0.12).rotation_euler[0] = 0
    top = 300; box(V(122, 306, 86), V(390, 292, -86), M('#fff3e6', 0.6), 0.06); q = np.random.default_rng(2)
    for x, d, c in ((168, 34, 0), (168, -36, 0)):
        r = ell(x, top - 12, d, 40, 26, 34, '#ffffff'); add_blob(Blob([r, ell(x, top - 16, d, 34, 24, 28, '#ffffff')], res=0.02), mat_skin(rough=0.8, bump=0.9, scale=40)); ball(W(x, top - 38, d), 0.05, M('#e8475c'), seg=20)
    for x, d in ((254, 36), (254, -30), (300, 4)):
        o = extrude(star(256, 256, 34, 20), 20, M('#ff9a3d', 0.4)); o.rotation_euler = (math.radians(35), 0, 0); o.location = W(x, top - 24, d) - np.array([0, 0, (462 - 256) / S]) * [0, 0, math.cos(math.radians(55))] * 0
        o.data.transform(__import__('mathutils').Matrix.Translation((0, -(462 - 256) / S, 0)))
    for x, d in ((350, 44), (366, 0), (346, -40)):
        for i in range(5):
            ball(W(x + 15 * math.cos(i * 1.26), top - 24 - 6 * (i % 2), d + 15 * math.sin(i * 1.26)), 0.085, M('#59a857', 0.8, 0), seg=20)


def honey_cake():
    lathe_at([(0, 0), (150, 0), (158, 8), (150, 12), (0, 10)], M('#ffffff', 0.2, 0.9), y=446)
    for i, y in enumerate((432, 384, 336)):
        lathe_at([(0, 0), (104, 0), (108, 6), (108, 32), (104, 38), (0, 38)], mat_skin(rough=0.85, bump=0.7, scale=40), y=y, col=['#e8b06a'] * 6); lathe_at([(0, 36), (108, 36), (113, 42), (108, 48), (0, 48)], M('#fff4e2', 0.6), y=y)
    b = [ell(256, 292, 0, 114, 16, 112, '#f5a623')] + [tube([(256 + 104 * math.sin(a), 292, 104 * math.cos(a)), (256 + 112 * math.sin(a), 292 + L, 112 * math.cos(a))], [13, 10], '#f5a623', k=14) for a, L in zip(np.linspace(-1.9, 1.9, 9), (30, 52, 24, 60, 34, 66, 26, 48, 30))]; add_blob(Blob(b, res=0.02), mat_skin(rough=0.12, coat=1, sss=0.5)); ball(W(256, 262, 20), 0.12, M('#e8475c', 0.15, 1)); wire([W(256, 242, 20), W(262, 222, 20), W(276, 206, 20)], 0.012, M('#5f9a45'))


def star_fruit():
    b = extrude(star(256, 262, 158, 86, rot_=0.0, round_=12), 90, nodes('sf', lambda nt: pbsdf(nt, Base_Color=(*rgb('#ffce3a'), 1), Roughness=0.25, Coat_Weight=0.8, Subsurface_Weight=0.4, Subsurface_Scale=0.15, Emission_Color=(*rgb('#ffb520'), 1), Emission_Strength=0.18).outputs[0]), 36)
    extrude(star(256, 264, 92, 50, rot_=0.0, round_=12), 20, M('#ffe88a', 0.3, 0.8), 9, d=44); leaf(256, 112, 0, 52, 18, 34, '#5fae58', col2='#a5dc7a'); wire([W(256, 122), W(254, 96)], 0.025, M('#7a9a45'))
    for x, y, r in ((100, 130, 20), (416, 150, 15), (404, 396, 18), (104, 384, 13)):
        extrude(star(x, y, r, r * 0.3, 4), 8, M('#fff3c4', emit=0.6), 3)


# ---- orbs: little stitched blanket forts
def orb(top, bottom, trim, glow_=None, stars_=False):
    b = Blob([ell(256, 280, 0, 140, 134, 136, bottom)], [], res=0.022); n = b.normal(b.v); sx, sy = b.v[:, 0] * S + 256, 462 - b.v[:, 2] * S; a = np.arctan2(b.v[:, 0], -b.v[:, 1]); line = 288 + 13 * np.abs(np.sin(a * 5)) ** 0.7; m = smooth(3, -3, sy - line); seam = np.exp(-((np.mod(a / (math.pi / 4) + 0.5, 1) - 0.5) / 0.05) ** 2) * smooth(286, 200, sy)
    c = mixc(bottom, top, m); b.v += n * (0.03 * m - 0.03 * seam * m)[:, None]; mesh(b.v, b.f, mat_skin(rough=0.75, sheen=0.8, bump=0.25, scale=70, sss=0.15), c)
    for k in range(26):
        t = k / 26 * 2 * math.pi
        if math.cos(t) > -0.2:
            y = 270 + 13 * abs(math.sin(t * 5)) ** 0.7; p = b.front(256 + 141 * math.sin(t), y)
            if p is not None: ball(p, 0.016, M('#ffffff', 0.8, 0), seg=10)
    puffy(heart(256, 356, 25), 14, M(trim, 0.35, 0.6), 6, d=132)
    for s in (-1, 1):
        add_blob(Blob([ell(256 + s * 38, 132, 10, 36, 23, 17, trim, tilt=s * -24), ell(256 + s * 12, 138, 12, 12, 9, 13, trim)], res=0.018), mat_skin(rough=0.6, sheen=0.6))
    ball(W(256, 138, 18), 0.085, M(trim, 0.5, 0.2))
    if stars_:
        for x, y, r in ((200, 214, 17), (268, 196, 13), (322, 236, 16), (246, 246, 9), (178, 262, 9)):
            p = b.front(x, y); o = extrude(star(256, 462, r, r * 0.45), 6, M('#fffbe6', emit=0.55), 2.5); n_ = b.normal(p[None])[0]; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector(n_)) ; o.location = p


def cozy_orb(): orb('#ff9f97', '#fff1de', '#e96a62')
def great_orb(): orb('#7fc0ee', '#d8ccf7', '#8f7fd8', stars_=True)
def ultra_orb(): orb('#f7bd3c', '#ffb3a8', '#ef7564', stars_=True)


# ---- bottles
def bottle(liquids, cork='#c98f63', tag=None):
    lathe_at([(0, 0), (84, 0), (112, 14), (124, 62), (116, 116), (84, 156), (44, 178), (38, 196), (38, 226), (48, 230), (48, 240), (36, 240)], GLASS('#eef8ff', 0.3), y=444); P = [(0, 5), (80, 5), (105, 18), (116, 62), (109, 112), (100, 126)]; r_at = lambda z: np.interp(z, [p[1] for p in P[1:]], [p[0] for p in P[1:]]); z0, z1 = 6, 118; n = len(liquids)
    for i, c in enumerate(liquids):
        a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n; lathe_at([(0, a)] + [(r_at(z) - 1, z) for z in np.linspace(a, b, 8)] + [(0, b)], nodes('liq', lambda nt: pbsdf(nt, Base_Color=(*rgb(c), 1), Roughness=0.12, Coat_Weight=0.9, Subsurface_Weight=0.5, Subsurface_Scale=0.2, Emission_Color=(*rgb(c), 1), Emission_Strength=0.12).outputs[0]), y=444)
    lathe_at([(0, 222), (35, 222), (38, 262), (34, 268), (0, 268)], mat_skin(rough=0.9, bump=1, scale=40), y=444, col=[cork] * 5); wire([W(256 + 41 * math.cos(t), 238, 41 * math.sin(t)) for t in np.linspace(0, 6.3, 40)], 0.028, M('#fff1d6', 0.8, 0), taper=False)
    for x, y, r in ((222, 356, 7), (292, 372, 9), (262, 344, 5), (242, 398, 6)):
        ball(W(x, y, 106), r / S, M('#ffffff', 0.1, 1), seg=16)
    puffy(tag or heart(256, 392, 30), 16, M('#ffffff', 0.3, 0.6), 5, d=118)
    wire([W(166, 372, 82), W(160, 392, 86), W(166, 414, 84)], 0.03, M('#ffffff', emit=0.4)) if False else None


def mini_potion(): bottle(['#ff7f9a'])
def full_tonic(): bottle(['#ff7f8f', '#ffb14f', '#ffe05e', '#6fd6a0', '#6db8f0', '#a58bf0'], tag=star(256, 390, 30, 13))


def revive_feather():
    P = np.array(curve([(168, 430, 0), (216, 340, 0), (268, 240, 0), (344, 110, 0)], 24)); wire([W(*p) for p in P], 0.03, M('#fff1d8', 0.4)); q = np.random.default_rng(1); pp, dd, cc = [], [], []
    for i in range(20, len(P)):
        t = (i - 20) / (len(P) - 21); w = 78 * math.sin(math.pi * min(0.12 + t * 0.86, 1)) ** 0.7; d = P[min(i + 1, len(P) - 1)] - P[i - 1]; d /= np.linalg.norm(d); n = np.array([d[1], -d[0], 0])
        for s in (-1, 1):
            for k in range(9):
                a = P[i] + d * q.random() * 5; b = a + (n * s * 0.82 + d * 0.75) * w * (0.85 + 0.2 * q.random()); m = (a + b) / 2 + d * -7; g = np.array([W(*(a * (1 - u) ** 2 + 2 * m * u * (1 - u) + b * u * u + np.array([0, 0, 12 * u - 6 * s * u + q.normal()]))) for u in np.linspace(0, 1, 5)]); pp.append(g); c = mixc('#fff6e2', '#ff9d6b', np.array(t * 0.9 + 0.12 * q.random())); cc.append(c)
    hc = bpy.data.hair_curves.new('f'); hc.add_curves([5] * len(pp)); hc.attributes['position'].data.foreach_set('vector', np.array(pp, np.float32).ravel()); ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.tile(0.009 * (1 - 0.6 * np.linspace(0, 1, 5)), len(pp)).astype(np.float32)); ca = hc.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); ca.data.foreach_set('color', np.hstack([np.array(cc), np.ones((len(cc), 1))]).astype(np.float32).ravel()); hc.materials.append(mat_fur()); link(bpy.data.objects.new('f', hc))
    for x, y, r in ((150, 180, 20), (386, 300, 17), (320, 400, 12)):
        extrude(star(x, y, r, r * 0.3, 4), 8, M('#ffe08a', emit=0.5), 3)


# ---- toys and care
def yarn(c1='#ff8a7a', c2='#ff9f8c'):
    ball(W(256, 300), 0.66, M(c1, 0.95, 0)); q = np.random.default_rng(4)
    for k in range(11):
        ax = q.normal(size=3); ax /= np.linalg.norm(ax); u = np.cross(ax, [0.3, 0.9, 0.1]); u /= np.linalg.norm(u); v = np.cross(ax, u); m = M((c1, c2)[k % 2], 0.95, 0)
        for j in range(-5, 6):
            o = j * 0.062; r = math.sqrt(max(0.68 ** 2 - o * o, 0.01)); wire([W(256, 300) + ax * o + r * (u * math.cos(t) + v * math.sin(t)) for t in np.linspace(0, 6.3, 60)], 0.029, m, taper=False)
    wire([W(*p) for p in curve([(330, 414, 60), (380, 440, 70), (420, 420, 60), (440, 446, 60), (470, 440, 50)])], 0.029, M(c2, 0.95, 0), taper=False)


def yarn_ball(): yarn()


def bubble_wand():
    ring = [W(300 + 86 * math.cos(t), 176 + 86 * math.sin(t), 0) for t in np.linspace(0, 6.3, 60)]; wire(ring, 0.075, M('#63cfa6', 0.2, 0.9), taper=False); mesh(np.array(ring), [list(range(60))], GLASS('#c7f0ff', 0.35)); a, b = W(252, 250), W(140, 432)
    for i in range(12):
        t0, t1 = i / 12, (i + 1) / 12; wire([a + (b - a) * t0, a + (b - a) * t1], 0.06, M(('#a48be8', '#fff3e4')[i % 2], 0.25, 0.9), taper=False)
    ball(b, 0.085, M('#63cfa6', 0.2, 0.9))
    for x, y, r in ((128, 138, 46), (190, 72, 24), (416, 324, 38), (366, 386, 20), (96, 246, 20)):
        ball(W(x, y, 20), r / S, GLASS('#c9e6ff', 0.42)); ball(W(x - r * 0.35, y - r * 0.4, 20 + r * 0.8), r * 0.15 / S, M('#ffffff', emit=1), seg=12)


def music_box():
    box(V(118, 440, 90), V(394, 304, -90), M('#f29aa8', 0.3, 0.8), 0.06); o = box(V(118, 300, -70), V(394, 178, -96), M('#f7b3bd', 0.3, 0.8), 0.05); box(V(134, 306, 76), V(378, 298, -76), M('#7a4a78', 0.8, 0), 0.02); wire([V(110, 306, 92), V(402, 306, 92)], 0.03, mat_flat('#f0c060', **GOLD), taper=False); puffy(heart(256, 376, 38), 18, mat_flat('#f0c060', **GOLD), 7, d=96)
    wire([V(394, 372), V(430, 372), V(430, 340)], 0.028, mat_flat('#f0c060', **GOLD), taper=False); ball(W(430, 332), 0.09, M('#fff3e2')); lathe_at([(0, 0), (34, 0), (30, 12), (0, 14)], mat_flat('#f0c060', **GOLD), y=300); lathe_at([(0, 0), (44, 0), (30, 20), (12, 48), (0, 50)], M('#fff6ee', 0.7), y=286); ball(W(256, 222), 0.1, M('#ffd9c2', 0.5)); wire([V(256, 238), V(230, 212), V(252, 186)], 0.026, M('#ffd9c2', 0.5)); wire([V(256, 238), V(284, 212), V(260, 186)], 0.026, M('#ffd9c2', 0.5))
    for x, y in ((146, 132), (372, 118)):
        ball(W(x, y), np.array([0.09, 0.05, 0.07]), M('#8f7fd8', 0.2, 0.9)); wire([V(x + 15, y), V(x + 15, y - 62), V(x + 40, y - 50)], 0.024, M('#8f7fd8', 0.2, 0.9), taper=False)


def brush():
    m = M('#a48be8', 0.2, 0.9); b = Blob([ell(312, 190, 0, 96, 74, 26, '#a48be8', tilt=-45), tube([(262, 244, 0), (190, 330, 0), (136, 402, 0)], [26, 19, 25], '#a48be8', k=26)], res=0.02); add_blob(b, m); puffy(heart(312, 192, 30), 16, M('#ffffff', 0.3, 0.7), 8, d=28, tilt=42); q = np.random.default_rng(3); pts = []
    for _ in range(3200):
        t = q.random() * 6.283; r = math.sqrt(q.random()); u, v = 78 * r * math.cos(t), 54 * r * math.sin(t); a = W(312 + u * 0.707 + v * 0.707, 190 - u * 0.707 + v * 0.707, 0); d = np.array([0.62, 0.15, 0.62]) + q.normal(size=3) * 0.05; pts.append([a + d * 0.42 * k for k in np.linspace(0, 1, 5)])
    hc = bpy.data.hair_curves.new('b'); hc.add_curves([5] * len(pts)); hc.attributes['position'].data.foreach_set('vector', np.array(pts, np.float32).ravel()); ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.full(5 * len(pts), 0.008, np.float32)); ca = hc.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); ca.data.foreach_set('color', np.tile(np.append(rgb('#fff0dc'), 1), (len(pts), 1)).astype(np.float32).ravel()); hc.materials.append(mat_fur()); link(bpy.data.objects.new('b', hc))


def power_snack():
    b = Blob([ell(256, 300, 0, 138, 128, 66, '#ffffff'), ell(256, 210, 0, 66, 70, 58, '#ffffff', k=50), ell(180, 372, 0, 60, 56, 62, '#ffffff', k=30), ell(332, 372, 0, 60, 56, 62, '#ffffff', k=30)], res=0.02); n = b.normal(b.v); q = np.random.default_rng(1); add_blob(b, mat_skin(rough=0.6, bump=1.0, scale=32, sss=0.35)); p, m = on_blob(b, 620, 2)
    for a, k in zip(p, m):
        if k[1] < 0.35: ball(a, np.array([0.036, 0.02, 0.02]), M('#fffdf6', 0.5), tilt=q.random() * 180, seg=10)
    box(V(202, 440, 76), V(310, 330, -76), M('#33424a', 0.7, 0.2), 0.04); extrude([(268, 196), (226, 270), (254, 270), (240, 322), (292, 244), (262, 244), (282, 196)], 16, M('#ff9a3d', 0.25, 0.9), 6, d=66)


def guard_cookie():
    P = [(256, 112), (300, 138), (366, 146), (372, 232), (350, 320), (302, 390), (256, 420), (210, 390), (162, 320), (140, 232), (146, 146), (212, 138)]; pts = [tuple(p[:2]) for p in curve(P + [P[0]], 8)][:-1]; extrude(pts, 64, mat_flat('#dca066', rough=0.85), 26); g = [(256 + (x - 256) * 0.86, 262 + (y - 262) * 0.86) for x, y in pts]; wire([W(x, y, 32) for x, y in g + g[:1]], 0.045, M('#fff3e4', 0.4, 0.5), taper=False)
    for x, y in ((206, 190), (302, 178), (330, 250), (186, 268), (226, 338), (300, 336)): ball(W(x, y, 28), np.array([0.095, 0.05, 0.085]), M('#5e3626', 0.35, 0.6), tilt=x)
    puffy(heart(256, 262, 42), 24, M('#f07d72', 0.25, 0.9), 9, d=38)


def swift_candy():
    ball(W(256, 262), np.array([0.62, 0.42, 0.42]), M('#6fd3a8', 0.12, 1), tilt=24)
    c, d, e = W(256, 262), np.array([math.cos(math.radians(24)), 0, -math.sin(math.radians(24))]) * -1, np.array([math.sin(math.radians(24)), 0, math.cos(math.radians(24))])
    for k in (-0.36, -0.12, 0.12, 0.36):
        r = 0.42 * math.sqrt(1 - (k / 0.62) ** 2) + 0.004; wire([c + d * (k + 0.05 * math.sin(t)) + (e * math.cos(t) + np.array([0, -1, 0]) * math.sin(t)) * r for t in np.linspace(0, 6.3, 50)], 0.034, M('#ffffff', 0.12, 1), taper=False)
    for s in (-1, 1):
        g = [c + d * s * (0.6 + 0.42 * u) + e * v * (0.08 + 0.34 * u) + np.array([0, -1, 0]) * 0.06 * math.sin(v * 9) * u for u in np.linspace(0, 1, 8) for v in np.linspace(-1, 1, 25)]; o = mesh(np.array(g), [(i * 25 + j, i * 25 + j + 1, i * 25 + j + 26, i * 25 + j + 25) for i in range(7) for j in range(24)], M('#a6ecd0', 0.2, 0.9)); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = 0.014


def pocket_hourglass():
    for y in (446, 128): lathe_at([(0, 0), (104, 0), (112, 8), (112, 20), (104, 28), (0, 28)], mat_flat('#efb95a', **GOLD), y=y)
    for a in (0.5, 2.6, 4.7): wire([W(256 + 92 * math.cos(a), 420, 92 * math.sin(a)), W(256 + 92 * math.cos(a), 126, 92 * math.sin(a))], 0.036, M('#a9724c', 0.4), taper=False)
    lathe_at([(0, 28), (70, 30), (80, 60), (72, 104), (30, 146), (10, 160), (30, 174), (72, 216), (80, 262), (70, 290), (0, 292)], GLASS('#eef6ff', 0.3), y=446); sand = mat_skin(rough=0.7, bump=0.8, scale=60, glow=0.15); lathe_at([(0, 32), (66, 34), (74, 60), (60, 78), (0, 112)], sand, y=446, col=['#ffc94f'] * 5); lathe_at([(0, 166), (26, 176), (66, 216), (70, 236), (0, 228)], sand, y=446, col=['#ffc94f'] * 5); wire([W(256, 288), W(256, 350)], 0.014, M('#ffc94f'), taper=False)
    for x, y, r in ((110, 190, 20), (410, 160, 16), (404, 356, 20)): extrude(star(x, y, r, r * 0.3, 4), 8, M('#c9b4ff', emit=0.5), 3)


# ---- room keepsakes
def sunflower_jug():
    lathe_at([(0, 0), (70, 0), (106, 40), (112, 84), (84, 134), (62, 152), (76, 172), (66, 172), (52, 150), (0, 140)], mat_skin(rough=0.2, coat=0.9), y=458, col=['#6fb3e0'] * 3 + ['#8ecdf0', '#a9dcf5', '#dff2fc', '#ffffff', '#ffffff', '#6fb3e0', '#4a7a9a']); wire([V(150 + 0, 330, 0), V(116, 350, 0), V(122, 400, 0), V(152, 414, 0)], 0.06, M('#8ecdf0', 0.2, 0.9), taper=False); wire([W(256 + 112.5 * math.sin(t), 380 + 7 * math.sin(t * 9), 112.5 * math.cos(t)) for t in np.linspace(-1.7, 1.7, 90)], 0.03, M('#ffffff', 0.3), taper=False)
    for x, y, d, s in ((256, 150, 30, 1.0), (152, 208, 10, 0.8), (360, 204, 10, 0.82)):
        wire([V(256, 310, 0), V((256 + x) / 2, 260, 0), V(x, y, d - 14)], 0.035, M('#5a9a45', 0.6, 0))
        for ring, r in ((0, 60), (13, 50)):
            for i in range(14):
                o = leaf(256, 462, 0, r * s, 13 * s, i * 360 / 14 + ring, '#f59d1e', bend=-0.12, col2='#ffd84a', vein=False); o.location = W(x, y, d + ring * 0.3)
        ball(W(x, y, d + 4), np.array([26, 11, 26]) * s / S, mat_skin(rough=0.95, bump=1, scale=80) if False else M('#6b3f22', 0.95, 0))
    leaf(246, 290, 10, 80, 26, -74, '#4d9440', col2='#8ccf5a', bend=0.4); leaf(268, 288, 10, 80, 26, 70, '#4d9440', col2='#8ccf5a', bend=0.4)


def warm_kiln(): put(kiln(), 0, 0, 0, 1.24)
def lamplighter_lantern(): put(lantern_post(0), -0.1, 0, 0, 1.12); glow_at((0.12, -0.35, 1.86), 9)


def glow_at(p, e):
    l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = (1, 0.6, 0.25); l.shadow_soft_size = 0.2; o = link(bpy.data.objects.new('l', l)); o.location = p


def bottle_ship():
    put(ship(), -0.13, 0, 0.62, 0.52, -8); o = lathe([(0, -1.02), (0.4, -1.0), (0.52, -0.86), (0.55, -0.5), (0.55, 0.3), (0.48, 0.55), (0.2, 0.78), (0.17, 1.02), (0.2, 1.03), (0.2, 1.09), (0.15, 1.09)], GLASS('#dff2ff', 0.3), 0, 0, 0, 64); o.rotation_euler = (0, math.pi / 2, 0); o.location = (-0.08, 0, 0.88); c = lathe([(0, 0), (0.15, 0), (0.165, 0.2), (0, 0.2)], mat_skin(rough=0.9, bump=1), 0, 0, 0, 40, ['#c98f63'] * 4); c.rotation_euler = (0, math.pi / 2, 0); c.location = (0.97, 0, 0.88)
    n = 60; x, y = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n)); r = np.sqrt(np.clip(1 - np.maximum(np.abs(x) ** 6, 0), 0, 1)); xx, yy = -0.42 + x * 0.6, y * 0.46 * r; mesh_fast(np.stack([xx, yy, 0.62 + 0.03 * np.sin(xx * 14 + yy * 6)], -1).reshape(-1, 3), np.array([(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)]), M('#3f9fd8', 0.1, 1), np.ones((n * n, 3)))
    wd = M('#a06a45', 0.4, 0.5); box((-0.85, -0.3, 0), (0.6, 0.3, 0.12), wd, 0.04)
    for k in (-0.6, 0.35): box((k - 0.05, -0.28, 0.1), (k + 0.05, 0.28, 0.42), wd, 0.03)


def first_snow_globe():
    lathe_at([(0, 0), (130, 0), (136, 14), (118, 34), (112, 66), (120, 76), (0, 78)], M('#a48be8', 0.25, 0.9), y=460); extrude(star(256, 422, 22, 10), 12, mat_flat('#f0c060', **GOLD), 5, d=116); ball(W(256, 256), 0.72, GLASS('#e6f2ff', 0.3), seg=64); lathe_at([(0, 0), (100, 0), (120, 26), (70, 40), (0, 46)], M('#ffffff', 0.8, 0), y=386); put(cottage(), 0.2, -0.05, 0.6, 0.52, -14); put(pine(('#3f7f6a', '#8fc4a8'), 0.6, n=2500), -0.3, 0, 0.56, 0.44); q = np.random.default_rng(2)
    for _ in range(60):
        p = q.normal(size=3); p = p / np.linalg.norm(p) * 0.6 * q.random() ** 0.4; ball(W(256, 246) + p * np.array([1, 1, 0.9]), 0.014, M('#ffffff', emit=0.6), seg=8) if p[2] > -0.25 else None
    ball(W(196, 188, 104), np.array([0.09, 0.03, 0.05]), M('#ffffff', emit=0.8), tilt=-38, seg=20)


# ---- picture icons
def carrot():
    b = Blob([tube([(300, 196, 0), (240, 290, 0), (164, 412, 0)], [64, 48, 8], '#ff8f2e', k=10)], [spot(262 + dx, 250 + dy, 22, 5, '#e06a14', tilt=30) for dx, dy in ((-10, -14), (6, 40), (-52, 56), (-70, 110))], res=0.018); add_blob(b, mat_skin(rough=0.3, coat=0.6)); [leaf(318, 164, 0, 118, 22, t, '#4fa552', col2='#9ddc72', bend=0.2) for t in (-8, 24, 58)]; leaf(318, 164, 14, 90, 20, 42, '#66bb5e', col2='#b4e685')
def play_icon(): yarn('#5cc49b', '#86dcb8')
def dumbbell():
    a, b = W(140, 330), W(372, 200); wire([a, b], 0.075, mat_flat('#d9d4ea', rough=0.2, metal=0.6), taper=False); u = (b - a) / np.linalg.norm(b - a)
    for s, c in ((0, 1), (1, -1)):
        p = a if s == 0 else b
        for k, r, m in ((0.0, 0.28, '#8f74dc'), (0.16, 0.36, '#a48be8'), (0.33, 0.2, '#6f56bd')):
            q_ = p + u * c * (0.33 - k); o = lathe([(0, -0.07), (r - 0.03, -0.07), (r, -0.04), (r, 0.04), (r - 0.03, 0.07), (0, 0.07)], M(m, 0.25, 0.9)); o.location = q_; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector(u))
def moon(c='#7fb2f0', c2='#cfe2ff', star_='#ffd97a'):
    A, B_ = np.array([240, 270]), np.array([312, 212]); P = [p for p in disc(*A, 160, n=200, a0=-0.6, a1=2 * math.pi - 0.6) if math.hypot(*(np.array(p) - B_)) > 126]; Q = [p for p in disc(*B_, 126, n=200, a0=-0.6, a1=2 * math.pi - 0.6) if math.hypot(*(np.array(p) - A)) < 160]; puffy(P + Q[::-1], 90, M(c, 0.25, 0.8, sss=0.2), 34)
    for x, y, r in ((362, 168, 34), (408, 262, 20)): extrude(star(x, y, r, r * 0.46), 18, M(star_, 0.25, 0.9, emit=0.15), 7)
def rest_icon(): moon()
def heart_icon(): puffy(heart(256, 268, 170), 130, M('#ff5f7a', 0.18, 1, sss=0.15), 58)
def coin():
    o = lathe([(0, -0.13), (0.78, -0.13), (0.84, -0.08), (0.84, 0.08), (0.78, 0.13), (0.68, 0.13), (0.66, 0.08), (0, 0.08)], mat_flat('#ffbf35', rough=0.2, metal=0.55, coat=0.6, emit=0.12), 0, 0, 0, 90); o.rotation_euler = (math.pi / 2, 0, 0); o.location = W(256, 262); puffy(heart(256, 268, 74), 26, mat_flat('#ffd766', rough=0.2, metal=0.4, coat=0.6, emit=0.15), 10, d=20)
def gem():
    P = [(0.62, 0.34), (0.8, 0.12)]; n = 8; v = [(0, 0, -0.78)] + [(0.82 * math.cos(a), 0.82 * math.sin(a), 0.12) for a in np.arange(n) * 2 * math.pi / n + 0.39] + [(0.5 * math.cos(a), 0.5 * math.sin(a), 0.46) for a in np.arange(n) * 2 * math.pi / n + 0.78]; f = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [(1 + i, 1 + (i + 1) % n, 1 + n + i) for i in range(n)] + [(1 + n + i, 1 + (i + 1) % n, 1 + n + (i + 1) % n) for i in range(n)] + [tuple(range(1 + n, 1 + 2 * n))]
    m = nodes('gem', lambda nt: _gem(nt)); o = mesh(np.array(v), f, m, smooth_shade=False); o.location = W(256, 270); o.rotation_euler = (math.radians(14), 0, 0.2); b = o.modifiers.new('b', 'BEVEL'); b.width = 0.018; b.segments = 2
def _gem(nt):
    p = pbsdf(nt, Roughness=0.08, Coat_Weight=1.0, Emission_Strength=0.25); g = nt.nodes.new('ShaderNodeNewGeometry'); s = nt.nodes.new('ShaderNodeVectorMath'); s.operation = 'DOT_PRODUCT'; s.inputs[1].default_value = (-0.55, -0.35, 0.75); r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = 0.0; e[0].color = (*rgb('#2f7fe0'), 1); e[1].position = 0.95; e[1].color = (*rgb('#d8f4ff'), 1); k = e.new(0.45); k.color = (*rgb('#5fbcff'), 1); mp = nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value = -0.8; nt.links.new(g.outputs['True Normal'], s.inputs[0]); nt.links.new(s.outputs['Value'], mp.inputs[0]); nt.links.new(mp.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color']); nt.links.new(r.outputs[0], p.inputs['Emission Color']); return p.outputs[0]
def gift():
    box(V(130, 440, 110), V(382, 270, -110), M('#ff8a7a', 0.3, 0.6), 0.05); box(V(112, 280, 126), V(400, 214, -126), M('#ffa193', 0.3, 0.6), 0.05); g = M('#ffd26a', 0.3, 0.7); box(V(230, 442, 114), V(282, 212, -128), g, 0.02); box(V(232, 284, 131), V(280, 210, -131), g, 0.02)
    for s in (-1, 1): add_blob(Blob([ell(256 + s * 52, 176, 0, 56, 34, 24, '#ffd26a', tilt=s * -26)], res=0.02), g)
    ball(W(256, 194, 10), 0.12, g)
def swords():
    for s in (1, -1):
        a = np.array([256 - s * 118, 400.0]); b = np.array([256 + s * 128, 108.0]); u = (b - a) / np.linalg.norm(b - a); n = np.array([-u[1], u[0]]); d = 14 * s; P = [a + u * 90 + n * 27, a + u * 330 + n * 27, b + u * 10, a + u * 330 - n * 27, a + u * 90 - n * 27]; extrude([tuple(p) for p in P], 22, M('#f3ddb8', 0.45, 0.4), 8, d=d); extrude([tuple(p) for p in (a + u * 66 + n * 60, a + u * 92 + n * 60, a + u * 92 - n * 60, a + u * 66 - n * 60)], 36, M(('#ff8a7a', '#8f74dc')[s < 0], 0.3, 0.8), 10, d=d); wire([W(*(a - u * 4), d), W(*(a + u * 70), d)], 0.085, M('#9a6644', 0.6), taper=False); ball(W(*(a - u * 12), d), 0.12, M('#ffd26a', 0.25, 0.8))
def run_icon():
    puffy([(92, 262), (226, 128), (226, 206), (356, 206), (356, 318), (226, 318), (226, 396)], 84, M('#8f7fd8', 0.22, 0.95), 26)
    for y in (206, 262, 318): wire([V(396, y), V(424 if y == 262 else 412, y)], 0.075, M('#c9bcf5', 0.3, 0.7), taper=False)
def explore_icon():
    o = lathe([(0, -0.12), (0.8, -0.12), (0.86, 0), (0.8, 0.12), (0.68, 0.12), (0.66, 0.05), (0, 0.05)], mat_flat('#efb95a', **GOLD), 0, 0, 0, 90); o.rotation_euler = (math.pi / 2, 0, 0); o.location = W(256, 262); extrude(disc(256, 262, 128), 8, M('#fffaf0', 0.4), 2, d=9)
    for s, c in ((1, '#ff6f61'), (-1, '#8f7fd8')): extrude([(256 + s * 74, 262 - s * 84), (256 + 22, 262 + 20), (256 - 22, 262 - 20)], 18, M(c, 0.25, 0.8), 5, d=26)
    ball(W(256, 262, 40), 0.075, mat_flat('#efb95a', **GOLD))
def feed_icon(): berry_snack()
def catch_icon(): cozy_orb()
def item_icon(): mini_potion()
def star_icon(): puffy(star(256, 270, 190, 104, round_=12), 110, M('#ffc83a', 0.2, 1, emit=0.08), 40)
def sparkle(): puffy(star(238, 276, 190, 62, 4, round_=12), 80, M('#ffc83a', 0.2, 1, emit=0.1), 34); extrude(star(402, 116, 58, 19, 4, round_=8), 26, M('#ffe08a', 0.2, 1, emit=0.2), 10)
def lock_icon(): wire([V(188, 262), V(188, 196)] + [W(256 + 68 * math.cos(a), 190 + 68 * math.sin(a)) for a in np.linspace(-math.pi, 0, 24)] + [V(324, 196), V(324, 262)], 0.1, mat_flat('#cfc8e2', rough=0.25, metal=0.5), taper=False); box(V(146, 420, 56), V(366, 246, -56), M('#a48be8', 0.25, 0.9), 0.14); ball(W(256, 318, 58), np.array([0.1, 0.03, 0.1]), M('#5a4494')); wire([W(256, 326, 58), W(256, 366, 58)], 0.045, M('#5a4494'), taper=False)
# types
def fire(): flame(256, 420, 0, 330, 104, tongues=5, seed=1, power=0.95)
def water_(): v, f = _tear(); mesh(v, f, M('#3fa9f0', 0.08, 1, sss=0.2, emit=0.08)); ball(W(206, 300, 96), np.array([0.09, 0.05, 0.16]), M('#ffffff', emit=0.8), tilt=24, seg=20)
def _tear():
    from kit import _teardrop
    v, f = _teardrop(40); t = v[:, 2]; r = np.sin(np.pi * np.clip(t, 0, 1) ** 0.62) ** 0.8 * (1 - t * 0.35); a = np.arctan2(v[:, 1], v[:, 0]); return np.stack([np.cos(a) * r * 0.82, np.sin(a) * r * 0.7, t * 1.72 + 0.16], -1), f
def grass_(): leaf(196, 420, 0, 330, 116, 34, '#2f9a56', bend=0.05, col2='#8fe07a', cup=0.3); wire([V(160, 452), V(196, 420), V(230, 370)], 0.045, M('#3a8f4f'))
def electric(): puffy([(300, 84), (150, 286), (246, 286), (204, 440), (368, 220), (268, 220), (330, 84)], 84, M('#ffc21f', 0.18, 1, emit=0.1), 24)
def ice():
    m = M('#7fd4ff', 0.12, 1, emit=0.12)
    for k in range(6):
        a = k * math.pi / 3; d = lambda r, o=0.0: (256 + r * math.sin(a + o), 262 - r * math.cos(a + o)); wire([V(256, 262), V(*d(160))], 0.09, m, taper=False); [wire([V(*d(92)), V(*(np.array(d(92)) + 58 * np.array([math.sin(a + s * 0.95), -math.cos(a + s * 0.95)])))], 0.07, m, taper=False) for s in (-1, 1)]
def earth(): put(rock('#a9785a', '#e0b48c', 2), -0.05, 0, 0.22, 1.9); leaf(256, 262, 60, 70, 24, 24, '#5fae58', col2='#a5dc7a'); leaf(250, 262, 60, 60, 20, -44, '#5fae58', col2='#a5dc7a')
def shadow(): moon('#8464d8', '#c9b4ff', '#d9c8ff')
def light():
    ball(W(256, 262), 0.46, M('#ffc83a', 0.2, 0.9, emit=0.15)); [extrude([tuple(np.array([256, 262]) + r * np.array([math.sin(a + o), -math.cos(a + o)])) for r, o in ((118, -0.13), (176, -0.03), (176, 0.03), (118, 0.13))], 44, M('#ffa93a', 0.2, 0.9), 12) for a in np.arange(8) * math.pi / 4]


# ---- zone medallions
def medal(scene, a, b):
    def f():
        o = lathe([(0, -0.1), (0.98, -0.1), (1.04, 0), (0.98, 0.14), (0.88, 0.14), (0.85, 0.02), (0, 0.02)], mat_skin(rough=0.35, coat=0.6), 0, 0, 0, 96, ['#fff6ea'] * 5 + [b, a]); o.rotation_euler = (math.pi / 2, 0, 0); o.location = W(256, 262); scene()
    return f


hill = lambda c, y=360, r=1.0: extrude([p for p in disc(256, 262, 166, n=120) if p[1] > y + 14 * math.sin(p[0] / 30 * r)], 40, M(c, 0.8, 0), 6, d=14)
badges = {
    'sunpetal-meadow-badge': medal(lambda: (hill('#7fc25a', 350), put(windmill(), 0.12, -0.25, 0.5, 0.62, 10), put(sunflower(), -0.42, -0.42, 0.28, 0.6)), '#ffe9b8', '#9fd8f5'),
    'ember-ridge-badge': medal(lambda: (hill('#c77a5a', 352), extrude([(150, 372), (226, 196), (286, 196), (366, 372)], 40, M('#7a4652', 0.9, 0), 8, d=16), extrude([(226, 196), (286, 196), (276, 262), (296, 330), (262, 372), (250, 300), (238, 250)], 14, M('#ff7a1c', 0.4, emit=0.5), 4, d=40), put(kiln(), -0.42, -0.42, 0.3, 0.46)), '#ffd9a6', '#f59a86'),
    'whisper-woods-badge': medal(lambda: (hill('#3f8f78', 360), put(mushroom(), 0.12, -0.35, 0.42, 0.98), put(mushroom('#9a7ae0', '#efe4ff'), -0.44, -0.45, 0.34, 0.56), put(hanging_lamp(0.9, 0), 0.56, -0.3, 1.3, 0.8)), '#b9e0d8', '#5f6fb8'),
    'dewdrop-shores-badge': medal(lambda: (hill('#3aa5dc', 340), put(ship(), -0.04, -0.4, 0.48, 0.62, -6)), '#fff0d0', '#8fd6f5'),
    'starlight-peaks-badge': medal(lambda: (extrude([(116, 372), (196, 216), (256, 316), (316, 190), (400, 372)], 40, M('#8f7fd8', 0.8, 0), 8, d=10), extrude([(168, 270), (196, 214), (226, 266), (208, 256), (194, 276)], 12, M('#ffffff', 0.6), 4, d=34), extrude([(284, 258), (316, 188), (350, 256), (330, 244), (312, 266)], 12, M('#ffffff', 0.6), 4, d=34), hill('#efe8ff', 364), put(observatory(), 0.05, -0.45, 0.32, 0.44, 6), [ball(W(x, y, 16), 0.018, M('#fff3c4', emit=1), seg=10) for x, y in ((180, 160), (250, 130), (356, 160), (230, 186), (300, 150))]), '#f3b8d8', '#5a4fb0'),
}
items = {n.replace('_', '-'): globals()[n] for n in ('berry_snack', 'veggie_bento', 'honey_cake', 'star_fruit', 'cozy_orb', 'great_orb', 'ultra_orb', 'mini_potion', 'full_tonic', 'revive_feather', 'yarn_ball', 'bubble_wand', 'music_box', 'brush', 'power_snack', 'guard_cookie', 'swift_candy', 'pocket_hourglass')}
home = {n.replace('_', '-'): globals()[n] for n in ('sunflower_jug', 'warm_kiln', 'lamplighter_lantern', 'bottle_ship', 'first_snow_globe')}
ui = dict(carrot=carrot, play=play_icon, train=dumbbell, rest=rest_icon, moon=lambda: moon('#8fa6f2'), heart=heart_icon, coin=coin, gem=gem, gift=gift, fight=swords, run=run_icon, explore=explore_icon, feed=feed_icon, catch=catch_icon, item=item_icon, star=star_icon, sparkle=sparkle, groom=brush, lock=lock_icon, fire=fire, water=water_, grass=grass_, electric=electric, ice=ice, earth=earth, shadow=shadow, light=light)
SETS = dict(items=(items, 320, True), home=(home, 448, True), zones=(badges, 256, False), ui=(ui, 112, False))


def tidy(src, dst, size, shade):
    """trim to the object, add a soft shadow underneath, save"""
    im = Image.open(src).convert('RGBA'); a = np.asarray(im)[:, :, 3] > 24; ys, xs = np.nonzero(a.any(1))[0], np.nonzero(a.any(0))[0]; x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1; w, h = x1 - x0, y1 - y0; side = int(max(w, h) * (1.12 if shade else 1.05)); out = Image.new('RGBA', (side, side)); px, py = (side - w) // 2, int(side * 0.95) - h if shade else (side - h) // 2; out.paste(im.crop((x0, y0, x1, y1)), (px, py))
    if shade:
        s = Image.new('L', (side, side)); foot = np.nonzero(np.asarray(out)[int(py + h * 0.93):py + h, :, 3].max(0) > 60)[0]; c, r = (foot[0] + foot[-1]) / 2, max((foot[-1] - foot[0]) / 2, side * 0.12); ImageDraw.Draw(s).ellipse((c - r, py + h - side * 0.035, c + r, py + h + side * 0.025), fill=105); s = s.filter(ImageFilter.GaussianBlur(side * 0.018)); b = Image.new('RGBA', (side, side), (52, 32, 62, 0)); b.putalpha(s); out = Image.alpha_composite(b, out)
    out.resize((size, size), Image.LANCZOS).save(dst, quality=86, alpha_quality=90, method=6)


if __name__ == '__main__':
    out = Path(sys.argv[1]); draft = '--draft' in sys.argv; ids = [a for a in sys.argv[2:] if a[0] != '-']
    for kind, (table, size, shade) in SETS.items():
        (out / kind).mkdir(parents=True, exist_ok=True)
        for name, make in table.items():
            if ids and name not in ids and kind not in ids:
                continue
            t = time.time()
            try:
                reset(); make(); yaw = {'fight': 0, 'zones': 0}.get(name if kind == 'ui' else kind, 0 if kind == 'zones' else -14); studio(yaw=0 if name in ('warm-kiln', 'lamplighter-lantern', 'bottle-ship', 'first-snow-globe') else yaw, res=200 if draft else min(int(size * 1.25), 576), samples=12 if draft else 48); p = out / kind / f'{name}.png'; bpy.context.scene.render.filepath = str(p); bpy.ops.render.render(write_still=True); tidy(p, p.with_suffix('.webp'), size, shade); print('DONE', kind, name, round(time.time() - t, 1), flush=True)
            except Exception:
                traceback.print_exc(); print('FAIL', name, flush=True)
