"""Massilia v0.79 : outils de forme des véhicules (surfaces de subdivision, découpe par isolignes, petites pièces biseautées).

Repère Blender : X côté, -Y avant, Z haut. Toutes les pièces vont dans un Bag (sommets, triangles, matière) ;
les normales sont pondérées par l'aire, arêtes vives gardées, ce qui donne des biseaux nets sans facettes.
"""
import math
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon
import kit

SL = {n: i for i, n in enumerate(kit.SLOTS)}
A3 = lambda v: np.asarray(v, 'f8')


def unit(v):
    v = np.asarray(v, 'f8')
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def lerp(a, b, t):
    return a + (b - a) * t


def clamp(v, a=0., b=1.):
    return np.minimum(np.maximum(v, a), b)


def smooth(a, b, v):
    t = clamp((np.asarray(v, 'f8') - a) / (b - a))
    return t * t * (3 - 2 * t)


def autonormals(V, F, angle=38., faceN=None):
    """Normales de coin : moyenne pondérée par l'aire des faces voisines sous l'angle limite. Rend V, N, F dédoublés au besoin."""
    e1, e2 = V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]
    c = np.cross(e1, e2); ar = np.linalg.norm(c, axis=1); fn = c / (ar[:, None] + 1e-18)
    m = len(F); vid = F.reshape(-1); fid = np.repeat(np.arange(m), 3)
    o = np.argsort(vid, kind='stable'); sv = vid[o]
    start = np.r_[0, np.flatnonzero(np.diff(sv)) + 1]; cnt = np.diff(np.r_[start, len(sv)])
    k = np.repeat(cnt, cnt); s0 = np.repeat(start, cnt)
    a = np.repeat(np.arange(len(sv)), k)
    b = np.repeat(s0, k) + (np.arange(k.sum()) - np.repeat(np.r_[0, np.cumsum(k)[:-1]], k))
    ca, cb = o[a], o[b]; fa, fb = fid[ca], fid[cb]
    ok = (np.einsum('ij,ij->i', fn[fa], fn[fb]) > math.cos(math.radians(angle))) | (fa == fb)
    ca, cb, fb = ca[ok], cb[ok], fb[ok]
    src = fn[fb] if faceN is None else faceN[cb]
    w = ar[fb] + 1e-14
    N = np.stack([np.bincount(ca, src[:, q] * w, 3 * m) for q in range(3)], 1)
    N = unit(N)
    key = np.concatenate([vid[:, None], np.round(N * 24 + .137)], 1).astype('i8')   # normales voisines réunies
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    M = unit(np.stack([np.bincount(inv, N[:, q], len(first)) for q in range(3)], 1)); return V[vid[first]], M, inv.reshape(-1, 3)


def frame(axis, up=(0, 0, 1)):
    """Matrice 3x3 dont la colonne 2 suit `axis`."""
    z = unit(axis); u = A3(up)
    if abs(z @ unit(u)) > .97:
        u = A3((0, 1, 0)) if abs(z[1]) < .9 else A3((1, 0, 0))
    x = unit(np.cross(u, z)); return np.stack([x, np.cross(z, x), z], 1)


def euler(rx=0, ry=0, rz=0):
    r = [math.radians(v) for v in (rx, ry, rz)]
    return np.array((Matrix.Rotation(r[2], 3, 'Z') @ Matrix.Rotation(r[1], 3, 'Y') @ Matrix.Rotation(r[0], 3, 'X')))


def hidden(V, F, rays=9):
    """Faces enfouies : dans toutes les directions, le premier obstacle est vu par son envers."""
    tree = BVHTree.FromPolygons(V.tolist(), F.tolist(), all_triangles=True); c = V[F].mean(1); n = unit(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])); out = np.zeros(len(F), bool)
    i = np.arange(rays) + .5; r, a = np.sqrt(i / rays) * .96, i * 2.399963; D = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1)
    up = np.where(np.abs(n[:, 2:3]) < .9, [[0, 0, 1.]], [[1., 0, 0]]); T = unit(np.cross(up, n)); B = np.cross(n, T); W = np.array([(1, 1, 1), (.9, .05, .05), (.05, .9, .05), (.05, .05, .9), (.46, .46, .08), (.08, .46, .46), (.46, .08, .46)]); W /= W.sum(1, keepdims=True); O = (np.einsum('kj,fjc->fkc', W, V[F]) + n[:, None] * 1.5e-4).tolist(); D = [tuple(d) for d in D]
    for q in range(len(F)):
        t, b, m = T[q], B[q], n[q]; dirs = [Vector(t * x + b * y + m * z) for x, y, z in D]
        for o in O[q]:   # une grande face n'est retirée que si tous ses points témoins sont enfouis
            o = Vector(o); seen = False
            for d in dirs:
                h = tree.ray_cast(o, d, 12)
                if h[3] is None or h[1].dot(d) < 0:
                    seen = True; break
            if seen:
                break
        else:
            out[q] = True
    return out


