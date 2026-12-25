"""The 15 grown forms. Two of the same wild companion combine into one of these.
Each starts from the companion it was, repainted darker, then earns its own horns, mane, wings or crown."""
import creatures as C
import kit
from kit import *

GOLD = '#e8b24a'


def base(make):
    """the companion it used to be. What is built after this keeps its own colours"""
    out = make(); kit.SHIFT = None; return out


def horn(pts, r, col, rough=0.35, tip=2.0, **kw):
    p = curve(pts); return add_blob(Blob([tube(p, np.interp(np.linspace(0, 1, len(p)), [0, 1], [r, tip]), col)], res=0.016), mat_skin(rough=rough, sss=0.1, coat=0.5, **kw))


def ruff(x, y, d, rx, ry, rd, col, length=0.2, count=42000, cz=None, seed=9, thick=0.0055, down=0.0):
    """a mane: long hair that streams outwards from (x, y)"""
    b = Blob([ell(x, y, d, rx, ry, rd, col)]); add_blob(b, tone=0.7); z = (462 - (cz or y)) / S; x0 = (x - 256) / S
    add_fur(b, count, length, seed=seed, lift=0.32, clump=0.75, thick=thick, tone=0.16, flow=lambda p, n: np.stack([(p[:, 0] - x0) * 2.2, np.full(len(p), 0.25), (p[:, 2] - z) * 2.2 - down], -1)); return b


def bolt(x, y, d, size, tilt, col='#fff3a0', emit=2.4):
    z = [(0, 0), (11, -20), (2, -22), (14, -46), (-11, -17), (0, -15)]; t = math.radians(tilt); k = size / 46
    o = mesh(np.array([W(x + (u * math.cos(t) - v * math.sin(t)) * k, y + (u * math.sin(t) + v * math.cos(t)) * k, d) for u, v in z]), [(0, 1, 2, 3, 4, 5)], mat_flat(col, emit=emit), smooth_shade=False); o.modifiers.new('t', 'SOLIDIFY').thickness = 7 * k / S


def mirrored(pts, s):
    return [(256 + s * (x - 256), y, d) for x, y, d in pts]


def thornhare():
    b, f, yaw = base(C.petalit); wood = '#5b3a44'
    for s in (-1, 1):
        horn(mirrored([(280, 150, 44), (300, 104, 52), (346, 78, 44), (398, 88, 30)], s), 10, wood, rough=0.7); horn(mirrored([(322, 88, 50), (334, 56, 50), (366, 34, 44)], s), 7, wood, rough=0.7)
        for x, y, t in ((300, 104, -30), (330, 80, 14), (360, 76, 24), (384, 82, 40), (338, 54, 20)):
            leaf(256 + s * (x - 256), y, 50, 17, 4, s * t, '#8a4a58', vein=False, bend=0)
        flower(256 + s * 74, 82, 56, 19, '#b3203f', mid='#ffd36a', col2='#7d1030', petals=7, face_out=(s * 0.3, -1, 0.4))
    ruff(256, 336, 20, 92, 40, 62, '#e9d3d8', 0.17, 30000, cz=290, down=0.4)
    for i, x in enumerate((-46, -16, 16, 46)):
        flower(256 + x, 334 + (i % 3 == 0) * -10, 128, 18, '#b3203f', mid='#ffd36a', col2='#7d1030', petals=7, face_out=(x / 90, -1, 0.3))
    return b, f, yaw


def stormane():
    b, f, yaw = base(C.sparkit); ruff(256, 236, -30, 138, 126, 48, '#2d3272', 0.24, 60000, seed=4); ruff(256, 326, 14, 88, 46, 62, '#3b4190', 0.18, 26000, cz=286, down=0.3, seed=5)
    for s in (-1, 1):
        horn(mirrored([(296, 156, 66), (330, 112, 62), (326, 66, 54), (350, 26, 44)], s), 12, GOLD, tip=1.5)
        for x, y, t, z in ((420, 176, 30, 62), (430, 262, 60, 50), (392, 96, 14, 54)):
            bolt(256 + s * (x - 256), y, 0, z, s * t, '#8fe0ff', 3)
    bolt(250, 172, 128, 44, 0, '#8fe0ff', 3)
    return b, f, yaw


