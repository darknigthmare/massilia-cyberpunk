"""Cyberorganiques aquatiques : raie, anguille, méduse, poulpe, moules capteurs. Chair sculptée et organes de machine."""
import math
import numpy as np
from mathutils import Vector
from beasts_kit import Field, noise, smooth, aim, turn, tau, rad, mixv
from beasts_life import eye

SEA = {}


def sea(name, goal):
    def reg(f): SEA[name] = (f, goal); return f
    return reg


def along(P, pts):
    """Abscisse 0..1 et distance de P à une ligne brisée."""
    pts = np.array(pts, float); seg = np.linalg.norm(np.diff(pts, axis=0), axis=1); at = np.concatenate([[0], np.cumsum(seg)]) / seg.sum(); best = np.full(len(P), 1e9); u = np.zeros(len(P))
    for i in range(len(seg)):
        v = pts[i + 1] - pts[i]; t = np.clip((P - pts[i]) @ v / (v @ v), 0, 1); d = np.linalg.norm(P - pts[i] - t[:, None] * v, axis=1); m = d < best; best[m] = d[m]; u[m] = at[i] + (at[i + 1] - at[i]) * t[m]
    return u, best


@sea('manta', 19000)
def manta(w):
    # Raie de rade : ailes en un seul drapé, branchies lumineuses, échine de machine.
    span, F = 978, Field(30)
    def disc(P):
        x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; k = np.clip((x - 90) / 870, 0, 1); front = 395 - 520 * k ** 1.22 + 40 * np.sin(k * 3.1); back = -385 + 95 * np.sin(k * 3.0) + 25 * k; mid = (front + back) / 2; half = np.maximum((front - back) / 2, 6); u = np.clip(np.abs(z - mid) / half, 0, 1.4); th = (88 * np.exp(-(x / 175) ** 2) + 30 * (1 - k) ** 1.3 + 11) * np.sqrt(np.clip(1 - u ** 2.2, 0, 1)) + .5
        lift = 14 * np.sin(k * 2.6) - 26 * k * k; top = np.where(y - lift > 0, 1., .72); d = np.abs(y - lift) / top - th; return np.maximum(np.maximum(d * .62, (np.abs(z - mid) - half) * .7), (x - span) * .8)
    F.add(disc, (-980, -110, -420), (980, 130, 420)); F.sym(lambda e: F.cap((e * 128, -4, 372), (e * 166, -34, 598), 30, 13, 40, ('x', .55))); F.sym(lambda e: F.ell((e * 158, 30, 330), (36, 34, 60), 26)).cap((0, 60, 90), (0, 66, -240), 18, 9, 40); F.cap((0, 0, -360), (0, 4, -520), 34, 17, 40)
    F.sym(lambda e: [F.cap((e * (78 + i * 7), -92, 205 - i * 46), (e * (165 - i * 4), -86, 190 - i * 50), 5, 5, 8, cut=True) for i in range(5)]); F.cap((-90, -44, 412), (90, -44, 412), 15, 15, 14, cut=True)
    def ribs(P): x = np.abs(P[:, 0]); k = np.clip((x - 130) / 800, 0, 1); return 1.8 * np.sin((P[:, 2] + x * .55) / 17) * smooth(150, 330, x) * (1 - k) + 1.2 * noise(P / 22, 3) - 2.4 * np.exp(-((x - 292) / 5) ** 2) - 2.4 * np.exp(-((x - 205) / 4) ** 2)
    F.bump(ribs)
    def coat(C): x = np.abs(C[:, 0]); q = noise(C / 60, 2) * 34; under = C[:, 1] < -16 - 0 * x; return np.where(under & (x < 420 + q), 'white', np.where((x > 520 + q + C[:, 2] * .2) | ((noise(C / 42, 5) > .42) & (x > 150)), 'second', 'paint'))
    def W(P):
        o = []
        for x, y, z in P:
            a = abs(x); s1, s2 = (1, 3) if x > 0 else (2, 4)
            if z < -395 and a < 60: o.append((5, 0, min(1, .5 + (-395 - z) / 90))); continue
            if a < 340: o.append((s1, 0, max(0, min(1, (a - 90) / 150))) if a > 165 else (0, s1, 1 - max(0, min(1, (a - 90) / 150))))
            else: k = max(0, min(1, (a - 440) / 170)); o.append((s2, s1, k) if k >= .5 else (s1, s2, 1 - k))
        return o
    w.flesh(F, 13, 11500, coat, W)
    with w.bone(5):
        tail = [(0, 2, -470), (0, 0, -640), (0, 8, -860), (0, 20, -1150)]; w.tube('second', tail, lambda u: 19 * (1 - u) ** .8 + 4, 12, 26)
        for i in range(9): z = -500 - i * 62; w.lathe('trim', [(-7, 0), (-7, 20 - i * 1.55), (7, 18.6 - i * 1.55), (7, 0)], (0, 3 + i * 1.4, z), 'z', 14, 1); w.lathe('neon', [(-1.6, 17 - i * 1.5), (-1.6, 20.8 - i * 1.55), (1.6, 20.6 - i * 1.55), (1.6, 17 - i * 1.5)], (0, 3 + i * 1.4, z - 11), 'z', 14, 0, bore=True)
        w.foil('paint', (0, 14, -545), (0, 76, -640), 120, 40, 5, 2.4, 10)
    # échine : plaques, évents, capteurs
    for i in range(7): z = 190 - i * 62; y = 118 - (i - 2) ** 2 * 1.6 - 4 * (i > 4); w.ext('trim', [(z - 25, y - 14), (z + 25, y - 14), (z + 20, y + 6, 4), (z - 18, y + 11, 5)], 26 - i * 1.6, 0, 1.6, 2, (5, 5)); w.box('neon', (0, y + 9.6, z), (11 - i * .6, 1.4, 4), .8, rot=('x', 6))
    def side(e):
        eye(w, (184, 40, 352), 17, (.86, .12, .5)); w.eyelens((176, -14, 566), 9, (.3, -.1, 1), 'metal', 'lens', 'neon')
        with w.bone(1 if e > 0 else 2):
            for i in range(5): x = 236 + i * 44; z = 150 - i * 30; w.lathe('neon', [(-1, 0), (-1, 9 - i), (2.6, 8 - i), (3.6, 0)], (x, 55 - i * 5.4, z), 'y', 14, .3)
        w.cable([(40, 104, 60), (90, 92, 96), (150, 66, 120), (200, 48, 128)], 4.2, 'dark'); w.cable([(40, 100, -60), (100, 82, -76), (160, 58, -66), (204, 46, -40)], 4.2, 'dark')
    w.pair(side)


