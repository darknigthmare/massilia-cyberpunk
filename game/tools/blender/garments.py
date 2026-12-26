"""Garde-robe des habitants : vêtements coupés sur le corps, drapés par la physique de tissu, puis finis (bords-côtes,
cols, fermetures, poches, plaques).  python garments.py <corps.blend> <dossier .raw> [A-hoodie B-jeans …] [--vue=dossier]
Pièces et matières identiques à celles que `city-models.js` assemble et colore."""
import time
from cloth import *
import bodies

ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, 'f8') - a) / (b - a), 0, 1))
unit = lambda v: np.asarray(v, 'f8') / (np.linalg.norm(v) + 1e-12)
FRONT, BACK = -1, 1


class Fit:
    """Un corps, ses articulations et tout ce qu'il faut pour l'habiller."""

    def __init__(s, R, blend):
        s.R, s.J = R, bodies.rigs()[R]; J = s.J
        bpy.data.objects.remove(bpy.data.objects['corps_' + ('B' if R == 'A' else 'A')]); s.body = bpy.data.objects['corps_' + R]; s.P, s.W = coords(s.body), weights(s.body)
        s.big = R == 'B'; s.k = 1.0 if s.big else .92
        s.waist = J[0][2] + (.075 if s.big else .085); s.low = J[0][2] - (.085 if s.big else .075); s.neck = J[4][2]; s.crotch = J[16][2] - .055
        # mannequin des hauts : bassin épaissi de la place du pantalon
        m = link(s.body.copy()); m.data = s.body.data.copy(); m.name = 'mannequin'; s.dummy = m
        N = normals(m); t = 1 - ss(s.waist - .02, s.waist + .05, s.P[:, 2]); t *= (s.W[:, [9, 10, 11, 13, 14, 15]].sum(1) < .3)
        put(m, s.P + N * (.021 * t)[:, None])
        s.bust = s.cut(m, [9, 10, 11, 13, 14, 15]); s.nohand = s.cut(m, [11, 15])
        s.trunk = s.W[:, [0, 1, 2, 3, 4, 8, 12]].sum(1); s.legs = s.W[:, 16:24].sum(1)
        s.tree = None

    def cut(s, ob, bones):
        o = link(ob.copy()); o.data = ob.data.copy(); o.hide_render = True; k = s.W[:, bones].sum(1) > .5
        bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v in bm.verts if k[v.index]], context='VERTS'); bm.to_mesh(o.data); bm.free(); return o

    def wrist(s, side, t=1.):
        a = 9 if side > 0 else 13; J = s.J
        return J[a + 1] + (J[a + 2] - J[a + 1]) * t, unit(J[a + 2] - J[a + 1])

    def upper(s, side, t):
        a = 9 if side > 0 else 13; J = s.J
        return J[a] + (J[a + 1] - J[a]) * t, unit(J[a + 1] - J[a])

    def pose(s, ob, source=None, fixed=None):
        """Donne à un détail les os du corps ou de `source` au plus près, ou un os fixe."""
        for g in list(ob.vertex_groups):
            ob.vertex_groups.remove(g)
        for b in range(24):
            ob.vertex_groups.new(name=str(b))
        P = coords(ob)
        if fixed is not None:
            ob.vertex_groups[fixed].add(list(range(len(P))), 1., 'REPLACE'); return ob
        S, W = (coords(source), weights(source)) if source else (s.P, s.W)
        from scipy.spatial import cKDTree
        d, i = cKDTree(S).query(P, k=4); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True); Q = (W[i] * w[..., None]).sum(1)
        for b in range(24):
            for v in np.nonzero(Q[:, b] > .01)[0].tolist():
                ob.vertex_groups[b].add([v], float(Q[v, b]), 'REPLACE')
        return ob


# ------------------------------------------------------------------ outils de finition
def ray(tree, x, z, side, y0=1.):
    h = tree.ray_cast(Vector((x, side * y0, z)), Vector((0, -side, 0)), 3)
    return (np.array(h[0]), np.array(h[1])) if h[0] is not None else None


def girdle(T, z, a0=0., a1=2 * math.pi, n=120, c=(0, 0), closed=True, sm=8):
    """Tour du buste à la hauteur z, vu de l'intérieur (les manches ne comptent pas)."""
    C, N = [], []
    for a in np.linspace(a0, a1, n, endpoint=not closed):
        d = Vector((math.sin(a), -math.cos(a), 0)); h = T.ray_cast(Vector((c[0], c[1], z)), d, .30)
        if h[0] is not None:
            C.append(np.array(h[0])); N.append(np.array(d))
    C, N = np.array(C), np.array(N)
    for _ in range(sm):
        if closed:
            C = C * .5 + (np.roll(C, 1, 0) + np.roll(C, -1, 0)) * .25
        else:
            C[1:-1] = C[1:-1] * .5 + (C[:-2] + C[2:]) * .25
    return C, N


def neckhole(f, ob, r=.078, up=0.):
    """Encolure ronde au ras du cou : retire l'intérieur d'un cylindre et ramène le bord exactement dessus."""
    c = np.array([0, f.J[4][1] - .012]); R = np.array([r, r * 1.02]) * (1 if f.big else .90); g = lambda P: np.linalg.norm((P[:, :2] - c) / R, axis=1) - 1
    z0 = f.neck - .11; P = coords(ob); k = (g(P) < 0) & (P[:, 2] > z0)
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[v for v in bm.verts if k[v.index]], context='VERTS')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if len(v.link_faces) == 0], context='VERTS'); biggest(bm); bm.to_mesh(ob.data); bm.free()
    P = coords(ob); N = normals(ob); e = boundary(ob.data) & (g(P) < .5) & (P[:, 2] > z0)
    for i in np.nonzero(e)[0].tolist():
        q = (P[i, :2] - c) / R; t = q / np.linalg.norm(q) * R + c - P[i, :2]; n = N[i]; P[i, :2] += t; P[i, 2] -= (n[0] * t[0] + n[1] * t[1]) / n[2] if abs(n[2]) > .35 else 0
    put(ob, P); return ob


def socle(f, t, sm=40):
    """Volume lisse au-dessus des vêtements, pour poser sangles et tabliers."""
    o = link(f.bust.copy()); o.data = f.bust.data.copy(); put(o, smooth(coords(o) + normals(o) * t, neighbours(o.data), sm)); return o


def tree_of(ob):
    return BVHTree.FromObject(ob, bpy.context.evaluated_depsgraph_get())


def resample(P, step):
    P = np.asarray(P, 'f8'); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(2, int(d[-1] / step) + 1); t = np.linspace(0, d[-1], n)
    return np.stack([np.interp(t, d, P[:, i]) for i in range(3)], 1)