class Bag:
    """Panier de pièces : triangles, matières, normales calculées à la fin."""

    def __init__(self):
        self.raw, self.done = [], []

    def add(self, part, slot, at=(0, 0, 0), R=None, scale=None, sym=False, angle=47.):
        if isinstance(part, Soft): angle = 62.
        V, F = part; V = A3(V); F = np.asarray(F, 'i8').reshape(-1, 3)
        if scale is not None:
            V = V * A3(scale)
            if np.prod(np.broadcast_to(A3(scale), 3)) < 0:
                F = F[:, ::-1]
        if R is not None:
            V = V @ A3(R).T
        V = V + A3(at)
        s = np.full(len(F), SL[slot]) if isinstance(slot, str) else np.asarray(slot)
        self.raw.append((V, F, s, angle))
        if sym:
            self.raw.append((V * [-1, 1, 1], F[:, ::-1], s, angle))
        return self

    def add_done(self, V, N, F, s, sym=False):
        self.done.append((A3(V), A3(N), np.asarray(F), np.asarray(s)))
        if sym:
            self.done.append((A3(V) * [-1, 1, 1], A3(N) * [-1, 1, 1], np.asarray(F)[:, ::-1], np.asarray(s)))

    def merge(self, other, at=(0, 0, 0), R=None, scale=None, sym=False):
        for V, F, s, a in other.raw:
            self.add((V, F), s, at, R, scale, sym, a)
        return self

    def arrays(self):
        out = list(self.done)
        byang = {}
        for V, F, s, a in self.raw:
            byang.setdefault(a, []).append((V, F, s))
        for a, L in byang.items():
            base, vs, fs, ss = 0, [], [], []
            for V, F, s in L:
                vs.append(V); fs.append(F + base); ss.append(s); base += len(V)
            V, F, s = np.concatenate(vs), np.concatenate(fs), np.concatenate(ss)
            ar = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); k = ar > 1e-11
            out.append((*autonormals(V, F[k], a), s[k]))
        base, vs, ns, fs, ss = 0, [], [], [], []
        for V, N, F, s in out:
            vs.append(V); ns.append(N); fs.append(F + base); ss.append(s); base += len(V)
        return np.concatenate(vs), np.concatenate(ns), np.concatenate(fs), np.concatenate(ss)

    def bounds(self):
        V = np.concatenate([q[0] for q in self.raw + self.done]); return V.min(0), V.max(0)

    def transform(self, fn):
        """Déforme toutes les pièces non figées (avant calcul des normales)."""
        self.raw = [(fn(V), F, s, a) for V, F, s, a in self.raw]

    def object(self, name='modele', cull=True):
        V, N, F, s = self.arrays()
        if cull:
            k = ~hidden(V, F); F, s = F[k], s[k]; print('faces cachées retirées', int((~k).sum()), 'sur', len(k))
            u, inv = np.unique(F, return_inverse=True); V, N, F = V[u], N[u], inv.reshape(-1, 3)
        me = bpy.data.meshes.new(name)
        me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype('f4').reshape(-1))
        me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype('i4').reshape(-1))
        me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 3, dtype='i4'))
        used = np.unique(s); lut = np.zeros(64, 'i4'); lut[used] = np.arange(len(used))
        for u in used:
            me.materials.append(kit.mat(kit.SLOTS[u]))
        me.polygons.foreach_set('material_index', lut[s])
        me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
        me.update(calc_edges=True)
        me.normals_split_custom_set_from_vertices(N.astype('f4').tolist())
        return kit.link(bpy.data.objects.new(name, me))


# ---------------------------------------------------------------- petites pièces
class Soft(tuple):
    """Pièce à chanfreins fondus : faces planes, arêtes lissées, sommets communs."""


