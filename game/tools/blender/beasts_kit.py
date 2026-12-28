"""Établi des robots, animaux, tramway et petits objets : os par pièce, repères orientés, volumes organiques, pelage et plumes.

Millimètres, repère du jeu (x côté, y haut, z avant). Prolonge l'établi des armes (weapons_kit.Arm).
"""
import math
import bpy, bmesh
import numpy as np
from contextlib import contextmanager
from mathutils import Matrix, Vector
import weapons_kit as WK
from weapons_kit import Arm, G, fillet, rad
from kit import mat

GM = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
tau = math.tau


def _wrong(ob):
    """Part de surface aux normales fautives, ramenée au seuil de l'établi des armes (30 = 0,3 %)."""
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); me.calc_loop_triangles(); cn = me.corner_normals; a = b = 0
    for t in me.loop_triangles:
        b += t.area; a += sum(t.area / 3 for i in t.loops if cn[i].vector.dot(t.normal) < .6)
    e.to_mesh_clear(); return a / max(b, 1e-6) * 1e4


def aim(a, b, up=(0, 1, 0)):
    """Repère local : origine a, z vers b, y au plus près de up."""
    a, b = Vector(a), Vector(b); z = (b - a).normalized(); x = Vector(up).cross(z)
    if x.length < 1e-3: x = Vector((1, 0, 0)).cross(z) if abs(z.x) < .9 else Vector((0, 0, 1)).cross(z)
    x.normalize(); y = z.cross(x); m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = a; return m


def turn(ax, deg, c=(0, 0, 0)): return Matrix.Translation(c) @ Matrix.Rotation(rad(deg), 4, ax.upper()) @ Matrix.Translation(-Vector(c))


MIRROR = Matrix.Diagonal((-1, 1, 1, 1))
V3 = lambda *a: Vector(a)
mixv = lambda a, b, t: tuple(p + (q - p) * t for p, q in zip(a, b))


