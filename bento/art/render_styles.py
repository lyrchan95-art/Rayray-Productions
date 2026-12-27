"""usage: python render_styles.py OUTDIR STYLE box|table   (env Q scales resolution and samples)
Lunchbox styles beyond the classic. Same camera, rim height and world units as render_box.py,
so one placement works in every style; only the outline, the compartments and the materials change."""
import sys, json, os
from kit import *
from scipy.spatial import cKDTree
from bpy_extras.object_utils import world_to_camera_view
out, style, which = sys.argv[1:4]; q = float(os.environ.get('Q', 1)); RIM = 1.55; reset()


# ---------- outlines, counter-clockwise ----------
def even(p, n=1600):
    c = np.vstack([p, p[:1]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(c, axis=0).T))]; t = np.linspace(0, s[-1], n, endpoint=False)
    return np.column_stack([np.interp(t, s, c[:, 0]), np.interp(t, s, c[:, 1])])


def rrect(W, H, r, cx=0, cy=0):
    return even(np.array([(cx + sx * (W - r) + math.cos(t + k * PI / 2) * r, cy + sy * (H - r) + math.sin(t + k * PI / 2) * r) for k, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]) for t in np.linspace(0, PI / 2, 40)]))


def superellipse(W, H, n, cy=0):
    t = np.linspace(0, 2 * PI, 4000, endpoint=False); c, s = np.cos(t), np.sin(t); r = (np.abs(c / W) ** n + np.abs(s / H) ** n) ** (-1 / n)
    return even(np.column_stack([r * c, r * s + cy]))


def cat(W, H, cy):
    from scipy.ndimage import gaussian_filter1d
    t = np.linspace(0, 2 * PI, 4000, endpoint=False); c, s = np.cos(t), np.sin(t); n = 3.4
    r = (np.abs(c / W) ** n + np.abs(s / H) ** n) ** (-1 / n); x, y = r * c, r * s
    y = y + 1.45 * np.maximum(0, 1 - np.abs(np.abs(x) - 3.0) / 1.25) * (y > 0)
    return even(np.column_stack([gaussian_filter1d(x, 24, mode='wrap'), gaussian_filter1d(y, 24, mode='wrap') + cy]))


def normals(p):
    d = np.roll(p, -4, 0) - np.roll(p, 4, 0); return np.column_stack([d[:, 1], -d[:, 0]]) / np.hypot(*d.T)[:, None]


def signed(p, X, Y):
    """Distance to the outline, negative inside."""
    P = np.column_stack([X.ravel(), Y.ravel()]); d, i = cKDTree(p).query(P); n = normals(p)
    return (np.abs(np.einsum('ij,ij->i', P - p[i], n[i])) * .5 + d * .5).reshape(X.shape) * np.where(np.einsum('ij,ij->i', P - p[i], n[i]) > 0, 1, -1).reshape(X.shape)


def rbox(X, Y, a, b, c, d, r):
    qx = np.abs(X - (a + b) / 2) - (b - a) / 2 + r; qy = np.abs(Y - (c + d) / 2) - (d - c) / 2 + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


# ---------- materials ----------
def steel(c='#d9dcdd', rough=.24):
    m = M(c, rough=rough, sss=0); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1; return m


def wood(c1, c2, sc=(.18, 2.6, 1), rot=.06, rough=.5, sss=0.):
    wd = M(c1, rough=rough, sss=sss); nt = wd.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = sc; mp.inputs['Rotation'].default_value = (0, 0, rot)
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 9; n.inputs['Distortion'].default_value = .6
    r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .72; r.color_ramp.elements[0].color = (*lin(c1), 1); r.color_ramp.elements[1].color = (*lin(c2), 1)
    for a, z in ((tc.outputs['Object'], mp.inputs[0]), (mp.outputs[0], n.inputs[0]), (n.outputs[0], r.inputs[0]), (r.outputs[0], b.inputs['Base Color'])): nt.links.new(a, z)
    return wd


# ---------- one tray: moulded insert, body and rim ----------
def tray(p, wells, inner, body, rim, depth=1.3, lip=.16, r=.62, edge=.42, taper=.3, bottom=-.75):
    """`wells` are x0, x1, y0, y1; each is also trimmed to stay `edge` inside the outline."""
    x0, y0 = p.min(0) - .02; x1, y1 = p.max(0) + .02; nx = int((x1 - x0) * 80 * min(1, q * 1.4)); ny = int((y1 - y0) * 80 * min(1, q * 1.4))
    X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny), indexing='ij'); o = signed(p, X, Y)
    up = lip * ss(-.42, -.3, o) * ss(0, -.12, o); Z = RIM + up
    for w in wells:
        a = rbox(X, Y, *w, r); b = o + edge; k = .5; h = np.maximum(k - np.abs(a - b), 0) / k; s = np.maximum(a, b) + h * h * k * .25   # smooth intersection
        Z = Z - (depth + up) * ss(.03, -.34, s) + .05 * ss(.14, .03, s) * ss(-.02, .03, s)
    i = np.arange(nx * ny).reshape(nx, ny); F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    add(mesh(np.stack([X, Y, Z], -1).reshape(-1, 3), F[(o.ravel()[F] < -.005).all(1)]), inner)
    n = normals(p); c = len(p); j = np.arange(c)
    def wall(z0, z1, g0, g1, mat):
        zs = [(z0, g0 - .1), (z0 + .06, g0), (z1 - .06, g1), (z1, g1 - .06), (z1 - .02, g1 - .15)]
        V = np.concatenate([np.column_stack([p + n * g, np.full(c, z)]) for z, g in zs])
        add(mesh(V, np.concatenate([np.stack([j + a * c, (j + 1) % c + a * c, (j + 1) % c + (a + 1) * c, j + (a + 1) * c], -1) for a in range(len(zs) - 1)])), mat)
    wall(bottom, 1.22, -taper, .02, body); wall(1.2, 1.63, .1, .1, rim)