def rbox(size, r=.004, taper=1.):
    """Boîte de demi-dimensions `size`, arêtes biseautées ; `taper` : échelle du dessus (z+)."""
    s = A3(size); r = min(r, .49 * 2 * s.min()); V = []; idx = {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                for ax in range(3):
                    p = s - r; p[ax] = s[ax]; idx[sx, sy, sz, ax] = len(V)
                    q = p * [sx, sy, sz]
                    if sz > 0:
                        q = q * [taper, taper, 1]
                    V.append(q)
    F = []; S = (-1, 1)
    sg = lambda ax, u, v, w: tuple({ax: u, (ax + 1) % 3: v, (ax + 2) % 3: w}[i] for i in range(3))
    for ax in range(3):
        for u in S:
            q = [idx[(*sg(ax, u, v, w), ax)] for v, w in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            if u < 0:
                q = q[::-1]
            F += [q[:3], [q[0], q[2], q[3]]]
        b = (ax + 1) % 3; c = (ax + 2) % 3
        for v in S:
            for w in S:
                p0, p1 = sg(ax, -1, v, w), sg(ax, 1, v, w)
                q = [idx[(*p0, b)], idx[(*p1, b)], idx[(*p1, c)], idx[(*p0, c)]]
                if v * w > 0:
                    q = q[::-1]
                F += [q[:3], [q[0], q[2], q[3]]]
    for sx in S:
        for sy in S:
            for sz in S:
                t = [idx[sx, sy, sz, a] for a in range(3)]
                F.append(t if sx * sy * sz > 0 else t[::-1])
    return Soft(orient(np.array(V), np.array(F)))


def orient(V, F):
    """Tourne chaque face vers l'extérieur d'une pièce convexe centrée."""
    c = V.mean(0); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); m = V[F].mean(1) - c
    f = np.einsum('ij,ij->i', n, m) < 0; F = F.copy(); F[f] = F[f][:, ::-1]
    return V, F


def grid_faces(n, m, closeu=False, closev=False, flip=False):
    a = []
    N, M = n if closeu else n - 1, m if closev else m - 1
    i, j = np.meshgrid(np.arange(N), np.arange(M), indexing='ij'); i, j = i.reshape(-1), j.reshape(-1)
    I, J = (i + 1) % n, (j + 1) % m
    q = np.stack([i * m + j, I * m + j, I * m + J, i * m + J], 1)
    F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
    return F[:, ::-1] if flip else F


def lathe(profile, seg=24, a0=0., a1=360., closed=False):
    """Révolution autour de Z d'un profil (rayon, z) parcouru de bas en haut à l'extérieur."""
    P = A3(profile); full = abs(a1 - a0 - 360) < 1e-6; n = seg if full else seg + 1
    t = np.radians(a0 + (a1 - a0) * np.arange(n) / seg)
    V = np.stack([np.outer(np.cos(t), P[:, 0]), np.outer(np.sin(t), P[:, 0]), np.tile(P[:, 1], (n, 1))], 2).reshape(-1, 3)
    return V, grid_faces(n, len(P), full, closed)


def disc(r, h, b=.002, seg=24, hole=0., b2=None):
    """Cylindre biseauté d'axe Z, de -h à h ; percé si `hole`."""
    b2 = b if b2 is None else b2
    if hole:
        return lathe([(hole, -h + b), (hole + b, -h), (r - b, -h), (r, -h + b), (r, h - b2), (r - b2, h), (hole + b2, h), (hole, h - b2)], seg, closed=True)
    return lathe([(1e-6, -h), (r - b, -h), (r, -h + b), (r, h - b2), (r - b2, h), (1e-6, h)], seg)


def ring(R, r, seg=32, m=10, squash=1.):
    t = np.arange(m) * 2 * np.pi / m
    return lathe(np.stack([R + r * np.cos(t), r * squash * np.sin(t)], 1), seg, closed=True)


def fillet(poly, r=.01, n=4):
    """Arrondit les coins d'un polygone ; r : rayon commun ou un par coin."""
    P = A3(poly); k = len(P); rr = np.broadcast_to(np.asarray(r, 'f8'), k); out = []
    for i in range(k):
        a, p, b = P[i - 1], P[i], P[(i + 1) % k]; u, v = a - p, b - p; lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        if rr[i] <= 0 or lu < 1e-9 or lv < 1e-9:
            out.append(p); continue
        u, v = u / lu, v / lv; c = clamp(u @ v, -1, 1); half = math.acos(c) / 2
        if half > 1.55:
            out.append(p); continue
        d = min(rr[i] / math.tan(half), lu * .48, lv * .48); p0, p1 = p + u * d, p + v * d
        for t in np.linspace(0, 1, n + 1):
            out.append((1 - t) ** 2 * p0 + 2 * t * (1 - t) * p + t * t * p1)
    return np.array(out)


def catmull(P, n=8, closed=False):
    P = A3(P)
    if len(P) < 3:
        return np.array([lerp(P[0], P[-1], t) for t in np.linspace(0, 1, n + 1)])
    Q = np.concatenate([P[-1:], P, P[:2]]) if closed else np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]])
    out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for t in np.arange(n) / n:
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not closed:
        out.append(P[-1])
    return np.array(out)


def tess(poly):
    t = tessellate_polygon([[Vector((p[0], p[1], 0)) for p in poly]])
    F = np.array(t, 'i8').reshape(-1, 3); a = A3(poly)
    s = (a[F[:, 1], 0] - a[F[:, 0], 0]) * (a[F[:, 2], 1] - a[F[:, 0], 1]) - (a[F[:, 1], 1] - a[F[:, 0], 1]) * (a[F[:, 2], 0] - a[F[:, 0], 0])
    F[s < 0] = F[s < 0][:, ::-1]
    return F


def inset(poly, d):
    """Contour décalé vers l'intérieur (polygone direct)."""
    P = A3(poly); e = unit(np.roll(P, -1, 0) - P); n = np.stack([-e[:, 1], e[:, 0]], 1); n0 = np.roll(n, 1, 0)
    m = n + n0; k = np.einsum('ij,ij->i', m, n); return P + m * (d / np.maximum(k, .35))[:, None]


def ccw(P):
    P = A3(P); x, y = P.T; return P if (x * np.roll(y, -1) - y * np.roll(x, -1)).sum() > 0 else P[::-1]


def prism(poly, h, b=.003, back=True, h0=None):
    """Plaque découpée selon `poly` (XY), de z=-h (ou h0) à h, chant biseauté."""
    P = ccw(poly); n = len(P); I = inset(P, b); T = tess(P); lo = -h if h0 is None else h0
    L = [np.c_[I, np.full(n, h)], np.c_[P, np.full(n, h - b)], np.c_[P, np.full(n, lo + (b if back else 0))]]
    if back:
        L.append(np.c_[I, np.full(n, lo)])
    V = np.concatenate(L); F = [T]
    if back:
        F.append(T[:, ::-1] + 3 * n)
    i = np.arange(n); j = (i + 1) % n
    for k in range(len(L) - 1):
        a, c = k * n, (k + 1) * n
        F += [np.stack([a + i, c + i, c + j], 1), np.stack([a + i, c + j, a + j], 1)]
    return V, np.concatenate(F)