class Beast(Arm):
    def __init__(s, seed=7):
        super().__init__(); s.q = .8; s.j = 0; s.rng = np.random.default_rng(seed); WK.wrong = _wrong

    # ---------------------------------------------------- os et repères
    def _fin(s, ob, bev, *a, **k):
        ob = super()._fin(ob, bev, *a, **k); ob['j'] = s.j
        if not bev: ob.data.set_sharp_from_angle(angle=.85)
        return ob

    def r_lathe(s, prof, c=(0, 0, 0), ax='z', n=24, slot='dark', bore=False, ph=0.):
        """Profil ouvert : on le referme (anneau ou bouchon) pour que les faces soient toujours tournées dehors."""
        if not bore:
            a, b = prof[0][1] > 1e-4, prof[-1][1] > 1e-4; bore = a and b
            if a != b: prof = [(prof[0][0], 0)] + list(prof) if a else list(prof) + [(prof[-1][0], 0)]
        return super().r_lathe(prof, c, ax, n, slot, bore, ph)

    @contextmanager
    def bone(s, j):
        o, s.j = s.j, j; yield; s.j = o

    @contextmanager
    def within(s, M):
        """Tout ce qui est monté dans ce bloc est donné dans le repère local M."""
        n = len(s.obs); yield; A = GM.to_4x4() @ M @ GM.to_4x4().inverted()
        for ob in s.obs[n:]:
            ob.data.transform(A)
            if A.determinant() < 0: ob.data.flip_normals()

    def pair(s, f):
        """Montre f(e) à droite, puis son miroir à gauche ; f reçoit le côté pour choisir l'os."""
        f(1)
        with s.within(MIRROR): f(-1)

    # ---------------------------------------------------- mécanique
    def tone(s, ob, slot): ob.data.materials.clear(); ob.data.materials.append(mat(slot)); return ob

    def hub(s, c, ax, r, hw, slot='trim', cap='metal', bolts=6, n=28, glow=None):
        """Articulation motorisée : tambour, couvercles, boulons ; centrée sur c, axe ax."""
        s.lathe(slot, [(-hw, 0), (-hw, r * .88), (-hw * .84, r), (-hw * .28, r), (-hw * .22, r * .93), (hw * .22, r * .93), (hw * .28, r), (hw * .84, r), (hw, r * .88), (hw, 0)], c, ax, n, 0)
        i = 'xyz'.index(ax)
        for e in (1, -1):
            q = list(c); q[i] += e * hw
            if ax == 'x' and e < 0: s.lathe(cap, [(0, r * .7), (e * r * .08, r * .62), (e * r * .08, 0)], q, ax, 12, 0); continue
            s.lathe(cap, [(0, r * .74), (e * r * .10, r * .67), (e * r * .10, r * .34), (e * r * .02, r * .28), (e * r * .02, 0)], q, ax, n, 0)
            if glow: s.lathe(glow, [(0, r * .84), (e * r * .03, r * .84), (e * r * .03, r * .77), (0, r * .77)], q, ax, n, 0)
            for k in range(bolts):
                a = k * tau / bolts; p = list(q); u, v = [t for t in range(3) if t != i]; p[u] += r * .51 * math.cos(a); p[v] += r * .51 * math.sin(a); p[i] += e * r * .10; s.lathe('dark', [(0, r * .085), (e * r * .05, r * .075), (e * r * .05, 0)], p, ax, 6, 0)

    def ram(s, a, b, r, t=.55, slot='trim', rod='metal'):
        """Vérin : corps, presse-étoupe, tige polie, chapes."""
        L = (Vector(b) - Vector(a)).length
        with s.within(aim(a, b)):
            s.lathe(slot, [(0, 0), (0, r * .8), (r * .4, r), (L * t - r * .6, r), (L * t - r * .5, r * 1.18), (L * t, r * 1.18), (L * t + r * .3, r * .7), (L * t + r * .3, 0)], (0, 0, 0), 'z', 12, 0); s.lathe(rod, [(L * t, 0), (L * t, r * .52), (L, r * .52)], (0, 0, 0), 'z', 8, 0)
            for z in (0, L): s.lathe(rod, [(-r * .7, 0), (-r * .7, r * .95), (r * .7, r * .95), (r * .7, 0)], (0, 0, z), 'x', 8, 0)

    def limb(s, slot, a, b, st, up=(0, 0, 1), bev=2, seg=2, arc=2, cuts=None, ang=24):
        """Carter le long de a→b : st = (avancée 0..1, décalage y, demi-largeur, demi-hauteur, arrondi)."""
        L = (Vector(b) - Vector(a)).length
        with s.within(aim(a, b, up)): s.loft(slot, [(q[0] * L, *q[1:]) for q in st], bev, seg, cuts() if cuts else None, arc, ang)

    def cable(s, pts, r=3, slot='dark', rings=0, n=7, step=14):
        s.tube(slot, pts, r, n, step)
        for i in range(rings):
            t = (i + 1) / (rings + 1) * (len(pts) - 1); k = int(t); s.torus('metal', mixv(pts[k], pts[min(k + 1, len(pts) - 1)], t - k), r * 1.05, r * .35, 'y', 10, 4)

    def eyelens(s, c, r, d=(0, 0, 1), ring='metal', core='lens', glow=None):
        """Capteur : bague, verre bombé, iris lumineux au fond."""
        with s.within(aim(c, tuple(p + q for p, q in zip(c, d)))):
            s.lathe(ring, [(-r * .5, 0), (-r * .5, r * 1.28), (r * .12, r * 1.28), (r * .28, r * 1.12), (r * .20, r * .98), (-r * .05, r * .94), (-r * .05, 0)], (0, 0, 0), 'z', 28, r * .04)
            s.lathe(core, [(-.05 * r, r * .95), (r * .10, r * .80), (r * .20, r * .52), (r * .24, r * .22), (r * .25, 0), (-.05 * r, 0)], (0, 0, 0), 'z', 24, 0)
            if glow: s.lathe(glow, [(r * .20, r * .60), (r * .235, r * .60), (r * .245, r * .42), (r * .21, r * .42)], (0, 0, 0), 'z', 24, 0, bore=True)

    def fanduct(s, c, R, inner, h=30, slot='trim', lip='second', arms=3, hub='dark', glow='neon'):
        """Carénage d'hélice : jante profilée, moteur, bras ; l'hélice est ajoutée par le jeu en c."""
        x, y, z = c; d = R - inner; s.lathe(slot, [(-h * .55, inner + d * .15), (-h * .5, R - d * .2), (0, R), (h * .3, R - d * .1), (h * .45, inner + d * .4), (h * .3, inner), (-h * .3, inner)], c, 'y', 44, 1.2, 1, None, True); s.lathe(lip, [(h * .26, R - d * .06 + .6), (h * .34, R - d * .16 + .6), (h * .52, inner + d * .4), (h * .44, inner + d * .3)], c, 'y', 44, 0, bore=True)
        s.lathe(glow, [(-h * .16, R + .8), (-h * .06, R + 1.4), (h * .02, R + .8), (0, R - 2), (-h * .14, R - 2)], c, 'y', 44, 0, bore=True)
        s.lathe(hub, [(-h * .7, 0), (-h * .7, inner * .15), (-h * .5, inner * .22), (-h * .06, inner * .22), (0, inner * .16), (0, 0)], c, 'y', 20, 1); s.lathe('metal', [(0, inner * .10), (h * .10, inner * .10), (h * .14, inner * .05), (h * .14, 0), (0, 0)], c, 'y', 14, .5)
        for k in range(arms):
            a = k * tau / arms + .5
            with s.within(aim((x, y - h * .36, z), (x + math.cos(a), y - h * .36, z + math.sin(a)))): s.box(hub, (0, 0, inner * .6), (3.2, h * .10, inner * .46), 1)

    def foil(s, slot, a, b, ca, cb, ta, tb, n=8, bev=0, seg=1):
        """Pale ou nageoire : profil d'aile du bord a au bord b, cordes ca et cb le long de z."""
        prof = [(math.cos(t) * .5 + (.06 if 0 < t < math.pi else 0) * 0, math.sin(t) * (1 if t < math.pi else .55)) for t in np.arange(n) * tau / n]; V = []
        for p, c, t in ((a, ca, ta), (b, cb, tb)): V += [(p[0], p[1] + v * t, p[2] + u * c) for u, v in prof]
        F = [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]; return s._fin(s._ob(slot, V, F), bev, seg)

    # ---------------------------------------------------- organique
    def skinmesh(s, V, F, N, slots, W, name='chair'):
        """Maillage libre à normales données ; slots : nom par face (ou un seul) ; W : (os a, os b, poids a) par sommet, ou os."""
        me = bpy.data.meshes.new(name); me.from_pydata([G(v) for v in V], [], F); names = [slots] if isinstance(slots, str) else sorted(set(slots))
        for q in names: me.materials.append(mat(q))
        if not isinstance(slots, str): me.polygons.foreach_set('material_index', [names.index(q) for q in slots])
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
        if N is not None: me.normals_split_custom_set_from_vertices([G(n) for n in N])
        ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); ob['j'] = s.j
        if W is not None and not isinstance(W, int):
            gr = {j: ob.vertex_groups.new(name=str(int(j))) for j in sorted({int(w[0]) for w in W} | {int(w[1]) for w in W})}
            for i, (a, b, k) in enumerate(W):
                gr[int(a)].add([i], float(k), 'REPLACE')
                if k < .999 and b != a: gr[int(b)].add([i], 1 - float(k), 'REPLACE')
            ob['w'] = 1
        elif isinstance(W, int): ob['j'] = W
        s.obs.append(ob); return ob

    def flesh(s, f, h, goal, slot='paint', weights=None, box=None):
        """Peau d'un champ : maille, allège à `goal` triangles, normales prises dans le champ."""
        V, F = nets(f, h, box); me = bpy.data.meshes.new('t'); me.from_pydata(V.tolist(), [], F.tolist()); ob = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(ob)
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, goal / (2 * len(F))); m.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); e = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); bpy.data.objects.remove(ob)
        P = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3); T = [tuple(p.vertices) for p in e.polygons]
        N = f.normal(P, h * .8); C = P[np.array(T)].mean(1); sl = slot if isinstance(slot, str) else [str(q) for q in slot(C)]
        return s.skinmesh(P.tolist(), T, N.tolist(), sl, weights(P) if callable(weights) else weights, 'peau')

    def tufts(s, f, n, where, flow, size, slot='paint', weights=None, lift=.35, box=None, curl=.25):
        """Mèches couchées sur la peau : normales de la peau pour se fondre, pointe libre pour la silhouette.
        where(P) : densité 0..1 ; flow(P) : sens du poil ; size(P) : (longueur, largeur)."""
        lo, hi = (np.array(q, float) for q in (box or f.bounds())); R = s.rng; P = np.empty((0, 3))
        while len(P) < n:
            q = lo + (hi - lo) * R.random((n * 30, 3)); d = f(q); q = q[np.abs(d) < (hi - lo).max() * .03]
            for _ in range(3): q = q - f.normal(q, 2.) * f(q)[:, None]
            q = q[(np.abs(f(q)) < 1.5) & (R.random(len(q)) < where(q))]; P = np.concatenate([P, q])
        P = P[:n]; N = f.normal(P, 5.); D = flow(P); D = D - N * (D * N).sum(1)[:, None]; D += .35 * (R.random(D.shape) - .5); D /= np.linalg.norm(D, axis=1)[:, None] + 1e-9; B = np.cross(N, D); L, W = size(P); L = L * (.7 + .6 * R.random(n)); W = W * (.7 + .6 * R.random(n)); V, F, NN = [], [], []
        for i in range(n):
            p, nn, d, b, l, w = P[i], N[i], D[i], B[i], L[i], W[i]; k = len(V); u = (R.random() - .5) * curl
            V += [p - b * w - nn * w * .5, p + b * w - nn * w * .5, p + nn * w * .55 - d * w * .4]; m = p + d * l * .5 + nn * l * lift * .5; V += [m - b * w * .75, m + b * w * .75, m + nn * w * .5]; V += [p + d * l + nn * l * lift * .55 + b * l * u - np.array([0, l * .12, 0])]
            F += [(k, k + 3, k + 5), (k, k + 5, k + 2), (k + 1, k + 2, k + 5), (k + 1, k + 5, k + 4), (k + 3, k + 6, k + 5), (k + 4, k + 5, k + 6), (k, k + 4, k + 3), (k, k + 1, k + 4), (k + 3, k + 4, k + 6)]
            t = nn + d * .25; NN += [nn - b * .25, nn + b * .25, nn, t - b * .35, t + b * .35, t, t]
        V, NN = np.array(V), np.array(NN); NN /= np.linalg.norm(NN, axis=1)[:, None]; C = V[np.array(F)].mean(1); root = np.repeat(P, 9, 0); sl = slot if isinstance(slot, str) else [str(q) for q in slot(root)]; W_ = weights(np.repeat(P, 7, 0)) if callable(weights) else weights
        return s.skinmesh(V.tolist(), F, NN.tolist(), sl, W_, 'poil')

    # ---------------------------------------------------- sortie
    def _slim(s, goal):
        """Tient le budget : un seul pan de biseau, puis arêtes vives sur les pièces de plus en plus grandes."""
        def count(ob): return sum(len(p.vertices) - 2 for p in ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons)
        n = {ob: count(ob) for ob in s.obs}; big = lambda ob: max(ob.dimensions); obs = sorted(s.obs, key=big); top = big(obs[-1])
        def swap(ob, f): f(ob); n[ob] = count(ob)
        def one(ob):
            for m in ob.modifiers:
                if m.type == 'BEVEL': m.segments = 1
        def bare(ob):
            for m in [m for m in ob.modifiers if m.type == 'BEVEL']: ob.modifiers.remove(m)
            ob.data.set_sharp_from_angle(angle=rad(35))
        for ob in obs:
            if big(ob) < 90 or sum(n.values()) > goal: swap(ob, one)
        for ob in obs:
            if sum(n.values()) <= goal or big(ob) > top * .11: break
            if any(m.type == 'BEVEL' for m in ob.modifiers): swap(ob, bare)
        t = sum(n.values()); rich = [ob for ob in obs if n[ob] > 110 and ob.name.split('.')[0] not in ('poil', 'plume', 'peau')]; h = sum(n[ob] for ob in rich)
        if t > goal * 1.02:
            for ob in rich: m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = max(.5, 1 - (t - goal) / h)

    def done(s, goal=20000):
        s._lighten(goal); s._slim(goal)
        dg = bpy.context.evaluated_depsgraph_get(); t = 0
        for ob in s.obs:
            me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); ob.modifiers.clear(); ob.data = me; t += sum(len(p.vertices) - 2 for p in me.polygons)
            if not ob.get('w') and ob.get('j'): ob.vertex_groups.new(name=str(ob['j'])).add(list(range(len(me.vertices))), 1, 'REPLACE')
            ob.scale = (.001,) * 3
        bpy.context.view_layer.update(); return s.obs, t