def pyrewasp():
    b, f, yaw = base(C.emberbee)
    for s in (-1, 1):
        for k, (l, w, t) in enumerate(((190, 46, 52), (156, 36, 82), (112, 26, 110))):
            o = leaf(256 + s * 40, 214 + k * 12, -56 - k * 10, l, w, s * t, '#ffb060', bend=0.1); o.data.materials[0] = mat_flat('#ff9a50', rough=0.15, coat=1, sss=0.3, emit=0.25)
        horn(mirrored([(292, 182, 74), (322, 132, 92), (374, 116, 96), (412, 140, 100)], s), 12, '#2a1418', tip=1.5); horn(mirrored([(284, 344, 116), (296, 366, 134), (274, 384, 146)], s), 9, '#2a1418', tip=1.5)
    for i in range(5):
        a = (i - 2) * 0.42; flame(256 + 96 * math.sin(a), 196 - 34 * math.cos(a), -6, 92 - 14 * abs(i - 2), 22, lean=0.2 * math.sin(a), seed=i, tongues=2)
    horn([(256, 372, -96), (256, 398, -138), (256, 392, -176)], 18, '#2a1418', tip=1)
    return b, f, yaw


def basalthorn():
    b, f, yaw = base(C.flinty); dark = '#2a262e'
    for s in (-1, 1):
        horn(mirrored([(312, 158, 40), (372, 120, 30), (420, 142, 50), (420, 202, 92), (392, 224, 116)], s), 25, dark, rough=0.6, tip=3, bump=0.4, scale=18)
        m = mat_flat('#ff8a2a', emit=3)
        for q in ((356, 124, 58), (402, 128, 64), (428, 168, 86)):
            wire([W(256 + s * (q[0] - 256 - 7), q[1] - 12, q[2] - 6), W(256 + s * (q[0] - 256), q[1] + 4, q[2] - 2), W(256 + s * (q[0] - 256 + 4), q[1] + 16, q[2] - 6)], 2.6 / S, m)
        crystal_rock(256 + s * 84, 336, 6, 74, 24, s * 46, dark); crystal_rock(256 + s * 76, 366, -20, 60, 22, s * 66, dark)
    C.lava(b, [[(236, 336), (256, 356), (240, 380), (262, 412)], [(276, 340), (266, 360)], [(196, 176), (208, 188), (200, 200)], [(312, 176), (300, 188), (314, 200)]], 6)
    for i, (y, d, h) in enumerate(((130, 14, 96), (152, -34, 78), (190, -58, 66), (234, -62, 60), (330, -58, 58), (376, -66, 52))):
        flame(256, y, d, h, 26, seed=i, tongues=3)
    return b, f, yaw


def crystal_rock(x, y, d, h, w, tilt, col, turn=20):
    n = 6; v = [(0, 0, 0)]
    for z, r in ((0, 0.9), (0.55, 0.8)):
        v += [(math.cos(i * 6.2832 / n) * w * r, math.sin(i * 6.2832 / n) * w * r, z * h) for i in range(n)]
    v.append((w * 0.1, 0, h)); f = [(1 + i, 1 + (i + 1) % n, 7 + (i + 1) % n, 7 + i) for i in range(n)] + [(7 + i, 7 + (i + 1) % n, 13) for i in range(n)]; M = rot((tilt, 0, turn))
    mesh(np.array([M @ np.array(q) / S for q in v]) + W(x, y, d), f, mat_flat(col, rough=0.5, coat=0.3), smooth_shade=False)