def frames(P, up=None, closed=False):
    P = A3(P); T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else unit(np.gradient(P, axis=0))
    if up is not None:
        U = unit(np.broadcast_to(A3(up), P.shape)); X = unit(np.cross(T, U)); return X, np.cross(X, T), T
    x = frame(T[0])[:, 0]; X = []
    for t in T:
        x = unit(x - t * (x @ t)); X.append(x)
    X = np.array(X); return X, np.cross(T, X) * 1., T


def sweep(path, prof, up=None, closed=False, caps=True, scale=None):
    """Balaye un profil fermé (x latéral, y selon la normale) le long d'un chemin."""
    P = A3(path); X, Y, T = frames(P, up, closed); q = ccw(prof); m = len(q); k = np.ones(len(P)) if scale is None else np.broadcast_to(scale, len(P))
    V = (P[:, None] + X[:, None] * (q[:, 0] * k[:, None])[:, :, None] + Y[:, None] * (q[:, 1] * k[:, None])[:, :, None]).reshape(-1, 3)
    # X × Y = -T quand la normale est imposée : le sens dépend du repère
    s = np.einsum('ij,ij->i', np.cross(X, Y), T).mean() > 0
    F = [grid_faces(len(P), m, closed, True, flip=not s)]
    if caps and not closed:
        t = tess(q); a = (len(P) - 1) * m
        F += [t[:, ::-1] if s else t, (t if s else t[:, ::-1]) + a]
    return V, np.concatenate(F)


def tube(path, r, seg=8, n=0, closed=False, up=None):
    P = catmull(path, n, closed) if n else A3(path); t = np.arange(seg) * 2 * np.pi / seg + np.pi / seg
    r = np.asarray(r, 'f8'); c = np.stack([np.cos(t), np.sin(t)], 1)
    if r.ndim:
        r = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r)
    return sweep(P, c, up, closed, scale=r)


def rod(a, b, r, seg=10, r2=None, bev=.15):
    """Cylindre biseauté entre deux points."""
    a, b = A3(a), A3(b); d = b - a; L = np.linalg.norm(d); r2 = r if r2 is None else r2; e = min(r, r2) * bev
    V, F = lathe([(1e-6, 0), (r - e, 0), (r, e), (r2, L - e), (r2 - e, L), (1e-6, L)], seg)
    return V @ frame(d).T + a, F


def flat(w, h, b=.25):
    """Profil rectangulaire biseauté de largeur w et hauteur h, posé sur y=0."""
    e = min(w, h) * b
    if e <= 0:
        return A3([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)])
    return A3([(-w / 2, 0), (w / 2, 0), (w / 2, h - e), (w / 2 - e, h), (-w / 2 + e, h), (-w / 2, h - e)])


def loft(sections, capa=True, capb=True, closed=True):
    """Peau tendue sur des sections de même nombre de points (parcourues dans le sens direct vues depuis la fin)."""
    S = A3(sections); n, m = S.shape[:2]; F = [grid_faces(n, m, False, closed)]; V = [S.reshape(-1, 3)]
    if capa:
        V.append(S[:1].mean(1)); c = n * m; i = np.arange(m); F.append(np.stack([np.full(m, c), i, (i + 1) % m], 1))
    if capb:
        V.append(S[-1:].mean(1)); c = n * m + (1 if capa else 0); i = np.arange(m) + (n - 1) * m; F.append(np.stack([np.full(m, c), (np.arange(m) + 1) % m + (n - 1) * m, i], 1))
    V = np.concatenate(V); F = np.concatenate(F)
    c = V[F]; vol = np.einsum('ij,ij->i', c[:, 0] - V.mean(0), np.cross(c[:, 1] - V.mean(0), c[:, 2] - V.mean(0))).sum()
    return V, (F if vol > 0 else F[:, ::-1])


def oval(m=16, p=2.6):
    """Section superelliptique unité."""
    t = np.arange(m) * 2 * np.pi / m; c, s = np.cos(t), np.sin(t)
    return np.stack([np.sign(c) * abs(c) ** (2 / p), np.sign(s) * abs(s) ** (2 / p)], 1)


def spindle(rows, m=16, axis='y', n=0, caps=True):
    """Volume fuselé. rows : (position, x, z, demi-largeur, demi-hauteur, exposant) le long de Y."""
    R = A3([list(r) + [2.4] * (6 - len(r)) for r in rows])
    if n:
        R = catmull(R, n)
    S = [np.c_[r[1] + oval(m, max(r[5], 1.2))[:, 0] * r[3], np.full(m, r[0]), r[2] + oval(m, max(r[5], 1.2))[:, 1] * r[4]] for r in R]
    return loft(S, caps, caps)


