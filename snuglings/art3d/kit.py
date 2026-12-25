"""A small sculpting kit for Blender. Creatures are soft unions of simple shapes, laid out on a
512 by 512 sheet: (x, y) in sheet pixels, depth d in the same units towards the viewer."""
import colorsys
import math
import bpy
import numpy as np
from mathutils import Vector
from skimage import measure

S = 200.0  # sheet pixels per Blender unit
ZOOM = 1.07  # headroom for antlers, ears and flames


TONE = 1.0  # above 1 deepens every colour; white stays white


SHIFT = None  # (hue turn in degrees, saturation, value, tint, how much tint): repaints a whole creature


def rgb(h):
    """hex to linear light"""
    h = h.lstrip('#')
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    if SHIFT:
        turn, sat, val, tint, much = SHIFT; u = colorsys.rgb_to_hsv(*c); c = np.array(colorsys.hsv_to_rgb((u[0] + turn / 360) % 1, min(u[1] * sat, 1), min(u[2] * val, 1)))
        c = c * (1 - much + much * np.array([int(tint[i:i + 2], 16) / 255 for i in (1, 3, 5)]))
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4) ** TONE


def W(x, y, d=0.0):
    return np.array([(x - 256) / S, -d / S, (462 - y) / S])


def smooth(a, b, t):
    t = np.clip((t - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def rot(deg):
    """rz tilts on the sheet (clockwise), rx nods, ry turns"""
    a, b, c = (math.radians(v) for v in deg)
    X = np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]])
    Y = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
    Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return Y @ X @ Z


# ---- shapes: each returns (distance function, colour, blend radius, fur multiplier)
def ell(x, y, d, rx, ry, rd, col, tilt=0, nod=0, turn=0, k=16, fur=1.0):
    c = W(x, y, d); r = np.array([rx, rd, ry]) / S; M = rot((tilt, nod, turn))

    def f(p):
        q = (p - c) @ M
        k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
        return np.where(k1 < 1e-9, -r.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-9))
    return (f, rgb(col), k / S, fur, (c - r.max(), c + r.max()))


def tube(pts, radii, col, k=14, fur=1.0):
    P = [W(*q) for q in pts]; R = [r / S for r in radii]

    def f(p):
        best = None
        for i in range(len(P) - 1):
            a, b = P[i], P[i + 1]; ab = b - a
            t = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-9), 0, 1)
            dist = np.linalg.norm(p - (a + t[..., None] * ab), axis=-1) - (R[i] + (R[i + 1] - R[i]) * t)
            best = dist if best is None else smin(best, dist, 0.02)[0]
        return best
    m = max(R); A = np.array(P)
    return (f, rgb(col), k / S, fur, (A.min(0) - m, A.max(0) + m))