def forgeclaw():
    b, f, yaw = base(C.cindermole); steel = dict(rough=0.25, metal=0.95); brass = mat_flat('#d08a3c', **steel); hot = mat_flat('#ff7a24', emit=3.2, rough=0.4)
    for s in (-1, 1):
        for k in range(4):  # molten claws
            x = 256 + s * (134 - k * 19); p = curve([(x, 336, 72), (x + s * 10, 364, 92), (x + s * 2, 398, 92)]); add_blob(Blob([tube(p, np.linspace(9, 1.5, len(p)), '#3a3238')], res=0.014), mat_flat('#4a4048', rough=0.25, metal=0.9)); wire([W(*q) + np.array([0, -6 / S, 0]) for q in p[8:]], 3 / S, hot)
        for k in range(3):  # shoulder plates
            a = Blob([ell(256 + s * (86 + k * 18), 268 + k * 24, 10, 46 - k * 5, 24, 62 - k * 6, '#8a5a30', tilt=s * (32 + k * 10))]); add_blob(a, brass); ball(W(256 + s * (96 + k * 17), 262 + k * 23, 68 - k * 6), 5 / S, mat_flat('#ffd9a0', **steel))
    for i in range(5):
        a = (i - 2) * 0.4; flame(256 + 74 * math.sin(a), 152 - 26 * math.cos(a), 6, 96 - 14 * abs(i - 2), 23, lean=0.2 * math.sin(a), seed=i + 3, tongues=3)
    wire([W(*q) for q in curve([(188, 288, 74), (256, 320, 104), (324, 288, 74)])], 9 / S, brass, taper=False); ball(W(256, 326, 108), 17 / S, hot)
    return b, f, yaw


def sporewarden():
    b, f, yaw = base(C.shroomie); glow = mat_flat('#7ff0d8', emit=1.7)
    for x, y, d, r, t in ((92, 168, 70, 34, -40), (128, 112, 40, 26, -26), (404, 158, 60, 38, 38), (374, 104, 30, 24, 24), (256, 74, 20, 32, 4), (60, 226, 40, 24, -60), (452, 224, 40, 26, 60)):
        a = math.radians(t); k = r * 1.0; tip = (x + math.sin(a) * k * 1.3, y - math.cos(a) * k * 1.3, d); add_blob(Blob([tube([(x, y, d), tip], [r * 0.34, r * 0.28], '#e9dcc8')], res=0.016)); cap = Blob([ell(*tip, r, r * 0.62, r, '#2f8f88', tilt=t)], res=0.016); add_blob(cap, mat_skin(rough=0.35, coat=0.4))
        for q in ((0, 0.1), (-0.4, 0.25), (0.42, 0.28)):
            u = np.array([math.cos(a), math.sin(a)]) * q[0] * r + np.array([math.sin(a), -math.cos(a)]) * q[1] * r; ball(on(cap, tip[0] + u[0], tip[1] + u[1]), r * 0.12 / S, glow)
    beard = Blob([ell(256, 400, 84, 38, 20, 16, '#5e7a58')]); add_blob(beard); add_fur(beard, 16000, 0.12, lift=0.15, thick=0.006, flow=lambda p, n: np.array([0, -0.1, -1.0]) + p * np.array([0.7, 0, 0]))
    for s in (-1, 1):
        p = curve(mirrored([(384, 452, 30), (372, 380, 44), (380, 320, 40), (360, 296, 40)], s)) if s > 0 else None
        if p:
            add_blob(Blob([tube(p, np.linspace(10, 7, len(p)), '#6b4a34')]), mat_skin(rough=0.85, sss=0, bump=0.6, scale=20)); ball(W(360, 290, 44), 17 / S, glow)
    return b, f, yaw


