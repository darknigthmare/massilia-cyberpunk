"""Animaux de la ville : chien, chat, rat, goéland. Anatomie en champs fondus, pelage couché, plumes une à une."""
import math
import numpy as np
from mathutils import Vector
from beasts_kit import Field, noise, smooth, aim, turn, tau, rad, mixv

LIFE = {}


def life(name, goal):
    def reg(f): LIFE[name] = (f, goal); return f
    return reg


def body(w, parts, h, goal, slot, k=26, blend=26, bumps=()):
    """parts : {os: fonction(champ)} ; une seule peau, os et poids tirés des volumes les plus proches."""
    groups = {j: g(Field(k)) for j, g in parts.items()}; f = Field(k)
    for j in sorted(groups): f.parts += groups[j].parts
    for b in bumps: f.bump(b)
    J = [j for j in sorted(groups) if j]
    def weights(P):
        d0 = groups[0](P); D = np.stack([groups[j](P) for j in J], 1); i = D.argmin(1); d = D[np.arange(len(P)), i]; k_ = np.clip(.5 + (d0 - d) / (2 * blend), 0, 1); jj = np.array(J)[i]
        return [(j, 0, q) if q >= .5 else (0, j, 1 - q) for j, q in zip(jj, k_)]
    w.flesh(f, h, goal, slot, weights); return f, weights, groups


def eye(w, c, r, d, lid='dark'):
    """Œil : globe luisant, paupière en anneau."""
    with w.within(aim(c, tuple(p + q for p, q in zip(c, d)))):
        w.lathe('lens', [(-r * .3, r * .98)] + [(r * math.sin(a), r * math.cos(a)) for a in (0, .35, .7, 1.05, 1.35)] + [(r, 0)], (0, 0, 0), 'z', 16, 0); w.lathe('white', [(r * .93, r * .16), (r * .99, 0), (r * .8, 0)], (r * .30, r * .34, 0), 'z', 6, 0)
        w.torus(lid, (0, 0, r * .22), r * 1.02, r * .17, 'z', 18, 5)


def paw(f, c, r, dz=1.):
    """Patte à quatre doigts : coussin et phalanges."""
    x, y, z = c; f.ell((x, y + r * .15, z), (r, r * .95, r * 1.15))
    for i, q in enumerate((-.62, -.22, .22, .62)): f.ell((x + q * r * 1.05, y - r * .15, z + r * (1.25 - abs(q) * .55)), (r * .33, r * .62, r * .62), r * .18)


def claws(w, c, r, slot='dark'):
    x, y, z = c
    for q in (-.62, -.22, .22, .62):
        a = (x + q * r * 1.05, y - r * .25, z + r * (1.72 - abs(q) * .55)); w.tube(slot, [a, (a[0], a[1] - r * .28, a[2] + r * .34)], lambda u: r * .11 * (1.05 - u), 5, 1e3)


def pelt(P, flow, s, amp, seed=0):
    """Relief de poils : bruit étiré dans le sens du poil, deux échelles."""
    D = flow(P); D = D / (np.linalg.norm(D, axis=1)[:, None] + 1e-9); a = (P * D).sum(1)[:, None]; Q = P - D * a * .78; return amp * (noise(Q / s, seed) + .5 * noise(Q / (s * .45), seed + 9))