def ribbon(name, C, N, width, thick, slot, closed=False, sect=None, lift=0.):
    """Bande à bords arrondis le long de C (points) et N (normales). `sect` : profil (u de -1 à 1, hauteur de 0 à 1)."""
    C, N = np.asarray(C, 'f8'), np.asarray(N, 'f8'); n = len(C)
    T = np.roll(C, -1, 0) - np.roll(C, 1, 0) if closed else np.gradient(C, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; B = np.cross(T, N); B /= np.linalg.norm(B, axis=1, keepdims=True) + 1e-12
    sect = sect or [(-1, -.6), (-1, .55), (-.82, 1), (0, 1.06), (.82, 1), (1, .55), (1, -.6)]
    w = np.broadcast_to(np.asarray(width, 'f8'), (n,)); V = np.concatenate([C[:, None] + B[:, None] * (u * w / 2)[:, None, None] + N[:, None] * (h * thick + lift) for u, h in sect], 1).reshape(-1, 3)
    k = len(sect); F = [(i * k + j, i * k + j + 1, ((i + 1) % n) * k + j + 1, ((i + 1) % n) * k + j) for i in range(n if closed else n - 1) for j in range(k - 1)]
    if not closed:
        F += [tuple(range(k))[::-1], tuple(range((n - 1) * k, n * k))]
    ob = mesh(name, V.tolist(), F, slot); fix(ob); return shade(ob, 60)


def fix(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free(); return ob


def onto(tree, pts, side, lift=0.):
    """Projette des points (x, z) sur un vêtement, de face ou de dos."""
    C, N = [], []
    for x, z in pts:
        h = ray(tree, x, z, side)
        if h is None:
            continue
        n = h[1] if h[1][1] * side > 0 else -h[1]; C.append(h[0] + n * lift); N.append(n)
    C, N = np.array(C), np.array(N)
    if len(N) > 4:
        for _ in range(2):
            N[1:-1] = N[1:-1] * .5 + (N[:-2] + N[2:]) * .25; C[1:-1] = C[1:-1] * .6 + (C[:-2] + C[2:]) * .2
    return C, N / np.linalg.norm(N, axis=1, keepdims=True)


def line(tree, a, b, side, width, thick, slot, step=.012, lift=0., name='bande'):
    n = max(3, int(math.dist(a, b) / step)); C, N = onto(tree, [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)], side, lift)
    return ribbon(name, C, N, width, thick, slot)


def patch(tree, quad, side, thick, slot, step=.009, round_=.12, lift=0., puff=0., name='pièce'):
    """Pièce cousue : quadrilatère (x, z) aux coins adoucis, épaisse et bordée. `puff` : bombé central."""
    q = [np.array(v, 'f8') for v in quad]; nx = max(4, int(max(math.dist(q[0], q[1]), math.dist(q[3], q[2])) / step)); nz = max(4, int(max(math.dist(q[0], q[3]), math.dist(q[1], q[2])) / step)); V, F, idx = [], [], {}
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx * 2 - 1, j / nz * 2 - 1
            r = round_; m = max(abs(u), abs(v)); c = min(abs(u), abs(v)); sh = 1 - r * max(0, c - (1 - 2 * r)) * m   # rentre les coins
            U, V_ = (u * sh + 1) / 2, (v * sh + 1) / 2; p = (q[0] * (1 - U) + q[1] * U) * (1 - V_) + (q[3] * (1 - U) + q[2] * U) * V_
            h = ray(tree, p[0], p[1], side)
            if h is None:
                return None
            n = h[1] if h[1][1] * side > 0 else -h[1]; edge = 1 - max(abs(u), abs(v)); idx[i, j] = len(V)
            V.append(h[0] + n * (lift + thick * min(1, .25 + edge * 14) + puff * (1 - u * u) * (1 - v * v)))
    A = np.array(V).reshape(nz + 1, nx + 1, 3)
    for _ in range(3):
        A[1:-1, 1:-1] = A[1:-1, 1:-1] * .5 + (A[:-2, 1:-1] + A[2:, 1:-1] + A[1:-1, :-2] + A[1:-1, 2:]) * .125
    V = [tuple(p) for p in A.reshape(-1, 3)]
    for j in range(nz):
        for i in range(nx):
            F.append((idx[i, j], idx[i + 1, j], idx[i + 1, j + 1], idx[i, j + 1]))
    ob = mesh(name, V, F, slot)
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.y for f in bm.faces) * side < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    ed = [e for e in bm.edges if e.is_boundary]; r = bmesh.ops.extrude_edge_only(bm, edges=ed)
    for v in r['geom']:
        if isinstance(v, bmesh.types.BMVert):
            v.co += Vector((0, -side * (thick + lift + .004), 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()
    return shade(ob, 70)


def loops(ob):
    """Bords libres du vêtement, ordonnés, du plus bas au plus haut."""
    bm = bmesh.new(); bm.from_mesh(ob.data); E = {}
    for e in bm.edges:
        if e.is_boundary:
            a, b = (v.index for v in e.verts); E.setdefault(a, []).append(b); E.setdefault(b, []).append(a)
    P = np.array([v.co[:] for v in bm.verts]); bm.free(); out, seen = [], set()
    for s in E:
        if s in seen:
            continue
        L, cur, prev = [s], s, None; seen.add(s)
        while True:
            nx = [q for q in E[cur] if q != prev and (q not in seen or q == s)]
            if not nx or nx[0] == s:
                break
            prev, cur = cur, nx[0]; seen.add(cur); L.append(cur)
        if len(L) > 12:
            out.append(P[L])
    return sorted(out, key=lambda L: L[:, 2].mean())


def ring(L, n):
    """Boucle régulière de n points, dans le sens direct vu de dessus, départ à l'avant."""
    L = np.vstack([L, L[:1]]); Q = resample(L, np.linalg.norm(np.diff(L, axis=0), axis=1).sum() / n)[:-1]
    if len(Q) != n:
        t = np.linspace(0, len(Q), n, endpoint=False); Q = np.stack([np.interp(t, np.arange(len(Q) + 1), np.r_[Q[:, i], Q[0, i]]) for i in range(3)], 1)
    a = Q.mean(0); s = np.sum((Q[:, 0] - a[0]) * np.roll(Q[:, 1] - a[1], -1) - np.roll(Q[:, 0] - a[0], -1) * (Q[:, 1] - a[1]))
    Q = Q if s > 0 else Q[::-1]
    return np.roll(Q, -int(np.argmin(Q[:, 1])), 0)


def rib(L, axis, width, slot, name='bord-côte', n=None, thick=.004, tight=.10, count=None, rows=7):
    """Bord-côte tricoté : prolonge un bord le long de `axis`, resserré, avec ses côtes."""
    per = np.linalg.norm(np.diff(np.vstack([L, L[:1]]), axis=0), axis=1).sum(); count = count or int(per / .0085); n = count * 4; Q = ring(L, n); c = Q.mean(0); axis = unit(axis)
    for _ in range(int(n * .04)):
        Q = Q * .5 + (np.roll(Q, 1, 0) + np.roll(Q, -1, 0)) * .25
    fl = Q - ((Q - c) @ axis)[:, None] * axis; V, F = [], []; rad = fl - c; rad /= np.linalg.norm(rad, axis=1, keepdims=True)
    h0 = ((Q - c) @ axis)
    for j in range(rows + 2):
        t = min(j, rows) / rows; bulge = math.sin(math.pi * min(1, t * .96 + .04)) * .0035
        for i in range(n):
            r = .5 + .5 * math.cos(2 * math.pi * i / 4 + .4); inn = -.006 if j == rows + 1 else 0
            p = Q[i] * (1 - t) + (fl[i]) * t if t < 1 else fl[i]
            q = p + axis * (t * width) - rad[i] * (tight * .06 * ss(0, .35, t) + (thick if j == rows + 1 else 0)) + rad[i] * (bulge + .0016 * r * math.sin(math.pi * min(1, t + .1)))
            V.append(tuple(q + axis * inn))
    for j in range(rows + 1):
        for i in range(n):
            F.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    return shade(fix(mesh(name, V, F, slot)), 60)


def tube(name, P, r, slot, sides=8, closed=False):
    """Cordon rond le long d'une suite de points."""
    P = np.asarray(P, 'f8'); n = len(P); r = np.broadcast_to(np.asarray(r, 'f8'), (n,)); T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
    u = np.cross(T[0], (0, 0, 1.) if abs(T[0][2]) < .9 else (1., 0, 0)); V = []
    for i in range(n):
        u = unit(u - T[i] * (u @ T[i])); w = np.cross(T[i], u)
        V += [tuple(P[i] + (u * math.cos(a) + w * math.sin(a)) * r[i]) for a in np.arange(sides) * 2 * math.pi / sides]
    F = [(i * sides + j, i * sides + (j + 1) % sides, ((i + 1) % n) * sides + (j + 1) % sides, ((i + 1) % n) * sides + j) for i in range(n if closed else n - 1) for j in range(sides)]
    if not closed:
        F += [tuple(range(sides))[::-1], tuple(range((n - 1) * sides, n * sides))]
    return shade(fix(mesh(name, V, F, slot)), 60)


def bead(name, c, n, r, h, slot, sides=14):
    """Bouton ou rivet : pastille bombée."""
    c, n = np.asarray(c, 'f8'), unit(n); u = unit(np.cross(n, (0, 0, 1.) if abs(n[2]) < .9 else (1., 0, 0))); w = np.cross(n, u); V, F = [], []
    for rr, hh in ((1, -.4), (1, .55), (.86, 1), (.62, .72), (0, .7)):
        V += [tuple(c + (u * math.cos(a) + w * math.sin(a)) * r * rr + n * h * hh) for a in np.arange(sides) * 2 * math.pi / sides]
    for j in range(4):
        F += [(j * sides + i, j * sides + (i + 1) % sides, (j + 1) * sides + (i + 1) % sides, (j + 1) * sides + i) for i in range(sides)]
    ob = mesh(name, V, F, slot); bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free(); return shade(ob, 50)


def block(name, c, size, slot, bevel=.004, rot_=None, seg=2):
    """Boîtier biseauté."""
    x, y, z = (v / 2 for v in size); V = [(a * x, b * y, d * z) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    ob = fix(mesh(name, V, F, slot)); m = ob.modifiers.new('b', 'BEVEL'); m.width = min(bevel, min(size) * .45); m.segments = seg; m.harden_normals = False; apply(ob)
    ob.data.transform(Matrix.Translation(Vector(c)) @ (rot_.to_4x4() if rot_ else Matrix())); return shade(ob, 40)


def facing(n):
    """Rotation qui amène -Y (l'avant) sur la normale n, Z restant en haut."""
    y = -Vector(n).normalized(); x = y.cross(Vector((0, 0, 1))).normalized(); z = x.cross(y); return Matrix((x, y, z)).transposed()


def split(ob, plane_co, plane_no, front=True):
    """Coupe nette d'une moitié du vêtement par un plan, sans rien enlever."""
    bm = bmesh.new(); bm.from_mesh(ob.data); g = [f for f in bm.faces if (f.calc_center_median().y < 0) == front]; gs = set(g); geom = list(g) + list({e for f in g for e in f.edges}) + list({v for f in g for v in f.verts})
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=plane_co, plane_no=plane_no, dist=1e-5); bm.to_mesh(ob.data); bm.free()


def drop(ob, where):
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if where(f.calc_center_median())], context='FACES'); bm.to_mesh(ob.data); bm.free(); return ob


def recolor(ob, slot, where):
    ob.data.materials.append(mat(slot)); k = len(ob.data.materials) - 1
    for f in ob.data.polygons:
        if where(f.center):
            f.material_index = k


def refine(ob, t=.0035, levels=1, sm=1):
    """Après drapé : lisse la maille, double la finesse et donne son épaisseur aux bords."""
    P = coords(ob); put(ob, smooth(P, neighbours(ob.data), sm, .35)); m = ob.modifiers.new('fin', 'SUBSURF'); m.levels = levels; m.boundary_smooth = 'ALL'; apply(ob); hem(ob, t); return shade(ob, 65)


# ------------------------------------------------------------------ hauts
def under(f, P):
    """Sous la mâchoire : le col ne garde jamais un morceau de menton ou de cou."""
    return ~((P[:, 2] > f.neck + .055) & (np.abs(P[:, 0]) < .14))


