
# ===================================================================== ROSE IN A JAR  ("KEPT")
# body appended after common.py (helpers, render setup, Track).  20 s.
noise.seed_set(11)
world = bpy.data.worlds.new("W"); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.07, 0.12, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.5
scene.view_settings.exposure = float(os.environ.get('EXPOSURE', 0.35))
cy.max_bounces = 7; cy.diffuse_bounces = 3; cy.glossy_bounces = 3; cy.transmission_bounces = 6
cy.sample_clamp_indirect = 3.0

def ease(x): return smooth(x)
def seq(t, pts):
    """piecewise smooth interpolation through (t, v) pairs"""
    if t <= pts[0][0]: return pts[0][1]
    for (a, va), (b, vb) in zip(pts, pts[1:]):
        if t <= b: return lerp(va, vb, smooth((t - a) / (b - a)))
    return pts[-1][1]

def aim(o, target):
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = (Vector(target) - o.location).to_track_quat('-Z', 'Y')

def objinfo_red(nt):
    oi = node(nt, 'ShaderNodeObjectInfo'); sc = node(nt, 'ShaderNodeSeparateColor')
    L(nt, oi.outputs['Color'], sc.inputs['Color'])
    return oi, sc

def grid_obj(name, nu, nv, fn, subsurf=1):
    verts = []
    for i in range(nu + 1):
        for j in range(nv + 1):
            verts.append(fn(i / nu, j / nv))
    faces = []
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j
            faces.append((a, a + 1, a + nv + 2, a + nv + 1))
    o = mesh_obj(name, verts, faces)
    if subsurf: add_subsurf(o, subsurf, subsurf)
    return o