def grovestag():
    b, f, yaw = base(C.leafdeer); wood = '#6b4630'; q = np.random.default_rng(5)
    for s in (-1, 1):
        tips = []
        for pts, r in (([(286, 150, 24), (318, 104, 14), (386, 84, 0), (440, 30, -8)], 12), ([(330, 98, 12), (344, 52, 16), (338, 14, 18)], 8), ([(384, 84, 0), (394, 46, 10), (386, 8, 12)], 8), ([(372, 88, 2), (428, 100, 10), (468, 80, 12)], 7), ([(300, 128, 22), (296, 92, 40), (308, 62, 50)], 7)):
            p = mirrored(pts, s); horn(p, r, wood, rough=0.8, bump=0.4, scale=18); tips += curve(p)[6::7]
        for x, y, d in tips:
            leaf(x, y, d + 4, 24 + q.random() * 12, 10, q.random() * 300 - 150, '#2f7a42', col2='#a6d95a', bend=0.2)
    ruff(256, 336, 18, 90, 48, 62, '#2f6a45', 0.2, 34000, cz=286, down=0.5, thick=0.007)
    for x, y, r in ((214, 336, 14), (256, 350, 17), (298, 336, 14)):
        flower(x, y, 136, r + 2, '#f3e6b0', mid=GOLD, face_out=((x - 256) / 90, -1, 0.3))
    ball(on(b, 256, 158, 3), np.array([9, 5, 14]) / S, mat_flat('#ffd76a', emit=1.2, coat=1))
    return b, f, yaw


def duskmantle():
    b, f, yaw = base(C.shadowmoth)
    for s in (-1, 1):
        C._wing(s, [(24, 268), (64, 150), (140, 70), (226, 44), (250, 130), (228, 226), (150, 300), (50, 304)], ('#1a1440', '#3d2f86'), -64, (182, 128, 30)); C._wing(s, [(24, 300), (110, 306), (196, 330), (222, 400), (190, 450), (130, 436), (60, 372)], ('#1a1440', '#33287a'), -54, (150, 384, 22))
        horn(mirrored([(280, 150, 60), (302, 104, 62), (352, 92, 50), (378, 52, 40)], s), 9, GOLD, tip=1.2)
    ruff(256, 296, 10, 78, 40, 60, '#d9d2ff', 0.2, 34000, cz=262, down=0.4)
    for k, r in ((0, 20),):  # a crescent on the brow
        v = [];
        for i in range(25):
            a = math.radians(30 + i * 300 / 24 + 120); v.append(a)
        pts = [W(256 + r * math.cos(a), 118 + r * math.sin(a), 80) for a in np.linspace(math.radians(-50), math.radians(230), 30)]; wire(pts, 6 / S, mat_flat('#ffe9a0', emit=1.4))
    ball(W(256, 326, 104), 13 / S, mat_flat('#ffe9a0', emit=1.4))
    return b, f, yaw


def lanternmaw():
    b, f, yaw = base(C.bubble); F, T = '#16356e', '#3fc7d8'
    wire([W(*q) for q in curve([(262, 190, 30), (262, 120, 40), (300, 72, 84), (340, 96, 116)])], 6 / S, mat_flat(F)); ball(W(342, 112, 120), 23 / S, mat_flat('#fff0a8', emit=3)); ball(W(342, 112, 120), 30 / S, mat_flat('#fff6c8', trans=0.9, rough=0.02, alpha=0.35))
    for i in range(7):
        t = -72 + i * 24; a = math.radians(t); leaf(262 + 84 * math.sin(a), 282 - 84 * math.cos(a), -34, 104 - abs(i - 3) * 8, 15, t, F, col2=T, bend=0.1, coat=0.6)
    for s in (-1, 1):
        C.fin(262 + s * 104, 316, 14, s * 104, F, T, n=4, length=116, w=24, spread=24)
        for k in range(3):
            wire([W(262 + s * (110 - k * 4), 262 + k * 16, 46 - k * 3), W(262 + s * (98 - k * 3), 268 + k * 16, 62)], 3.4 / S, mat_flat(T, emit=1.6))
    C.fin(262, 300, -96, 180, F, T, n=5, length=110, w=26, spread=30)
    tooth = mat_flat('#fff8ea', rough=0.2, coat=0.5)
    for s in (-1, 1):
        for x, h in ((34, 26), (20, 15)):
            p = on(b, 262 + s * x, 324, 1); wire([p, p + np.array([0, -0.04, h * 0.5 / S]), p + np.array([-s * 0.01, -0.03, h / S])], 4.6 / S, tooth)
    return b, f, yaw


