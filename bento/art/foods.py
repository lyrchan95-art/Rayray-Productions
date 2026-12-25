"""Every food in the sticker library. Each function builds one portion at true relative scale."""
from kit import *
R = random.Random


def rice_pts(n, rx, ry, h, seed, p=4):
    r = np.random.default_rng(seed); out = []
    while len(out) < n:
        x, y = r.uniform(-1, 1, 2); d = (abs(x) ** p + abs(y) ** p) ** (1 / p)
        if d < 1: out.append((x * rx, y * ry, h * (1 - d ** 4) ** .5 * (.82 + .18 * r.random())))
    return out


def grains(pts, mats, seed=0, s=1.):
    rng = R(seed); g = [add(block((.15 * s, .065 * s, .06 * s), 2.2, 8), m, (0, 0, -99)) for m in mats]
    for p in pts: inst(rng.choice(g), p, (rng.uniform(-.6, .6), rng.uniform(-.6, .6), rng.uniform(0, 6.3)), rng.uniform(.85, 1.12))


WHITE = lambda: [M('#fffdf6', rough=.32, sss=.5), M('#f7f1e4', rough=.35, sss=.5)]


def _ricebed(mats, furi=None, n=2300, bits=None):
    add(block((1.5, 1.2, .55), 4, 30), M('#efe8d8', sss=.4), (0, 0, .02))
    grains(rice_pts(n, 1.6, 1.3, .68, 1), mats)
    if furi: sprinkle(furi, onto(np.concatenate([scatter2(150, 0, 0, 1.0, .72, 3), scatter2(45, 0, 0, .45, .35, 8)])), (.06, .045, .02), 4)


def rice(): _ricebed(WHITE(), [M('#1d221c'), M('#1d221c'), M('#e8792f'), M('#f4e2b8'), M('#7c9a3a')])
def multigrain(): _ricebed([M('#a5764a', rough=.4), M('#8a5638', rough=.4), M('#d9bd8f', rough=.4), M('#5a2f35', rough=.4)], SESAME())


def friedrice():
    _ricebed([M('#f0cf85', rough=.3, sss=.4), M('#e6bb66', rough=.3, sss=.4), M('#f8e2ab', rough=.3, sss=.4)])
    ms = [M('#5aa42f', coat=.4), M('#ee7a22', coat=.4), M('#ffd23f', coat=.3)]
    rng = R(5); b = [add(block((.11, .11, .11), 2, 10), ms[0], (0, 0, -99)), add(block((.1, .1, .1), 7, 10), ms[1], (0, 0, -99)), add(block((.2, .14, .08), 2.5, 12, disp=.08), ms[2], (0, 0, -99))]
    for p in onto(scatter2(75, 0, 0, 1.35, 1.05, 9)): inst(rng.choice(b), p, (rng.random(), rng.random(), rng.random() * 6), rng.uniform(.8, 1.2))


def salmon():
    def warp(P, U):
        x = U[:, 0]; Q = P.copy()
        Q[:, 1] *= 1 - .28 * ss(.0, 1, x) - .1 * ss(.3, 1, -x); Q[:, 2] *= 1 - .35 * ss(.2, 1, x)
        Q[:, 1] += -.28 * x ** 2 + .2; Q[:, 2] += .55 + .12 * np.cos(x * 2) + .02 * np.sin((x + .35 * U[:, 1] ** 2) * 26); return Q
    def sh(U, P):
        s = (U[:, 0] + .42 * U[:, 1] ** 2 - .15 * U[:, 1] + .03 * fbm(P, 1.2, 4)) * 5.4
        line = 1 - ss(.0, .11, np.abs(s - np.round(s)))
        c = mix(lin('#f4622a'), lin('#ff8445'), ss(-.4, .5, fbm(P, 1.6, 2)))
        c = mix(c, lin('#ffc49b'), line * .75 * ss(-.35, .25, U[:, 2]))
        return mix(c, lin('#b8461a'), ss(.45, .95, np.abs(U[:, 1])) * ss(-.3, .4, fbm(P, 5, 7)) * .5)
    add(block((2.05, .98, .5), 2.9, 150, sh, warp, .03, 5), M(vcol=True, rough=.3, sss=.25, coat=.55, bump=.12, bscale=14))
    sprinkle(SESAME(), onto(scatter2(60, -.35, .25, .75, .38, 2)), seed=3)


def _slices(n, size, shade, m, gap, lean=.28, warp=None, disp=.05, nexp=3.2, seg=70):
    for i in range(n):
        o = add(block(size, nexp, seg, shade, warp, disp, 4, i), m, ((i - (n - 1) / 2) * gap, .06 * math.sin(i * 2.1), size[2] * .95), (0, lean, .05 * math.cos(i * 3)))
        k = 1 - .1 * abs(i - (n - 1) / 2) / n * 2; o.scale = (1, k, k)


def teriyaki():
    def sh(U, P):
        skin_ = ss(.72, .9, np.maximum(np.abs(U[:, 1]), U[:, 2]))
        c = mix(lin('#d9995c'), lin('#c27a3c'), ss(-.3, .4, fbm(P, 5, 1)))
        return mix(c, mix(lin('#8a3a10'), lin('#4c1d08'), ss(-.2, .5, fbm(P, 3, 5))), skin_)
    _slices(6, (.33, .95, .48), sh, M(vcol=True, rough=.22, sss=.1, coat=.8, bump=.2, bscale=12), .56)
    sprinkle(SESAME()[:2], onto(scatter2(55, 0, 0, 1.5, .5, 2)), seed=3)


def katsu():
    def sh(U, P):
        crust = ss(.7, .82, np.sqrt(U[:, 1] ** 4 + U[:, 2] ** 4) ** .5)
        c = mix(lin('#f7e3c6'), lin('#ecc9a0'), ss(-.3, .4, fbm(P, 6, 1)))
        return mix(c, mix(lin('#d98a2b'), lin('#a85514'), ss(-.3, .5, fbm(P, 7, 5))), crust)
    _slices(5, (.3, 1.05, .52), sh, M(vcol=True, rough=.6, sss=.15, bump=.5, bscale=14), .62, .32, disp=.13)
    sauce = M('#3d1407', rough=.12, coat=1)
    for k in range(3):
        y = -.35 + k * .35; tube([(*p, .05) for p in onto([(x, y + .12 * math.sin(x * 5 + k)) for x in np.linspace(-1.35, 1.35, 14)])], .05, sauce)


def grilled():
    def sh(U, P):
        cut = ss(.75, .93, np.abs(U[:, 0]))
        c = mix(lin('#efc48c'), lin('#d9a05c'), ss(-.3, .4, fbm(P, 3, 1)))
        g = np.abs(((P[:, 1] + P[:, 0] * .6) * 1.7) % 1 - .5)
        c = mix(c, lin('#4a2410'), (1 - ss(.1, .2, g)) * ss(.2, .6, U[:, 2]) * .9)
        return mix(c, lin('#f8e6cd'), cut)
    _slices(5, (.36, .98, .45), sh, M(vcol=True, rough=.4, sss=.2, coat=.25, bump=.25, bscale=10), .66, .2)
    sprinkle([M('#4f7d2a'), M('#2f5418')], onto(scatter2(45, 0, 0, 1.6, .6, 2)), (.06, .03, .015), 3)


