"""Visages modulaires des habitants : tête réaliste CC0 (Blender Studio, « Human Base Meshes » 1.4.1), déformée en cinq
physionomies par gabarit, avec yeux à iris et pupille, lèvres, cils et sourcils poil à poil. Aucun visage de personne réelle.
python heads.py <corps.blend> <dossier .raw> <bundle.blend> [A-face1 …] [--vue=dossier]"""
import random
import wear as H
from wear import *
from scipy.spatial import cKDTree

SRC = 'GEO-head_animation_realistic'
E = np.array([1.4626, -.1258, .7667])                # milieu des yeux sur la base
EYE, IRIS, PUPIL = .0323, .0057, .0023
bump = lambda x, c, w: np.exp(-((x - c) / w) ** 2)
# mâchoire, menton (long.), largeur du nez, longueur du nez, arête, lèvres, pommettes, arcade, joues, écart des sourcils/épaisseur
BASE = dict(A=dict(jaw=-.10, chin=-.006, nose=-.10, tip=.001, bridge=-.001, lips=.0016, cheek=.0015, brow=-.0025, fat=.0, hair=.8), B=dict(jaw=.05, chin=.002, nose=.03, tip=0., bridge=.0005, lips=0., cheek=0., brow=.0012, fat=0., hair=1.25))
FACES = [dict(), dict(nose=.26, tip=-.0015, bridge=-.0022, lips=.0026, cheek=.001, jaw=.02), dict(jaw=-.05, nose=-.05, bridge=-.003, cheek=.0025, fat=.0025, chin=-.003, lips=.0008), dict(jaw=.07, nose=.08, tip=.004, bridge=.0032, cheek=.002, brow=.0014, lips=-.0006, fat=-.0022), dict(fat=.0042, jaw=.09, nose=.14, tip=.001, lips=.0014, chin=-.002)]


def lips(p):
    """1 sur les lèvres ; p relatif au milieu des yeux."""
    x = np.abs(p[:, 0]); u = np.clip(1 - (x / .0258) ** 2, 0, 1); zu = -.0700 + .0098 * u ** .75 - .0022 * bump(x, 0, .0045); zl = -.0700 - .0098 * u ** .6
    return (x < .0256) & (p[:, 2] < zu) & (p[:, 2] > zl) & (p[:, 1] < .012)


def morph(P, N, q):
    p = P - E; x, y, z = p.T; o = p.copy(); front = ss(.055, .015, y); low = ss(-.030, -.075, z)
    o[:, 0] *= 1 + q['jaw'] * low * ss(-.16, -.115, z)
    o[:, 2] += q['chin'] * ss(-.080, -.105, z) * front * ss(-.16, -.125, z)
    nz = bump(x, 0, .026) * bump(z, -.040, .016) * ss(.004, -.010, y); o[:, 0] *= 1 + q['nose'] * nz
    o[:, 1] -= q['tip'] * bump(x, 0, .012) * bump(z, -.036, .012); o[:, 2] -= q['tip'] * .5 * bump(x, 0, .014) * bump(z, -.040, .010)
    o[:, 1] -= q['bridge'] * bump(x, 0, .010) * bump(z, -.012, .018)
    L = bump(x, 0, .020) * (bump(z, -.0645, .0055) + 1.15 * bump(z, -.0765, .0060)); o += N * (q['lips'] * L)[:, None]
    s = np.abs(x); o += N * (q['cheek'] * bump(s, .050, .016) * bump(z, -.028, .014) * front)[:, None]
    o += N * (q['fat'] * bump(s, .045, .022) * bump(z, -.062, .024) * front)[:, None]
    o[:, 1] -= q['brow'] * bump(s, .024, .020) * bump(z, .020, .009)
    o[:, 2] += .0011 * bump(s, .0323, .012) * bump(z, .0058, .0035) * front   # regard un peu plus ouvert
    return o + E


def eyeball(c, r, s):
    """Œil : anneaux alignés sur le regard, pour des bords d'iris nets."""
    ring = [(0, 'glass'), (PUPIL, 'glass'), (PUPIL, 'eye'), (.0043, 'eye'), (IRIS - .0005, 'eye'), (IRIS - .0005, 'dark'), (IRIS, 'dark'), (IRIS, 'white'), (.0085, 'white'), (.0115, 'white'), (.0145, 'white'), (r * .985, 'white')]; n = 28; out = []
    d = unit((-.035 * s, -1, -.02)); a = unit(np.cross(d, (0, 0, 1.))); b = np.cross(a, d)
    for slot in ('glass', 'eye', 'dark', 'white'):
        R = [q for q, k in ring if k == slot]; V, F = [], []
        for q in R:
            h = math.sqrt(max(0, r * r - q * q)) + (.0006 * (1 - (q / IRIS) ** 2) if q < IRIS else 0); V += [tuple(c + d * h + (a * math.cos(t) + b * math.sin(t)) * q) for t in np.arange(n) * 2 * math.pi / n]
        F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(R) - 1) for i in range(n)]
        o = mesh('oeil', V, F, slot); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); out.append(H.outward(shade(o, 180), c))
    return out