# ---------------------------------------------------------------- materials
def petal_material():
    m = mat("petal"); nt = m.node_tree
    b = principled(m, (0.6, 0.02, 0.05, 1), 0.42, Subsurface_Weight=0.35, Subsurface_Scale=0.03,
                   Sheen_Weight=0.8, Sheen_Roughness=0.3, Specular_IOR_Level=0.45)
    b.subsurface_method = 'BURLEY'
    b.inputs['Subsurface Radius'].default_value = (1.0, 0.2, 0.15)
    tc = node(nt, 'ShaderNodeTexCoord'); sep = node(nt, 'ShaderNodeSeparateXYZ')
    L(nt, tc.outputs['Object'], sep.inputs['Vector'])
    gz = node(nt, 'ShaderNodeMapRange'); gz.inputs['From Min'].default_value = 0.0; gz.inputs['From Max'].default_value = 0.2
    L(nt, sep.outputs['Z'], gz.inputs['Value'])
    fresh = node(nt, 'ShaderNodeMix', data_type='RGBA')
    fresh.inputs['A'].default_value = (0.30, 0.0, 0.015, 1); fresh.inputs['B'].default_value = (0.95, 0.04, 0.09, 1)
    L(nt, gz.outputs['Result'], fresh.inputs['Factor'])
    # veins
    wv = node(nt, 'ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'X'
    wv.inputs['Scale'].default_value = 90; wv.inputs['Distortion'].default_value = 5; wv.inputs['Detail'].default_value = 2
    L(nt, tc.outputs['Object'], wv.inputs['Vector'])
    vm = node(nt, 'ShaderNodeMix', data_type='RGBA'); vm.inputs['B'].default_value = (0.45, 0.0, 0.03, 1)
    L(nt, fresh.outputs['Result'], vm.inputs['A'])
    vf = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); vf.inputs[1].default_value = 0.25
    L(nt, wv.outputs['Fac'], vf.inputs[0]); L(nt, vf.outputs['Value'], vm.inputs['Factor'])
    # age
    oi, sc = objinfo_red(nt)
    wl = node(nt, 'ShaderNodeMix', data_type='RGBA')
    wl.inputs['B'].default_value = (0.13, 0.015, 0.02, 1)
    L(nt, vm.outputs['Result'], wl.inputs['A']); L(nt, sc.outputs['Red'], wl.inputs['Factor'])
    L(nt, wl.outputs['Result'], b.inputs['Base Color'])
    # translucency
    tr = node(nt, 'ShaderNodeBsdfTranslucent'); L(nt, wl.outputs['Result'], tr.inputs['Color'])
    mx = node(nt, 'ShaderNodeMixShader'); mx.inputs['Fac'].default_value = 0.28
    out = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
    L(nt, b.outputs['BSDF'], mx.inputs[1]); L(nt, tr.outputs['BSDF'], mx.inputs[2]); L(nt, mx.outputs['Shader'], out.inputs['Surface'])
    # bump
    bp = node(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35; bp.inputs['Distance'].default_value = 0.003
    nz = node(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 140; nz.inputs['Detail'].default_value = 3
    L(nt, tc.outputs['Object'], nz.inputs['Vector']); L(nt, nz.outputs['Fac'], bp.inputs['Height']); L(nt, bp.outputs['Normal'], b.inputs['Normal'])
    # roughness up with age
    rr = node(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); rr.inputs[1].default_value = 0.35; rr.inputs[2].default_value = 0.4
    L(nt, sc.outputs['Red'], rr.inputs[0]); L(nt, rr.outputs['Value'], b.inputs['Roughness'])
    return m

def green_material(name, a=(0.04, 0.2, 0.04, 1), b_=(0.1, 0.28, 0.05, 1)):
    m = mat(name); nt = m.node_tree
    b = principled(m, a, 0.5, Subsurface_Weight=0.2, Subsurface_Scale=0.02, Specular_IOR_Level=0.4)
    b.subsurface_method = 'BURLEY'
    tc = node(nt, 'ShaderNodeTexCoord')
    nz = node(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 25
    L(nt, tc.outputs['Object'], nz.inputs['Vector'])
    mx = node(nt, 'ShaderNodeMix', data_type='RGBA'); mx.inputs['A'].default_value = a; mx.inputs['B'].default_value = b_
    L(nt, nz.outputs['Fac'], mx.inputs['Factor'])
    oi, sc = objinfo_red(nt)
    wl = node(nt, 'ShaderNodeMix', data_type='RGBA'); wl.inputs['B'].default_value = (0.25, 0.17, 0.05, 1)
    L(nt, mx.outputs['Result'], wl.inputs['A']); L(nt, sc.outputs['Red'], wl.inputs['Factor'])
    L(nt, wl.outputs['Result'], b.inputs['Base Color'])
    return m

def glass_material():
    m = mat("glass"); nt = m.node_tree
    b = principled(m, (0.97, 1.0, 0.99, 1), 0.02, Transmission_Weight=1.0, IOR=1.46, Specular_IOR_Level=0.6)
    tc = node(nt, 'ShaderNodeTexCoord')
    # wavy hand-made-glass distortion
    nz = node(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.6; nz.inputs['Detail'].default_value = 1
    L(nt, tc.outputs['Object'], nz.inputs['Vector'])
    bp = node(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.05; bp.inputs['Distance'].default_value = 0.04
    L(nt, nz.outputs['Fac'], bp.inputs['Height'])
    # mist / droplets driven by object colour (red channel)
    oi, sc = objinfo_red(nt)
    n2 = node(nt, 'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 7; n2.inputs['Detail'].default_value = 5
    L(nt, tc.outputs['Object'], n2.inputs['Vector'])
    ad = node(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); ad.inputs[1].default_value = 0.6
    L(nt, n2.outputs['Fac'], ad.inputs[0])
    fg = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); fg.inputs[1].default_value = 0.95
    L(nt, sc.outputs['Red'], fg.inputs[0]); L(nt, fg.outputs['Value'], ad.inputs[2])
    mk = node(nt, 'ShaderNodeMapRange'); mk.inputs['From Min'].default_value = 0.45; mk.inputs['From Max'].default_value = 0.8
    L(nt, ad.outputs['Value'], mk.inputs['Value'])
    rg = node(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); rg.inputs[1].default_value = 0.11; rg.inputs[2].default_value = 0.02
    L(nt, mk.outputs['Result'], rg.inputs[0]); L(nt, rg.outputs['Value'], b.inputs['Roughness'])
    # droplets as bump
    vr = node(nt, 'ShaderNodeTexVoronoi'); vr.inputs['Scale'].default_value = 38; vr.feature = 'F1'
    L(nt, tc.outputs['Object'], vr.inputs['Vector'])
    dm = node(nt, 'ShaderNodeMath', operation='MULTIPLY')
    L(nt, vr.outputs['Distance'], dm.inputs[0]); L(nt, mk.outputs['Result'], dm.inputs[1])
    bp2 = node(nt, 'ShaderNodeBump'); bp2.inputs['Strength'].default_value = 0.12; bp2.inputs['Distance'].default_value = 0.006
    L(nt, dm.outputs['Value'], bp2.inputs['Height']); L(nt, bp.outputs['Normal'], bp2.inputs['Normal'])
    L(nt, bp2.outputs['Normal'], b.inputs['Normal'])
    return m

def wood_material(name, a, b_, scale=6.0, rough=0.5):
    m = mat(name); nt = m.node_tree
    b = principled(m, a, rough, Specular_IOR_Level=0.4)
    tc = node(nt, 'ShaderNodeTexCoord')
    mp = node(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.0, 0.07, 1.0)
    L(nt, tc.outputs['Object'], mp.inputs['Vector'])
    wv = node(nt, 'ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'Y'
    wv.inputs['Scale'].default_value = scale * 2.2; wv.inputs['Distortion'].default_value = 7; wv.inputs['Detail'].default_value = 3
    L(nt, mp.outputs['Vector'], wv.inputs['Vector'])
    mx = node(nt, 'ShaderNodeMix', data_type='RGBA'); mx.inputs['A'].default_value = a; mx.inputs['B'].default_value = b_
    L(nt, wv.outputs['Fac'], mx.inputs['Factor']); L(nt, mx.outputs['Result'], b.inputs['Base Color'])
    bp = node(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.25; bp.inputs['Distance'].default_value = 0.004
    L(nt, wv.outputs['Fac'], bp.inputs['Height']); L(nt, bp.outputs['Normal'], b.inputs['Normal'])
    return m

# ---------------------------------------------------------------- the jar
JAR_OUT = [(0.001, 0.0), (0.37, 0.0), (0.415, 0.025), (0.435, 0.07), (0.44, 0.16), (0.44, 0.72), (0.43, 0.84),
           (0.40, 0.93), (0.35, 1.0), (0.318, 1.045), (0.314, 1.10), (0.322, 1.138), (0.314, 1.152)]
JAR_IN = [(0.285, 1.152), (0.288, 1.10), (0.292, 1.05), (0.322, 1.0), (0.372, 0.93), (0.402, 0.84), (0.412, 0.72),
          (0.412, 0.17), (0.40, 0.11), (0.37, 0.075), (0.001, 0.065)]
jar = lathe("jar", JAR_OUT + JAR_IN, seg=72)
jar.data.materials.append(glass_material())
jar.visible_shadow = False
FLOOR = 0.07

lid = lathe("lid", [(0.001, 1.275), (0.2, 1.272), (0.322, 1.255), (0.345, 1.235), (0.348, 1.19), (0.34, 1.16),
                    (0.355, 1.152), (0.355, 1.17), (0.332, 1.17), (0.32, 1.152)], seg=72)
lm = mat("brass"); principled(lm, (0.72, 0.5, 0.2, 1), 0.28, Metallic=1.0)
lid.data.materials.append(lm)
nb = noise_bump(lm.node_tree, lm.node_tree.nodes['Principled BSDF'], 90, 0.15, 0.002)
cork_ring = lathe("cork", [(0.30, 1.152), (0.305, 1.17), (0.28, 1.17), (0.28, 1.152)], seg=48)
cm = mat("cork"); principled(cm, (0.55, 0.38, 0.2, 1), 0.9); cork_ring.data.materials.append(cm)
cork_ring.parent = lid

# ---------------------------------------------------------------- the rose
rose_root = bpy.data.objects.new("rose_root", None); link(rose_root); rose_root.location = (0, 0, FLOOR)
STEM_H = 0.80
def stem_pt(s):
    return Vector((0.025 * math.sin(s * 3.0) * s, -0.015 * s * s + 0.02 * s, STEM_H * s))
sverts, sfaces = [], []
NS, NR = 20, 8
for i in range(NS + 1):
    s = i / NS; c = stem_pt(s); r = lerp(0.017, 0.011, s)
    for k in range(NR):
        a = 2 * math.pi * k / NR
        sverts.append((c.x + r * math.cos(a), c.y + r * math.sin(a), c.z))
for i in range(NS):
    for k in range(NR):
        a = i * NR + k; b = i * NR + (k + 1) % NR
        sfaces.append((a, b, b + NR, a + NR))
stem = mesh_obj("stem", sverts, sfaces); stem.parent = rose_root
gmat = green_material("stemgreen", (0.03, 0.14, 0.03, 1), (0.07, 0.2, 0.04, 1))
stem.data.materials.append(gmat)
for s in (0.12, 0.22, 0.31, 0.44, 0.52, 0.6):
    c = stem_pt(s); a = s * 13
    th = bpy.data.objects.new("thorn", bpy.data.meshes.new("thorn"))
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.009, radius2=0.0, depth=0.03); bm.to_mesh(th.data); bm.free()
    link(th); th.parent = rose_root; th.data.materials.append(gmat)
    th.location = c + Vector((math.cos(a) * 0.012, math.sin(a) * 0.012, 0)); th.rotation_euler = (math.sin(a) * 1.2 , -math.cos(a) * 1.2, 0)

HEAD = stem_pt(1.0)
head = bpy.data.objects.new("head", None); link(head); head.parent = rose_root; head.location = HEAD; head.scale = (1.28,) * 3
hip = uv_sphere("hip", (0.028, 0.028, 0.034), 20, 12); hip.parent = head; hip.location = (0, 0, -0.012); hip.data.materials.append(gmat)

pm = petal_material()
def make_petal(name, Lp, Wp, cup, curl, bend):
    def prof(s):
        if s < 0.62: return (0.2 + 0.8 * smooth(s / 0.55)) * 1.0
        return math.sqrt(max(0.0, 1 - ((s - 0.62) / 0.38) ** 2)) * (1.0)
    def fn(s, tt):
        t = tt * 2 - 1
        wp = Wp * prof(s)
        x = t * wp
        y = -cup * (x / Wp) ** 2 * Wp * 2.4 + bend * Lp * s * s + curl * Lp * max(0.0, s - 0.6) ** 2 * 4.5
        z = Lp * s - 0.12 * Lp * (t * t) * s * s
        return (x, y, z)
    o = grid_obj(name, 12, 12, fn, 2)
    o.data.materials.append(pm)
    return o

LAYERS = [  # n, L, W, tilt0, cup, curl, bend, droop gain
    (4, 0.085, 0.052, 0.06, 1.25, 0.05, 0.10, 0.06),
    (5, 0.115, 0.078, 0.20, 1.1, 0.10, 0.18, 0.12),
    (7, 0.155, 0.105, 0.45, 0.95, 0.30, 0.25, 0.30),
    (8, 0.195, 0.135, 0.78, 0.8, 0.55, 0.30, 0.55),
    (6, 0.215, 0.155, 1.05, 0.7, 0.75, 0.30, 0.80),
]
petals = []
idx = 0
for li, (n, Lp, Wp, tilt0, cup, curl, bend, dg) in enumerate(LAYERS):
    for k in range(n):
        pv = bpy.data.objects.new(f"pv{idx}", None); link(pv); pv.parent = head
        phi = idx * 2.399 + li * 0.5
        pv.location = (0, 0, 0.004 * li)
        po = make_petal(f"petal{idx}", Lp, Wp, cup * random.uniform(0.9, 1.1), curl, bend)
        po.parent = pv; po.location = (0, 0.006 + 0.012 * li, 0)
        petals.append(dict(pv=pv, po=po, phi=phi, tilt0=tilt0 + random.uniform(-0.08, 0.08), dg=dg * random.uniform(0.85, 1.15),
                           layer=li, aoff=random.uniform(-0.12, 0.12), ph=random.uniform(0, 6.28)))
        idx += 1

# leaves
def make_leaf(name):
    def fn(s, tt):
        t = tt * 2 - 1
        w = 0.08 * math.sin(math.pi * (s ** 0.85)) * (1 + 0.07 * math.sin(s * 60))
        return (t * w, -0.012 * (t * t) + 0.02 * s * s, 0.27 * s)
    o = grid_obj(name, 12, 6, fn, 1)
    o.data.materials.append(green_material("leafgreen", (0.03, 0.2, 0.04, 1), (0.09, 0.3, 0.05, 1)) if "leafgreen" not in bpy.data.materials else bpy.data.materials["leafgreen"])
    return o
leaves = []
for k, (s, ang) in enumerate([(0.30, 2.6), (0.46, -0.5), (0.58, 1.9), (0.40, -2.8)]):
    pv = bpy.data.objects.new(f"lv{k}", None); link(pv); pv.parent = rose_root; pv.location = stem_pt(s)
    lo = make_leaf(f"leaf{k}"); lo.parent = pv
    leaves.append(dict(pv=pv, lo=lo, ang=ang, tilt0=0.8 + 0.2 * k % 0.5))

# fallen petals (free objects sharing the petal meshes)
FALL = {}  # petal index -> fall time
outer_idx = [i for i, p in enumerate(petals) if p['layer'] == 4] + [i for i, p in enumerate(petals) if p['layer'] == 3][:2]
FALL_T = [7.4, 9.5, 11.4, 12.9, 14.5, 16.0]
for ii, tf in zip(outer_idx, FALL_T): FALL[ii] = tf
fallers = {}
for ii in FALL:
    o = bpy.data.objects.new(f"fall{ii}", petals[ii]['po'].data); link(o)
    o.rotation_mode = 'QUATERNION'; o.scale = (0.0001,) * 3
    fallers[ii] = o

# ---------------------------------------------------------------- the room
tab = bpy.data.objects.new("table", bpy.data.meshes.new("table"))
bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bm.to_mesh(tab.data); bm.free(); link(tab)
tab.scale = (9, 7, 0.2); tab.location = (0, -1.0, -0.1)
tab.data.materials.append(wood_material("tablewood", (0.28, 0.14, 0.06, 1), (0.14, 0.06, 0.025, 1), 5.0, 0.45))
def box(name, loc, scl, material):
    o = bpy.data.objects.new(name, bpy.data.meshes.new(name))
    b_ = bmesh.new(); bmesh.ops.create_cube(b_, size=1.0); b_.to_mesh(o.data); b_.free(); link(o)
    o.location = loc; o.scale = scl; o.data.materials.append(material); return o
WALLY = 2.55
plaster = mat("plaster"); principled(plaster, (0.62, 0.55, 0.47, 1), 0.9)
frame = wood_material("framewood", (0.30, 0.2, 0.12, 1), (0.2, 0.12, 0.07, 1), 3.0, 0.5)
WX, WZ0, WZ1 = 1.7, 0.45, 2.95
box("wallL", (-WX - 3.0, WALLY, 2.0), (6.0, 0.3, 4.4), plaster)
box("wallR", (WX + 3.0, WALLY, 2.0), (6.0, 0.3, 4.4), plaster)
box("wallB", (0, WALLY, WZ0 / 2 - 0.1), (2 * WX, 0.3, WZ0 + 0.2), plaster)
box("wallT", (0, WALLY, (WZ1 + 4.2) / 2), (2 * WX, 0.3, 4.2 - WZ1), plaster)
for nm, loc, scl in [("fL", (-WX + 0.04, WALLY - 0.12, (WZ0 + WZ1) / 2), (0.09, 0.14, WZ1 - WZ0)),
                     ("fR", (WX - 0.04, WALLY - 0.12, (WZ0 + WZ1) / 2), (0.09, 0.14, WZ1 - WZ0)),
                     ("fT", (0, WALLY - 0.12, WZ1 - 0.04), (2 * WX, 0.14, 0.09)),
                     ("fB", (0, WALLY - 0.2, WZ0 + 0.02), (2 * WX, 0.34, 0.07)),
                     ("m1", (-0.62, WALLY - 0.12, (WZ0 + WZ1) / 2), (0.055, 0.1, WZ1 - WZ0)),
                     ("m2", (0.62, WALLY - 0.12, (WZ0 + WZ1) / 2), (0.055, 0.1, WZ1 - WZ0)),
                     ("m3", (0, WALLY - 0.12, 1.75), (2 * WX, 0.1, 0.05))]:
    box(nm, loc, scl, frame)
box("sideL", (-4.2, -1.0, 2.0), (0.2, 7.0, 4.4), plaster)
box("sideR", (4.2, -1.0, 2.0), (0.2, 7.0, 4.4), plaster)

# garden backdrop: emissive painting tinted by object colour
bd = bpy.data.objects.new("backdrop", bpy.data.meshes.new("bd"))
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=1.0)
bm.to_mesh(bd.data); bm.free(); link(bd)
bd.location = (0, 8.0, 3.0); bd.rotation_euler = (math.pi / 2, 0, 0); bd.scale = (22, 14, 1)
bd.visible_shadow = False; bd.visible_glossy = False
bm_ = mat("backdrop"); nt = bm_.node_tree
for n in list(nt.nodes):
    if n.type != 'OUTPUT_MATERIAL': nt.nodes.remove(n)
tc = node(nt, 'ShaderNodeTexCoord'); sp = node(nt, 'ShaderNodeSeparateXYZ'); L(nt, tc.outputs['UV'], sp.inputs['Vector'])
nz = node(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 16; nz.inputs['Detail'].default_value = 5
L(nt, tc.outputs['UV'], nz.inputs['Vector'])
fol = node(nt, 'ShaderNodeValToRGB')
fol.color_ramp.elements[0].position = 0.38; fol.color_ramp.elements[0].color = (0.006, 0.04, 0.008, 1)
fol.color_ramp.elements[1].position = 0.62; fol.color_ramp.elements[1].color = (0.28, 0.5, 0.1, 1)
L(nt, nz.outputs['Fac'], fol.inputs['Fac'])
vr = node(nt, 'ShaderNodeTexVoronoi'); vr.inputs['Scale'].default_value = 13; L(nt, tc.outputs['UV'], vr.inputs['Vector'])
rd = node(nt, 'ShaderNodeMapRange'); rd.inputs['From Min'].default_value = 0.22; rd.inputs['From Max'].default_value = 0.34
rd.inputs['To Min'].default_value = 1; rd.inputs['To Max'].default_value = 0
L(nt, vr.outputs['Distance'], rd.inputs['Value'])
rmix = node(nt, 'ShaderNodeMix', data_type='RGBA'); rmix.inputs['B'].default_value = (0.95, 0.07, 0.1, 1)
L(nt, fol.outputs['Color'], rmix.inputs['A'])
nzr = node(nt, 'ShaderNodeTexNoise'); nzr.inputs['Scale'].default_value = 3; L(nt, tc.outputs['UV'], nzr.inputs['Vector'])
sel = node(nt, 'ShaderNodeMapRange'); sel.inputs['From Min'].default_value = 0.5; sel.inputs['From Max'].default_value = 0.56; L(nt, nzr.outputs['Fac'], sel.inputs['Value'])
rdm = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); L(nt, rd.outputs['Result'], rdm.inputs[0]); L(nt, sel.outputs['Result'], rdm.inputs[1])
L(nt, rdm.outputs['Value'], rmix.inputs['Factor'])
sky = node(nt, 'ShaderNodeValToRGB'); sky.color_ramp.elements[0].position = 0.0; sky.color_ramp.elements[0].color = (0.62, 0.78, 0.98, 1)
sky.color_ramp.elements[1].position = 1.0; sky.color_ramp.elements[1].color = (0.2, 0.42, 0.9, 1)
mp = node(nt, 'ShaderNodeMapRange'); mp.inputs['From Min'].default_value = 0.4; mp.inputs['From Max'].default_value = 1.0
L(nt, sp.outputs['Y'], mp.inputs['Value']); L(nt, mp.outputs['Result'], sky.inputs['Fac'])
msk = node(nt, 'ShaderNodeMapRange'); msk.inputs['From Min'].default_value = 0.585; msk.inputs['From Max'].default_value = 0.62
msk.inputs['To Min'].default_value = 1; msk.inputs['To Max'].default_value = 0
nz2 = node(nt, 'ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value = 10; L(nt, tc.outputs['UV'], nz2.inputs['Vector'])
add = node(nt, 'ShaderNodeMath', operation='ADD'); L(nt, sp.outputs['Y'], add.inputs[0])
nzs = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); nzs.inputs[1].default_value = 0.18; L(nt, nz2.outputs['Fac'], nzs.inputs[0])
L(nt, nzs.outputs['Value'], add.inputs[1]); L(nt, add.outputs['Value'], msk.inputs['Value'])
pic = node(nt, 'ShaderNodeMix', data_type='RGBA')
L(nt, sky.outputs['Color'], pic.inputs['A']); L(nt, rmix.outputs['Result'], pic.inputs['B']); L(nt, msk.outputs['Result'], pic.inputs['Factor'])
oi = node(nt, 'ShaderNodeObjectInfo')
tint = node(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); tint.inputs['Factor'].default_value = 1.0
L(nt, pic.outputs['Result'], tint.inputs['A']); L(nt, oi.outputs['Color'], tint.inputs['B'])
em = node(nt, 'ShaderNodeEmission'); em.inputs['Strength'].default_value = 0.62
L(nt, tint.outputs['Result'], em.inputs['Color'])
L(nt, em.outputs['Emission'], [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0].inputs['Surface'])
bm_.cycles.emission_sampling = 'NONE'
bd.data.materials.append(bm_)

# dust motes
def emissive_mat(name, strength, col=(1, 0.85, 0.6, 1)):
    m = mat(name); nt = m.node_tree
    em = node(nt, 'ShaderNodeEmission'); em.inputs['Strength'].default_value = strength; em.inputs['Color'].default_value = col
    oi, sc = objinfo_red(nt)
    mu = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); mu.inputs[1].default_value = strength
    L(nt, sc.outputs['Red'], mu.inputs[0]); L(nt, mu.outputs['Value'], em.inputs['Strength'])
    L(nt, em.outputs['Emission'], [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0].inputs['Surface'])
    try: m.cycles.emission_sampling = 'NONE'
    except Exception: pass
    return m
mote_m = emissive_mat("mote", 6.0)
motes = []
rng = random.Random(3)
for i in range(34):
    o = uv_sphere(f"mote{i}", (0.006,) * 3, 8, 6); o.data.materials.append(mote_m)
    motes.append(dict(o=o, p=Vector((rng.uniform(-1.1, 1.1), rng.uniform(0.2, 2.1), rng.uniform(0.35, 1.9))),
                      ph=rng.uniform(0, 6.28), sz=rng.uniform(0.7, 1.6)))
    o.scale = (motes[-1]['sz'],) * 3

# caustic patch focused through the jar
cp = bpy.data.objects.new("caustic", bpy.data.meshes.new("cp"))
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=1.0); bm.to_mesh(cp.data); bm.free(); link(cp)
cp.location = (0, -0.7, 0.003); cp.scale = (0.9, 0.5, 1)
cmat = mat("caustic"); nt = cmat.node_tree
tc = node(nt, 'ShaderNodeTexCoord'); vs = node(nt, 'ShaderNodeVectorMath', operation='DISTANCE')
L(nt, tc.outputs['UV'], vs.inputs[0]); vs.inputs[1].default_value = (0.5, 0.5, 0)
rp = node(nt, 'ShaderNodeMapRange'); rp.inputs['From Min'].default_value = 0.0; rp.inputs['From Max'].default_value = 0.5
rp.inputs['To Min'].default_value = 1.0; rp.inputs['To Max'].default_value = 0.0; rp.interpolation_type = 'SMOOTHSTEP'
L(nt, vs.outputs['Value'], rp.inputs['Value'])
vr = node(nt, 'ShaderNodeTexVoronoi'); vr.inputs['Scale'].default_value = 9; vr.feature = 'DISTANCE_TO_EDGE'; L(nt, tc.outputs['UV'], vr.inputs['Vector'])
web = node(nt, 'ShaderNodeMapRange'); web.inputs['From Min'].default_value = 0.0; web.inputs['From Max'].default_value = 0.25
web.inputs['To Min'].default_value = 1.6; web.inputs['To Max'].default_value = 0.5
L(nt, vr.outputs['Distance'], web.inputs['Value'])
mm = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); L(nt, rp.outputs['Result'], mm.inputs[0]); L(nt, web.outputs['Result'], mm.inputs[1])
oi, sc = objinfo_red(nt)
m2 = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); L(nt, mm.outputs['Value'], m2.inputs[0]); L(nt, sc.outputs['Red'], m2.inputs[1])
em = node(nt, 'ShaderNodeEmission'); em.inputs['Color'].default_value = (1.0, 0.72, 0.38, 1); em.inputs['Strength'].default_value = 3.0
tp = node(nt, 'ShaderNodeBsdfTransparent'); mx = node(nt, 'ShaderNodeMixShader')
cl = node(nt, 'ShaderNodeMath', operation='MINIMUM'); cl.inputs[1].default_value = 1.0; L(nt, m2.outputs['Value'], cl.inputs[0])
L(nt, cl.outputs['Value'], mx.inputs['Fac']); L(nt, tp.outputs['BSDF'], mx.inputs[1]); L(nt, em.outputs['Emission'], mx.inputs[2])
L(nt, mx.outputs['Shader'], [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0].inputs['Surface'])
cmat.cycles.emission_sampling = 'NONE'
cp.data.materials.append(cmat); cp.visible_shadow = False

# ---------------------------------------------------------------- lights
def mk_light(name, kind, energy, color, loc, size=1.0):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = color
    if kind == 'AREA': d.size = size
    elif kind == 'SUN': d.angle = math.radians(1.2)
    o = bpy.data.objects.new(name, d); link(o); o.location = loc; o.rotation_mode = 'QUATERNION'
    return o
sun = mk_light("sun", 'SUN', 4.0, (1, 0.8, 0.6), (0, 3.5, 3))
moon = mk_light("moon", 'SUN', 0.0, (0.5, 0.65, 1.0), (0, 3.5, 3))
sky = mk_light("skyarea", 'AREA', 600, (0.8, 0.9, 1.0), (0, 1.9, 3.8), 2.6)
sky.visible_camera = False; aim(sky, (0, 0, 0.8)); sky.data.shape = 'RECTANGLE'; sky.data.size = 2.8; sky.data.size_y = 2.0
fill = mk_light("fill", 'AREA', 60, (1.0, 0.85, 0.7), (-1.6, -3.2, 2.2), 2.5)
aim(fill, (0, 0, 0.7))
rim = mk_light("rim", 'POINT', 0.0, (1, 0.9, 0.8), (0.9, -0.9, 1.3), 0.2)

# ---------------------------------------------------------------- camera
cam_d = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cam_d); link(cam); scene.camera = cam
cam.rotation_mode = 'QUATERNION'
cam_d.sensor_width = 36; cam_d.dof.use_dof = True
HEADW = Vector((0, 0.0, FLOOR + 0.80 + 0.02))
S1, S2, S3 = 5.0 + 1 / 24, 10.0 + 1 / 24, 15.0 + 1 / 24
def shot_id(t): return 0 if t < S1 else (1 if t < S2 else (2 if t < S3 else 3))
def cam_shot(t):
    sid = shot_id(t)
    if sid == 0:
        u = t / 5.0
        pos = Vector((lerp(-0.25, 0.0, ease(u)), lerp(-3.9, -3.1, u), lerp(0.95, 0.9, u)))
        tgt = Vector((0, 0, lerp(0.64, 0.68, u))); return pos, tgt, 55, Vector((0, 0, 0.8)), 4.0
    if sid == 1:   # the rose's point of view, inside the jar
        u = (t - S1) / 5.0
        pos = Vector((lerp(-0.34, -0.31, u), lerp(-0.06, -0.02, u), lerp(0.52, 0.56, u)))
        tgt = Vector((lerp(0.12, 0.2, u), 1.0, lerp(0.88, 0.92, u)))
        # rack focus: petal edge -> window glass -> garden
        fd = seq(t, [(S1, 0.45), (6.4, 0.5), (7.2, 0.55), (8.6, 3.5), (10.0, 3.5)])
        fv = pos + (tgt - pos).normalized() * fd
        return pos, tgt, 30, fv, 2.0
    if sid == 2:   # close on the rose through glass, night & days
        u = (t - S2) / 5.0
        pos = Vector((lerp(0.8, 0.55, u), lerp(-1.9, -1.55, u), lerp(0.9, 0.95, u)))
        tgt = Vector((0, 0, lerp(0.82, 0.8, u))); return pos, tgt, 55, Vector((0, 0.0, 0.84)), 4.5
    u = (t - S3) / 5.0
    pos = Vector((lerp(-1.1, -0.85, u), lerp(-3.4, -3.0, u), lerp(1.0, 1.05, u)))
    tgt = Vector((0, 0, lerp(0.62, 0.66, u))); return pos, tgt, 50, Vector((0, 0, 0.85)), 3.2

