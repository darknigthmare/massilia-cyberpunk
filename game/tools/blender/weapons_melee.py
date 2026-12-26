"""Armes de contact : lames, fil, matraque, ancre, découpeur, rame. Une seule main, sur le manche.

Repère du manche : s le long de l'axe (0 à la garde, positif vers la pointe), b vers l'avant (tranchant), x côté.
"""
import math
import numpy as np
from mathutils import Vector
ARMS = {}
B0, UP, FW = Vector((0, -16, -16.5)), Vector((0, .9619, .2734)), Vector((0, -.2734, .9619))


def arm(name):
    def reg(f): ARMS[name] = f; return f
    return reg


P = lambda s, b=0., x=0.: tuple(B0 + UP * s + FW * b + Vector((x, 0, 0)))
ZY = lambda s, b=0., r=0: (P(s, b)[2], P(s, b)[1], r) if r else (P(s, b)[2], P(s, b)[1])


def ax_lathe(w, slot, prof, n=24, bev=.4, seg=1, b=0., x=0., bore=False, sq=(1, 1), cuts=None):
    """Tour le long de l'axe du manche ; prof : (s, rayon) ; sq : ovalisation (x, b)."""
    ob = w.r_lathe([(s, r) for s, r in prof], (0, 0, 0), 'y', n, slot, bore)
    for v in ob.data.vertices:
        gx, gy, gz = v.co.x, v.co.z, -v.co.y; q = P(gy, gz * sq[1] + b, gx * sq[0] + x); v.co = (q[0], -q[2], q[1])
    return w._fin(ob, bev, seg, cuts, max(28, 360 / n + 3))


def ax_ext(w, slot, pts, hw, x=0, bev=.5, seg=2, ch=None, cuts=None): return w.ext(slot, [ZY(*p) for p in pts], hw, x, bev, seg, ch, cuts)


def haft(w, slot='dark', wrap='trim', s0=-112, s1=-6, n=13, sl=14, pommel='metal', style=0):
    """Manche ovale, tressage croisé ou bagues, pommeau."""
    prof = [(s0, 10.5), (s0 + 4, 12)] + [(s0 + (s1 - s0) * t, 11.8 + .9 * math.sin(t * math.pi) - .5 * math.cos(t * 4 * math.pi)) for t in np.linspace(.08, .94, 9)] + [(s1, 11.4)]; ax_lathe(w, slot, prof, 20, .3, sq=(.98, 1.16))
    if style == 0:
        for k in (1, -1):
            m = 88; turns = 5.5; w.tube(wrap, [P(s0 + 8 + (s1 - s0 - 14) * i / m, 14.0 * math.sin(k * i / m * turns * math.tau), 12.2 * math.cos(k * i / m * turns * math.tau)) for i in range(m + 1)], 1.25, 5, 1e3)
    else:
        for i in range(n): ax_lathe(w, wrap, [(s0 + 8 + (s1 - s0 - 14) * i / (n - 1) + d, r) for d, r in ((-2, 11), (-1.4, 12.5), (1.4, 12.5), (2, 11))], 20, 0, sq=(1, 1.16), bore=True)
    ax_lathe(w, pommel, [(s0 - 14, 0), (s0 - 14, 8), (s0 - 10, 12.5), (s0 - 3, 13.4), (s0 + 1, 11.6), (s0 + 1, 0)], 24, .6, 2, sq=(1, 1.16)); q = P(s0 - 14.2); w._fin(w._ob('neon', [P(s0 - 14.5, 4 * math.sin(a), 4 * math.cos(a)) for a in np.arange(10) * math.tau / 10] + [P(s0 - 13, 4 * math.sin(a), 4 * math.cos(a)) for a in np.arange(10) * math.tau / 10], [tuple(range(10)), tuple(range(10, 20))] + [(i, (i + 1) % 10, 10 + (i + 1) % 10, 10 + i) for i in range(10)]), 0)


