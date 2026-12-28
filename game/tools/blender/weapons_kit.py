"""Établi des armes de la vue subjective : pièces biseautées, visserie, organes communs, mains figées.

Tout se donne en millimètres dans le repère du jeu : x à droite du tireur, y haut, z vers la cible.
Volumes réservés aux mains (voir weapons_hands.py) : poignée |x| ≤ 15 ; carcasse |x| ≤ 14,5 entre y −26 et −6 du côté de l'index ;
pontet au-dessus de y −42 ; garde-main |x| ≤ 21, dessous à y −8 (lourdes : 28 et −12).
"""
import math, os
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
from kit import mat

HERE = os.path.dirname(os.path.abspath(__file__))
G = lambda p: (p[0], -p[2], p[1])          # jeu → Blender
rad = math.radians


def volume(me):
    bm = bmesh.new(); bm.from_mesh(me); v = bm.calc_volume(); bm.free(); P = [v_.co for v_ in me.vertices] or [Vector()]
    return abs(v), [max(p[i] for p in P) - min(p[i] for p in P) for i in range(3)]


def wrong(ob):
    """Aire (mm²) dont la normale lissée s'écarte de la face : trahit un biseau replié."""
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); me.calc_loop_triangles(); cn = me.corner_normals; a = sum(t.area / 3 for t in me.loop_triangles for i in t.loops if cn[i].vector.dot(t.normal) < .6); e.to_mesh_clear(); return a


def fillet(pts, n=3, d=0):
    """Polygone (a, b[, rayon]) ; un rayon remplace le coin par un arc.
    d : rentre le contour de d en gardant le même nombre de points."""
    if d:
        q = inset([p[:2] for p in pts], d); ks = [(n if p[2] < 8 else n + 2) if len(p) > 2 and p[2] else 0 for p in pts]; ar = sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts)))
        def turn(i): a, b, c = pts[i - 1], pts[i], pts[(i + 1) % len(pts)]; return ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) * ar > 0
        return fillet([(*q[i], max(.35, p[2] + (-d if turn(i) else d)), ks[i]) if len(p) > 2 and p[2] else q[i] for i, p in enumerate(pts)], n)
    out = []; m = len(pts)
    for i, p in enumerate(pts):
        r = p[2] if len(p) > 2 else 0; c = Vector(p[:2])
        if not r: out.append(tuple(c)); continue
        a, b = Vector(pts[i - 1][:2]) - c, Vector(pts[(i + 1) % m][:2]) - c; la, lb = a.length, b.length; a /= la; b /= lb
        h = max(1e-4, math.acos(max(-1, min(1, a.dot(b)))) / 2); t = min(r / math.tan(h), la * .49, lb * .49)
        k = max(2, p[3] if len(p) > 3 else n if r < 8 else n + 2)
        for j in range(k + 1):
            u = j / k; out.append(tuple((1 - u) ** 2 * (c + a * t) + 2 * u * (1 - u) * c + u * u * (c + b * t)))
    return out


def inset(pts, d):
    n = len(pts); ar = sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(n)); s = 1 if ar > 0 else -1; out = []
    for i in range(n):
        p, a, b = Vector(pts[i]), Vector(pts[i - 1]), Vector(pts[(i + 1) % n]); u, v = (p - a).normalized(), (b - p).normalized()
        n1, n2 = Vector((-u.y, u.x)) * s, Vector((-v.y, v.x)) * s; m = n1 + n2; l = max(m.dot(n1), .35); out.append(tuple(p + m / l * d))
    return out


