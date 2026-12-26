"""Mains gantées de la vue subjective : pose des doigts sur poignée et garde-main, puis gant et manche.

Source : « Human Base Meshes » v1.4.1 de Blender Studio (CC0), objet « Hand  - Realistic ».
python weapons_hands.py <human_base_meshes_bundle.blend> <sortie.npz>
La sortie est figée une fois pour toutes ; weapons.py n'a besoin que d'elle.

Repère : celui du jeu en millimètres, x à droite du tireur, y haut, z vers la cible.
Repère propre de la main : t vers le pouce, d dos de la main, f vers les doigts.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

A = np.array
# articulations au repos (t, d, f), en mm
CH = {
    'index': A([[36, 5, 96], [46.2, 1, 142], [51.6, -8.5, 167], [54, -12.6, 189]], float),
    'middle': A([[12.5, 7, 99], [14.2, 1.5, 148], [17, -7.5, 177], [18.3, -13.8, 204]], float),
    'ring': A([[-10.5, 5, 94], [-13.6, -4, 143], [-12.4, -15, 169], [-11.5, -20.6, 193]], float),
    'pinky': A([[-32, -1, 86], [-43.5, -11, 122], [-49.8, -17.5, 145], [-53.3, -20.6, 165]], float),
    'thumb': A([[27, -8, 18], [60, -19, 61], [78.5, -24.5, 88], [90, -23, 111]], float)}
FING = ['index', 'middle', 'ring', 'pinky', 'thumb']
nz = lambda v: v / (np.linalg.norm(v) + 1e-12)
sst = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1))


def rot(axis, a):
    x, y, z = nz(A(axis, float)); c, s = math.cos(a), math.sin(a); C = 1 - c
    return A([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def segdist(P, a, b):
    u = np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(P - a - u[:, None] * (b - a), axis=1)


class Hand:
    def __init__(s, path):
        with bpy.data.libraries.load(path) as (_, b):
            b.objects = ['Hand  - Realistic']
        me = b.objects[0].data
        s.P = A([v.co for v in me.vertices], float) * [1, -1, -1] * 1000
        s.F = [tuple(p.vertices) for p in me.polygons]
        n = len(s.P); s.adj = [set() for _ in range(n)]
        for e in me.edges:
            a, b_ = e.vertices; s.adj[a].add(b_); s.adj[b_].add(a)
        s.weights()

    def comp(s, mask, seed):
        seen, q = {seed}, [seed]
        while q:
            for y in s.adj[q.pop()]:
                if mask[y] and y not in seen:
                    seen.add(y); q.append(y)
        return np.fromiter(seen, int)

    def weights(s):
        """Os 0 : paume ; 1+3k … 3+3k : phalanges du doigt k (pouce : métacarpien, phalanges)."""
        P, n = s.P, len(s.P); W = np.zeros((n, 16)); s.label = np.full(n, -1)
        for k, name in enumerate(FING[:4]):
            tip = CH[name][3]; mask = P[:, 2] > (115.5 if name == 'pinky' else 123)
            s.label[s.comp(mask, int(np.linalg.norm(P - tip, axis=1).argmin()))] = k
        mask = (P[:, 0] > 57) & (P[:, 2] > 66) & (s.label < 0)
        s.label[s.comp(mask, int(P[:, 0].argmax()))] = 4
        lat = np.stack([np.exp(-((P[:, 0] - (CH[k][0, 0] + (CH[k][1, 0] - CH[k][0, 0]) * np.clip((P[:, 2] - CH[k][0, 2]) / 45, 0, 1))) / 11) ** 2) + 1e-9 for k in FING[:4]], 1)
        lat /= lat.sum(1, keepdims=True)
        for k, name in enumerate(FING[:4]):
            c = CH[name]; share = np.where(s.label == k, 1, np.where(s.label >= 0, 0, lat[:, k]))
            g = [sst(-13, 15, (P - c[0]) @ nz(c[1] - c[0]))]
            for j in (1, 2):
                ax = nz(nz(c[j] - c[j - 1]) + nz(c[j + 1] - c[j])); g.append(sst(-7.5, 7.5, (P - c[j]) @ ax) * (s.label == k))
            W[:, 1 + 3 * k] = share * g[0] * (1 - g[1]); W[:, 2 + 3 * k] = share * g[0] * g[1] * (1 - g[2]); W[:, 3 + 3 * k] = share * g[0] * g[1] * g[2]
        c = CH['thumb']; d1, d2 = segdist(P, c[0], c[1]), segdist(P, A([12, 0, 5.]), A([34, 4, 96.])); w0 = sst(-.42, .5, (d2 - d1) / (d2 + d1)) * sst(-6, 26, P[:, 2]); w0[s.label == 4] = 1; w0[(s.label >= 0) & (s.label < 4)] = 0
        g1, g2 = (sst(-9, 9, (P - c[j]) @ nz(nz(c[j] - c[j - 1]) + nz(c[j + 1] - c[j]))) for j in (1, 2)); g1 = g1 * (P[:, 0] > 50); g2 = g2 * (s.label == 4)
        W[:, :13] *= (1 - w0)[:, None]; W[:, 13] = w0 * (1 - g1); W[:, 14] = w0 * g1 * (1 - g2); W[:, 15] = w0 * g1 * g2
        W[:, 0] = np.clip(1 - W[:, 1:].sum(1), 0, 1)
        for _ in range(5):  # adoucit les plis sans mélanger deux doigts
            W = np.stack([.5 * W[i] + .5 * W[list(s.adj[i])].mean(0) for i in range(n)])
        s.W = W / W.sum(1, keepdims=True)
        s.near = BVHTree.FromPolygons([tuple(p) for p in P], s.F)

    def bones(s, q):
        """q : par doigt (écart, flexion 1, 2, 3) en radians ; pouce : (opposition, écart, torsion, flexion 2, flexion 3)."""
        R, T = np.empty((16, 3, 3)), np.empty((16, 3)); R[0] = np.eye(3); T[0] = 0
        for k, name in enumerate(FING):
            c, v = CH[name], q[name]; u = nz(c[1] - c[0])
            if k < 4:
                side = nz(np.cross(A([0, 1., 0]), u)); up = nz(np.cross(u, side)); r = rot(up, v[0]) @ rot(side, v[1]); fl = v[2:]
            else:
                side = nz(np.cross(nz(A([.55, .8, -.1])), u)); up = np.cross(u, side); r = rot(A([0, 0, 1.]), v[0]) @ rot(A([0, 1., 0]), v[1]) @ rot(u, v[2]); fl = v[3:]
            i = 1 + 3 * k; R[i] = r; T[i] = c[0] - r @ c[0]
            for j in (1, 2):
                u = nz(c[j + 1] - c[j]); sd = nz(side - (side @ u) * u); b = rot(sd, fl[j - 1]); R[i + j] = R[i + j - 1] @ b; T[i + j] = R[i + j - 1] @ (c[j] - b @ c[j]) + T[i + j - 1]
        return R, T

    def lbs(s, X, W, q):
        R, T = s.bones(q); return np.einsum('nb,nbi->ni', W, np.einsum('bij,nj->nbi', R, X) + T)

    def pick(s, X):
        """Poids d'un point quelconque proche de la peau."""
        out = []
        for x in np.atleast_2d(X):
            co, _, i, _ = s.near.find_nearest(Vector(x)); f = s.F[i]; d = 1 / (np.linalg.norm(s.P[list(f)] - A(co), axis=1) + .5); out.append((s.W[list(f)] * d[:, None]).sum(0) / d.sum())
        return A(out)