def blade(w, L, wd, th, curve, tip=.12, slot='metal', back=None, fuller=True, serr=0, m=34, edge='metal', ridge=.42):
    """Lame lofteée : dos, gorge, ligne d'arête et tranchant ; curve : flèche vers l'avant en mm."""
    V, F = [], []; prof = lambda t: (wd * (1 - .16 * t) * (min(1, (1 - t) / tip) ** .62 if t > 1 - tip else 1))
    def pt(t, u, x): h = prof(t); return P(L * t, curve * t * t + (u * h if u > 0 else u * wd * (1 - .16 * t) * (min(1, (1.002 - t) / (tip * 2.2)) ** .8 if t > 1 - tip * 2.2 else 1)), x)
    U = [(-1, .55), (-.93, .9), (-.62, 1.), (-.5, .52), (-.12, .52), (0, 1.0), (ridge, .86), (.96, .10), (1, .0)] if fuller else [(-1, .55), (-.93, .9), (-.2, 1.), (ridge, .84), (.96, .10), (1, .0)]
    T = list(np.linspace(0, .86, m)) + list(1 - tip * np.array([.92, .75, .56, .38, .22, .1, .02])); T = sorted(set(round(float(t), 4) for t in T)); k = 2 * len(U) - 1
    for t in T:
        f = th * (1 - .35 * t); sr = (.05 * wd * (1 if int(t * L / 7) % 2 else -1) if serr and t < serr else 0); fz = 1 if .03 < t < .80 else 0
        for side in (1, -1):
            for u, x in (U if side > 0 else U[-2::-1]):
                x = x if fz or x != .52 else .97; V.append(pt(t, u + (sr / prof(t) if u > .95 else 0), side * x * f))
    for i in range(len(T) - 1):
        for j in range(k): F.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))
    F += [tuple(range(k)), tuple(range((len(T) - 1) * k, len(T) * k))]; ob = w._ob(slot, V, F); w._fin(ob, 0); ob.data.set_sharp_from_angle(angle=.12); return pt


@arm('blade')
def lame(w):
    # Lame de rue : sabre court à fil actif, garde anguleuse.
    haft(w); pt = blade(w, 432, 15, 3.2, 34)
    w.both(lambda e: w.tube('neon', [pt(t, .80, e * 1.35 * (1 - .35 * t)) for t in np.linspace(.04, .90, 40)], .75, 5, 1e3)); w.both(lambda e: w.tube('neon', [pt(t, -.31, e * 1.4 * (1 - .35 * t)) for t in np.linspace(.05, .30, 8)], .8, 5, 1e3))
    ax_ext(w, 'paint', [(-6, -26, 2), (2, -30, 2), (12, -20, 3), (12, 16, 3), (22, 30, 2), (15, 36, 2), (-4, 24, 4), (-6, 12)], 11, 0, .8, 2, (3, 3.4)); w.both(lambda e: ax_ext(w, 'metal', [(4, -15, 2), (9, 13, 2), (44, 9, 3), (40, -15, 3)], 1.8, e * 5.4, .5, 2, (.8, .8))); w.both(lambda e: [w.screw(e * 7.2, *P(s, -3)[1:], 2.0, 'x', 'dark', e) for s in (14, 32)])
    ax_lathe(w, 'metal', [(-12, 10), (-12, 13.4), (-5, 13.4), (-5, 10)], 24, .5, 2, sq=(1, 1.16), bore=True); w.hands('haft'); return (0, 18, 0)