@life('dog', 21000)
def dog(w):
    # Chien de quai croisé berger : poitrail profond, ventre levé, oreilles cassées, collier à témoin.
    def torso(f):
        f.ell((0, 455, 165), (80, 118, 128)).ell((0, 482, 60), (76, 92, 150)).ell((0, 500, -60), (66, 72, 150)).ell((0, 500, -185), (70, 78, 100)).cap((0, 545, 190), (0, 548, -190), 34, 36, 40)
        return f.sym(lambda e: f.ell((e * 46, 492, 205), (36, 74, 52), 30).ell((e * 40, 512, -200), (40, 62, 74), 30))
    def fore(e): return lambda f: paw(f.chain([(e * 66, 492, 214), (e * 72, 402, 238), (e * 70, 325, 172), (e * 66, 236, 184), (e * 65, 146, 197), (e * 65, 70, 200)], [44, 38, 29, 23, 17.5, 16], 24).ell((e * 68, 318, 156), (17, 20, 18), 14).ell((e * 65, 143, 200), (19, 17, 19), 10), (e * 65, 24, 205), 25) or f
    def hind(e): return lambda f: paw(f.cap((e * 52, 474, -212), (e * 62, 332, -150), 66, 38, 30, ('x', .58)).cap((e * 58, 430, -238), (e * 62, 330, -218), 48, 26, 24, ('x', .6)).chain([(e * 62, 322, -152), (e * 64, 250, -218), (e * 63, 192, -272), (e * 62, 120, -262), (e * 62, 62, -244)], [35, 27, 17, 15.5, 15], 22).cap((e * 63, 205, -290), (e * 63, 290, -246), 9, 13, 14), (e * 62, 24, -232), 24) or f
    def head(f):
        f.chain([(0, 530, 208), (0, 612, 268), (0, 672, 330)], [92, 78, 66], 44).ell((0, 712, 368), (65, 55, 70)).ell((0, 744, 350), (40, 25, 48), 18).cap((0, 696, 424), (0, 677, 536), 38, 27, 24).cap((0, 666, 420), (0, 653, 520), 30, 19, 14)
        f.sym(lambda e: f.ell((e * 41, 688, 388), (28, 35, 40), 18).ell((e * 28, 734, 416), (19, 11, 16), 12).ell((e * 14, 667, 518), (15, 18, 26), 8).ell((e * 38, 717, 430), (11, 10, 10), 5, cut=True)); f.ell((0, 683, 552), (15, 12, 11), 6)
        return f.cap((0, 652, 470), (0, 650, 575), 2.2, 2.2, 3, ('x', 16), cut=True)
    def tail(f): return f.chain([(0, 556, -262), (0, 552, -330), (0, 604, -420), (0, 690, -480), (0, 756, -505)], [27, 25, 26, 21, 9], 22)
    def flow(P):
        x, y, z = P.T; D = np.stack([np.sign(x) * .1, -.35 + 0 * y, -1 + 0 * z], 1); leg = smooth(400, 300, y); D = D * (1 - leg[:, None]) + np.array([0, -1, -.12]) * leg[:, None]; t = smooth(-265, -330, z)[:, None] * smooth(450, 500, y)[:, None]; D = D * (1 - t) + np.array([0, .75, -.62]) * t; n = smooth(235, 275, z)[:, None] * smooth(560, 600, y)[:, None] * smooth(420, 380, z)[:, None]; return D * (1 - n) + np.array([0, -.85, -.6]) * n
    def coat(C):
        x, y, z = C.T; q = noise(C / 26, 3) * 14; back = (y > 528 + q - 26 * np.cos(z / 90)) & (z < 250) & (z > -330) & (y < 640); tip = (z < -440 + q); mask = (z > 480 + q * .7) & (y > 660); neck = (y > 625 + q) & (z < 345) & (z > 200); bib = (z > 205 + q) & (y < 565 + q) & (y > 395) & (np.abs(x) < 40 + q); sock = y < 64 + q; lip = (z > 440) & (np.abs(y - 652 - (z - 470) * -.02) < 2.8)
        return np.where(lip, 'dark', np.where(bib | sock, 'white', np.where(back | tip | mask | neck, 'second', 'paint')))
    fur = lambda P: pelt(P, flow, 15, np.where((P[:, 2] > 400) | (P[:, 1] < 90), .5, 2.4), 1)
    f, W, _ = body(w, {0: torso, 1: fore(1), 2: fore(-1), 3: hind(1), 4: hind(-1), 5: head, 6: tail}, 8, 11000, coat, 30, 26, [fur])
    def dens(P):
        x, y, z = P.T; tail_ = (z < -300) & (y > 500); ruff = (z > 195) & (y > 400) & (z < 335); breech = (z < -215) & (y > 300) & (y < 470); belly = (y < 425) & (y > 330) & (z > -120) & (z < 170); top = (y > 555) & (z < 220) & (z > -260); return np.where(z > 392, 0, np.where(y < 290, 0, .22 + .7 * tail_ + .7 * ruff + .6 * breech + .5 * belly + .25 * top)).clip(0, 1)
    def size(P): x, y, z = P.T; L = 34 + 22 * ((z < -300) & (y > 500)) + 16 * ((z > 195) & (y > 400)) + 10 * ((z < -215) & (y > 300) & (y < 470)) - 14 * (y < 300); return L, L * .105
    w.tufts(f, 1050, dens, flow, size, coat, W, .42)
    # oreilles cassées, truffe, yeux, griffes
    def ears(e):
        with w.bone(5):
            E = Field(6); E.chain([(42, 748, 338), (62, 784, 340), (76, 786, 356)], [22, 18, 15], 8, None); E.cap((76, 784, 358), (91, 728, 392), 21, 7, 8, ('x', .36)); E.cap((69, 766, 372), (80, 735, 392), 9, 4, 4, cut=True); w.flesh(E, 3.6, 420, 'second', 5); eye(w, (36, 718, 429), 9.6, (.5, .12, .85))
            w.lathe('dark', [(0, 0), (0, 3.2), (3, 2.2), (3, 0)], (6, 681, 563), 'z', 8, 0)
    w.pair(ears)
    with w.bone(5):
        T = Field(5); T.ell((0, 685, 554), (18, 14, 12)).ell((9, 681, 559), (8, 9, 8), 4).ell((-9, 681, 559), (8, 9, 8), 4); w.flesh(T, 3.2, 260, 'dark', 5)
        with w.within(aim((0, 606, 262), (0, 672, 328), (0, 0, 1))): w.lathe('leather', [(-11, 80), (-11, 88), (11, 86), (11, 78)], (0, 0, 6), 'z', 40, .6, 1, None, True); w.lathe('neon', [(-2, 85), (-2, 89), (2, 88.6), (2, 85)], (0, 0, 6), 'z', 40, 0, bore=True); w.box('trim', (0, 89, 6), (12, 6, 10), 1.6, 2); w.box('neon', (0, 95.4, 6), (5, .8, 3), .4); w.torus('metal', (0, -92, 6), 9, 1.6, 'x', 14, 5)
    for j, c, r in ((1, (65, 24, 205), 25), (2, (-65, 24, 205), 25), (3, (62, 24, -232), 24), (4, (-62, 24, -232), 24)):
        with w.bone(j): claws(w, c, r)


