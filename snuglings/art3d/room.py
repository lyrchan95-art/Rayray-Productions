"""python room.py OUT_DIR [--draft] [day|evening|night ...]  Renders the cottage room. Prints where things stand, in percent of the picture."""
import json
import sys
import time
from pathlib import Path
from scenery import *
from bpy_extras.object_utils import world_to_camera_view
from zones import finish

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True); draft = '--draft' in sys.argv; ids = [a for a in sys.argv[2:] if a[0] != '-'] or ['day', 'evening', 'night']
WX, WZ, Z0 = 4.4, 7.82, -2.58  # what the camera sees of the back wall
X = lambda p: (p - 50) / 100 * WX
Z = lambda p: Z0 + p / 100 * WZ
LOOKS = {
    'day': dict(wall=('#fae3d2', '#fff5ea'), view=('#fff3d8', '#8fd0f2', '#7fc76a'), sun=(4.4, '#ffe6bd'), amb=('#fff0e8', 0.78), lamp=0.35, back=1.15),
    'evening': dict(wall=('#f3cdb8', '#ffe6d4'), view=('#ffd9a0', '#f08d86', '#7f9a62'), sun=(3.6, '#ffbd8c'), amb=('#f6d0d0', 0.62), lamp=1.0, back=1.1),
    'night': dict(wall=('#a99ad0', '#cbbdea'), view=('#5a5fb0', '#232556', '#2c3a5e'), sun=(0.55, '#a9b8ff'), amb=('#a9a0e6', 0.62), lamp=3.6, back=0.9)}


def mat_wood(a='#c58a5c', b='#8f5b3a', scale=1.4, along='X', rough=0.45):
    def build(nt):
        p = pbsdf(nt, Roughness=rough, Coat_Weight=0.15); tc = nt.nodes.new('ShaderNodeTexCoord'); m = nt.nodes.new('ShaderNodeMapping'); s = {'X': (0.5, 7, 7), 'Y': (7, 0.5, 7), 'Z': (7, 7, 0.5)}[along]; m.inputs['Scale'].default_value = tuple(scale * k for k in s); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2; n.inputs['Detail'].default_value = 6; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*rgb(b), 1); r.color_ramp.elements[0].position = 0.3; r.color_ramp.elements[1].color = (*rgb(a), 1); r.color_ramp.elements[1].position = 0.65
        nt.links.new(tc.outputs['Object'], m.inputs[0]); nt.links.new(m.outputs[0], n.inputs[0]); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color']); return p.outputs[0]
    return nodes('wood', build)


def cloth(cols, nx, nz):
    """plaid or stripes painted per point"""
    a, b, c = (rgb(k) for k in cols)

    def f(u, v):
        i, j = (np.floor(u * nx) % 2 == 0), (np.floor(v * nz) % 2 == 0); m = i * 0.5 + j * 0.5; o = b + (a - b) * m[..., None]; l = (np.abs((u * nx) % 1 - 0.5) < 0.05) | (np.abs((v * nz) % 1 - 0.5) < 0.05); return np.where(l[..., None], c, o)
    return f