def top(f, name, sleeve=1.0, ease=.02, belly=.012, arm=.006, length=0., slack=.075, bend=.12, frames=30, neck=0., relax=26, slot='clothA', hold_hem=True, tight=.0, neckw=.0, tension=12, body=None):
    J, big = f.J, f.big; hemz = f.low - length
    def keep(P, W):
        ok = (W[:, [5, 6, 7]].sum(1) < .6) & under(f, P) & (P[:, 2] > hemz - .03) & ~((W[:, 16:24].sum(1) > .75) & (P[:, 2] < f.crotch - .02))
        for s in (1, -1):
            c, d = f.upper(s, sleeve * 2) if sleeve < .5 else f.wrist(s, (sleeve - .5) * 2)
            side = (P[:, 0] * s > .1) & (W[:, [9, 10, 11] if s > 0 else [13, 14, 15]].sum(1) > .3); ok &= ~(side & (((P - c) @ d) > .02))
        return ok
    def es(P, W):
        return ease * f.k + belly * W[:, [0, 1, 2]].sum(1) + arm * W[:, [9, 10, 13, 14]].sum(1)
    cuts = [((0, 0, hemz), (0, 0, -1), lambda p: abs(p[0]) < .3 * 1 and p[2] < hemz + .09), ]
    for s in (1, -1):
        c, d = f.upper(s, sleeve * 2) if sleeve < .5 else f.wrist(s, (sleeve - .5) * 2)
        cuts.append((tuple(c), tuple(d), (lambda c, d: lambda p: (np.linalg.norm(np.cross(np.array(p) - c, d)) < .085) and (np.array(p) - c) @ d > -.05)(c, d)))
    ob = neckhole(f, shell(f.body, name, keep, es, relax, slot, cuts), .078 + neck)
    ends = [(f.upper(s, sleeve * 2) if sleeve < .5 else f.wrist(s, (sleeve - .5) * 2)) for s in (1, -1)]
    def pin(P):
        a = 1 - ss(.0, .035, P[:, 2] - hemz) if hold_hem else np.zeros(len(P))
        for c, d in ends:
            a = np.maximum(a, (1 - ss(.005, .04, -((P - c) @ d))) * (np.linalg.norm(P - c, axis=1) < .12) * (1 if sleeve >= .5 else .25))
        return np.maximum(a, 1 - ss(.012, .040, np.linalg.norm(P[:, :2] - np.array([0, f.J[4][1] - .012]), axis=1) - .078))
    b = body or f.nohand
    drape(ob, b, pin, frames, slack, bend, tension); clear_of(ob, b, .0035)
    return ob


def ends(f, ob):
    """Bords d'un haut : bas, poignets gauche et droit, encolure."""
    L = loops(ob); neck = max(L, key=lambda q: q[:, 2].mean() - 3 * abs(q[:, 0].mean())); hemL = min((q for q in L if abs(q[:, 0].mean()) < .06 and q is not neck), key=lambda q: q[:, 2].mean())
    return hemL, max(L, key=lambda q: q[:, 0].mean()), min(L, key=lambda q: q[:, 0].mean()), neck


def seams(f, ob, slot, w=.006, t=.0016, side=True, shoulder=True):
    """Surpiqûres : couture d'épaule, d'emmanchure et de côté."""
    T = tree_of(ob); out = []; J = f.J
    for s in (1, -1):
        # emmanchure : cercle autour de l'épaule
        c = J[9 if s > 0 else 13] + np.array([-.012 * s, 0, -.03]); C, N = [], []
        for a in np.linspace(0, 2 * math.pi, 44, endpoint=False):
            d = Vector((s * .10 * 0 + s * .28 * math.cos(a) * .55, math.sin(a), math.cos(a))).normalized(); h = T.ray_cast(Vector(c), d, .25)
            if h[0] is None:
                break
            n = np.array(h[1]); n = n if n @ np.array(d) > 0 else -n; C.append(np.array(h[0])); N.append(n)
        if len(C) == 44:
            C, N = np.array(C), np.array(N)
            for _ in range(6):
                C = C * .5 + (np.roll(C, 1, 0) + np.roll(C, -1, 0)) * .25; N = N * .5 + (np.roll(N, 1, 0) + np.roll(N, -1, 0)) * .25
            N /= np.linalg.norm(N, axis=1, keepdims=True); out.append(f.pose(ribbon('couture', C, N, w, t, slot, True), ob))
    return out


def neck_ring(L, n=96):
    Q = ring(L, n)
    for _ in range(8):
        Q = Q * .5 + (np.roll(Q, 1, 0) + np.roll(Q, -1, 0)) * .25
    return Q


def collar(f, ob, L, slot, stand=.030, fall=.045, gap=.10, spread=.02, thick=.003, open_=0.):
    """Col rabattu : pied de col puis tombant, ouvert devant sur `gap` (part du tour)."""
    n = 120; Q = neck_ring(L, n); c = Q.mean(0); t0 = np.arange(n) / n; keepi = [i for i in range(n + 1) if gap / 2 <= i / n <= 1 - gap / 2]; prof = [(0, 0), (.3, .004), (.7, .006), (1, .0075), (1.05, .012), (.92, .018), (.6, .024), (.2, .029), (-.12, .033)]; V, F = [], []
    for i in keepi:
        p = Q[i % n]; r = p - c; r[2] = 0; r = unit(r); fr = max(0, -r[1]) ** 3
        for u, o in prof:
            over = u if u <= 1.05 else 1; k = prof.index((u, o)); z = u * stand if k < 5 else stand * 1.05 - (1.05 - u) * fall * (1 + .55 * fr)
            V.append(tuple(p + r * (o * (1 + spread * 20 * fr * (k > 4)) + (.0 if k < 5 else .003)) + np.array([0, -(.012 * fr if k > 5 else 0), z]) - r * .006 * (k < 4)))
    m = len(prof); F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(len(keepi) - 1) for j in range(m - 1)]
    o = mesh('col', V, F, slot); s = o.modifiers.new('e', 'SOLIDIFY'); s.thickness = thick; s.offset = 0; s = o.modifiers.new('l', 'SUBSURF'); s.levels = 1; apply(o); fix(o); return f.pose(shade(o, 60), ob)


def hood(f, ob, L, slot, lining):
    """Capuche tombée dans le dos : un boudin plat et plissé autour du cou, lourd derrière."""
    n, m = 90, 22; Q = neck_ring(L, n); c = Q.mean(0); V, F = [], []; k = f.k
    for i in range(n + 1):
        p = Q[i % n]; a = i / n; b = math.sin(math.pi * a) ** 1.5; r = p - c; r[2] = 0; r = unit(r); w = .020 + .062 * b * k; h = .022 + .030 * b; dn = .085 * b * b * k
        for j in range(m):
            q = 2 * math.pi * j / m; cr = .007 * b * math.sin(a * 26 + math.sin(q * 2) * 1.4) + .006 * b * math.sin(a * 11 + q * 3)
            x = (1 - math.cos(q)) * .5; z = math.sin(q)
            V.append(tuple(p + r * (x * (w + cr) * 1.7 - .012) + np.array([0, 0, z * (h + cr) - x * dn + .012 + .010 * b])))
    F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n) for j in range(m)]
    o = fix(mesh('capuche', V, F, slot)); o.data.materials.append(mat(lining))
    for fa in o.data.polygons:
        j = fa.index % m
        if 8 * 0 <= j < 5 and fa.normal.z > .25:
            fa.material_index = 1
    s = o.modifiers.new('l', 'SUBSURF'); s.levels = 1; apply(o); return f.pose(shade(o, 80), ob)


def zipper(f, ob, x0, z0, z1, slot='metal', tape='trim', side=FRONT, width=.017, pull=True):
    T = tree_of(ob); C, N = onto(T, [(x0, z) for z in np.arange(z0, z1, .006)], side, .001); out = [f.pose(ribbon('ruban', C, N, width, .0022, tape), ob)]
    V, F = [], []                                   # dents, une par pas
    Q, M = onto(T, [(x0, z) for z in np.arange(z0 + .004, z1 - .004, .0042)], side, .0032); up = np.array([0, 0, 1.])
    for i, (p, n) in enumerate(zip(Q, M)):
        x = unit(np.cross(up, n)); u = np.cross(n, x); s = .0012 * (1 if i % 2 else -1); b = len(V)
        for a in (-1, 1):
            for e in (-1, 1):
                for d in (0, 1):
                    V.append(tuple(p + x * (a * .0030 + s) + u * e * .0011 + n * d * .0014))
        F += [tuple(b + q for q in t) for t in ((1, 5, 7, 3), (0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6))]
    out.append(f.pose(fix(mesh('dents', V, F, slot)), ob))
    if pull and len(Q):
        p, n = Q[-1], M[-1]; r = facing(n); out += [f.pose(block('curseur', p + n * .003, (.010, .006, .013), slot, .002, r), ob), f.pose(block('tirette', p + n * .006 + np.array([0, 0, -.018]), (.0055, .0022, .024), slot, .001, r), ob)]
    return out


def pocket(f, ob, x, z, w, h, slot='clothA', flap=True, side=FRONT, tilt=0., puff=.006, button=None):
    T = tree_of(ob); a = tilt; q = lambda dx, dz: (x + dx * math.cos(a) - dz * math.sin(a), z + dx * math.sin(a) + dz * math.cos(a)); out = []
    p = patch(T, [q(-w / 2, -h / 2), q(w / 2, -h / 2), q(w / 2, h / 2), q(-w / 2, h / 2)], side, .0028, slot, round_=.16, puff=puff)
    if p:
        out.append(p)
    if flap:
        T2 = tree_of(p) if p else T; g = patch(T, [q(-w * .53, h * .16), q(w * .53, h * .16), q(w * .53, h * .54), q(-w * .53, h * .54)], side, .003, slot, round_=.14, lift=.0035 + puff * .55)
        if g:
            out.append(g)
        if button:
            r = ray(T, *q(0, h * .26), side)
            if r:
                out.append(bead('pression', r[0] + r[1] * (.0062 + puff * .55), r[1], .0055, .0022, button))
    return [f.pose(o, ob) for o in out]


def buttons(f, ob, x, zs, slot='dark', side=FRONT, r=.0062, lift=.002):
    T = tree_of(ob); out = []
    for z in zs:
        h = ray(T, x, z, side)
        if h:
            n = h[1] if h[1][1] * side > 0 else -h[1]; out.append(f.pose(bead('bouton', h[0] + n * lift, n, r, .0024, slot), ob))
    return out


