"""Things that stand in landscapes. Everything is modelled at the origin with its feet at z = 0."""
import kit
from kit import *

G = 512 - 50  # sheet y of the ground
q0 = np.random.default_rng(3)


def noise(x, y, seed=0):
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64); xf, yf = x - xi, y - yi; u, v = xf * xf * (3 - 2 * xf), yf * yf * (3 - 2 * yf)
    h = lambda a, b: np.mod(np.sin((a * 127.1 + b * 311.7 + seed * 74.7)) * 43758.5453, 1.0)
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v


def fbm(x, y, n=4, seed=0, ridge=False):
    s, a, t = 0.0, 0.5, 0.0
    for i in range(n):
        k = noise(x * 2 ** i, y * 2 ** i, seed + i); k = 1 - np.abs(k * 2 - 1) if ridge else k; s = s + a * k; t += a; a *= 0.5
    return s / t


def mixc(a, b, m):
    a, b = (rgb(c) if isinstance(c, str) else c for c in (a, b)); return a + (b - a) * np.asarray(m)[..., None]


def terrain(h, colour, x, y, nx, ny, mat=None):
    """h(x, y) gives height, colour(x, y, z, steep) gives linear colour"""
    X, Y = np.meshgrid(np.linspace(*x, nx), np.linspace(*y, ny)); Z = h(X, Y); gy, gx = np.gradient(Z, Y[1, 0] - Y[0, 0], X[0, 1] - X[0, 0])
    i = np.arange((ny - 1) * nx).reshape(ny - 1, nx)[:, :-1].ravel()
    return mesh_fast(np.stack([X, Y, Z], -1).reshape(-1, 3), np.stack([i, i + 1, i + nx + 1, i + nx], -1), mat or mat_skin(rough=0.85, sss=0, sheen=0.1, bump=0.35, scale=3), colour(X, Y, Z, np.hypot(gx, gy)).reshape(-1, 3))


def mesh_fast(v, f, mat, col, smooth_shade=True):
    me = bpy.data.meshes.new('m'); k = f.shape[1]; me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(len(f), dtype=np.int32) * k); me.update(calc_edges=True); me.validate()
    a = me.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.hstack([col, np.ones((len(col), 1))]).astype(np.float32).ravel())
    if smooth_shade:
        me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    me.materials.append(mat); return link(bpy.data.objects.new('m', me))


def mat_leaf():
    def build(nt):
        a = attr(nt); d = pbsdf(nt, Roughness=0.55, Specular_IOR_Level=0.35); t = nt.nodes.new('ShaderNodeBsdfTranslucent'); m = nt.nodes.new('ShaderNodeMixShader'); m.inputs[0].default_value = 0.35
        nt.links.new(a.outputs['Color'], d.inputs['Base Color']); nt.links.new(a.outputs['Color'], t.inputs['Color']); nt.links.new(d.outputs[0], m.inputs[1]); nt.links.new(t.outputs[0], m.inputs[2]); return m.outputs[0]
    return nodes('leafy', build)


def leaves(p, n, col, size, seed=0, droop=0.3, long=1.0, out=0.55):
    """thousands of little folded leaves at points p facing roughly n"""
    q = np.random.default_rng(seed); m = len(p); d = n * out + q.normal(size=(m, 3)) * 0.55 + np.array([0, 0, -droop]); d /= np.linalg.norm(d, axis=1, keepdims=True)
    s = np.cross(d, n + q.normal(size=(m, 3)) * 0.4); s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-6); u = np.cross(s, d); L = size * (0.65 + 0.7 * q.random((m, 1))); w = L * 0.34 / long ** 0.5; L = L * long
    v = np.stack([p, p + d * L * 0.45 + s * w + u * w * 0.35, p + d * L, p + d * L * 0.45 - s * w + u * w * 0.35], 1).reshape(-1, 3); i = np.arange(m) * 4; f = np.concatenate([np.stack([i, i + 1, i + 2], -1), np.stack([i, i + 2, i + 3], -1)])
    return mesh_fast(v, f, mat_leaf(), np.repeat(np.clip(col, 0, 1), 4, 0), False)