@life('cat', 17000)
def cat(w):
    # Chat de gouttière tigré : échine souple, joues larges, queue en point d'interrogation.
    def torso(f):
        f.ell((0, 196, 84), (39, 45, 62)).ell((0, 202, 10), (40, 42, 82)).ell((0, 206, -70), (41, 45, 66)).cap((0, 232, 90), (0, 236, -90), 14, 16, 22)
        return f.sym(lambda e: f.ell((e * 24, 214, 104), (17, 34, 26), 16).ell((e * 23, 212, -86), (22, 36, 42), 18))
    def fore(e): return lambda f: paw(f.chain([(e * 30, 208, 112), (e * 33, 158, 126), (e * 32, 128, 96), (e * 30, 82, 104), (e * 29, 34, 112)], [20, 16, 13, 10.5, 8.6], 12), (e * 29, 11, 117), 12.6) or f
    def hind(e): return lambda f: paw(f.cap((e * 26, 200, -96), (e * 32, 128, -66), 35, 19, 16, ('x', .62)).chain([(e * 32, 124, -68), (e * 32, 92, -104), (e * 30, 70, -130), (e * 29, 34, -118)], [18, 12.5, 8.8, 8.4], 12), (e * 29, 11, -108), 12.4) or f
    def head(f):
        f.chain([(0, 226, 108), (0, 266, 144)], [40, 36], 24).ell((0, 299, 174), (47, 39, 44)).cap((0, 288, 202), (0, 283, 219), 20, 14, 12)
        f.sym(lambda e: f.ell((e * 25, 284, 184), (23, 21, 25), 10).ell((e * 8, 279, 221), (9.6, 8.6, 9), 4).ell((e * 20, 304, 212), (8.4, 7.6, 7), 3, cut=True).ell((e * 19.5, 313.5, 205), (14, 6.5, 12), 5)); return f.ell((0, 268, 210), (12, 9, 13), 6)
    pts = [(0, 238, -134), (0, 236, -176), (0, 256, -240), (0, 312, -288), (0, 364, -300), (0, 392, -276)]
    def tail(f): return f.chain(pts, [13.5, 12.5, 12, 11.5, 11, 8], 10)
    def flow(P):
        x, y, z = P.T; D = np.stack([0 * x, -.3 + 0 * y, -1 + 0 * z], 1); leg = smooth(170, 120, y)[:, None]; D = D * (1 - leg) + np.array([0, -1, -.1]) * leg; t = (smooth(-135, -165, z) * smooth(180, 210, y))[:, None]; return D * (1 - t) + np.array([0, .7, -.5]) * t
    def coat(C):
        x, y, z = C.T; q = noise(C / 11, 5) * 5; s_ = np.sin((z + .35 * np.abs(y - 215) + q) / 5.6); flank = (s_ > .25) & (z > -125) & (z < 108) & (y > 172 + q) & (y < 262); spine = (np.abs(x) < 7) & (y > 236) & (z < 110); leg = (y < 172) & (np.sin((y + q) / 5.) > .35) & (y > 42); a = np.linalg.norm(np.diff(np.array(pts), axis=0), axis=1); tz = (z < -140) & (y > 200) & ((np.sin((y * .8 - z * .75 + q) / 6.4) > .15) | (y > 372)); brow = (y > 312) & (z > 160) & (np.sin((np.abs(x) + q * .4) / 2.5) > .1); cheek = (z > 165) & (np.abs(x) > 27) & (np.sin((y + np.abs(x) * .3) / 3.) > .45)
        white = ((z > 208) & (y < 289)) | ((y < 262) & (z > 118) & (np.abs(x) < 20 + q)) | (y < 26 + q); return np.where(white, 'white', np.where(flank | spine | leg | tz | brow | cheek, 'second', 'paint'))
    fur = lambda P: pelt(P, flow, 7, np.where((P[:, 2] > 205) | (P[:, 1] < 40), .15, .95), 4)
    f, W, _ = body(w, {0: torso, 1: fore(1), 2: fore(-1), 3: hind(1), 4: hind(-1), 5: head, 6: tail}, 3.7, 9800, coat, 14, 13, [fur])
    dens = lambda P: np.where(P[:, 2] > 196, 0, np.where(P[:, 1] < 118, 0, .25 + .5 * ((P[:, 2] < -140) & (P[:, 1] > 200)) + .6 * ((P[:, 2] > 120) & (P[:, 1] < 290)) + .5 * ((P[:, 1] < 180) & (np.abs(P[:, 2]) < 80))).clip(0, 1))
    w.tufts(f, 640, dens, flow, lambda P: (15 + 6. * (P[:, 2] < -140) + 4 * (P[:, 2] > 120), np.full(len(P), 1.75)), coat, W, .35)
    def side(e):
        with w.bone(5):
            E = Field(3); E.cap((26, 322, 168), (38, 366, 166), 21, 2.6, 5, ('z', .42)); E.cap((8, 330, 168), (37, 365, 166), 5, 2, 4, ('z', .6)); E.cap((28, 322, 179), (37, 356, 171.5), 15, 1.8, 2, ('z', .5), cut=True); w.flesh(E, 2, 380, lambda C: np.where(C[:, 2] > 169.5, 'skin', 'second'), 5)
            eye(w, (19.5, 303.5, 210.3), 7.2, (.42, .06, .9)); 
            with w.within(aim((19.5, 304, 210.5), (19.92, 304.06, 211.4))): w.lathe('amber', [(5.2, 6.4), (7.3, 3.4), (7.95, 2.0), (7.0, 2.0), (4.6, 6.2)], (0, 0, 0), 'z', 16, 0, bore=True)
            for i in range(5): a = (13, 283 - i * 2.2, 226 - i); w.tube('white', [a, (34, 288 - i * 6, 232 - i * 3), (56, 286 - i * 10, 222 - i * 4)], lambda u: .42 * (1.1 - u), 3, 16)
    w.pair(side)
    with w.bone(5): T = Field(2); T.ell((0, 289, 231.5), (5.4, 3.6, 3)).ell((0, 285, 231.5), (1.8, 3.4, 2)); w.flesh(T, 1.1, 120, 'skin', 5)