def inner(f, slot, wide=.16):
    """Haut de dessous visible dans l'ouverture d'une veste."""
    o = shell(f.dummy, 'dessous', lambda P, W: (W[:, [5, 6, 7]].sum(1) < .6) & (P[:, 1] < .02) & (np.abs(P[:, 0]) < wide) & (P[:, 2] > f.low + .02) & (W[:, [9, 10, 13, 14]].sum(1) < .25), lambda P, W: np.full(len(P), .0065), 14, slot, [((0, 0, f.neck + .012), (0, -.5, 1), lambda p: p[2] > f.neck - .08)])
    P = coords(o); N = normals(o); put(o, P + N * (.0016 * np.sin(P[:, 2] * 70 + np.sin(P[:, 0] * 30) * 2) * np.sin(P[:, 0] * 45 + 1))[:, None])
    m = o.modifiers.new('l', 'SUBSURF'); m.levels = 1; return shade(apply(o), 80)


def opening(f, ob, w0, w1, z0, z1):
    """Ouvre le devant : largeur w0 en bas (z0), w1 en haut (z1)."""
    for s in (1, -1):
        a, b = Vector((s * w0, 0, z0)), Vector((s * w1, 0, z1)); d = b - a; split(ob, a, Vector((d.z, 0, -d.x)).normalized())
    g = lambda z: w0 + (w1 - w0) * (z - z0) / (z1 - z0)
    drop(ob, lambda c: c.y < .0 and z0 < c.z and abs(c.x) < g(c.z) - 1e-4 and c.y < f.J[3][1])


def G_tee(f):
    o = top(f, 'tee', sleeve=.30, ease=.012, belly=.010, arm=.012, length=.02, slack=.055, bend=.08, frames=26)
    refine(o, .003); H, a, b, N = ends(f, o); T = tree_of(o)
    out = [o, f.pose(rib(N, (0, .12, .5), .016, 'clothB', tight=.05, thick=.003), o)]
    for L, s in ((a, 1), (b, -1)):
        out.append(f.pose(ribbon('ourlet', ring(L, 60) - f.upper(s, .6)[1] * .014, normal_ring(ring(L, 60)), .004, .0012, 'clothB', True), o))
    return out + seams(f, o, 'clothA', .005, .0012)


def normal_ring(Q):
    c = Q.mean(0); t = np.roll(Q, -1, 0) - np.roll(Q, 1, 0); r = Q - c; t /= np.linalg.norm(t, axis=1, keepdims=True); r -= (r * t).sum(1)[:, None] * t; return r / np.linalg.norm(r, axis=1, keepdims=True)


def cuffs(f, o, slot, width=.055, **k):
    H, a, b, N = ends(f, o); return [f.pose(rib(L, f.wrist(s)[1], width, slot, **k), o) for L, s in ((a, 1), (b, -1))], H, N


def G_shirt(f):
    o = top(f, 'shirt', .98, .012, .012, .008, .0, .065, .1, 28); split(o, Vector((.0, 0, 0)), Vector((1, 0, 0)))
    refine(o, .003); H, a, b, N = ends(f, o); T = tree_of(o); z0, z1 = f.low + .005, f.neck + .005
    out = [o, f.pose(line(T, (0, z0), (0, z1), FRONT, .032, .0024, 'clothA', name='patte'), o), collar(f, o, N, 'clothA')]
    out += buttons(f, o, 0, np.linspace(z0 + .05, z1 - .015, 7), 'clothB', r=.0055, lift=.0032)
    for L, s in ((a, 1), (b, -1)):
        d = f.wrist(s)[1]; R = ring(L, 64); out.append(f.pose(ribbon('poignet', R - d * .024, normal_ring(R), .052, .0032, 'clothA', True), o))
    return out + pocket(f, o, .075 * f.k, f.J[3][2] + .02, .085, .095, 'clothA', False, puff=.002) + seams(f, o, 'clothA')


def G_hoodie(f):
    o = top(f, 'hoodie', .96, .018, .014, .010, -.045, .085, .16, 30); refine(o, .004, sm=2); cu, H, N = cuffs(f, o, 'clothB', .058); T = tree_of(o); k = f.k; z = f.low + .13
    out = [o] + cu + [f.pose(rib(H, (0, 0, -1), .062, 'clothB', tight=.12), o), hood(f, o, N, 'clothA', 'clothB')]
    p = patch(T, [(-.135 * k, z - .075), (.135 * k, z - .075), (.085 * k, z + .085), (-.085 * k, z + .085)], FRONT, .0035, 'clothA', round_=.10, puff=.010)
    if p:
        out.append(f.pose(p, o))
    for s in (1, -1):                               # cordons
        C, M = onto(T, [(s * (.035 + .004 * math.sin(t * 9)), f.neck - .005 - t * .20) for t in np.linspace(0, 1, 26)], FRONT, .006); out.append(f.pose(tube('cordon', C, .0032, 'white'), o)); out.append(f.pose(tube('embout', C[-2:] + np.array([[0, 0, 0], [0, 0, -.018]]), .0042, 'white'), o))
    return out + seams(f, o, 'clothA')


def G_jacket(f):
    """Blouson court ouvert : bords-côtes, fermeture, empiècements, écusson lumineux."""
    o = top(f, 'jacket', .97, .024, .014, .012, -.05, .07, .5, 28, tension=20); refine(o, .005, sm=2); opening(f, o, .030, .060, f.low - .02, f.neck + .06); hem(o, .005); shade(o, 60)
    cu, H, N = cuffs_open(f, o); T = tree_of(o); k = f.k; out = [o, inner(f, 'white')] + cu; J = f.J
    for s in (1, -1):
        g = lambda z: .030 + .030 * (z - f.low + .02) / (f.neck + .08 - f.low); C, M = onto(T, [(s * (g(z) + .006), z) for z in np.arange(f.low + .055, f.neck + .0, .006)], FRONT, .001); out.append(f.pose(ribbon('fermeture', C, M, .012, .0035, 'metal'), o))
        out += pocket(f, o, s * .115 * k, J[2][2] - .02, .018, .125, 'clothB', False, tilt=-s * .28, puff=.001)
        out.append(f.pose(line(T, (s * .075, J[3][2] + .055), (s * .165 * k, J[3][2] + .045), FRONT, .010, .003, 'clothB'), o))
    q = patch(T, [(.085 * k, J[3][2] - .01), (.135 * k, J[3][2] - .01), (.135 * k, J[3][2] + .018), (.085 * k, J[3][2] + .018)], FRONT, .004, 'neon', step=.006)
    if q:
        out.append(f.pose(q, o))
    out.append(stand(f, o, 'clothB', .042)); b = patch(T, [(-.13 * k, J[3][2] - .06), (.13 * k, J[3][2] - .06), (.15 * k, J[3][2] + .07), (-.15 * k, J[3][2] + .07)], BACK, .003, 'clothB', round_=.05, step=.014)
    return [q for q in out + [b and f.pose(b, o)] if q] + seams(f, o, 'clothA', .007, .002)


def cuffs_open(f, o, slot='clothB', width=.05):
    """Poignets et bas d'un vêtement ouvert : le bas suit le bord sans se refermer."""
    T = tree_of(o); L = [q for q in loops(o)]; out = []
    for s in (1, -1):
        w = [q for q in L if q[:, 0].mean() * s > .15]
        if w:
            out.append(f.pose(rib(max(w, key=len), f.wrist(s)[1], width, slot), o))
    C, N = girdle(T, f.low + .066, .16, 2 * math.pi - .16, 150, closed=False)
    C = resample(C, .0022); a = np.arctan2(C[:, 0], -C[:, 1]); N = np.stack([np.sin(a), -np.cos(a), a * 0], 1); wave = .0016 * np.cos(np.arange(len(C)) * math.pi / 2)
    out.append(f.pose(ribbon('ceinture', C - N * .004 + N * wave[:, None] + np.array([0, 0, -.026]), N, .062, .006, slot), o)); return out, None, None


def stand(f, ob, slot, h=.04, gap=.16, thick=.006, lean=.008):
    """Col montant."""
    T = tree_of(ob); C = []; c0 = np.array([0, f.J[4][1] + .004, 0])
    for a in np.linspace(gap * math.pi, (2 - gap) * math.pi, 80):
        d = np.array([math.sin(a), -math.cos(a), 0]); best = None
        for r in np.arange(.045, .125, .004):       # du cou vers l'épaule : premier tissu rencontré d'en haut
            q = T.ray_cast(Vector(c0 + d * r + np.array([0, 0, f.neck + .14])), Vector((0, 0, -1)), .26)
            if q[0] is not None:
                best = np.array(q[0]); break
        if best is not None:
            C.append(best)
    if len(C) < 20:
        return None
    C = np.array(C)
    for _ in range(14):
        C[1:-1] = C[1:-1] * .5 + (C[:-2] + C[2:]) * .25
    c = C.mean(0); V, F = [], []; rows = [(-.012, 0), (.25, .001), (.6, .003), (.95, .006), (1, .009), (.95, .012), (.5, .011), (0, .010)]
    for p in C:
        r = p - c; r[2] = 0; r = unit(r); V += [tuple(p + r * (o_ - .004 + lean * u) + np.array([0, 0, u * h])) for u, o_ in rows]
    m = len(rows); F = [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(len(C) - 1) for j in range(m - 1)] + [tuple(range(m)), tuple(range((len(C) - 1) * m, len(C) * m))[::-1]]
    o = fix(mesh('col montant', V, F, slot)); s = o.modifiers.new('l', 'SUBSURF'); s.levels = 1; apply(o); return f.pose(shade(o, 70), ob)


def lapels(f, o, slot, z0, z1, w=.075, notch=True):
    """Revers : pièces posées sur le devant, cran à hauteur de poitrine."""
    T = tree_of(o); out = []
    for s in (1, -1):
        for quad in ([(s * .010, z0), (s * .016, z0), (s * w * 1.25, z1 - .055), (s * w * .40, z1 - .02)], [(s * w * .44, z1 - .045), (s * w * 1.05, z1 - .038), (s * w * .98, z1 + .012), (s * w * .60, z1 + .022)]):
            q = quad if s > 0 else [quad[1], quad[0], quad[3], quad[2]]; p = patch(T, q, FRONT, .0045, slot, round_=.03, step=.008, puff=.003)
            if p:
                out.append(f.pose(p, o))
    return out