def on_blob(b, m, seed=0):
    q = np.random.default_rng(seed); a, bb, c = (b.v[b.f[:, i]] for i in range(3)); area = np.linalg.norm(np.cross(bb - a, c - a), axis=1); t = q.choice(len(b.f), m, p=area / area.sum()); r1, r2 = np.sqrt(q.random(m)), q.random(m)
    p = a[t] * (1 - r1)[:, None] + bb[t] * (r1 * (1 - r2))[:, None] + c[t] * (r1 * r2)[:, None]; return p, b.normal(p)


def asset(build):
    """build once, place many times with put()"""
    before = set(bpy.data.objects); build(); c = bpy.data.collections.new('asset')
    for o in [o for o in bpy.data.objects if o not in before]:
        for u in list(o.users_collection):
            u.objects.unlink(o)
        c.objects.link(o)
    return c


def put(c, x, y, z=0.0, s=1.0, turn=0.0, tilt=0.0):
    e = bpy.data.objects.new('i', None); e.instance_type = 'COLLECTION'; e.instance_collection = c; e.location = (x, y, z); e.scale = tuple(np.broadcast_to(s, 3)); e.rotation_euler = (0, math.radians(tilt), math.radians(turn)); return link(e)


# ---- plants
def tree(cols=('#3f8f46', '#8ccf5a'), trunk='#8a5b3c', seed=0, n=7000, size=0.12, fruit=None):
    def build():
        q = np.random.default_rng(seed); add_blob(Blob([tube([(256, G + 6, 0), (252, 380, 0), (258, 300, 0)], [19, 13, 9], trunk), tube([(254, 350, 0), (300, 280, 0)], [9, 5], trunk), tube([(254, 360, 0), (214, 290, 0)], [9, 5], trunk)]), mat_skin(rough=0.8, bump=0.6))
        b = Blob([ell(256, 200, 0, 88, 78, 84, cols[0])] + [ell(256 + math.cos(a) * 74 * (0.8 + q.random() * 0.4), 214 + math.sin(a * 2 + seed) * 34 - 22 * q.random(), math.sin(a) * 62, 52, 48, 50, cols[0], k=10) for a in np.arange(6) * 1.047 + seed], res=0.04)
        add_blob(b, tone=0.55); p, nn = on_blob(b, n, seed); light = np.clip(0.5 + 0.35 * nn[:, 2] - 0.3 * nn[:, 0] + q.normal(size=n) * 0.2, 0, 1); leaves(p, nn, mixc(cols[0], cols[1], light), size, seed)
        if fruit:
            pp, _ = on_blob(b, 22, seed + 1)
            for o in pp:
                ball(o * np.array([1.05, 1.05, 1]), 0.045, mat_flat(fruit, rough=0.3), seg=16)
    return asset(build)


def pine(cols=('#2f6f55', '#74b98a'), snow=0.0, trunk='#7a4f3a', seed=0, n=7500):
    def build():
        q = np.random.default_rng(seed); add_blob(Blob([tube([(256, G + 6, 0), (256, 380, 0)], [15, 11], trunk)]), mat_skin(rough=0.8)); P, N, TT = [], [], []
        for k in range(5):
            z0, r = 0.34 + k * 0.33, 0.62 * (1 - k * 0.17); m = int(n * (1 - k * 0.17) / 3.3); t = q.random(m) ** 0.6; a = q.random(m) * 6.283; TT.append(t); P.append(np.stack([np.cos(a) * r * t, np.sin(a) * r * t, z0 + (1 - t) * 0.5 - 0.05 * t], -1)); N.append(np.stack([np.cos(a) * 0.9, np.sin(a) * 0.9, np.full(m, 0.25)], -1))
            c = rgb(cols[0]) * 0.5; bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r * 0.92, depth=0.5, location=(0, 0, z0 + 0.2)); bpy.context.object.data.materials.append(nodes('dark', lambda nt: pbsdf(nt, Base_Color=(*c, 1), Roughness=0.9).outputs[0]))
        P, N = np.vstack(P), np.vstack(N); m = len(P); Tt = np.concatenate(TT); col = mixc(cols[0], cols[1], np.clip(q.random(m) * 0.7 + 0.3 * (P[:, 0] < 0), 0, 1))
        if snow:
            col = mixc(col, rgb('#f6f4ff'), np.clip((Tt > 0.62 - snow * 0.4) * (0.5 + 0.6 * q.random(m)), 0, 1))
        leaves(P, N, col, 0.12, seed, droop=0.5, long=1.4)
    return asset(build)