@arm('alt-cade')
def cade(w):
    # Grand couperet d'olivier noir : lame lourde, dos entaillé, masse vers la pointe.
    haft(w, 'wood', 'leather', style=1, pommel='gold'); pt = blade(w, 548, 23, 4.2, 66, tip=.16, fuller=False, ridge=.30, m=30)
    w.both(lambda e: ax_ext(w, 'paint', [(16, -21, 2), (16, 6, 3), (210, 14, 4), (240, 4, 3), (228, -13, 2)], 1.6, e * 3.6, .5, 2, (1.4, 1), [w.r_ext([ZY(36 + i * 34, -13), ZY(36 + i * 34, 2), ZY(54 + i * 34, 4), ZY(54 + i * 34, -11)], 30) for i in range(5)])); w.both(lambda e: w.tube('neon', [pt(t, .62, e * 2.35 * (1 - .35 * t)) for t in np.linspace(.05, .88, 40)], 1.0, 5, 1e3))
    for i in range(6): s = 262 + i * 34; t = s / 548; ax_ext(w, 'dark', [(s - 8, 66 * t * t - 25 * (1 - .16 * t)), (s + 9, 66 * t * t - 25 * (1 - .16 * t) + 1.6), (s + 5, 66 * t * t - 14, 1), (s - 3, 66 * t * t - 14, 1)], 3.5, 0, .5, 1)
    w.both(lambda e: [w.screw(e * 5.2, *P(s, b)[1:], 2.4, 'x', 'gold', e) for s, b in ((26, -8), (216, -3))]); ax_ext(w, 'paint', [(-6, -25, 3), (14, -25, 3), (18, 0), (14, 24, 3), (4, 30, 3), (-6, 22, 3)], 10.5, 0, .9, 2, (3, 3)); ax_lathe(w, 'gold', [(-13, 10), (-13, 13.6), (-5, 13.6), (-5, 10)], 24, .5, 2, sq=(1, 1.16), bore=True)
    w.tube('leather', [P(-120, 0, 6), P(-140, -10, 14), P(-158, -4, 10), P(-150, 8, 2), P(-126, 4, -5)], 1.7, 8, 5); w.hands('haft'); return (0, 18, 0)


@arm('bx-fil-de-craie')
def fil(w):
    # Fil monobrin : poignée-dévidoir, deux guides fins, arc de fil tendu et sa masselotte.
    haft(w, 'dark', 'trim', style=1, n=10); ax_ext(w, 'paint', [(-6, -16, 3), (20, -20, 4), (44, -15, 5), (52, 0, 6), (44, 15, 5), (20, 20, 4), (-6, 16, 3)], 12.5, 0, .9, 2, (3.4, 3.4), [w.r_lathe([(-30, 9.5), (30, 9.5)], P(24, 0), 'x', 28)])
    c = P(24, 0); w.lathe('metal', [(-13, 0), (-13, 9), (-10, 9.2), (-9, 6.4), (9, 6.4), (10, 9.2), (13, 9), (13, 0)], c, 'x', 28, .4); [w.torus('neon', (c[0] - 7 + i * 2, c[1], c[2]), 6.8, .9, 'x', 24, 6) for i in range(8)]; w.both(lambda e: w.screw(e * 12.6, c[1], c[2], 3, 'x', 'metal', e))
    for b, s1, k in ((-9, 150, 1), (9, 118, -1)): w.tube('metal', [P(46, b), P(80, b * 1.05), P(s1 - 14, b * .8), P(s1, b * .4)], lambda u: 3 - 1.4 * u, 12, 9); w.torus('gold', P(s1 + 2, b * .3), 3, 1, 'x', 18, 6); [ax_lathe(w, 'trim', [(s - 2.4, 1.5), (s - 2.4, 4.4), (s + 2.4, 4.4), (s + 2.4, 1.5)], 16, .4, b=b, bore=True) for s in (60, 84)]
    ax_ext(w, 'trim', [(84, -10), (90, -10), (90, 10), (84, 10)], 2, 0, .5, 1); W = [P(31, 0), P(70, 1), P(120, 1), P(152, -3), P(168, 14, 4), P(172, 60, 16), P(150, 118, 34), P(108, 168, 46), P(62, 206, 50), P(34, 232, 48)]; w.tube('neon', W, .8, 6, 4); w.tube('white', [tuple(Vector(p) + Vector((1.3, .6, 0))) for p in W[3:]], .4, 5, 5)
    p = W[-1]; w.lathe('metal', [(-10, 0), (-9, 3), (-4, 6.4), (4, 6.4), (10, 3.4), (18, 0)], p, 'z', 20, .4); w.rings('neon', p[2] - 1, p[2] + 1, 1, p[1], 6.4, .9, p[0]); ax_lathe(w, 'metal', [(-12, 10), (-12, 13.4), (-5, 13.4), (-5, 10)], 24, .5, 2, sq=(1, 1.16), bore=True); w.hands('haft'); return (0, 18, 0)