def cedar():
    W = [(-4.9, -.25, -3.4, 3.4), (.1, 4.9, .2, 3.4), (.1, 4.9, -3.4, -.15)]
    w = wood('#d9a468', '#f0cd98', (.25, 2.2, 1), 0, .5, .08); side = wood('#c98d50', '#e3b47a', (.12, .12, 3.2), 0, .5)
    p = superellipse(5.3, 3.8, 2.75); tray(p, W, w, side, wood('#cf9657', '#e8bd84', (.2, 1.2, 2), 0, .45), lip=.1, edge=.34, taper=.04)
    d = M('#7c4a26', rough=.6)       # cherry-bark stitching where the bentwood overlaps
    for k in range(5): add(block((.07, .05, .13), 5, 10), d, (1.0 + .0 * k, -3.83, .95 - k * .34), (0, 0, 0))
    return [(-4.45, -.35, -2.75, 2.75), (.2, 4.45, .3, 2.95), (.2, 4.45, -2.95, -.25)]


def tin():
    W = [(-4.95, -1.75, -3.45, 3.45), (-1.4, 4.95, .3, 3.45), (-1.4, 1.65, -3.45, -.02), (2.0, 4.95, -3.45, -.02)]
    st = steel('#c2c7c9', .42); p = rrect(5.35, 3.85, 1.0); tray(p, W, st, steel('#cfd3d5', .22), steel('#eceeee', .14), taper=.1)
    for sx in (-1, 1): add(block((.12, .75, .16), 6, 16), steel('#c3c8ca', .2), (sx * 5.5, 0, 1.0)); add(block((.07, .5, .42), 6, 16), steel('#dfe2e3', .18), (sx * 5.5, 0, .7))
    return W


def lacquer():
    c = [(-4.95, -1.75), (-1.55, 1.55), (1.75, 4.95)]; W = [(a, b, y0, y1) for y0, y1 in ((.17, 3.45), (-3.45, -.12)) for a, b in c]
    p = rrect(5.35, 3.85, .7); tray(p, W, M('#b3261c', '#9f1d15', 1.2, .14, .08, 1), M('#1a1615', rough=.12, coat=1, sss=0), M('#1d1817', rough=.12, coat=1, sss=0), r=.4, taper=.0)
    gold = steel('#e2b04a', .28); tube([(x, y, 1.3, .035) for x, y in (p + normals(p) * .05)[::20]] + [(*(p + normals(p) * .05)[0], 1.3, .035)], .035, gold)
    r = random.Random(8)                          # maki-e blossoms on the front face
    for x, z, s in ((-3.4, .5, 1.), (-2.6, .15, .7), (3.0, .35, .9), (3.75, .72, .6), (-3.95, .02, .55)):
        for k in range(5): a = k * 1.2566 + r.random(); add(block((.13 * s, .02, .1 * s), 2, 12), gold, (x + math.cos(a) * .16 * s, -3.87, z + math.sin(a) * .16 * s), (0, -a, 0))
    return W


def tiers():
    top = [(-4.85, .95, .52, 3.5), (1.3, 4.85, .52, 3.5)]; low = [(-4.85, -1.3, -3.5, -.52), (-.95, 4.85, -3.5, -.52)]
    a, b, c = M('#fdf7ee', rough=.3, sss=.15, coat=.25), M('#cdb8ec', rough=.42, sss=.1), M('#f7a99b', rough=.42, sss=.1)
    tray(rrect(5.25, 1.86, .95, 0, 2.02), top, a, b, a, edge=.36); tray(rrect(5.25, 1.86, .95, 0, -2.02), low, a, c, a, edge=.36)
    for y, m in ((2.02, '#b79ee0'), (-2.02, '#ee8f80')):
        for sx in (-1, 1): add(block((.12, .6, .4), 7, 20), M(m, rough=.42), (sx * 5.3, y, .65))
    return top + low


