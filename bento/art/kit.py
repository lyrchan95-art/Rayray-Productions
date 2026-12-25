"""Shared Blender kit: materials, noise, mesh builders, lights, camera.
One world unit is about 2 cm. Every food is built to that scale so stickers fit the box."""
import math, random
import bpy, bmesh
import numpy as np
from mathutils import Vector, Euler, Matrix

TILT = math.radians(28)          # camera lean from straight-down; shared by food, box and table
PI = math.pi


def lin(h):
    h = h.lstrip('#')
    c = np.array([int(h[i:i+2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global _cache
    _cache = {}


# ---------- vectorised noise ----------
def _hash(i, j, k, s):
    n = np.sin(i * 127.1 + j * 311.7 + k * 74.7 + s * 53.3) * 43758.5453
    return n - np.floor(n)


def vnoise(P, scale=1., seed=0):
    Q = np.asarray(P) * scale + 100
    I = np.floor(Q); F = Q - I; F = F * F * (3 - 2 * F)
    r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = (F[:, 0] if a else 1 - F[:, 0]) * (F[:, 1] if b else 1 - F[:, 1]) * (F[:, 2] if c else 1 - F[:, 2])
                r = r + w * _hash(I[:, 0] + a, I[:, 1] + b, I[:, 2] + c, seed)
    return r * 2 - 1


def fbm(P, scale=1., seed=0, oct=3):
    return sum(vnoise(P, scale * 2 ** o, seed + o) / 2 ** o for o in range(oct)) / 1.75


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    a = np.atleast_2d(a); b = np.atleast_2d(b)
    return a + (b - a) * np.asarray(t)[:, None]


# ---------- materials ----------
def M(c1='#ffffff', c2=None, scale=3, rough=.45, sss=.2, coat=0., bump=0., bscale=25, vcol=False,
      trans=0., alpha=1., sheen=0., ior=1.45):
    m = bpy.data.materials.new('m'); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; I = b.inputs
    I['Roughness'].default_value = rough
    I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .12
    I['Transmission Weight'].default_value = trans; I['Alpha'].default_value = alpha
    I['Sheen Weight'].default_value = sheen; I['IOR'].default_value = ior
    I['Subsurface Weight'].default_value = sss
    I['Subsurface Radius'].default_value = (.35, .16, .08); I['Subsurface Scale'].default_value = .35
    tc = nt.nodes.new('ShaderNodeTexCoord')
    if vcol:
        a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'col'
        nt.links.new(a.outputs['Color'], I['Base Color'])
    elif c2:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5
        r = nt.nodes.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65
        r.color_ramp.elements[0].color = (*lin(c1), 1); r.color_ramp.elements[1].color = (*lin(c2), 1)
        nt.links.new(tc.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], r.inputs[0])
        nt.links.new(r.outputs[0], I['Base Color'])
    else:
        I['Base Color'].default_value = (*lin(c1), 1)
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 4
        k = nt.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = .05
        nt.links.new(tc.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs[0], k.inputs['Height'])
        nt.links.new(k.outputs[0], I['Normal'])
    return m


# ---------- meshes ----------
def add(me, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.):
    ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob)
    if mat: me.materials.clear(); me.materials.append(mat)
    ob.location = loc; ob.rotation_euler = rot
    ob.scale = (scale,) * 3 if np.isscalar(scale) else scale
    return ob


def inst(ob, loc, rot=(0, 0, 0), scale=1.):
    o = ob.copy(); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.scale = (scale,) * 3 if np.isscalar(scale) else scale
    return o


def mesh(V, F, col=None):
    me = bpy.data.meshes.new('g'); me.from_pydata(V.tolist() if hasattr(V, 'tolist') else V, [], F.tolist() if hasattr(F, 'tolist') else F)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if col is not None: setcol(me, col)
    me.update(); return me


def setcol(me, col):
    a = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
    c = np.ones((len(me.vertices), 4)); c[:, :3] = np.clip(col, 0, 1)
    a.data.foreach_set('color', c.ravel())


_cache = {}
def _cube(seg):
    if seg not in _cache:
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=seg, use_grid_fill=True)
        bm.verts.index_update()
        V = np.array([v.co[:] for v in bm.verts]); F = np.array([[v.index for v in f.verts] for f in bm.faces])
        bm.free(); _cache[seg] = (V, F)
    return _cache[seg]


def block(size, n=3., seg=60, shade=None, warp=None, disp=0., dscale=3., seed=0):
    """Superellipsoid: n=2 ellipsoid, n>6 rounded brick. shade(unit, world)->rgb; warp(world, unit)->world."""
    C, F = _cube(seg)
    C = np.tan(C * PI / 4)
    U = C / ((np.abs(C) ** n).sum(1) ** (1 / n))[:, None]
    P = U * np.array(size)
    if disp:
        N = U / np.linalg.norm(U, axis=1)[:, None]
        P = P + N * (fbm(P, dscale, seed) * disp)[:, None]
    if warp: P = warp(P, U)
    return mesh(P, F, shade(U, P) if shade else None)


def disc(R, h, shade, top=None, edge=None, nr=70, nt=180, dome=0., hole=0.):
    """Slice with a drawn cut face. shade(r,t,x,y)->rgb with r in 0..1; edge(t)->radius multiplier."""
    r = np.linspace(0, 1, nr); t = np.linspace(0, 2 * PI, nt, endpoint=False)
    T, RR = np.meshgrid(t, r); e = edge(T) if edge else 1
    rad = hole + (1 - hole) * RR; X = rad * np.cos(T) * R * e; Y = rad * np.sin(T) * R * e
    Z = h + (top(RR, T) if top else 0) - ss(.9, 1, RR) * h * .3 + dome * (1 - RR ** 2)
    V = [np.stack([X, Y, Z], -1).reshape(-1, 3)]
    C = [shade(RR.ravel(), T.ravel(), X.ravel(), Y.ravel())]
    ring = V[0][-nt:]; rc = C[0][-nt:]
    for k, z in ((1.03, .45), (1.0, .0)):
        q = ring.copy(); q[:, :2] *= k; q[:, 2] = h * z; V.append(q); C.append(rc)
    V = np.concatenate(V); C = np.concatenate(C); rows = nr + 2
    i = np.arange(rows - 1)[:, None] * nt; j = np.arange(nt)[None]
    a = i + j; b = i + (j + 1) % nt
    F = np.stack([a, a + nt, b + nt, b], -1).reshape(-1, 4)
    return mesh(V, F, C)


def lathe(prof, nt=96, col=None):
    p = np.array(prof, float); t = np.linspace(0, 2 * PI, nt, endpoint=False)
    V = np.concatenate([np.stack([r * np.cos(t), r * np.sin(t), np.full(nt, z)], -1) for r, z in p])
    i = np.arange(len(p) - 1)[:, None] * nt; j = np.arange(nt)[None]
    a = i + j; b = i + (j + 1) % nt
    return mesh(V, np.stack([a, b, b + nt, a + nt], -1).reshape(-1, 4), col)


def _cat(p, t):
    a, b, c, d = p
    return .5 * (2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t*t*t)


def curve(pts, per=10):
    q = np.array(pts, float); q = np.vstack([q[0], q, q[-1]])
    return np.array([_cat(q[i:i+4], k / per) for i in range(len(q) - 3) for k in range(per)] + [q[-1]])


def skin(strokes, voxel=.03, relax=8, disp=0., dscale=3., shade=None, seed=0, fine=2):
    """Tapered strokes fused into one continuous surface."""
    bm = bmesh.new()
    for s in strokes:
        for x, y, z, r in curve(s):
            bmesh.ops.create_icosphere(bm, subdivisions=fine, radius=max(r, .01), matrix=Matrix.Translation((x, y, z)))
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free()
    ob = add(me)
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel
    s = ob.modifiers.new('s', 'SMOOTH'); s.factor = .6; s.iterations = relax
    new = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    n = len(new.vertices); P = np.zeros(n * 3); new.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
    if disp:
        N = np.array([v.normal[:] for v in new.vertices])
        P = P + N * (fbm(P, dscale, seed) * disp)[:, None]; new.vertices.foreach_set('co', P.ravel())
    if shade is not None: setcol(new, shade(P))
    new.polygons.foreach_set('use_smooth', [True] * len(new.polygons)); new.update()
    return new


def tube(pts, r, mat, res=6):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = res; cu.use_fill_caps = True
    q = curve(pts, 8); sp = cu.splines.new('POLY'); sp.points.add(len(q) - 1)
    for p, v in zip(sp.points, q):
        p.co = (*v[:3], 1); p.radius = v[3] if len(v) > 3 else r
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob); cu.materials.append(mat)
    for p in sp.points: pass
    sp.use_smooth = True
    return ob