def curve(pts, n=14):
    """Catmull-Rom through sheet points"""
    P = np.array([list(p) + [0] * (3 - len(p)) for p in pts], float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = P[i - 1:i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (a - b) / k, 0, 1)  # 1 -> b wins
    return a * (1 - h) + b * h - k * h * (1 - h), h


def spot(x, y, rx, ry, col, d=None, soft=0.35, front=True, tilt=0, a=1.0):
    """paint: a soft-edged patch seen from the front, the back, or with front=None all the way round"""
    return (x, y, rx, ry, rgb(col), soft, front, tilt, a)


class Blob:
    """one fused, painted, optionally furry volume"""

    def __init__(self, parts, paint=(), res=0.022):
        self.parts, self.paint = parts, paint
        lo = np.min([p[4][0] for p in parts], 0) - 0.09; hi = np.max([p[4][1] for p in parts], 0) + 0.09
        n = np.ceil((hi - lo) / res).astype(int) + 1
        ax = [lo[i] + np.arange(n[i]) * res for i in range(3)]
        grid = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype(np.float32)
        v, f, _, _ = measure.marching_cubes(self.sdf(grid), 0, spacing=(res,) * 3)
        self.v = v + lo; self.f = f[:, ::-1]

    def sdf(self, p):
        return self.eval(p)[0]

    def eval(self, p):
        d = None
        for f, col, k, fur, _ in self.parts:
            e = f(p)
            if d is None:
                d, c, w = e, np.broadcast_to(col, p.shape).copy(), np.full(p.shape[:-1], fur)
            else:
                d, h = smin(d, e, k); c = c * (1 - h[..., None]) + col * h[..., None]; w = w * (1 - h) + fur * h
        return d, c, w

    def colour(self, p, n):
        _, c, w = self.eval(p)
        sx = p[:, 0] * S + 256; sy = 462 - p[:, 2] * S
        for x, y, rx, ry, col, soft, front, tilt, a in self.paint:
            t = math.radians(tilt); dx, dy = sx - x, sy - y
            u = (dx * math.cos(t) + dy * math.sin(t)) / rx; v = (-dx * math.sin(t) + dy * math.cos(t)) / ry
            m = (1 - smooth(1 - soft, 1 + soft, np.sqrt(u * u + v * v))) * a
            if front is not None:
                m = m * smooth(-0.1, 0.25, -n[:, 1] if front else n[:, 1])
            c = c * (1 - m[:, None]) + col * m[:, None]
        return c, w

    def normal(self, p, h=0.004):
        g = np.stack([self.sdf(p + np.eye(3)[i] * h) - self.sdf(p - np.eye(3)[i] * h) for i in range(3)], -1)
        return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)

    def front(self, x, y):
        """the point of the surface that the viewer sees at a sheet position"""
        q = W(x, y); ys = np.linspace(-1.6, 1.2, 1400); p = np.stack([np.full_like(ys, q[0]), ys, np.full_like(ys, q[2])], -1)
        d = self.sdf(p); i = np.argmax(d < 0)
        return p[i] if d[i] < 0 else None


# ---- Blender side
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def link(o):
    bpy.context.scene.collection.objects.link(o); return o


HAZE = None  # (colour, near, far, most)


def nodes(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial')
    s = build(nt)
    if HAZE:  # distance fades towards the sky colour
        col, near, far, most = HAZE; cam = nt.nodes.new('ShaderNodeCameraData'); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = near; r.inputs[2].default_value = far; r.inputs[4].default_value = most
        e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*rgb(col), 1); mix = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(cam.outputs['View Distance'], r.inputs[0]); nt.links.new(r.outputs[0], mix.inputs[0]); nt.links.new(s, mix.inputs[1]); nt.links.new(e.outputs[0], mix.inputs[2]); s = mix.outputs[0]
    nt.links.new(s, out.inputs['Surface']); return m


def pbsdf(nt, **kw):
    b = nt.nodes.new('ShaderNodeBsdfPrincipled')
    for k, v in kw.items():
        b.inputs[k.replace('_', ' ')].default_value = v
    return b


def attr(nt, name='col'):
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = name; return a


def mat_skin(rough=0.55, sss=0.25, coat=0.0, bump=0.0, scale=30.0, sheen=0.3, glow=0.0):
    def build(nt):
        b = pbsdf(nt, Roughness=rough, Subsurface_Weight=sss, Subsurface_Scale=0.08, Coat_Weight=coat, Coat_Roughness=0.12, Sheen_Weight=sheen)
        b.inputs['Subsurface Radius'].default_value = (1, 0.45, 0.3)
        a = attr(nt); nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
        if glow:
            nt.links.new(a.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glow
        if bump:
            t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 5
            u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = 0.03
            nt.links.new(t.outputs[0], u.inputs['Height']); nt.links.new(u.outputs[0], b.inputs['Normal'])
        return b.outputs[0]
    return nodes('skin', build)


def mat_fur():
    def build(nt):
        a = attr(nt); d = pbsdf(nt, Roughness=0.62, Sheen_Weight=0.35, Specular_IOR_Level=0.3); t = nt.nodes.new('ShaderNodeBsdfTranslucent'); m = nt.nodes.new('ShaderNodeMixShader'); m.inputs[0].default_value = 0.32
        nt.links.new(a.outputs['Color'], d.inputs['Base Color']); nt.links.new(a.outputs['Color'], t.inputs['Color'])
        nt.links.new(d.outputs[0], m.inputs[1]); nt.links.new(t.outputs[0], m.inputs[2]); return m.outputs[0]
    return nodes('fur', build)


def mat_flat(col, rough=0.4, emit=0.0, coat=0.0, metal=0.0, trans=0.0, alpha=1.0, sss=0.0, ior=1.45):
    c = tuple(rgb(col)) + (1,)
    return nodes('flat', lambda nt: pbsdf(nt, Base_Color=c, Roughness=rough, Emission_Color=c, Emission_Strength=emit, Coat_Weight=coat, Metallic=metal, Transmission_Weight=trans, Alpha=alpha, IOR=ior, Subsurface_Weight=sss, Subsurface_Scale=0.08).outputs[0])


def mesh(v, f, mat, col=None, smooth_shade=True, name='m'):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, q)) for q in v], [], [tuple(map(int, t)) for t in f]); me.update()
    if col is not None:
        a = me.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.hstack([col, np.ones((len(col), 1))]).astype(np.float32).ravel())
    if smooth_shade:
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    me.materials.append(mat); return link(bpy.data.objects.new(name, me))