@arm('bx-vigile')
def vigile(w):
    # Matraque d'agent : fût strié, électrodes annulaires, témoin de charge.
    haft(w, 'dark', 'trim', style=1, n=16); ax_lathe(w, 'paint', [(-6, 11), (-4, 17), (0, 19), (6, 19), (10, 15), (24, 13.4), (24, 0), (-6, 0)], 28, .7, 2, cuts=[w.r_box(P(3, 19 * math.sin(a), 19 * math.cos(a)), (3, 3, 3), rot=('x', -16)) for a in np.arange(8) * math.tau / 8])
    ax_lathe(w, 'dark', [(20, 0), (20, 12), (150, 12.6), (154, 11), (154, 0)], 28, .5); [ax_lathe(w, 'trim', [(34 + i * 10 - 2, 11), (34 + i * 10 - 1.4, 13.4), (34 + i * 10 + 1.4, 13.4), (34 + i * 10 + 2, 11)], 28, .3, bore=True) for i in range(11)]; ax_lathe(w, 'metal', [(150, 10), (150, 14), (158, 14.4), (166, 14), (166, 10)], 28, .6, 2, bore=True)
    ax_lathe(w, 'trim', [(160, 0), (160, 12), (340, 12.6), (352, 11), (360, 6), (360, 0)], 28, .8, 2); [(ax_lathe(w, 'metal', [(182 + i * 42, 11), (182 + i * 42, 14.6), (192 + i * 42, 14.6), (192 + i * 42, 11)], 28, .6, 2, bore=True), ax_lathe(w, 'neon', [(194 + i * 42, 11), (194 + i * 42, 13.6), (199 + i * 42, 13.6), (199 + i * 42, 11)], 28, .4, bore=True), ax_lathe(w, 'metal', [(201 + i * 42, 11), (201 + i * 42, 14.6), (206 + i * 42, 14.6), (206 + i * 42, 11)], 28, .5, bore=True)) for i in range(4)]
    for k in range(3): a = k * math.tau / 3; w.tube('gold', [P(350, 7 * math.sin(a), 7 * math.cos(a)), P(362, 6.6 * math.sin(a), 6.6 * math.cos(a)), P(371, 3.4 * math.sin(a), 3.4 * math.cos(a))], lambda u: 2 - u, 10, 4)
    w.both(lambda e: ax_ext(w, 'dark', [(30, -5, 2), (30, 5, 2), (96, 5, 2), (96, -5, 2)], 1.6, e * 12.8, .4, 1)); w.both(lambda e: [ax_ext(w, 'neon', [(38 + i * 11, -2.6), (38 + i * 11, 2.6), (45 + i * 11, 2.6), (45 + i * 11, -2.6)], .8, e * 14.1, .3, 1) for i in range(5)]); w.tube('leather', [P(-120, 0, 5), P(-150, -12, 16), P(-172, 0, 8), P(-150, 12, -3), P(-122, 3, -5)], 1.8, 8, 5); w.hands('haft'); return (0, 18, 0)