def shrimp():
    def sh(P): return mix(lin('#f3bb5c'), lin('#dc8b2b'), ss(-.3, .5, fbm(P, 5, 3)))
    b = M(vcol=True, rough=.55, sss=.2, bump=.6, bscale=11); t = M('#e2431e', '#ff7a45', rough=.25, coat=.6)
    s = skin([[(-1.15, .5, .3, .2), (-.6, .72, .35, .33), (.1, .55, .38, .38), (.6, .1, .36, .36), (.72, -.45, .33, .24)]], .035, 4, .15, 4.5, sh)
    for k, (x, y, a) in enumerate([(-.35, .75, .1), (.1, -.05, -.1), (.55, -.85, .05)]):
        add(s.copy(), b, (x, y, .12 * k), (0, 0, a), 1.0)
        for d in (-.35, .25):
            o = add(block((.1, .34, .05), 2, 16), t, (x + .8 + d * .3, y - .85, .3 + .12 * k), (0, .3, d + a))


def bulgogi():
    ms = [M('#b0703f', '#6b3a1c', 3, .38, .15, .35, .4, 12), M('#c98d5c', '#7f4826', 3, .38, .15, .35, .4, 12)]
    r = R(2)
    for i in range(46):
        a = r.uniform(0, 6.28); d = r.random() ** .6
        o = ribbon(r.uniform(.45, .75), r.uniform(.17, .28), ms[i % 2], i, .13); o.location = (math.cos(a) * d * 1.15, math.sin(a) * d * .85, .15 + .55 * (1 - d * d) * (i / 46) + .1)
        o.rotation_euler = (r.uniform(-.5, .5), r.uniform(-.4, .4), r.uniform(0, 6))
    g = M('#69a832', rough=.3); ring = lathe([(.1, 0), (.13, .03), (.1, .06), (.07, .03), (.1, 0)], 20)
    for p in onto(scatter2(16, 0, 0, .9, .6, 5)): add(ring.copy(), g, p, (r.random(), r.random(), 0))
    sprinkle(SESAME()[:2], onto(scatter2(60, 0, 0, 1.1, .8, 2)), seed=3)


def _face(z, eye=.2, y=0, s=1., blush=True, tilt=True):
    """Kawaii face on a surface that points at the viewer (+Z)."""
    k = M('#2a1c18', rough=.2, coat=1); p = M('#ff9d8f', rough=.6)
    for sx in (-1, 1):
        add(block((.055 * s, .07 * s, .03 * s), 2, 12), k, (sx * eye, y, z))
        if blush: add(block((.09 * s, .055 * s, .015 * s), 2, 12), p, (sx * eye * 1.65, y - .13 * s, z - .02))
    tube([(-.055 * s, y - .06 * s, z + .01), (0, y - .1 * s, z + .015), (.055 * s, y - .06 * s, z + .01)], .013 * s, k).data.bevel_depth = 1


def onigiri():
    def tri(P, U):
        Q = P.copy(); y = U[:, 1]; Q[:, 0] *= 1 - .52 * ss(-.7, 1.05, y); return Q
    add(block((1.05, .95, .36), 3, 40, None, tri), M('#f2ecdd', sss=.4), (0, 0, .4))
    def on(P): return P
    r = np.random.default_rng(4); C, _ = [], 0
    U = r.normal(size=(2600, 3)); U = U / ((np.abs(U) ** 3).sum(1) ** (1 / 3))[:, None]; P = tri(U * np.array((1.06, .96, .37)), U)
    P[:, 2] += .4; grains([p for p in P if p[2] > .1], WHITE(), 2, .78)
    n = M('#17251b', '#0c1510', 8, .5, 0, .15, .5, 30)
    add(block((.47, .4, .43), 5, 30, None, lambda P, U: P), n, (0, -.6, .42))
    _face(.86, .24, .12, 1.25)


def kimbap():
    fill = ['#ffd23f', '#f08024', '#4f9a35', '#d9485b', '#f3e2c3', '#7a4a2a']
    def sh(r, t, x, y):
        P = np.stack([x, y, x * 0], -1); c = mix(lin('#fffaf0'), lin('#e9dfcb'), ss(-.1, .5, fbm(P, 9, 1)))
        k = ((t + .3 * np.sin(r * 5)) / (2 * PI) * 6 % 6).astype(int); f = np.array([lin(h) for h in fill])[k]
        c = np.where((r < .52)[:, None], f, c); return np.where((r > .93)[:, None], lin('#14221a'), c)
    g = [M('#fffdf6', sss=.4)]; m = M(vcol=True, rough=.35, sss=.2, coat=.3, bump=.25, bscale=12)
    for i, (x, y, a) in enumerate([(-.85, .55, .2), (.62, .68, 1.4), (-.68, -.75, 2.6), (.85, -.62, 4)]):
        o = add(disc(.72, .55, sh, lambda r, t: .04 * np.sin(r * 20 + t * 6) * (r < .52)), m, (x, y, .02 * i), (.12, .1 * (-1) ** i, a))
        rr = np.random.default_rng(i); A = rr.uniform(0, 6.3, 120); D = rr.uniform(.57, .9, 120) * .72
        grains(onto([(x + math.cos(q) * d, y + math.sin(q) * d) for q, d in zip(A, D)]), g, i, .75)
    sprinkle(SESAME()[:2], onto(scatter2(40, 0, 0, 1.4, 1.2, 2)), (.05, .03, .02), 3)


def tteokbokki():
    red = M('#f77a4a', '#ee4f22', 2, .18, .35, .8); r = R(6)
    add(block((1.45, 1.15, .22), 3, 40, disp=.1), M('#c22a08', rough=.08, coat=1), (0, 0, .12))
    s = block((.52, .19, .19), 5, 30)
    for i in range(17):
        a = i * 2.4; d = (i / 17) ** .55
        add(s.copy(), red, (math.cos(a) * d * 1.05, math.sin(a) * d * .78, .3 + .35 * (1 - d)), (0, r.uniform(-.2, .2), r.uniform(0, 3)))
    fc = M('#eac07a', '#d79c4d', rough=.35, coat=.5)
    for x, y, a in ((.5, .4, .4), (-.5, -.35, 2)): add(block((.36, .3, .05), 5, 20), fc, (x, y, .72), (.2, .2, a))
    ring = lathe([(.1, 0), (.13, .03), (.1, .06), (.07, .03), (.1, 0)], 20); g = M('#6db035', rough=.3)
    for p in onto(scatter2(15, 0, 0, 1, .7, 5)): add(ring.copy(), g, p, (r.random() * .6, r.random() * .6, 0))
    sprinkle(SESAME()[:2], onto(scatter2(50, 0, 0, 1.1, .8, 2)), seed=3)