def stormbell():
    b, f, yaw = base(C.voltjelly)
    for i in range(7):
        a = (i - 3) * 0.36; bolt(256 + 140 * math.sin(a), 216 - 134 * math.cos(a), 10, 82 - 10 * abs(i - 3), math.degrees(a), '#ffb52a', 2)
    wire([W(256 + 150 * math.cos(a), 262 + 4 * math.sin(a * 6), 150 * math.sin(a)) for a in np.linspace(0, 6.2832, 90)], 7 / S, mat_flat(GOLD, rough=0.2, metal=0.9), taper=False)
    for i in range(10):
        t = -1 + i / 4.5; x = 256 + t * 132; d = -46 * math.cos(t * 1.5) * (1 if i % 2 else -0.6); pts = curve([(x, 272, d), (x + 26 * math.sin(i * 1.7), 330, d), (x - 24 * math.sin(i * 1.7 + 0.6), 396, d), (x + 26 * math.sin(i), 456 - 16 * abs(t), d)]); add_blob(Blob([tube(pts, np.linspace(13, 2.5, len(pts)), ['#5a49d0', '#58d0ff'][i % 2])]), mat_skin(rough=0.15, sss=0.5, coat=0.8, glow=0.6))
    return b, f, yaw


def tidetusk():
    b, f, yaw = base(C.tidepup)
    for s in (-1, 1):
        horn(mirrored([(276, 282, 134), (286, 322, 152), (284, 366, 158), (272, 396, 152)], s), 11, '#fff3dc', tip=1.5); horn(mirrored([(304, 156, 30), (342, 116, 24), (384, 118, 20), (402, 88, 10)], s), 13, '#e88f7c', rough=0.5, tip=4, bump=0.3); horn(mirrored([(346, 116, 24), (352, 84, 30), (342, 62, 32)], s), 8, '#e88f7c', rough=0.5, tip=3, bump=0.3)
        for k in range(3):
            C.fin(256 + s * 96, 340 + k * 22, 20 - k * 20, s * (74 + k * 18), '#1d4c86', '#7fd6ff', n=2, length=70, w=18, spread=20)
    ruff(256, 322, 14, 104, 44, 74, '#e6f2ff', 0.22, 42000, cz=270, down=0.5, thick=0.007)
    ball(W(256, 338, 140), np.array([20, 8, 20]) / S, mat_flat('#f7efe6', rough=0.1, coat=1, sss=0.4)); wire([W(256 + 23 * math.cos(a), 338 + 23 * math.sin(a), 140) for a in np.linspace(0, 6.2832, 40)], 4 / S, mat_flat(GOLD, metal=0.9, rough=0.2), taper=False)
    return b, f, yaw


def frosthowl():
    b, f, yaw = base(C.frostnip); ruff(256, 262, -14, 128, 104, 50, '#cfe0f7', 0.23, 56000, cz=240, down=0.2, seed=3); ruff(256, 334, 18, 86, 44, 62, '#eaf3ff', 0.19, 28000, cz=286, down=0.4, seed=6)
    for i, (x, y, d, h, w, t) in enumerate(((0, 132, 50, 66, 15, 0), (-26, 138, 48, 48, 12, -16), (26, 138, 48, 48, 12, 16), (-108, 326, -10, 92, 20, -48), (108, 326, -10, 92, 20, 48), (-92, 300, -30, 104, 20, -30), (92, 300, -30, 104, 20, 30), (-116, 360, 4, 70, 17, -68), (116, 360, 4, 70, 17, 68))):
        C.crystal(256 + x, y, d, h, w, t, ['#5fc4ff', '#9fe2ff', '#c9f0ff'][i % 3], turn=i * 23)
    for x, y, d, h, t in ((420, 330, -60, 60, 50), (436, 356, -60, 46, 80), (404, 296, -60, 58, 20)):
        C.crystal(x, y, d, h, 13, t, '#9fe2ff', 30)
    return b, f, yaw