@life('rat', 14000)
def rat(w):
    # Rat des quais : dos rond, oreilles nues, longue queue annelée.
    def torso(f):
        f.ell((0, 70, 38), (28, 33, 40)).ell((0, 74, -14), (32, 39, 52)).ell((0, 68, -56), (32, 37, 38)); return f.sym(lambda e: f.ell((e * 20, 58, -48), (16, 27, 28), 12).ell((e * 17, 62, 48), (12, 20, 16), 10))
    def foot(f, c, r, l):
        x, y, z = c; f.ell((x, y, z), (r, r * .62, l), 4)
        for q in (-.7, -.25, .25, .7): f.cap((x + q * r, y - 1, z + l * .7), (x + q * r * 1.7, y - 1.6, z + l * 1.55), 1.5, .9, 1)
        return f
    def fore(e): return lambda f: foot(f.chain([(e * 20, 56, 54), (e * 22, 34, 58), (e * 21, 14, 62)], [10.5, 7, 4.4], 7), (e * 21, 5.2, 66), 5, 7)
    def hind(e): return lambda f: foot(f.cap((e * 22, 54, -56), (e * 25, 28, -44), 22, 11, 9, ('x', .7)).chain([(e * 25, 26, -46), (e * 24, 12, -66)], [10, 5], 7), (e * 24, 5.4, -54), 5.4, 15)
    def head(f):
        f.chain([(0, 78, 62), (0, 86, 92)], [27, 22], 16).ell((0, 89, 106), (22, 20.5, 28)).cap((0, 85, 122), (0, 77, 160), 16, 6.2, 12); return f.sym(lambda e: f.ell((e * 10, 80, 124), (9, 9, 16), 6).ell((e * 4, 74.5, 157), (4.4, 4, 6), 3))
    q0 = [(0, 58, -84), (0, 46, -112), (0, 24, -150), (0, 10, -200), (6, 7, -250), (0, 9, -300)]
    def tail(f): return f.chain(q0, [12, 7, 5.6, 4.6, 3.4, 2], 6)
    flow = lambda P: np.stack([0 * P[:, 0], -.35 - .8 * (P[:, 1] < 40), -1 + 0 * P[:, 2]], 1)
    def coat(C):
        x, y, z = C.T; q = noise(C / 6, 8) * 4; bare = (z < -108) | (y < 13 + q * .5) | ((z > 157) & (y > 74)); return np.where(bare, 'skin', np.where((y < 48 + q) & (z > -90) & (y > 20), 'second', 'paint'))
    rings = lambda P: np.where(P[:, 2] < -112, .42 * np.sin(P[:, 2] / .95), pelt(P, flow, 4.2, np.where((P[:, 2] > 135) | (P[:, 1] < 16), .1, .85), 6))
    f, W, _ = body(w, {0: torso, 1: fore(1), 2: fore(-1), 3: hind(1), 4: hind(-1), 5: head, 6: tail}, 2.3, 7600, coat, 10, 9, [rings])
    dens = lambda P: np.where((P[:, 2] > 118) | (P[:, 2] < -100) | (P[:, 1] < 26), 0, .5); w.tufts(f, 560, dens, flow, lambda P: (np.full(len(P), 13.), np.full(len(P), 1.25)), coat, W, .5)
    def side(e):
        with w.bone(5):
            E = Field(2); E.ell((17, 108, 94), (12.5, 13, 4), rot=('y', 28)); E.ell((18.5, 109, 98.5), (9.4, 10, 3.6), 1.5, ('y', 28), cut=True); w.flesh(E, 1.3, 300, 'skin', 5); eye(w, (15.6, 93, 122), 4.2, (.82, .3, .45))
            for i in range(5): a = (5, 79 - i * 1.6, 154 - i * 1.5); w.tube('white', [a, (20, 82 - i * 4, 158 - i * 4), (36, 78 - i * 7, 150 - i * 6)], lambda u: .3 * (1.1 - u), 3, 11)
    w.pair(side)
    with w.bone(5): w.box('white', (0, 70.5, 159), (1.8, 3.2, .8), .3)