@arm('bx-ancre')
def ancre(w):
    # Ancre lance-filet : hampe de bois cerclée, bras à pattes, organeau et bout de câble.
    haft(w, 'wood', 'leather', style=1, n=11, pommel='metal'); ax_lathe(w, 'wood', [(-8, 0), (-8, 11.4), (40, 12.4), (200, 12), (300, 10.6), (300, 0)], 24, .5, sq=(1, 1.1)); [ax_lathe(w, 'metal', [(s, 10), (s, 14.2), (s + 10, 14.2), (s + 10, 10)], 24, .7, 2, sq=(1, 1.08), bore=True) for s in (4, 92, 178, 282)]
    w.lathe('paint', [(0, 0), (0, 13), (3, 14.6), (72, 14.6), (76, 12.6), (76, 10), (70, 9), (70, 0)], P(140, 27), 'z', 28, .7) if False else ax_lathe(w, 'paint', [(108, 0), (108, 11), (111, 13), (168, 13), (172, 11), (172, 0)], 28, .6, 2, b=24); ax_lathe(w, 'neon', [(150, 10), (150, 13.5), (153, 13.5), (153, 10)], 28, .3, b=24, bore=True); [w.screw(e * 13, *P(s, 24)[1:], 2.4, 'x', 'metal', e) for s in (118, 138) for e in (1, -1)]
    ax_lathe(w, 'dark', [(172, 9), (180, 12), (180, 8), (172, 6)], 24, .5, b=24, bore=True); ax_ext(w, 'metal', [(290, -16, 4), (290, 16, 4), (330, 19, 6), (352, 12, 6), (358, 0, 5), (352, -12, 6), (330, -19, 6)], 13, 0, 1.2, 2, (4, 4), [w.r_lathe([(-40, 5), (40, 5)], P(341, 0), 'x', 20)])
    for sg, k in ((1, 1.), (-1, .78)):
        C = [P(318, sg * 10), P(322, sg * 48 * k), P(304, sg * 88 * k), P(268, sg * 118 * k), P(244, sg * 126 * k)]; w.tube('metal', C, lambda u: 11.5 - 6.4 * u, 14, 8); ax_ext(w, 'paint', [(274, sg * 90 * k, 3), (296, sg * 120 * k, 3), (262, sg * 142 * k, 2), (214, sg * 134 * k, .8), (246, sg * 108 * k, 4)], 6, 0, .9, 2, (3.4, 3.2)); ax_ext(w, 'metal', [(284, sg * 118 * k), (262, sg * 136 * k), (224, sg * 132 * k), (256, sg * 122 * k)], 7, 0, .8, 2, (2, 2)); w.torus('gold', P(320, sg * 34 * k), 11, 2, 'z', 24, 8)
    w.torus('metal', P(372, 0), 17, 3.6, 'x', 32, 12); R = [P(384, 10, 0), P(376, 34, 8), P(330, 54, 16), P(250, 50, 20), P(196, 34, 18), P(176, 24, 10)]; w.tube('second', R, 3, 8, 6); [w.tube('trim', [tuple(Vector(R[1]).lerp(Vector(R[2]), i / 5) + Vector((3.2, 0, 0))), tuple(Vector(R[1]).lerp(Vector(R[2]), i / 5 + .09) + Vector((-3.2, 0, 0)))], 1, 5, 9) for i in range(5)]
    w.hands('haft'); return (0, 18, 0)


@arm('bx-forge-decoupe')
def forge_decoupe(w):
    # Découpeur d'atelier : corps en T, buse étagée, dard, cuve ambrée sous le nez.
    haft(w, 'dark', 'trim', style=1, n=10, pommel='trim'); y = 14; w.loft('paint', [(-62, y, 13, 14, 6), (-54, y, 18, 19, 8), (50, y, 19, 20, 8), (74, y, 17, 18, 8), (84, y, 13, 14, 6)], .9, 2, [w.para(-34 + i * 8, y + 2, 1.8, 9, 3, 3, e * 19, .7) for i in range(6) for e in (1, -1)] + [w.para(46, y, 18, 8, 5, 2, e * 20) for e in (1, -1)])
    w.plate('second', [(30, 7, 1), (58, 7, 1), (64, 20, 1), (36, 20, 1)], 17.8, 1.4, sym=True); w.screws([(35, 10), (59, 17)], 19.2, 1.9); w.lathe('trim', [(0, 0), (0, 15), (5, 17), (22, 16), (28, 13), (28, 0)], (0, y, 82), 'z', 32, .7, 2, [w._rotbox((0, y, 96), (30, 1.6, 5), a) for a in (0, 45, 90, 135)]); w.lathe('metal', [(0, 12), (12, 12), (14, 9.6), (36, 8.6), (38, 6.6), (62, 4.6), (64, 2.6), (0, 2.6)], (0, y, 108), 'z', 28, .5, 1, None, True); [w.torus('gold', (0, y, 124 + i * 6), 9.2, 1.2, 'z', 24, 6) for i in range(3)]
    w.lathe('neon', [(0, 2.4), (10, 3.6), (30, 3), (56, 1.6), (84, 0), (0, 0)], (0, y, 170), 'z', 14, 0); w.cell(-52, -14, 56, 15.5, glow='amber', slot='metal', ax='y', win=3); w.ext('trim', [(42, -14), (70, -14), (68, -2), (44, -2)], 11, 0, .8, 2); w.tube('dark', [(0, -56, 56), (0, -66, 40), (6, -60, 20), (12, -36, 8), (14, -10, 6)], 2.8, 10, 5)
    w.ext('dark', [(-40, 33), (40, 33.6), (30, 42, 3), (-30, 41, 3)], 6, 0, .8, 2, (1.6, 2), [w.slotc(0, 37, 22, 1.6)]); w.lathe('amber', [(0, 0), (0, 4.4), (2.4, 3.4), (2.4, 0)], (0, 33, 56), 'y', 16, .3); w.ext('metal', [(6, -8), (14, -8), (18, -30, 2), (12, -36, 2)], 3.4, 0, .7, 2); w.lathe('white', [(-60.6 + 60, 11), (-1.6, 11), (-1.6, 9), (0, 9)], (0, y, -61), 'z', 24, .3, 1, None, True); w.box('tail', (2, y + 3, -62.4), (.7, 5, .4), .2, rot=('z', -30))
    w.mark('amber', [[(-52 + i * 7, -.5), (-48.5 + i * 7, -.5), (-45 + i * 7, 3.4), (-48.5 + i * 7, 3.4)] for i in range(12)], 17.2, True); w.hands('haft'); return (0, 18, 0)