def geodeclaw():
    b, f, yaw = base(C.crystalcrab)
    for i, (x, y, d, h, w, t) in enumerate(((256, 250, -40, 212, 30, 0), (206, 256, -44, 172, 27, -15), (306, 256, -44, 172, 27, 15), (160, 280, -40, 136, 24, -32), (352, 280, -40, 136, 24, 32), (232, 252, -74, 150, 22, -6), (282, 252, -74, 150, 22, 8))):
        C.crystal(x, y, d, h, w, t, ['#7a3fe0', '#a060ff', '#8a48f0', '#5f48e0', '#6f55f0', '#c090ff', '#c090ff'][i], turn=i * 19)
    for s in (-1, 1):
        C.crystal(256 + s * 160, 240, 60, 140, 34, s * -6, '#ff6fc0', 10); C.crystal(256 + s * 196, 244, 50, 108, 27, s * 30, '#ff9ad4', 40); C.crystal(256 + s * 132, 236, 52, 82, 20, s * -36, '#ffc0e4', 70)
        for k in range(3):
            C.crystal(256 + s * (96 + k * 14), 356 + k * 20, 78 - k * 20, 30, 10, s * (50 + k * 10), '#c090ff', k * 20)
    wire([on(b, 256 + 92 * t, 392 - 14 * t * t, 1) for t in np.linspace(-1, 1, 25)], 6 / S, mat_flat(GOLD, metal=0.9, rough=0.2), taper=False)
    return b, f, yaw


def winterhorn():
    b, f, yaw = base(C.snowowl)
    for s in (-1, 1):
        for k, (l, w, t) in enumerate(((132, 21, 30), (110, 18, 46), (84, 15, 62))):
            leaf(256 + s * (52 + k * 8), 152 + k * 6, 22 - k * 8, l, w, s * t, '#33477e', col2='#dfeaff', bend=0.12, coat=0.1)
        for k in range(5):  # a cloak of long feathers
            leaf(256 + s * (100 + k * 4), 286 + k * 14, 22 - k * 18, 170 - k * 8, 25, s * (166 - k * 9), '#3f568f', col2='#a9c4f2', bend=-0.05, coat=0.1)
    ruff(256, 304, 14, 106, 38, 70, '#eef4ff', 0.17, 34000, cz=262, down=0.5)
    for i, (x, h, t) in enumerate(((0, 74, 0), (-24, 56, -14), (24, 56, 14), (-46, 40, -28), (46, 40, 28))):
        C.crystal(256 + x, 146 + abs(x) * 0.1, 62, h, 12, t, ['#8fe0ff', '#c4f0ff'][i % 2], turn=i * 20)
    wire([W(256 + 74 * math.sin(a), 152 + 12 * math.cos(a) * 0.4, 14 + 66 * math.cos(a)) for a in np.linspace(-1.5, 1.5, 40)], 6 / S, mat_flat(GOLD, metal=0.9, rough=0.2), taper=False)
    return b, f, yaw


def constellark():
    b, f, yaw = base(C.starling)
    for s in (-1, 1):
        for k, (l, t) in enumerate(((176, 38), (184, 56), (176, 74), (152, 92), (120, 110))):
            leaf(256 + s * 88, 322 + k * 8, -20 - k * 8, l, 25, s * t, '#1f1a5a', col2='#8f7bff', bend=0.08, coat=0.2)
            a = math.radians(t); star(256 + s * (88 + l * 0.8 * math.sin(a)), 322 + k * 8 - l * 0.8 * math.cos(a), 6 - k * 8, 8, emit=2.6)
    for i in range(9):  # a halo of small stars
        a = math.radians(-100 + i * 25); star(256 + 122 * math.sin(a), 196 - 122 * math.cos(a), -20, 15 if i % 2 == 0 else 9, tilt=i * 25, emit=2.4)
    wire([W(256 + 122 * math.sin(a), 196 - 122 * math.cos(a), -22) for a in np.linspace(-1.75, 1.75, 60)], 2.6 / S, mat_flat('#ffe9a0', emit=1.6), taper=False)
    ruff(256, 312, 12, 100, 38, 74, '#cfc4ff', 0.17, 32000, cz=266, down=0.5)
    star(256, 330, 132, 25, tilt=0, emit=2)
    return b, f, yaw