def pillow(c, size, paint, turn=0, lean=0, tilt=0, puff=0.36):
    n = 90; u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); a, b = u * 2 - 1, v * 2 - 1; t = ((1 - a ** 4) * (1 - b ** 4)) ** 0.42; e = 1 - 0.09 * (np.abs(b) ** 2) * 1; e2 = 1 - 0.09 * np.abs(a) ** 2; w = 0.018 * np.sin(a * 9 + b * 4) * t; i = np.arange((n - 1) * n).reshape(n - 1, n)[:, :-1].ravel(); obs = []
    for s in (-1, 1):
        o = mesh_fast(np.stack([a * e * size / 2, s * t * puff * size / 2 + w, b * e2 * size / 2], -1).reshape(-1, 3), np.stack([i, i + 1, i + n + 1, i + n], -1), mat_skin(rough=0.95, sss=0, sheen=0.6, bump=0.35, scale=90), paint(u, v).reshape(-1, 3)); obs.append(o)
    edge = [(math.copysign(1, k) * 1.0, m) for k in (1,) for m in ()]; ring = [(x, z) for x, z in [(t_, -1) for t_ in np.linspace(-1, 1, 20)] + [(1, t_) for t_ in np.linspace(-1, 1, 20)] + [(t_, 1) for t_ in np.linspace(1, -1, 20)] + [(-1, t_) for t_ in np.linspace(1, -1, 20)]]
    obs.append(wire([((x * (1 - 0.09 * z * z)) * size / 2, 0, (z * (1 - 0.09 * x * x)) * size / 2) for x, z in ring], 0.018, mat_flat('#fff1e0', rough=0.9), taper=False))
    for o in obs:
        o.location = c; o.rotation_euler = (math.radians(lean), math.radians(tilt), math.radians(turn))


def knit(cx, cy, w, d, hgt, col, rows, turn=0, seed=0, r=0.036):
    """a chunky knitted throw: rows of interlocking loops laid over a soft mound"""
    m, st = mat_flat(col, rough=0.95, sss=0.1), r * 3.1; ca, sa = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    H = lambda x, y: hgt * (1 - np.clip(np.hypot(x / w, y / d), 0, 1) ** 2.4) * (0.82 + 0.4 * noise(np.array(x * 2.2 + seed + 4), np.array(y * 2.2 + 4), seed))
    for k in range(rows):
        y0 = -d + (k + 0.5) * 2 * d / rows; half = w * math.sqrt(max(1 - (y0 / d) ** 2, 0.0)); 
        if half < 0.12:
            continue
        for s in (-1, 1):
            pts = []
            for x in np.arange(-half, half, st / 5):
                ph = x / st * 2 * math.pi + (0 if s < 0 else math.pi); yy = y0 + s * 0.2 * r + math.sin(ph) * r * 0.75; z = float(H(x, yy)) + r * 0.7 + math.cos(ph) * r * 0.45; pts.append((cx + x * ca - yy * sa, cy + x * sa + yy * ca, z))
            wire(pts, r, m, taper=False)


def potted(x, y, z, s=1.0, pot='#e8957a', kind='broad', seed=0):
    q = np.random.default_rng(seed); lathe([(0, 0), (0.2 * s, 0), (0.27 * s, 0.34 * s), (0.3 * s, 0.35 * s), (0.3 * s, 0.42 * s), (0.24 * s, 0.42 * s), (0.23 * s, 0.36 * s), (0, 0.36 * s)], mat_flat(pot, rough=0.6), x, y, z)
    for i in range(16 if kind == 'broad' else 34):
        a = i * 2.4; L = s * (0.5 + 0.5 * q.random()) * (1 if kind == 'broad' else 0.75); o = leaf(256, 462, 0, L * S, L * S * (0.21 if kind == 'broad' else 0.07), 0, ('#4f9e63', '#3f8a5c', '#6bb56b')[i % 3], bend=0.35 + 0.5 * q.random(), col2='#a5d98a'); o.rotation_mode = 'ZXY'; o.rotation_euler = (math.radians(8 + 34 * q.random()), 0, a); o.location = (x + 0.08 * s * math.cos(a), y + 0.08 * s * math.sin(a), z + 0.36 * s)