def bush(cols=('#3f8f46', '#9ad25f'), seed=0, bloom=None, n=2600):
    def build():
        q = np.random.default_rng(seed); b = Blob([ell(256 + (i - 1.5) * 44, G - 24 - 14 * (i % 2), (i % 2) * 22, 42, 40, 40, cols[0]) for i in range(4)], res=0.04); add_blob(b, tone=0.55); p, nn = on_blob(b, n, seed)
        leaves(p, nn, mixc(cols[0], cols[1], np.clip(0.5 + 0.35 * nn[:, 2] + q.normal(size=n) * 0.22, 0, 1)), 0.1, seed)
        if bloom:
            pp, m = on_blob(b, 60, seed + 2)
            for o, k in zip(pp, m):
                if k[1] < 0.2 and k[2] > -0.2:
                    s = kit.S; flower(256 + o[0] * s, 462 - o[2] * s, -o[1] * s + 8, 13, bloom, face_out=tuple(k + np.array([0, -0.6, 0.3])))
    return asset(build)


def bloom(col, mid='#ffc94d', h=70, r=20, petals=5, seed=0, col2=None, stem='#5da24a'):
    def build():
        wire([W(256, G + 4), W(256 + 4, G - h * 0.5), W(256, G - h)], 2.6 / S, mat_flat(stem), taper=False); flower(256, G - h, 3, r, col, mid, petals, (0.1, -1, 0.75), col2, seed)
        for s in (-1, 1):
            leaf(256, G - h * 0.25, 0, h * 0.5, h * 0.12, s * 48, stem, col2='#8fcf62', vein=False)
    return asset(build)


def sunflower():
    def build():
        wire([W(256, G + 4), W(262, G - 120), W(254, G - 232)], 5 / S, mat_flat('#5a9a45'), taper=False)
        for ring, r in ((0, 62), (13, 52)):
            for i in range(14):
                o = leaf(256, 462, 0, r, 13, i * 360 / 14 + ring, '#f59d1e', bend=-0.12, col2='#ffd84a', vein=False); o.rotation_euler = (math.radians(24), 0, 0); o.location = W(254, G - 236, 6 + ring * 0.3)
        o = ball(W(254, G - 236, 10), np.array([27, 9, 27]) / S, mat_flat('#6b3f22', rough=0.9)); o.rotation_euler[0] = math.radians(24)
        for s, y in ((-1, 90), (1, 130), (-1, 165)):
            leaf(258, G - y, 0, 74, 24, s * 62, '#4d9440', bend=0.4, col2='#8ccf5a')
    return asset(build)


def grass(h, xr, yr, count, cols, length=0.2, seed=0, keep=None, thick=0.008, sway=0.35):
    q = np.random.default_rng(seed); y = yr[0] + (yr[1] - yr[0]) * q.random(count) ** 1.6; x = (q.random(count) - 0.5) * 2 * np.interp(y, yr, xr)
    if keep is not None:
        k = q.random(count) < keep(x, y); x, y = x[k], y[k]
    m = len(x); K = 4; s = np.linspace(0, 1, K); L = length * (0.5 + 0.9 * q.random(m)) * (0.6 + 0.8 * noise(x * 1.7, y * 1.7, 9)); d = np.stack([q.normal(size=m) * sway + 0.12, q.normal(size=m) * sway, np.ones(m)], -1); p = np.stack([x, y, h(x, y) - 0.01], -1)
    pts = p[:, None] + d[:, None] * (L[:, None] * s)[..., None]; bend = np.stack([q.normal(size=m) * 0.5, q.normal(size=m) * 0.5, -0.25 * np.ones(m)], -1); pts += bend[:, None] * (L[:, None] * s ** 2)[..., None]
    hc = bpy.data.hair_curves.new('grass'); hc.add_curves([K] * m); hc.attributes['position'].data.foreach_set('vector', pts.astype(np.float32).ravel()); ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.tile(thick * (1 - 0.85 * s), m).astype(np.float32))
    c = mixc(cols[0], cols[1], np.clip(noise(x * 0.8, y * 0.8, 4) * 0.9 + q.normal(size=m) * 0.18, 0, 1)); ca = hc.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); ca.data.foreach_set('color', np.hstack([np.clip(c, 0, 1), np.ones((m, 1))]).astype(np.float32).ravel()); hc.materials.append(mat_fur()); return link(bpy.data.objects.new('grass', hc))