def place_on(f, P):
    """Similitude qui pose la voûte crânienne juste sous le crâne de référence des coiffures."""
    k = Skull(f); p = P - E; C = P[(p[:, 2] > .035) | ((p[:, 1] > .10) & (p[:, 2] > -.02))]
    from scipy.optimize import least_squares
    c0 = (C.min(0) + C.max(0)) / 2
    fit = least_squares(lambda v: np.linalg.norm((C - c0 - v[1:4]) / ((k.r - .0025) * v[0]), axis=1) - 1, [1., 0, 0, 0])
    s = 1 / fit.x[0]; print('échelle', round(s, 3), 'écart', np.abs(fit.fun).mean().round(4), flush=True); return lambda X: (X - c0 - fit.x[1:4]) * s + k.c, s


def face(f, i, bundle):
    q = {**BASE[f.R]}
    for a, v in FACES[i].items():
        q[a] = q.get(a, 0) + v
    with bpy.data.libraries.load(bundle) as (a, b):
        b.objects = [SRC]
    o = link(b.objects[0]); o.parent = None
    for m in o.modifiers:
        m.levels = m.render_levels = m.sculpt_levels = 1
    bpy.context.view_layer.update(); apply(o); o.data.materials.clear(); o.data.materials.append(mat('skin')); o.data.materials.append(mat('paint')); o.matrix_world = Matrix()
    bm = bmesh.new(); bm.from_mesh(o.data)             # contour des lèvres et des paupières affiné
    for v0 in (.030, .0272):
        ed = [e for e in bm.edges if all(abs(v.co.x - E[0]) < v0 and -.086 < v.co.z - E[2] < -.054 and v.co.y - E[1] < .014 for v in e.verts)]; bmesh.ops.subdivide_edges(bm, edges=ed, cuts=1, use_grid_fill=True, smooth=0.)
    bmesh.ops.triangulate(bm, faces=[x for x in bm.faces if len(x.verts) > 4]); bm.to_mesh(o.data); bm.free()
    P = coords(o); N = normals(o); C = np.array([p.center[:] for p in o.data.polygons]) - E; on = lips(C)
    for p, l in zip(o.data.polygons, on):
        p.material_index = int(l)
    P = morph(P, N, q); T, s = place_on(f, P); P = T(P); e = T(E[None])[0]; k = Skull(f)
    hgt = np.array([k.height(p) for p in P]); sc = np.array([k.scalp(p) for p in P]) < .004
    nn = np.array([k.normal(p) for p in P]); P -= nn * (np.maximum(hgt + .0008, 0) * sc)[:, None]
    BN = normals(f.body)
    # cou : la tête rejoint la surface du corps, qui porte le haut du buste
    D, I = cKDTree(f.P).query(P); BT = tree_of(f.body); near = np.array([BT.find_nearest(Vector(p))[0][:] for p in P]); J = f.J[5]
    d5 = P[:, 2] - J[2]; w = ss(-.014, -.056, d5)[:, None]; P = P * (1 - w) + (near + np.array([BN[i_] for i_ in I]) * .0003) * w; P = smooth(P, neighbours(o.data), 14, .5, 1 - ss(-.008, -.020, d5) * ss(-.064, -.052, d5)); put(o, P)
    low = J[2] - .066
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, low), plane_no=(0, 0, 1), clear_inner=True); bm.to_mesh(o.data); bm.free()
    shade(o, 180); T_ = tree_of(o); out = [o]; r0 = random.Random(f.R + str(i)); r = .0186 * s
    lash, brow = Mop(), Mop()
    for sd in (1, -1):
        c = e + np.array([sd * EYE * s, .0186 * s - .0002, 0]); out += eyeball(c, r, sd)
        hit = lambda x, z: T_.ray_cast(Vector((x, e[1] - .06, z)), Vector((0, 1, 0)), .2)
        rim = []
        for t in np.linspace(-1, 1, 25):              # bord des paupières : là où la peau laisse voir l'œil
            x = c[0] + t * .0150 * s; up = lo = None
            for dz in np.arange(0, .012, .0003):
                for sg in (1, -1):
                    a = hit(x, c[2] + sg * dz); ey = c[1] - math.sqrt(max(0, r * r - (x - c[0]) ** 2 - dz * dz))
                    if a[0] is not None and a[0][1] < ey + .0004:
                        if sg > 0 and up is None: up = np.array(a[0])
                        if sg < 0 and lo is None: lo = np.array(a[0])
            if up is not None and lo is not None and up[2] - lo[2] > .0016:
                rim.append((t, up, lo))
        for j, n_, L, sg in ((1, 46, .0072, 1), (2, 26, .0036, -1)):
            if len(rim) < 4:
                print('paupière introuvable', f.R, i, sd); break
            X = np.array([q_[0] for q_ in rim]); Y = np.array([q_[j] for q_ in rim])
            for a in np.linspace(X[0], X[-1], n_):
                b0 = np.array([np.interp(a, X, Y[:, m]) for m in range(3)]); out_ = a * .5; d0 = unit((out_, -1, .10 * sg)); d1 = unit((out_ * 1.2, -.5, 1.0 * sg)); l = L * s * (.7 + .3 * (a * sd + 1) / 2) * r0.uniform(.85, 1.1) * (.9 if f.R == 'B' else 1.15); pts = [b0 + d0 * l * t * .75 + (d1 - d0) * l * t * t * .5 for t in (0, .5, 1)]
                lash.add(lock(pts, [.0008, .0006, .0001], [np.array([0, 0, 1.])] * 3, .5))
            V = [b0 for b0 in Y]                        # ligne sombre au ras des cils
            lash.add(lock(V, np.full(len(V), .0011 if sg > 0 else .0006), [np.array([0, -1., .2])] * len(V), .5))
        dens = int(150 * q['hair'])
        for m in range(dens):                         # sourcils : poils couchés, plus serrés au centre
            t = r0.random(); v = r0.uniform(-1, 1); wid = (.0046 * (1 - .72 * t ** 1.6)) * (.55 + .45 * q['hair']); x = (.0115 + .0400 * t) * s; z = e[2] + (.0190 + .0085 * math.sin(min(1, t * 1.18) * math.pi * .72) - .0050 * t ** 2.2) * s + v * wid * s - q.get('brow', 0) * .6
            a = hit(sd * x, z)
            if a[0] is None:
                continue
            b0, nn_ = np.array(a[0]), np.array(a[1]); d = unit(np.array([sd * (.35 + .65 * ss(0, .3, t)), 0, .95 * (1 - ss(0, .35, t)) - .35 * v - .12])); d = unit(d - nn_ * (d @ nn_)); l = r0.uniform(.0055, .0085) * s; pts = [b0 - nn_ * .0004, b0 + d * l * .5 + nn_ * .0009, b0 + d * l + nn_ * .0002]
            brow.add(lock(pts, [.0007, .0008, .0001], [nn_] * 3, .4))
    la = lash.make('cils'); la.data.materials.clear(); la.data.materials.append(mat('dark')); out += [la, brow.make('sourcils')]
    neck = skin_part(f, 'neck', lambda P, W: (P[:, 2] > f.J[3][2] + .03) & (P[:, 2] < J[2] - .03) & (np.abs(P[:, 0]) < .17) & (W[:, [9, 10, 13, 14]].sum(1) < .3), [((0, 0, low + .0015), (0, 0, 1), None), ((0, 0, f.J[3][2] + .045), (0, 0, -1), None)]); f.pose(o)
    for x in out[1:]:
        f.pose(x, fixed=HEAD)
    return out + [neck]