@sea('eel', 17000)
def eel(w):
    # Anguille des bassins : neuf segments d'un seul fuseau, nageoire continue, joints de poussée.
    n = 9; z = lambda i: 620 - i * 190; r = lambda q: 78 - 6 * math.exp(-((q - 500) / 90) ** 2) if q > 480 else max(9, 80 * max(.0, (q + 1115) / 1595) ** .52)
    F = Field(22); zs = np.linspace(640, -1100, 40); R = np.array([r(q) for q in zs])
    F.add(lambda P: np.maximum((np.sqrt((P[:, 0] / .86) ** 2 + P[:, 1] ** 2) - np.interp(-P[:, 2], -zs, R)) * .8, np.maximum(P[:, 2] - 640, -1100 - P[:, 2])), (-80, -88, -1108), (80, 88, 650)); F.ell((0, 6, 706), (62, 56, 108), 40).ell((0, -14, 745), (50, 34, 84), 24).ell((0, 26, 690), (50, 44, 80), 24)
    F.cap((-70, -20, 822), (70, -20, 822), 12, 12, 5, cut=True).cap((-70, -17, 790), (70, -17, 790), 6, 6, 4, cut=True).cap((-70, -13, 756), (70, -13, 756), 3.6, 3.6, 4, cut=True); F.sym(lambda e: F.ell((e * 45, 30, 752), (15, 14, 16), 6, cut=True))
    F.add(lambda P: np.maximum(np.maximum(np.abs(P[:, 0]) - 3.4, P[:, 1] - np.interp(-P[:, 2], -zs, R) - 44 * smooth(470, 330, P[:, 2]) * (.8 + .2 * np.sin(P[:, 2] / 21)) * smooth(-1118, -1000, P[:, 2])), np.maximum(-P[:, 1], P[:, 2] - 420)) * .7, (-8, 0, -1115), (8, 135, 470), 9)
    F.add(lambda P: np.maximum(np.maximum(np.abs(P[:, 0]) - 3, -P[:, 1] - np.interp(-P[:, 2], -zs, R) - 26 * smooth(100, -60, P[:, 2]) * (.8 + .2 * np.sin(P[:, 2] / 19))), np.maximum(P[:, 1], P[:, 2] - 40)) * .7, (-8, -110, -1115), (8, 0, 100), 9)
    F.bump(lambda P: -2.6 * np.exp(-(((P[:, 2] - 620) % 190 - 95) / 5.) ** 2) * (P[:, 2] < 560) + 1.0 * np.sin(P[:, 2] / 7 + np.abs(P[:, 1]) / 9) * (P[:, 1] < 70) * (P[:, 2] < 600))
    def coat(C): x, y, q = C.T; b = np.interp(-q, -zs, R); s_ = noise(C / 30, 7) * 9; return np.where((y > b + 3) | (y < -b - 3), 'second', np.where(y < -b * .45 + s_, 'second', np.where((np.sin(q / 30 + s_ * .12) > .45) & (y > -b * .2) & (q < 610), 'second', 'paint')))
    def W(P):
        o = []
        for q in P[:, 2]:
            t = (620 - q) / 190; i = int(min(n - 1, max(0, math.floor(t)))); u = t - i
            o.append((i, i - 1, .5 + u / .5) if u < .25 and i else (i, i + 1, 1 - (u - .75) / .5) if u > .75 and i < n - 1 else (i, i, 1.))
        return [(a, b, min(1, k)) for a, b, k in o]
    w.flesh(F, 6.6, 8800, coat, W)
    for i in range(n):
        with w.bone(i):
            q = z(i) - 95
            if i < 8:
                b = r(q); w.lathe('trim', [(-9, b * .9), (-9, b + 1.5), (-6, b + 4), (6, b + 4), (9, b + 1.5), (9, b * .9)], (0, 0, q), 'z', 30, 1, bore=True); ob = w.obs[-1]
                for v in ob.data.vertices: v.co.x *= .88
                for e in (1, -1): w.lathe('neon', [(0, b * .16), (e * 2.2, b * .13), (e * 2.6, 0), (0, 0)], (e * (b * .87 + 2.4), 0, q), 'x', 14, .3); w.box('metal', (e * (b * .62 + 1), b * .74, q), (5, 3, 6), 1)
    with w.bone(0):
        def side(e):
            eye(w, (43, 31, 754), 12, (.84, .3, .45)); w.lathe('neon', [(0, 4.5), (1.4, 4), (1.4, 0), (0, 0)], (50, -4, 700), 'x', 12, 0)
            for i in range(3): w.ext('dark', [(610 - i * 17, -26), (616 - i * 17, -26), (608 - i * 17, 26), (602 - i * 17, 26)], 1.6, 63 - i * -1.2, .5, 1)
            for i in range(7): w.tube('white', [(38 - i * 2.6, -9, 772 + i * 4.6), (38 - i * 2.6, -19, 774 + i * 4.6)], lambda u: 2.4 * (1.08 - u), 5, 99)
            w.foil('second', (62, -6, 560), (150 - 46, -30, 470), 96, 34, 5, 1.6, 12)
        w.pair(side); w.cable([(0, 78, 640), (0, 92, 560), (0, 84, 470)], 5, 'dark')