def add_blob(b, mat=None, tone=1.0):
    n = b.normal(b.v); c, _ = b.colour(b.v, n)
    return mesh(b.v, b.f, mat or mat_skin(), c * tone)


def add_fur(b, count=70000, length=0.075, seed=1, bald=(), comb=(0, 0, -1), lift=0.55, clump=0.35, thick=0.0042, curl=0.0, tone=0.16, flow=None, gain=1.35, floor=None):
    """hair on a blob. bald: (x, y, rx, ry) sheet areas kept short, such as around the eyes"""
    q = np.random.default_rng(seed); v, f = b.v, b.f
    a, bb, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; area = np.linalg.norm(np.cross(bb - a, c - a), axis=1)
    t = q.choice(len(f), count, p=area / area.sum()); r1, r2 = np.sqrt(q.random(count)), q.random(count)
    p = a[t] * (1 - r1)[:, None] + bb[t] * (r1 * (1 - r2))[:, None] + c[t] * (r1 * r2)[:, None]
    n = b.normal(p); col, w = b.colour(p, n)
    sx = p[:, 0] * S + 256; sy = 462 - p[:, 2] * S; short = np.ones(count)
    for x, y, rx, ry in bald:
        m = smooth(0.8, 1.7, np.sqrt(((sx - x) / rx) ** 2 + ((sy - y) / ry) ** 2)); short = np.minimum(short, np.where(n[:, 1] < 0.1, 0.12 + 0.88 * m, 1))
    if floor is not None:
        short = np.where(sy > floor, 0, short)
    L = length * w * short * (0.7 + 0.5 * q.random(count)); keep = L > length * 0.05
    p, n, col, L = p[keep], n[keep], col[keep], L[keep]; m = len(p)
    g = np.array(comb, float) if flow is None else flow(p, n)
    g = np.broadcast_to(g, n.shape); g = g - n * np.sum(g * n, 1, keepdims=True)
    # clumps share a wander direction
    cell = np.floor(p / 0.05).astype(int); key = (cell[:, 0] * 73856093 ^ cell[:, 1] * 19349663 ^ cell[:, 2] * 83492791) % 65521
    table = q.normal(size=(65521, 3)); d = n * lift + g * (1 - lift) * 1.3 + table[key] * clump * 0.45 + q.normal(size=(m, 3)) * 0.12
    d /= np.linalg.norm(d, axis=1, keepdims=True); K = 5; s = np.linspace(0, 1, K)
    side = np.cross(d, n); side /= np.maximum(np.linalg.norm(side, axis=1, keepdims=True), 1e-6)
    pts = p[:, None] + d[:, None] * (L[:, None] * s)[..., None] + (g + np.array([0, 0, -0.35]))[:, None] * (L[:, None] * s ** 2 * 0.45)[..., None]
    if curl:
        ph = q.random(m) * 6.28; pts += side[:, None] * (np.sin(s * 9 + ph[:, None]) * s * curl)[..., None]
    hc = bpy.data.hair_curves.new('fur'); hc.add_curves([K] * m)
    hc.attributes['position'].data.foreach_set('vector', pts.astype(np.float32).ravel())
    ra = hc.attributes.get('radius') or hc.attributes.new('radius', 'FLOAT', 'POINT'); ra.data.foreach_set('value', (np.tile(thick * (1 - 0.82 * s), m)).astype(np.float32))
    jit = 1 + (q.random((m, 1)) - 0.5) * 2 * tone + (table[key][:, :1]) * tone * 0.35
    ca = hc.attributes.new('col', 'FLOAT_COLOR', 'CURVE'); ca.data.foreach_set('color', np.hstack([np.clip(1 - (1 - np.clip(col * jit, 0, 1)) ** gain, 0, 1), np.ones((m, 1))]).astype(np.float32).ravel())
    hc.materials.append(mat_fur()); return link(bpy.data.objects.new('fur', hc))