def ribbon(L, W, mat, seed, amp=.18, thick=.03):
    """Thin folded strip (sliced beef, cabbage)."""
    rng = np.random.default_rng(seed); nu, nv = 40, 10
    u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv), indexing='ij')
    f, ph = rng.uniform(3, 6), rng.uniform(0, 6)
    X = u * L * .8; Y = v * W * (1 - .35 * np.abs(u) ** 3) + np.sin(u * 2 + ph) * L * .22
    Z = np.sin(u * f + ph) * amp + np.cos(v * 2.6 + u * 2 + ph) * amp * .5
    me = mesh(np.stack([X, Y, Z], -1).reshape(-1, 3), np.array([[i*nv+j, (i+1)*nv+j, (i+1)*nv+j+1, i*nv+j+1] for i in range(nu-1) for j in range(nv-1)]))
    ob = add(me, mat); s = ob.modifiers.new('t', 'SOLIDIFY'); s.thickness = thick; s.offset = 0
    return ob


def sprinkle(mats, pts, size=(.075, .045, .03), seed=0):
    rng = random.Random(seed)
    base = [add(block(size, 2, 6), m, (0, 0, -99)) for m in mats]
    for p in pts:
        inst(rng.choice(base), p, (rng.uniform(-.4, .4), rng.uniform(-.4, .4), rng.uniform(0, 6)), rng.uniform(.8, 1.2))