@sea('jelly', 20000)
def jelly(w):
    # Méduse des quais : cloche nervurée, lappets, cœur ambré, seize filaments sur huit paires d'os.
    def bell(P):
        x, y, z = P.T; a = np.arctan2(z, x); r = np.hypot(x, z); q = y - 60; R = 362 * (1 + .012 * np.cos(16 * a)); H = 312; up = np.sqrt((r / R) ** 2 + ((y - 62) / H) ** 2); d1 = (up - 1) * 300; rin = np.sqrt((r / (R - 32)) ** 2 + ((y - 50) / (H - 50)) ** 2); d2 = (rin - 1) * 290; rim = 34 - 34 * np.abs(np.sin(8 * a)) - np.clip(r - 330, 0, 60) * .2; return np.maximum(np.maximum(d1, -d2), rim - y) * .72
    F = Field(10); F.add(bell, (-370, -12, -370), (370, 376, 370)); F.bump(lambda P: (lambda a, r: 3.4 * np.cos(16 * a) * smooth(60, 170, r) + 1.3 * noise(P / 26, 4) - 3.2 * np.exp(-((r - 250) / 7) ** 2))(np.arctan2(P[:, 2], P[:, 0]), np.hypot(P[:, 0], P[:, 2])))
    def coat(C): a = np.arctan2(C[:, 2], C[:, 0]); r = np.hypot(C[:, 0], C[:, 2]); inner = (r / 330) ** 2 + ((C[:, 1] - 50) / 262) ** 2 < 1.03; return np.where(inner, 'second', np.where((np.abs(np.cos(4 * a)) > .955) & (r > 90) & (C[:, 1] > 60), 'second', 'paint'))
    w.flesh(F, 11.5, 7000, coat, 0)
    for i in range(16):  # liseré et organes de bord
        a = (i + .5) * tau / 16; c, q = math.cos(a), math.sin(a); w.lathe('neon', [(-7, 0), (-6, 7), (0, 10), (6, 7), (7, 0)], (c * 350, 47, q * 350), 'y', 12, 0)
        with w.within(aim((c * 320, 150, q * 320), (c * 330, 80, q * 330), (c, 0, q))): w.box('neon', (0, 14, 30), (2.6, 1.6, 34), 1)
    G_ = Field(26); G_.ell((0, 168, 0), (118, 84, 118))
    for i in range(4): a = i * tau / 4 + .4; c, q = math.cos(a), math.sin(a); G_.ell((c * 88, 188, q * 88), (52, 36, 52), 20).chain([(c * 46, 120, q * 46), (c * 78, 0, q * 78), (c * 50, -120, q * 50), (c * 66, -240, q * 66)], [30, 24, 18, 5], 24)
    G_.bump(lambda P: 5 * np.sin(P[:, 1] / 13 + 3 * np.arctan2(P[:, 2], P[:, 0])) * (P[:, 1] < 110) + 2 * noise(P / 14, 6)); w.flesh(G_, 8.5, 2400, 'second', 0)
    w.lathe('amber', [(-52, 0), (-46, 26), (-20, 50), (12, 54), (38, 38), (50, 0)], (0, 215, 0), 'y', 24, 0); w.lathe('trim', [(0, 0), (0, 64), (12, 62), (18, 40), (26, 38), (30, 14), (30, 0)], (0, 362, 0), 'y', 32, 1.4); w.lathe('neon', [(4, 60), (4, 65), (8, 64.4), (8, 60)], (0, 362, 0), 'y', 32, 0, bore=True); w.eyelens((0, 392, 0), 11, (0, 1, 0), 'metal', 'lens')
    for i in range(6): a = i * tau / 6; w.screw(math.cos(a) * 50, 375, math.sin(a) * 50, 4, 'y')
    for i in range(8):
        a = i * tau / 8; c, q = math.cos(a), math.sin(a); n = 1 + 2 * i
        with w.bone(n):
            w.lathe('trim', [(-24, 0), (-24, 15), (-20, 19), (14, 21), (24, 26), (24, 0)], (c * 270, -4, q * 270), 'y', 18, 1.2); w.tube('second' if i % 2 else 'paint', [(c * 270, -10, q * 270), (c * 290, -220, q * 290), (c * 270, -420, q * 270)], lambda u: 17 - 5 * u + 1.8 * math.sin(u * 34), 8, 22)
            b = a + .22; w.tube('white', [(math.cos(b) * 318, 40, math.sin(b) * 318), (math.cos(b) * 326, -90, math.sin(b) * 326), (math.cos(b) * 300, -210, math.sin(b) * 300), (math.cos(b) * 318, -330, math.sin(b) * 318)], lambda u: 4.4 * (1.05 - u), 5, 60)
        with w.bone(n + 1):
            w.lathe('metal', [(-15, 0), (-15, 13), (-9, 16), (9, 16), (15, 12), (15, 0)], (c * 270, -420, q * 270), 'y', 16, 1.2); w.lathe('neon', [(-2, 15), (-2, 17.4), (2, 17.4), (2, 15)], (c * 270, -420, q * 270), 'y', 16, 0, bore=True); w.tube('neon' if i % 2 else 'second', [(c * 270, -425, q * 270), (c * 240, -660, q * 240), (c * 262, -925, q * 262)], lambda u: 12.4 - 6.4 * u + 1.3 * math.sin(u * 36), 7, 26)


