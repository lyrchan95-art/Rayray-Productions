"""usage: python render_box.py OUTDIR box|table   -> box.png / table.png + *.json with compartment rects in image space"""
import sys, json, os
from kit import *
from bpy_extras.object_utils import world_to_camera_view
out, which = sys.argv[1], sys.argv[2]; q = float(os.environ.get('Q', 1))
W, H = 5.35, 3.85                      # half extents
RIM, D = 1.55, 1.3
# x0, x1, y0, y1 at the rim
WELLS = [(-4.95, .55, .22, 3.45), (.9, 4.95, .22, 3.45), (-4.95, -1.75, -3.45, -.12), (-1.4, 1.5, -3.45, -.12), (1.85, 4.95, -3.45, -.12)]


def sd(X, Y, cx, cy, hx, hy, r):
    qx = np.abs(X - cx) - hx + r; qy = np.abs(Y - cy) - hy + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


reset()
nx, ny = 860, 620
x = np.linspace(-W, W, nx); y = np.linspace(-H, H, ny); X, Y = np.meshgrid(x, y, indexing='ij')
Z = np.full(X.shape, RIM); o = sd(X, Y, 0, 0, W, H, 1.15)
Z += .16 * ss(-.42, -.3, o) * ss(.0, -.12, o)                       # raised lip
for a, b, c, d in WELLS:
    s = sd(X, Y, (a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, .62)
    Z -= (D + .16 * ss(-.42, -.3, o)) * ss(.03, -.34, s) ; Z += .05 * ss(.14, .03, s) * ss(-.02, .03, s)
Z = np.where(o > -.03, RIM - .3, Z)
i = np.arange(nx * ny).reshape(nx, ny); F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
keep = (o.ravel()[F] < 0).all(1)
dark = which == 'table'
add(mesh(np.stack([X, Y, Z], -1).reshape(-1, 3), F[keep]), M('#fbf6ec' if not dark else '#f7f2e8', rough=.3, sss=.15, coat=.25))


def wall(z0, z1, grow0, grow1, mat, r=1.15, arc=None):
    pts = []
    for k in range(4):
        cx, cy = [(1, 1), (-1, 1), (-1, -1), (1, -1)][k]
        for t in np.linspace(0, PI / 2, 24): pts.append((cx * (W - r) + math.cos(t + k * PI / 2) * r, cy * (H - r) + math.sin(t + k * PI / 2) * r))
    p = np.array(pts); n = len(p); V = []
    zs = [(z0, grow0 - .1), (z0 + .06, grow0), (z1 - .06, grow1), (z1, grow1 - .06), (z1 - .02, grow1 - .14)]
    for z, g in zs: V.append(np.column_stack([p * (1 + g / np.array([W, H])), np.full(n, z)]))
    V = np.concatenate(V); j = np.arange(n); f = [np.stack([j + a * n, (j + 1) % n + a * n, (j + 1) % n + (a + 1) * n, j + (a + 1) * n], -1) for a in range(len(zs) - 1)]
    add(mesh(V, np.concatenate(f)), mat)


body = M('#a3c57c' if not dark else '#2c2b2a', rough=.45, sss=.1); clasp = M('#8fb566' if not dark else '#1d1c1c', rough=.45, sss=.1)
wall(-.75, 1.22, -.28, .02, body); wall(1.2, 1.62, .1, .1, M('#fbf6ec' if not dark else '#33302e', rough=.3, coat=.25))
add(block((2.0, .12, .62), 7, 20), clasp, (0, -H - .04, .55), (.13, 0, 0)); add(block((.12, .9, .5), 7, 20), clasp, (-W - .06, 0, .6)); add(block((.12, .9, .5), 7, 20), clasp, (W + .06, 0, .6))

if dark:
    RES, O, C = (1200, 1000), 14.4, (.35, .1, .6)
    wd = bpy.data.materials.new('wood'); wd.use_nodes = True; nt = wd.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .5
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.18, 2.6, 1); mp.inputs['Rotation'].default_value = (0, 0, .06)
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 9; n.inputs['Distortion'].default_value = .6
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .72; r.color_ramp.elements[0].color = (*lin('#c08e5e'), 1); r.color_ramp.elements[1].color = (*lin('#e3bd90'), 1)
    for a, z in ((tc.outputs['Object'], mp.inputs[0]), (mp.outputs[0], n.inputs[0]), (n.outputs[0], r.inputs[0]), (r.outputs[0], b.inputs['Base Color'])): nt.links.new(a, z)
    add(mesh(np.array([[-30, -30, -.8], [30, -30, -.8], [30, 30, -.8], [-30, 30, -.8]], float), np.array([[0, 1, 2, 3]])), wd)
    def cloth(cx, cy, a, sx, sy, mat, seed, amp=.35):
        u, v = np.meshgrid(np.linspace(-1, 1, 260), np.linspace(-1, 1, 260), indexing='ij'); P = np.stack([u.ravel() * sx, v.ravel() * sy, u.ravel() * 0], -1)
        z = np.abs(fbm(P * np.array([.5, .16, 1]), 1.4, seed, 3)) * amp * 2; P[:, 2] = -.76 + z; P[:, 0] += fbm(P, .4, seed + 3) * .4; P[:, 1] += fbm(P, .4, seed + 9) * .4
        i = np.arange(260 * 260).reshape(260, 260); ob = add(mesh(P, np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)), mat, (cx, cy, 0), (0, 0, a))
        m = ob.modifiers.new('s', 'SOLIDIFY'); m.thickness = .05
    cloth(5.6, 4.0, -.35, 3.6, 4.6, M('#eadfcd', '#e0d2bc', 3, .9, 0, 0, .5, 60, sheen=.3), 2, .5)
    cloth(-6.4, -4.2, .25, 3.4, 3.2, M('#a9bd92', '#9bb083', 3, .9, 0, 0, .5, 60, sheen=.3), 7, .3)
    ws = M('#c99a63', '#a97843', 4, .4, .05, .3); bl = M('#1d1c1c', rough=.3, coat=.5)
    for dx in (0, .42):
        tube([(6.3 + dx, 4.4, .55, .1), (6.75 + dx * 1.25, -1.2, .1, .13)], .1, ws); tube([(6.75 + dx * 1.25, -1.2, .1, .135), (7.0 + dx * 1.35, -4.4, -.2, .15)], .1, bl)
else:
    RES, O, C = (1100, 860), 11.4, (0, -.12, .5)
cam = stage((int(RES[0] * q), int(RES[1] * q)), O, C, int(48 * q), .92)
bpy.context.view_layer.update(); sc = bpy.context.scene
def pj(px, py, pz): v = world_to_camera_view(sc, cam, Vector((px, py, pz))); return v.x, 1 - v.y
ox, oy = pj(0, 0, RIM); ar = RES[1] / RES[0]; wells = []
for a, b, c, d in WELLS:                    # stored in world units from the rim centre, so box and table share one layout
    x0, y1 = pj(a + .12, c + .05, RIM); x1, y0 = pj(b - .12, d - .05, RIM - .55)
    wells.append([round(v, 3) for v in ((x0 - ox) * O, (y0 - oy) * ar * O, (x1 - ox) * O, (y1 - oy) * ar * O)])
json.dump({'w': RES[0], 'h': RES[1], 'ox': round(ox, 4), 'oy': round(oy, 4), 'unit': 1 / O, 'wells': wells}, open(f'{out}/{which}.json', 'w'))
sc.render.filepath = os.path.abspath(f'{out}/{which}.png'); bpy.ops.render.render(write_still=True); print('OK', wells)