def G_blazer(f):
    o = top(f, 'blazer', .97, .020, .010, .008, .035, .035, 1.6, 26, tension=24, relax=34); refine(o, .005, sm=3); z0, z1 = f.J[1][2] + .035, f.neck + .03
    opening(f, o, .004, .062, z0, z1 + .04); hem(o, .005); shade(o, 60); T = tree_of(o); k = f.k; J = f.J; out = [o, inner(f, 'white')] + lapels(f, o, 'clothB', z0, z1)
    out += buttons(f, o, .012, [z0 - .012, z0 - .095], 'dark', r=.009) + [f.pose(line(T, (.004, f.low - .03), (.004, z0), FRONT, .005, .002, 'dark'), o)]
    for s in (1, -1):
        out += pocket(f, o, s * .105 * k, f.low + .085, .115 * k, .05, 'clothA', False, tilt=s * .06, puff=.001); c, d = f.wrist(s, 1.0)
        out.append(f.pose(tube_ring(f, s, 'white', .036 * k), o))
    q = patch(T, [(.075 * k, J[3][2] + .02), (.13 * k, J[3][2] + .028), (.13 * k, J[3][2] + .042), (.075 * k, J[3][2] + .034)], FRONT, .003, 'clothB', step=.006)
    t = tie(f); return [q for q in out + [q and f.pose(q, o)] if q] + t + [collar_back(f, o, 'clothB')] + seams(f, o, 'clothA')


def tube_ring(f, s, slot, r):
    """Bout de manchette sous la manche."""
    out = []
    c, d = f.wrist(s, 1.0); R = slice_ring(f.body, c, d, 48); N = normal_ring(R); return ribbon('manchette', R + N * .007, N, .045, .003, slot, True)


def tie(f):
    """Cravate à fil lumineux sur la chemise."""
    T = tree_of(f.dummy); z1, z0 = f.neck - .012, f.J[1][2] + .06; Z = np.linspace(z1, z0, 40); C, N = onto(T, [(0, z) for z in Z], FRONT, .022)
    for _ in range(14):
        C[1:-1] = C[1:-1] * .5 + (C[:-2] + C[2:]) * .25; N[1:-1] = N[1:-1] * .5 + (N[:-2] + N[2:]) * .25
    w = np.interp(Z, [z0, z0 + .05, z1 - .05, z1 - .03, z1], [.010, .062, .034, .024, .036]); return [f.pose(ribbon('cravate', C, N, w, .004, 'clothB', sect=[(-1, -.5), (-1, .3), (0, 1.2), (1, .3), (1, -.5)])), f.pose(ribbon('fil', C[6:], N[6:], .0045, .002, 'neon', lift=.0045))]


def collar_back(f, o, slot):
    return stand(f, o, slot, .032, .42, .004, .014)


def flare(ob, z, drop_, rows, widen, slit=None):
    """Prolonge le bas vers le sol en rangs évasés (pans de manteau, jupe)."""
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table(); E = [e for e in bm.edges if e.is_boundary and all(abs(v.co.z - z) < .03 and abs(v.co.x) < .25 for v in e.verts)]
    vs = {v for e in E for v in e.verts}; c = sum((v.co for v in vs), Vector()) / len(vs)
    for r in range(rows):
        g = bmesh.ops.extrude_edge_only(bm, edges=E)['geom']; nv = [v for v in g if isinstance(v, bmesh.types.BMVert)]; E = [e for e in g if isinstance(e, bmesh.types.BMEdge)]
        for v in nv:
            d = Vector((v.co.x - c.x, v.co.y - c.y, 0)); v.co += Vector((0, 0, -drop_ / rows)) + d.normalized() * (widen / rows)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free(); ob.data.update()


def reskin_skirt(f, ob, z, len_, k):
    """Pans et jupes : le bassin tient le haut, les cuisses entraînent le bas."""
    P, W = coords(ob), weights(ob); t = np.clip((z - P[:, 2]) / len_, 0, 1); s = np.clip(P[:, 0] / .09 * .5 + .5, 0, 1); low = t > 0
    for i in np.nonzero(low)[0].tolist():
        w = np.zeros(24); a = k * t[i]; w[0] = 1 - a; w[16] = a * s[i]; w[20] = a * (1 - s[i])
        for g in ob.vertex_groups:
            if g.name.isdigit():
                b = int(g.name)
                if w[b] > 0:
                    g.add([i], float(w[b]), 'REPLACE')
                else:
                    g.remove([i])


def G_coat(f):
    """Manteau long, col large, pans fendus."""
    z = f.low + .02; o = top_flat(f, 'coat', .98, .028, z); L = .36 if f.big else .35; flare(o, z, L, 24, .075); reskin_skirt(f, o, z + .03, .42, .62); J = f.J
    ends_ = [f.wrist(s, .96) for s in (1, -1)]
    drape(o, f.nohand, lambda P: np.maximum(np.max([(1 - ss(.005, .05, -((P - c) @ d))) * (np.linalg.norm(P - c, axis=1) < .13) for c, d in ends_], 0), 1 - ss(.012, .050, np.linalg.norm(P[:, :2] - np.array([0, f.J[4][1] - .012]), axis=1) - .084)), 34, .05, 1.2, 20)
    clear_of(o, f.nohand, .004); refine(o, .006, sm=2); z0, z1 = J[2][2] - .01, f.neck + .03
    opening(f, o, .003, .070, z0, z1 + .04)
    for s in (1, -1):                               # pans avant fendus sous la ceinture
        split(o, Vector((s * .004, 0, z0 - .2)), Vector((1, 0, s * .10)).normalized())
    drop(o, lambda c: c.y < 0 and c.z < z0 - .2 and abs(c.x) < .004 + (z0 - .2 - c.z) * .10 - 1e-4); hem(o, .006); shade(o, 60); T = tree_of(o); k = f.k
    out = [o, inner(f, 'dark')] + lapels(f, o, 'clothB', z0, z1, .095) + [stand(f, o, 'clothB', .055, .30, .007, .022)]
    for s in (1, -1):
        out += buttons(f, o, s * .040, [z0 - .03, z0 - .115, z0 - .20], 'metal', r=.0105); out += pocket(f, o, s * .125 * k, f.low - .015, .13 * k, .11, 'clothA', True, puff=.003)
        R = ring(max((q for q in loops(o) if q[:, 0].mean() * s > .15), key=len), 64); d = f.wrist(s)[1]; out.append(f.pose(ribbon('patte de manche', R - d * .045, normal_ring(R), .022, .004, 'clothB', True), o))
    C, N = girdle(T, J[1][2] + .01, n=110, sm=10)
    out.append(f.pose(ribbon('ceinture', C, N, .042, .005, 'clothA', True), o)); h = ray(T, 0, J[1][2] + .01, FRONT)
    if h:
        out.append(f.pose(block('boucle', h[0] + h[1] * .006, (.058, .007, .054), 'metal', .003, facing(h[1])), o))
    return [q for q in out if q] + seams(f, o, 'clothA', .008, .002)


def top_flat(f, name, sleeve, ease, z):
    """Haut non drapé, coupé à la hauteur z, à prolonger."""
    keep = lambda P, W: (W[:, [5, 6, 7]].sum(1) < .6) & under(f, P) & (P[:, 2] > z - .03) & ~((W[:, 16:24].sum(1) > .8) & (P[:, 2] < f.crotch))
    cuts = [((0, 0, z), (0, 0, -1), lambda p: abs(p[0]) < .3 and p[2] < z + .09)]
    for s in (1, -1):
        c, d = f.wrist(s, (sleeve - .5) * 2); cuts.append((tuple(c), tuple(d), (lambda c, d: lambda p: (np.linalg.norm(np.cross(np.array(p) - c, d)) < .085) and (np.array(p) - c) @ d > -.05)(c, d)))
    ob = shell(f.dummy, name, lambda P, W: keep(P, W) & hands(f, P, W, sleeve), lambda P, W: ease + .01 * W[:, [0, 1, 2]].sum(1) + .006 * W[:, [9, 10, 13, 14]].sum(1), 34, 'clothA', cuts)
    return neckhole(f, ob, .084)


def hands(f, P, W, sleeve):
    ok = np.ones(len(P), bool)
    for s in (1, -1):
        c, d = f.wrist(s, (sleeve - .5) * 2); ok &= ~((P[:, 0] * s > .1) & (W[:, [10, 11] if s > 0 else [14, 15]].sum(1) > .3) & (((P - c) @ d) > .02))
    return ok


def G_hivis(f):
    """Tenue de chantier : sweat et gilet à bandes réfléchissantes."""
    a = top(f, 'sweat', .97, .013, .008, .008, -.03, .06, .15, 24, slot='clothB'); refine(a, .003); cu, H, N = cuffs(f, a, 'clothB', .045)
    v = top(f, 'gilet', .97, .026, .012, .0, -.03, .045, .6, 22, tension=18); P = coords(v)
    for s in (1, -1):
        c = f.J[9 if s > 0 else 13] + np.array([-.012 * s, 0, 0]); bm = bmesh.new(); bm.from_mesh(v.data); bmesh.ops.bisect_plane(bm, geom=[g for g in list(bm.verts) + list(bm.edges) + list(bm.faces) if all(q.co.x * s > .08 for q in ([g] if isinstance(g, bmesh.types.BMVert) else g.verts))], plane_co=c, plane_no=(s * .93, 0, -.10), clear_outer=True); bm.to_mesh(v.data); bm.free()
    refine(v, .004); clear_of(v, a, .010); put(v, smooth(coords(v), neighbours(v.data), 4)); clear_of(v, a, .009); opening(f, v, .004, .055, f.J[2][2], f.neck + .06); hem(v, .004); shade(v, 60); T = tree_of(v); k = f.k; J = f.J; out = [a] + cu + [v]
    for z in (J[1][2] - .01, J[2][2] + .0):
        C, M = girdle(T, z, .03, 2 * math.pi - .03, 120, closed=False, sm=4)
        out.append(f.pose(ribbon('bande', C, M, .046, .0022, 'white', lift=.0045), v))
    for s in (1, -1):
        for side in (FRONT, BACK):
            q = line(T, (s * .105 * k, J[2][2] + .02), (s * .085 * k, f.neck - .035), side, .042, .0022, 'white', lift=.0045); out.append(f.pose(q, v))
    out += zipper(f, v, .0, f.low + .05, J[2][2], tape='trim') + pocket(f, v, -.10 * k, J[3][2] - .03, .07, .10, 'clothA', True, puff=.010, button='metal'); h = ray(T, .10 * k, J[3][2] - .02, FRONT)
    if h:
        r = facing(h[1]); out += [f.pose(block('radio', h[0] + h[1] * .016, (.048, .026, .085), 'trim', .006, r), v), f.pose(tube('antenne', [h[0] + h[1] * .018 + np.array([.014, 0, .04]), h[0] + h[1] * .02 + np.array([.014, 0, .115])], .004, 'trim'), v)]
    return out + seams(f, a, 'clothB')