def subdiv(V, F, level=2, crease=None):
    """Cage de subdivision Catmull-Clark. crease : {(a,b): poids}."""
    me = bpy.data.meshes.new('_c'); me.from_pydata([tuple(v) for v in A3(V).tolist()], [], [list(map(int, f)) for f in F]); ob = kit.link(bpy.data.objects.new('_c', me))
    if crease:
        at = me.attributes.new('crease_edge', 'FLOAT', 'EDGE'); w = np.zeros(len(me.edges), 'f4')
        for e in me.edges:
            k = tuple(sorted(e.vertices)); w[e.index] = crease.get(k, 0)
        at.data.foreach_set('value', w)
    md = ob.modifiers.new('s', 'SUBSURF'); md.levels = level; md.subdivision_type = 'CATMULL_CLARK'; md.use_limit_surface = False
    dg = bpy.context.evaluated_depsgraph_get(); m2 = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
    co = np.empty(len(m2.vertices) * 3, 'f4'); m2.vertices.foreach_get('co', co); co = co.reshape(-1, 3).astype('f8')
    q = np.empty(len(m2.loops), 'i4'); m2.loops.foreach_get('vertex_index', q); q = q.reshape(-1, 4)
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); bpy.data.meshes.remove(m2)
    d = np.linalg.norm(co[q[:, 0]] - co[q[:, 2]], axis=1) <= np.linalg.norm(co[q[:, 1]] - co[q[:, 3]], axis=1)
    T = np.where(d[:, None], q[:, [0, 1, 2, 0, 2, 3]], q[:, [1, 2, 3, 1, 3, 0]]).reshape(-1, 3)
    return co, T


def blob(size, level=2, crease=0., taper=None):
    """Bloc subdivisé, bombé."""
    V = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], 'f8')
    if taper is not None:
        V = taper(V)
    F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    c = {tuple(sorted((f[i], f[(i + 1) % 4]))): crease for f in F for i in range(4)} if crease else None
    return subdiv(V * A3(size), F, level, c)


def rblock(size, r=.02, n=3, taper=None):
    """Boîte à grands congés : vraies rondeurs de rayon r, faces planes."""
    s = A3(size); r = min(r, s.min() * .98); V, F, base = [], [], 0
    ax = lambda h: np.r_[-(h - r) - r * np.tan(np.linspace(1, 0, n + 1) * np.pi / 4), (h - r) + r * np.tan(np.linspace(0, 1, n + 1) * np.pi / 4)]
    for a in range(3):
        u, v = (a + 1) % 3, (a + 2) % 3; U, W = ax(s[u]), ax(s[v]); k, m = len(U), len(W)
        for e in (-1, 1):
            P = np.zeros((k * m, 3)); P[:, a] = e * s[a]; P[:, u] = np.repeat(U, m); P[:, v] = np.tile(W, k); I = np.clip(P, -(s - r), s - r); V.append(I + unit(P - I) * r); F.append(grid_faces(k, m, flip=e < 0) + base); base += k * m
    V = np.concatenate(V); F = np.concatenate(F); n_ = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); f = np.einsum('ij,ij->i', n_, V[F].mean(1)) < 0; F[f] = F[f][:, ::-1]
    return (V if taper is None else taper(V)), F


# ---------------------------------------------------------------- champs 2D
def sdpoly(P, poly):
    """Distance signée au polygone (négative dedans)."""
    P = A3(P); A = A3(poly); B = np.roll(A, -1, 0); d = np.full(len(P), 1e9); ins = np.zeros(len(P), bool)
    for a, b in zip(A, B):
        e = b - a; w = P - a; t = clamp((w @ e) / (e @ e + 1e-18)); q = w - t[:, None] * e; d = np.minimum(d, (q * q).sum(1))
        c = (a[1] > P[:, 1]) != (b[1] > P[:, 1])
        with np.errstate(divide='ignore', invalid='ignore'):
            ins ^= c & (P[:, 0] < (b[0] - a[0]) * (P[:, 1] - a[1]) / (b[1] - a[1]) + a[0])
    return np.where(ins, -1, 1) * np.sqrt(d)


def sdline(P, line):
    """Distance signée à une polyligne (signe : côté de la ligne)."""
    P = A3(P); A = A3(line); best = np.full(len(P), 1e9); out = np.zeros(len(P))
    for a, b in zip(A[:-1], A[1:]):
        e = b - a; L = np.sqrt(e @ e) + 1e-12; w = P - a; t = clamp((w @ e) / L ** 2); q = w - t[:, None] * e; d = np.sqrt((q * q).sum(1)); s = (w[:, 0] * e[1] - w[:, 1] * e[0]) / L
        k = d - 1e-6 * np.abs(s); m = k < best; best[m] = k[m]; out[m] = np.where(s[m] < 0, -1, 1) * d[m]
    return out


def thin(poly):
    """Finesse d'un contour : taille de maille utile pour le découper proprement."""
    P = A3(poly); x, y = P.T; a = abs((x * np.roll(y, -1) - y * np.roll(x, -1)).sum()) / 2; return float(clamp(1.7 * a / np.linalg.norm(P - np.roll(P, -1, 0), axis=1).sum(), .010, .08))


def tag(fn, fine):
    fn.fine = fine; return fn