# ---------------------------------------------------------------- appuis de pose
def rbox(c, h, r, lean=0, pivot=None, n=5):
    """Boîte arrondie fermée ; penchée autour de x."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=9, use_grid_fill=True)
    h = A(h, float); V = []
    for v in bm.verts:
        p = A(v.co) * h; i = np.clip(p, -h + r, h - r); d = p - i; l = np.linalg.norm(d); V.append(i + (d / l * r if l > 1e-9 else 0) + A(c))
    V = A(V)
    if lean:
        pv = A(pivot, float); V = (V - pv) @ rot([1, 0, 0], lean).T + pv
    bm.verts.ensure_lookup_table(); F = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return V, F


class Solid:
    def __init__(s, parts):
        s.t = [BVHTree.FromPolygons([tuple(p) for p in V], F) for V, F in parts]

    def d(s, X, far=60.):
        out = np.full(len(X), far)
        for i, x in enumerate(X.tolist()):
            v = Vector(x)
            for t in s.t:
                co, n, _, l = t.find_nearest(v)
                if co is None: continue
                l = l if (v - co).dot(n) >= 0 else -l
                if l < out[i]: out[i] = l
        return out


def cem(cost, m, sd, rng, it=22, pop=44, el=8):
    m, sd = A(m, float), A(sd, float); best = (1e18, m)
    for _ in range(it):
        X = m + sd * rng.standard_normal((pop, len(m))); X[0] = best[1]; c = A([cost(x) for x in X]); o = c.argsort()[:el]
        if c[o[0]] < best[0]: best = (c[o[0]], X[o[0]].copy())
        m = X[o].mean(0); sd = X[o].std(0) * 1.1 + 1e-4
    return best


LIM = dict(f=[(-.30, .30), (-.35, 1.65), (0, 1.9), (0, 1.25)], t=[(-1.3, .7), (-.9, .7), (-.9, .9), (-.35, .95), (-.35, 1.2)])
SKIN = .9  # épaisseur du gant, mm


def solve(H, frame, solid, rest, seed=7, root_sd=(4, 4, 4, .12, .12, .12), fixed=(), goal={}, w_root=1., pads=None):
    """frame : (origine paume, axes T, D, F) ; ajuste la main entière puis chaque doigt jusqu'au contact."""
    rng = np.random.default_rng(seed); O, T, D, F = (A(v, float) for v in frame); B0 = np.stack([nz(T), nz(D), nz(F)], 1); C = A([5., -12, 62])
    q = {k: list(v) for k, v in rest.items()}
    palm = np.nonzero((H.W[:, 0] > .6) & (H.P[:, 2] > 12) & (H.P[:, 1] < 0))[0]
    allp = np.nonzero(H.P[:, 2] > -10)[0]

    def place(X, r):
        return (X - C) @ (B0 @ rot([1, 0, 0], r[3]) @ rot([0, 1, 0], r[4]) @ rot([0, 0, 1], r[5])).T + O + r[:3]

    def fcost(name, v, r):
        k = FING.index(name); lim = LIM['t'] if k == 4 else LIM['f']; pen = sum(max(0, a - x) ** 2 + max(0, x - b) ** 2 for x, (a, b) in zip(v, lim)) * 4e3
        ids = np.nonzero((H.W[:, 1 + 3 * k:4 + 3 * k].sum(1) > .55))[0]; q2 = {**q, name: v}; d = solid.d(place(H.lbs(H.P[ids], H.W[ids], q2), r)) - SKIN
        c = (np.minimum(d, 0) ** 2).sum() * 1.4 + pen
        if name in goal:
            tip = place(H.lbs(CH[name][3:4], np.eye(16)[[3 + 3 * k]], q2), r)[0]; c += ((tip - A(goal[name], float)) ** 2).sum() * .6
        else:
            for j, wj in ((0, .5), (1, 1.2), (2, 1.6)):
                m = H.W[ids, 1 + 3 * k + j] > .55; c += wj * max(0, np.sort(d[m])[:4].mean() if m.any() else 0) ** 2
        c += 14 * (v[0] - rest[name][0]) ** 2 * (30 if k < 4 else 1) + sum(6 * (x - y) ** 2 for x, y in zip(v[1:], rest[name][1:]))
        return c + (30 * (v[3] - .62 * v[2]) ** 2 if k < 4 else 0)

    def rcost(r):
        d = solid.d(place(H.lbs(H.P[palm], H.W[palm], q), r)) - SKIN
        return (np.minimum(d, 0) ** 2).sum() * .8 + np.sort(d)[:26].clip(0).mean() ** 2 * 6 + w_root * (((r[:3]) ** 2).sum() * .05 + (r[3:] ** 2).sum() * 60)

    r = np.zeros(6)
    for turn in range(2):
        c, r = cem(rcost, r, A(root_sd) / (1 + 2 * turn), rng, it=14)
        for name in FING:
            if name in fixed: continue
            cf, v = cem(lambda v: fcost(name, v, r), q[name], [.08, .4, .4, .3] if name != 'thumb' else [.35, .3, .25, .25, .3], rng, it=18 if turn else 12); q[name] = list(v)
            if turn: print('  ', name, 'coût %.1f' % cf, np.round(v, 2).tolist())
        print(' racine %.1f' % c, np.round(r, 2).tolist())
    X = place(H.lbs(H.P[allp], H.W[allp], q), r); d = solid.d(X) - 0
    print(' par zone', [round(max(0, -d[H.label[allp] == k].min()), 1) for k in range(-1, 5)])
    print(' pénétration max %.1f mm' % max(0, -d.min()), ' points en contact', int((abs(d) < 1.6).sum()))
    return q, r, place


