"""Établi du mobilier des anciens lieux : tôles, portes, écrans, aérations, boulons, feuillages.

Millimètres, repère du jeu : x côté, y haut depuis le sol, face avant vers −z (comme les volumes d'origine). Aucun texte ni marque :
les écrans et les panneaux ne portent que des barres abstraites.
"""
import math
import numpy as np
from mathutils import Matrix, Vector
from beasts_kit import Beast, aim, turn, tau, rad
from weapons_kit import fillet, inset


def rrect(x, y, w, h, r):
    """Rectangle arrondi centré en x, posé en y."""
    return [(x - w / 2, y, r), (x + w / 2, y, r), (x + w / 2, y + h, r), (x - w / 2, y + h, r)]


def bend(pts, r, k=4):
    """Ligne brisée dont les coins sont arrondis (tube cintré)."""
    P = [Vector(p) for p in pts]; out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        u, v = (a - b), (c - b); q = min(r, u.length * .48, v.length * .48); u.normalize(); v.normalize()
        for i in range(k + 1): t = i / k; out.append((b + u * q) * (1 - t) ** 2 + b * 2 * t * (1 - t) + (b + v * q) * t * t)
    return [tuple(p) for p in out + [P[-1]]]


class Fit(Beast):
    def __init__(s, seed=7): super().__init__(seed); s.q = 1

    # ------------------------------------------------ volumes
    def b(s, slot, x, y, z, w, h, d, bev=6, seg=1, rot=None): return s.box(slot, (x, y + h / 2, z), (w / 2, h / 2, d / 2), min(bev, w * .3, h * .3, d * .3), seg, rot)

    def prism(s, slot, pts, a, b, ax='z', bev=4, seg=1, n=3, ang=28):
        """Contour (u, v[, rayon]) extrudé de a à b ; plan (x, y) pour z, (z, y) pour x, (x, z) pour y."""
        p = fillet(pts, n) if any(len(q) > 2 for q in pts) else [tuple(q) for q in pts]; m = len(p)
        put = {'z': lambda u, v, t: (u, v, t), 'x': lambda u, v, t: (t, v, u), 'y': lambda u, v, t: (u, t, v)}[ax]
        V = [put(u, v, t) for t in (a, b) for u, v in p]; F = [tuple(range(m)), tuple(range(m, 2 * m))[::-1]] + [(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)]
        return s._fin(s._ob(slot, V, F), min(bev, abs(b - a) * .3), seg, None, ang)

    def rbox(s, slot, x, y, z, w, h, d, r=30, ax='y', bev=6, seg=1, n=3):
        if ax == 'y': return s.prism(slot, rrect(x, z - d / 2, w, d, r), y, y + h, 'y', bev, seg, n)
        if ax == 'z': return s.prism(slot, rrect(x, y, w, h, r), z - d / 2, z + d / 2, 'z', bev, seg, n)
        return s.prism(slot, rrect(z, y, d, h, r), x - w / 2, x + w / 2, 'x', bev, seg, n)

    def hoop(s, slot, x, y, z, w, h, d, t, r=12, bev=2.5, n=3):
        """Cadre plat ajouré dans le plan (x, y), épaisseur d le long de z, largeur de bordure t."""
        K = lambda y, w, h, r: fillet([(*p[:2], max(r, .5), n) for p in rrect(x, y, w, h, r)], n); o, i = K(y, w, h, r), K(y + t, w - 2 * t, h - 2 * t, r - t * .6); m = len(o); L = [(o, z - d / 2), (o, z + d / 2), (i, z + d / 2), (i, z - d / 2)]
        V = [(u, v, zz) for p, zz in L for u, v in p]; F = [(k * m + j, k * m + (j + 1) % m, ((k + 1) % 4) * m + (j + 1) % m, ((k + 1) % 4) * m + j) for k in range(4) for j in range(m)]
        return s._fin(s._ob(slot, V, F), min(bev, d * .3, t * .3), 1)

    def cyl(s, slot, c, r, h, ax='y', n=20, bev=4, r2=None):
        """Tambour chanfreiné : c est le centre de la base."""
        r2 = r if r2 is None else r2; e = math.copysign(1, h); k = min(bev, r * .4, r2 * .4 if r2 else 9e9, abs(h) * .4); return s.lathe(slot, [(0, 0), (0, r - k), (e * k, r), (h - e * k, r2), (h, max(0, r2 - k)), (h, 0)], c, ax, n, 0)

    def tub(s, slot, pts, r, n=8, turnr=0, k=4): return s.tube(slot, bend(pts, turnr, k) if turnr else pts, r, n, 1e9)

    def bolt(s, x, y, z, r=9, ax='z', d=-1, slot='metal', h=None):
        h = h or r * .55; s.lathe(slot, [(0, r), (d * h * .7, r), (d * h, r * .7), (d * h, 0)], (x, y, z), ax, 6, 0)

    def bolts(s, pts, z, r=9, slot='metal'): [s.bolt(x, y, z, r, 'z', -1, slot) for x, y in pts]

    # ------------------------------------------------ organes de façade (vers −z)
    def vent(s, x, y, z, w, h, n=5, slot='trim', back='dark', deep=14):
        """Persienne : fond sombre, cadre et lames inclinées."""
        s.b(back, x, y, z - 1, w, h, 6, 0); s.hoop(slot, x, y, z - 5, w + 16, h, 14, 8, 6, 2)
        for i in range(n): s.b(slot, x, y + 10 + (h - 20) * (i + .5) / n - 3, z - 7, w - 14, max(4, (h - 20) / n * .42), 9, 1.5, 1, ('x', 32))

    def screen(s, x, y, z, w, h, seed=1, tilt=0, frame='trim', deep=26, main='clothB', kind='data'):
        """Écran : coque, dalle, barres lumineuses abstraites. (x, y) centre ; tilt : penché vers l'arrière en degrés."""
        rng = np.random.default_rng(seed); M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rad(tilt), 4, 'X')
        with s.within(M):
            s.rbox(frame, 0, -h / 2, 0, w, h, deep, min(w, h) * .06, 'z', 4, 2); f = -deep / 2; bw = min(w, h) * .05; s.rbox('glass', 0, -h / 2 + bw, f - .5, w - 2 * bw, h - 2 * bw, 5, min(w, h) * .04, 'z', 1); z0 = f - 3.6; L, H = w / 2 - bw * 2.1, h / 2 - bw * 2.1
            q = lambda slot, a, c, ww, hh: s.b(slot, a, c, z0, ww, hh, 2.4, 0)
            q('neon', 0, H - h * .035, 2 * L, h * .022)
            if kind == 'data':
                rows = max(3, int(h / 62)); rh = (2 * H - h * .10) / rows
                for i in range(rows):
                    yy = -H + rh * (i + .3); a = -L; l = L * float(rng.uniform(.35, 1.05)); q(main if i % 3 else 'neon', a + l / 2, yy, l, rh * .26)
                    if rng.random() < .7: k = L * float(rng.uniform(.18, .5)); q('amber' if rng.random() < .3 else main, L - k / 2, yy, k, rh * .26)
            elif kind == 'graph':
                n = 11
                for i in range(n): hh = 2 * H * float(rng.uniform(.18, .78)); q(main if i % 4 else 'neon', -L + 2 * L * (i + .5) / n, -H, 2 * L / n * .55, hh)
            elif kind == 'map':
                for i in range(4): q(main, 0, -H + 2 * H * (i + .4) / 4.6, 2 * L, 3); q(main, -L + 2 * L * (i + .5) / 4, -H, 3, 2 * H * .88)
                for i in range(6): q('amber' if i == 2 else 'neon', float(rng.uniform(-.85, .85)) * L, float(rng.uniform(-.9, .55)) * H, h * .05, h * .05)
            elif kind == 'body':
                for i in range(9): t = i / 8; ww = L * (.28 + .5 * math.exp(-((t - .62) / .16) ** 2) + .22 * math.exp(-((t - .95) / .08) ** 2)); q(main, -L * .28, -H + 1.7 * H * t, ww, h * .035)
                for i in range(4): k = L * float(rng.uniform(.3, .7)); q('neon' if i else 'amber', L - k / 2, -H + H * .42 * i + H * .1, k, h * .045)

    def leds(s, x, y, z, n=4, pitch=24, slots=('neon', 'amber', 'clothB'), size=(12, 6)):
        for i in range(n): s.b(slots[i % len(slots)], x + (i - (n - 1) / 2) * pitch, y, z - 2, size[0], size[1], 6, 1)

    def door(s, x, y, z, w, h, slot='paint', hand=1, t=16, grip='metal', rim=True, inner=None):
        """Porte battante : feuille à bords roulés, cuvette embossée, poignée encastrée, charnières."""
        s.rbox(slot, x, y, z - t / 2, w, h, t, 10, 'z', 4, 2)
        if rim: s.hoop(inner or slot, x, y + h * .06, z - t - 1, w * .84, h * .88, 7, min(16, w * .04), 14, 2)
        hx = x + hand * w * .36; s.rbox('dark', hx, y + h * .46, z - t - 1, w * .10 + 14, h * .11 + 30, 7, 10, 'z', 1.5); s.b(grip, hx, y + h * .47 + 8, z - t - 9, w * .035 + 8, h * .09 + 14, 9, 3, 1)
        for e in (.12, .84): s.cyl('metal', (x - hand * w * .5, y + h * e, z - t * .5 - 2), 7, 44, 'y', 8, 2)

    def plinth(s, w, d, h=70, slot='dark', inset_=30): s.b(slot, 0, 0, 0, w - 2 * inset_, h, d - 2 * inset_, 4)

    def feet(s, xs, zs, h=40, r=24, slot='dark'):
        for x in xs:
            for z in zs: s.lathe(slot, [(0, 0), (0, r), (h * .35, r), (h * .5, r * .5), (h, r * .5), (h, 0)], (x, 0, z), 'y', 10, 0)

    def stripes(s, x, y, z, w, h, n=6, slot='amber', back='dark', lean=.6):
        """Bande de danger : parallélogrammes en relief léger."""
        s.b(back, x, y, z - 1.5, w, h, 3, 0); p = w / n
        for i in range(n): a = x - w / 2 + p * i + p * .1; k = min(h * lean, p * .4); s.prism(slot, [(a, y + 2), (a + p * .45, y + 2), (a + p * .45 + k, y + h - 2), (a + k, y + h - 2)], z - 5, z - 2, 'z', 0)

    def castor(s, x, z, r=48, y=0):
        s.lathe('tyre', [(-15, 0), (-15, r * .8), (-10, r), (10, r), (15, r * .8), (15, 0)], (x, y + r, z), 'x', 16, 0); s.lathe('metal', [(-17, 0), (-17, r * .4), (17, r * .4), (17, 0)], (x, y + r, z), 'x', 10, 0)
        for e in (1, -1): s.b('metal', x + e * 21, y + r * .8, z + 6, 5, r * 1.5, 26, 1.5)
        s.b('metal', x, y + r * 2.2, z + 6, 54, 8, 40, 2)

    # ------------------------------------------------ végétal
    def blade(s, p, yaw, L, W, up=60, droop=70, slot='clothA', n=4, thick=.16, fold=.35):
        """Feuille charnue : section triangulaire, courbure douce ; fermée, donc visible des deux côtés."""
        d = Vector((math.sin(yaw), 0, math.cos(yaw))); r = Vector((d.z, 0, -d.x)); c = Vector(p); V, F = [], []; a = up
        for i in range(n + 1):
            t = i / n; w = W * (math.sin(math.pi * min(1, .28 + t * .72)) if t < 1 else .04); u = d * math.cos(rad(a)) + Vector((0, math.sin(rad(a)), 0)); m = u.cross(r).normalized()
            if m.y < 0 and a < 90: m = -m
            V += [tuple(c - r * w / 2 + m * w * fold * .5), tuple(c + r * w / 2 + m * w * fold * .5), tuple(c - m * w * thick)]; c = c + u * (L / n); a -= droop / n
        F = [(0, 1, 2), (3 * n, 3 * n + 1, 3 * n + 2)] + [(i * 3 + k, i * 3 + (k + 1) % 3, i * 3 + 3 + (k + 1) % 3, i * 3 + 3 + k) for i in range(n) for k in range(3)]
        ob = s._fin(s._ob(slot, V, F), 0); ob.data.set_sharp_from_angle(angle=1.2); ob.name = 'poil'; return ob

    def agave(s, x, y, z, R=260, n=16, slot='clothA', W=70):
        for i in range(n): k = i / n; s.blade((x, y, z), i * 2.399, R * (.75 + .35 * k), W * (1 - .25 * k), 28 + 52 * k, 34 - 20 * k, slot)

    def bush(s, x, y, z, R, H, n=60, slot='clothA', W=34, L=130):
        """Touffe : feuilles semées sur un ellipsoïde, tournées vers l'extérieur."""
        for i in range(n):
            v = 1 - (i + .5) / n * 1.25; a = i * 2.399; q = math.sqrt(max(0, 1 - v * v)); r = .72 + .28 * float(s.rng.random()); p = (x + R * q * math.sin(a) * r, y + H * .45 + H * .5 * v * r, z + R * q * math.cos(a) * r)
            s.blade(p, a + float(s.rng.uniform(-.5, .5)), L * float(s.rng.uniform(.7, 1.2)), W, 20 + 55 * v + float(s.rng.uniform(-20, 20)), 45, slot, 2)


MODELS = {}


def model(name, tris=5000, **info):
    def reg(f): MODELS[name] = (f, tris, info); return f
    return reg