# ---------------------------------------------------------------- state functions
def day_phase(t):
    if t <= 4.4: return 0.08 + 0.08 * (t / 4.4)
    if t <= 12.6: return 0.16 + 2.7 * (t - 4.4) / 8.2
    if t <= 15.0: return 2.86 + 0.07 * (t - 12.6) / 2.4
    return 2.93 + 0.21 * smooth((t - 15.0) / 5.0)

def sun_state(t):
    p = day_phase(t); f = p - math.floor(p)
    DAY = 0.78
    if f < DAY:
        fd = f / DAY
        el = math.radians(8 + 58 * math.sin(math.pi * fd))
        az = math.radians(-55 + 110 * fd)
        horizon = smooth(min(1, fd / 0.14)) * smooth(min(1, (1 - fd) / 0.14))
        warm = 1 - smooth(min(1, math.sin(math.pi * fd) / 0.7))
        col = (1.0, lerp(0.95, 0.55, warm), lerp(0.88, 0.3, warm))
        return dict(day=True, w=horizon, el=el, az=az, col=col, warm=warm, f=f, fd=fd)
    fn = (f - DAY) / (1 - DAY)
    el = math.radians(20 + 35 * math.sin(math.pi * fn))
    az = math.radians(50 - 100 * fn)
    return dict(day=False, w=smooth(min(1, fn / 0.15)) * smooth(min(1, (1 - fn) / 0.15)), el=el, az=az, col=(0.5, 0.65, 1.0), warm=0, f=f, fd=0)