def G_armour(f):
    """Tenue d'intervention : combinaison, gilet porte-plaques, épaulières articulées, pochettes."""
    o = top(f, 'armour', .97, .012, .008, .008, -.01, .06, .2, 26); refine(o, .003); cu, H, N = cuffs(f, o, 'clothA', .035); k = f.k; J = f.J; out = [o] + cu
    v = shell(f.dummy, 'porte-plaques', lambda P, W: (W[:, [5, 6, 7]].sum(1) < .5) & (P[:, 2] > J[1][2] - .055) & (P[:, 2] < f.neck + .02) & (W[:, [9, 10, 13, 14]].sum(1) < .45), lambda P, W: np.full(len(P), .030 * k), 40, 'trim', [((0, 0, J[1][2] - .04), (0, 0, -1), None), ((0, 0, f.neck - .02), (0, -.3, 1), lambda p: abs(p[0]) < .12)] + [((s * .135 * k, 0, J[3][2] + .03), (s * .96, 0, .10), (lambda s: lambda p: p[0] * s > .05 and p[2] > J[3][2] - .06)(s)) for s in (1, -1)])
    m = v.modifiers.new('l', 'SUBSURF'); m.levels = 1; apply(v); hem(v, .009); shade(v, 50); T = tree_of(v); out.append(f.pose(v))
    for side in (FRONT, BACK):
        z = J[2][2] + .055; q = patch(T, [(-.118 * k, z - .115), (.118 * k, z - .115), (.095 * k, z + .115), (-.095 * k, z + .115)], side, .016, 'dark', round_=.18, step=.008, puff=.006); out.append(q and f.pose(q, v))
        T2 = tree_of(q) if q else T
        for i in range(3):                          # nervures de la plaque
            b = line(T2, (-.075 * k, z + .055 - i * .045), (.075 * k, z + .055 - i * .045), side, .010, .003, 'trim', step=.008); out.append(b and f.pose(b, v))
        for s in (1, -1):
            out.append(f.pose(line(T, (s * .085 * k, J[3][2] + .02), (s * .075 * k, f.neck + .0), side, .046, .007, 'dark'), o))
    h = tree_of(out[-1]); q = patch(T, [(-.06, f.neck - .115), (.06, f.neck - .115), (.06, f.neck - .083), (-.06, f.neck - .083)], FRONT, .004, 'white', lift=.018, step=.006); out.append(q and f.pose(q, v))
    for i in range(4):                              # pochettes
        x = (-.096 + i * .064) * k; h = ray(T, x, J[1][2] + .012, FRONT)
        if h:
            r = facing(h[1]); c = h[0] + h[1] * .018; out += [f.pose(block('pochette', c, (.054 * k, .038, .092), 'trim', .008, r, 3), v), f.pose(block('rabat', c + h[1] * .004 + np.array([0, 0, .028]), (.057 * k, .038, .042), 'dark', .007, r, 3), v), f.pose(bead('pression', c + h[1] * .0235 + np.array([0, 0, .016]), h[1], .005, .002, 'metal'), v)]
    for s in (1, -1):                               # épaulières en trois lames
        a = J[9 if s > 0 else 13]; d = f.upper(s, .5)[1]; o_ = unit(np.array([s, 0, .55]) - d * (np.array([s, 0, .55]) @ d)); w = np.cross(d, o_)
        for i in range(3):
            V, F = [], []; n, m_ = 18, 6; c = a + d * (-.022 + i * .046) - o_ * .012; R0 = (.090 - i * .004) * k
            for j in range(m_ + 1):
                for q in range(n + 1):
                    t = (q / n - .5) * 2.5; e = j / m_; V.append(tuple(c + d * (e * .062) + (o_ * math.cos(t) + w * math.sin(t)) * (R0 - .020 * (1 - math.sqrt(max(0, 1 - (1 - min(1, e * 1.5 + .25 * (i > 0) + .1)) ** 2)))  - .006 * e)))
            F = [(j * (n + 1) + q, j * (n + 1) + q + 1, (j + 1) * (n + 1) + q + 1, (j + 1) * (n + 1) + q) for j in range(m_) for q in range(n)]
            p = fix(mesh('épaulière', V, F, 'dark' if i != 1 else 'trim')); z = p.modifiers.new('e', 'SOLIDIFY'); z.thickness = .007; z.offset = 0; z = p.modifiers.new('b', 'BEVEL'); z.width = .002; z.segments = 2; z.limit_method = 'ANGLE'; apply(p); out.append(f.pose(shade(p, 45), fixed=9 if s > 0 else 13))
        e = J[10 if s > 0 else 14]; h_ = f.wrist(s, .45); out.append(brace(f, s, .12, .78, 'dark'))
    h = ray(T, .10 * k, f.neck - .06, FRONT)
    if h:
        r = facing(h[1]); out += [f.pose(block('radio', h[0] + h[1] * .024, (.040, .026, .075), 'dark', .006, r), v), f.pose(tube('antenne', [h[0] + h[1] * .026 + np.array([.010, 0, .03]), h[0] + h[1] * .026 + np.array([.012, 0, .12])], .0035, 'dark'), v), f.pose(block('voyant', h[0] + h[1] * .0385 + np.array([0, 0, .02]), (.018, .003, .006), 'blue', .001, r), v)]
    return [q for q in out if q] + seams(f, o, 'clothA')


def brace(f, s, a, b, slot, r=.049):
    """Coque d'avant-bras ouverte au-dessous."""
    c0, d = f.wrist(s, a); c1, _ = f.wrist(s, b); o_ = unit(np.array([s, -.2, .5]) - d * (np.array([s, -.2, .5]) @ d)); w = np.cross(d, o_); V, F = [], []; n, m = 20, 10; k = f.k
    for j in range(m + 1):
        e = j / m
        for q in range(n + 1):
            t = (q / n - .5) * 3.6; V.append(tuple(c0 + (c1 - c0) * e + (o_ * math.cos(t) + w * math.sin(t)) * (r * k * (1.06 - .28 * e) + .004 * (abs(t) < .5))))
    F = [(j * (n + 1) + q, j * (n + 1) + q + 1, (j + 1) * (n + 1) + q + 1, (j + 1) * (n + 1) + q) for j in range(m) for q in range(n)]
    p = fix(mesh('brassard', V, F, slot)); z = p.modifiers.new('e', 'SOLIDIFY'); z.thickness = .006; z.offset = 0; z = p.modifiers.new('b', 'BEVEL'); z.width = .002; z.segments = 2; z.limit_method = 'ANGLE'; apply(p); return f.pose(shade(p, 45), fixed=10 if s > 0 else 14)


# ------------------------------------------------------------------ bas
def pants(f, name, ease, knee, hemE, slack=.055, bend=.25, length=.0, slot='clothA', frames=30, relax=14, tension=16):
    J = f.J; az = .085 - length; z1 = f.waist
    keep = lambda P, W: (P[:, 2] < z1 + .03) & (P[:, 2] > az - .02) & (W[:, [9, 10, 11, 13, 14, 15]].sum(1) < .25)
    def es(P, W):
        t = np.clip((J[16][2] - P[:, 2]) / (J[16][2] - az), 0, 1); return np.interp(t, [0, .12, .5, 1], [.008, ease, knee, hemE]) * f.k
    ob = shell(f.body, name, keep, es, relax, slot, [((0, 0, z1), (0, 0, 1), lambda p: p[2] > z1 - .08), ((0, 0, az), (0, 0, -1), lambda p: p[2] < az + .09)])
    drape(ob, f.body, lambda P: np.maximum(ss(z1 - .06, z1 - .02, P[:, 2]), 1 - ss(az + .004, az + .045, P[:, 2])), frames, slack, bend, tension); clear_of(ob, f.body, .004); return ob


def waistband(f, o, slot, w=.038, lift=0., belt=None):
    L = max((q for q in loops(o)), key=lambda q: q[:, 2].mean()); Q = ring(L, 110)
    for _ in range(4):
        Q = Q * .5 + (np.roll(Q, 1, 0) + np.roll(Q, -1, 0)) * .25
    c = Q.mean(0); N = Q - c; N[:, 2] = 0; N /= np.linalg.norm(N, axis=1, keepdims=True); out = [f.pose(ribbon('ceinture', Q + np.array([0, 0, -w * .45 + lift]), N, w, .0035, slot, True, lift=.003), o)]
    if belt:
        out.append(f.pose(ribbon('ceinturon', Q + N * .0065 + np.array([0, 0, -w * .45 + lift]), N, w * .82, .0035, belt, True), o))
        for i in (8, 27, 46, 64, 83, 102):          # passants
            p, n = Q[i] + np.array([0, 0, -w * .45 + lift]), N[i]; out.append(f.pose(block('passant', p + n * .009, (.011, .006, w * 1.22), slot, .0022, facing(n)), o))
        p, n = Q[0] + np.array([0, 0, -w * .45 + lift]), N[0]; r = facing(n)
        for dx, dz, sx, sz in ((0, .017, .048, .006), (0, -.017, .048, .006), (.022, 0, .006, .040), (-.022, 0, .006, .040), (0, 0, .005, .034)):
            out.append(f.pose(block('boucle', p + n * .012 + np.array(r.col[0]) * dx + np.array([0, 0, dz]), (sx, .005, sz), 'metal', .0018, r), o))
    return out