def mushroom(cap='#e8584e', dots='#fff3e2', stem='#f6e6d2', w=1.0, glow=0.0):
    def build():
        s = Blob([tube([(256, G + 8, 0), (252, G - 60, 0), (256, G - 122, 0)], [25, 18, 16], stem), ell(256, G + 2, 0, 32, 14, 32, stem)], [spot(256, G, 50, 26, '#c8b8a0')], res=0.03); add_blob(s, mat_skin(sss=0.3, glow=glow * 0.4))
        c = Blob([ell(256, G - 128, 0, 84 * w, 50, 84 * w, cap), ell(256, G - 160, 0, 44 * w, 34, 44 * w, cap)], [spot(256 + x * w, G - y, r, r * 0.9, dots, soft=0.15) for x, y, r in ((-46, 138, 15), (4, 152, 18), (48, 136, 13), (-14, 184, 11), (26, 180, 9), (-74, 124, 7), (76, 126, 6), (-22, 126, 7))], res=0.03)
        v, f = c.v, c.f; under = v[:, 2] < (462 - (G - 118)) / S; v[under, 2] = (462 - (G - 118)) / S + (v[under, 2] - (462 - (G - 118)) / S) * 0.12; add_blob(c, mat_skin(rough=0.35, coat=0.5, glow=glow))
    return asset(build)


def rock(col='#9a8a92', col2='#cfc2c4', seed=0, moss=None, flat=0.7):
    def build():
        b = Blob([ell(256, G - 30, 0, 66, 56 * flat, 54, col, tilt=seed * 23 % 40 - 20), ell(256 + 34, G - 14, 16, 42, 36 * flat, 40, col)], res=0.03); n = b.normal(b.v); a = fbm(b.v[:, 0] * 3 + 9 + seed, b.v[:, 2] * 3 + b.v[:, 1] * 2.3 + 7, 4, seed, True); b.v += n * ((a - 0.5) * 0.17)[:, None]
        c = mixc(col, col2, np.clip(n[:, 2] * 0.5 + a * 0.7, 0, 1))
        if moss:
            c = mixc(c, rgb(moss), smooth(0.45, 0.8, n[:, 2] + (a - 0.5)))
        mesh(b.v, b.f, mat_skin(rough=0.85, sss=0, bump=0.5, scale=9), c)
    return asset(build)


def cloud(seed=0, col='#ffffff', glow=0.35):
    def build():
        q = np.random.default_rng(seed); b = Blob([ell(256 + (i - 3) * 50 + q.normal() * 8, G - 40 - (1 - abs(i - 3) / 3.4) * 46 * (0.7 + 0.6 * q.random()), q.normal() * 12, 48, 34 + 22 * (1 - abs(i - 3) / 3), 38, col, k=9) for i in range(7)] + [ell(256, G - 22, 0, 175, 24, 40, col, k=20)], res=0.04); n = b.normal(b.v); b.v += n * ((fbm(b.v[:, 0] * 4 + 20, b.v[:, 2] * 4 + 20, 3, seed) - 0.5) * 0.16)[:, None]; add_blob(b, mat_skin(rough=1, sss=0.6, sheen=0, glow=glow))
    return asset(build)