def soba():
    m = [M('#8f7257', '#6f543e', 6, .3, .2, .4), M('#a58667', rough=.3, coat=.4)]; r = np.random.default_rng(3)
    for i in range(70):
        a = r.uniform(0, 6.28); R0 = r.uniform(.12, 1.15); pts = []
        for k in range(9):
            q = a + k * .55; w = R0 * (1 + .12 * math.sin(k * 1.7 + i)); pts.append((math.cos(q) * w * 1.15, math.sin(q) * w * .9, .1 + .6 * (1 - (w / 1.4) ** 2) + r.uniform(-.06, .08), .052))
        tube(pts, .05, m[i % 2], 3)
    g = M('#6db035', rough=.3); ring = lathe([(.1, 0), (.13, .03), (.1, .06), (.07, .03), (.1, 0)], 20)
    for p in onto(scatter2(18, 0, 0, .7, .5, 5)): add(ring.copy(), g, p, (r.random() * .6, r.random() * .6, 0))
    sprinkle([M('#16241b')], onto(scatter2(40, 0, 0, .8, .5, 2)), (.14, .025, .012), 3)


def toast():
    def sh(U, P):
        crust = ss(.8, .95, np.maximum(np.abs(U[:, 0]), np.abs(U[:, 1])))
        c = mix(lin('#f3d3a0'), lin('#d99d55'), ss(-.2, .5, fbm(P, 3, 1))); return mix(c, lin('#a5622a'), crust)
    def w(P, U): Q = P.copy(); Q[:, 0] *= 1 + .1 * ss(.2, .7, U[:, 1]); return Q
    add(block((1.15, 1.15, .24), 5, 80, sh, w, .06, 5), M(vcol=True, rough=.65, bump=.6, bscale=12), (0, 0, .25))
    def av(U, P): return mix(lin('#e9e57f'), lin('#7fae35'), ss(.45, .98, np.hypot(U[:, 0], U[:, 1])))
    m = M(vcol=True, rough=.3, sss=.3, coat=.3)
    def bend(P, U): Q = P.copy(); Q[:, 1] += .16 * U[:, 0] ** 2; return Q
    for i in range(6): add(block((.86, .2, .1), 2.4, 30, av, bend), m, (.05 * math.sin(i), .72 - i * .29, .56 + .015 * i), (.3, 0, .12))
    sprinkle([M('#d8301a'), M('#f6e7c4'), M('#1c1a19')], onto(scatter2(60, 0, 0, .8, .8, 2)), (.045, .03, .02), 3)


def egg():
    def sh(r, t, x, y):
        P = np.stack([x, y, x * 0], -1); k = r + .025 * fbm(P, 3, 2)
        c = mix(lin('#ff8a0a'), lin('#ffb224'), ss(.25, .56, k)); return mix(c, lin('#fffaf1'), ss(.57, .61, k))
    ed = lambda t: 1 + .1 * np.cos(t) + .02 * np.cos(2 * t)
    m = M(vcol=True, rough=.16, sss=.35, coat=.7); w = M('#fff8ee', rough=.3, sss=.4)
    for x, y, a, rx in ((-.55, .28, .5, 0), (.62, -.22, 2.4, .1)):
        add(disc(.88, .52, sh, lambda r, t: .1 * ss(.62, .3, r), ed), m, (x, y, .05), (.1, rx, a))
    sprinkle(SESAME() + [M('#e8792f')], onto(np.concatenate([scatter2(26, -.45, .3, .55, .45, 2), scatter2(30, .65, -.2, .6, .5, 5)])), (.05, .032, .02), 3)


def tofu():
    def sh(U, P): return mix(mix(lin('#fbf0d6'), lin('#f0dcb0'), ss(-.2, .5, fbm(P, 3, 1))), lin('#c9853a'), np.clip(ss(.7, .95, U[:, 2]) * ss(-.45, .3, fbm(P, 3, 6)) * .85 + (np.sort(np.abs(U), 1)[:, 1] > .8) * .35, 0, 1))
    m = M(vcol=True, rough=.45, sss=.3, bump=.2, bscale=12)
    for i, (x, y, z) in enumerate([(-.95, .5, 0), (0, .62, 0), (.95, .45, 0), (-.75, -.45, 0), (.25, -.42, 0), (1.1, -.55, 0), (-.25, .1, .78), (.62, .08, .78)]):
        add(block((.42, .42, .38), 7, 36, sh, None, .02, 4, i), m, (x, y, .4 + z), (0, 0, i * 1.3 % .8 - .4))
    sprinkle(SESAME() + [M('#69a832')], onto(scatter2(60, 0, 0, 1.2, .7, 2)), (.05, .03, .02), 3)


def edamame():
    def sh(P): return mix(lin('#8cc63a'), lin('#5c9a1f'), ss(-.4, .5, fbm(P, 2, 3)))
    s = skin([[(-1.12, .22, 0, .04), (-.95, .16, 0, .13), (-.62, .03, 0, .3), (-.32, -.03, 0, .17), (0, -.06, 0, .34), (.32, -.04, 0, .17), (.62, .04, 0, .29), (.95, .2, 0, .11), (1.12, .3, 0, .03)]], .025, 3, .015, 6, sh)
    m = M(vcol=True, rough=.32, sss=.25, coat=.35, bump=.12, bscale=30)
    for x, y, z, a, f in ((-.15, .72, .3, -.12, 1), (.18, .2, .42, .1, -1), (-.2, -.32, .34, -.2, 1), (.2, -.82, .3, .06, -1)):
        add(s.copy(), m, (x, y, z), (0, 0, a), (1.12, f * 1.12, 1.12)) if f > 0 else add(s.copy(), m, (x, y, z), (0, 0, a + PI), 1.12)
    fl = M('#ffffff', trans=.3, rough=.1); sprinkle([fl], onto(scatter2(40, 0, 0, 1, .9, 2)), (.03, .03, .02), 3)


def tamagoyaki():
    def sh(U, P):
        r = np.hypot(P[:, 0], P[:, 1] * 1.25); t = np.arctan2(P[:, 1], P[:, 0])
        s = np.abs(((r * 4.2 - t / (2 * PI)) % 1) - .5); c = mix(lin('#ffd64e'), lin('#f0a827'), (1 - ss(.0, .14, s)) * .8)
        return mix(c, lin('#e79a26'), ss(.6, .95, np.maximum(np.abs(U[:, 0]), np.abs(U[:, 1]))) * ss(-.4, .3, fbm(P, 4, 1)) * .6)
    m = M(vcol=True, rough=.3, sss=.35, coat=.3, bump=.1, bscale=10)
    for x, y, a in ((-.72, .3, .15), (.62, .5, -.1), (.1, -.62, .05)): add(block((.62, .5, .32), 4.5, 60, sh, None, .03), m, (x, y, .34), (.12, 0, a))