@sea('octopus', 23500)
def octopus(w):
    # Poulpe des digues : manteau plissé, regard fendu, bras à ventouses gainés de bagues.
    arms = []
    for i in range(8): a = i * tau / 8 + .39; c, q = math.cos(a), math.sin(a); arms.append((c, q))
    m = lambda f: f.ell((0, 262, -110), (178, 208, 206), 70).ell((0, 330, -150), (138, 132, 150), 50).ell((0, 88, 34), (146, 104, 134), 60).sym(lambda e: f.ell((e * 108, 158, 98), (50, 52, 54), 34)).cap((0, 60, 0), (0, 0, 0), 120, 96, 50).cap((0, 90, -170), (0, 60, -230), 34, 22, 30)
    def warts(P): y = P[:, 1]; k = smooth(60, 140, y); return k * (4.6 * np.maximum(noise(P / 21, 3), .05) + 2.2 * noise(P / 9.5, 5)) + 3 * np.sin(P[:, 0] / 19) * smooth(200, 300, y) * smooth(-60, -140, P[:, 2]) - 7 * np.exp(-((y - 128) / 11) ** 2) * (P[:, 2] < 10)
    f = m(Field(50)); f.sym(lambda e: f.ell((e * 142, 166, 128), (24, 22, 24), 10, cut=True)); f.bump(warts)
    coat = lambda C: np.where((noise(C / 34, 4) + .5 * noise(C / 15, 8) > .52) & (C[:, 1] > 60), 'second', np.where(C[:, 1] < 6, 'second', 'paint')); w.flesh(f, 12, 6200, coat, 0)
    for i, (c, q) in enumerate(arms):
        n = 1 + 2 * i; pts = [(c * 78, 46, q * 78), (c * 170, 58, q * 170), (c * 290, 10, q * 290), (c * 440, -72, q * 436), (c * 560, -88, q * 540), (c * 690, -66, q * 645), (c * 742, -24, q * 690), (c * 712, 8, q * 676)]; r = [62, 52, 43, 33, 25, 16, 9, 4.5]
        F = Field(16); F.chain(pts, r, 14); b = (-q, 0, c)
        F.bump(lambda P: 2.2 * noise(P / 13, 9 + i) + 1.4 * np.sin(np.hypot(P[:, 0], P[:, 2]) / 8)); joint = 442
        def W(P, n=n):
            u = np.hypot(P[:, 0], P[:, 2]); k = np.clip((u - joint + 45) / 90, 0, 1); k0 = np.clip((u - 85) / 70, .0, 1); return [(n + 1, n, float(t)) if t >= .5 else ((n, n + 1, float(1 - t)) if t > 0 else ((n, 0, float(z)) if z >= .5 else (0, n, float(1 - z)))) for t, z in zip(k, k0)]
        w.flesh(F, 8.2, 760, lambda C: np.where((np.hypot(C[:, 0], C[:, 2]) > 520) | (noise(C / 24, 4) > .5), 'second', 'paint'), W)
        u = 0
        for k in range(9):  # ventouses sur deux rangs
            t = .20 + k * .08; s_ = t * 7; j = min(6, int(s_)); p = mixv(pts[j], pts[j + 1], s_ - j); rr = r[j] + (r[j + 1] - r[j]) * (s_ - j)
            for e in (1, -1):
                with w.bone(n if math.hypot(p[0], p[2]) < joint else n + 1): x = p[0] + b[0] * e * rr * .45; z = p[2] + b[2] * e * rr * .45; w.lathe('white', [(rr * .2, rr * .30), (-rr * .06, rr * .34), (rr * .06, 0)], (x, p[1] - rr * .90, z), 'y', 8, 0)
        with w.bone(n + 1):
            with w.within(aim(pts[3], pts[4])): w.lathe('trim', [(-15, 30), (-15, 37), (-10, 40), (10, 39), (15, 35), (15, 28)], (0, 0, 0), 'z', 20, 1, bore=True); w.lathe('neon', [(-2.5, 38), (-2.5, 41), (2.5, 40.6), (2.5, 38)], (0, 0, 0), 'z', 20, 0, bore=True)
    def side(e):
        c, d = (139, 168, 128), (.72, .12, .68); eye(w, c, 32, d, 'second')
        with w.within(aim(c, tuple(p + q for p, q in zip(c, d)))): w.box('neon', (0, 0, 31.2), (17, 3.4, 1.6), 1.2); w.lathe('metal', [(4, 36), (4, 41), (10, 39), (12, 34)], (0, 0, 0), 'z', 24, .8, bore=True)
        w.cable([(60, 60, -200), (110, 120, -250), (120, 210, -300), (70, 280, -316)], 8, 'dark', 0); w.lathe('metal', [(-9, 0), (-9, 15), (9, 13), (9, 0)], (62, 62, -196), 'z', 14, 1)
    w.pair(side)
    for i in range(5): y = 452 - i * 44; z = -178 - 60 * math.sin(i * .62) + (i > 2) * 0; w.ext('trim', [(z - 60 - i * 9, y - 16), (z - 14, y - 16), (z - 20, y + 12, 4), (z - 52 - i * 9, y + 10, 4)], 22 - i * 2, 0, 1.6, 2, (4, 4)); w.box('neon', (0, y + 11.6, z - 34 - i * 4), (10, 2, 5), 1)