def onto(pts2, objs=None):
    """Drop (x, y) points onto whatever has been built so far."""
    dg = bpy.context.evaluated_depsgraph_get(); out = []
    for x, y in pts2:
        hit, loc, *_ = bpy.context.scene.ray_cast(dg, Vector((x, y, 20)), Vector((0, 0, -1)))
        if hit and loc.z > -.5: out.append((loc.x, loc.y, loc.z + .015))
    return out


def scatter2(n, cx, cy, rx, ry, seed=0):
    r = np.random.default_rng(seed); a = r.uniform(0, 2 * PI, n); d = np.sqrt(r.uniform(0, 1, n))
    return np.stack([cx + np.cos(a) * d * rx, cy + np.sin(a) * d * ry], -1)


SESAME = lambda: [M('#f6e7c4', rough=.5), M('#efdcb0', rough=.5), M('#1c1a19', rough=.4)]


# ---------- stage ----------
def stage(res=(420, 420), ortho=5., center=(0, 0, 0), spp=40, key=1.):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'
    c = sc.cycles; c.samples = spp; c.use_adaptive_sampling = False; c.use_denoising = True
    c.max_bounces = 7; c.transmission_bounces = 6; c.sample_clamp_indirect = 3; c.transparent_max_bounces = 12
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = ortho; cd.clip_end = 200
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.rotation_euler = (TILT, 0, 0)
    cam.location = Vector(center) + Euler((TILT, 0, 0)).to_matrix() @ Vector((0, 0, 60))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (1, .95, .88, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = .62
    def area(loc, e, size, col):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e * key; l.size = size; l.color = col
        o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(center) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    area((-9, 9, 13), 2100, 5, (1, .95, .87))      # window, back-left like the reference photo
    area((11, -4, 11), 520, 9, (1, .96, .9))
    return cam