def fly(f, o, slot='clothA'):
    T = tree_of(o); z = f.waist; out = []; k = f.k
    a = line(T, (0, z - .045), (0, z - .17), FRONT, .007, .0018, slot); out.append(a); C, N = onto(T, [(.034 * k * math.cos(t) ** .6 if t < 1.5 else .0, z - .045 - .11 * math.sin(t)) for t in np.linspace(0, 1.5, 22)], FRONT); out.append(ribbon('surpiqûre', C, N, .0032, .0012, slot))
    for s in (1, -1):                               # poches cavalières et poches arrière
        C, N = onto(T, [(s * (.075 + .062 * t) * k, z - .042 - .085 * t ** 1.8) for t in np.linspace(0, 1, 20)], FRONT); out.append(ribbon('poche', C, N, .006, .0025, slot))
    return [f.pose(q, o) for q in out]


def leg_hems(f, o, slot, w=.022, tint=.002):
    out = []
    for L in [q for q in loops(o) if q[:, 2].mean() < .3]:
        R = ring(L, 64); out.append(f.pose(ribbon('ourlet', R + np.array([0, 0, w * .5]), normal_ring(R), w, tint, slot, True), o))
    return out


def side_seams(f, o, slot, w=.005, t=.0016):
    T = tree_of(o); out = []; J = f.J
    for s, h, kn, an in ((1, 16, 17, 18), (-1, 20, 21, 22)):
        for sg in (1, -1):                          # extérieur et entrejambe
            C, N = [], []
            for z in np.arange(.13, (f.waist - .05) if sg > 0 else J[h][2] - .10, .012):
                c = np.array([np.interp(z, [J[an][2], J[kn][2], J[h][2]], [J[q][0] for q in (an, kn, h)]), np.interp(z, [J[an][2], J[kn][2], J[h][2]], [J[q][1] for q in (an, kn, h)]), z]); q = T.ray_cast(Vector(c), Vector((s * sg, 0, 0)), .25)
                if q[0] is not None:
                    n = np.array(q[1]); C.append(np.array(q[0])); N.append(n if n[0] * s * sg > 0 else -n)
            if len(C) > 6:
                C, N = np.array(C), np.array(N)
                for _ in range(3):
                    C[1:-1] = C[1:-1] * .5 + (C[:-2] + C[2:]) * .25; N[1:-1] = N[1:-1] * .5 + (N[:-2] + N[2:]) * .25
                out.append(f.pose(ribbon('couture', C, N / np.linalg.norm(N, axis=1, keepdims=True), w, t, slot), o))
    return out


def G_jeans(f):
    o = pants(f, 'jeans', .012, .017, .024, .07, .10, .0, frames=36, tension=10); refine(o, .004); k = f.k; out = [o] + waistband(f, o, 'clothA', belt='leather') + fly(f, o) + leg_hems(f, o, 'clothA') + side_seams(f, o, 'clothA')
    for s in (1, -1):
        out += pocket(f, o, s * .082 * k, f.waist - .125, .125 * k, .135, 'clothA', False, BACK, puff=.002)
    return out


def G_wide(f):
    o = pants(f, 'wide', .020, .040, .062, .085, .12, .02, frames=36, tension=10); refine(o, .004); T = tree_of(o); out = [o] + waistband(f, o, 'clothB') + fly(f, o) + leg_hems(f, o, 'clothA', .034)
    for s, h, kn, an in ((1, 16, 17, 18), (-1, 20, 21, 22)):   # pli marqué devant
        J = f.J; C, N = onto(T, [(np.interp(z, [J[an][2], J[kn][2], J[h][2]], [J[q][0] for q in (an, kn, h)]) + 0 * s, z) for z in np.arange(.13, f.waist - .08, .012)], FRONT); out.append(f.pose(ribbon('pli', C, N, .006, .0025, 'clothA', sect=[(-1, -.5), (0, 1), (1, -.5)]), o))
    return out


def G_cargo(f):
    o = pants(f, 'cargo', .018, .028, .024, .12, .12, .0, frames=36, tension=10); refine(o, .004); k = f.k; J = f.J; T = tree_of(o); out = [o] + waistband(f, o, 'clothA', belt='leather') + fly(f, o) + side_seams(f, o, 'clothA')
    for L in [q for q in loops(o) if q[:, 2].mean() < .3]:
        out.append(f.pose(rib(L, (0, 0, -1), .030, 'clothB', tight=.25), o))
    for s, h, kn in ((1, 16, 17), (-1, 20, 21)):     # poches latérales à soufflet, genouillères
        z = J[kn][2] + .19 * k; c = J[h] + (J[kn] - J[h]) * ((J[h][2] - z) / (J[h][2] - J[kn][2])); q = T.ray_cast(Vector(c), Vector((s, 0, 0)), .25)
        if q[0] is not None:
            p, n = np.array(q[0]), np.array([s * .985, -.17, 0]); r = facing(n); out += [f.pose(block('soufflet', p + n * .008, (.135 * k, .036, .165 * k), 'clothA', .012, r, 4), o), f.pose(block('rabat', p + n * .012 + np.array([0, 0, .055 * k]), (.142 * k, .038, .062 * k), 'clothB', .010, r, 4), o)]
            for e in (-1, 1):
                out.append(f.pose(bead('pression', p + n * .0315 + np.array(r.col[0]) * e * .045 * k + np.array([0, 0, .042 * k]), n, .0055, .0022, 'leather'), o))
        x = J[kn][0]; g = patch(T, [(x - .052 * k, J[kn][2] - .075), (x + .052 * k, J[kn][2] - .075), (x + .058 * k, J[kn][2] + .085), (x - .058 * k, J[kn][2] + .085)], FRONT, .0035, 'clothA', round_=.12, puff=.006); out.append(g and f.pose(g, o))
        for dz in (-.03, .0, .03):
            q = line(T, (x - .042 * k, J[kn][2] + dz + .006), (x + .042 * k, J[kn][2] + dz + .006), FRONT, .005, .002, 'clothA', step=.008, lift=.009); out.append(f.pose(q, o))
    return [q for q in out if q]


def G_leggings(f):
    o = shell(f.body, 'leggings', lambda P, W: (P[:, 2] < f.waist + .03) & (P[:, 2] > .07) & (W[:, [9, 10, 11, 13, 14, 15]].sum(1) < .25), lambda P, W: np.full(len(P), .0045), 3, 'clothB', [((0, 0, f.waist), (0, 0, 1), lambda p: p[2] > f.waist - .08), ((0, 0, .09), (0, 0, -1), lambda p: p[2] < .17)]); refine(o, .002); clear_of(o, f.body, .003); return [o] + waistband(f, o, 'clothB', .045) + side_seams(f, o, 'clothB', .004, .0012)


def G_skirt(f):
    """Jupe plissée, vraiment drapée."""
    z = f.waist - .035; n, m = 168, 30; T = tree_of(f.bust); V, F = [], []; L = .36 * f.k; J = f.J
    for j in range(m + 1):
        t = j / m
        for i in range(n):
            a = 2 * math.pi * i / n; d = Vector((math.sin(a), -math.cos(a), 0)); h = T.ray_cast(Vector((0, .0, z)), d, .5); r = (h[0].xy.length if h[0] is not None else .15) + .008; pl = ((i % 6) / 6.); w = (.022 * t + .004) * (pl if pl < .8 else (1 - pl) * 4)
            r2 = r + (.085 * t ** .85) * f.k + w; V.append((d.x * r2, d.y * r2, z - L * t))
    F = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m) for i in range(n)]
    o = fix(mesh('skirt', V, F, 'clothA'))
    for b in range(24):
        o.vertex_groups.new(name=str(b))
    o.vertex_groups[0].add(list(range(len(V))), 1., 'REPLACE'); reskin_skirt(f, o, z, L, .7)
    drape(o, f.bust, lambda P: ss(z - .05, z - .015, P[:, 2]), 26, .0, 2.2, 22); clear_of(o, f.bust, .006); refine(o, .003, sm=0); w = waistband(f, o, 'clothB', .045)
    R = min(loops(o), key=lambda q: q[:, 2].mean()); return [o] + w


def G_apron(f):
    """Tablier de travail : bavette, taille, poche double, bretelles croisées."""
    b = socle(f, .036); T = tree_of(b); J = f.J; k = f.k; z = f.waist + .02
    out = [patch(T, [(-.17 * k, f.low - .02), (.17 * k, f.low - .02), (.165 * k, z), (-.165 * k, z)], FRONT, .004, 'clothB', .012, .06), patch(T, [(-.16 * k, z - .01), (.16 * k, z - .01), (.105 * k, J[3][2] + .045), (-.105 * k, J[3][2] + .045)], FRONT, .004, 'clothB', .012, .05), patch(T, [(-.115 * k, f.low + .02), (.115 * k, f.low + .02), (.115 * k, z - .045), (-.115 * k, z - .045)], FRONT, .004, 'clothB', .010, .10, .004, .006), line(T, (0, f.low + .025), (0, z - .05), FRONT, .005, .002, 'clothB', lift=.012), line(T, (-.10 * k, J[3][2] - .045), (.10 * k, J[3][2] - .045), FRONT, .004, .0015, 'clothB', lift=.004)]
    V = coords(out[0]); lowz = f.low - .02                    # pan bas, tombant droit
    n = 26; P, F = [], []
    for j in range(16):
        for i in range(n + 1):
            u = i / n * 2 - 1; h = ray(T, u * .155 * k, lowz + .02, FRONT); p = h[0]; P.append((u * (.165 + .012 * j / 15) * k, p[1] - .004 - .006 * math.sin(u * 7) * j / 15 - .01 * j / 15, lowz + .02 - j / 15 * .27 * k))
    F = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(15) for i in range(n)]
    d = fix(mesh('pan', P, F, 'clothB')); m = d.modifiers.new('l', 'SUBSURF'); m.levels = 1; apply(d); hem(d, .004, rim_only=False); shade(d, 60); f.pose(d, fixed=0); reskin_skirt(f, d, lowz, .42, .6)
    out = [f.pose(q) for q in out if q] + [d]
    for s in (1, -1):
        C, N = onto(T, [(s * x * k, zz) for x, zz in zip(np.linspace(.092, .070, 14), np.linspace(J[3][2] + .03, f.neck + .012, 14))], FRONT); out.append(f.pose(ribbon('bretelle', C, N, .028, .003, 'clothB')))
        C, N = onto(T, [(s * x * k, zz) for x, zz in zip(np.linspace(.070, -.10, 24), np.linspace(f.neck + .012, z, 24))], BACK); out.append(f.pose(ribbon('bretelle', C, N, .028, .003, 'clothB')))
    bpy.data.objects.remove(b); return out


