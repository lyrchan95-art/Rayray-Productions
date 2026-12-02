
# =====================================================================================
# KITTEN, "Waiting at the Door" -- scene body (appended to common.py by build.sh)
# =====================================================================================
def seq(t, pts):
    """smooth eased interpolation through (time, value) keyframes (scalar values)"""
    if t <= pts[0][0]:
        return pts[0][1]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t <= t1:
            return lerp(v0, v1, smooth((t - t0) / max(1e-6, t1 - t0)))
    return pts[-1][1]

def pulse(t, a, b, c, d):
    """0 -> 1 between a..b, hold to c, back to 0 by d"""
    if t < a or t > d: return 0.0
    if t < b: return smooth((t - a) / (b - a))
    if t <= c: return 1.0
    return 1.0 - smooth((t - c) / (d - c))

def blink_curve(t, times, dur=0.22):
    c = 0.0
    for b in times:
        d = (t - b) / dur
        if 0 <= d <= 1:
            c = max(c, 1 - abs(2 * d - 1))
    return c

noise.seed_set(5)

# ---------------------------------------------------------------- world / render tweaks
world = bpy.data.worlds.new("W"); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.012, 0.02, 0.04, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
scene.view_settings.exposure = 0.45
cy.max_bounces = 5; cy.diffuse_bounces = 3