@sea('mussels', 20000)
def mussels(w):
    # Grappe de moules capteurs : roche, valves striées, chair lumineuse, byssus.
    R = Field(60); R.ell((0, 26, 0), (352, 92, 272)).ell((120, 48, 84), (212, 92, 172)).ell((-124, 40, -62), (196, 96, 176)).ell((40, 60, -120), (140, 70, 110)); R.bump(lambda P: 17 * noise(P / 62, 2) + 8 * noise(P / 25, 3) + 3.4 * noise(P / 10, 4)); w.flesh(R, 13, 3600, lambda C: np.where(noise(C / 34, 6) > .55, 'trim', 'dark'), 0)
    u = 7
    def rnd():
        nonlocal u; u = (u * 16807) % 2147483647; return u / 2147483647
    joints = {0: 1, 3: 2, 6: 3, 9: 4}
    for i in range(11):
        a = i * 2.4; d = 50 + 55 * math.sqrt(i) * 1.15; x, z = math.cos(a) * d * 1.35, math.sin(a) * d; k = .75 + rnd() * .6; tilt = (rnd() - .5) * .9; y = 45 + 20 * rnd(); L = 88 * k; J = joints.get(i, 0)
        M = turn('y', math.degrees(a), (x, y, z)) @ turn('z', math.degrees(tilt), (x, y, z))
        def valve(e, j):
            n, m = 16, 8; V, F = [], []
            for q, off in ((1, 0), (0, 2.6)):
                for r in range(m + 1):
                    v = r / m
                    for c in range(n):
                        t = c / n * tau; ey = v; px = math.cos(t) * 36 * k * ey * (1 + .16 * math.sin(t)); py = L + math.sin(t) * L * ey * (1 if math.sin(t) > 0 else .98) - L * .0; pz = 25 * k * math.sqrt(max(0, 1 - v * v)) + (.9 * math.sin(v * 44) * (1 - v * .4) if q else 0); V.append((x + px, y + py - 8, z + e * max(.4, pz - off)))
            at = lambda s_, r, c: s_ * (m + 1) * n + r * n + c % n
            for s_ in (0, 1):
                for r in range(m):
                    for c in range(n): g = (at(s_, r, c), at(s_, r, c + 1), at(s_, r + 1, c + 1), at(s_, r + 1, c)); F.append(g)
            for c in range(n): F.append((at(0, m, c), at(0, m, c + 1), at(1, m, c + 1), at(1, m, c)))
            with w.bone(j):
                with w.within(turn('x', e * 9, (x, y, z))): ob = w._fin(w._ob('paint' if i % 2 else 'second', V, F), 0)
        with w.within(M):
            valve(1, J); valve(-1, 0); fl = Field(5); fl.ell((x, y + L * 1.02, z), (24 * k, L * .78, 9 * k)).ell((x, y + L * 1.6, z), (17 * k, 22 * k, 7), 8); fl.bump(lambda P: 1.6 * np.sin(P[:, 1] / 4.2)); w.flesh(fl, 5, 150, 'neon', 0)
            w.lathe('metal', [(-4, 0), (-4, 9 * k), (4, 9 * k), (4, 0)], (x, y + 2, z), 'x', 12, 1)
        for b in range(4): t = a + b * 1.5; w.tube('trim', [(x, y + 4, z), (x + 34 * math.cos(t), y + 14, z + 34 * math.sin(t)), (x + 62 * math.cos(t), y - 6, z + 62 * math.sin(t))], 2, 5, 22)
    for i in range(16): a = i * 1.9 + .4; d = 120 + 150 * rnd(); x, z = math.cos(a) * d, math.sin(a) * d * .75; r = 7 + 8 * rnd(); yy = float(max(q for q in np.linspace(150, 0, 151) if R(np.array([[x, q, z]]))[0] < 0)) if R(np.array([[x, 0, z]]))[0] < 0 else 0; w.lathe('white' if i % 3 else 'second', [(-4, 0), (-4, r), (r * .9, r * .5), (r * .9, r * .34), (r * .3, r * .3), (r * .3, 0)], (x, yy, z), 'y', 8, 0)