# ---- old things, one for each age
def box(lo, hi, mat, bevel=0.02):
    lo, hi = np.array(lo, float), np.array(hi, float); bpy.ops.mesh.primitive_cube_add(size=1, location=tuple((lo + hi) / 2)); o = bpy.context.object; o.scale = tuple(hi - lo); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 3
    o.data.materials.append(mat); return o


def lathe(profile, mat, x=0, y=0, z=0, seg=48, col=None):
    P = np.array(profile, float); a = np.arange(seg) / seg * 2 * math.pi; v = np.stack([np.outer(P[:, 0], np.cos(a)) + x, np.outer(P[:, 0], np.sin(a)) + y, np.repeat(P[:, 1:2], seg, 1) + z], -1).reshape(-1, 3); n = len(P)
    f = np.array([(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)]); return mesh_fast(v, f, mat, np.repeat(np.array([rgb(c) for c in col]) if col else np.ones((n, 3)), seg, 0))


def windmill():
    def build():
        lathe([(0.5, 0), (0.47, 0.3), (0.36, 1.4), (0.34, 1.42), (0, 1.42)], mat_skin(rough=0.8, sss=0, bump=0.3), col=['#e9d8bd', '#fdf3e0', '#fffaf0', '#ffffff', '#ffffff']); lathe([(0.44, 1.4), (0.36, 1.62), (0.2, 1.84), (0, 1.94)], mat_flat('#d9604f', rough=0.6)); wood = mat_flat('#8a5b3c', rough=0.7); sail = mat_flat('#fff4df', rough=0.8)
        box((-0.13, -0.5, 0), (0.13, -0.36, 0.42), wood); box((-0.08, -0.45, 0.8), (0.08, -0.33, 1.0), mat_flat('#ffd98a', emit=0.6)); c = np.array([0, -0.55, 1.5]); ball(c, 0.07, wood, seg=20)
        for k in range(4):
            a = k * math.pi / 2 + 0.42; d, e = np.array([math.cos(a), 0, math.sin(a)]), np.array([-math.sin(a), 0, math.cos(a)]); wire([c, c + d * 1.15], 0.022, wood, taper=False)
            mesh(np.array([c + d * 0.25 + e * 0.02, c + d * 1.12 + e * 0.02, c + d * 1.12 + e * 0.27, c + d * 0.25 + e * 0.2]), [(0, 1, 2, 3)], sail)
            for t in np.linspace(0.3, 1.1, 6):
                wire([c + d * t, c + d * t + e * 0.25 + np.array([0, -0.01, 0])], 0.009, wood, taper=False)
    return asset(build)


def kiln():
    def build():
        lathe([(0.5, 0), (0.56, 0.3), (0.52, 0.7), (0.34, 1.05), (0.2, 1.4), (0.21, 1.6), (0.24, 1.62), (0.24, 1.7), (0.16, 1.7), (0.15, 1.5)], nodes('brick', _brick)); glow = mat_flat('#ff8418', emit=0.7)
        pts = [np.array([math.sin(a) * 0.19, -0.545, 0.2 + max(math.cos(a), -0.6) * 0.2]) for a in np.linspace(0, 2 * math.pi, 28)]; mesh(np.array(pts), [list(range(28))], glow); wire([p + np.array([0, -0.02, 0]) for p in pts], 0.03, mat_flat('#7d4a38', rough=0.9), taper=False)
        l = bpy.data.lights.new('k', 'POINT'); l.energy = 14; l.color = (1, 0.45, 0.12); l.shadow_soft_size = 0.2; o = link(bpy.data.objects.new('k', l)); o.location = (0, -0.95, 0.35)
    return asset(build)


def _brick(nt):
    b = pbsdf(nt, Roughness=0.85); t = nt.nodes.new('ShaderNodeTexBrick'); c = nt.nodes.new('ShaderNodeTexCoord'); m = nt.nodes.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = (math.pi / 2, 0, 0)
    for i, k in ((1, '#d98a66'), (2, '#b9644a'), (3, '#8b5344')):
        t.inputs[i].default_value = (*rgb(k), 1)
    t.inputs['Scale'].default_value = 5; nt.links.new(c.outputs['Object'], m.inputs[0]); nt.links.new(m.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], b.inputs['Base Color']); return b.outputs[0]