class Chart:
    """Plan de travail posé sur une peau : coordonnées 2D → point et normale."""

    def __init__(self, V, N, F, fn, keep, mir=False):
        self.mir = mir; self.fn = fn; uv = fn(V); c = V[F].mean(1); k = keep(c, unit(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])))
        self.F = F[k]; self.V, self.N = V, N; self.uv = uv
        self.tree = BVHTree.FromPolygons([(float(a), float(b), 0.) for a, b in uv], self.F.tolist(), all_triangles=True)

    def at(self, a, b, lift=0.):
        if self.mir and a < 0:   # autre côté de la voiture
            p, n = self.at(-a, b, lift); return p * [-1, 1, 1], n * [-1, 1, 1]
        h = self.tree.ray_cast(Vector((a, b, 1)), Vector((0, 0, -1)), 3)
        if h[0] is None:
            h = self.tree.find_nearest(Vector((a, b, 0)))
        f = self.F[h[2]]; p = self.uv[f]; q = A3(h[0][:2])
        m = np.array([[p[1, 0] - p[0, 0], p[2, 0] - p[0, 0]], [p[1, 1] - p[0, 1], p[2, 1] - p[0, 1]]])
        try:
            u, v = np.linalg.solve(m, q - p[0])
        except np.linalg.LinAlgError:
            u = v = 0
        w = A3([1 - u - v, u, v]); n = unit(w @ self.N[f]); return w @ self.V[f] + n * lift, n

    def path(self, pts, lift=0., step=.03):
        """Chemin 2D (polyligne) projeté sur la peau : points et normales."""
        P = A3(pts); Q = [P[0]]
        for a, b in zip(P[:-1], P[1:]):
            k = max(1, int(np.ceil(np.linalg.norm(b - a) / step))); Q += [lerp(a, b, (i + 1) / k) for i in range(k)]
        r = [self.at(*q, lift) for q in Q]; return np.array([p for p, _ in r]), np.array([n for _, n in r])

    def strip(self, bag, pts, w, h, slot, lift=0., step=.03, b=.25, sym=False, closed=False, prof=None):
        P, N = self.path(np.concatenate([pts, pts[:1]]) if closed else pts, lift, step)
        if closed:
            P, N = P[:-1], N[:-1]
        bag.add(sweep(P, flat(w, h, b) if prof is None else prof, N, closed), slot, sym=sym)

    def put(self, bag, part, a, b, slot, lift=0., spin=0., up=(0, 0, 1), sym=False, scale=None):
        """Pose une pièce (Z vers l'extérieur, Y vers `up`) au point (a, b)."""
        p, n = self.at(a, b, lift); u = A3(up); y = unit(u - n * (u @ n)); x = np.cross(y, n); R = np.stack([x, y, n], 1)
        if spin:
            R = R @ euler(0, 0, spin)
        if isinstance(part, Bag):
            bag.merge(part, p, R, scale, sym)
        else:
            bag.add(part, slot, p, R, scale, sym)