def kitty():
    W = [(-4.4, 4.4, .05, 2.45), (-4.6, -.17, -3.6, -.28), (.17, 4.6, -3.6, -.28)]
    cream = M('#fff8ee', rough=.3, sss=.15, coat=.25); p = cat(5.2, 3.2, -.72); tray(p, W, cream, M('#f6b26b', rough=.42, sss=.1), M('#f9bd7c', rough=.35, sss=.1, coat=.3), edge=.4)
    pk = M('#f7a7a0', rough=.45, sss=.2)
    for sx in (-1, 1): add(block((.42, .3, .05), 2.2, 24, warp=lambda P, U: np.column_stack([P[:, 0] * (1 - .55 * U[:, 1]), P[:, 1], P[:, 2]])), pk, (sx * 3.0, 2.98, 1.68))
    dk = M('#5a3a26', rough=.3, coat=.5)     # a sleepy face on the front
    for sx in (-1, 1): tube([(sx * 1.0 + .3 * math.cos(t), -3.94, .6 - .2 * math.sin(t), .05) for t in np.linspace(.2, PI - .2, 9)], .05, dk)
    add(block((.13, .05, .09), 2.2, 14), M('#ee7f78', rough=.35), (0, -3.96, .5)); tube([(-.22, -3.95, .3, .035), (-.1, -3.95, .22, .035), (0, -3.95, .34, .035), (.1, -3.95, .22, .035), (.22, -3.95, .3, .035)], .035, dk)
    for sx in (-1, 1):
        for k in (-1, 1): tube([(sx * 1.75, -3.93, .42 + k * .1, .025), (sx * 2.5, -3.93, .42 + k * .2, .025)], .025, dk)
    return [(-4.25, 4.25, .1, 2.35), (-4.35, -.22, -3.3, -.33), (.22, 4.35, -3.3, -.33)]


WELLS = dict(cedar=cedar, tin=tin, lacquer=lacquer, tiers=tiers, kitty=kitty)[style]()

if which == 'table':
    RES, O, C = (1200, 1000), 14.4, (.35, .1, .6)
    add(mesh(np.array([[-30, -30, -.8], [30, -30, -.8], [30, 30, -.8], [-30, 30, -.8]], float), np.array([[0, 1, 2, 3]])), wood('#c08e5e', '#e3bd90') if style != 'cedar' else M('#e4dacb', rough=.85, sss=0))
    def cloth(cx, cy, a, sx, sy, mat, seed, amp=.35):
        u, v = np.meshgrid(np.linspace(-1, 1, 260), np.linspace(-1, 1, 260), indexing='ij'); P = np.stack([u.ravel() * sx, v.ravel() * sy, u.ravel() * 0], -1)
        z = np.abs(fbm(P * np.array([.5, .16, 1]), 1.4, seed, 3)) * amp * 2; P[:, 2] = -.76 + z; P[:, 0] += fbm(P, .4, seed + 3) * .4; P[:, 1] += fbm(P, .4, seed + 9) * .4
        i = np.arange(260 * 260).reshape(260, 260); ob = add(mesh(P, np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)), mat, (cx, cy, 0), (0, 0, a))
        m = ob.modifiers.new('s', 'SOLIDIFY'); m.thickness = .05
    A, B_ = dict(cedar=('#b9c7a4', '#8fa3b5'), tin=('#f0d28a', '#e8e0d2'), lacquer=('#e9dfcf', '#33384a'), tiers=('#f3e6ea', '#c9b7e6'), kitty=('#eadfcd', '#f4bfae'))[style]
    f = lambda c: M(c, rough=.9, sss=0, bump=.5, bscale=60, sheen=.3)
    cloth(5.6, 4.0, -.35, 3.6, 4.6, f(A), 2, .5); cloth(-6.4, -4.2, .25, 3.4, 3.2, f(B_), 7, .3)
    ws = M('#c99a63', '#a97843', 4, .4, .05, .3); bl = M('#1d1c1c' if style != 'lacquer' else '#a3221a', rough=.3, coat=.5)
    for dx in (0, .42):
        tube([(6.3 + dx, 4.4, .55, .1), (6.75 + dx * 1.25, -1.2, .1, .13)], .1, ws); tube([(6.75 + dx * 1.25, -1.2, .1, .135), (7.0 + dx * 1.35, -4.4, -.2, .15)], .1, bl)
else:
    RES, O, C = (1100, 860), 11.4, (0, -.12, .5)
cam = stage((int(RES[0] * q), int(RES[1] * q)), O, C, max(18, int(20 * q)), .92)
bpy.context.view_layer.update(); sc = bpy.context.scene
def pj(px, py, pz): v = world_to_camera_view(sc, cam, Vector((px, py, pz))); return v.x, 1 - v.y
ox, oy = pj(0, 0, RIM); ar = RES[1] / RES[0]; wells = []
for a, b, c, d in WELLS:
    x0, y1 = pj(a + .12, c + .05, RIM); x1, y0 = pj(b - .12, d - .05, RIM - .55)
    wells.append([round(v, 3) for v in ((x0 - ox) * O, (y0 - oy) * ar * O, (x1 - ox) * O, (y1 - oy) * ar * O)])
json.dump({'ox': round(ox, 4), 'oy': round(oy, 4), 'unit': 1 / O, 'wells': wells}, open(f'{out}/{style}-{which}.json', 'w'))
sc.render.filepath = os.path.abspath(f'{out}/{style}-{which}.png'); bpy.ops.render.render(write_still=True); print('OK', style, which, wells)