def dir_from(el, az):
    # direction FROM the scene TO the sun (sun sits beyond the window, +y)
    return Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el))).normalized()

def sky_tint(t):
    s = sun_state(t)
    if s['day']:
        w = s['w']; warm = s['warm']
        day_col = Vector((lerp(0.95, 1.0, 1 - warm), lerp(0.98, 0.62, warm), lerp(1.0, 0.38, warm)))
        night = Vector((0.04, 0.07, 0.18)); br = lerp(0.12, 1.0, w)
        base = night.lerp(day_col, smooth(min(1, w * 1.5)))
        # near the horizon a rose-pink glow
        pink = Vector((0.95, 0.35, 0.3)) * (0.6 * (1 - w) * (1 if (s['fd'] > 0.5 or s['fd'] < 0.15) else 0))
        return base * br * 1.0 + pink * 0.5
    return Vector((0.025, 0.045, 0.12)) * (1.0 + 0.8 * s['w'])

def age_of(t):
    return clamp(seq(t, [(4.0, 0.0), (5.0, 0.06), (9.0, 0.45), (13.0, 0.8), (16.0, 0.9), (20.0, 0.92)]), 0, 1)

def fog_of(t):
    if t < 4.2: return 0.0
    if t < 14: return 0.5 * smooth((t - 4.2) / 7.5)
    return lerp(0.5, 0.1, smooth((t - 14) / 5.5))