if __name__ == '__main__':
    args = [a for a in sys.argv[4:] if not a.startswith('--')]; view = next((a[6:] for a in sys.argv if a.startswith('--vue=')), None)
    for n in args or [R + '-face' + str(i + 1) for R in 'AB' for i in range(5)]:
        t = time.time(); bpy.ops.wm.open_mainfile(filepath=sys.argv[1]); f = Fit(n[0], sys.argv[1])
        try:
            obs = face(f, int(n[-1]) - 1, sys.argv[3])
        except Exception:
            import traceback; traceback.print_exc(file=sys.stdout); print('ÉCHEC', n, flush=True); continue
        raw(obs, n, sys.argv[2], reach=.03, info={'tris': 20000})
        if view:
            f.dummy.hide_render = f.bust.hide_render = f.nohand.hide_render = f.body.hide_render = True
            extra = H.WEAR[next((a[8:] for a in sys.argv if a.startswith('--coupe=')), 'crop')](f)
            k = Skull(f); mat('eye').node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.12, .05, .02, 1); mat('paint').node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.36, .13, .10, 1)
            shot(os.path.join(view, n + next((a[8:] for a in sys.argv if a.startswith('--coupe=')), '') + '.png'), tuple(k.c + (0, 0, -.045)), .80, 24, 2, (600, 700), 24, 85)
        print('FAIT', n, round(time.time() - t), 's', flush=True)