def chickpeas():
    ms = [M('#e2ac57', '#c4832f', 5, .45, .2, .3, .2, 20), M('#d49a48', '#a8651f', 5, .45, .2, .3, .2, 20)]; r = R(3)
    b = skin([[(0, 0, 0, .19), (.1, 0, 0, .15), (.19, 0, .02, .06)], [(-.05, .05, 0, .17)], [(-.05, -.06, 0, .17)]], .025, 4)
    for i in range(62):
        a = i * 2.4; d = (i / 62) ** .5
        add(b.copy(), ms[i % 2], (math.cos(a) * d * 1.2, math.sin(a) * d * .95, .2 + .5 * (1 - d * d)), (r.random() * 6, r.random() * 6, r.random() * 6))
    sprinkle([M('#c22c12'), M('#4f7d2a')], onto(scatter2(70, 0, 0, 1.2, .9, 2)), (.035, .025, .015), 3)


def _floret(at, ang, scale, head, stem, seed):
    r = np.random.default_rng(seed); Mx = Matrix.Translation(at) @ Euler((0, 0, ang)).to_matrix().to_4x4() @ Matrix.Scale(scale, 4)
    st = skin([[(0, -1.0, 0, .19), (0, -.5, .02, .2), (0, 0, .05, .24)], [(0, -.4, 0, .15), (-.4, .15, .03, .13)], [(0, -.4, 0, .15), (.4, .15, .03, .13)], [(0, -.35, .05, .13), (.05, .15, .3, .14)]], .035, 5, .02, 4)
    add(st, stem).matrix_world = Mx
    doms = [(-.42, .28, .1, .36), (.42, .28, .1, .36), (0, .42, .22, .42), (0, .08, .42, .34), (-.2, .62, .08, .3), (.24, .62, .08, .3)]
    b = add(block((.075,) * 3, 2, 8, disp=.05, dscale=14), head, (0, 0, -99))
    for x, y, z, q in doms:
        add(block((q * .9,) * 3, 2, 16), head).matrix_world = Mx @ Matrix.Translation((x, y, z))
        U = r.normal(size=(170, 3)); U /= np.linalg.norm(U, axis=1)[:, None]
        for u in U:
            if u[2] < -.4 or u[1] < -.55: continue
            o = inst(b, (0, 0, 0)); o.matrix_world = Mx @ Matrix.Translation(Vector((x, y, z)) + Vector(u) * q) @ Matrix.Scale(r.uniform(.75, 1.25), 4)


def broccoli():
    h = M('#2f7a24', '#1f5c1a', 5, .5, .1, .15, .8, 30); s = M('#8fc152', '#6fa838', 3, .4, .25, .2)
    for at, a, k, sd in (((-.58, .5, .3), .55, .95, 1), ((.6, .55, .35), -.25, .92, 2), ((-.52, -.5, .4), .9, .95, 3), ((.55, -.5, .5), -.5, .9, 4)): _floret(at, a, k, h, s, sd)
    sprinkle([M('#e8792f'), M('#f6e7c4'), M('#f6e7c4')], onto(scatter2(55, 0, 0, 1.3, 1.1, 2)), (.045, .03, .02), 3)


def cauliflower():
    h = M('#fffbee', '#f0e4c4', 4, .5, .35, .1, .6, 30); s = M('#d5e2a5', '#eef0cf', 3, .4, .25, .2)
    for at, a, k, sd in (((-.6, .35, .3), .6, .95, 5), ((.62, .45, .35), -.5, .92, 6), ((.05, -.6, .45), .1, .88, 7)): _floret(at, a, k, h, s, sd)
    sprinkle([M('#4f7d2a'), M('#c98a2f')], onto(scatter2(45, 0, 0, 1.1, 1, 2)), (.04, .03, .015), 3)


def corn():
    ks = [M('#ffcb2e', '#ffb414', 6, .22, .35, .6), M('#ffd95a', '#ffc021', 6, .22, .35, .6)]; k = [add(block((.105, .1, .12), 3.2, 10), m, (0, 0, -99)) for m in ks]; r = R(1)
    core = M('#f4e2a4')
    for y, a, L in ((.48, .1, 1.25), (-.52, -.08, 1.15)):
        root = Matrix.Translation((0, y, .5)) @ Euler((0, 0, a)).to_matrix().to_4x4()
        add(block((L, .38, .38), 5, 20), core).matrix_world = root
        for i in range(int(L * 2 / .2)):
            for j in range(14):
                t = j / 14 * 2 * PI; x = -L + .1 + i * .2; q = .44
                o = inst(k[r.random() > .7], (0, 0, 0)); o.matrix_world = root @ Matrix.Translation((x, math.cos(t) * q, math.sin(t) * q)) @ Euler((t, 0, 0)).to_matrix().to_4x4() @ Euler((PI / 2 * 0, 0, 0)).to_matrix().to_4x4()
    sprinkle([M('#4f7d2a'), M('#d8301a')], onto(scatter2(40, 0, 0, 1.2, .9, 2)), (.035, .025, .015), 3)


def _fan(d, m, spots):
    for i, (x, y, z, rx, ry, a) in enumerate(spots): add(d.copy(), m, (x, y, z), (rx, ry, a))


def cucumber():
    def sh(r, t, x, y):
        c = mix(lin('#e4f0b4'), lin('#c5de86'), ss(.35, .8, r)); s = np.abs(((t / (2 * PI) * 3) % 1) - .5)
        seeds = (np.sin(t * 24) * np.sin(r * 38) > .3) & (r > .2) & (r < .56) & (s < .36)
        c = mix(c, lin('#f8fadb'), seeds * .75); return np.where((r > .93)[:, None], lin('#2f7327'), mix(c, lin('#a5cf5e'), ss(.8, .92, r)))
    m = M(vcol=True, rough=.2, sss=.35, coat=.6)
    _fan(disc(.66, .16, sh), m, [(-.75, .5, .02, .15, -.1, 0), (.1, .62, .1, .2, -.15, 1), (.85, .35, .18, .22, -.2, 2), (-.42, -.42, .16, .25, -.12, 3), (.48, -.5, .25, .28, -.2, 4)])