def lantern_post(light=30.0):
    def build():
        iron = mat_flat('#3d3552', rough=0.35, metal=0.6); wire([(0, 0, 0), (0, 0, 1.0), (0, 0, 1.9)], 0.04, iron, taper=False); lathe([(0.2, 0), (0.19, 0.06), (0.09, 0.14), (0.05, 0.3)], iron)
        wire([(0.0 + 0.36 * math.sin(a), 0, 1.9 + 0.2 * (1 - math.cos(a)) * 0.9) for a in np.linspace(0, 2.6, 16)], 0.03, iron, taper=False); x = 0.19; _lamp(x + 0.0, 1.82, 1.0, iron, light)
    return asset(build)


def _lamp(x, z, s, iron, light):
    lathe([(0, 0), (0.1 * s, 0), (0.13 * s, 0.03 * s), (0.13 * s, 0.05 * s)], iron, x, 0, z - 0.36 * s); lathe([(0.19 * s, 0), (0.17 * s, 0.04 * s), (0.05 * s, 0.13 * s), (0, 0.15 * s)], iron, x, 0, z - 0.03 * s)
    ball((x, 0, z - 0.17 * s), np.array([0.11, 0.11, 0.14]) * s, mat_flat('#ffb04a', emit=1.7), seg=24)
    for a in np.arange(4) * math.pi / 2 + 0.6:
        wire([(x + 0.13 * s * math.cos(a), 0.13 * s * math.sin(a), z - 0.32 * s), (x + 0.16 * s * math.cos(a), 0.16 * s * math.sin(a), z - 0.02 * s)], 0.008 * s, iron, taper=False)
    if light:
        l = bpy.data.lights.new('l', 'POINT'); l.energy = light; l.color = (1, 0.62, 0.25); l.shadow_soft_size = 0.16; o = link(bpy.data.objects.new('l', l)); o.location = (x, -0.25, z - 0.17 * s)


def hanging_lamp(cord=2.0, light=20.0):
    def build():
        iron = mat_flat('#3d3552', rough=0.35, metal=0.6); wire([(0, 0, 0), (0, 0, cord)], 0.012, iron, taper=False); _lamp(0, 0.12, 1.1, iron, light)
    return asset(build)


def ship():
    def build():
        wood, dark, sail = mat_flat('#b9774a', rough=0.6), mat_flat('#7a4a34', rough=0.6), mat_flat('#fff6e6', rough=0.85); n, m = 25, 13; v = []
        for i in range(n):
            t = i / (n - 1) * 2 - 1; w = 0.3 * (1 - abs(t) ** 2.6) + 0.015; top = 0.34 + 0.24 * t * t * (1.25 if t > 0 else 1)
            for j in range(m):
                a = (j / (m - 1) - 0.5) * math.pi; v.append((t * 1.05 + 0.1 * t * math.cos(a) * -1, math.sin(a) * w, top - math.cos(a) ** 0.8 * (top + 0.05)))
        f = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n - 1) for j in range(m - 1)] + [tuple(range(0, m)), tuple(range((n - 1) * m, n * m))]; mesh(np.array(v), f, wood)
        for z in (0, 6, 12):
            for e in (0, m - 1):
                if z == 0:
                    wire([np.array(v[i * m + e]) for i in range(n)], 0.022, dark, taper=False)
        mesh(np.array([(np.array(v[i * m + e]) - np.array([0, 0, 0.05])) for i in range(n) for e in (0, m - 1)]), [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n - 1)], dark)
        for x, h, k in ((-0.42, 1.35, 0.8), (0.18, 1.7, 1.0), (0.66, 1.2, 0.65)):
            wire([(x, 0, 0.2), (x, 0, h + 0.2)], 0.022, dark, taper=False)
            for z0, z1, w in ((0.55, 1.05, 0.34), (1.1, 1.5, 0.26)):
                z0, z1, w = z0 * k + 0.08, z1 * k + 0.08, w * k; g = [(x + (u * w), -0.05 - 0.13 * math.cos(u * 1.4) * math.sin(t * math.pi) - 0.02, z0 + (z1 - z0) * t) for t in np.linspace(0, 1, 9) for u in np.linspace(-1, 1, 9)]
                mesh(np.array(g), [(i * 9 + j, i * 9 + j + 1, i * 9 + j + 10, i * 9 + j + 9) for i in range(8) for j in range(8)], sail)
            mesh(np.array([(x, 0, h + 0.2), (x + 0.2, 0, h + 0.14), (x, 0, h + 0.07)]), [(0, 1, 2)], mat_flat('#ff7a68'))
        wire([(1.0, 0, 0.6), (1.45, 0, 0.82)], 0.02, dark, taper=False)
        for x in (-0.6, -0.25, 0.1, 0.45):
            ball((x, -0.285 * (1 - abs(x) ** 2.6), 0.24), (0.045, 0.02, 0.045), mat_flat('#ffd98a', emit=1.2), seg=16)
    return asset(build)