def lid_state(t):
    z = 0.78; yaw = 0.0; tilt = 0.12
    if t < 3.0: z = 0.78; tilt = 0.12 + 0.015 * math.sin(t * 2.2)
    elif t < 3.95:
        u = (t - 3.0) / 0.95; z = 0.78 * (1 - u * u) ; tilt = 0.12 * (1 - u)
    else:
        z = 0.0; tilt = 0.0
        d = t - 3.95
        if d < 0.5: z = 0.016 * math.sin(d / 0.5 * math.pi) * math.exp(-d * 5)
    yaw = seq(t, [(3.2, 0.0), (4.45, 2.2)])
    return z, yaw, tilt

def lerp_v(a, b, u): return Vector(a).lerp(Vector(b), u)

def rose_tilt(p, t):
    """open angle of one petal at time t"""
    age = age_of(t)
    flinch = -0.22 * math.exp(-max(0.0, t - 3.95) / 0.5) if t >= 3.95 else 0.0
    # slow, hopeful reach (petals lifting) while it looks outward, sagging as time passes
    reach = 0.12 * math.sin(math.pi * clamp((t - 5.2) / 3.2, 0, 1)) * (1 - p['layer'] * 0.15)
    breath = 0.025 * math.sin(t * 1.7 + p['ph'])
    return p['tilt0'] + p['dg'] * age ** 1.2 + flinch + breath + p['aoff'] * age - reach