def tomato():
    def sh(r, t, x, y):
        a = np.abs(((t / (2 * PI) * 3) % 1) - .5); c = mix(lin('#e0331b'), lin('#f4603a'), ss(.6, .8, r))
        gel = (r < .74) & (r > .2) & (a < .4); c = np.where(gel[:, None], lin('#d8431a'), c)
        sd = gel & (np.sin(t * 15) * np.sin(r * 22 + 1) > .55); c = np.where(sd[:, None], lin('#ffd27a'), c)
        return np.where((r > .94)[:, None], lin('#c91d10'), c)
    m = M(vcol=True, rough=.12, sss=.25, coat=.9); d = disc(.6, .46, sh, lambda r, t: -.05 * ((r < .72) & (r > .2)))
    _fan(d, m, [(-.55, .5, 0, .15, .1, .4), (-.35, -.6, 0, .2, -.1, 2)])
    red = M('#e62a17', '#d01c0e', 1.5, .1, .2, 1); g = M('#4d8a28', rough=.5)
    for x, y in ((.62, .35), (.72, -.62)):
        add(block((.56, .56, .52), 2.1, 30), red, (x, y, .5))
        for i in range(5):
            a = i * 1.257 + x; tube([(x, y + .1, 1.0, .03), (x + math.cos(a) * .15, y + .1 + math.sin(a) * .15, 1.02, .04), (x + math.cos(a) * .3, y + .1 + math.sin(a) * .3, .95, .012)], .03, g)
        tube([(x, y + .1, 1.0, .03), (x + .05, y + .15, 1.2, .03)], .03, g)


def carrot():
    def sh(r, t, x, y): return mix(mix(lin('#ff9a3c'), lin('#f57a14'), ss(.3, .45, r)), lin('#ffb25e'), np.abs(np.sin(t * 2.5)) ** 14 * ss(.1, .3, r) * .6)
    d = disc(.55, .2, sh, lambda r, t: -.05 * np.abs(np.sin(t * 2.5)) ** 10 * r, lambda t: .82 + .2 * np.abs(np.cos(t * 2.5)) ** .7)
    _fan(d, M(vcol=True, rough=.25, sss=.35, coat=.5), [(-.6, .5, 0, .1, 0, .2), (.55, .6, .05, .15, -.1, 1), (-.5, -.55, .08, .2, .1, 2), (.62, -.45, .15, .25, -.1, 3.2), (.02, .03, .3, .1, .1, .6)])


def sweetpotato():
    def sh(r, t, x, y):
        P = np.stack([x, y, x * 0], -1); c = mix(lin('#ffb03e'), lin('#ee8a1c'), ss(-.3, .5, fbm(P, 4, 1)))
        c = mix(c, lin('#a4541a'), ss(.1, .6, fbm(P, 3, 8)) * .6); return np.where((r > .94)[:, None], lin('#7d2b45'), c)
    d = disc(.68, .3, sh, None, lambda t: 1 + .05 * np.cos(2 * t + 1) + .03 * np.sin(3 * t))
    _fan(d, M(vcol=True, rough=.4, sss=.25, coat=.25, bump=.2, bscale=10), [(-.7, .5, 0, .1, -.1, 0), (.5, .6, .12, .18, -.15, 1), (-.45, -.5, .2, .25, .1, 2), (.7, -.4, .28, .25, -.18, 3.5)])
    sprinkle([M('#1c1a19'), M('#f6e7c4')], onto(scatter2(45, 0, 0, 1.1, .9, 2)), (.045, .03, .02), 3)


def kimchi():
    ms = [M('#f3a27a', '#e2502a', 3, .15, .3, .9), M('#fbe3c2', '#ee7a48', 3, .15, .3, .9), M('#c93512', '#e8622f', 3, .15, .3, .9)]; r = R(8)
    for i in range(34):
        a = r.uniform(0, 6.28); d = r.random() ** .6; o = ribbon(r.uniform(.4, .65), r.uniform(.24, .38), ms[i % 3], i + 90, .14, .05)
        o.location = (math.cos(a) * d * 1.0, math.sin(a) * d * .8, .2 + .5 * (1 - d * d) * (i / 34)); o.rotation_euler = (r.uniform(-.5, .5), r.uniform(-.4, .4), r.uniform(0, 6))
    sprinkle([M('#b81d0a'), M('#f6e7c4'), M('#5f9a2d')], onto(scatter2(90, 0, 0, 1.1, .85, 2)), (.045, .03, .02), 3)


def avocado():
    def sh(r, t, x, y):
        c = mix(lin('#f2ec93'), lin('#c9d95c'), ss(.4, .8, r)); c = mix(c, lin('#7cab36'), ss(.78, .95, r)); return np.where((r > .955)[:, None], lin('#2c4420'), c)
    e = lambda t: 1 + .3 * np.cos(t - PI / 2) ** 3 * (np.sin(t) > 0) - .05 * np.abs(np.cos(t)) ** 2
    m = M(vcol=True, rough=.28, sss=.35, coat=.35); d = disc(.92, .5, sh, lambda r, t: -.12 * ss(.5, .3, r), e)
    add(d, m, (-.45, 0, .05), (0, .08, .35))
    add(block((.42, .44, .4), 2.1, 30, disp=.03), M('#8a4d22', '#6a3513', 3, .22, .1, .7), (-.42, -.05, .58))
    def av(U, P): return mix(lin('#eee98a'), lin('#7fae35'), ss(.5, .98, np.hypot(U[:, 0], U[:, 1])))
    def bend(P, U): Q = P.copy(); Q[:, 0] += .22 * U[:, 1] ** 2; return Q
    for i in range(4): add(block((.17, .82, .12), 2.4, 30, av, bend), m, (.62 + i * .25, -.12 + .03 * i, .2 + .05 * i), (0, -.35, -.12 * i))


def greens():
    st = M('#b9d98a', '#e3b7b5', 2, .4, .3); lf = [M('#5fae34', '#3f8a22', 4, .4, .2, .3), M('#79c043', '#4e9a2a', 4, .4, .2, .3)]; r = R(4)
    L = block((.17, .13, .02), 2.2, 14, None, lambda P, U: P + np.stack([U[:, 0] * 0, U[:, 0] * 0, .07 * U[:, 0] ** 2 + .05 * U[:, 1] ** 2], -1))
    for i in range(38):
        a = r.uniform(.2, 2.9); q = r.uniform(.7, 1.35); x0, y0 = r.uniform(-.35, .35), r.uniform(-.75, -.45)
        tip = (x0 + math.cos(a) * q * .95, y0 + math.sin(a) * q * 1.1, r.uniform(.3, .85)); tube([(x0, y0, .1, .03), ((x0 + tip[0]) / 2 + r.uniform(-.1, .1), (y0 + tip[1]) / 2, tip[2] * .8, .025), (*tip, .022)], .02, st, 3)
        for s in (-1, 1): add(L.copy(), lf[i % 2], (tip[0] + s * .15 * math.sin(a), tip[1] - s * .15 * math.cos(a), tip[2] + .04), (r.uniform(-.4, .4), r.uniform(-.4, .4), a + s * PI / 2), r.uniform(.8, 1.25))