@arm('alt-rame')
def rame(w):
    # Aviron de barque ferré : hampe gainée, pale creusée, arceaux sous tension.
    haft(w, 'dark', 'leather', style=0); ax_lathe(w, 'trim', [(-8, 0), (-8, 11.6), (60, 12.4), (330, 12), (336, 0)], 28, .5); [ax_lathe(w, 'paint', [(s, 11), (s, 14), (s + 3, 15), (s + 15, 15), (s + 18, 14), (s + 18, 11)], 28, .7, 2, bore=True) for s in (2, 150, 304)]; [ax_lathe(w, 'neon', [(s, 11), (s, 14.2), (s + 3, 14.2), (s + 3, 11)], 28, .3, bore=True) for s in (24, 172, 296)]
    m = 60; w.tube('leather', [P(36 + 100 * i / m, 13 * math.sin(i / m * 9 * math.tau), 13 * math.cos(i / m * 9 * math.tau)) for i in range(m * 2 + 1)][:m + 1], 1.6, 6, 1e3); ax_ext(w, 'paint', [(318, -9), (352, -24, 14), (400, -38, 20), (560, -44, 14), (604, -34, 16), (612, 0, 20), (604, 34, 16), (560, 44, 14), (400, 38, 20), (352, 24, 14), (318, 9)], 5.4, 0, 1, 2, (6, 3.4), [w.r_ext([ZY(388 + i * 58, b * 12 - 7, 3), ZY(388 + i * 58, b * 12 + 7, 3), ZY(430 + i * 58, b * 14 + 8, 3), ZY(430 + i * 58, b * 14 - 8, 3)], 30) for i in range(3) for b in (1.5, -1.5)])
    ax_lathe(w, 'metal', [(330, 0), (330, 11), (420, 8), (590, 4), (598, 0)], 16, .4, sq=(.8, 1)); ax_ext(w, 'metal', [(590, -38, 8), (614, -30, 8), (621, 0, 10), (614, 30, 8), (590, 38, 8), (600, 0, 20)], 6.4, 0, .9, 2, (2, 2)); w.both(lambda e: w.tube('neon', [P(366, 20 * 1, e * 5.8), P(400, 33, e * 5.8), P(556, 39, e * 5.8)], .9, 5, 8)); w.both(lambda e: w.tube('neon', [P(366, -20, e * 5.8), P(400, -33, e * 5.8), P(556, -39, e * 5.8)], .9, 5, 8)); w.both(lambda e: [w.screw(e * 5.2, *P(s, b)[1:], 2.6, 'x', 'metal', e) for s in (356, 380) for b in (12, -12)])
    w.both(lambda e: ax_ext(w, 'dark', [(186, -5, 2), (186, 5, 2), (290, 5, 2), (290, -5, 2)], 1.6, e * 12.6, .4, 1)); w.both(lambda e: [ax_ext(w, 'metal', [(194 + i * 16, -2.4), (194 + i * 16, 2.4), (204 + i * 16, 2.4), (204 + i * 16, -2.4)], .8, e * 14, .3, 1) for i in range(6)]); w.hands('haft'); return (0, 18, 0)