def write_all():
    FRAMES = range(1, TOTAL + 1)
    floor_info = {}
    for ii, tf in FALL.items():
        rr = random.Random(ii * 7 + 1)
        a = rr.uniform(0, 6.28); r = rr.uniform(0.05, 0.26)
        floor_info[ii] = (Vector((math.cos(a) * r, math.sin(a) * r, FLOOR + 0.012)), rr.uniform(0, 6.28), rr)
    for f in FRAMES:
        t = T(f)
        age = age_of(t)
        # --- rose root: lean toward the window, slight sway
        lean = 0.0
        lean = seq(t, [(0, 0.0), (4.0, 0.02), (6.0, 0.075), (9.0, 0.1), (13.0, 0.115), (16.0, 0.09), (20.0, 0.085)])
        rose_root.rotation_euler = (-lean + 0.006 * math.sin(t * 0.9), 0.012 * math.sin(t * 0.7 + 1), 0)
        kf(rose_root, 'rotation_euler', f, 0)
        head.rotation_euler = (-0.1 * seq(t, [(10, 0.0), (14, 1.0), (20, 1.0)]) * 0.9, 0, 0.06 * math.sin(t * 0.5)); kf(head, 'rotation_euler', f, 0)
        # --- petals
        for ii, p in enumerate(petals):
            tilt = rose_tilt(p, t)
            p['pv'].rotation_euler = (-tilt, 0, p['phi']); kf(p['pv'], 'rotation_euler', f, 0)
            pa = clamp(age + (p['layer'] - 1) * 0.07 + p['aoff'], 0, 1)
            p['po'].color = (pa, 0, 0, 1); kf(p['po'], 'color', f, 0)
            if ii in FALL:
                s = 1.0 if t < FALL[ii] else 0.0001
                p['po'].scale = (s, s, s); kf(p['po'], 'scale', f, 0)
        for lf in leaves:
            la = clamp(age + 0.1, 0, 1)
            lf['pv'].rotation_euler = (-(lf['tilt0'] + 0.9 * la ** 1.3), 0, lf['ang']); kf(lf['pv'], 'rotation_euler', f, 0)
            lf['lo'].color = (la, 0, 0, 1); kf(lf['lo'], 'color', f, 0)
        for o_ in (stem, hip):
            o_.color = (clamp(age + 0.1, 0, 1), 0, 0, 1); kf(o_, 'color', f, 0)
        # --- lid
        z, yaw, tilt = lid_state(t)
        lid.location = (0, 0, z); lid.rotation_euler = (tilt, 0, yaw); kf(lid, 'location', f, 0); kf(lid, 'rotation_euler', f, 0)
        # --- mist
        jar.color = (fog_of(t), 0, 0, 1); kf(jar, 'color', f, 0)
        # --- lights & sky
        s = sun_state(t)
        d = dir_from(s['el'], s['az'])
        if s['day']:
            sun.rotation_quaternion = (-d).to_track_quat('-Z', 'Y'); sun.data.color = s['col']
            sun.data.energy = 3.0 * s['w'] ** 0.7; moon.data.energy = 0.0
        else:
            moon.rotation_quaternion = (-d).to_track_quat('-Z', 'Y'); moon.data.energy = 4.5 * s['w'] ** 0.6; sun.data.energy = 0.0
        sun.data.keyframe_insert('energy', frame=f); sun.data.keyframe_insert('color', frame=f)
        moon.data.keyframe_insert('energy', frame=f)
        sun.keyframe_insert('rotation_quaternion', frame=f); moon.keyframe_insert('rotation_quaternion', frame=f)
        tint = sky_tint(t)
        bd.color = (tint.x, tint.y, tint.z, 1); kf(bd, 'color', f, 0)
        sky.data.color = (clamp(0.4 + tint.x, 0, 1), clamp(0.45 + tint.y * 0.8, 0, 1), clamp(0.55 + tint.z * 0.8, 0, 1))
        sky.data.energy = 120 + 380 * (tint.x + tint.y + tint.z) / 3.0
        sky.data.keyframe_insert('energy', frame=f); sky.data.keyframe_insert('color', frame=f)
        fill.data.energy = 55 * (0.4 + 0.6 * (1.0 if s['day'] else 0.2)) * (0.4 + 0.6 * clamp(1 - age * 0.5, 0, 1))
        fill.data.keyframe_insert('energy', frame=f)
        # dawn warm finish: rim light kicks in during the last beat
        rim.data.energy = 90.0 * smooth((t - 15.5) / 3.0); rim.data.keyframe_insert('energy', frame=f)
        # motes
        glow = (s['w'] if s['day'] else 0.15 * s['w']) ** 0.8
        for m_ in motes:
            q = m_['p']; ph = m_['ph']
            m_['o'].location = (q.x + 0.12 * math.sin(t * 0.5 + ph) + 0.05 * math.sin(t * 1.3 + ph * 2),
                                q.y + 0.1 * math.sin(t * 0.37 + ph * 3), q.z + 0.07 * math.sin(t * 0.6 + ph) - 0.015 * t)
            kf(m_['o'], 'location', f, 0)
            inside = 1.0 if abs(m_['o'].location.x) < 1.5 else 0.0
            m_['o'].color = (glow * inside * (0.6 + 0.4 * math.sin(t * 2 + ph)), 0, 0, 1); kf(m_['o'], 'color', f, 0)
        # caustic patch
        dd = Vector((-d.x, -d.y, 0)).normalized() if (d.x != 0 or d.y != 0) else Vector((0, -1, 0))
        cp.location = (dd.x * 0.75, dd.y * 0.75, 0.003)
        cp.rotation_euler = (0, 0, math.atan2(dd.y, dd.x) + math.pi / 2)
        el = s['el']; k = 1.0 / max(0.25, math.tan(el)) * 0.6
        cp.scale = (0.5 + 0.35 * k, 0.5 + 0.5 * clamp(k, 0.5, 2.2), 1)
        cint = (s['w'] if s['day'] else 0.0) * 0.85 * lerp(0.6, 1.0, s['warm'])
        cp.color = (cint, 0, 0, 1)
        kf(cp, 'location', f, 0); kf(cp, 'rotation_euler', f, 0); kf(cp, 'scale', f, 0); kf(cp, 'color', f, 0)
        # camera
        pos, tg, lens, fv, fst = cam_shot(t)
        cam.location = pos; cam.rotation_quaternion = (tg - pos).to_track_quat('-Z', 'Y')
        cam_d.lens = lens; cam_d.dof.focus_distance = max(0.1, (fv - pos).length); cam_d.dof.aperture_fstop = fst
        cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_quaternion', frame=f)
        cam_d.keyframe_insert('lens', frame=f); cam_d.dof.keyframe_insert('focus_distance', frame=f)
        cam_d.dof.keyframe_insert('aperture_fstop', frame=f)
    # --- fallen petals: need the attached petal's world matrix at the moment of release
    for ii, tf in FALL.items():
        fr = int(round(F(tf)))
        scene.frame_set(fr - 1); bpy.context.view_layer.update()
        mw = petals[ii]['po'].matrix_world.copy()
        p0 = mw.to_translation(); q0 = mw.to_quaternion(); sc0 = mw.to_scale()
        end_pos, yaw, rr = floor_info[ii]
        qflat = Quaternion((0, 0, 1), yaw) @ Euler((math.pi / 2, 0, 0), 'XYZ').to_quaternion()
        dur = rr.uniform(2.1, 2.7)
        tumble_ax = Vector((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(-0.3, 0.3))).normalized()
        fo = fallers[ii]
        for f in range(1, TOTAL + 1):
            t = T(f)
            if t < tf - 1 / FPS:
                fo.scale = (0.0001,) * 3; fo.location = p0; fo.rotation_quaternion = q0
            else:
                u = clamp((t - tf) / dur, 0, 1)
                g = u ** 0.9 * (1 - 0.25 * (1 - u) ** 3) if u < 1 else 1.0   # drag then settle
                zz = lerp(p0.z, end_pos.z, g)
                fl = 0.07 * math.sin(2 * math.pi * 1.1 * (t - tf)) * (1 - g)
                xx = lerp(p0.x, end_pos.x, smooth(u)) + fl * (1 if ii % 2 else -1)
                yy = lerp(p0.y, end_pos.y, smooth(u)) + fl * 0.6
                fo.location = (xx, yy, zz)
                base_q = q0.slerp(qflat, smooth(clamp(u * 1.15, 0, 1)))
                tum = 1.6 * math.sin(2 * math.pi * 0.8 * (t - tf)) * (1 - smooth(u))
                fo.rotation_quaternion = base_q @ Quaternion(tumble_ax, tum)
                s0 = sc0.x * 0.8; fo.scale = (s0, s0, s0)
                if u >= 1.0:
                    fo.location = end_pos; fo.rotation_quaternion = qflat
            fo.keyframe_insert('location', frame=f); fo.keyframe_insert('rotation_quaternion', frame=f); fo.keyframe_insert('scale', frame=f)
        fo.color = (clamp(age_of(tf) + 0.05, 0, 1), 0, 0, 1)
        for f in range(1, TOTAL + 1):
            fo.color = (clamp(age_of(T(f)) + 0.1, 0, 1), 0, 0, 1); fo.keyframe_insert('color', frame=f)
    for o in bpy.data.objects: set_interp(o, 'LINEAR')
    set_interp(cam, 'CONSTANT')
    # camera data (lens/focus/fstop) constant too
    for ob in (cam_d,):
        pass

# ---------------------------------------------------------------- finalise
for m_ in bpy.data.materials:
    if not m_.node_tree: continue
    for n_ in m_.node_tree.nodes:
        if n_.type == 'BSDF_PRINCIPLED':
            try: n_.subsurface_method = 'BURLEY'
            except Exception: pass
write_all()

# camera lens/focus/fstop interpolation: make constant (cuts)
for dat in (cam_d, cam_d.dof):
    pass
ad = cam_d.animation_data
if ad and ad.action:
    try:
        for layer in ad.action.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation = 'CONSTANT'
    except Exception as e:
        print("cam data interp", e)

if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    f0 = int(args[0]) if len(args) > 0 else 1
    f1 = int(args[1]) if len(args) > 1 else f0
    step = int(args[2]) if len(args) > 2 else 1
    for f in range(f0, f1 + 1, step):
        scene.frame_set(f)
        scene.render.filepath = f"{OUT}{f:04d}.png"
        bpy.ops.render.render(write_still=True)
        print("rendered", f, flush=True)