# ------------------------------------------------------------------ goéland
def feather(w, a, d, up, l, wd, slot, tipslot=None, W=0, camber=.12, tip=.35, seg=5, lean=0.):
    """Plume : rachis et deux vexilles cambrés, bout arrondi. Double face par épaisseur."""
    a, d, up = np.array(a, float), np.array(d, float), np.array(up, float); d /= np.linalg.norm(d); b = np.cross(d, up); b /= np.linalg.norm(b); u = np.cross(b, d); V, F, N, S = [], [], [], []
    for side, off in ((1, wd * .035), (-1, -wd * .035)):
        k = len(V)
        for i in range(seg + 1):
            t = i / seg; q = wd * (min(1, (t + .05) / .22) ** .6) * (math.sqrt(max(0, 1 - ((t - (1 - tip)) / tip) ** 2)) if t > 1 - tip else 1); c = a + d * l * t - u * l * camber * t * t
            for x, z in ((-1 + lean * .4, -.10), (0, .06), (1 + lean, -.10)): V.append(c + b * q * x * .5 + u * (q * z + off)); N.append((u * side + b * x * .22 * side))
        for i in range(seg):
            for j in (0, 1): p = k + i * 3 + j; g = (p, p + 1, p + 4, p + 3); F.append(g if side > 0 else g[::-1]); S.append(tipslot if tipslot and (i + .5) / seg > .5 else slot)
    w.skinmesh([tuple(v) for v in V], [f if np.dot(np.cross(np.subtract(V[f[1]], V[f[0]]), np.subtract(V[f[2]], V[f[0]])), N[f[0]]) >= 0 else f[::-1] for f in F], [tuple(n / np.linalg.norm(n)) for n in N], S, [W] * len(V) if isinstance(W, tuple) else W, 'plume')