# ------------------------------------------------------------------ peau, gants, bras augmenté
def skin_part(f, name, keep, cuts, slot='skin', ease=0., relax=0, sub=0):
    o = shell(f.body, name, keep, lambda P, W: np.full(len(P), ease), relax, slot, cuts)
    if sub:
        m = o.modifiers.new('l', 'SUBSURF'); m.levels = sub; apply(o)
    return shade(o, 180)


def both_arms(f, name, t0, slot='skin', ease=0., side=(1, -1), relax=0, sub=0):
    out = []
    for s in side:
        c, d = f.upper(s, t0) if t0 < 1 else f.wrist(s, t0 - 1); I = [9, 10, 11] if s > 0 else [13, 14, 15]
        out.append(skin_part(f, name, (lambda s, c, d, I: lambda P, W: (P[:, 0] * s > .08) & (((P - c) @ d) > -.03) & (W[:, I].sum(1) > .35))(s, c, d, I), [(tuple(c), tuple(-d), None)], slot, ease, relax, sub))
    return out


def G_arms(f):
    return both_arms(f, 'arms', .12)


def G_neck(f):
    o = skin_part(f, 'neck', lambda P, W: (P[:, 2] > f.J[3][2] + .03) & (P[:, 2] < f.J[5][2] + .075) & (np.abs(P[:, 0]) < .17) & (W[:, [9, 10, 13, 14]].sum(1) < .3), [((0, 0, f.J[5][2] + .045), (0, .45, 1), None), ((0, 0, f.J[3][2] + .045), (0, 0, -1), None)]); return [o]


def G_gloves(f):
    out = both_arms(f, 'gloves', 1.62, 'leather', .0032, relax=1)
    for s in (1, -1):
        c, d = f.wrist(s, .62); L = [q for q in loops(out[0 if s > 0 else 1])][0]; R = ring(L, 60); N = normal_ring(R); o = out[0 if s > 0 else 1]
        out += [f.pose(ribbon('bord', R + d * .008, N, .016, .003, 'leather', True), o), f.pose(ribbon('sangle', ring(L, 60) * .0 + slice_ring(o, *f.wrist(s, .93)), normal_ring(slice_ring(o, *f.wrist(s, .93))), .020, .003, 'leather', True), o)]
        T = tree_of(o); h = 11 if s > 0 else 15; up = unit(np.array([s, .1, .35]) - d * (np.array([s, .1, .35]) @ d)); w = np.cross(d, up)   # coque de jointures
        for i in range(4):
            q = T.ray_cast(Vector(f.J[h] + d * .085 * f.k + w * (i - 1.5) * .019 + up * .09), Vector(-up), .15)
            if q[0] is not None:
                out.append(f.pose(bead('jointure', np.array(q[0]), np.array(q[1]), .0085, .0055, 'leather'), o))
    return out


def slice_ring(ob, c, d, n=60):
    T = tree_of(ob); u = unit(np.cross(d, (0, 0, 1.) if abs(d[2]) < .95 else (1., 0, 0))); w = np.cross(d, u); C = []
    for a in np.arange(n) * 2 * math.pi / n:
        q = Vector(u * math.cos(a) + w * math.sin(a)); h = T.ray_cast(Vector(c) + q * .12, -q, .12); C.append(np.array(h[0]) if h[0] is not None else np.array(c) + np.array(q) * .03)
    C = np.array(C)
    for _ in range(3):
        C = C * .5 + (np.roll(C, 1, 0) + np.roll(C, -1, 0)) * .25
    return C


def G_cyberarm(f):
    """Bras droit augmenté : coques, vérins, câbles et liserés lumineux par-dessus le bras."""
    s = -1; k = f.k; out = both_arms(f, 'cyberarm', .42, 'trim', .002, (s,)); o = out[0]; J = f.J; up, d2 = f.wrist(s, 0.)
    def plate(a, b, t0, t1, seg, r0, r1, slot, bone):
        c0, d = (f.upper(s, a) if seg == 0 else f.wrist(s, a)); c1, _ = (f.upper(s, b) if seg == 0 else f.wrist(s, b)); x = unit(np.array([s, 0, .4]) - d * (np.array([s, 0, .4]) @ d)); y = np.cross(d, x); V, F = [], []; n, m = 14, 10
        for j in range(m + 1):
            e = j / m
            for q in range(n + 1):
                t = t0 + (t1 - t0) * q / n; V.append(tuple(c0 + (c1 - c0) * e + (x * math.cos(t) + y * math.sin(t)) * k * (r0 + (r1 - r0) * e + .004 * math.sin(math.pi * e))))
        F = [(j * (n + 1) + q, j * (n + 1) + q + 1, (j + 1) * (n + 1) + q + 1, (j + 1) * (n + 1) + q) for j in range(m) for q in range(n)]; p = fix(mesh('coque', V, F, slot)); z = p.modifiers.new('e', 'SOLIDIFY'); z.thickness = .005; z.offset = 0; z = p.modifiers.new('b', 'BEVEL'); z.width = .0016; z.segments = 2; z.limit_method = 'ANGLE'; apply(p); out.append(f.pose(shade(p, 45), fixed=bone))
    for t0, t1 in ((-.95, .95), (1.15, 2.6), (-2.6, -1.15)):
        plate(.50, .90, t0, t1, 0, .057, .051, 'metal', 13); plate(.16, .55, t0, t1, 1, .050, .044, 'metal', 14); plate(.60, .92, t0, t1, 1, .041, .035, 'metal', 14)
    for seg, a, bone, r in ((0, .47, 13, .054), (0, .93, 13, .050), (1, .13, 14, .048), (1, .575, 14, .042), (1, .955, 14, .034)):
        c, d = f.upper(s, a) if seg == 0 else f.wrist(s, a); x = unit(np.cross(d, (0, 0, 1.))); y = np.cross(d, x); Q = np.array([c + (x * math.cos(t) + y * math.sin(t)) * r * k for t in np.arange(40) * math.pi / 20]); out.append(f.pose(ribbon('bague', Q, normal_ring(Q), .010, .003, 'neon' if a in (.575,) else 'trim', True), fixed=bone))
    e = J[14]
    for t in (-1, 1):                                # vérins du coude et câbles
        d = f.upper(s, .8)[1]; x = unit(np.cross(d, (0, 0, 1.))) * t * .040 * k; out.append(f.pose(bead('axe', e + x, x, .016, .010, 'metal', 20), fixed=14))
        c0, c1 = f.upper(s, .62)[0] + x * 1.45, f.wrist(s, .36)[0] + x * 1.3; m = (c0 + c1) / 2 + x * .55; P = [(1 - t_) ** 2 * c0 + 2 * t_ * (1 - t_) * m + t_ * t_ * c1 for t_ in np.linspace(0, 1, 16)]; out.append(f.pose(tube('câble', P, .0048, 'trim', 10)))
    T = tree_of(o); h = 15; d = f.wrist(s)[1]; up = unit(np.array([s, .1, .35]) - d * (np.array([s, .1, .35]) @ d)); w = np.cross(d, up)
    for i in range(4):
        for a in (.045, .085, .115):
            q = T.ray_cast(Vector(J[h] + d * a * k + w * (i - 1.5) * (.012 + a * .07) + up * .09), Vector(-up), .15)
            if q[0] is not None:
                out.append(f.pose(block('phalange', np.array(q[0]) + np.array(q[1]) * .001, (.014, .005, .024), 'metal', .002, facing(q[1])), fixed=15))
    return out


PIECES = {n[2:]: g for n, g in list(globals().items()) if n.startswith('G_')}
TRIS = dict(arms=9000, gloves=9000, neck=2200, cyberarm=13000, tee=10000, shirt=14000, hoodie=16000, jacket=17000, coat=18000, blazer=16000, hivis=17000, armour=21000, apron=7000, jeans=12000, wide=11000, cargo=15000, skirt=12000, leggings=7000)

if __name__ == '__main__':
    args = [a for a in sys.argv[3:] if not a.startswith('--')]; view = next((a[6:] for a in sys.argv if a.startswith('--vue=')), None)
    for n in args or [r + '-' + p for r in 'AB' for p in PIECES]:
        t = time.time(); bpy.ops.wm.open_mainfile(filepath=sys.argv[1]); R, p = n.split('-'); f = Fit(R, sys.argv[1])
        try:
            obs = [o for o in PIECES[p](f) if o]
        except Exception:
            import traceback; traceback.print_exc(file=sys.stdout); print('ÉCHEC', n, flush=True); continue
        raw(obs, n, sys.argv[2], reach=.10, info={'tris': TRIS[p]})
        if view:
            f.dummy.hide_render = f.bust.hide_render = f.nohand.hide_render = True; f.body.modifiers.clear(); low = p in ('jeans', 'wide', 'cargo', 'skirt', 'leggings'); shot(os.path.join(view, n + '.png'), (0, 0, .55 if low else f.J[2][2] + .02), 2.5, 28, 6, (560, 640), 10)
        print('FAIT', n, round(time.time() - t), 's', flush=True)