# ---------------------------------------------------------------- gant
def tris_of(me):
    me.calc_loop_triangles(); return [tuple(t.vertices) for t in me.loop_triangles]


def glove(H, q, place, r, wrist, elbow, side, seed, det):
    """Rend une liste (matière, sommets, faces) en mm : gant, plaques, coutures, poignet, manche. `side` : +1 droite, -1 gauche."""
    out = []; me = bpy.data.meshes.new('g'); me.from_pydata([tuple(p) for p in H.P], [], H.F); ob = bpy.data.objects.new('g', me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('s', 'SUBSURF'); m.levels = 2; dg = bpy.context.evaluated_depsgraph_get(); e = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    P = A([v.co for v in e.vertices], float); N = A([v.normal for v in e.vertices], float); Fq = [tuple(p.vertices) for p in e.polygons]
    keep = P[:, 2] > -34; W = H.pick(P)
    skin_t = BVHTree.FromPolygons([tuple(p) for p in P], Fq)
    # relief du gant : gonflement léger, plis aux articulations, coutures creusées sur les côtés des doigts
    h = np.full(len(P), SKIN)
    for k, name in enumerate(FING):
        c = CH[name]; on = W[:, 1 + 3 * k:4 + 3 * k].sum(1)
        for j in ((1, 2) if k < 4 else (1, 2)):
            u = nz(nz(c[j] - c[j - 1]) + nz(c[j + 1] - c[j])); s = (P - c[j]) @ u; back = N[:, 1] > -.2
            h += on * np.exp(-(s / 6.5) ** 2) * np.cos(s * 2 * math.pi / 3.6) * np.where(back, .42, .30)
        # bourrelet en bout de doigt
        s = (P - c[3]) @ nz(c[3] - c[2]); h += on * .35 * sst(-13, -11.5, s)
    s = P[:, 2]; h += .55 * np.sin(s * .9 + P[:, 0] * .10) * sst(20, -8, s) * (W[:, 0] > .3)       # tissu serré au poignet
    for a, b in (([30, -14, 92], [-34, -14, 84]), ([44, -20, 30], [18, -18, 78]), ([18, -18, 78], [-30, -16, 72])):  # plis de la paume
        d = segdist(P, A(a, float), A(b, float)); h -= .5 * np.exp(-(d / 2.2) ** 2) * (N[:, 1] < 0)
    P2 = P + N * h[:, None]
    fk = [f for f in Fq if all(keep[i] for i in f)]
    X = place(H.lbs(P2, W, q), r)
    flip = np.linalg.det(np.stack([place(np.eye(3)[i:i + 1], r)[0] - place(np.zeros((1, 3)), r)[0] for i in range(3)], 1)) < 0

    def emit(slot, V, F, deci=None):
        F = [tuple(reversed(f)) for f in F] if flip else F
        if deci:
            mm = bpy.data.meshes.new('d'); mm.from_pydata([tuple(v) for v in V], [], F); mm.validate(); o = bpy.data.objects.new('d', mm); bpy.context.scene.collection.objects.link(o)
            md = o.modifiers.new('d', 'DECIMATE'); md.ratio = deci / sum(len(f) - 2 for f in F); dg = bpy.context.evaluated_depsgraph_get(); g = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); V = A([v.co for v in g.vertices], float); F = tris_of(g); bpy.data.objects.remove(o)
        out.append((slot, A(V, 'f4'), F))
    emit('leather', X, fk, det)

    def pad(slot, c, u, v, n, hu, hv, t, bone=None, res=(7, 6), pw=4., crown=.5, tuck=2.2, hole=None):
        """Plaque moulée : grille arrondie projetée sur le gant, épaisse de t, bords rentrés sous la surface."""
        c, u, n = A(c, float), nz(A(u, float)), nz(A(n, float)); v = nz(A(v, float) - (A(v, float) @ u) * u); a, b = res; V, F = [], []; ring = lambda x: x
        gu, gv = np.linspace(-1, 1, a), np.linspace(-1, 1, b); idx = {}
        def surf(x, y):
            s_ = (abs(x) ** pw + abs(y) ** pw) ** (1 / pw); m_ = max(abs(x), abs(y)); k_ = m_ / s_ if s_ > 1e-9 else 1; x, y = x * k_, y * k_
            o = c + u * x * hu + v * y * hv + n * 22; hit = skin_t.ray_cast(Vector(o), Vector(-n), 60); return (A(hit[0]) if hit[0] else o - n * 24), x, y
        for i, x in enumerate(gu):
            for j, y in enumerate(gv):
                p, x1, y1 = surf(x, y); idx[i, j] = len(V); V.append(p + n * (SKIN + t * (1 + crown * (1 - x1 * x1) * (1 - y1 * y1))))
        for i in range(a - 1):
            for j in range(b - 1): F.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
        rim = [(i, 0) for i in range(a)] + [(a - 1, j) for j in range(1, b)] + [(i, b - 1) for i in range(a - 2, -1, -1)] + [(0, j) for j in range(b - 2, 0, -1)]
        prev = [idx[k] for k in rim]; cen = c
        for off, dn in ((.6, .5), (.7, t + tuck)):
            cur = []
            for k_ in rim:
                p = V[idx[k_]]; o = p - cen; o = o - (o @ n) * n; cur.append(len(V)); V.append(p + nz(o) * off - n * dn)
            L = len(rim); F += [(prev[i], cur[i], cur[(i + 1) % L], prev[(i + 1) % L]) for i in range(L)]; prev = cur
        if np.dot(np.cross(u, v), n) < 0: F = [tuple(reversed(f)) for f in F]
        V = A(V); w = H.pick(c[None]) if bone is None else np.eye(16)[[bone]]; emit(slot, place(H.lbs(V, np.repeat(w, len(V), 0), q), r), F)

    up = A([0, 1., 0])
    for k, name in enumerate(FING[:4]):
        c = CH[name]; wd = [8.0, 8.4, 7.8, 6.3][k]
        for j in (0, 1, 2):
            u = nz(c[j + 1] - c[j]); lat = nz(np.cross(u, up)); n = nz(np.cross(lat, u)); L = np.linalg.norm(c[j + 1] - c[j]); mid = c[j] + u * L * (.60 if j == 0 else .52 if j == 1 else .40)
            pad('trim' if j < 2 else 'dark', mid, u, lat, n, L * (.24 if j == 0 else .27 if j == 1 else .27), wd * (.80 if j < 2 else .62), 1.25 if j < 2 else .5, 1 + 3 * k + j, (6, 5), 5 if j < 2 else 3, .55)
            if j == 0: pad('metal', mid + u * L * .02, u, lat, n, L * .085, wd * .26, 2.25, 1 + 3 * k, (4, 4), 6, .15)
        # coque de jointure
        u = nz(c[1] - c[0]); lat = nz(np.cross(u, up)); n = nz(np.cross(lat, u)); w = .5 * np.eye(16)[1 + 3 * k] + .5 * np.eye(16)[0]
        pad('trim', c[0] + u * 5 + n * 2, nz(u + n * .10), lat, nz(n - u * .1), 11.0, wd * 1.12, 2.3, 1 + 3 * k, (8, 7), 3.2, .75)
    # plaque du dos de la main, avec témoin lumineux
    n = nz(A([.10, 1, -.08])); pad('trim', [6, 14, 52], [0, -.05, 1], [1, 0, 0], n, 21, 24, 1.5, 0, (9, 9), 4.5, .5); pad('dark', [6, 14, 53], [0, -.05, 1], [1, 0, 0], n, 13, 15.5, 2.5, 0, (7, 7), 6, .25)
    pad('neon', [6, 14, 60], [0, -.05, 1], [1, 0, 0], n, .9, 8.5, 3.1, 0, (3, 6), 6, .1); pad('metal', [-3, 14, 47], [0, -.05, 1], [1, 0, 0], n, 1.6, 1.6, 3.1, 0, (4, 4), 2, .3); pad('metal', [15, 14, 47], [0, -.05, 1], [1, 0, 0], n, 1.6, 1.6, 3.1, 0, (4, 4), 2, .3)
    c = CH['thumb']
    for j in (1, 2):
        u = nz(c[j + 1] - c[j]); n = nz(A([.55, .8, -.1]) - (A([.55, .8, -.1]) @ u) * u); pad('trim' if j == 1 else 'dark', c[j] + u * (15 if j == 1 else 12), u, np.cross(u, n), n, 9 if j == 1 else 7, 7, 1.2 if j == 1 else .5, 13 + j, (6, 6), 4, .5)

    def seam(slot, pts, rad, step=4.2, lift=.35):
        """Cordon de couture posé sur le gant, entraîné par la pose."""
        pts = A(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; S = np.linspace(0, d[-1], max(3, int(d[-1] / step))); L = np.stack([np.interp(S, d, pts[:, i]) for i in range(3)], 1); C, Nn = [], []
        for p in L:
            co, no, _, _ = skin_t.find_nearest(Vector(p)); C.append(A(co) + A(no) * (SKIN + lift)); Nn.append(A(no))
        w = H.pick(A(C)); C = place(H.lbs(A(C), w, q), r); N2 = place(H.lbs(A(C) * 0 + A([A(x) for x in L]) + A(Nn) * 5, w, q), r); V, F = [], []
        for i in range(len(C)):
            tg = nz(C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]); a = N2[i] - C[i]; a = nz(a - (a @ tg) * tg); b = np.cross(tg, a); V += [C[i] + rad * (a * math.cos(t) + b * math.sin(t)) for t in np.arange(4) * math.tau / 4]
        F = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(len(C) - 1) for j in range(4)]; out.append((slot, A(V, 'f4'), F))
    for k, name in enumerate(FING[:4]):
        c = CH[name]
        for sg in (-1, 1): seam('dark', [c[j] + A([sg * 9., -1.5, 0]) for j in range(1, 4)][:2] + [c[2] + (c[3] - c[2]) * .7 + A([sg * 8., -1, 0])], .42)
    seam('dark', [[-38, -8, 8], [-42, -8, 40], [-42, -9, 72]], .5); seam('dark', [[44, 2, 40], [46, 0, 62], [44, 0, 84]], .5)

    # avant-bras : manchette, sangle, manche plissée et bracelet technique
    Z = place(H.lbs(A([[4., 0, -4], [4, 0, -30], [40, 0, -4], [4, 20, -4]]), np.eye(16)[[0] * 4], q), r); w0 = Z[0]; ax0 = nz(Z[1] - Z[0]); tx = nz(Z[2] - Z[0]); wrist = w0 + ax0 * 14; el = A(elbow, float); rng = np.random.default_rng(seed)
    n = 26; L = np.linalg.norm(el - wrist); path = lambda s_: (1 - s_) ** 2 * wrist + 2 * s_ * (1 - s_) * (wrist + ax0 * L * .20) + s_ * s_ * el
    rs = lambda s_: 26.5 + 13.5 * s_ ** .8

    def sleeve(slot, s0, s1, m_, fn, seg=n, close=True):
        V, F = [], []
        for i, t in enumerate(np.linspace(0, 1, m_) ** (1.5 if m_ > 20 else 1)):
            s_ = s0 + (s1 - s0) * t; p = path(s_); tg = nz(path(s_ + .01) - path(s_ - .01)); a = nz(tx - (tx @ tg) * tg); b = np.cross(tg, a)
            for j in range(seg):
                th = j / seg * math.tau; rr = fn(t, s_, th); V.append(p + a * math.cos(th) * rr * 1.10 + b * math.sin(th) * rr * .92)
        F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(m_ - 1) for j in range(seg)]; out.append((slot, A(V, 'f4'), F))
    lip = lambda t, h_, e=.12: h_ * min(1, t / e, (1 - t) / e) ** .5 if 0 < t < 1 else -2.
    sleeve('leather', -.10, .10, 11, lambda t, s_, th: 27.2 + (1.2 * math.sin(t * 22) * math.sin(math.pi * t)))
    sleeve('clothB', -.035, .045, 6, lambda t, s_, th: 27.6 + lip(t, 2.3) + (.35 * math.cos(th * 34)))
    ph = rng.uniform(0, 6.28, 6)
    def fold(t, s_, th):
        x = s_ * L; env = .35 + .65 * math.exp(-t * 2.4); f_ = math.sin(x / 7.2 + 1.5 * math.sin(th + ph[0]) + .7 * math.sin(2 * th + ph[1])); g_ = math.sin(x / 12.5 - 1.9 * math.sin(th + ph[2]) + ph[3]); hh = 1 - abs(f_) ** .62
        return rs(s_) + 3.2 + env * (5.2 * hh - 1.8 + 1.9 * g_) + 1.0 * math.sin(3 * th + ph[4] + x / 30) - (4.5 * (1 - t / .025) if t < .025 else 0) + 1.6 * math.exp(-((t - .045) / .02) ** 2)
    sleeve('clothA', .075, 1.0, 34, fold, 28)
    # bracelet : deux coques rapportées sur la manche, visibles du joueur
    def shell(slot, s0, s1, a0, a1, off, th_, m_=7, k_=9):
        V, F = [], []
        for i in range(m_):
            t = i / (m_ - 1); s_ = s0 + (s1 - s0) * t; p = path(s_); tg = nz(path(s_ + .01) - path(s_ - .01)); a = nz(tx - (tx @ tg) * tg); b = np.cross(tg, a)
            for j in range(k_):
                v = j / (k_ - 1); an = a0 + (a1 - a0) * v; ed = min(t, 1 - t, v, 1 - v); rr = rs(s_) + off + (th_ if ed > 1e-6 else th_ - 1.1) + .8 * math.sin(math.pi * v); V.append(p + a * math.cos(an) * rr * 1.10 + b * math.sin(an) * rr * .92)
        I = lambda i, j: i * k_ + j; F = [(I(i, j), I(i, j + 1), I(i + 1, j + 1), I(i + 1, j)) for i in range(m_ - 1) for j in range(k_ - 1)]
        rim = [I(0, j) for j in range(k_)] + [I(i, k_ - 1) for i in range(1, m_)] + [I(m_ - 1, j) for j in range(k_ - 2, -1, -1)] + [I(i, 0) for i in range(m_ - 2, 0, -1)]; b0 = len(V); c_ = path((s0 + s1) / 2)
        for i in rim: V.append(V[i] + nz(path(s0 + (s1 - s0) * (i // k_) / (m_ - 1)) - V[i]) * (th_ + 5))
        M = len(rim); F += [(rim[(i + 1) % M], rim[i], b0 + i, b0 + (i + 1) % M) for i in range(M)]
        out.append((slot, A(V, 'f4'), F))
    # orientation vers l'œil : haut et arrière de l'avant-bras
    s_ = .4; tg = nz(path(.41) - path(.39)); a = nz(tx - (tx @ tg) * tg); b = np.cross(tg, a); eye = nz(A([-.35 * side, 1., -.3])); an = math.atan2(eye @ b / .92, eye @ a / 1.10)
    shell('trim', .24, .56, an - .80, an + .80, 6.5, 2.2); shell('dark', .29, .51, an - .46, an + .46, 8.2, 1.9); shell('neon', .33, .345, an - .34, an + .34, 9.4, 1.6, 3, 7); shell('metal', .40, .47, an - .30, an + .02, 9.4, 1.5, 4, 5); shell('trim', .62, .72, an - 1.0, an + 1.0, 6.5, 2.0, 4, 11)
    bpy.data.objects.remove(ob); return out


def orient(parts):
    """Remet les faces vers l'extérieur, par volume signé de chaque pièce."""
    done = []
    for slot, V, F in parts:
        c = V.mean(0); vol = sum(float(np.dot(np.cross(V[f[0]] - c, V[f[i]] - c), V[f[i + 1]] - c)) for f in F for i in range(1, len(f) - 1))
        done.append((slot, V, F if vol > 0 else [tuple(reversed(f)) for f in F]))
    return done


REST = dict(index=[0, .5, .8, .5], middle=[0, .9, 1.1, .7], ring=[0, .95, 1.1, .7], pinky=[0, .95, 1.1, .7], thumb=[-.4, .1, 0, .2, .3])
LEAN = -.22; PV = [0, -16, -50]
# volumes que les armes respectent au millimètre près (voir weapons.py)
GRIP = rbox([0, -70, -50], [15, 56, 21.5], 11, LEAN, PV); FRAME = rbox([0, 8, 30], [14.5, 24, 92], 4); BACK = rbox([0, 18, -70], [14.5, 22, 50], 6); GUARD = rbox([0, -27, -3], [5, 15, 33], 4)
HGUARD = rbox([0, 14, 0], [21, 22, 160], 8); HEAVY = rbox([0, 18, 0], [28, 30, 160], 10)

HILT = rbox([0, -67, -31], [12.5, 62, 15], 11, -.277, [0, -67, -31]); HGUARD_BLADE = rbox([0, -8, -13], [24, 6, 14], 4)


def families(H):
    c, s = math.cos(.22), math.sin(.22); up = A([0, c, s]); fw = A([0, -s, c]); rt = A([1., 0, 0]); out = {}
    turn = lambda v, ax, a: rot(ax, a) @ v
    # droite : poignée pistolet, index allongé contre la carcasse, pouce à gauche
    y = .50; F = turn(fw, up, y); D = turn(rt, up, y); base = A([0, -16, -50]) + up * -38
    R = {}; EL = [78, -170, -330]
    def add(key, sol, elbow, side, solid=None):
        print(key); q, r, place = sol; print('  poignet', np.round(place(H.lbs(A([[4., 0, 0]]), np.eye(16)[[0]], q), r)[0]).tolist()); R[key] = (q, r, place, elbow, side)
    add('grip', solve(H, (base + D * 21 - F * 6, up, D, F), Solid([GRIP, FRAME, BACK, GUARD]), {**REST, 'index': [.0, .35, .35, .15], 'thumb': [-.9, .1, 0, .25, .35]}, goal={'index': [22.5, -17, 46], 'thumb': [-23, -27, -12]}, root_sd=(6, 5, 7, .12, .15, .15)), EL, 1)
    # gauche en coupe autour de la droite
    q, r, place = R['grip'][:3]; other = (place(H.lbs(H.P * 1. , H.W, q), r), [tuple(reversed(f)) for f in H.F]); y = .45
    F = turn(A([0, -.25, 1.]), A([0, 1., 0]), y); F = nz(F); D = nz(np.cross(F, A([0, 1., 0]))); T = nz(np.cross(D, F)); T = T if T[1] > 0 else -T; D = D if D[0] < 0 else -D
    add('cup', solve(H, (A([-31, -58, -30]) + D * 6 - F * 8, T, D, F), Solid([GRIP, FRAME, BACK, GUARD, other]), {**REST, 'thumb': [-.7, .0, 0, .15, .2]}, goal={'thumb': [-22, -19, 40]}, root_sd=(6, 6, 6, .15, .15, .15), seed=11), [-172, -200, -240], -1)
    # gauche sous le garde-main, étroit puis large
    for key, vol, b_, w in (('fore', HGUARD, -8, 21), ('foreh', HEAVY, -12, 28)):
        a_ = .55; F = A([math.cos(a_), 0, math.sin(a_)]); T = A([-math.sin(a_), 0, math.cos(a_)]); D = A([0, -1., 0]); t_ = rot(T, .38); F, D = t_ @ F, t_ @ D
        if D[0] > 0: t_ = rot(T, -.76); F, D = t_ @ F, t_ @ D
        add(key, solve(H, (A([-4, b_, 0]) + D * 19 - F * 14, T, D, F), Solid([vol]), {**REST, 'index': [0, .6, .7, .4], 'middle': [0, .7, .7, .4], 'ring': [0, .75, .7, .4], 'pinky': [0, .8, .7, .4], 'thumb': [.05, .45, -.3, .08, .10]}, goal={'thumb': [-w - 8, 6, 74]}, root_sd=(5, 4, 5, .12, .12, .12), seed=5), [-172, -168, -240], -1)
    # droite refermée sur un manche
    ax = nz(A([0, 95., 27])); fw = A([0, -ax[2], ax[1]]); y = .50; F = turn(fw, ax, y); D = turn(rt, ax, y); O = A([0, -16, -16]) - ax * 54
    add('haft', solve(H, (O + D * 21 - F * 4, ax, D, F), Solid([HILT, HGUARD_BLADE]), {**REST, 'thumb': [-1.0, .2, 0, .5, .6]}, goal={'thumb': [-21, -52, 0]}, root_sd=(6, 5, 7, .12, .15, .15), seed=9), EL, 1)
    return R


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); H = Hand(sys.argv[1]); data = {}
    for key, (q, r, place, elbow, side) in families(H).items():
        g = orient(glove(H, q, place, r, None, elbow, side, 3, 4400 if side > 0 else 3600)); print(key, sum(len(f) - 2 for _, _, F in g for f in F), 'triangles')
        for i, (slot, V, F) in enumerate(g):
            T = A([(f[0], f[k], f[k + 1]) for f in F for k in range(1, len(f) - 1)], 'u2'); data[f'{key}/{i:03d}/{slot}/v'] = np.round(V * 64).astype('i2'); data[f'{key}/{i:03d}/{slot}/f'] = T
    np.savez_compressed(sys.argv[2], **data)