def observatory():
    def build():
        stone = mat_skin(rough=0.85, sss=0, bump=0.35); lathe([(0.55, 0), (0.53, 0.1), (0.5, 0.12), (0.48, 0.75), (0.54, 0.78), (0.54, 0.86), (0, 0.86)], stone, col=['#cdbfe6', '#e6dcf5', '#efe8fa', '#f8f3ff', '#d9cdee', '#efe8fa', '#ffffff']); lathe([(0.48 * math.cos(a), 0.86 + 0.48 * math.sin(a)) for a in np.linspace(0, math.pi / 2, 16)], mat_flat('#8f7fd0', rough=0.3, metal=0.3, coat=0.6))
        box((-0.07, -0.52, 0.95), (0.07, 0.05, 1.36), mat_flat('#33295a')); wire([(0, -0.3, 1.1), (0.08, -0.95, 1.5)], 0.07, mat_flat('#f3c667', rough=0.25, metal=0.8), taper=False); box((-0.1, -0.56, 0), (0.1, -0.45, 0.36), mat_flat('#7a5aa8'))
        for x in (-0.3, 0.3):
            ball((x, -0.4, 0.46), (0.07, 0.05, 0.09), mat_flat('#ffd98a', emit=3), seg=16)
    return asset(build)


def cottage(roof='#e0705f'):
    def build():
        wall, wood = mat_skin(rough=0.85, sss=0, bump=0.25), mat_flat('#8a5b3c', rough=0.7); b = box((-0.5, -0.36, 0), (0.5, 0.36, 0.55), mat_flat('#fff3df', rough=0.85)); r = mat_flat(roof, rough=0.75)
        for s in (-1, 1):
            mesh(np.array([(-0.6, s * 0.48, 0.47), (0.6, s * 0.48, 0.47), (0.6, 0, 1.0), (-0.6, 0, 1.0), (-0.6, s * 0.48, 0.41), (0.6, s * 0.48, 0.41), (0.6, 0, 0.92), (-0.6, 0, 0.92)]), [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (0, 3, 7, 4), (1, 2, 6, 5)], r, smooth_shade=False)
        for s in (-0.5, 0.5):
            mesh(np.array([(s, -0.36, 0.5), (s, 0.36, 0.5), (s, 0, 0.93)]), [(0, 1, 2)], mat_flat('#fff3df', rough=0.85))
        box((-0.1, -0.4, 0), (0.1, -0.34, 0.34), wood); box((0.24, -0.4, 0.2), (0.4, -0.35, 0.38), mat_flat('#ffdc8f', emit=1.5)); box((-0.4, -0.4, 0.2), (-0.24, -0.35, 0.38), mat_flat('#ffdc8f', emit=1.5)); box((0.25, 0.05, 0.7), (0.38, 0.18, 1.15), mat_flat('#c98a6c'))
    return asset(build)