# ---------------------------------------------------------------- peau découpée par isolignes
class Skin:
    """Surface dense (moitié x ≥ 0) sur laquelle les joints, vitres et poches sont découpés exactement sur leurs lignes."""

    def __init__(self, V, F, half=True):
        V = A3(V); F = np.asarray(F)
        if half:
            V[np.abs(V[:, 0]) < 1e-6, 0] = 0; F = F[V[F][:, :, 0].mean(1) > 1e-7]; F = self._pack(V, F)
        else:
            self.P = V; self.F = F
        self.half = half; self.ops = []; self.free = None; self.normals()

    def _pack(self, V, F):
        u, inv = np.unique(F.reshape(-1), return_inverse=True); self.P = V[u]; self.F = inv.reshape(-1, 3); return self.F

    def normals(self):
        V, F = self.P, self.F; c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        N = np.stack([np.bincount(F.reshape(-1), np.repeat(c[:, q], 3), len(V)) for q in range(3)], 1)
        if self.half:
            N[V[:, 0] < 1e-6, 0] = 0
        self.N = unit(N)

    def cut(self, fn, level=0.):
        """Ajoute des sommets sur la ligne fn = level."""
        P, F = self.P, self.F; f = fn(P) - level; f[np.abs(f) < 1.5e-4] = 0
        if self.free is None:
            self.free = np.ones(len(P), bool)
        # un sommet encore libre tout proche de la ligne y glisse : pas de triangle aiguille
        E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); E = E[(f[E[:, 0]] * f[E[:, 1]] < 0) & (np.abs(f[E[:, 0]] - f[E[:, 1]]) < 2.2 * np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1))]
        if len(E):
            E = np.unique(E, axis=0); E = np.concatenate([E, E[:, ::-1]]); a, b = E.T; t = f[a] / (f[a] - f[b]); ok = (t < .3) & self.free[a] & ((P[a, 0] > 0) | (P[b, 0] == 0) | (not self.half)) & (np.abs(f[b]) < 5)
            a, b, t = a[ok], b[ok], t[ok]; o = np.lexsort((t, a)); a, b, t = a[o], b[o], t[o]; _, i = np.unique(a, return_index=True); a, b, t = a[i], b[i], t[i][:, None]
            q = lerp(P[a], P[b], t); fm = fn(q) - level
            for _ in range(2):
                t = clamp(t[:, 0] + fm / np.where(np.abs(f[a] - f[b]) < 1e-9, 1, f[a] - f[b]), 0, .4)[:, None]; q = lerp(P[a], P[b], t); fm = fn(q) - level
            k = np.abs(fm) < 1e-4; a, b, t, q = a[k], b[k], t[k], q[k]; self.N[a] = unit(lerp(self.N[a], self.N[b], t)); P[a] = q; self.free[a] = False; f = fn(P) - level; f[np.abs(f) < 1.5e-4] = 0
        s = np.sign(f).astype(int)[F]; hit = (s.min(1) < 0) & (s.max(1) > 0)
        for i in range(3):   # saut du champ (bout de ligne, bord de zone) : pas une vraie traversée
            j = (i + 1) % 3; hit &= ~((s[:, i] * s[:, j] < 0) & (np.abs(f[F[:, i]] - f[F[:, j]]) >= 2.2 * np.linalg.norm(P[F[:, i]] - P[F[:, j]], axis=1)))
        if not hit.any():
            return
        T, s = F[hit], s[hit]; keep = F[~hit]
        E = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); E = np.unique(E, axis=0); E = E[f[E[:, 0]] * f[E[:, 1]] < 0]
        a, b = E.T; fa, fb = f[a], f[b]; lo, hi = np.zeros(len(E)), np.ones(len(E)); fl, fh = fa.copy(), fb.copy(); t = fa / (fa - fb)
        for _ in range(3):
            fm = fn(lerp(P[a], P[b], t[:, None])) - level; same = np.sign(fm) == np.sign(fl)
            lo, fl = np.where(same, t, lo), np.where(same, fm, fl); hi, fh = np.where(same, hi, t), np.where(same, fh, fm)
            t = lo + (hi - lo) * clamp(fl / np.where(np.abs(fl - fh) < 1e-12, 1e-12, fl - fh), .02, .98)
        base = len(P); key = a.astype('i8') * len(P) + b; self.free = np.r_[self.free, np.zeros(len(E), bool)]; self.P = np.concatenate([P, lerp(P[a], P[b], t[:, None])]); self.N = unit(np.concatenate([self.N, lerp(self.N[a], self.N[b], t[:, None])]))
        if self.half:
            z = (P[a, 0] == 0) & (P[b, 0] == 0); self.P[base:][z, 0] = 0
        order = np.argsort(key); sk = key[order]
        def mid(u, v):
            k = np.minimum(u, v).astype('i8') * len(P) + np.maximum(u, v); return base + order[np.searchsorted(sk, k)]
        out = [keep]; zero = (s == 0).any(1)
        T0, s0 = T[zero], s[zero]
        if len(T0):
            r = np.argmax(s0 == 0, 1); i = np.arange(len(T0)); z, u, v = T0[i, r], T0[i, (r + 1) % 3], T0[i, (r + 2) % 3]; m = mid(u, v)
            out += [np.stack([z, u, m], 1), np.stack([z, m, v], 1)]
        T1, s1 = T[~zero], s[~zero]
        if len(T1):
            lone = np.where(s1.sum(1) > 0, -1, 1); r = np.argmax(s1 == lone[:, None], 1); i = np.arange(len(T1)); z, u, v = T1[i, r], T1[i, (r + 1) % 3], T1[i, (r + 2) % 3]
            m, n = mid(z, u), mid(v, z); q = np.linalg.norm(self.P[m] - self.P[v], axis=1) < np.linalg.norm(self.P[n] - self.P[u], axis=1)
            out += [np.stack([z, m, n], 1), np.where(q[:, None], np.stack([m, u, v], 1), np.stack([m, u, n], 1)), np.where(q[:, None], np.stack([m, v, n], 1), np.stack([n, u, v], 1))]
        self.F = np.concatenate(out)

    def refine(self, fn, size):
        """Coupe en deux les arêtes plus longues que `size` au voisinage de fn = 0."""
        for _ in range(6):
            P, F = self.P, self.F; T = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E, inv = np.unique(np.sort(T, 1), axis=0, return_inverse=True); inv = inv.reshape(-1).reshape(3, -1).T
            m = P[E].mean(1); L = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1); mark = (L > size * 1.35) & (np.abs(fn(m)) < .55 * L + size * .3)
            if not mark.any():
                return
            if self.free is None: self.free = np.ones(len(P), bool)
            # arête la plus longue d'abord, pour garder des triangles bien formés
            l3 = L[inv]; far = np.argmax(l3, 1); any_ = mark[inv].any(1); mark[inv[np.arange(len(F)), far][any_]] = True
            new = np.full(len(E), -1); new[mark] = len(P) + np.arange(mark.sum()); a, b = E[mark].T
            self.P = np.concatenate([P, m[mark]]); self.N = unit(np.concatenate([self.N, self.N[a] + self.N[b]])); self.free = np.r_[self.free, self.free[a] | self.free[b]]
            out = []; M = new[inv]; c = (M >= 0).sum(1); out.append(F[c == 0])
            for k in range(3):   # une arête coupée
                q = (c == 1) & (M[:, k] >= 0); f, n = F[q], M[q, k]; u, v, w = f[:, k], f[:, (k + 1) % 3], f[:, (k + 2) % 3]; out += [np.stack([u, n, w], 1), np.stack([n, v, w], 1)]
                q = (c == 2) & (M[:, k] < 0); f = F[q]; u, v, w = f[:, k], f[:, (k + 1) % 3], f[:, (k + 2) % 3]; n1, n2 = M[q, (k + 1) % 3], M[q, (k + 2) % 3]; out += [np.stack([w, n2, n1], 1), np.stack([u, v, n1], 1), np.stack([u, n1, n2], 1)]
            q = c == 3; f, m3 = F[q], M[q]; out += [np.stack([f[:, 0], m3[:, 0], m3[:, 2]], 1), np.stack([f[:, 1], m3[:, 1], m3[:, 0]], 1), np.stack([f[:, 2], m3[:, 2], m3[:, 1]], 1), m3]
            self.F = np.concatenate(out)

    def shape(self, fn):
        """Déplace la surface de base : fn(P, N) → décalage."""
        self.P = self.P + fn(self.P, self.N)
        if self.half:
            self.P[self.P[:, 0] < 1e-6, 0] = 0
        self.normals()

    def slim(self, ratio):
        """Allège la peau selon sa courbure ; les normales restent celles de la surface dense."""
        tree = BVHTree.FromPolygons(self.P.tolist(), self.F.tolist(), all_triangles=True); P0, N0, F0 = self.P, self.N, self.F
        me = bpy.data.meshes.new('_s'); me.from_pydata(self.P.tolist(), [], self.F.tolist()); ob = kit.link(bpy.data.objects.new('_s', me)); g = ob.vertex_groups.new(name='g'); g.add([int(i) for i in np.flatnonzero(self.P[:, 0] > 1e-6)], 1, 'REPLACE')
        m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.vertex_group = 'g'; m.vertex_group_factor = 1; m.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get(); q = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg); q.calc_loop_triangles()
        co = np.empty(len(q.vertices) * 3, 'f4'); q.vertices.foreach_get('co', co); F = np.empty(len(q.loop_triangles) * 3, 'i4'); q.loop_triangles.foreach_get('vertices', F)
        bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); bpy.data.meshes.remove(q); P = co.reshape(-1, 3).astype('f8'); P[np.abs(P[:, 0]) < 1e-5, 0] = 0; N = np.empty_like(P)
        for i, p in enumerate(P):
            h = tree.find_nearest(Vector(p)); f = F0[h[2]]; a, b, c = P0[f]; w = np.cross(b - a, c - a); A = w @ w; r = A3(h[0]); u = np.cross(c - b, r - b) @ w / A; v = np.cross(a - c, r - c) @ w / A; N[i] = u * N0[f[0]] + v * N0[f[1]] + (1 - u - v) * N0[f[2]]
        if self.half: N[P[:, 0] == 0, 0] = 0
        self.P, self.F, self.N, self.free = P, F.reshape(-1, 3).astype('i8'), unit(N), None

    def hole(self, fn):
        self.cut(fn); m = fn(self.P[self.F].mean(1)) > 0; self.F = self.F[m]

    def border(self, fn, tol=2e-3):
        """Arêtes de bord sur la ligne fn = 0, orientées comme leur face."""
        F = self.F; E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); k = np.sort(E, 1); _, inv, c = np.unique(k, axis=0, return_inverse=True, return_counts=True)
        E = E[c[inv.reshape(-1)] == 1]; f = np.abs(fn(self.P)); return E[(f[E] < tol).all(1)]

    def op(self, fn, knots, slots, dir=None, band=False):
        self.ops.append((fn, knots, slots, dir, band))

    def groove(self, fn, w=.0030, depth=.016, b=.0038, slot='dark'):
        self.op(fn, [(-w - b, 0), (-w, -depth), (w, -depth), (w + b, 0)], [None, None, slot, None], None, True)

    def bake(self, bag, slot='paint', sym=True):
        """Découpe, creuse, colore, puis verse la peau dans le panier."""
        for fn, knots, slots, _, band in self.ops:
            if getattr(fn, 'fine', 1) < .08:
                self.refine(fn, fn.fine)
        for fn, knots, slots, _, band in self.ops:
            for f, _h in knots:
                self.cut(fn, f)
        P, N, F = self.P, self.N, self.F; H = np.zeros(len(P)); D = np.zeros((len(P), 3)); C = P[F].mean(1)
        S = np.full(len(F), SL[slot]) if isinstance(slot, str) else slot(C)
        for fn, knots, slots, d, band in self.ops:
            k = A3([q[0] for q in knots]); h = A3([q[1] for q in knots]); f = fn(P); m = f <= k[-1] + 2e-4
            if band: m &= f >= k[0] - 2e-4
            v = np.interp(f, k, h)
            if d is None:
                H[m] = v[m]; D[m] = 0
            else:
                H[m] = 0; D[m] = -v[m, None] * A3(d)
            g = fn(C); i = np.searchsorted(k, g); c = np.array([SL[s] if s else -1 for s in slots] + [-1])[i]; S = np.where(c >= 0, c, S)
        V = P + N * H[:, None] + D
        flat_ = (np.ptp(H[F], axis=1) < 1e-6) & (np.ptp(D[F], axis=1).max(1) < 1e-6)
        fn_ = unit(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]))
        cN = np.where(np.repeat(flat_, 3)[:, None], N[F.reshape(-1)], np.repeat(fn_, 3, 0))
        ar = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); k = ar > 1e-12
        F, S, cN = F[k], S[k], cN.reshape(-1, 3, 3)[k].reshape(-1, 3)
        v, n, f = autonormals(V, F, 40, cN)
        if self.half:
            z = v[:, 0] < 1e-6; n[z, 0] = 0; n = unit(n)
        bag.add_done(v, n, f, S, sym=sym)

    def chart(self, fn, keep, mir=True):
        return Chart(self.P, self.N, self.F, fn, keep, mir)