# ---------------------------------------------------------------- materials
def fur_material(name, base, stripe, white=(0.93, 0.9, 0.85, 1), tabby=True, white_front=True, stripe_dir='Z',
                 stripe_scale=14.0, stripe_amt=0.38, white_lo=0.05, white_hi=0.09):
    m = mat(name); nt = m.node_tree
    b = principled(m, base, 0.7, Subsurface_Weight=0.25, Subsurface_Scale=0.02, Sheen_Weight=1.0, Sheen_Roughness=0.3,
                   Specular_IOR_Level=0.25)
    b.subsurface_method = 'BURLEY'
    tc = node(nt, 'ShaderNodeTexCoord')
    sep = node(nt, 'ShaderNodeSeparateXYZ'); L(nt, tc.outputs['Object'], sep.inputs['Vector'])
    n1 = node(nt, 'ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 7; n1.inputs['Detail'].default_value = 5
    L(nt, tc.outputs['Object'], n1.inputs['Vector'])
    mx = node(nt, 'ShaderNodeMix', data_type='RGBA')
    mx.inputs['A'].default_value = base
    mx.inputs['B'].default_value = (base[0] * 0.8, base[1] * 0.78, base[2] * 0.75, 1)
    L(nt, n1.outputs['Fac'], mx.inputs['Factor'])
    col = mx.outputs['Result']
    if tabby:
        wv = node(nt, 'ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = stripe_dir
        wv.inputs['Scale'].default_value = stripe_scale; wv.inputs['Distortion'].default_value = 4.0
        wv.inputs['Detail'].default_value = 2.0
        L(nt, tc.outputs['Object'], wv.inputs['Vector'])
        cr = node(nt, 'ShaderNodeMapRange')
        cr.inputs['From Min'].default_value = 0.55; cr.inputs['From Max'].default_value = 0.7
        L(nt, wv.outputs['Fac'], cr.inputs['Value'])
        mul = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); mul.inputs[1].default_value = stripe_amt
        L(nt, cr.outputs['Result'], mul.inputs[0])
        ms = node(nt, 'ShaderNodeMix', data_type='RGBA'); L(nt, col, ms.inputs['A']); ms.inputs['B'].default_value = stripe
        L(nt, mul.outputs['Value'], ms.inputs['Factor']); col = ms.outputs['Result']
    if white_front:
        # chest / muzzle / paws are white: low and toward -Y
        wm = node(nt, 'ShaderNodeMapRange'); wm.inputs['From Min'].default_value = white_lo; wm.inputs['From Max'].default_value = white_hi
        neg = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); neg.inputs[1].default_value = -1.0
        L(nt, sep.outputs['Y'], neg.inputs[0]); L(nt, neg.outputs['Value'], wm.inputs['Value'])
        mw = node(nt, 'ShaderNodeMix', data_type='RGBA'); L(nt, col, mw.inputs['A']); mw.inputs['B'].default_value = white
        L(nt, wm.outputs['Result'], mw.inputs['Factor']); col = mw.outputs['Result']
    L(nt, col, b.inputs['Base Color'])
    nb_ = node(nt, 'ShaderNodeTexNoise'); nb_.inputs['Scale'].default_value = 420; nb_.inputs['Detail'].default_value = 4
    L(nt, tc.outputs['Object'], nb_.inputs['Vector'])
    bp = node(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.2; bp.inputs['Distance'].default_value = 0.002
    L(nt, nb_.outputs['Fac'], bp.inputs['Height']); L(nt, bp.outputs['Normal'], b.inputs['Normal'])
    return m

def cloth_material(name, color):
    m = mat(name); nt = m.node_tree
    b = principled(m, color, 0.55, Sheen_Weight=0.5, Specular_IOR_Level=0.4, Coat_Weight=0.35, Coat_Roughness=0.25)
    tc = node(nt, 'ShaderNodeTexCoord')
    nb_ = node(nt, 'ShaderNodeTexNoise'); nb_.inputs['Scale'].default_value = 90; nb_.inputs['Detail'].default_value = 3
    L(nt, tc.outputs['Object'], nb_.inputs['Vector'])
    bp = node(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.25; bp.inputs['Distance'].default_value = 0.003
    L(nt, nb_.outputs['Fac'], bp.inputs['Height']); L(nt, bp.outputs['Normal'], b.inputs['Normal'])
    return m

MAT_PINK = mat("pink"); principled(MAT_PINK, (0.95, 0.5, 0.55, 1), 0.5, Subsurface_Weight=0.5, Subsurface_Scale=0.01)
MAT_MOUTH = mat("mouth"); principled(MAT_MOUTH, (0.1, 0.02, 0.02, 1), 0.4)
MAT_TONGUE = mat("tongue"); principled(MAT_TONGUE, (0.9, 0.3, 0.38, 1), 0.4, Subsurface_Weight=0.5)
MAT_WHISK = mat("whisk"); principled(MAT_WHISK, (0.95, 0.95, 0.95, 1), 0.3)
MAT_CATCH = mat("catch")
_o = [n for n in MAT_CATCH.node_tree.nodes if n.type == 'OUTPUT_MATERIAL'][0]
_e = node(MAT_CATCH.node_tree, 'ShaderNodeEmission'); _e.inputs['Strength'].default_value = 30.0
L(MAT_CATCH.node_tree, _e.outputs['Emission'], _o.inputs['Surface'])

FUR_KIT = fur_material("kit_fur", (0.93, 0.55, 0.22, 1), (0.55, 0.22, 0.07, 1), stripe_scale=14)
FUR_KIT_HEAD = fur_material("kit_head", (0.93, 0.55, 0.22, 1), (0.55, 0.22, 0.07, 1), stripe_dir='X', stripe_scale=16, white_lo=0.118, white_hi=0.135)
FUR_MAMA = fur_material("mama_fur", (0.45, 0.47, 0.54, 1), (0.2, 0.22, 0.28, 1), stripe_scale=14)
FUR_MAMA_HEAD = fur_material("mama_head", (0.45, 0.47, 0.54, 1), (0.2, 0.22, 0.28, 1), stripe_dir='X', stripe_scale=16, white_lo=0.118, white_hi=0.135)
FUR_PAPA = fur_material("papa_fur", (0.09, 0.09, 0.11, 1), (0.03, 0.03, 0.04, 1), tabby=False, white_front=True)
FUR_PAPA_HEAD = fur_material("papa_head", (0.09, 0.09, 0.11, 1), (0.03, 0.03, 0.04, 1), tabby=False, white_front=True, white_lo=0.118, white_hi=0.135)
COAT_MAMA = cloth_material("coat_mama", (0.95, 0.72, 0.12, 1))
COAT_PAPA = cloth_material("coat_papa", (0.14, 0.24, 0.45, 1))
EYE_KIT = eye_material("eye_kit", (0.2, 0.5, 0.18, 1))
EYE_MAMA = eye_material("eye_mama", (0.55, 0.38, 0.1, 1))
EYE_PAPA = eye_material("eye_papa", (0.2, 0.4, 0.55, 1))

# ---------------------------------------------------------------- the cat rig
class Cat:
    def __init__(self, tag, scale, fur, fur_head, eye, coat=None, ear_inner=MAT_PINK):
        self.tag = tag; self.s = scale
        self.root = bpy.data.objects.new(tag + "_root", None); link(self.root)
        self.hips = bpy.data.objects.new(tag + "_hips", None); link(self.hips); self.hips.parent = self.root
        body_mat = coat or fur
        # body (pear)
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=1.0)
        for v in bm.verts:
            z = v.co.z; w = 1.0 + 0.10 * (-z) - 0.04 * max(z, 0) ** 2
            v.co = Vector((v.co.x * 0.125 * w, v.co.y * 0.118 * w, 0.15 + z * 0.14))
        me = bpy.data.meshes.new(tag + "_body"); bm.to_mesh(me); bm.free()
        for p in me.polygons: p.use_smooth = True
        self.body = bpy.data.objects.new(tag + "_body", me); link(self.body); self.body.parent = self.hips
        me.materials.append(body_mat); add_subsurf(self.body, 1)
        # coat gets a hem skirt so it reads as a raincoat
        if coat:
            hem = uv_sphere(tag + "_hem", (0.145, 0.135, 0.07), 48, 16, (0, 0, 0.07))
            hem.parent = self.hips; hem.data.materials.append(coat)
        # neck/head
        self.neck = bpy.data.objects.new(tag + "_neck", None); link(self.neck); self.neck.parent = self.hips
        self.neck.location = (0, -0.01, 0.27)
        hbm = bmesh.new(); bmesh.ops.create_uvsphere(hbm, u_segments=72, v_segments=36, radius=1.0)
        for v in hbm.verts:
            hbm_z = v.co.z
            v.co = Vector((v.co.x * 0.165, v.co.y * 0.148 * (1 - 0.06 * max(-hbm_z, 0)), hbm_z * 0.136 - 0.0))
        hme = bpy.data.meshes.new(tag + "_head"); hbm.to_mesh(hme); hbm.free()
        for p in hme.polygons: p.use_smooth = True
        self.head = bpy.data.objects.new(tag + "_head", hme); link(self.head); self.head.parent = self.neck
        self.head.location = (0, 0, 0.13)
        hme.materials.append(fur_head); add_subsurf(self.head, 1)
        bpy.context.view_layer.objects.active = self.head
        for m_ in list(self.head.modifiers):
            try: bpy.ops.object.modifier_apply(modifier=m_.name)
            except Exception: pass
        # cheeks
        for sg in (-1, 1):
            ch = uv_sphere(f"{tag}_cheek{sg}", (0.06, 0.05, 0.05), 24, 12, (sg * 0.1, -0.06, -0.05))
            ch.parent = self.head; ch.data.materials.append(fur_head)
        # muzzle + nose
        mz = uv_sphere(tag + "_muzzle", (0.07, 0.05, 0.045), 32, 16, (0, -0.125, -0.045))
        mz.parent = self.head; mz.data.materials.append(fur_head)
        ns = uv_sphere(tag + "_nose", (0.019, 0.013, 0.014), 24, 12, (0, -0.172, -0.026))
        ns.parent = self.head; ns.data.materials.append(MAT_PINK)
        # ears
        self.ears = []
        for sg in (-1, 1):
            piv = bpy.data.objects.new(f"{tag}_earpiv{sg}", None); link(piv); piv.parent = self.head
            piv.location = (sg * 0.088, 0.0, 0.098)
            prof = [(0.058, 0.0), (0.05, 0.03), (0.036, 0.065), (0.016, 0.1), (0.0, 0.118)]
            ear = lathe(f"{tag}_ear{sg}", prof, 20); ear.parent = piv; ear.data.materials.append(fur_head)
            ear.scale = (1.0, 0.45, 1.0); add_subsurf(ear, 1)
            inner = lathe(f"{tag}_earin{sg}", [(0.04, 0.012), (0.03, 0.04), (0.014, 0.075), (0.0, 0.092)], 16)
            inner.parent = piv; inner.data.materials.append(ear_inner)
            inner.scale = (1.0, 0.3, 1.0); inner.location = (0, -0.018, 0.0); add_subsurf(inner, 1)
            self.ears.append(piv)
        # eyes
        self.eye_sock, self.eyes, self.lids = [], [], []
        for sg in (-1, 1):
            sock = bpy.data.objects.new(f"{tag}_sock{sg}", None); link(sock); sock.parent = self.head
            sock.location = (sg * 0.066, -0.122, 0.018)
            ball = uv_sphere(f"{tag}_eye{sg}", (0.043, 0.035, 0.048), 40, 20); ball.parent = sock
            ball.data.materials.append(eye)
            c1 = uv_sphere(f"{tag}_c1{sg}", (0.0095,) * 3, 16, 8); c1.parent = ball
            c1.location = (-0.013 * -sg * -1 if False else -0.014, -0.031, 0.02); c1.data.materials.append(MAT_CATCH)
            c2 = uv_sphere(f"{tag}_c2{sg}", (0.0045,) * 3, 12, 6); c2.parent = ball
            c2.location = (0.016, -0.033, -0.018); c2.data.materials.append(MAT_CATCH)
            piv = bpy.data.objects.new(f"{tag}_lidpiv{sg}", None); link(piv); piv.parent = sock
            bmc = bmesh.new(); bmesh.ops.create_uvsphere(bmc, u_segments=40, v_segments=20, radius=1.0)
            lim = math.cos(math.radians(70))
            bmesh.ops.delete(bmc, geom=[v for v in bmc.verts if v.co.z < lim], context='VERTS')
            for v in bmc.verts:
                v.co = Vector((v.co.x * 0.047, v.co.y * 0.039, v.co.z * 0.052))
            mc = bpy.data.meshes.new(f"{tag}_lid{sg}"); bmc.to_mesh(mc); bmc.free()
            for p in mc.polygons: p.use_smooth = True
            lid = bpy.data.objects.new(f"{tag}_lid{sg}", mc); link(lid); lid.parent = piv
            mc.materials.append(fur_head)
            sol = lid.modifiers.new("sol", 'SOLIDIFY'); sol.thickness = 0.004; sol.offset = 1
            self.eye_sock.append(sock); self.eyes.append(ball); self.lids.append(piv)
        # whiskers
        for sg in (-1, 1):
            for k in range(3):
                bmw = bmesh.new()
                bmesh.ops.create_cone(bmw, cap_ends=False, segments=5, radius1=0.0011, radius2=0.0002, depth=0.11)
                bmesh.ops.translate(bmw, vec=(0, 0, 0.055), verts=bmw.verts)
                mw = bpy.data.meshes.new(f"{tag}_wh{sg}{k}"); bmw.to_mesh(mw); bmw.free()
                wh = bpy.data.objects.new(f"{tag}_wh{sg}{k}", mw); link(wh); wh.parent = self.head
                wh.location = (sg * 0.05, -0.15, -0.04 + k * 0.012)
                wh.rotation_euler = (math.radians(90 + (k - 1) * 8), 0, sg * math.radians(-80 - 12 * (k - 1)) )
                wh.rotation_euler = (math.radians(100 - 8 * k) , 0, 0)
                wh.rotation_mode = 'XYZ'
                wh.rotation_euler = Euler((0, math.radians(90 + (1 - k) * 12) * 1.0, 0), 'XYZ')
                wh.rotation_euler = Euler((math.radians((k - 1) * -10), math.radians(sg * (90 + (1 - k) * 14)), 0), 'XYZ')
                wh.data.materials.append(MAT_WHISK)
        # mouth tube (shape keys) + open mouth
        self._mouth(fur_head)
        # haunches + feet
        for sg in (-1, 1):
            hh = uv_sphere(f"{tag}_haunch{sg}", (0.075, 0.09, 0.075), 32, 16, (sg * 0.1, 0.01, 0.075))
            hh.parent = self.hips; hh.data.materials.append(fur if not coat else coat)
        self.feet = []
        for sg in (-1, 1):
            f = uv_sphere(f"{tag}_foot{sg}", (0.052, 0.082, 0.036), 28, 14); f.parent = self.root
            f.location = (sg * 0.088, -0.07, 0.03); f.data.materials.append(fur_head); self.feet.append(f)
        # arms (forelegs)
        self.arm_piv = []
        for sg in (-1, 1):
            piv = bpy.data.objects.new(f"{tag}_sh{sg}", None); link(piv); piv.parent = self.hips
            piv.location = (sg * 0.118, -0.04, 0.215)
            arm = uv_sphere(f"{tag}_arm{sg}", (0.036, 0.04, 0.095), 28, 14); arm.parent = piv
            arm.location = (sg * 0.006, 0, -0.075); arm.data.materials.append(coat or fur)
            hand = uv_sphere(f"{tag}_hand{sg}", (0.042, 0.048, 0.04), 24, 12); hand.parent = piv
            hand.location = (sg * 0.008, -0.004, -0.155); hand.data.materials.append(fur_head)
            self.arm_piv.append(piv)
        # tail chain
        self.tail = []
        parent = self.hips
        for i in range(6):
            bmt = bmesh.new()
            r1 = 0.026 - i * 0.002; r2 = 0.024 - i * 0.002
            bmesh.ops.create_cone(bmt, cap_ends=True, segments=14, radius1=r1, radius2=r2, depth=0.075)
            bmesh.ops.translate(bmt, vec=(0, 0, 0.0375), verts=bmt.verts)
            bmesh.ops.create_uvsphere(bmt, u_segments=14, v_segments=8, radius=r1)
            mt = bpy.data.meshes.new(f"{tag}_tail{i}"); bmt.to_mesh(mt); bmt.free()
            for p in mt.polygons: p.use_smooth = True
            seg = bpy.data.objects.new(f"{tag}_tail{i}", mt); link(seg); seg.parent = parent
            seg.location = (0, 0.1, 0.07) if i == 0 else (0, 0, 0.075)
            mt.materials.append(fur if not coat else fur_head)
            self.tail.append(seg); parent = seg
        tip = uv_sphere(tag + "_tailtip", (0.019, 0.019, 0.026), 16, 8); tip.parent = self.tail[-1]
        tip.location = (0, 0, 0.078); tip.data.materials.append(fur_head)

    def _mouth(self, fur_head):
        head = self.head
        stations, ring, rad = 22, 7, 0.0032
        def shape(w, k, droop=0.0):
            pts = []
            for i in range(stations):
                u = i / (stations - 1) * 2 - 1
                x = u * w
                z = -0.07 - 0.012 * math.sin(math.pi * abs(u)) * (1 - k) + k * 0.026 * u * u + droop
                pts.append((x, z))
            return pts
        shapes = {"neutral": shape(0.034, 0.0), "smile": shape(0.052, 1.0), "frown": shape(0.04, -0.8, 0.008)}
        def proj(pt):
            hit, loc, nrm, idx = head.ray_cast(Vector((pt[0], -1.0, pt[1])), Vector((0, 1, 0)))
            return (loc if hit else Vector((pt[0], -0.14, pt[1]))), (nrm if hit else Vector((0, -1, 0)))
        def tube(pts):
            vs = []
            for p in pts:
                c, n_ = proj(p)
                t_ = Vector((1, 0, 0)); b_ = n_.cross(t_).normalized()
                for k in range(ring):
                    a = 2 * math.pi * k / ring
                    vs.append(c + (math.cos(a) * b_ + math.sin(a) * n_) * rad - n_ * 0.001)
            return vs
        base = tube(shapes["neutral"]); faces = []
        for s_ in range(stations - 1):
            for k in range(ring):
                a = s_ * ring + k; b = s_ * ring + (k + 1) % ring
                faces.append((a, b, b + ring, a + ring))
        mo = mesh_obj(self.tag + "_mouth", base, faces); mo.parent = head; mo.data.materials.append(MAT_MOUTH)
        mo.shape_key_add(name="Basis")
        for nm, pts in shapes.items():
            if nm == "neutral": continue
            sk = mo.shape_key_add(name=nm)
            for i, v in enumerate(tube(pts)): sk.data[i].co = v
        self.mouth = mo
        hit, loc, nrm, idx = head.ray_cast(Vector((0, -1.0, -0.08)), Vector((0, 1, 0)))
        oy = (loc.y if hit else -0.14) + 0.004
        self.mouthO = uv_sphere(self.tag + "_mouthO", (0.03, 0.016, 0.034), 24, 12); self.mouthO.parent = head
        self.mouthO.location = (0, oy, -0.082); self.mouthO.data.materials.append(MAT_MOUTH)
        self.tongue = uv_sphere(self.tag + "_tongue", (0.017, 0.01, 0.012), 16, 8); self.tongue.parent = head
        self.tongue.location = (0, oy - 0.006, -0.1); self.tongue.data.materials.append(MAT_TONGUE)

# ---------------------------------------------------------------- characters
kit = Cat("kit", 1.0, FUR_KIT, FUR_KIT_HEAD, EYE_KIT)
mama = Cat("mama", 2.3, FUR_MAMA, FUR_MAMA_HEAD, EYE_MAMA, coat=COAT_MAMA)
papa = Cat("papa", 2.6, FUR_PAPA, FUR_PAPA_HEAD, EYE_PAPA, coat=COAT_PAPA)

# ---------------------------------------------------------------- the room
ROOM_X, ROOM_Y0, ROOM_Y1, ROOM_H = 1.7, -1.8, 2.5, 2.7
def box(name, size, loc, material, rot=(0, 0, 0), bevel=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); link(o); o.location = loc; o.rotation_euler = rot
    me.materials.append(material)
    if bevel:
        m = o.modifiers.new("bev", 'BEVEL'); m.width = bevel; m.segments = 2
    for p in me.polygons: p.use_smooth = False
    return o

# floor: wood planks along Y
MAT_FLOOR = mat("floor"); _nt = MAT_FLOOR.node_tree
_b = principled(MAT_FLOOR, (0.35, 0.2, 0.1, 1), 0.38, Coat_Weight=0.25, Coat_Roughness=0.2, Specular_IOR_Level=0.5)
_tc = node(_nt, 'ShaderNodeTexCoord'); _mp = node(_nt, 'ShaderNodeMapping')
_mp.inputs['Rotation'].default_value = (0, 0, math.radians(90))
L(_nt, _tc.outputs['Object'], _mp.inputs['Vector'])
_br = node(_nt, 'ShaderNodeTexBrick'); _br.offset = 0.5; _br.inputs['Scale'].default_value = 1.0
_br.inputs['Mortar Size'].default_value = 0.004; _br.inputs['Bias'].default_value = 0.0
_br.inputs['Brick Width'].default_value = 1.6; _br.inputs['Row Height'].default_value = 0.14
_br.inputs['Color1'].default_value = (0.42, 0.25, 0.12, 1); _br.inputs['Color2'].default_value = (0.3, 0.17, 0.08, 1)
_br.inputs['Mortar'].default_value = (0.05, 0.03, 0.02, 1)
L(_nt, _mp.outputs['Vector'], _br.inputs['Vector'])
_gn = node(_nt, 'ShaderNodeTexNoise'); _gn.inputs['Scale'].default_value = 7; _gn.inputs['Detail'].default_value = 8
_gm = node(_nt, 'ShaderNodeMapping'); _gm.inputs['Scale'].default_value = (1, 14, 1)
L(_nt, _tc.outputs['Object'], _gm.inputs['Vector']); L(_nt, _gm.outputs['Vector'], _gn.inputs['Vector'])
_mx = node(_nt, 'ShaderNodeMix', data_type='RGBA'); L(_nt, _br.outputs['Color'], _mx.inputs['A'])
_mx.inputs['B'].default_value = (0.12, 0.06, 0.03, 1); L(_nt, _gn.outputs['Fac'], _mx.inputs['Factor'])
_mx.inputs['Factor'].default_value = 0.0
L(_nt, _br.outputs['Color'], _b.inputs['Base Color'])
_bp = node(_nt, 'ShaderNodeBump'); _bp.inputs['Strength'].default_value = 0.5; _bp.inputs['Distance'].default_value = 0.004
L(_nt, _br.outputs['Fac'], _bp.inputs['Height']); L(_nt, _bp.outputs['Normal'], _b.inputs['Normal'])
_rg = node(_nt, 'ShaderNodeMapRange'); _rg.inputs['To Min'].default_value = 0.25; _rg.inputs['To Max'].default_value = 0.6
L(_nt, _gn.outputs['Fac'], _rg.inputs['Value']); L(_nt, _rg.outputs['Result'], _b.inputs['Roughness'])
floor = box("floor", (ROOM_X * 2, ROOM_Y1 - ROOM_Y0, 0.1), (0, (ROOM_Y0 + ROOM_Y1) / 2, -0.05), MAT_FLOOR)

# wallpaper + wainscot
MAT_WALL = mat("wallpaper"); _nt = MAT_WALL.node_tree
_b = principled(MAT_WALL, (0.2, 0.42, 0.42, 1), 0.85, Sheen_Weight=0.2)
_tc = node(_nt, 'ShaderNodeTexCoord')
_wv = node(_nt, 'ShaderNodeTexWave'); _wv.wave_type = 'BANDS'; _wv.bands_direction = 'X'; _wv.inputs['Scale'].default_value = 7
_wv.inputs['Distortion'].default_value = 0.0
L(_nt, _tc.outputs['Object'], _wv.inputs['Vector'])
_cr = node(_nt, 'ShaderNodeValToRGB'); _cr.color_ramp.elements[0].color = (0.16, 0.34, 0.36, 1)
_cr.color_ramp.elements[1].color = (0.24, 0.5, 0.48, 1)
L(_nt, _wv.outputs['Fac'], _cr.inputs['Fac']); L(_nt, _cr.outputs['Color'], _b.inputs['Base Color'])
noise_bump(_nt, _b, 220, 0.15, 0.002, 3, _tc.outputs['Object'])
MAT_PAINT = mat("wainscot"); principled(MAT_PAINT, (0.82, 0.78, 0.66, 1), 0.6)
MAT_TRIM = mat("trim"); principled(MAT_TRIM, (0.9, 0.88, 0.82, 1), 0.45)
MAT_CEIL = mat("ceiling"); principled(MAT_CEIL, (0.75, 0.74, 0.7, 1), 0.9)
HT = 1.0  # wainscot height
for (nm, size, loc) in (
        ("wall_back_l", (ROOM_X - 0.5, 0.1, ROOM_H), (-(ROOM_X + 0.5) / 2, ROOM_Y1 + 0.05, ROOM_H / 2)),
        ("wall_back_r", (ROOM_X - 0.5, 0.1, ROOM_H), ((ROOM_X + 0.5) / 2, ROOM_Y1 + 0.05, ROOM_H / 2)),
        ("wall_back_t", (1.0, 0.1, ROOM_H - 2.18), (0, ROOM_Y1 + 0.05, 2.18 + (ROOM_H - 2.18) / 2)),
        ("wall_left", (0.1, ROOM_Y1 - ROOM_Y0, ROOM_H), (-ROOM_X - 0.05, (ROOM_Y0 + ROOM_Y1) / 2, ROOM_H / 2)),
        ("wall_right", (0.1, ROOM_Y1 - ROOM_Y0, ROOM_H), (ROOM_X + 0.05, (ROOM_Y0 + ROOM_Y1) / 2, ROOM_H / 2)),
        ("wall_front", (ROOM_X * 2, 0.1, ROOM_H), (0, ROOM_Y0 - 0.05, ROOM_H / 2))):
    box(nm, size, loc, MAT_WALL)
box("ceiling", (ROOM_X * 2, ROOM_Y1 - ROOM_Y0, 0.1), (0, (ROOM_Y0 + ROOM_Y1) / 2, ROOM_H + 0.05), MAT_CEIL)
# wainscot panels (slightly proud of the wall)
box("wain_back_l", (ROOM_X - 0.45, 0.03, HT), (-(ROOM_X + 0.45) / 2, ROOM_Y1 - 0.015, HT / 2), MAT_PAINT)
box("wain_back_r", (ROOM_X - 0.45, 0.03, HT), ((ROOM_X + 0.45) / 2, ROOM_Y1 - 0.015, HT / 2), MAT_PAINT)
box("wain_left", (0.03, ROOM_Y1 - ROOM_Y0, HT), (-ROOM_X + 0.015, (ROOM_Y0 + ROOM_Y1) / 2, HT / 2), MAT_PAINT)
box("wain_right", (0.03, ROOM_Y1 - ROOM_Y0, HT), (ROOM_X - 0.015, (ROOM_Y0 + ROOM_Y1) / 2, HT / 2), MAT_PAINT)
box("chair_rail_l", (0.05, ROOM_Y1 - ROOM_Y0, 0.05), (-ROOM_X + 0.02, (ROOM_Y0 + ROOM_Y1) / 2, HT + 0.02), MAT_TRIM)
box("chair_rail_r", (0.05, ROOM_Y1 - ROOM_Y0, 0.05), (ROOM_X - 0.02, (ROOM_Y0 + ROOM_Y1) / 2, HT + 0.02), MAT_TRIM)
box("base_back", (ROOM_X * 2, 0.04, 0.12), (0, ROOM_Y1 - 0.02, 0.06), MAT_TRIM)

# front door (hinged on the left jamb)
DOOR_W, DOOR_H = 1.0, 2.1
MAT_DOOR = mat("door"); _nt = MAT_DOOR.node_tree
_b = principled(MAT_DOOR, (0.1, 0.25, 0.3, 1), 0.4, Coat_Weight=0.4, Coat_Roughness=0.2)
_tc = node(_nt, 'ShaderNodeTexCoord')
noise_bump(_nt, _b, 50, 0.1, 0.002, 4, _tc.outputs['Object'])
MAT_BRASS = mat("brass"); principled(MAT_BRASS, (0.85, 0.62, 0.22, 1), 0.25, Metallic=1.0)
MAT_FRAME = MAT_TRIM
door_hinge = bpy.data.objects.new("door_hinge", None); link(door_hinge)
door_hinge.location = (-DOOR_W / 2, ROOM_Y1 - 0.06, 0)
slab = box("door_slab", (DOOR_W, 0.06, DOOR_H), (DOOR_W / 2, 0, DOOR_H / 2), MAT_DOOR, bevel=0.004); slab.parent = door_hinge
for (px, pz, pw, ph) in ((0.27, 0.55, 0.36, 0.7), (0.73, 0.55, 0.36, 0.7), (0.27, 1.5, 0.36, 0.7), (0.73, 1.5, 0.36, 0.7)):
    pn = box("door_panel", (pw, 0.02, ph), (px, -0.03, pz), MAT_DOOR, bevel=0.006); pn.parent = door_hinge
knob_piv = bpy.data.objects.new("knob_piv", None); link(knob_piv); knob_piv.parent = door_hinge
knob_piv.location = (DOOR_W - 0.09, -0.05, 1.0)
kn = uv_sphere("knob", (0.035, 0.035, 0.035), 24, 12); kn.parent = knob_piv; kn.data.materials.append(MAT_BRASS)
kn.location = (0, -0.045, 0)
kp = box("knobplate", (0.05, 0.01, 0.16), (0, -0.01, 0), MAT_BRASS, bevel=0.004); kp.parent = knob_piv
pv = uv_sphere("peephole", (0.012, 0.012, 0.012), 12, 6); pv.parent = door_hinge; pv.location = (DOOR_W / 2, -0.03, 1.6)
pv.data.materials.append(MAT_BRASS)
# door frame
box("frame_l", (0.08, 0.1, DOOR_H + 0.08), (-DOOR_W / 2 - 0.04, ROOM_Y1 - 0.03, (DOOR_H + 0.08) / 2), MAT_FRAME)
box("frame_r", (0.08, 0.1, DOOR_H + 0.08), (DOOR_W / 2 + 0.04, ROOM_Y1 - 0.03, (DOOR_H + 0.08) / 2), MAT_FRAME)
box("frame_t", (DOOR_W + 0.16, 0.1, 0.08), (0, ROOM_Y1 - 0.03, DOOR_H + 0.04), MAT_FRAME)
# threshold + doorway into the night (hole in the back wall is faked: door opens onto an emissive porch box)
MAT_NIGHT = mat("night"); _nt = MAT_NIGHT.node_tree
_out = [n for n in _nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
_em = node(_nt, 'ShaderNodeEmission'); _em.inputs['Strength'].default_value = 1.0
_tc = node(_nt, 'ShaderNodeTexCoord'); _sp = node(_nt, 'ShaderNodeSeparateXYZ')
L(_nt, _tc.outputs['Object'], _sp.inputs['Vector'])
_gr = node(_nt, 'ShaderNodeValToRGB'); _gr.color_ramp.elements[0].color = (0.02, 0.03, 0.07, 1)
_gr.color_ramp.elements[1].color = (0.12, 0.2, 0.34, 1)
L(_nt, _sp.outputs['Z'], _gr.inputs['Fac']); L(_nt, _gr.outputs['Color'], _em.inputs['Color'])
L(_nt, _em.outputs['Emission'], _out.inputs['Surface'])
# porch: floor outside, side walls, backdrop
MAT_PORCH = mat("porch"); principled(MAT_PORCH, (0.3, 0.3, 0.32, 1), 0.7)
box("porch_floor", (1.6, 2.0, 0.1), (0, ROOM_Y1 + 1.15, -0.05), MAT_PORCH)
box("porch_l", (0.1, 2.0, 2.6), (-0.85, ROOM_Y1 + 1.15, 1.3), MAT_WALL)
box("porch_r", (0.1, 2.0, 2.6), (0.85, ROOM_Y1 + 1.15, 1.3), MAT_WALL)
bd = box("porch_backdrop", (6.0, 0.05, 4.0), (0, ROOM_Y1 + 5.0, 2.0), MAT_NIGHT)
MAT_NIGHT_EMIT = MAT_NIGHT
bd.location = (0, ROOM_Y1 + 5.0, 0.0); bd.scale = (1, 1, 1)
# (backdrop uses Z of object coords: map 0..1 -> keep object origin low; z coord ranges -2..2, ramp fixed by scaling)
_gr.color_ramp.elements[0].position = -1.2; _gr.color_ramp.elements[1].position = 1.8

# window on the right wall
MAT_GLASS = mat("glass"); _nt = MAT_GLASS.node_tree
_out = [n for n in _nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
_tr = node(_nt, 'ShaderNodeBsdfTransparent'); _gl = node(_nt, 'ShaderNodeBsdfGlossy'); _gl.inputs['Roughness'].default_value = 0.05
_mix = node(_nt, 'ShaderNodeMixShader'); _mix.inputs['Fac'].default_value = 0.08
L(_nt, _tr.outputs['BSDF'], _mix.inputs[1]); L(_nt, _gl.outputs['BSDF'], _mix.inputs[2])
L(_nt, _mix.outputs['Shader'], _out.inputs['Surface'])
WIN_Y, WIN_W, WIN_H, WIN_Z = 1.0, 1.1, 1.3, 0.95
glass = box("glass", (0.01, WIN_W, WIN_H), (ROOM_X - 0.01, WIN_Y, WIN_Z + WIN_H / 2), MAT_GLASS)
for (nm, size, loc) in (
        ("wf_t", (0.1, WIN_W + 0.12, 0.06), (ROOM_X - 0.03, WIN_Y, WIN_Z + WIN_H)),
        ("wf_b", (0.14, WIN_W + 0.2, 0.05), (ROOM_X - 0.05, WIN_Y, WIN_Z)),
        ("wf_l", (0.1, 0.06, WIN_H), (ROOM_X - 0.03, WIN_Y - WIN_W / 2, WIN_Z + WIN_H / 2)),
        ("wf_r", (0.1, 0.06, WIN_H), (ROOM_X - 0.03, WIN_Y + WIN_W / 2, WIN_Z + WIN_H / 2)),
        ("wf_m", (0.1, 0.04, WIN_H), (ROOM_X - 0.03, WIN_Y, WIN_Z + WIN_H / 2)),
        ("wf_h", (0.1, WIN_W, 0.04), (ROOM_X - 0.03, WIN_Y, WIN_Z + WIN_H / 2))):
    box(nm, size, loc, MAT_TRIM)
MAT_OUT = mat("outside"); _nt = MAT_OUT.node_tree
_out = [n for n in _nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
_em = node(_nt, 'ShaderNodeEmission'); _em.inputs['Strength'].default_value = 0.6
_tc = node(_nt, 'ShaderNodeTexCoord'); _sp = node(_nt, 'ShaderNodeSeparateXYZ'); L(_nt, _tc.outputs['Object'], _sp.inputs['Vector'])
_gr = node(_nt, 'ShaderNodeValToRGB'); _gr.color_ramp.elements[0].color = (0.04, 0.07, 0.14, 1)
_gr.color_ramp.elements[1].color = (0.22, 0.32, 0.48, 1)
_gr.color_ramp.elements[0].position = -1.0; _gr.color_ramp.elements[1].position = 1.0
L(_nt, _sp.outputs['Z'], _gr.inputs['Fac']); L(_nt, _gr.outputs['Color'], _em.inputs['Color'])
OUT_STR = _em.inputs['Strength']
L(_nt, _em.outputs['Emission'], _out.inputs['Surface'])
outside = box("outside", (0.05, 9.0, 6.0), (ROOM_X + 4.0, WIN_Y, 1.0), MAT_OUT)
# distant lights (bokeh) outside window
MAT_BOKEH = mat("bokeh"); _nt = MAT_BOKEH.node_tree
_out = [n for n in _nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
_em = node(_nt, 'ShaderNodeEmission'); _em.inputs['Color'].default_value = (1.0, 0.75, 0.4, 1); _em.inputs['Strength'].default_value = 40.0
L(_nt, _em.outputs['Emission'], _out.inputs['Surface'])
bk_rng = random.Random(4)
for k in range(14):
    b_ = uv_sphere(f"bokeh{k}", (0.07, 0.07, 0.07), 12, 6)
    b_.location = (ROOM_X + 3.8, WIN_Y + bk_rng.uniform(-3, 3), bk_rng.uniform(-0.5, 1.8)); b_.data.materials.append(MAT_BOKEH)
# rain streaks outside window
MAT_RAIN = mat("rain"); _nt = MAT_RAIN.node_tree
_out = [n for n in _nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
_em = node(_nt, 'ShaderNodeEmission'); _em.inputs['Color'].default_value = (0.7, 0.8, 1.0, 1); _em.inputs['Strength'].default_value = 5.0
L(_nt, _em.outputs['Emission'], _out.inputs['Surface'])
rain = []
rr_ = random.Random(2)
for k in range(70):
    o = uv_sphere(f"rain{k}", (0.003, 0.003, 0.05), 6, 4)
    o.data.materials.append(MAT_RAIN)
    rain.append((o, rr_.uniform(-0.55, 0.55), rr_.uniform(0.2, 0.9), rr_.uniform(0, 3), rr_.uniform(5.0, 7.5)))
# window droplets (glossy beads on glass)
MAT_DROP = mat("drop"); principled(MAT_DROP, (1, 1, 1, 1), 0.02, Transmission_Weight=0.9, IOR=1.33, Specular_IOR_Level=1.0)
drops = []
dr_ = random.Random(8)
for k in range(26):
    o = uv_sphere(f"drop{k}", (0.006, 0.004, 0.009), 12, 6)
    o.data.materials.append(MAT_DROP)
    drops.append((o, dr_.uniform(-WIN_W / 2 + 0.05, WIN_W / 2 - 0.05), dr_.uniform(0, 1.0), dr_.uniform(0.02, 0.06)))
# sill plant
box("sill", (0.25, WIN_W + 0.3, 0.05), (ROOM_X - 0.12, WIN_Y, WIN_Z - 0.02), MAT_TRIM)
MAT_POT = mat("pot"); principled(MAT_POT, (0.7, 0.35, 0.22, 1), 0.7)
pot = lathe("pot", [(0.04, 0), (0.07, 0.01), (0.075, 0.1), (0.085, 0.12), (0.0, 0.12)], 24); pot.data.materials.append(MAT_POT)
pot.location = (ROOM_X - 0.14, WIN_Y + 0.3, WIN_Z + 0.005); add_subsurf(pot, 1)
MAT_LEAF = mat("leaf"); principled(MAT_LEAF, (0.12, 0.4, 0.14, 1), 0.45, Subsurface_Weight=0.4, Subsurface_Scale=0.02)
for k in range(7):
    a = k / 7 * 6.28
    lf = uv_sphere(f"plantleaf{k}", (0.012, 0.05, 0.09), 12, 8); lf.data.materials.append(MAT_LEAF)
    lf.location = (ROOM_X - 0.14 + 0.03 * math.cos(a), WIN_Y + 0.3 + 0.03 * math.sin(a), WIN_Z + 0.2)
    lf.rotation_euler = (math.radians(20) * math.sin(a), math.radians(20) * math.cos(a), a)

# doormat
MAT_MAT = mat("doormat"); _nt = MAT_MAT.node_tree
_b = principled(MAT_MAT, (0.55, 0.38, 0.2, 1), 0.95, Sheen_Weight=0.5)
_tc = node(_nt, 'ShaderNodeTexCoord')
noise_bump(_nt, _b, 400, 0.9, 0.004, 3, _tc.outputs['Object'])
_n = node(_nt, 'ShaderNodeTexNoise'); _n.inputs['Scale'].default_value = 120
L(_nt, _tc.outputs['Object'], _n.inputs['Vector'])
_cm = node(_nt, 'ShaderNodeValToRGB'); _cm.color_ramp.elements[0].color = (0.32, 0.2, 0.1, 1); _cm.color_ramp.elements[1].color = (0.62, 0.45, 0.25, 1)
L(_nt, _n.outputs['Fac'], _cm.inputs['Fac']); L(_nt, _cm.outputs['Color'], _b.inputs['Base Color'])
box("doormat", (0.95, 0.6, 0.025), (0, 1.75, 0.0125), MAT_MAT, bevel=0.008)

# props: shoe rack + boots, coat hooks, lamp table, clock, picture frames
MAT_BOOT = mat("boot"); principled(MAT_BOOT, (0.75, 0.15, 0.12, 1), 0.35, Coat_Weight=0.5)
MAT_BOOT2 = mat("boot2"); principled(MAT_BOOT2, (0.12, 0.25, 0.5, 1), 0.35, Coat_Weight=0.5)
box("shoe_rack", (0.28, 0.7, 0.06), (-ROOM_X + 0.16, 1.9, 0.12), MAT_TRIM)
for k, (y, m_) in enumerate(((1.7, MAT_BOOT), (2.0, MAT_BOOT2))):
    for sg in (0, 1):
        b = uv_sphere(f"boot{k}{sg}", (0.045, 0.1, 0.05), 20, 10); b.data.materials.append(m_)
        b.location = (-ROOM_X + 0.14 + sg * 0.1, y - 0.03, 0.2)
        sh = uv_sphere(f"bootshaft{k}{sg}", (0.04, 0.04, 0.1), 16, 8); sh.data.materials.append(m_)
        sh.location = (-ROOM_X + 0.14 + sg * 0.1, y + 0.03, 0.27)
MAT_COATS = [cloth_material("coat_a", (0.6, 0.2, 0.2, 1)), cloth_material("coat_b", (0.3, 0.35, 0.2, 1))]
for k, (y, m_) in enumerate(((1.3, MAT_COATS[0]), (1.55, MAT_COATS[1]))):
    hk = box(f"hook{k}", (0.04, 0.04, 0.04), (-ROOM_X + 0.03, y, 1.55), MAT_BRASS)
    c = uv_sphere(f"coathang{k}", (0.07, 0.12, 0.38), 24, 14); c.data.materials.append(m_)
    c.location = (-ROOM_X + 0.1, y, 1.2)
# table + lamp (right wall, toward window)
MAT_WOOD = mat("wood"); principled(MAT_WOOD, (0.28, 0.16, 0.08, 1), 0.45, Coat_Weight=0.3)
box("table_top", (0.4, 0.55, 0.04), (ROOM_X - 0.25, -0.3, 0.7), MAT_WOOD, bevel=0.006)
for sx in (-1, 1):
    for sy in (-1, 1):
        box("table_leg", (0.04, 0.04, 0.68), (ROOM_X - 0.25 + sx * 0.15, -0.3 + sy * 0.22, 0.34), MAT_WOOD)
MAT_SHADE = mat("lampshade"); _nt = MAT_SHADE.node_tree
_out = [n for n in _nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
_pb = principled(MAT_SHADE, (0.95, 0.85, 0.65, 1), 0.7, Subsurface_Weight=0.6, Subsurface_Scale=0.02)
_oi = node(_nt, 'ShaderNodeObjectInfo'); _sc = node(_nt, 'ShaderNodeSeparateColor'); L(_nt, _oi.outputs['Color'], _sc.inputs['Color'])
_mu = node(_nt, 'ShaderNodeMath', operation='MULTIPLY'); _mu.inputs[1].default_value = 8.0
L(_nt, _sc.outputs['Red'], _mu.inputs[0]); L(_nt, _mu.outputs['Value'], _pb.inputs['Emission Strength'])
_pb.inputs['Emission Color'].default_value = (1.0, 0.75, 0.4, 1)
shade = lathe("shade", [(0.06, 0.0), (0.1, 0.16), (0.09, 0.17)], 28); shade.data.materials.append(MAT_SHADE)
shade.location = (ROOM_X - 0.25, -0.3, 0.9); add_subsurf(shade, 1)
box("lamp_base", (0.02, 0.02, 0.2), (ROOM_X - 0.25, -0.3, 0.8), MAT_BRASS)
box("lamp_foot", (0.1, 0.1, 0.02), (ROOM_X - 0.25, -0.3, 0.73), MAT_BRASS)
# wall clock on back wall (left of the door)
MAT_CLOCK = mat("clockface"); principled(MAT_CLOCK, (0.95, 0.93, 0.85, 1), 0.5)
MAT_BLACK = mat("black"); principled(MAT_BLACK, (0.02, 0.02, 0.02, 1), 0.4)
cf = lathe("clockface", [(0.0, 0.0), (0.17, 0.0), (0.175, 0.02), (0.185, 0.03), (0.0, 0.03)], 40); cf.data.materials.append(MAT_CLOCK)
cf.rotation_euler = (math.radians(90), 0, 0); cf.location = (-1.15, ROOM_Y1 - 0.05, 1.75)
ring_ = lathe("clockring", [(0.17, 0.0), (0.195, 0.0), (0.195, 0.035), (0.17, 0.035)], 40); ring_.data.materials.append(MAT_BRASS)
ring_.rotation_euler = (math.radians(90), 0, 0); ring_.location = (-1.15, ROOM_Y1 - 0.05, 1.75)
clock_hands = []
for nm, ln, w in (("hour", 0.09, 0.012), ("min", 0.14, 0.008), ("sec", 0.15, 0.003)):
    piv = bpy.data.objects.new("clock_" + nm, None); link(piv); piv.location = (-1.15, ROOM_Y1 - 0.09, 1.75)
    hnd = box("hand_" + nm, (w, 0.006, ln), (0, 0, ln / 2 - 0.01), MAT_BLACK); hnd.parent = piv
    clock_hands.append(piv)
for k in range(12):
    a = k / 12 * 6.283
    t_ = box(f"tick{k}", (0.006, 0.004, 0.02), (-1.15 + 0.15 * math.sin(a), ROOM_Y1 - 0.082, 1.75 + 0.15 * math.cos(a)), MAT_BLACK,
             rot=(0, -a, 0))
# family portrait frames
MAT_FRAMEW = mat("framewood"); principled(MAT_FRAMEW, (0.5, 0.33, 0.15, 1), 0.4, Metallic=0.3)
for k, (x, z, w, h, col) in enumerate(((0.95, 1.7, 0.3, 0.38, (0.9, 0.6, 0.3, 1)), (1.3, 1.95, 0.22, 0.28, (0.6, 0.7, 0.85, 1)),
                                    (-0.35, 1.6 + 0.4, 0.26, 0.22, (0.85, 0.75, 0.7, 1)))):
    box(f"fr{k}", (w + 0.04, 0.025, h + 0.04), (x, ROOM_Y1 - 0.02, z), MAT_FRAMEW, bevel=0.004)
    pm = mat(f"pic{k}"); principled(pm, col, 0.7)
    box(f"pic{k}", (w, 0.012, h), (x, ROOM_Y1 - 0.034, z), pm)
# little cushion / basket where the kitten waits (soft bed) -- she waits on the mat
MAT_BLANKET = cloth_material("blanket", (0.78, 0.5, 0.55, 1))
bl = uv_sphere("blanket", (0.3, 0.26, 0.04), 40, 14, (0, 0, 0.04)); bl.location = (0.0, 1.45, 0.0); bl.data.materials.append(MAT_BLANKET)

# ---------------------------------------------------------------- lights
def aim(o, target):
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = (Vector(target) - o.location).to_track_quat('-Z', 'Y')
def mk_light(name, kind, energy, color, loc, rot=(0, 0, 0), size=1.0):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = color
    if kind == 'AREA': d.size = size
    elif kind == 'POINT': d.shadow_soft_size = size
    elif kind == 'SPOT': d.shadow_soft_size = size; d.spot_size = math.radians(90); d.spot_blend = 0.5
    o = bpy.data.objects.new(name, d); link(o); o.location = loc; o.rotation_euler = rot
    return o
win_light = mk_light("win_light", 'AREA', 900, (0.45, 0.6, 1.0), (ROOM_X + 0.6, WIN_Y, 1.6),
                     (0, math.radians(-90), 0), 1.2)
win_light.rotation_euler = Euler((0, math.radians(90), 0), 'XYZ')   # pointing -X (into the room)
lamp_light = mk_light("lamp_light", 'POINT', 0.0, (1.0, 0.7, 0.4), (ROOM_X - 0.25, -0.3, 1.0), size=0.12)
ceil_light = mk_light("ceil_light", 'AREA', 0.0, (1.0, 0.82, 0.6), (0, 0.4, ROOM_H - 0.1), (0, 0, 0), 1.6)
porch_light = mk_light("porch_light", 'AREA', 0.0, (1.0, 0.8, 0.55), (0.0, ROOM_Y1 + 1.6, 2.3), (math.radians(60), 0, math.radians(180)), 1.2)
porch_light.rotation_euler = Euler((math.radians(180) - math.radians(40), 0, 0), 'XYZ')
fill_light = mk_light("fill", 'AREA', 22, (0.4, 0.5, 0.8), (-1.2, -1.0, 2.0), (math.radians(60), 0, math.radians(-30)), 3.0)
# fog volume for shafts
vme = bpy.data.meshes.new("fogbox"); _bm = bmesh.new(); bmesh.ops.create_cube(_bm, size=1.0); _bm.to_mesh(vme); _bm.free()
aim(win_light, (0, WIN_Y, 0.6)); aim(porch_light, (0.0, ROOM_Y1 - 0.5, 0.5)); aim(fill_light, (0, 1.0, 0.4))
porch_light.location = (0.0, ROOM_Y1 + 1.7, 2.3); aim(porch_light, (0.0, ROOM_Y1 - 0.5, 0.5))
fog = bpy.data.objects.new("fog", vme); link(fog); fog.location = (0, 0.4, 1.4); fog.scale = (3.3, 4.3, 2.8)
fogm = mat("fogmat"); _nt = fogm.node_tree
_out = [n for n in _nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
_pv = node(_nt, 'ShaderNodeVolumePrincipled'); _pv.inputs['Color'].default_value = (0.9, 0.9, 1.0, 1)
_pv.inputs['Anisotropy'].default_value = 0.5
_oif = node(_nt, 'ShaderNodeObjectInfo'); _scf = node(_nt, 'ShaderNodeSeparateColor')
L(_nt, _oif.outputs['Color'], _scf.inputs['Color']); L(_nt, _scf.outputs['Red'], _pv.inputs['Density'])
L(_nt, _pv.outputs['Volume'], _out.inputs['Volume']); vme.materials.append(fogm)
fog.display_type = 'WIRE'

# ---------------------------------------------------------------- choreography
KIT_BLINKS = [1.2, 3.4, 5.1, 7.9, 9.3, 12.9, 17.6]
T_KEYS, T_DOOROPEN, T_DOORFULL, T_SWITCH = 12.3, 13.55, 14.45, 15.65
T_LEAP, T_HUG = 15.35, 16.5

# kitten root path (x, y) and hops; positions are waypoints, eased
kit_hops = [(2.95, 0.0, 0.18, 0.05, 0.55), (4.3, 0.0, -0.18, 0.0, 0.5),   # tiptoe toward the door, step back
            (13.05, 0.0, 0.0, 0.0, 0.5),
            (15.35, 0.0, 0.08, 0.1, 0.5)]
kit_track = Track(kit_hops, (0.0, 1.45, 0), lambda t: math.pi)
mama_track = Track([(14.35, 0.0, -0.5, 0.08, 0.55), (14.95, 0.0, -0.5, 0.08, 0.55), (15.55, 0.0, -0.5, 0.07, 0.55)],
                   (-0.05, 3.55, 0), lambda t: 0.0)
papa_track = Track([(14.75, 0.0, -0.52, 0.08, 0.6), (15.35, 0.0, -0.52, 0.08, 0.6), (15.95, 0.0, -0.5, 0.07, 0.6)],
                   (0.55, 3.75, 0), lambda t: 0.0)

def kit_state(t):
    st = {}
    # ---- body pose
    loaf = seq(t, [(0, 0), (6.9, 0), (8.5, 1.0), (12.6, 1.0), (13.1, 0.0)])
    # tiny breathing
    breath = 0.012 * math.sin(t * 2.2) * (1.0 if t < 15 else 0.4)
    st['loaf'] = loaf
    # head: pitch (+ = look down), yaw, roll
    hp = seq(t, [(0, 0.0), (2.0, 0.0), (2.4, -0.25), (3.0, 0.05), (4.6, 0.0), (5.0, 0.12), (5.8, 0.10), (6.9, 0.0),
                 (7.15, -0.55), (7.9, -0.55), (8.4, 0.12), (10.0, 0.18), (10.6, 0.05), (11.2, 0.12), (12.2, 0.2),
                 (12.55, -0.35), (13.0, -0.15), (14.5, -0.12), (15.3, -0.1), (16.2, 0.1), (20, 0.15)])
    hy = seq(t, [(0, 0.0), (1.8, 0.0), (2.2, 0.35), (2.9, 0.35), (3.3, 0.0), (4.9, 0.0), (5.4, 0.7), (6.3, 0.7), (6.9, 0.0),
                 (10.7, 0.0), (11.0, 0.45), (11.7, 0.45), (12.2, 0.0), (16.2, 0.0), (16.8, 2.7), (20, 2.9)])
    hr = seq(t, [(0, 0), (5.3, 0), (5.7, 0.28), (6.5, 0.28), (7.0, 0), (9.0, 0), (9.8, -0.15), (11.6, -0.12), (12.4, 0),
                 (15.0, 0), (15.4, 0.1), (16.5, 0.25), (17.5, -0.2), (18.5, 0.2), (20, 0.1)])
    st['hp'], st['hy'], st['hr'] = hp, hy, hr
    # ears  (perk 0..1: droop..perky) and swivel
    ear = seq(t, [(0, 0.55), (2.0, 0.55), (2.3, 1.0), (2.9, 1.0), (3.3, 0.35), (6.0, 0.4), (8.5, 0.15), (10.2, 0.1), (10.4, 0.7),
                  (10.8, 0.2), (12.2, 0.15), (12.5, 1.0), (14.5, 1.0), (15.3, 0.9), (16.6, 0.7), (20, 0.65)])
    st['ear'] = ear
    # eyes: lid closure, worry tilt, gaze
    close = 0.12 + seq(t, [(0, 0), (6.5, 0), (7.15, 0.9), (7.9, 0.9), (8.4, 0.35), (9.4, 0.5), (10.0, 0.97), (10.35, 0.97), (10.6, 0.1),
                            (11.8, 0.4), (12.3, 0.4), (12.5, 0.0), (15.9, 0.0), (16.7, 0.7), (18, 0.78), (20, 0.78)]) * 0.88
    close = min(1.0, max(close - 0.12, 0.0) + 0.12 * (1 - 0.0))
    close = max(close, blink_curve(t, KIT_BLINKS))
    tilt = seq(t, [(0, 0.35), (6, 0.5), (9, 0.8), (12, 0.8), (12.5, 0.0), (15, -0.1), (16.5, -0.5), (20, -0.5)])
    gx = seq(t, [(0, 0), (1.0, 0.0), (1.3, -0.1), (2.2, 0.3), (3.0, 0.3), (3.4, 0.0), (5.0, 0.0), (5.5, 0.5), (6.3, 0.5), (7.0, 0.0),
                 (11.0, 0.0), (11.3, 0.4), (11.8, 0.4), (12.3, 0.0), (16.6, 0.0), (20, 0.0)])
    gz = seq(t, [(0, 0.1), (3.0, 0.1), (3.4, 0.15), (8.5, -0.1), (10.7, -0.05), (11.0, 0.12), (12.3, 0.12), (12.6, 0.3), (15, 0.2),
                 (16.5, 0.0), (20, 0.0)])
    st['close'], st['tilt'], st['gx'], st['gz'] = close, tilt, gx, gz
    # mouth: smile/frown/open
    smile = seq(t, [(0, 0), (6.9, 0), (7.0, 0), (12.5, 0.0), (14.4, 0.2), (15.4, 0.6), (16.4, 1.0), (20, 1.0)])
    frown = seq(t, [(0, 0.15), (3.0, 0.2), (6.0, 0.4), (8.4, 0.55), (10.0, 0.7), (12.2, 0.5), (12.6, 0.0), (20, 0.0)])
    op = pulse(t, 7.0, 7.3, 7.9, 8.4) * 1.0 + pulse(t, 12.55, 12.7, 13.0, 13.3) * 0.4 + pulse(t, 15.3, 15.45, 16.0, 16.3) * 0.7 \
         + pulse(t, 17.0, 17.2, 17.5, 17.8) * 0.5 + pulse(t, 18.8, 19.0, 19.3, 19.6) * 0.5
    st['smile'], st['frown'], st['open'] = smile, frown, min(1.0, op)
    # tail: wag amplitude / lift / curl
    tail_lift = seq(t, [(0, 0.2), (6, 0.1), (8.5, -0.1), (12.4, -0.1), (12.7, 0.6), (14.5, 0.8), (15.3, 1.0), (16.5, 1.0), (20, 0.9)])
    tail_amp = seq(t, [(0, 0.12), (2, 0.1), (6, 0.06), (9, 0.04), (12, 0.04), (12.7, 0.25), (14.5, 0.35), (15.3, 0.7), (20, 0.55)])
    tail_f = seq(t, [(0, 0.5), (12, 0.5), (15, 2.5), (20, 3.0)])
    st['tl'], st['ta'], st['tf'] = tail_lift, tail_amp, tail_f
    # arms (forward pitch relative to world, outward roll)
    arm_x = seq(t, [(0, 0.0), (6.9, 0.0), (8.5, -1.5), (12.8, -1.5), (13.2, 0.0), (14.8, -0.3), (15.3, -1.2), (16.0, -2.4), (20, -2.5)])
    arm_z = seq(t, [(0, 0.05), (14.8, 0.1), (15.3, 0.4), (16.2, 0.9), (20, 0.8)])
    st['arm'] = (arm_x, arm_z)
    st['breath'] = breath
    return st

def parent_state(name, t):
    st = {}
    if name == "mama":
        arrive = 14.35
        smile = seq(t, [(0, 0.0), (14.4, 0.5), (15.6, 1.0)])
        # bend to scoop, then lift
        lean = seq(t, [(0, 0), (15.7, 0), (16.3, 0.45), (16.8, 0.25), (17.5, 0.1), (20, 0.1)])
        arm_x = seq(t, [(0, 0), (15.6, 0.0), (16.1, -1.5), (16.6, -1.35), (20, -1.3)])
        arm_z = seq(t, [(0, 0.1), (16.0, 0.5), (16.6, 0.35), (20, 0.3)])
        hy = seq(t, [(0, 0), (14.9, 0), (15.3, 0.5), (16.0, 0.0), (17.0, -0.35), (18.5, 0.3), (20, 0.0)])
        hp = seq(t, [(0, 0), (15.8, 0.0), (16.3, 0.35), (17.5, 0.1), (20, 0.1)])
    else:
        smile = seq(t, [(0, 0.0), (14.8, 0.4), (16.2, 1.0)])
        lean = seq(t, [(0, 0), (16.3, 0), (16.9, 0.18), (18.3, 0.12), (20, 0.1)])
        arm_x = seq(t, [(0, 0), (16.5, 0.0), (17.1, -1.2), (18.3, -1.0), (20, -1.0)])
        arm_z = seq(t, [(0, 0.1), (16.5, 0.2), (17.2, 0.4), (20, 0.4)])
        hy = seq(t, [(0, 0), (15.3, 0), (15.9, -0.4), (17.0, 0.35), (18.5, -0.3), (20, 0.0)])
        hp = seq(t, [(0, 0), (16.5, 0.0), (17.1, 0.3), (20, 0.1)])
    st.update(smile=smile, lean=lean, arm=(arm_x, arm_z), hy=hy, hp=hp)
    return st

def mama_hug_pos(t):
    """world position/yaw of the kitten when she is scooped into mama's arms"""
    mp, _, _ = mama_track.pos_at(t)
    P = Vector((mp.x + mama_track.start[0], mp.y + mama_track.start[1], mp.z))
    s = mama.s
    lift = seq(t, [(0, 0.0), (16.45, 0.0), (17.3, 1.0)])
    off = Vector((0.04, -0.46, lerp(0.0, 0.3, lift)))
    return P + off

camera_dummy = None
# ---------------------------------------------------------------- camera
cam_d = bpy.data.cameras.new("cam"); cam_d.sensor_width = 36
cam = bpy.data.objects.new("cam", cam_d); link(cam); scene.camera = cam
cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 1.8; cam_d.dof.aperture_blades = 7
cam_d.clip_start = 0.03; cam_d.clip_end = 100
cam.rotation_mode = 'QUATERNION'

SHOT2 = 6.0 + 1.0 / 24; SHOT3 = 12.0 + 1.0 / 24; SHOT4 = 15.0 + 1.0 / 24
def kit_world(t):
    p, a, lean = kit_track.pos_at(t)
    return Vector((p.x + kit_track.start[0], p.y + kit_track.start[1], p.z))

def cam_shot(t):
    kp = kit_world(t)
    if t < SHOT2:                       # wide, low, from behind: tiny kitten, big door
        u = t / SHOT2
        pos = Vector((lerp(0.3, 0.1, smooth(u)), lerp(-0.4, 0.35, smooth(u)), lerp(0.5, 0.36, smooth(u))))
        tgt = Vector((0.0, 2.5, lerp(0.8, 0.6, smooth(u))))
        return pos, tgt, lerp(26, 31, smooth(u)), Vector((0, 1.5, 0.3))
    if t < SHOT3:                       # profile close-up of the waiting kitten
        u = (t - SHOT2) / (SHOT3 - SHOT2)
        pos = Vector((lerp(-1.7, -1.35, smooth(u)), lerp(1.15, 1.25, u), lerp(0.32, 0.28, u)))
        tgt = Vector((0.0, 1.5, lerp(0.27, 0.22, smooth(u))))
        return pos, tgt, lerp(40, 48, smooth(u)), Vector((0.0, 1.5, 0.25))
    if t < SHOT4:                       # the door opens (kitten in foreground, back to us)
        u = (t - SHOT3) / (SHOT4 - SHOT3)
        pos = Vector((lerp(-0.45, -0.2, smooth(u)), lerp(0.15, 0.5, smooth(u)), lerp(0.22, 0.3, smooth(u))))
        tgt = Vector((lerp(0.0, 0.05, u), 2.5, lerp(0.7, 0.9, smooth(u))))
        return pos, tgt, lerp(28, 30, u), Vector((0.0, 2.4, 0.8))
    u = (t - SHOT4) / (20.0 - SHOT4)  # the reunion: orbit out and up
    k = smooth(u)
    pos = Vector((lerp(-1.1, -1.35, k), lerp(0.4, -0.3, k), lerp(0.55, 0.95, k)))
    tgt = Vector((lerp(0.15, 0.2, k), 2.0, lerp(0.55, 0.8, k)))
    return pos, tgt, lerp(32, 28, k), Vector((0.1, 1.9, 0.6))

def shot_id(t):
    return 0 if t < SHOT2 else (1 if t < SHOT3 else (2 if t < SHOT4 else 3))

class Smooth3:
    def __init__(self, v, k): self.v = Vector(v); self.k = k
    def step(self, target, dt):
        a = 1 - math.exp(-self.k * dt); self.v = self.v + (Vector(target) - self.v) * a; return self.v.copy()

# ---------------------------------------------------------------- write animation
def lights_state(t):
    dusk = seq(t, [(0, 1.0), (12, 0.55)])
    door = smooth((t - T_DOOROPEN) / 0.9)
    sw = smooth((t - T_SWITCH) / 0.12)
    return dict(win=1300 * dusk * (1 - 0.5 * sw), lamp=40 * sw, ceil=170 * sw, porch=380 * door * (1 - 0.35 * sw),
                fog=0.012 + 0.03 * door + 0.01 * sw, shade=sw, fill=40 * (1 - 0.5 * sw), out_str=0.55 * dusk + 0.2 * sw)

def write_all():
    cam_pos_s = Smooth3((0, 0, 0), 14.0); cam_tgt_s = Smooth3((0, 0, 0), 12.0); last_shot = -1
    ts = [T(f) for f in range(FSTART, TOTAL + 1)]
    for fi, f in enumerate(range(FSTART, TOTAL + 1)):
        t = T(f)
        # ---------------- kitten
        st = kit_state(t)
        p, a, lean = kit_track.pos_at(t)
        P = Vector((p.x + kit_track.start[0], p.y + kit_track.start[1], p.z))
        yaw = math.pi
        hugged = t >= T_HUG - 0.4
        if hugged:
            u_ = smooth((t - (T_HUG - 0.4)) / 0.4)
            tgt_ = mama_hug_pos(max(t, T_HUG))
            P = P.lerp(tgt_, u_) + Vector((0, 0, 0.14 * math.sin(math.pi * u_)))
            yaw = lerp(math.pi, math.pi - 0.9, u_) + math.sin(t * 1.3) * 0.05 * u_
        # approach mama: kitten arrives at mama's feet
        pitch_body = st['loaf'] * 1.28 + (0.15 if hugged else 0.0)
        sz = 1 + a; sxy = 1 / math.sqrt(max(sz, 0.2))
        breath = st['breath']
        lift = 0.07 * math.sin(min(1.4, pitch_body)) if not hugged else 0.0
        kit.root.location = (P.x, P.y, P.z + lift)
        kit.root.rotation_euler = (lean, 0, yaw)
        kit.root.scale = (sxy * (1 + breath), sxy * (1 + breath), sz * (1 + breath * 1.5))
        kf(kit.root, 'location', f, 0); kf(kit.root, 'rotation_euler', f, 0); kf(kit.root, 'scale', f, 0)
        kit.hips.rotation_euler = (pitch_body, 0, 0); kf(kit.hips, 'rotation_euler', f, 0)
        kit.neck.rotation_euler = (-pitch_body + st['hp'] * 1.0, 0, st['hy']); kf(kit.neck, 'rotation_euler', f, 0)
        kit.head.rotation_euler = (0, st['hr'], 0)
        kit.head.location = (0, 0, lerp(0.13, 0.085, st['loaf'])); kf(kit.head, 'rotation_euler', f, 0); kf(kit.head, 'location', f, 0)
        animate_face(kit, st, f, t, P, True)
        # ears
        # tail
        animate_tail(kit, st, f, t)
        # arms
        ax, az = st['arm']
        for ai, piv in enumerate(kit.arm_piv):
            sg = -1 if ai == 0 else 1
            piv.rotation_euler = (ax - pitch_body, 0, -sg * az); kf(piv, 'rotation_euler', f, 0)
        # front feet (hind feet) tuck under body when loafing
        for sgi, ft in enumerate(kit.feet):
            sg = -1 if sgi == 0 else 1
            ft.location = (sg * 0.088, lerp(-0.07, 0.02, st['loaf']), 0.03); kf(ft, 'location', f, 0)
        # ---------------- parents
        for crit, trk, nm in ((mama, mama_track, "mama"), (papa, papa_track, "papa")):
            ps = parent_state(nm, t)
            p2, a2, lean2 = trk.pos_at(t)
            PP = Vector((p2.x + trk.start[0], p2.y + trk.start[1], p2.z))
            vis = 1.0 if t > 13.9 else 0.0001
            # silhouettes wait outside until the door is open enough; only visible after door opening begins
            sc = crit.s
            sz2 = 1 + a2; sxy2 = 1 / math.sqrt(max(sz2, 0.2))
            crit.root.location = PP
            crit.root.rotation_euler = (0, 0, 0 + (0.0))
            crit.root.scale = (sc * sxy2 * vis, sc * sxy2 * vis, sc * sz2 * vis)
            kf(crit.root, 'location', f, 0); kf(crit.root, 'rotation_euler', f, 0); kf(crit.root, 'scale', f, 0)
            crit.hips.rotation_euler = (ps['lean'] + lean2, 0, 0); kf(crit.hips, 'rotation_euler', f, 0)
            crit.neck.rotation_euler = (-ps['lean'] - lean2 + ps['hp'], 0, ps['hy']); kf(crit.neck, 'rotation_euler', f, 0)
            kf(crit.neck, 'location', f, 0)
            pst = dict(close=min(1.0, 0.1 + 0.3 * ps['smile'] + blink_curve(t, [16.0, 18.3, 19.4] if nm == "mama" else [16.7, 18.7])),
                       tilt=-0.3 * ps['smile'], gx=0.0, gz=0.0, smile=ps['smile'], frown=0.0,
                       open=pulse(t, 16.3, 16.5, 17.0, 17.4) * 0.4 + pulse(t, 18.0, 18.2, 18.6, 18.9) * 0.4, ear=0.7, tl=0.3, ta=0.1, tf=1.0, arm=ps['arm'])
            # look at the kitten
            kw = mama_hug_pos(t) if t >= T_HUG else kit_world(t)
            animate_face(crit, pst, f, t, PP, False)
            animate_tail(crit, pst, f, t)
            for ai, piv in enumerate(crit.arm_piv):
                sg = -1 if ai == 0 else 1
                piv.rotation_euler = (ps['arm'][0] - ps['lean'], 0, -sg * ps['arm'][1]); kf(piv, 'rotation_euler', f, 0)
        # ---------------- door, knob, clock
        door_ang = -math.radians(104) * smooth((t - T_DOOROPEN) / (T_DOORFULL - T_DOOROPEN))
        door_hinge.rotation_euler = (0, 0, door_ang); kf(door_hinge, 'rotation_euler', f, 0)
        knob_piv.rotation_euler = (0, math.radians(-45) * pulse(t, 13.2, 13.3, 13.5, 13.7), 0); kf(knob_piv, 'rotation_euler', f, 0)
        for (piv, rate) in zip(clock_hands, (1 / 43200.0 * 60, 1 / 3600.0 * 60, 1 / 60.0)):
            piv.rotation_euler = (0, -2 * math.pi * (t * rate), 0) if False else (0, 0, 0)
        clock_hands[0].rotation_euler = (0, -2 * math.pi * (t * 60 / 43200.0 + 0.34), 0)
        clock_hands[1].rotation_euler = (0, -2 * math.pi * (t * 60 / 3600.0 + 0.18), 0)
        clock_hands[2].rotation_euler = (0, -2 * math.pi * (math.floor(t) / 60.0 + (0.18 if (t % 1.0) < 0.1 else 0) * 0 + 0.0), 0)
        for h_ in clock_hands: kf(h_, 'rotation_euler', f, 0)
        # ---------------- lights
        ls = lights_state(t)
        win_light.data.energy = ls['win']; win_light.data.keyframe_insert('energy', frame=f)
        lamp_light.data.energy = ls['lamp']; lamp_light.data.keyframe_insert('energy', frame=f)
        ceil_light.data.energy = ls['ceil']; ceil_light.data.keyframe_insert('energy', frame=f)
        porch_light.data.energy = ls['porch']; porch_light.data.keyframe_insert('energy', frame=f)
        fill_light.data.energy = ls['fill']; fill_light.data.keyframe_insert('energy', frame=f)
        shade.color = (ls['shade'], 0, 0, 1); shade.keyframe_insert('color', frame=f)
        fog.color = (ls['fog'], 0, 0, 1); fog.keyframe_insert('color', frame=f)
        # ---------------- rain
        for (o, y, z, ph, spd) in rain:
            zz = 2.4 - ((t * spd + ph * 2) % 2.4)
            o.location = (ROOM_X + 0.5 + 0.25 * math.sin(ph), WIN_Y + y, zz); o.keyframe_insert('location', frame=f)
        for (o, y, z0, spd) in drops:
            zz = WIN_Z + WIN_H - ((z0 * WIN_H + t * spd) % WIN_H)
            o.location = (ROOM_X - 0.022, WIN_Y + y + 0.01 * math.sin(t * 2 + y * 9), zz); o.keyframe_insert('location', frame=f)
        # ---------------- camera
        pos, tgt, lens, focus = cam_shot(t)
        shot = shot_id(t)
        if shot != last_shot:
            cam_pos_s.v = Vector(pos); cam_tgt_s.v = Vector(tgt); last_shot = shot
        pos = cam_pos_s.step(pos, 1 / FPS); tg = cam_tgt_s.step(tgt, 1 / FPS)
        cam.location = pos; cam.rotation_quaternion = (tg - pos).to_track_quat('-Z', 'Y')
        cam_d.lens = lens; cam_d.dof.focus_distance = max(0.1, (focus - pos).length)
        cam_d.dof.aperture_fstop = 2.0 if shot != 0 else 3.2
        cam.keyframe_insert('location', frame=f); cam.keyframe_insert('rotation_quaternion', frame=f)
        cam_d.keyframe_insert('lens', frame=f); cam_d.dof.keyframe_insert('focus_distance', frame=f)
        cam_d.dof.keyframe_insert('aperture_fstop', frame=f)
    for o in bpy.data.objects: set_interp(o, 'LINEAR')
    set_interp(cam, 'CONSTANT')

def animate_face(c, st, f, t, P, is_kit):
    # eyes
    for si, sock in enumerate(c.eye_sock):
        sg = -1 if si == 0 else 1
        c.eyes[si].rotation_euler = (-st['gz'] * 0.8, 0, st['gx'] * 0.8); kf(c.eyes[si], 'rotation_euler', f, 0)
        ang = math.radians(10) + st['close'] * math.radians(105)
        c.lids[si].rotation_euler = (ang, sg * st['tilt'] * 0.4, 0); kf(c.lids[si], 'rotation_euler', f, 0)
    # ears: perk 0 droop (fold out/down) .. 1 perky (upright, forward)
    ear = st['ear']
    for ei, e in enumerate(c.ears):
        sg = -1 if ei == 0 else 1
        flick = 0.06 * math.sin(t * 9 + ei * 2) * (1 if is_kit and 10.3 < t < 10.9 else 0)
        e.rotation_euler = (lerp(0.35, -0.12, ear) + flick, sg * lerp(-0.1, 0.45, 1 - ear) * -1 + 0.0, sg * lerp(0.85, 0.2, ear))
        e.rotation_euler = (lerp(0.45, -0.1, ear) + flick, 0, sg * lerp(0.95, 0.18, ear)); kf(e, 'rotation_euler', f, 0)
    # mouth
    sks = c.mouth.data.shape_keys.key_blocks
    sks['smile'].value = st['smile']; sks['frown'].value = st['frown']
    sks['smile'].keyframe_insert('value', frame=f); sks['frown'].keyframe_insert('value', frame=f)
    o = st['open']
    c.mouthO.scale = (0.001 + o * 1.0, 0.001 + o * 1.0, 0.001 + o * 1.1); kf(c.mouthO, 'scale', f, 0)
    c.tongue.scale = (0.001 + o, 0.001 + o, 0.001 + o); kf(c.tongue, 'scale', f, 0)

def animate_tail(c, st, f, t):
    for i, seg in enumerate(c.tail):
        wag = st['ta'] * math.sin(2 * math.pi * st['tf'] * t - 0.75 * i) * (0.4 + 0.25 * i)
        # tail starts out/back and curls: lift>0 raises it up in an S, lift<0 lets it lie on the floor
        base = 1.5 - 1.0 * st['tl'] if i == 0 else (0.28 + 0.12 * st['tl'] * (1 if i % 2 else -1) * 0.5)
        if i == 0: pitch = 1.1 - 0.9 * st['tl'] + 0.0
        else: pitch = 0.2 + 0.18 * st['tl']
        seg.rotation_euler = (-pitch if i == 0 else -0.24 - 0.12 * st['tl'] + 0.0, 0, wag)
        seg.rotation_euler = (pitch * -1 if i == 0 else -(0.2 + 0.18 * st['tl']), 0, wag)
        kf(seg, 'rotation_euler', f, 0)

# ---------------------------------------------------------------- finalise materials, then animate
for m_ in bpy.data.materials:
    if not m_.node_tree: continue
    for n_ in m_.node_tree.nodes:
        if n_.type == 'BSDF_PRINCIPLED':
            try: n_.subsurface_method = 'BURLEY'
            except Exception: pass
    if m_.name in ('catch', 'bokeh', 'rain', 'night', 'outside'):
        try: m_.cycles.emission_sampling = 'NONE'
        except Exception: pass
write_all()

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