def wire(pts, radius, mat, taper=True, name='w'):
    """a round line through Blender-space points"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        t = i / max(len(pts) - 1, 1); sp.points[i].co = (*map(float, p), 1); sp.points[i].radius = radius * ((0.35 + 0.65 * math.sin(math.pi * min(max(t, 0.02), 0.98)) ** 0.5) if taper else 1)
    cu.materials.append(mat); return link(bpy.data.objects.new(name, cu))


def ball(c, r, mat, tilt=0, seg=40, turn=0, nod=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=tuple(c)); o = bpy.context.object
    o.scale = tuple(np.broadcast_to(r, 3)); o.rotation_euler = (math.radians(nod), math.radians(tilt), math.radians(turn)); bpy.ops.object.shade_smooth(); o.data.materials.append(mat); return o


# ---- faces
INK = '#2b1b2f'


def mat_eye(iris, slit=1.0):
    """a pupil, a lit iris and a dark rim, drawn on the front of a unit ball"""
    def build(nt):
        g = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (slit, 0, 1); ln = nt.nodes.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; r = nt.nodes.new('ShaderNodeValToRGB')
        nt.links.new(g.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], ln.inputs[0]); nt.links.new(ln.outputs['Value'], r.inputs[0])
        e = r.color_ramp.elements; c = rgb(iris); ink = (*rgb('#0d080f'), 1); e[0].position = 0.36; e[0].color = ink; e[1].position = 0.97; e[1].color = ink
        for q, k in ((0.42, 0.55), (0.6, 1.15), (0.8, 0.6)):
            n = r.color_ramp.elements.new(q); n.color = (*np.clip(c * k, 0, 1), 1)
        b = pbsdf(nt, Roughness=0.06, Coat_Weight=1.0, Coat_Roughness=0.02); nt.links.new(r.outputs[0], b.inputs['Base Color']); nt.links.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 0.4
        return b.outputs[0]
    return nodes('eye', build)


def on(b, x, y, out=0.0):
    p = b.front(x, y)
    if p is None:
        raise ValueError(f'nothing at {x},{y}')
    return p + b.normal(p[None])[0] * out / S


def _lid(c, r, M, cut, slope, col):
    """the part of a shell around the eye that lies above a slanted line"""
    v, f = [], []; n, m = 16, 28
    for i in range(n + 1):
        for k in range(m + 1):
            x = (k / m * 2 - 1) * 0.999; lo = cut + slope * x; hi = math.sqrt(1 - x * x); z = lo + (max(hi, lo) - lo) * i / n; z = min(max(z, -hi), hi)
            v.append(M @ (np.array([x, -math.sqrt(max(1 - x * x - z * z, 0)), z]) * r) + c)
    f = [(i * (m + 1) + k, i * (m + 1) + k + 1, (i + 1) * (m + 1) + k + 1, (i + 1) * (m + 1) + k) for i in range(n) for k in range(m)]
    return mesh(np.array(v), f, mat_skin(rough=0.6, sss=0.15), np.tile(col, (len(v), 1)), name='lid'), np.array(v[:m + 1])


def face(b, cx, cy, gap, s, kind, iris='#8a5a3c', nose=None, mouth='flat', my=None, lid=0.24, tilt=0.17, slit=1.35, lash=False, nose_col='#2b1a22', fang=0):
    """hooded eyes, nose and a composed mouth on the front of a blob. kind: open, happy, asleep or hurt"""
    ink = mat_flat('#1d1220', rough=0.4); made = []
    line = lambda pts, w, out=1.5: made.append(wire([on(b, x, y, out) for x, y in pts], w / S, ink))
    for side in (-1, 1):
        x = cx + side * gap; rx, ry = 21.5 * s, 20 * s
        if kind in ('open', 'happy') or (kind == 'hurt' and side > 0):
            cut = {'open': lid, 'happy': lid - 0.22, 'hurt': -0.05}[kind]; sl = tilt * side * (1 if kind != 'hurt' else 1.6)
            p = on(b, x, cy, -3.0 * s); n = b.normal(p[None])[0]; turn = math.degrees(math.atan2(n[0], -n[1])) * 0.8; nod = -math.degrees(math.asin(np.clip(-n[2], -1, 1))) * 0.5; r = np.array([rx, 10 * s, ry]) / S
            made.append(ball(p, r, mat_eye(iris, slit), turn=turn, nod=nod)); a, c = math.radians(turn), math.radians(nod)
            M = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, math.cos(c), -math.sin(c)], [0, math.sin(c), math.cos(c)]])
            q = on(b, x, cy - 34 * s)[None]; skin = b.colour(q, b.normal(q))[0][0] * 0.62
            made += [_lid(p, r * 1.09, M, cut, sl, skin)[0]]; edge = _lid(p, r * 1.13, M, cut, sl, skin); bpy.data.objects.remove(edge[0], do_unlink=True); e = edge[1]
            tip = e[-1] if side > 0 else e[0]; flick = tip + np.array([side * (4 if not lash else 10) * s, 2 * s, (1 if not lash else 9) * s]) / S; pts = list(e) + [flick] if side > 0 else [flick] + list(e); made.append(wire(pts, 3.1 * s / S, ink))
            low = [M @ (np.array([math.cos(k), -0.12, math.sin(k)]) * r * 1.06) + p for k in np.linspace(math.pi * 1.04, math.pi * 1.96, 17)]; made.append(wire(low, 1.5 * s / S, ink))
            f = p + M @ (np.array([-0.32, -0.93, 0.12]) * r) * 1.0; made.append(ball(f, np.array([3.1, 1.6, 3.4]) * s / S, mat_flat('#ffffff', emit=1.6)))
        elif kind == 'asleep': line([(x + rx * t, cy + 3 * s + 3 * s * (1 - t * t) - side * t * 2.5 * s) for t in np.linspace(-1.05, 1.05, 13)], 3.3 * s, 3)
        else: line([(x + rx * t, cy + 2 * s - side * t * 7 * s) for t in np.linspace(-1.05, 1.05, 11)], 3.6 * s, 3)
    my = cy + 34 * s if my is None else my
    if nose:
        p = on(b, cx, nose, 1); made.append(ball(p, np.array([9, 6, 6]) * s / S, mat_flat(nose_col, rough=0.25, coat=0.6)))
    if mouth == 'none':
        return made
    style = {'happy': 'smirk', 'asleep': 'flat', 'hurt': 'set'}.get(kind, mouth); w = 14 * s; my = my + 2 * s
    f = {'flat': lambda t: 1.2 * t * t, 'smirk': lambda t: -7.5 * smooth(0.05, 1.0, t) + 1.5 * (1 - t * t), 'set': lambda t: 3.5 * t * t}[style]
    line([(cx + w * t, my + f(t) * s) for t in np.linspace(-1, 1, 19)], 2.3 * s, 2)
    if fang and kind != 'asleep':
        for q in ((0.45,) if fang == 1 else (-0.55, 0.55)):
            x0 = cx + w * q; v = [on(b, x0 - 3 * s, my + f(q) * s, 2.5), on(b, x0 + 3 * s, my + f(q) * s, 2.5), on(b, x0, my + 8 * s, 3.5)]; made.append(mesh(np.array(v), [(0, 1, 2)], mat_flat('#fffaf0', rough=0.25, emit=0.35), smooth_shade=False)); made[-1].modifiers.new('t', 'SOLIDIFY').thickness = 3 / S
    return made


def lengthen(objs, neck, head=0.86, body=1.2, wide=1.0):
    """grown-up proportions: a smaller head on a longer body. neck is a sheet height"""
    zn = (462 - neck) / S; band = 0.22
    grid = np.linspace(-0.6, 3.4, 4001); k = lambda z, a, b: a + (b - a) * smooth(zn - band, zn + band, z)
    lift = np.concatenate([[0], np.cumsum(k(grid[:-1], body, head) * np.diff(grid))]); lift -= np.interp(0, grid, lift)

    def warp(p):
        p = np.array(p, float); z = p[:, 2]; w = k(z, wide, head); return np.stack([p[:, 0] * w, p[:, 1] * w, np.interp(z, grid, lift)], -1)
    for o in objs:
        d = o.data
        if o.type == 'MESH':
            if d.users > 1:
                o.data = d = d.copy()
            v = np.empty(len(d.vertices) * 3); d.vertices.foreach_get('co', v); m = np.array(o.matrix_basis); v = v.reshape(-1, 3)
            if not np.allclose(m, np.eye(4)):
                d['ball'] = 1
                if d.materials[0] and d.materials[0].name.startswith('eye'):  # shaded in its own space, so move it whole
                    c = m[:3, 3]; q = warp([c, c + [0.01, 0, 0], c + [0, 0, 0.01]]); o.location = q[0]; o.scale = tuple(np.array(o.scale) * [(q[1] - q[0])[0] / 0.01, (q[1] - q[0])[0] / 0.01, (q[2] - q[0])[2] / 0.01]); continue
                v = v @ m[:3, :3].T + m[:3, 3]; o.matrix_basis = __import__('mathutils').Matrix.Identity(4)
            d.vertices.foreach_set('co', warp(v).ravel()); d.update()
        elif o.type == 'CURVES':
            a = d.attributes['position'].data; v = np.empty(len(a) * 3, np.float32); a.foreach_get('vector', v); a.foreach_set('vector', warp(v.reshape(-1, 3)).astype(np.float32).ravel())
        elif o.type == 'CURVE':
            for sp in d.splines:
                q = warp([tuple(x.co)[:3] for x in sp.points])
                for x, c in zip(sp.points, q):
                    x.co = (*c, 1)
    return warp


# ---- props
def _teardrop(res=28):
    v, f = [], []
    for i in range(res + 1):
        t = i / res; r = math.sin(math.pi * t ** 0.72) ** 0.9 * (1 - t * 0.25)
        for j in range(24):
            a = j / 24 * 2 * math.pi; v.append((r * math.cos(a), r * math.sin(a), t))
    for i in range(res):
        for j in range(24):
            a, b = i * 24 + j, i * 24 + (j + 1) % 24; f.append((a, b, b + 24, a + 24))
    return np.array(v), f


def flame(x, y, d, h, w=None, lean=0.0, power=1.0, seed=0, tongues=3, cols=('#fff0a0', '#ffb02e', '#ff6a1f', '#e8431a')):
    """layered glowing teardrops"""
    q = np.random.default_rng(seed + 5); w = w or h * 0.3; V, F = _teardrop(); made = []
    specs = [(0, 0, 1.0, 1.0)] + [((i % 2 * 2 - 1) * w * (0.8 + 0.25 * (i // 2)), 0, 0.66 - 0.1 * i, 0.6) for i in range(tongues - 1)]
    for i, (ox, od, hs, ws) in enumerate(specs):
        v = V.copy(); t = v[:, 2]; ph = q.random() * 6
        v[:, 0] = v[:, 0] * w * ws + ox * (0.45 + t * 0.9 - 0.5 * t * t) + (np.sin(t * 5 + ph) * 0.12 * t + lean * t * t) * h * hs; v[:, 1] = v[:, 1] * w * ws * 0.7 + 4 * i; z = t * h * hs
        c = [rgb(k) for k in cols]; tt = np.clip(t * 1.15, 0, 1)[:, None] * 3; idx = np.minimum(tt.astype(int), 2); fr = tt - idx; C = np.array(c); col = C[idx[:, 0]] * (1 - fr) + C[idx[:, 0] + 1] * fr
        o = W(x, y, d); p = np.stack([v[:, 0] / S + o[0], o[1] - v[:, 1] / S * 0.0 + v[:, 1] / S, z / S + o[2]], -1)

        def build(nt):
            a = attr(nt); em = nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value = 1.05 * power; lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = 0.35
            tr = nt.nodes.new('ShaderNodeBsdfTransparent'); m = nt.nodes.new('ShaderNodeMixShader'); pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'MULTIPLY'; pw.inputs[1].default_value = 0.75
            nt.links.new(a.outputs['Color'], em.inputs[0]); nt.links.new(lw.outputs['Facing'], pw.inputs[0]); nt.links.new(pw.outputs[0], m.inputs[0]); nt.links.new(em.outputs[0], m.inputs[1]); nt.links.new(tr.outputs[0], m.inputs[2]); return m.outputs[0]
        made.append(mesh(p, F, nodes('flame', build), col))
    return made


def leaf(x, y, d, length, width, tilt, col, bend=0.25, turn=0, nod=0, col2=None, cup=0.25, coat=0.25, vein=True):
    """a curved leaf or petal growing from (x, y), pointing up before tilt"""
    n, m = 18, 9; v, c = [], []; c1, c2 = rgb(col), rgb(col2 or col); M = rot((tilt, nod, turn))
    for i in range(n + 1):
        t = i / n; w = width * math.sin(math.pi * min(t ** 0.8, 1)) ** 0.85 + 0.6 * (1 - t)
        for j in range(m):
            u = j / (m - 1) * 2 - 1
            v.append(M @ np.array([u * w, -bend * length * t * t - cup * w * (1 - u * u) * -1 - (2.2 * math.exp(-(u * 7) ** 2) if vein else 0), t * length]) / S)
            c.append((c1 * (1 - t) + c2 * t) * (0.8 if vein and abs(u) < 0.13 else 1))
    f = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(n) for j in range(m - 1)]
    o = mesh(np.array(v) + W(x, y, d), f, mat_skin(rough=0.45, sss=0.0, coat=coat, sheen=0.1), np.array(c)); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = 2.2 / S; return o


def flower(x, y, d, r, col, mid='#ffc94d', petals=5, face_out=(0, -1, 0.15), col2=None, spin=0):
    made = []; n = Vector(face_out).normalized(); qn = Vector((0, -1, 0)).rotation_difference(n); base = Vector(W(x, y, d))
    for i in range(petals):
        o = leaf(256, 462, 0, r, r * 0.52, i * 360 / petals + spin, col, bend=-0.18, cup=0.2, col2=col2, vein=False); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = qn; o.location = base; made.append(o)
    made.append(ball(base + n * r * 0.1 / S, r * 0.27 / S, mat_flat(mid, rough=0.6))); return made


# ---- studio
def studio(res=576, samples=40, yaw=0, objs=None, key='#fff1dd', fill='#dfe6ff', rim='#ffe2c0'):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = samples; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
    cy.max_bounces = 6; cy.transparent_max_bounces = 12; sc.render.resolution_x = sc.render.resolution_y = res; sc.render.film_transparent = True; sc.render.threads_mode = 'AUTO'; sc.render.use_persistent_data = True
    sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    if yaw:
        e = bpy.data.objects.new('turn', None); link(e)
        for o in list(sc.collection.objects):
            if o is not e and o.parent is None:
                o.parent = e
        e.rotation_euler[2] = math.radians(yaw)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); link(cam); sc.camera = cam; cam.data.lens = 85; cam.data.sensor_width = 36
    dist = 2.56 * ZOOM * 85 / 36; el = math.radians(7); tgt = Vector((0, 0, (462 - 256) / S - 0.0)); cam.location = tgt + Vector((0, -math.cos(el), math.sin(el))) * dist; cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (*rgb('#f3ecff'), 1); bg.inputs[1].default_value = 0.36

    def area(loc, size, power, col):
        l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = tuple(rgb(col)); o = link(bpy.data.objects.new('l', l)); o.location = loc; o.rotation_euler = (Vector((0, 0, 0.9)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area((-2.6, -2.8, 3.8), 1.6, 205, key); area((3.2, -2.4, 1.2), 2.6, 20, fill); area((2.2, 2.4, 3.0), 1.3, 330, rim); area((-2.6, 2.2, 2.2), 1.2, 210, '#9fb4ff')


def shoot(path, box=None):
    """box: sheet rectangle (x0, y0, x1, y1) to render on its own"""
    r = bpy.context.scene.render; r.filepath = str(path); r.use_border = box is not None; r.use_crop_to_border = False
    if box:
        box = [256 + (v - 256) / ZOOM for v in box]
        r.border_min_x, r.border_max_x = box[0] / 512, box[2] / 512; r.border_min_y, r.border_max_y = 1 - box[3] / 512, 1 - box[1] / 512
    bpy.ops.render.render(write_still=True)


def remove(objs):
    for o in objs:
        bpy.data.objects.remove(o, do_unlink=True)