star = C.star
ALL = [thornhare, stormane, pyrewasp, basalthorn, forgeclaw, sporewarden, grovestag, duskmantle, lanternmaw, stormbell, tidetusk, frosthowl, geodeclaw, winterhorn, constellark]
C.TINT.update({'thornhare': (0, 1, 0.9, '#8f6f86', 0.75), 'stormane': (-8, 1.1, 0.95, '#ffb45a', 0.4), 'pyrewasp': (-16, 1.15, 0.9, '#ff8a50', 0.35), 'basalthorn': (0, 0.8, 0.5, '#ffffff', 0), 'forgeclaw': (-6, 1.05, 0.62, '#ffffff', 0),
               'sporewarden': (278, 0.95, 0.72, '#ffffff', 0), 'grovestag': (-6, 1.25, 0.72, '#ffffff', 0), 'duskmantle': (-4, 1.15, 0.55, '#ffffff', 0), 'lanternmaw': (14, 1.1, 0.6, '#ffffff', 0), 'stormbell': (212, 0.95, 0.78, '#ffffff', 0), 'tidetusk': (4, 1.35, 0.68, '#ffffff', 0),
               'frosthowl': (0, 1.1, 0.95, '#8fa6cf', 0.75), 'geodeclaw': (-34, 1.2, 0.6, '#ffffff', 0), 'winterhorn': (4, 1.15, 0.92, '#93a6d6', 0.7), 'constellark': (-6, 1.05, 0.8, '#6f66b8', 0.7)})
C.MARK.update({'thornhare': '#3d2036', 'stormane': '#2a2140', 'pyrewasp': '#2a1016', 'basalthorn': '#141216', 'forgeclaw': '#1f1210', 'sporewarden': '#2f4a48', 'grovestag': '#143a28', 'duskmantle': '#0f0a2c', 'lanternmaw': '#0d2350', 'stormbell': '#2b1f7a',
               'tidetusk': '#12294a', 'frosthowl': '#26406e', 'geodeclaw': '#4a1730', 'winterhorn': '#25355f', 'constellark': '#120e38'})
# broader and taller, with a smaller head for the size of them
C.SHAPE.update({n: (318, 0.78, 1.34, 1.12) for n in ('thornhare', 'stormane', 'grovestag', 'frosthowl')})
C.SHAPE.update({'basalthorn': (312, 0.8, 1.32, 1.2), 'forgeclaw': (290, 0.82, 1.24, 1.14), 'sporewarden': (268, 0.82, 1.24, 1.06), 'duskmantle': (290, 0.86, 1.2, 1.0), 'tidetusk': (312, 0.82, 1.28, 1.08), 'winterhorn': (290, 0.82, 1.24, 1.08), 'constellark': (300, 0.84, 1.22, 1.02)})
C.FACE.update({'thornhare': dict(iris='#ff4f6f', lid=0.18, tilt=0.24), 'stormane': dict(iris='#6fe0ff', fang=2, tilt=0.24), 'pyrewasp': dict(iris='#ffcf3a', mouth='none', tilt=0.3), 'basalthorn': dict(iris='#ff8a1f', tilt=0.26, fang=2), 'forgeclaw': dict(iris='#ffb03a', tilt=0.24), 'sporewarden': dict(iris='#7ff0d8', lid=0.12), 'grovestag': dict(iris='#ffd24a', lid=0.18, lash=False),
               'duskmantle': dict(iris='#ffd23a', tilt=0.26), 'lanternmaw': dict(iris='#7ff0ff', tilt=0.28), 'stormbell': dict(iris='#ffe23a', tilt=0.24), 'tidetusk': dict(iris='#7fd0ff', lid=0.18, mouth='none'), 'frosthowl': dict(iris='#6fe0ff', fang=2, tilt=0.26), 'geodeclaw': dict(iris='#ff9ad4', tilt=0.26), 'winterhorn': dict(iris='#ffc42f', tilt=0.26), 'constellark': dict(iris='#ffe04a', tilt=0.24)})