def trailing(x, y, z, s, seed=0):
    q = np.random.default_rng(seed); lathe([(0, 0), (0.15 * s, 0.02 * s), (0.25 * s, 0.16 * s), (0.27 * s, 0.32 * s), (0.22 * s, 0.32 * s), (0, 0.28 * s)], mat_wood('#d9a878', '#a8744a', along='X'), x, y, z); rope = mat_flat('#e9d6b8', rough=0.9)
    for a in (0.3, 2.4, 4.5):
        wire([(x + 0.26 * s * math.cos(a), y + 0.26 * s * math.sin(a), z + 0.3 * s), (x, y, z + 1.3 * s), (x, y, z + 6)], 0.011, rope, taper=False)
    pp, nn = [], []
    for i in range(46):
        a = q.random() * 6.283; L = s * (0.35 + 0.85 * q.random()); k = np.linspace(0, 1, 12); r = 0.16 * s + 0.26 * s * np.sin(k * 1.7); zz = z + 0.34 * s + 0.2 * s * np.sin(k * 3.1) - L * k ** 1.6; pts = np.stack([x + np.cos(a + k * 0.3) * r, y + np.sin(a + k * 0.3) * r, zz], -1); wire(pts, 0.006, mat_flat('#5e9a50'), taper=False); pp.append(np.repeat(pts, 3, 0)); nn.append(np.repeat(np.stack([np.cos(a + k), np.sin(a + k), 0.2 * np.ones(12)], -1), 3, 0))
    pp, nn = np.vstack(pp), np.vstack(nn); leaves(pp, nn, mixc('#3f8f4f', '#a8dc78', q.random(len(pp))), 0.115 * s, seed, 0.6, 1.2)


def fairy(pts, look, seed=0, every=3):
    cols = ['#ffcf73', '#ffb27a', '#ffdf9a']; P = np.array([W(*q) for q in curve(pts, 10)]); wire(P, 0.008, mat_flat('#8a6a58', rough=0.8), taper=False); p = LOOKS[look]['lamp']
    for i in range(1, len(P) - 1, every):
        ball(P[i] + np.array([0, -0.02, -0.055]), np.array([0.034, 0.034, 0.046]), mat_flat(cols[i % 3], emit=0.9 + 0.7 * p), seg=16)
        if i % (every * 3) == 1:
            glow(P[i] + np.array([0, -0.16, -0.06]), 1.1 * p, '#ffb866')


def glow(at, energy, col, size=0.12):
    l = bpy.data.lights.new('g', 'POINT'); l.energy = energy; l.color = tuple(rgb(col)); l.shadow_soft_size = size; o = link(bpy.data.objects.new('g', l)); o.location = tuple(at)