def strawberry():
    def sh(P): return mix(mix(lin('#e8202a'), lin('#c90f1c'), ss(-.3, .5, fbm(P, 1.5, 2))), lin('#ffb3a0'), ss(.52, .78, P[:, 1]) * .5)
    b = skin([[(0, -.72, 0, .12), (0, -.45, 0, .36), (0, 0, 0, .58), (0, .32, 0, .6), (0, .5, 0, .5)]], .035, 10, .02, 3, sh)
    m = M(vcol=True, rough=.16, sss=.25, coat=.8); y = M('#ffd87a', rough=.3); g = M('#5aa42f', '#3f8420', 4, .45, .2)
    for (x, yy, a, k) in ((-.62, .15, .35, 1.), (.62, -.2, -.45, .92)):
        W = Matrix.Translation((x, yy, .55)) @ Euler((.2, 0, a)).to_matrix().to_4x4() @ Matrix.Scale(k, 4); add(b.copy(), m).matrix_world = W
        V = [v for v in b.vertices if v.normal.z > .0]; r = R(3); pts = []
        for v in r.sample(V, len(V)):
            if all((v.co - p.co).length > .19 for p in pts): pts.append(v)
        s = add(block((.022, .04, .018), 2, 6), y, (0, 0, -99))
        for v in pts: inst(s, (0, 0, 0)).matrix_world = W @ Matrix.Translation(v.co - v.normal * .004) @ v.normal.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        for i in range(8):
            t = i / 8 * 2 * PI; o = add(block((.1, .32, .025), 2.2, 14, None, lambda P, U: P + np.stack([P[:, 0] * -.5 * ss(0, 1, U[:, 1]), P[:, 1] * 0, .12 * U[:, 1] ** 2], -1)), g)
            o.matrix_world = W @ Matrix.Translation((math.cos(t) * .26, .86, math.sin(t) * .26 + .05)) @ Euler((PI / 2 * 1.2, 0, 0)).to_matrix().to_4x4() @ Euler((0, 0, t - PI / 2)).to_matrix().to_4x4()
        tube([(0, .8, .05, .05), (.03, 1.1, .1, .04)], .04, g).matrix_world = W


def grapes():
    ms = [M('#6a3f9e', '#4a2678', 2, .25, .3, .5), M('#7d52b5', '#57308a', 2, .25, .3, .5)]; r = R(5); n = 0
    for row, k in enumerate((4, 5, 4, 3, 2, 1)):
        for i in range(k):
            x = (i - (k - 1) / 2) * .5; y = .85 - row * .4
            for z in ((.3, .68) if 0 < i < k - 1 or k < 3 else (.3,)): add(block((.3, .3, .32), 2.05, 24), ms[n % 2], (x + r.uniform(-.05, .05), y + r.uniform(-.05, .05) + (z - .3) * .1, z + r.uniform(-.04, .04))); n += 1
    s = M('#8a9a4a', '#6a6a30', 3); tube([(0, .9, .6, .05), (.05, 1.25, .7, .05), (.25, 1.5, .7, .06)], .05, s)


def blueberry():
    m = [M('#3f4f93', '#27316a', 3, .45, .15, .15), M('#5566ad', '#323e7d', 3, .45, .15, .15)]; r = R(6); d = M('#1c2248')
    ring = lathe([(.06, 0), (.12, .045), (.09, .01), (.05, -.02)], 10)
    for i in range(19):
        a = i * 2.4; q = (i / 19) ** .5; p = Vector((math.cos(a) * q * 1.05, math.sin(a) * q * .85, .28 + .42 * (1 - q * q))); add(block((.29, .29, .26), 2.1, 20), m[i % 2], p)
        n = Vector((r.uniform(-.6, .6), r.uniform(-.8, .3), 1)).normalized(); add(ring.copy(), d).matrix_world = Matrix.Translation(p + n * .255) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4()


def _citrus(c1, c2, rind, n=10):
    def sh(r, t, x, y):
        s = np.abs(((t / (2 * PI) * n) % 1) - .5); P = np.stack([x * 6, y * 6, x * 0], -1)
        f = mix(lin(c1), lin(c2), ss(-.4, .5, np.sin(t * 60 + 8 * r) * .3 + fbm(P, 1, 3))); wall = (s * r * 2 * PI / n > (r * PI / n - .025)) | (r > .86) | (r < .07)
        f = np.where(wall[:, None], lin('#fff3cf'), f); return np.where((r > .93)[:, None], lin(rind), f)
    return sh, lambda r, t: .04 * np.sin(np.clip(1 - np.abs(((t / (2 * PI) * n) % 1) - .5) * 2, 0, 1) * PI / 2) * (r < .86)


def orange():
    sh, top = _citrus('#ff9d1e', '#ffb53d', '#f58410'); _fan(disc(.78, .22, sh, top), M(vcol=True, rough=.15, sss=.4, coat=.7), [(-.6, .32, 0, .1, -.1, 0), (.55, .4, .12, .18, -.15, .5), (.05, -.5, .3, .25, -.05, 1)])


def lemon():
    sh, top = _citrus('#ffe04a', '#ffee85', '#fbc916', 9)
    def half(me):
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, -1, 0), clear_outer=True); bm.to_mesh(me); bm.free(); return me
    m = M(vcol=True, rough=.15, sss=.4, coat=.7)
    add(half(disc(.85, .28, sh, top)), m, (-.3, -.1, .05), (.3, 0, .2)); add(half(disc(.85, .28, sh, top)), m, (.42, -.42, .3), (.35, -.1, -.25))


def kiwi():
    def sh(r, t, x, y):
        c = mix(lin('#fbf7cf'), lin('#8dc63a'), ss(.2, .42, r + .03 * np.sin(t * 22))); c = mix(c, lin('#6fae26'), ss(.5, .9, r))
        s = (np.sin(t * 17) > .55) & (np.abs(r - .42 - .05 * np.sin(t * 34)) < .05); c = np.where(s[:, None], lin('#1d160f'), c); return np.where((r > .95)[:, None], lin('#7a5a30'), c)
    _fan(disc(.72, .22, sh), M(vcol=True, rough=.15, sss=.4, coat=.7), [(-.6, .4, 0, .1, -.1, 0), (.6, .42, .12, .18, -.12, 1), (-.15, -.48, .28, .25, -.1, 2)])


def banana():
    def sh(r, t, x, y):
        c = mix(lin('#fff0b8'), lin('#fbe08c'), ss(.4, .9, r)); c = mix(c, lin('#c99a4a'), ((np.sin(t * 9) > .7) & (r > .1) & (r < .28)) * .8); return np.where((r > .95)[:, None], lin('#f0cd6a'), c)
    _fan(disc(.48, .24, sh), M(vcol=True, rough=.3, sss=.4, coat=.3), [(-.8, .45, 0, .1, 0, 0), (0, .6, .06, .15, -.1, 1), (.8, .4, .05, .1, -.1, 2), (-.42, -.25, .2, .2, .1, 3), (.42, -.22, .22, .2, -.1, 4), (0, -.72, .1, .2, 0, 5)])