@life('gull', 15500)
def gull(w):
    # Goéland : corps fuselé, rémiges posées une à une, dessus gris, bouts noirs.
    lo = lambda f: f.ell((0, 247, 22), (68, 68, 118)).ell((0, 252, -70), (56, 50, 122)).cap((0, 256, -120), (0, 262, -212), 36, 14, 30).ell((0, 262, 84), (50, 54, 60)).ell((38, 268, 20), (26, 30, 60), 20).ell((-38, 268, 20), (26, 30, 60), 20)
    hd = lambda f: f.chain([(0, 286, 92), (0, 330, 138), (0, 364, 166)], [48, 37, 34], 26).ell((0, 372, 180), (33, 33, 44)).ell((0, 366, 212), (18, 17, 18), 10)
    flow = lambda P: np.stack([P[:, 0] * .002, -.2 - .9 * (P[:, 1] > 300), -1 + .5 * (P[:, 1] > 300)], 1)
    def scale(P):
        q = np.arctan2(P[:, 0], P[:, 1] - 255); z = P[:, 2] / 26; r = np.floor(z); u = q * 5 + (r % 2) * .5; return np.where(P[:, 1] > 318, .5 * noise(P / 7, 2), 1.7 * (1 - (z - r)) * np.cos((u - np.round(u)) * math.pi) - .8)
    coat = lambda C: np.where((C[:, 1] > 288 + np.abs(C[:, 0]) * -.35) & (C[:, 2] < 66) & (C[:, 2] > -150) & (C[:, 1] < 330), 'second', 'white')
    body(w, {0: lo, 3: hd}, 6.2, 5200, coat, 26, 22, [scale])
    # queue en éventail
    for i in range(9): a = (i - 4) * .085; feather(w, (math.sin(a) * 14, 262 + abs(i - 4) * -.8 + (i % 2), -176), (math.sin(a), -.02, -math.cos(a)), (0, 1, 0), 158 - abs(i - 4) * 5, 30, 'white', None, 0, .04, .2, 3)
    # bec, œil
    with w.bone(3):
        up = Field(5); up.cap((0, 364, 220), (0, 361, 262), 10, 6.4, 5, ('x', .72)).cap((0, 361, 262), (0, 351, 278), 6.4, 2, 5, ('x', .72)); w.flesh(up, 3, 300, 'amber', 3); lw = Field(4); lw.cap((0, 354, 222), (0, 350, 258), 6.4, 3.4, 4, ('x', .8)).ell((0, 347, 256), (3.4, 4, 6), 3); w.flesh(lw, 2.6, 180, lambda C: np.where((C[:, 2] > 249) & (C[:, 1] < 350), 'tail', 'amber'), 3)
        w.pair(lambda e: (eye(w, (27.5, 379, 197), 5.8, (.93, .1, .36)), w.torus('amber', (28.4, 379, 197.4), 6.4, .9, 'x', 16, 4), w.box('dark', (5.6, 367, 238), (.8, 1.2, 5), .4)))
    # pattes palmées
    def leg(e):
        with w.bone(4 if e > 0 else 5):
            w.tube('white', [(34, 205, -8), (35, 178, -6), (35, 160, -6)], lambda u: 17 - 11 * u, 10, 12); w.tube('amber', [(35, 170, -6), (35, 120, -14), (35, 60, -4), (35, 12, 0)], lambda u: 6 + 1.4 * math.cos(u * 6.3), 8, 16); w.lathe('amber', [(-6, 0), (-5, 6.4), (5, 6.4), (6, 0)], (35, 118, -13), 'x', 10, 1)
            toes = [(35 + 34 * math.sin(a), 4, 6 + 60 * math.cos(a)) for a in (-.5, 0, .5)]; V = [(35, 9, 0)] + toes + [(q[0] * .5 + r[0] * .5, 3.4, (q[2] + r[2]) * .5 - 9) for q, r in zip(toes, toes[1:])]; o = [0, 1, 4, 2, 5, 3]; P = [V[i] for i in o]; m = len(P); w._fin(w._ob('amber', P + [(x, y - 2.6, z) for x, y, z in P], [(0, i, i + 1) for i in range(1, m - 1)] + [(m, m + i + 1, m + i) for i in range(1, m - 1)] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)]), .6, 1)
            for t in toes: w.tube('amber', [(35, 9, 0), mixv((35, 9, 0), t, .55), t], lambda u: 4.2 - 2.4 * u, 6, 22); w.tube('dark', [t, (t[0] + (t[0] - 35) * .14, 1.5, t[2] + 9)], lambda u: 1.7 * (1.05 - u), 5, 99)
            w.tube('amber', [(35, 16, -2), (35, 8, -14)], lambda u: 2.4 - 1.2 * u, 5, 99)
    w.pair(leg)
    # ailes : bras (os 1/2) et main (os 6/7) ; bord d'attaque charnu, couvertures, secondaires puis primaires
    zf = lambda x: 85 + (x - 50) * .12 if x < 270 else 111 - (x - 270) * .30; yf = lambda x: 285 + 30 * math.sin(min(1, max(0, (x - 50) / 240)) * 1.57) if x < 290 else 315 - (x - 290) * .075
    def wing(e):
        a, b = (1, 6) if e > 0 else (2, 7); wt = lambda x: (a, 0, min(1, max(.5, .5 + (x - 50) / 50))) if x < 100 else (a, b, 1.) if x < 252 else (a, b, .5) if x < 286 else (b, a, 1.)
        W = lambda P: [wt(p[0]) for p in P]; A = Field(16); A.chain([(44, 276, 48), (120, 298, 74), (200, 309, 92), (270, 315, 98), (360, 309, 74), (470, 300, 40), (560, 294, 12)], [26, 19, 15, 12.5, 9.5, 6.5, 4], 14, ('y', .62)); w.flesh(A, 5.2, 1000, lambda C: np.where(C[:, 1] < np.array([yf(x) for x in C[:, 0]]) - 1, 'white', 'second'), W)
        n = 15
        for i in range(n): x = 62 + 212 * i / (n - 1); feather(w, (x, yf(x) - 5 + (i % 2) * .8, zf(x) - 30), (.10 + .0009 * (x - 60), -.03, -1), (0, 1, 0), 152 - abs(i - 7) * 1.2, 27, 'second', 'second', wt(x), .05, .22, 4)
        for i in range(11):
            t = i / 10; x = 276 + 214 * t ** .95; an = .24 + 1.02 * t ** 1.15; L = 150 + 52 * math.sin(t * 2.2); L = min(L, (678 - x) / max(.2, math.sin(an))); feather(w, (x, yf(x) - 4 - i * .5, zf(x) - 18 + 8 * t), (math.sin(an), -.05, -math.cos(an)), (0, 1, 0), L, 27 - 5 * t, 'dark' if i > 6 else 'second', 'dark' if i > 2 else 'second', wt(x), .05, .3, 5, .2)
        for row, (dz, L, wd, m, y) in enumerate(((6, 76, 25, 17, 2.5), (22, 48, 21, 19, 6))):
            for i in range(m): x = 58 + (400 - row * 40) * i / (m - 1); an = .10 + max(0, x - 250) * .0032; feather(w, (x, yf(x) + y, zf(x) - dz - 8), (math.sin(an), -.10, -math.cos(an)), (0, 1, 0), L * (1 - .25 * i / m), wd, 'second', None, wt(x), .10, .4, 3)
        for i in range(15): x = 70 + 330 * i / 14; an = .1 + max(0, x - 250) * .003; feather(w, (x, yf(x) - 14, zf(x) - 16), (math.sin(an), .04, -math.cos(an)), (0, -1, 0), 74 * (1 - .25 * i / 15), 27, 'white', None, wt(x), .0, .4, 3)
    w.pair(wing)