def crystal(cols=('#8fe0ff', '#b9a2ff'), seed=0):
    def build():
        q = np.random.default_rng(seed); m = [mat_flat(c, rough=0.12, coat=1, sss=0.3, emit=0.25) for c in cols]
        for i in range(6):
            h, r = 0.35 + 0.55 * q.random(), 0.07 + 0.06 * q.random(); bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r * 0.8, radius2=r, depth=h, location=(0, 0, h / 2)); a = bpy.context.object; bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=r, depth=r * 2.4, location=(0, 0, h + r * 1.2)); b = bpy.context.object
            for o in (a, b):
                o.data.materials.append(m[i % 2])
                for v in o.data.vertices:
                    v.co.z += o.location.z
                o.location = ((i - 2.5) * 0.11, q.normal() * 0.09, -0.03); o.rotation_euler = (q.normal() * 0.15, (i - 2.5) * 0.17, 0)
    return asset(build)


# ---- sky, sun and camera
def sky(stops, ambient='#ffffff', power=0.8, top=None):
    """stops: (height on screen from 0 to 1, colour). Seen by the camera only; `ambient` lights the scene."""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); L = nt.links.new; out = nt.nodes.new('ShaderNodeOutputWorld'); tc = nt.nodes.new('ShaderNodeTexCoord'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB'); L(tc.outputs['Window'], s.inputs[0]); L(s.outputs[1], r.inputs[0]); e = r.color_ramp.elements
    for i, (p, c) in enumerate(stops):
        k = e[i] if i < 2 else e.new(p); k.position = p; k.color = (*rgb(c), 1)
    a, b, m, lp = nt.nodes.new('ShaderNodeBackground'), nt.nodes.new('ShaderNodeBackground'), nt.nodes.new('ShaderNodeMixShader'), nt.nodes.new('ShaderNodeLightPath'); a.inputs[0].default_value = (*rgb(ambient), 1); a.inputs[1].default_value = power; L(r.outputs[0], b.inputs[0]); L(lp.outputs['Is Camera Ray'], m.inputs[0]); L(a.outputs[0], m.inputs[1]); L(b.outputs[0], m.inputs[2]); L(m.outputs[0], out.inputs[0])


def sun(direction, power, col, soft=4):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.color = tuple(rgb(col)); l.angle = math.radians(soft); o = link(bpy.data.objects.new('sun', l)); o.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()


def camera(loc, look, lens=40, shift=0.0, res=(900, 1600), samples=48):
    sc = bpy.context.scene; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); link(cam); sc.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.data.lens = lens; cam.data.shift_y = shift; cam.data.clip_end = 500; cam.location = loc; cam.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = samples; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.04; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 5; cy.transparent_max_bounces = 8; cy.sample_clamp_indirect = 4; cy.caustics_reflective = cy.caustics_refractive = False
    sc.render.resolution_x, sc.render.resolution_y = res; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'; return cam


def water(z, x, y, deep='#1f8fc4', shallow='#7fe0dc', scale=2.2, shore=None):
    """a rippled, glossy sheet. shore(x, y) from 0 (deep) to 1 (shallow) paints it"""
    X, Y = np.meshgrid(np.linspace(*x, 160), np.linspace(*y, 160)); t = shore(X, Y) if shore else np.zeros_like(X); i = np.arange(159 * 160).reshape(159, 160)[:, :-1].ravel(); c = mixc(deep, shallow, np.clip(t, 0, 1)); c = mixc(c, rgb('#ffffff'), smooth(0.9, 1.0, t + 0.08 * fbm(X * 4, Y * 4, 3)))

    def build(nt):
        b = pbsdf(nt, Roughness=0.08, Specular_IOR_Level=0.5, Subsurface_Weight=0.15); a = attr(nt); nt.links.new(a.outputs['Color'], b.inputs['Base Color']); n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 3; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 2.4, 1); u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = 0.35; u.inputs['Distance'].default_value = 0.12
        nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], n.inputs[0]); nt.links.new(n.outputs[0], u.inputs['Height']); nt.links.new(u.outputs[0], b.inputs['Normal']); return b.outputs[0]
    return mesh_fast(np.stack([X, Y, np.full_like(X, z)], -1).reshape(-1, 3), np.stack([i, i + 1, i + 161, i + 160], -1), nodes('water', build), c.reshape(-1, 3))