def naruto():
    def sh(r, t, x, y):
        s = np.abs(((r * 2.4 - t / (2 * PI)) % 1) - .5); return mix(lin('#fffaf4'), lin('#ff7fa0'), (1 - ss(.1, .16, s)) * (r < .8) * (r > .06))
    _fan(disc(.6, .16, sh, None, lambda t: .94 + .06 * np.cos(t * 14)), M(vcol=True, rough=.3, sss=.4, coat=.3), [(-.58, .42, 0, .1, -.1, 0), (.52, .5, .1, .15, -.1, 1), (0, -.38, .2, .2, 0, 2)])


def star():
    m = M('#ffc93a', '#ffba1c', 2, .35, .4, .2)
    e = lambda t: .72 + .28 * (np.abs(((t / (2 * PI) * 5 + .25) % 1) - .5) * 2) ** 1.2
    d = disc(.72, .2, lambda r, t, x, y: mix(lin('#ffd04a'), lin('#ffbd22'), r), None, e, dome=.04); m = M(vcol=True, rough=.35, sss=.4, coat=.25)
    _fan(d, m, [(-.5, .4, 0, .1, 0, 0), (.6, .2, .1, .15, -.1, .5), (-.05, -.6, .18, .2, 0, .9)])


def bear():
    def sh(P):
        c = mix(lin('#d98f45'), lin('#c67a33'), ss(-.4, .5, fbm(P, 2, 1)))
        for sx in (-1, 1): c = mix(c, lin('#f6c98e'), ss(.2, .1, np.hypot(P[:, 0] - sx * .56, P[:, 1] - .56)))
        return mix(c, lin('#fbe6c4'), ss(1.05, .8, np.hypot(P[:, 0] / .3, (P[:, 1] + .2) / .22)) * (P[:, 2] > .2))
    s = skin([[(-.25, 0, .3, .5), (.25, 0, .3, .5)], [(0, -.2, .55, .22), (0, -.2, .6, .2)], [(-.54, .52, .3, .22)], [(.54, .52, .3, .22)]], .022, 14, 0, 3, sh, fine=4)
    add(s, M(vcol=True, rough=.4, sss=.3, coat=.2))
    k = M('#2a1c18', rough=.15, coat=1); p = M('#ff8f7e', rough=.6)
    for sx in (-1, 1): add(block((.06, .075, .04), 2, 12), k, (sx * .27, .06, .78)); add(block((.1, .06, .03), 2, 12), p, (sx * .45, -.14, .7))
    add(block((.075, .05, .04), 2, 12), k, (0, -.12, .83)); tube([(-.07, -.26, .8, .014), (0, -.21, .82, .014), (.07, -.26, .8, .014)], .014, k)


def chick():
    def sh(P): return mix(lin('#fffaf0'), lin('#f3e6cf'), ss(-.2, -.9, P[:, 1]) * .7)
    s = skin([[(0, -.45, .4, .62), (0, .1, .42, .56), (0, .4, .42, .42)], [(-.5, -.25, .45, .2), (-.78, -.05, .4, .1)], [(.5, -.25, .45, .2), (.78, -.05, .4, .1)]], .026, 16, .012, 6, sh, fine=4)
    add(s, M(vcol=True, rough=.5, sss=.4)); red = M('#e8331f', rough=.25, sss=.2, coat=.5); o = M('#ff9d1e', rough=.3, coat=.4)
    add(skin([[(-.16, .78, .45, .1), (-.18, .92, .45, .1)], [(0, .82, .45, .12), (0, 1.02, .45, .12)], [(.16, .78, .45, .1), (.18, .92, .45, .1)]], .025, 5), red)
    add(block((.11, .075, .1), 2.2, 14), o, (0, .16, 1.0)); add(block((.06, .09, .05), 2, 12), red, (0, .02, .98))
    k = M('#2a1c18', rough=.15, coat=1); p = M('#ffab9b', rough=.6)
    for sx in (-1, 1):
        add(block((.055, .07, .04), 2, 12), k, (sx * .23, .24, .93)); add(block((.09, .055, .03), 2, 12), p, (sx * .35, .1, .88))
        tube([(sx * .22, -1.0, .3, .04), (sx * .25, -1.2, .3, .045)], .04, o)


def octopus():
    def sh(P): return mix(mix(lin('#f0583a'), lin('#d63a22'), ss(-.3, .5, fbm(P, 2, 1))), lin('#ffc09a'), ss(-.55, -.8, P[:, 1]) * .8)
    legs = [[(math.cos(a) * .2, -.2, .35 + math.sin(a) * .15, .2), (math.cos(a) * .42, -.6, .32 + math.sin(a) * .2, .13), (math.cos(a) * .72, -.72, .3 + math.sin(a) * .28, .09)] for a in np.linspace(0, 2 * PI, 7)[:-1]]
    s = skin([[(0, .5, .38, .34), (0, .1, .38, .42), (0, -.2, .36, .4)]] + legs, .024, 8, 0, 3, sh, fine=4); m = M(vcol=True, rough=.2, sss=.25, coat=.6); k = M('#2a1c18', rough=.2)
    for x, y, a in ((-.72, .15, .15), (.72, -.05, -.15)):
        W = Matrix.Translation((x, y, 0)) @ Euler((0, 0, a)).to_matrix().to_4x4(); add(s.copy(), m).matrix_world = W
        for sx in (-1, 1): add(block((.05, .065, .03), 2, 12), k).matrix_world = W @ Matrix.Translation((sx * .15, .16, .77))
        tube([(-.05, .03, .79, .013), (0, -.0, .795, .013), (.05, .03, .79, .013)], .013, k).matrix_world = W


def proteinballs():
    ms = [M('#6a3f22', '#4a2812', 5, .6, .1, 0, .7, 14), M('#d9b07a', '#b98647', 5, .6, .1, 0, .7, 14)]; co = [M('#fffdf5', rough=.7), M('#f3ecdc', rough=.7)]; r = np.random.default_rng(3)
    for i, (x, y, z) in enumerate([(-.62, .42, .5), (.58, .5, .5), (-.5, -.6, .5), (.68, -.5, .5), (.05, .0, 1.05)]):
        add(block((.52,) * 3, 2.05, 36, disp=.06, dscale=5, seed=i), ms[i % 2], (x, y, z))
        U = r.normal(size=(60 if i % 2 == 0 else 22, 3)); U /= np.linalg.norm(U, axis=1)[:, None]; sprinkle(co if i % 2 == 0 else [M('#3a1d0c')], [Vector((x, y, z)) + Vector(u) * .54 for u in U if u[2] > -.2], (.08, .022, .018) if i % 2 == 0 else (.06, .06, .04), i)