def room(look):
    k = LOOKS[look]; sky([(0, '#000000'), (1, '#000001')], *k['amb']); wood = mat_wood(); pale = mat_wood('#f7e3c6', '#e2c39c', along='Z'); trim = mat_flat('#fff6ea', rough=0.55)
    # walls: the back one has a window cut out of it
    wx0, wx1, wz0, wz1 = X(57), X(96), Z(50), Z(80); wall = mat_skin(rough=0.95, sss=0, bump=0.12, scale=14, sheen=0.1)

    def panel(x0, x1, z0, z1):
        n = 40; a, b = np.meshgrid(np.linspace(x0, x1, n), np.linspace(z0, z1, n)); c = mixc(k['wall'][0], k['wall'][1], np.clip(0.35 + 0.12 * b + 0.25 * (fbm(a * 1.3 + 9, b * 1.3 + 9, 3) - 0.5), 0, 1)); i = np.arange((n - 1) * n).reshape(n - 1, n)[:, :-1].ravel(); mesh_fast(np.stack([a, np.zeros_like(a), b], -1).reshape(-1, 3), np.stack([i, i + 1, i + n + 1, i + n], -1), wall, c.reshape(-1, 3))
    panel(-3, wx0, 0, 7); panel(wx1, 4, 0, 7); panel(wx0, wx1, 0, wz0); panel(wx0, wx1, wz1, 7); side = mat_flat(k['wall'][0], rough=0.95); box((-2.62, -9, 0), (-2.52, 0, 7), side, 0); box((3.3, -9, 0), (3.4, 0, 7), side, 0); box((-3, -0.05, 0), (4, 0, 0.2), trim, 0.015); box((-3, -9, -0.1), (4, 0.3, -0.001), mat_wood('#7a5238', '#5e3d2a'), 0)
    q = np.random.default_rng(2)
    for i in range(12):
        y = -0.42 * i; o = 1.6 * q.random()
        for j in range(-3, 4):
            a = -2.6 + o + j * 2.1; box((a, y - 0.41, -0.05), (a + 2.09, y - 0.006, 0.0), mat_wood(*[('#d3a071', '#a8754c'), ('#c99263', '#9c6a44'), ('#dcae80', '#b38157')][q.integers(3)], scale=1 + q.random()), 0.006)
    # window, what is outside, curtains
    fr = mat_flat('#fffaf0', rough=0.5); D = 0.09
    for lo, hi in (((wx0 - D, -0.1, wz0 - D), (wx0, 0.12, wz1 + D)), ((wx1, -0.1, wz0 - D), (wx1 + D, 0.12, wz1 + D)), ((wx0 - D, -0.1, wz1), (wx1 + D, 0.12, wz1 + D)), ((wx0 - 0.2, -0.42, wz0 - 0.1), (wx1 + 0.2, 0.12, wz0)), (((wx0 + wx1) / 2 - 0.035, -0.02, wz0), ((wx0 + wx1) / 2 + 0.035, 0.06, wz1)), ((wx0, -0.02, (wz0 + wz1) / 2 + 0.2), (wx1, 0.06, (wz0 + wz1) / 2 + 0.27))):
        box(lo, hi, fr, 0.015)
    lo, hi, land = k['view']; n = 80; a, b = np.meshgrid(np.linspace(-1, 6, n), np.linspace(-1, 7, n)); c = mixc(lo, hi, smooth(1.2, 3.8, b)); i = np.arange((n - 1) * n).reshape(n - 1, n)[:, :-1].ravel(); mesh_fast(np.stack([a, np.full_like(a, 6), b], -1).reshape(-1, 3), np.stack([i, i + 1, i + n + 1, i + n], -1), nodes('out', lambda nt: _emit(nt, k['back'])), c.reshape(-1, 3))
    for x, y, r, m in ((0.6, 5.0, 1.6, 0.8), (3.4, 5.4, 2.0, 1.0), (5.6, 4.6, 1.3, 0.7)):
        ball((x, y, -0.2), (r, 0.3, r * 0.85), mat_flat(land, rough=1, emit=0.55 * k['back'] * m), seg=48)
    T_ = tree(seed=2, cols=(land, '#c4e27a') if look == 'day' else (land, '#c9a070') if look == 'evening' else ('#26385c', '#4a6a8a'), n=2500, size=0.2)
    for x, y, z, s in ((1.05, 5.0, 1.15, 0.42), (2.45, 5.2, 1.25, 0.5), (3.2, 5.0, 1.45, 0.36)):
        put(T_, x, y, z, s, x * 90)
    if look == 'night':
        st = mat_flat('#fff3cf', emit=3)
        for _ in range(26):
            ball((0.7 + 3.4 * q.random(), 5.9, 2.0 + 3.2 * q.random()), 0.012 + 0.014 * q.random(), st, seg=8)
        ball((2.9, 5.9, 3.85), 0.24, mat_flat('#fff0d0', emit=1.5), seg=40)
    else:
        put(cloud(3, '#ffffff' if look == 'day' else '#ffc0a0', 0.8), 1.4, 5.6, 2.9, 0.5); put(cloud(5, '#ffffff' if look == 'day' else '#ffb09a', 0.8), 3.0, 5.7, 3.5, 0.42)
    for x0, x1 in ((wx0 - 0.3, wx0 + 0.1), (wx1 - 0.1, wx1 + 0.34)):
        u, v = np.meshgrid(np.linspace(0, 1, 70), np.linspace(0, 1, 40)); pinch = 1 - 0.35 * np.exp(-((v - 0.36) / 0.13) ** 2); xx = x0 + (x1 - x0) * ((u - 0.5) * pinch + 0.5); yy = -0.17 + 0.05 * np.sin(u * 26) * (0.6 + 0.4 * v); i = np.arange(39 * 70).reshape(39, 70)[:, :-1].ravel(); mesh_fast(np.stack([xx, yy, wz0 - 0.35 + (wz1 + 0.24 - wz0 + 0.35) * v], -1).reshape(-1, 3), np.stack([i, i + 1, i + 71, i + 70], -1), mat_skin(rough=0.95, sss=0.4, sheen=0.5), np.broadcast_to(rgb('#f3a08e'), (70 * 40, 3)))
    wire([(wx0 - 0.42, -0.17, wz1 + 0.22), (wx1 + 0.45, -0.17, wz1 + 0.22)], 0.022, wood, taper=False)
    # the old clock

    def clock():
        cx, cz = 0.0, Z(59.5); dark = mat_wood('#a96b45', '#744528', along='Z', rough=0.35); box((cx - 0.36, -0.5, 0), (cx + 0.36, -0.03, 0.42), dark, 0.03); box((cx - 0.28, -0.44, 0.4), (cx + 0.28, -0.03, cz - 0.34), dark, 0.02); box((cx - 0.38, -0.5, cz - 0.38), (cx + 0.38, -0.03, cz + 0.42), dark, 0.05); ball((cx, -0.26, cz + 0.42), (0.36, 0.22, 0.16), dark); ball((cx, -0.26, cz + 0.62), 0.06, mat_flat('#f3c667', rough=0.25, metal=0.8), seg=24)
        f = ball((cx, -0.5, cz), (0.3, 0.03, 0.3), mat_flat('#fff8ea', rough=0.4, emit=0.12 + 0.12 * k['lamp'])); brass = mat_flat('#e9b85c', rough=0.25, metal=0.8); wire([(cx + 0.305 * math.cos(t), -0.51, cz + 0.305 * math.sin(t)) for t in np.linspace(0, 6.3, 60)], 0.024, brass, taper=False); ink = mat_flat('#4a355a')
        for t in np.arange(5) * 2 * math.pi / 5 + math.pi / 2:
            wire([(cx + 0.21 * math.cos(t) + 0.034 * math.cos(s), -0.535, cz + 0.21 * math.sin(t) + 0.034 * math.sin(s)) for s in np.linspace(0, 6.3, 20)], 0.005, mat_flat('#c9a98a'), taper=False)
        wire([(cx, -0.545, cz), (cx + 0.02, -0.545, cz + 0.17)], 0.012, ink, taper=False); wire([(cx, -0.545, cz), (cx + 0.11, -0.545, cz - 0.03)], 0.014, ink, taper=False); ball((cx, -0.55, cz), 0.022, brass, seg=16)
        box((cx - 0.17, -0.455, 0.62), (cx + 0.17, -0.43, cz - 0.55), mat_flat('#3f2a35', rough=0.1, coat=1), 0.02); wire([(cx, -0.47, cz - 0.6), (cx + 0.03, -0.47, 0.95)], 0.01, brass, taper=False); ball((cx + 0.03, -0.48, 0.9), (0.09, 0.02, 0.09), brass, seg=32)
    put(asset(clock), X(14), 0, 0, 0.72); cx, cz = X(14), Z(59.5) * 0.72
    # shelf with books
    sx0, sx1, sz = X(29), X(50), Z(49.5); box((sx0, -0.36, sz - 0.05), (sx1, 0, sz), wood, 0.012)
    for x in (sx0 + 0.12, sx1 - 0.12):
        box((x - 0.02, -0.28, sz - 0.2), (x + 0.02, 0, sz - 0.05), wood, 0.008)
    x = sx0 + 0.05
    for w_, t_, c in ((0.055, 0.34, '#7fa9d6'), (0.075, 0.4, '#e88d7d'), (0.05, 0.31, '#f3cf7d')):
        box((x, -0.27, sz), (x + w_, -0.03, sz + t_), mat_flat(c, rough=0.7), 0.008); x += w_ + 0.006
    # plants and lights
    trailing(X(48), -0.75, Z(79.5), 0.78, 3); potted(X(103), -0.75, 0.0, 1.35, '#e8957a', 'broad', 4); potted(X(-3), -1.7, 0, 1.1, '#9fc7e0', 'grassy', 6); fairy([(256 + a * S, 462 - z * S, 22) for a, z in ((-2.5, Z(73.5)), (-1.75, Z(69)), (-0.95, Z(70.5)), (-0.2, Z(83)), (0.1, Z(84)), (1.0, Z(82.2)), (2.0, Z(84.5)), (2.6, Z(84)))], look, every=5)
    # floor lamp, rug, cushion and soft things
    n_ = 26000; r_ = np.sqrt(q.random(n_)); t_ = q.random(n_) * 6.283; rx, ry, ryc = 2.25, 1.35, -2.35; px, py = rx * r_ * np.cos(t_), ryc + ry * r_ * np.sin(t_); K = 4; s_ = np.linspace(0, 1, K); dirs = np.stack([q.normal(size=n_) * 0.5, q.normal(size=n_) * 0.5, np.ones(n_)], -1); pts = np.stack([px, py, np.full(n_, 0.0)], -1)[:, None] + dirs[:, None] * (0.075 * s_)[None, :, None]
    hc = bpy.data.hair_curves.new('rug'); hc.add_curves([K] * n_); hc.attributes['position'].data.foreach_set('vector', pts.astype(np.float32).ravel()); ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.tile(0.011 * (1 - 0.6 * s_), n_).astype(np.float32)); band = np.where((r_ > 0.8) & (r_ < 0.9), 1.0, 0.0); cc = mixc('#fff0e2', '#f3b3a6', band) * (1 + q.normal(size=(n_, 1)) * 0.05); ca = hc.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); ca.data.foreach_set('color', np.hstack([np.clip(cc, 0, 1), np.ones((n_, 1))]).astype(np.float32).ravel()); hc.materials.append(mat_fur()); link(bpy.data.objects.new('rug', hc)); lathe([(1, 0), (0, 0)], mat_flat('#e8cdb8', rough=1), 0, 0, 0.004).scale = (rx, ry, 1); bpy.data.objects[-1].location = (0, 0, 0)
    for o in [o for o in bpy.data.objects if tuple(round(v, 2) for v in o.scale) == (rx, ry, 1.0)]:
        o.location = (0, ryc, 0)
    velvet = mat_skin(rough=0.8, sss=0.1, sheen=0.9, bump=0.1, scale=60); c = (0, -2.45); n = 120; a = np.arange(n) / n * 2 * math.pi; prof = np.array([(0.0, 0.33), (0.12, 0.345), (0.45, 0.4), (0.8, 0.385), (0.98, 0.31), (1.06, 0.2), (1.0, 0.09), (0.8, 0.02), (0, 0.0)]); P = np.array([(np.interp(t, np.arange(9), prof[:, 0]), np.interp(t, np.arange(9), prof[:, 1])) for t in np.linspace(0, 8, 65)])
    from scipy.ndimage import gaussian_filter1d
    P = np.stack([gaussian_filter1d(P[:, 0], 3, mode='nearest'), gaussian_filter1d(P[:, 1], 3, mode='nearest')], -1); P[0, 0] = 0; tuck = lambda r, t: 0.022 * np.abs(np.sin(t * 7)) ** 0.5 * smooth(0.1, 0.5, r) * smooth(1.05, 0.7, r); v = np.array([(c[0] + 0.9 * r * math.cos(t), c[1] + 0.9 * r * math.sin(t) * 0.94, z - (0.022 - tuck(r, t)) * (i < 34)) for i, (r, z) in enumerate(P) for t in a]); f = np.array([(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(64) for j in range(n)]); mesh_fast(v, f, velvet, np.broadcast_to(rgb('#f08c98'), (len(v), 3))); wire([(c[0] + 0.95 * math.cos(t), c[1] + 0.893 * math.sin(t), 0.2) for t in np.linspace(0, 6.3, 120)], 0.024, mat_flat('#ffc4c4', rough=0.8), taper=False)
    pillow((X(86), -1.3, 0.55), 1.12, cloth(('#ee9b93', '#fff0e4', '#d9736f'), 7, 7), 14, -18, 7); pillow((X(103), -1.75, 0.45), 0.9, cloth(('#b7a6e6', '#efe9ff', '#8f7fd0'), 5, 5), -24, -22, -8)
    knit(1.45, -3.05, 0.85, 0.72, 0.42, '#fbe3cb', 17, -14, 1); knit(-1.62, -2.75, 0.78, 0.66, 0.36, '#a9bfe6', 15, 18, 3, 0.036)
    # a mug that is always warm, and three books
    for i, (c_, w_) in enumerate((('#8f7fd0', 0.36), ('#7fc3a5', 0.32))):
        box((-1.02 - w_ / 2, -1.42 - 0.13, 0.075 * i), (-1.02 + w_ / 2, -1.42 + 0.13, 0.075 * i + 0.07), mat_flat(c_, rough=0.7), 0.012)
    lathe([(0, 0.02), (0.08, 0), (0.1, 0.02), (0.105, 0.17), (0.092, 0.17), (0.09, 0.14), (0, 0.14)], mat_flat('#fff4e6', rough=0.25, coat=0.8), -1.02, -1.42, 0.15); wire([(-0.92 + 0.055 * math.sin(t), -1.42, 0.24 + 0.05 * math.cos(t)) for t in np.linspace(0, math.pi, 14)], 0.013, mat_flat('#fff4e6', rough=0.25), taper=False)
    p, sc = k['sun']; sun((-0.62, -0.62, -0.72) if look != 'night' else (-0.5, -0.7, -0.75), p * 1.25, sc, 2)
    l = bpy.data.lights.new('soft', 'AREA'); l.size = 3.2; l.energy = 95 if look == 'day' else 62 if look == 'evening' else 72; l.color = tuple(rgb({'day': '#ffeedd', 'evening': '#ffe2cc', 'night': '#cfc2ff'}[look])); o = link(bpy.data.objects.new('soft', l)); o.location = (-1.6, -7, 5.6); o.rotation_euler = (Vector((0, -1.5, 0.8)) - o.location).to_track_quat('-Z', 'Y').to_euler(); glow((-1.9, -0.8, 1.7), 13 * k['lamp'], '#ffb060', 0.25); glow((0.4, -1.0, 2.2), 6 * k['lamp'], '#ffb060', 0.25); return cx, cz


def _emit(nt, p):
    a = attr(nt); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = p; nt.links.new(a.outputs['Color'], e.inputs[0]); return e.outputs[0]


for name in ids:
    t = time.time(); reset(); kit.HAZE = None; cx, cz = room(name); cam = camera((0, -9.5, 4.0), (0, 0, 4.0), lens=36 / (WZ / 9.5), shift=(Z0 + WZ / 2 - 4.0) / WZ, res=(360, 640) if draft else (900, 1600), samples=16 if draft else 44); bpy.context.scene.cycles.max_bounces = 7
    bpy.context.view_layer.update(); at = lambda *p: tuple(round(v, 1) for v in ((lambda q: (q.x * 100, q.y * 100))(world_to_camera_view(bpy.context.scene, cam, Vector(p))))); print('AT', json.dumps({'clock face': at(cx, -0.36, cz), 'clock foot': at(cx, -0.36, 0), 'cushion top': at(0, -2.45, 0.33), 'shelf': at(X(42), -0.2, Z(49.5)), 'sill left': at(X(66), -0.25, Z(50)), 'sill right': at(X(88), -0.25, Z(50)), 'wall floor': at(X(33), -0.5, 0)}))
    bpy.context.scene.render.filepath = str(out / f'{name}.png'); bpy.ops.render.render(write_still=True); finish(out / f'{name}.png', out / f'cozy-room-{name}.webp', 0.35, 82); print('DONE', name, round(time.time() - t, 1), flush=True)