# -------------------------------------------------------- champs de distance (numpy)
class Field:
    """Union fondue de volumes simples ; d(P) en mm, négatif dedans."""
    def __init__(s, k=20): s.k = k; s.parts = []; s.bumps = []

    def add(s, fn, lo, hi, k=None, cut=False): s.parts.append((fn, np.array(lo, float), np.array(hi, float), s.k if k is None else k, cut)); return s

    def ell(s, c, r, k=None, rot=None, cut=False):
        c, r = np.array(c, float), np.array(r, float); M = np.array(Matrix.Rotation(rad(rot[1]), 3, rot[0].upper())) if rot else np.eye(3)
        def fn(P):
            q = (P - c) @ M; a = np.sqrt(((q / r) ** 2).sum(1)); g = np.sqrt(((q / r ** 2) ** 2).sum(1)); return np.where(g < 1e-9, -r.min(), a * (a - 1) / np.maximum(g, 1e-9))
        R = r.max() if rot else r; return s.add(fn, c - R, c + R, k, cut)

    def cap(s, a, b, ra, rb=None, k=None, flat=None, cut=False):
        """Segment arrondi ; flat = (axe, rapport) : aplatit la section."""
        a, b = np.array(a, float), np.array(b, float); rb = ra if rb is None else rb; v = b - a; L = max(v @ v, 1e-9)
        S = np.ones(3)
        if flat: S['xyz'.index(flat[0])] = flat[1]
        def fn(P): t = np.clip((P - a) @ v / L, 0, 1); return (np.sqrt((((P - a - t[:, None] * v) / S) ** 2).sum(1)) - (ra + (rb - ra) * t)) * min(1, S.min())
        m = max(ra, rb) * S; return s.add(fn, np.minimum(a, b) - m, np.maximum(a, b) + m, k, cut)

    def chain(s, pts, rs, k=None, flat=None):
        for i in range(len(pts) - 1): s.cap(pts[i], pts[i + 1], rs[i], rs[i + 1], k if i == 0 else min(rs[i], k or s.k), flat)
        return s

    def sym(s, f):
        for e in (1, -1): f(e)
        return s

    def bump(s, fn): s.bumps.append(fn); return s

    def bounds(s): q = [p for p in s.parts if not p[4]]; return np.min([p[1] for p in q], 0) - 8, np.max([p[2] for p in q], 0) + 8

    def __call__(s, P):
        P = np.asarray(P, float); d = None
        for fn, lo, hi, k, cut in s.parts:
            v = fn(P)
            if d is None: d = v; continue
            if cut: h = np.maximum(k - np.abs(-d - v), 0) / k; d = -(np.minimum(-d, v) - h * h * k * .25)
            else: h = np.maximum(k - np.abs(d - v), 0) / k; d = np.minimum(d, v) - h * h * k * .25
        for b in s.bumps:
            near = np.abs(d) < 60; d = d.copy(); d[near] -= b(P[near])
        return d

    def normal(s, P, e=2.):
        P = np.asarray(P, float); g = np.stack([s(P + np.eye(3)[i] * e) - s(P - np.eye(3)[i] * e) for i in range(3)], 1); return g / (np.linalg.norm(g, axis=1)[:, None] + 1e-12)