def pancakes():
    def sh(U, P): return mix(mix(lin('#d48a3a'), lin('#b5682a'), ss(-.2, .5, fbm(P, 1.5, 1))), lin('#f7dca0'), ss(.35, .0, np.abs(U[:, 2])) + ss(.88, .98, np.hypot(U[:, 0], U[:, 1])) * .0)
    m = M(vcol=True, rough=.5, sss=.2, bump=.15, bscale=8)
    for i in range(4): add(block((1.05, 1.05, .15), 2.6, 60, sh, None, .03, 2, i), m, (.04 * math.sin(i * 2), .04 * math.cos(i * 3), .16 + i * .26), (0, 0, i))
    sy = M('#b45c10', rough=.05, trans=.3, coat=1); add(skin([[(-.3, 0, 1.12, .3), (.3, .05, 1.12, .3)], [(.3, -.2, 1.1, .2), (.55, -.75, 1.05, .15), (.62, -1.0, .8, .1), (.62, -1.05, .5, .1)], [(-.3, -.2, 1.1, .2), (-.35, -.85, 1.05, .14), (-.36, -1.05, .75, .1)]], .035, 8), sy, (0, 0, .28), (0, 0, 0), (1, 1, .8))
    add(block((.26, .26, .13), 6, 20), M('#ffe27a', rough=.25, sss=.4, coat=.4), (-.15, .2, 1.32), (.05, .1, .4))
    b = M('#3f4f93', '#27316a', 3, .4)
    for x, y in ((.35, .35), (.5, .05), (.28, -.1)): add(block((.18,) * 3, 2, 16), b, (x, y, 1.34))


def boba():
    W = Euler((-math.radians(42), 0, 0)).to_matrix().to_4x4(); r = R(3)
    def put(me, m, T=Matrix()): o = add(me, m); o.matrix_world = W @ T; return o
    tea = lambda z: mix(lin('#d99a62'), lin('#f0c190'), ss(-.6, .8, z))
    pr = [(0, -1.0), (.62, -1.0), (.68, -.94), (.86, .75), (.86, .8), (0, .8)]; pf = np.array([(r_, z) for r_, z in pr]); q = np.concatenate([np.linspace(pf[i], pf[i+1], 14) for i in range(5)])
    put(lathe(q, 96, np.repeat(tea(q[:, 1]), 96, 0)), M(vcol=True, rough=.12, sss=.35, coat=1)); put(lathe([(0, 1.02), (.5, 1.0), (.84, .9), (.93, .86), (.93, .78), (.88, .74)], 96), M('#fff6ea', rough=.15, coat=.8))
    k = M('#2a130c', rough=.12, coat=1)
    for i in range(46):
        a = r.uniform(PI, 2 * PI); z = -.88 + r.random() ** 1.6 * .62; q_ = .6 + (z + 1) * .1; put(block((.13,) * 3, 2, 14), k, Matrix.Translation((math.cos(a) * q_, math.sin(a) * q_, z)))
    tube([(.15, 0, .9, .12), (.3, 0, 1.75, .12)], .12, M('#f3a6a0', rough=.25, coat=.5)).matrix_world = W
    for sx in (-1, 1):
        put(block((.06, .04, .08), 2, 12), k, Matrix.Translation((sx * .24, -.78, .22))); put(block((.1, .02, .06), 2, 12), M('#ff8f7e', rough=.6), Matrix.Translation((sx * .44, -.69, .08)))
    tube([(-.08, -.79, .13, .016), (0, -.8, .07, .016), (.08, -.79, .13, .016)], .016, k).matrix_world = W


def _cup(c1, c2, bits=None, heart=True, rough=.1):
    pl = M('#ffffff', rough=.08, sss=0, coat=1, alpha=.38)
    add(lathe([(0, .0), (.72, .0), (.78, .05), (.92, .62), (1.02, .64), (1.04, .68), (1.0, .72), (.9, .7), (.86, .62), (.75, .08)], 120), pl)
    def sh(r, t, x, y): return mix(lin(c1), lin(c2), ss(-.3, .5, fbm(np.stack([x, y, x * 0], -1), 3, 2)))
    add(disc(.87, .55, sh, lambda r, t: .02 * np.sin(r * 9 + 2 * np.sin(t))), M(vcol=True, rough=rough, sss=.2, coat=1, bump=.15, bscale=5))
    if bits: sprinkle([M(b) for b in bits], [(x, y, .57) for x, y in scatter2(70, 0, 0, .78, .78, 3)], (.045, .035, .02), 3)
    if heart:
        t = np.linspace(0, 2 * PI, 80, endpoint=False); X = 16 * np.sin(t) ** 3 / 17 * .27; Y = (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) / 17 * .27
        V = np.concatenate([[[0, 0, .72]], np.stack([X * .8, Y * .8, X * 0 + .7], -1), np.stack([X, Y, X * 0 + .6], -1)]); n = 80
        F = [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)] + [[1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n] for i in range(n)]
        me = mesh(V.tolist(), F); add(me, M('#fff4ee', rough=.3, sss=.3))


def chili(): _cup('#d8330f', '#b81f06', ['#ff8a3a', '#7a0f04', '#ffd27a'])
def yuzumayo(): _cup('#fff0b5', '#ffe28a', ['#f2b51d', '#6a9a2c'], rough=.25)
def ssamjang(): _cup('#8f3a14', '#6e260b', ['#f6e7c4', '#5f9a2d', '#c22c12'], rough=.25)
def goma(): _cup('#dcb47c', '#c79a5e', ['#f6e7c4', '#1c1a19'], rough=.2)
def greengoddess(): _cup('#a8cc5a', '#83b03a', ['#3f7a20', '#f8fadb'], rough=.2)


def soyfish():
    def sh(P): return mix(lin('#3a1608'), lin('#5a260e'), ss(-.2, .6, P[:, 1]))
    s = skin([[(-1.0, 0, .3, .1), (-.7, 0, .32, .3), (-.1, 0, .35, .42), (.45, 0, .32, .28), (.7, 0, .3, .14)], [(.7, 0, .3, .13), (1.0, .28, .28, .13)], [(.7, 0, .3, .13), (1.0, -.28, .28, .13)], [(-.1, .35, .35, .12), (.15, .5, .33, .07)]], .028, 6, 0, 3, sh)
    add(s, M(vcol=True, rough=.08, sss=.15, coat=1), rot=(0, 0, .3)); add(lathe([(0, -.16), (.17, -.16), (.17, .12), (.13, .16), (0, .16)], 40), M('#e8331f', rough=.25, coat=.6), (-1.1, -.34, .32), (0, PI / 2, .3))
    add(block((.07,) * 3, 2, 12), M('#ffffff', rough=.2), (-.6, -.05, .66)); add(block((.035,) * 3, 2, 10), M('#111111', rough=.2), (-.6, -.07, .72))




ALL = [k for k, v in list(globals().items()) if callable(v) and getattr(v, '__module__', '') == __name__ and not k.startswith('_')
       and k not in ('rice_pts', 'grains', 'WHITE')]