class Arm:
    """Une arme en cours de montage : liste d'objets Blender en mm."""
    q = 1.  # finesse des pièces tournées, baissée pour les armes à bobines
    def __init__(s):
        s.obs = []; s.info = {}

    # -------------------------------------------------------- volumes
    def _ob(s, slot, V, F):
        bm = bmesh.new(); vs = [bm.verts.new(G(v)) for v in V]
        for f in F:
            f = [i for k, i in enumerate(f) if i != f[k - 1]]
            if len(f) > 2:
                try: bm.faces.new([vs[i] for i in f])
                except ValueError: pass
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new(slot); bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new(slot, me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat(slot)); return ob

    def _fin(s, ob, bev, seg=2, cuts=None, ang=28):
        """Coupe, lisse et biseaute ; garde le calcul booléen dont les normales sont les plus saines."""
        def finish(o, w):
            for p in o.data.polygons: p.use_smooth = True
            o.modifiers.clear()
            if w: m = o.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = rad(ang); m.harden_normals = True; m.use_clamp_overlap = True; m.miter_outer = 'MITER_SHARP'
        if not cuts: finish(ob, bev); s.obs.append(ob); return ob
        c = s._join(cuts); src = ob.data; v0, e0 = volume(src); best = None
        for solver, own in (('EXACT', False), ('EXACT', True), ('MANIFOLD', False)):
            ob.data = src; ob.modifiers.clear(); m = ob.modifiers.new('c', 'BOOLEAN'); m.object = c; m.operation = 'DIFFERENCE'; m.solver = solver
            if own: m.use_self = True
            dg = bpy.context.evaluated_depsgraph_get(); cut = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); v1, e1 = volume(cut)
            if not (v0 * .15 < v1 < v0 * .99995 and max(abs(p - q) for p, q in zip(e0, e1)) < max(4, .15 * max(e0))): continue
            bm = bmesh.new(); bm.from_mesh(cut); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.01); bm.to_mesh(cut); bm.free()
            for p in cut.polygons: p.material_index = 0
            for w in (bev, bev * .5):
                ob.data = cut; finish(ob, w); bad = wrong(ob)
                if best is None or bad < best[0] - 1: best = (bad, cut, w, solver)
                if bad < 30: break
            if best[0] < 30: break
        bpy.data.objects.remove(c)
        if best is None: print('  COUPE PERDUE', src.materials[0].name, round(v0)); ob.data = src; finish(ob, bev)
        else:
            ob.data = best[1]; finish(ob, best[2])
            if best[0] >= 60: print('  NORMALES', src.materials[0].name, round(best[0]), best[3], [round(x) for x in ob.bound_box[0]])
        s.obs.append(ob); return ob

    def _join(s, obs):
        if len(obs) == 1: return obs[0]
        m = Matrix(); bm = bmesh.new()
        for o in obs:
            bm.from_mesh(o.data)
        me = bpy.data.meshes.new('j'); bm.to_mesh(me); bm.free()
        for o in obs: bpy.data.objects.remove(o)
        ob = bpy.data.objects.new('j', me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat('dark')); return ob

    # formes brutes (pour coupes) : rendent un objet sans finition
    def r_ext(s, pts, hw, x=0, ch=None, slot='dark', n=3):
        p = fillet(pts, n); m = len(p); hl, hr = (hw if isinstance(hw, tuple) else (hw, hw))
        if ch:
            d, cx = ch; q = fillet(pts, n, d); L = [(q, x - hl), (p, x - hl + cx), (p, x + hr - cx), (q, x + hr)]
        else: L = [(p, x - hl), (p, x + hr)]
        V = [(xx, y, z) for pp, xx in L for z, y in pp]; F = [tuple(range(m)), tuple(range((len(L) - 1) * m, len(L) * m))[::-1]]
        F += [(k * m + i, k * m + (i + 1) % m, k * m + m + (i + 1) % m, k * m + m + i) for k in range(len(L) - 1) for i in range(m)]; return s._ob(slot, V, F)

    def r_loft(s, st, slot='dark', arc=1, sy=None):
        """Sections le long de z : (z, y, demi-largeur, demi-hauteur, chanfrein[, x])."""
        V, F = [], []; m = None
        for q in st:
            z, y, w, h, c = q[:5]; x = q[5] if len(q) > 5 else 0; c = min(c, w * .98, h * .98); ring = []
            for cx, cy, a0 in ((w - c, h - c, 0), (-w + c, h - c, 90), (-w + c, -h + c, 180), (w - c, -h + c, 270)):
                for j in range(arc + 1):
                    a = rad(a0 + 90 * j / arc); ring.append((x + cx + c * math.cos(a), y + cy + c * math.sin(a), z))
            m = len(ring); V += ring
        k = len(st); F = [tuple(range(m)), tuple(range((k - 1) * m, k * m))] + [(i * m + j, i * m + (j + 1) % m, i * m + m + (j + 1) % m, i * m + m + j) for i in range(k - 1) for j in range(m)]
        return s._ob(slot, V, F)

    def r_lathe(s, prof, c=(0, 0, 0), ax='z', n=24, slot='dark', bore=False, ph=0.):
        """Profil (position, rayon) tourné autour de l'axe ; bore : profil fermé sur lui-même (tube)."""
        if 14 < n <= 40: n = max(14, 2 * round(n * s.q / 2))
        V, F, idx = [], [], []
        def put(t, a, b): return {'z': (c[0] + a, c[1] + b, c[2] + t), 'x': (c[0] + t, c[1] + a, c[2] + b), 'y': (c[0] + a, c[1] + t, c[2] + b)}[ax]
        for t, r in prof:
            if r < 1e-4: idx.append([len(V)] * n); V.append(put(t, 0, 0))
            else: idx.append(list(range(len(V), len(V) + n))); V += [put(t, r * math.cos(ph + k * math.tau / n), r * math.sin(ph + k * math.tau / n)) for k in range(n)]
        R = len(idx)
        for i in range(R if bore else R - 1):
            a, b = idx[i], idx[(i + 1) % R]
            for k in range(n):
                f = [a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]]; f = [v for j, v in enumerate(f) if v not in f[:j]]
                if len(f) > 2: F.append(tuple(f))
        if not bore:
            for e in (0, -1):
                if len(set(idx[e])) == n: F.append(tuple(idx[e]))
        return s._ob(slot, V, F)

    def r_box(s, c, h, slot='dark', rot=None):
        V = [(x * h[0], y * h[1], z * h[2]) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        if rot:
            a, g = rot; M = Matrix.Rotation(rad(g), 3, a.upper()); V = [tuple(M @ Vector(v)) for v in V]
        return s._ob(slot, [tuple(p + q for p, q in zip(v, c)) for v in V], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])

    def slotc(s, z, y, l, h, hw=60, x=0, lean=0):
        """Coupe oblongue traversant en x."""
        r = h; k = 3; p = [(l - r + r * math.cos(rad(a)), r * math.sin(rad(a))) for a in np.linspace(-90, 90, k + 1)] + [(-l + r + r * math.cos(rad(a)), r * math.sin(rad(a))) for a in np.linspace(90, 270, k + 1)] if l > r * 1.02 else [(r * math.cos(t), r * math.sin(t)) for t in np.arange(12) * math.tau / 12]
        c_, s_ = math.cos(rad(lean)), math.sin(rad(lean)); return s.r_ext([(z + a * c_ - b * s_, y + a * s_ + b * c_) for a, b in p], hw, x)

    def para(s, z, y, l, h, sl=0, hw=60, x=0, r=1.):
        """Coupe en parallélogramme incliné (sl : décalage du haut)."""
        return s.r_ext([(z - l - sl, y - h, r), (z + l - sl, y - h, r), (z + l + sl, y + h, r), (z - l + sl, y + h, r)], hw, x, n=2)

    # formes finies
    def ext(s, slot, pts, hw, x=0, bev=.6, seg=2, ch=None, cuts=None, n=3): return s._fin(s.r_ext(pts, hw, x, ch, slot, n), bev, seg, cuts)
    def loft(s, slot, st, bev=.6, seg=2, cuts=None, arc=1, ang=28): return s._fin(s.r_loft(st, slot, arc), bev, seg, cuts, ang)
    def lathe(s, slot, prof, c=(0, 0, 0), ax='z', n=24, bev=.4, seg=1, cuts=None, bore=False, ph=0., ang=28): return s._fin(s.r_lathe(prof, c, ax, n, slot, bore, ph), bev, seg, cuts, max(ang, 360 / n + 3))
    def box(s, slot, c, h, bev=.5, seg=1, rot=None, cuts=None): return s._fin(s.r_box(c, h, slot, rot), bev, seg, cuts)
    def both(s, f):
        for e in (1, -1): f(e)

    def tube(s, slot, pts, r, n=8, step=5., ends=True):
        """Câble lissé passant par des points ; r nombre ou fonction de 0 à 1."""
        P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; C = []
        for i in range(1, len(P) - 2):
            a, b, c, d = P[i - 1:i + 3]; m = max(1, int((c - b).length / step))
            for j in range(m): t = j / m; C.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        C.append(P[-2]); V, F = [], []; u = None; rf = r if callable(r) else (lambda t: r)
        for i, c in enumerate(C):
            t = (C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]).normalized()
            if u is None: u = t.orthogonal().normalized()
            u = (u - t * u.dot(t)).normalized(); w = t.cross(u); q = rf(i / (len(C) - 1)); V += [tuple(c + (u * math.cos(k * math.tau / n) + w * math.sin(k * math.tau / n)) * q) for k in range(n)]
        F = [(i * n + k, i * n + (k + 1) % n, i * n + n + (k + 1) % n, i * n + n + k) for i in range(len(C) - 1) for k in range(n)]
        if ends: F += [tuple(range(n)), tuple(range(len(V) - n, len(V)))]
        return s._fin(s._ob(slot, V, F), 0)

    def coil(s, slot, z0, z1, r, turns, w=1.6, c=(0, 0), n=6, k=14):
        """Bobinage hélicoïdal autour de l'axe z."""
        m = int(turns * k); s.tube(slot, [(c[0] + r * math.cos(i * math.tau / k), c[1] + r * math.sin(i * math.tau / k), z0 + (z1 - z0) * i / m) for i in range(m + 1)], w, n, 1e3)

    def torus(s, slot, c, R, r, ax='z', n=22, k=6, sq=1.):
        prof = [(r * sq * math.sin(a), R + r * math.cos(a)) for a in np.arange(k) * math.tau / k]; return s.lathe(slot, prof, c, ax, n, 0, bore=True)

    # -------------------------------------------------------- visserie et détails
    def screw(s, x, y, z, r=2.1, ax='x', slot='metal', d=1, h=.9):
        """Vis à six pans creux affleurante ; d : sens de la tête."""
        c = (x, y, z); n = 12; hexa = r * .52
        s._fin(s.r_lathe([(-1 * d, r), (h * .55 * d, r), (h * d, r * .80), (h * d, hexa), (h * .1 * d, hexa * .92), (h * .1 * d, 0)], c, ax, n, slot), 0)
        ob = s.obs[-1]; ob.data.set_sharp_from_angle(angle=rad(38))

    def screws(s, pts, x, r=2.1, slot='metal', sym=True):
        for z, y in pts:
            for e in ((1, -1) if sym else (1 if x > 0 else -1,)): s.screw(e * abs(x), y, z, r, 'x', slot, e)

    def pin(s, x, y, z, r=2.4, slot='metal'):
        for e in (1, -1): s.lathe(slot, [(-2 * e, r), (.7 * e, r), (.7 * e, r * .45), (.25 * e, r * .3), (.25 * e, 0)], (e * x, y, z), 'x', 14, .25)

    def rail(s, z0, z1, y, w=9.6, slot='dark', pitch=10., x=0):
        """Rail supérieur crénelé, en queue d'aronde."""
        s._fin(s.r_ext([(z0, y - 3), (z1, y - 3), (z1, y + 1.3), (z0, y + 1.3)], w * .74, x, slot=slot), .4, 1); n = int((z1 - z0 - 5) / pitch)
        off = (z1 - z0 - n * pitch) / 2; obs = []
        for i in range(n):
            a = z0 + off + i * pitch + 2.4; b = a + pitch - 4.8; V = []
            for zz in (a, b): V += [(x - w * .76, y, zz), (x - w, y + 1.8, zz), (x - w, y + 2.7, zz), (x - w * .8, y + 4.2, zz), (x + w * .8, y + 4.2, zz), (x + w, y + 2.7, zz), (x + w, y + 1.8, zz), (x + w * .76, y, zz)]
            obs.append(s._ob(slot, V, [tuple(range(8)), tuple(range(8, 16))] + [(k, (k + 1) % 8, 8 + (k + 1) % 8, 8 + k) for k in range(8)]))
        j = s._join(obs); j.data.materials.clear(); j.data.materials.append(mat(slot)); s._fin(j, .32, 1)

    def plate(s, slot, pts, x, t=1.2, bev=.45, cuts=None, seg=2, sym=False, r=0, n=2):
        """Plaque rapportée sur un flanc : épaisseur t au-delà de x."""
        for e in ((1, -1) if sym else (1 if x > 0 else -1,)):
            a = abs(x); s.ext(slot, pts, ((a + t if e < 0 else -a + 2), (a + t if e > 0 else -a + 2)), 0, bev, seg, None, cuts() if cuts else None, n)

    def led(s, z0, z1, y, x, h=1.1, slot='neon', sym=True, sl=0):
        """Filet lumineux enchâssé dans son cadre sombre."""
        for e in ((1, -1) if sym else (1 if x > 0 else -1,)):
            a = abs(x); s.ext('dark', [(z0 - 2 - sl, y - h - 1.3), (z1 + 2 - sl, y - h - 1.3), (z1 + 2 + sl, y + h + 1.3), (z0 - 2 + sl, y + h + 1.3)], ((a + .5, -a + 1) if e < 0 else (-a + 1, a + .5)), 0, .3, 1)
            s.ext(slot, [(z0 - sl * .6, y - h), (z1 - sl * .6, y - h), (z1 + sl * .6, y + h), (z0 + sl * .6, y + h)], ((a + .85, -a + 1) if e < 0 else (-a + 1, a + .85)), 0, .25, 1)

    def mark(s, slot, shapes, x, sym=False):
        """Marquage abstrait : fines pastilles de 0,12 mm, polygones (z, y)."""
        for e in ((1, -1) if sym else (1 if x > 0 else -1,)):
            for p in shapes: s._fin(s._ob(slot, [(e * (abs(x) + .14), y, z) for z, y in p] + [(e * (abs(x) - .4), y, z) for z, y in p], [tuple(range(len(p))), tuple(range(len(p), 2 * len(p)))] + [(i, (i + 1) % len(p), len(p) + (i + 1) % len(p), len(p) + i) for i in range(len(p))]), 0); s.obs[-1].data.set_sharp_from_angle(angle=.5)

    def code(s, slot, z, y, x, k=1., seed=1, sym=False, n=7):
        """Suite de barres façon code d'atelier (aucun texte)."""
        rng = np.random.default_rng(seed); q = z; sh = []
        for _ in range(n): w = float(rng.choice([.6, 1.1, 1.8])) * k; h = float(rng.choice([2.2, 2.2, 1.3])) * k; sh.append([(q, y - h), (q + w, y - h), (q + w, y + h), (q, y + h)]); q += w + .8 * k
        s.mark(slot, sh, x, sym)

    def chevrons(s, slot, z, y, x, n=3, k=1., sym=False):
        s.mark(slot, [[(z + i * 4 * k, y - 2.4 * k), (z + i * 4 * k + 1.6 * k, y - 2.4 * k), (z + i * 4 * k + 3.2 * k, y), (z + i * 4 * k + 1.6 * k, y + 2.4 * k), (z + i * 4 * k, y + 2.4 * k), (z + i * 4 * k + 1.6 * k, y)] for i in range(n)], x, sym)

    def ribs(s, slot, z0, z1, n, y, h, x, t=.9, sl=0, sym=True, bev=.3):
        """Stries de prise en relief sur les flancs."""
        w = (z1 - z0) / n
        for i in range(n):
            z = z0 + w * (i + .5)
            for e in ((1, -1) if sym else (1 if x > 0 else -1,)):
                a = abs(x); s.ext(slot, [(z - w * .27 - sl, y - h), (z + w * .27 - sl, y - h), (z + w * .27 + sl, y + h), (z - w * .27 + sl, y + h)], ((a + t, -a + 1.5) if e < 0 else (-a + 1.5, a + t)), 0, bev, 1)

    # -------------------------------------------------------- organes
    def grip(s, slot='dark', panel='trim', style=0, base='trim'):
        """Poignée : noyau galbé, joues striées, talon. Reste dans le volume tenu par la main."""
        A0, L = Vector((0, -10, -50.5)), 112; up = Vector((0, math.cos(.22), math.sin(.22))); fw = Vector((0, -math.sin(.22), math.cos(.22))); V = []; m = 16; st = np.linspace(0, 1, 11)
        for t in st:
            wob = .8 * math.cos(t * 4 * math.pi) * (t > .15) * (style != 1); w = 13.2 + .9 * math.sin(t * math.pi); d = 19.6 + 1.6 * abs(2 * t - 1) ** 3 - wob * .5; o = A0 - up * (t * L) + fw * (wob * .6 - (3.5 * (1 - t / .12) if t < .12 else 0))
            for k in range(m):
                a = k * math.tau / m; c, q = math.cos(a), math.sin(a); e = .62; p = o + Vector((1, 0, 0)) * w * math.copysign(abs(c) ** e, c) + fw * d * math.copysign(abs(q) ** e, q); V.append(tuple(p))
        n = len(st); F = [tuple(range(m)), tuple(range((n - 1) * m, n * m))] + [(i * m + k, i * m + (k + 1) % m, i * m + m + (k + 1) % m, i * m + m + k) for i in range(n - 1) for k in range(m)]
        s._fin(s._ob(slot, V, F), 1.2, 2, ang=45); s.tang()
        P = lambda a, b: (float((A0 - up * a + fw * b).z), float((A0 - up * a + fw * b).y))
        for e in (1, -1): s.ext(panel, [P(20, -13) + (4,), P(20, 11) + (4,), P(92, 12) + (4,), P(92, -14) + (4,)], (14.4 if e < 0 else -11, 14.4 if e > 0 else -11), 0, .5, 1)
        for i in range(9):
            a = 58 + i * 4.2; s.ext(panel, [P(a, -11), P(a, 9), P(a + 2, 9), P(a + 2, -11)], 14.95, 0, .3, 1)
        s.ext(base, [P(107, -21.5), P(107, 21) + (1.5,), P(114, 22) + (2,), P(116.5, -22) + (3,)], 14.2, 0, .8, 2, (1.2, 1.5)); q = P(111, 0); s.screws([q], 14.2, 1.9)

    def tang(s, slot='trim', back=-80, hw=13.6):
        """Queue de carcasse : raccorde la poignée au boîtier au-dessus de la main."""
        s.ext(slot, [(back, -3), (-24, -3), (-26, -19, 3), (-60, -17.5, 6), (back + 2, -7, 4)], hw, 0, 1., 2, (1.6, 2.4))

    def pframe(s, slot, z1, hw=12.4, y1=1.8, led=None, lug=True):
        """Carcasse de pistolet complète : poutre basse, queue de castor, poignée, pontet, axes."""
        s.ext(slot, [(-70, -9, 3), (-62, -16), (-30, -16), (40, -16), (z1 - 34, -15), (z1, -11, 3), (z1 + 1, y1), (-78, y1), (-79, -3, 2)], hw, 0, .7, 2, (1.2, 1.6), [s.slotc(z1 - 16, -4, 8, 1.5)] if lug else None)
        s.ext(slot, [(-79, 1), (-60, 1), (-62, -8, 4), (-84, -10, 3), (-88, -4, 3)], 9.5, 0, 1, 2); s.pin(hw, -11.5, .5, 2.2); s.pin(hw, -10, -44, 2.0)
        if led: s.led(-34, 24, -4.6, hw, .8, led)

    def cell(s, z0, z1, y, r, x=0, glow='neon', slot='trim', ax='z', win=3):
        """Cellule d'énergie : fût à fenêtres lumineuses et bagues serties."""
        l = z1 - z0; c = (x, y, z0) if ax == 'z' else (x, z0, y); s.lathe(slot, [(0, 0), (0, r * .7), (2, r), (l * .22, r), (l * .22, r * .9), (l * .78, r * .9), (l * .78, r), (l - 2, r), (l, r * .7), (l, 0)], c, ax, 24, .5)
        s.lathe(glow, [(l * .24, r * .5), (l * .24, r * .93), (l * .76, r * .93), (l * .76, r * .5)], c, ax, 24, .2, 1, None, True)
        for k in range(8):
            a = k * math.tau / 8; p = (r * .95 * math.cos(a), r * .95 * math.sin(a)); s.box(slot, (x + p[0], y + p[1], z0 + l / 2) if ax == 'z' else (x + p[0], z0 + l / 2, y + p[1]), (1.3, 1.3, l * .3) if ax == 'z' else (1.3, l * .3, 1.3), .4)
        for i in range(win): t = l * (.24 + .52 * (i + 1) / (win + 1)); s.torus('metal', (c[0], c[1], c[2] + t) if ax == 'z' else (c[0], c[1] + t, c[2]), r * .97, .8, ax, 24, 6)

    def rings(s, slot, z0, z1, n, y, R, r, x=0, sq=1., k=6):
        for i in range(n): s.torus(slot, (x, y, z0 + (z1 - z0) * i / max(1, n - 1)), R, r, 'z', 24, k, sq)

    def pad(s, z, y0, y1, hw=14.6, slot='dark', n=8, t=9):
        """Talon de crosse strié."""
        s.ext(slot, [(z + t, y0 + 1), (z + 1, y0, 3), (z - 1.5, (y0 + y1) / 2, 8), (z + 1, y1, 3), (z + t, y1 - 1)], hw, 0, .9, 2, (1, 1.4)); h = (y1 - y0 - 12) / n
        for i in range(n): s.box(slot, (0, y0 + 6 + h * (i + .5), z - .2 - 1.4 * math.sin(math.pi * (i + .5) / n)), (hw * .8, h * .26, 1.6), .4)

    def stock(s, kind, slot='trim', z0=-104, y=20, z1=-288, acc='metal', cheek=True):
        """Crosses : tube (réglable), wire (fil replié), frame (cadre ajouré), slab (pleine), arc (galbée)."""
        L = z1 - z0
        if kind in ('tube', 'frame'):
            s.lathe('dark', [(0, 0), (0, 12), (-5, 12), (-5, 9.6), (L * .62, 9.6), (L * .62, 0)], (0, y + 2, z0 + 2), 'z', 24, .6); s.rings('dark', z0 - 12, z0 - 40, 4, y + 2, 9.7, 1.1)
        if kind == 'tube':
            s.ext(slot, [(z0 + L * .28, y + 15, 4), (z1 + 10, y + 13, 3), (z1 + 8, y - 60, 5), (z1 + 24, y - 60, 4), (z0 + L * .55, y - 16, 10), (z0 + L * .30, y - 13, 4)], 13.4, 0, 1, 2, (3, 3.6), [s.r_ext([(z1 + 24, y - 14, 4), (z0 + L * .60, y - 14, 4), (z1 + 24, y - 44, 4)], 40)] + [s.para(z0 + L * .42, y + 1, 14, 2.2, 2, 3, e * 14) for e in (1, -1)])
            s.ext(acc, [(z0 + L * .34, y - 12), (z0 + L * .46, y - 14), (z0 + L * .44, y - 20, 2), (z0 + L * .36, y - 17, 2)], 5, 0, .6, 2); s.pad(z1, y - 61, y + 15)
            if cheek: s.ext('dark', [(z0 + L * .36, y + 13), (z1 + 26, y + 12), (z1 + 32, y + 18, 4), (z0 + L * .42, y + 19, 4)], 10.5, 0, 1, 2, (2, 3))
            s.screws([(z1 + 17, y + 6), (z1 + 17, y - 52)], 13.4, 2.2)
        if kind == 'frame':
            s.ext(slot, [(z0 + L * .22, y + 14, 3), (z1 + 8, y + 14, 3), (z1 + 8, y - 58, 4), (z1 + 22, y - 58, 4), (z0 + L * .22, y - 12, 4)], 11.5, 0, 1, 2, (2, 2.6), [s.r_ext([(z0 + L * .30, y - 5, 3), (z1 + 22, y - 5, 3), (z1 + 22, y - 44, 4)], 40), s.slotc(z0 + L * .6, y + 5, 30, 2.6)])
            s.ext(acc, [(z0 + L * .45, y + 13), (z1 + 14, y + 13), (z1 + 18, y + 19, 3), (z0 + L * .5, y + 19, 3)], 8.5, 0, .8, 2, (1.5, 2)); s.pad(z1, y - 60, y + 16, 12.5); s.screws([(z0 + L * .26, y + 1), (z1 + 15, y - 50)], 11.5, 2.2)
        if kind == 'wire':
            for e in (1, -1): s.tube(acc, [(e * 13, y - 4, z0 + 12), (e * 13, y - 4, z0 + L * .4), (e * 13, y - 8, z0 + L * .8), (e * 12, y - 16, z1 + 14), (e * 9, y - 34, z1 + 8), (e * 3, y - 46, z1 + 7), (0, y - 46.5, z1 + 7)], 3.1, 10, 9)
            s.pad(z1 + 4, y - 56, y + 4, 13, n=6, t=8); s.box('trim', (0, y - 9, z0 + L * .72), (13, 3.4, 5), 1.2, 2); s.box('trim', (0, y - 4, z0 + 3), (16, 6.5, 9), 1.4, 2); s.screw(16, y - 4, z0 + 3, 3.6); s.screw(-16, y - 4, z0 + 3, 3.6, 'x', 'metal', -1)
        if kind == 'slab':
            s.ext(slot, [(z0 + 6, y + 14, 3), (z0 + L * .4, y + 13, 10), (z1 + 8, y + 16, 3), (z1 + 8, y - 52, 4), (z0 + L * .62, y - 44, 14), (z0 + L * .24, y - 8, 14), (z0 + 6, y - 12, 4)], 14.4, 0, 1.4, 2, (4.5, 5), [s.r_ext([(z1 + 34, y - 6, 5), (z0 + L * .58, y - 6, 5), (z1 + 34, y - 34, 6)], (7, 0), e * 15.5) for e in (1, -1)]); s.pad(z1, y - 53, y + 17); s.lathe(acc, [(0, 12.5), (-7, 12.5), (-7, 0), (0, 0)], (0, y + 1, z0 + 3), 'z', 24, .6); s.screws([(z0 + L * .12, y + 2)], 14.4, 2.6)

    def bipod(s, z, y, l=95, sp=36, slot='metal'):
        """Bipied replié vers l'avant."""
        s.box('dark', (0, y, z), (13, 6, 8), 1.2, 2); s.screw(13, y, z, 3.2); s.screw(-13, y, z, 3.2, 'x', 'metal', -1)
        for e in (1, -1):
            a = Vector((e * 10, y - 3, z)); b = Vector((e * sp * .5, y - 12, z + l)); s.tube(slot, [tuple(a), tuple(a.lerp(b, .55))], 4.2, 12, 60); s.tube('dark', [tuple(a.lerp(b, .5)), tuple(b)], 3.1, 12, 60); s.tube('dark', [tuple(a.lerp(b, .50)), tuple(a.lerp(b, .60))], 5.4, 12, 60); s.lathe('dark', [(0, 0), (0, 5), (3, 6), (9, 5.4), (11, 0)], tuple(b), 'z', 14, .6)

    def trigger(s, slot='trim', style=0, blade='metal'):
        """Pontet d'un seul tenant et détente."""
        o = [(-37, -8), (31, -8), (33, -20, 4), (27, -41, 7), (-12, -42, 6), (-36, -36, 4)] if style == 0 else [(-37, -8), (34, -8), (34, -26, 2), (24, -41.5, 3), (-20, -41.5, 3), (-37, -33, 2)]
        i = [(-31, -13, 2), (24, -13, 4), (27.5, -21, 4), (23, -37.5, 5), (-11, -38.5, 5), (-31, -33, 4)] if style == 0 else [(-31, -13, 2), (28, -13, 2), (28.5, -25, 2), (21.5, -37.5, 2.5), (-18.5, -37.5, 2.5), (-31, -31, 2)]
        s.ext(slot, o, 4.6, 0, .8, 2, (1.1, 1.3), [s.r_ext(i, 30)])
        s.ext(blade, [(-3, -10), (5, -10), (4.2, -20, 6), (6.5, -33, 1.2), (3.4, -34, 1), (-1, -22, 6)], 2.7, 0, .7, 2)
        s.lathe(blade, [(-3.6, 0), (-3.6, 2.6), (3.6, 2.6), (3.6, 0)], (0, -11.5, .5), 'x', 12, .4)

    def barrel(s, z0, z1, r, y, slot='metal', bore=None, flutes=0, x=0, n=24):
        """Tube lisse ou cannelé, âme sombre visible à la bouche."""
        b = bore or r * .55; l = z1 - z0
        if flutes:
            n = flutes * 8; ob = s.r_lathe([(0, r), (12, r), (17, r - .01), (l - 32, r - .01), (l - 24, r), (l, r), (l, b), (l - 14, b), (l - 14, 0), (0, 0)], (x, y, z0), 'z', n, slot)
            for v in ob.data.vertices:
                gx, gy, gz = v.co.x - x, v.co.z - y, -v.co.y - z0
                if 14 < gz < l - 28 and math.hypot(gx, gy) > r * .9: a = math.atan2(gy, gx); k = 1 - .19 * max(0, math.cos(a * flutes)) ** .5; v.co.x, v.co.z = x + gx * k, y + gy * k
            s._fin(ob, .5, 1, ang=50); s.obs[-1].data.set_sharp_from_angle(angle=.75)
        else: s.lathe(slot, [(0, r), (l, r), (l, b), (l - 14, b), (l - 14, 0), (0, 0)], (x, y, z0), 'z', n, .6, 2)
        s.lathe('dark', [(0, 0), (0, b * .98), (.4, b * .98), (.4, 0)], (x, y, z1 - 13.8), 'z', 12, 0)

    def brake(s, z, y, r, l=34, slot='dark', kind=0, x=0):
        """Bouche : 0 fendue, 1 à fenêtres latérales, 2 couronne, 3 cône."""
        b = r * .52; prof = [(0, r * .8), (3, r), (l - 3, r), (l, r * .86), (l, b), (0, b)] if kind != 3 else [(0, r * .6), (4, r * .62), (l * .7, r * 1.1), (l, r * 1.15), (l, r * .85), (l * .4, b), (0, b)]
        c = []
        if kind == 0: c = [s.para(z + l * (.28 + .24 * i), y, l * .055, r * .55, l * .05, r * 2, x) for i in range(3)] + [s.r_box((x, y + r, z + l * (.28 + .24 * i)), (r * .4, r * .5, l * .055)) for i in range(3)]
        if kind == 1: c = [s.para(z + l * .52, y, l * .27, r * .42, 1.5, r * 2, x)] + [s.r_box((x, y + r, z + l * .5), (r * .22, r * .6, l * .3))]
        if kind == 2: c = [s._rotbox((x, y, z + l), (r * 2, r * .17, l * .42), 60 * i) for i in range(3)]
        if kind == 3: c = [s._rotbox((x, y, z + l * .55), (r * 2, r * .14, l * .14), 60 * i) for i in range(3)]
        s.lathe(slot, prof, (x, y, z), 'z', 24, .5, 2, c, True); return z + l

    def _rotbox(s, c, h, a):
        M = Matrix.Rotation(rad(a), 3, 'Z'); V = [M @ Vector((x * h[0], y * h[1], z * h[2])) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        return s._ob('dark', [tuple(v + Vector(c)) for v in V], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])

    def can(s, z, y, r, l, slot='dark', kind=0, x=0):
        """Modérateur de bouche : corps annelé, tête vissée."""
        s.lathe(slot, [(0, r * .7), (2, r * .92), (12, r * .92), (12, r * .8), (15, r * .8), (15, r), (l - 16, r), (l - 16, r * .9), (l - 13, r * .9), (l - 13, r), (l - 2, r), (l, r * .88), (l, r * .36), (l - 10, r * .36), (l - 10, 0), (0, 0)], (x, y, z), 'z', 28, .5, 2)
        if kind == 0:
            for i in range(int((l - 40) / 9)): s.torus(slot, (x, y, z + 22 + i * 9), r + .05, .9, 'z', 28, 6)
        elif kind == 1:
            for k in range(6): a = rad(60 * k + 30); s._fin(s._bar((x + r * math.cos(a), y + r * math.sin(a), z + l * .48), 60 * k + 30, 1.1, 2.2, l * .30, slot), .4, 1)
        else:
            for k in range(3): a = rad(120 * k + 90); s._fin(s._bar((x + r * math.cos(a), y + r * math.sin(a), z + l * .48), 120 * k + 90, 1., 4.4, l * .33, 'trim'), .5, 1)
        s.lathe('metal', [(0, r * .55), (1.2, r * .55), (1.2, r * .38), (0, r * .38)], (x, y, z + l - .6), 'z', 20, .25, 1, None, True); return z + l

    def _bar(s, c, a, t, w, l, slot):
        M = Matrix.Rotation(rad(a), 3, 'Z'); V = [tuple(M @ Vector((x * t, y * w, z * l)) + Vector(c)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
        return s._ob(slot, V, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])

    def lens(s, c, r, d=1, slot='lens', bulge=.18, n=24):
        """Lentille bombée ; d : sens du regard."""
        s.lathe(slot, [(-.6 * d, r)] + [(d * r * bulge * math.cos(a), r * math.sin(a)) for a in (1.4, 1.0, .6, .25)] + [(d * r * bulge, 0)], c, 'z', n, 0)

    def holo(s, z, y, style=0, slot='dark', cy=88, reticle='neon'):
        """Viseur ouvert : on voit au travers, dans l'axe de l'œil en visée (y = 88 à 90)."""
        b = y + 4; w, h = ((17, 14.5), (15, 15), (20, 12))[style]
        s.ext(slot, [(z - 24, b), (z + 26, b), (z + 24, b + 7, 2), (z + 18, cy - h - 3, 4), (z - 16, cy - h - 3, 4), (z - 24, min(b + 9, cy - h - 6), 3)] if cy - h - b > 14 else [(z - 24, b), (z + 26, b), (z + 24, cy - h - 1), (z - 24, cy - h - 1)], 10.5, 0, .7, 2, (1.5, 2), [s.para(z + 1, (b + cy - h) / 2 + 1, 9, max(2, (cy - h - b) * .22), 1.5)] if cy - h - b > 14 else None)
        for e in (1, -1): s.box('metal', (e * 10.8, b + 4, z - 8), (1.4, 3, 5), .5); s.screw(e * 12, b + 4, z - 8, 2.2, 'x', 'dark', e)
        o = lambda q: [(-w - q, -h - q, 4), (w + q, -h - q, 4), (w + q, h * .55 + q, 5), (w * .62 + q * .6, h + q, 4), (-w * .62 - q * .6, h + q, 4), (-w - q, h * .55 + q, 5)] if style != 1 else [((w + q) * math.cos(a), (h + q) * math.sin(a)) for a in np.arange(24) * math.tau / 24]
        def ring(q0, q1, z0, z1, sl, bev=.5):
            a, c = fillet(o(q1), 3), fillet(o(q0), 3); m = len(a); V = [(x, cy + yy, zz) for p, zz in ((a, z0), (a, z1), (c, z1), (c, z0)) for x, yy in p]
            s._fin(s._ob(sl, V, [(k * m + i, k * m + (i + 1) % m, ((k + 1) % 4) * m + (i + 1) % m, ((k + 1) % 4) * m + i) for k in range(4) for i in range(m)]), bev, 2, ang=35)
        ring(0, 3.2, z - 6, z + 18, slot); ring(-1.0, 1.0, z + 8, z + 10, 'lens', .3); ring(1.5, 4.0, z + 12, z + 16, 'trim'); ring(1.6, 3.9, z - 4.5, z - 2, 'trim')
        s.ext(slot, [(z - 24, cy - h - 4), (z + 12, cy - h - 4), (z + 10, cy - h + .2, 2), (z - 22, cy - h - .4, 2)], 7.5, 0, .5, 1); s.lathe(reticle, [(0, 0), (0, 1.3), (.6, 1.0), (.6, 0)], (0, cy - h - .2, z - 14), 'y', 10, 0)
        s.box('trim', (-w - 3.6, cy - 2, z + 4), (1.3, 4.5, 6), .5); s.box('metal', (-w - 5.1, cy - .2, z + 1.5), (.6, 1.4, 1.6), .3); s.box('metal', (-w - 5.1, cy - .2, z + 6.5), (.6, 1.4, 1.6), .3)
        # réticule fin, seul élément au centre de la fenêtre
        for a in range(3): t = rad(90 + 120 * a); s._fin(s._bar((3.4 * math.cos(t), cy + 3.4 * math.sin(t), z + 9), 90 + 120 * a, 1.2, .22, .12, reticle), 0)

    def scope(s, z, y, l=170, r=15, obj=21, slot='dark', cy=None, tur='trim', style=0):
        """Lunette longue : tube, tambours moletés, colliers, lentilles bombées."""
        c = cy or y + 34; a, b = z - l / 2, z + l / 2; s.info['scope'] = 1
        s._scopebody(slot, a, l, r, obj, c)
        for i in range(12): t = rad(30 * i); s._fin(s._bar((r * 1.25 * math.cos(t), c + r * 1.25 * math.sin(t), a + 13), 30 * i, .8, 1.3, 7.5, 'trim'), .3, 1)
        s.lens((0, c, a + 5), r * 1.02, -1); s.lens((0, c, b - 8.5), obj - 3, 1)
        s.torus('neon' if style else 'metal', (0, c, b - 7), obj - 2.9, .45, 'z', 32, 6)
        for ax, d in (('y', 1), ('x', -1)):
            p = (0, c + r * .8, z) if ax == 'y' else (-r * .8, c, z); s.lathe(tur, [(0, 8), (r * .35 * d, 8), (r * .35 * d, 6.6), (r * .5 * d, 6.6), (r * .5 * d, 8.6), (r * 1.05 * d, 8.6), (r * 1.12 * d, 7.6), (r * 1.12 * d, 0), (0, 0)], p, ax, 24, .35)
            for i in range(12):
                t = i * math.tau / 12; q = 8.7; u, v = q * math.cos(t), q * math.sin(t); m = r * .77 * d; s.box(tur, (p[0] + u, p[1] + m, p[2] + v) if ax == 'y' else (p[0] + m, p[1] + u, p[2] + v), (.7, r * .24, .7) if ax == 'y' else (r * .24, .7, .7), .25)
        for zz in (z - l * .20, z + l * .19):
            s.torus('trim', (0, c, zz), r * .94 + 1.6, 2.2, 'z', 28, 8, 3.2); s.ext('trim', [(zz - 8, y + 3), (zz + 8, y + 3), (zz + 6.5, c - r * .9), (zz - 6.5, c - r * .9)], 8.5, 0, .7, 2, (.8, 1.2))
            for e in (1, -1): s.box('trim', (e * (r * .94 + 3.5), c, zz), (2.6, 3.2, 6.5), .6); s.screw(e * (r * .94 + 3.5), c + 3, zz - 3, 1.5, 'y'); s.screw(e * (r * .94 + 3.5), c + 3, zz + 3, 1.5, 'y'); s.screw(e * 8.3, y + 8, zz, 2.4, 'x', 'metal', e)

    def _scopebody(s, slot, a, l, r, obj, c):
        R = r * 1.24; p = [(5, R - 3), (0, R - 2.4), (0, R - .6), (2, R), (26, R), (30, r * 1.08), (34, r * .94), (l * .40, r * .94), (l * .40 + 2, r * 1.05), (l * .60 - 2, r * 1.05), (l * .60, r * .94), (l - 62, r * .94), (l - 44, obj), (l - 1, obj), (l, obj - .7), (l, obj - 2.2), (l - 9, obj - 2.8)]
        s.lathe(slot, p, (0, c, a), 'z', 32, .5, 1)

    def irons(s, zr, zf, y, slot='dark', dot='neon', h=8):
        """Hausse et guidon bas, repères lumineux."""
        s.ext(slot, [(zr - 7, y - 1), (zr + 7, y - 1), (zr + 5, y + h * .5, 1), (zr - 5, y + h, 1), (zr - 7, y + h, 1)], 9, 0, .5, 2, (.6, 1), [s.r_box((0, y + h, zr), (2.2, h * .55, 20))])
        s.ext(slot, [(zf - 7, y - 1), (zf + 6, y - 1), (zf + 3, y + h, 1), (zf - 1, y + h, 1)], 2.2, 0, .5, 1)
        for x, z, yy in ((-5, zr - 7.1, y + h * .62), (5, zr - 7.1, y + h * .62)): s.box(dot, (x, yy, z), (.9, .9, .4), .2)
        s.box(dot, (0, y + h * .72, zf - 2.3), (.9, .9, .5), .2, rot=('x', -20))

    def mag(s, z, top, l, d=15, w=10.5, lean=0, curve=0, slot='trim', ribs=5, base='dark', window=None):
        """Chargeur nervuré : corps galbé, stries en creux, semelle, fenêtre de niveau."""
        n = 9; P = lambda t, b: (z + b * d + math.sin(rad(lean)) * -t * l + curve * t * t, top - t * l)
        o = [P(t, -1) for t in np.linspace(0, 1, n)] + [P(t, 1) for t in np.linspace(1, 0, n)]; o[0] += (0,); s.ext(slot, o, w, 0, .7, 2, (1.4, 1.8), None)
        for i in range(ribs):
            t = .34 + .52 * i / max(1, ribs - 1); a, b, c_, e = P(t, -.72), P(t, .74), P(t + 2.6 / l, .74), P(t + 2.6 / l, -.72); s.ext(slot, [a, b, c_, e], w + .85, 0, .35, 1)
        a, b = P(1, -1.12), P(1, 1.16); s.ext(base, [a, b + (1,), (b[0] + .5, b[1] - 7, 2), (a[0] - .5, a[1] - 8, 2.5)], w + 1.2, 0, .7, 2, (1, 1.2)); s.screw(0, a[1] - 7.6, (a[0] + b[0]) / 2, 2.2, 'y', 'metal', -1)
        if window:
            p = [P(.36, .30), P(.36, .52), P(.84, .52), P(.84, .30)]; s.ext(window, p, w + .5, 0, .25, 1)

    def hands(s, right='grip', left=None, dz=0.):
        Z = np.load(os.path.join(HERE, 'weapons_hands.npz'))
        for key, off in ((right, 0.), (left, dz)):
            if not key: continue
            for n in Z.files:
                if not (n.startswith(key + '/') and n.endswith('/v')): continue
                slot = n.split('/')[2]; V = Z[n].astype(float) / 64; V[:, 2] += off; me = bpy.data.meshes.new('h'); me.from_pydata([G(v) for v in V.tolist()], [], [tuple(int(i) for i in f) for f in Z[n[:-1] + 'f']]); me.materials.append(mat(slot))
                ob = bpy.data.objects.new('main_' + slot, me); bpy.context.scene.collection.objects.link(ob)
                for p in me.polygons: p.use_smooth = True
                if slot not in ('leather', 'clothA', 'clothB'): me.set_sharp_from_angle(angle=.7)
                s.obs.append(ob)

    def _lighten(s, goal=40000):
        """Tient le budget : biseaux à un segment, des plus petites pièces aux plus grandes."""
        def count(ob): e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); return sum(len(p.vertices) - 2 for p in e.data.polygons)
        n = {ob: count(ob) for ob in s.obs}; t = sum(n.values())
        for ob in sorted(s.obs, key=lambda o: max(o.dimensions)):
            if t <= goal: break
            m = next((m for m in ob.modifiers if m.type == 'BEVEL' and m.segments > 1), None)
            if m: m.segments = 1; k = count(ob); t += k - n[ob]; n[ob] = k
        for ob in sorted(s.obs, key=lambda o: max(o.dimensions)):
            if t <= goal or max(ob.dimensions) > 48: break
            m = next((m for m in ob.modifiers if m.type == 'BEVEL'), None)
            if m and (n[ob] > 60 if max(ob.dimensions) <= 9 else n[ob] > 400): ob.modifiers.remove(m); ob.data.set_sharp_from_angle(angle=.6); k = count(ob); t += k - n[ob]; n[ob] = k

    def done(s):
        """Fige tout et passe en mètres ; rend (objets, triangles)."""
        s._lighten(); dg = bpy.context.evaluated_depsgraph_get(); t = 0
        for ob in s.obs:
            me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); ob.modifiers.clear(); ob.data = me; ob.scale = (.001,) * 3; t += sum(len(p.vertices) - 2 for p in me.polygons)
        bpy.context.view_layer.update(); return s.obs, t