def nets(f, h, box=None):
    """Surface nets vectorisés, sommets reprojetés sur le champ."""
    lo, hi = (np.array(q, float) for q in (box or f.bounds())); lo = lo - 2 * h; n = np.ceil((hi + 2 * h - lo) / h).astype(int) + 1
    ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; D = np.empty(n)
    Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij'); q = np.stack([np.zeros(Y.size), Y.ravel(), Z.ravel()], 1)
    for i in range(n[0]): q[:, 0] = ax[0][i]; D[i] = f(q).reshape(n[1], n[2])
    S = D < 0; c = np.zeros(n - 1, int)
    cor = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; sl = lambda o: tuple(slice(o[t], n[t] - 1 + o[t]) for t in range(3))
    for o in cor: c += S[sl(o)]
    live = np.argwhere((c > 0) & (c < 8)); idx = np.full(n - 1, -1); idx[tuple(live.T)] = np.arange(len(live)); acc = np.zeros((len(live), 3)); cnt = np.zeros(len(live))
    val = lambda o: D[tuple((live + np.array(o)).T)]
    for a in range(3):
        for u in (0, 1):
            for v in (0, 1):
                o = [0, 0, 0]; o[(a + 1) % 3] = u; o[(a + 2) % 3] = v; p = list(o); p[a] = 1; d0, d1 = val(o), val(p); m = (d0 < 0) != (d1 < 0); t = np.where(m, d0 / np.where(m, d0 - d1, 1), 0); w = np.tile(np.array(o, float), (len(live), 1)); w[:, a] = t; acc[m] += w[m]; cnt[m] += 1
    V = lo + (live + acc / cnt[:, None]) * h
    for _ in range(2): V -= f.normal(V, h * .4) * np.clip(f(V), -h * .6, h * .6)[:, None]
    F = []
    for a in range(3):
        b, e = (a + 1) % 3, (a + 2) % 3; s0 = [slice(None)] * 3; s1 = [slice(None)] * 3; s0[a] = slice(0, n[a] - 1); s1[a] = slice(1, n[a]); A, B = S[tuple(s0)], S[tuple(s1)]; E = np.argwhere(A != B); ok = (E[:, b] > 0) & (E[:, e] > 0) & (E[:, b] < n[b] - 1) & (E[:, e] < n[e] - 1); E = E[ok]; inside = A[tuple(E.T)]
        g = lambda db, de: idx[tuple((E - np.eye(3, dtype=int)[b] * db - np.eye(3, dtype=int)[e] * de).T)]; Q = np.stack([g(1, 1), g(0, 1), g(0, 0), g(1, 0)], 1); Q[~inside] = Q[~inside][:, ::-1]; F.append(Q)
    return V, np.concatenate(F)


def noise(P, seed=0):
    """Bruit de valeur 3D, −1..1, déterministe."""
    I = np.floor(P).astype(np.int64); t = P - I; t = t * t * (3 - 2 * t); out = 0
    for i in (0, 1):
        for j in (0, 1):
            for k in (0, 1):
                h = (I[:, 0] + i) * 374761393 + (I[:, 1] + j) * 668265263 + (I[:, 2] + k) * 2147483647 + seed * 1274126177; h = (h ^ (h >> 13)) * 1274126177 & 0xffffffff; h = (h ^ (h >> 16)) & 0xffff
                out = out + (h / 32767.5 - 1) * (t[:, 0] if i else 1 - t[:, 0]) * (t[:, 1] if j else 1 - t[:, 1]) * (t[:, 2] if k else 1 - t[:, 2])
    return out


smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
