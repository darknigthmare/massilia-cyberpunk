"""Ce qui se porte en plus : chaussures, coiffures mèche par mèche, couvre-chefs, casque, visière, sacs.
python wear.py <corps.blend> <dossier .raw> [A-crop B-boots …] [--vue=dossier]"""
import random
import garments as G
from garments import *

HEAD = 5
pal = G.unit


class Skull:
    """Crâne de référence des coiffures : le même que celui que `city-models.js` ajuste aux visages."""

    def __init__(s, f):
        j = f.J[5]; s.c = np.array([j[0], j[1] - .018, j[2] + .112]); s.r = np.array([.080, .100, .116])

    def at(s, lon, lat, t=0.):
        """lon 0 = visage, positif vers la gauche ; lat 90 = sommet."""
        a, b = math.radians(lon), math.radians(lat); d = np.array([math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)]); return s.c + d * (s.r + t)

    def normal(s, p, t=0.):
        return unit((p - s.c) / (s.r + t) ** 2)

    def height(s, p):
        """Distance signée approchée au crâne."""
        q = (p - s.c) / s.r; n = np.linalg.norm(q); return (n - 1) * np.linalg.norm(p - s.c) / max(n, 1e-6)

    def lift(s, p, h):
        """Replace p à la hauteur h au-dessus du crâne."""
        n = s.normal(p); return p + n * (h - s.height(p))

    def scalp(s, p, low=-.045, fr=.052):
        u, v = -(p[1] - s.c[1]), p[2] - s.c[2]; return max(u - .012 - (v - fr) * 1.7, low - v + max(0, u) * .9)


def surface(name, fn, nu, nv, slot, closed=True, thick=0., cap=False):
    """Surface paramétrée fn(u, v), u et v de 0 à 1."""
    V = [tuple(fn(i / nu, j / nv)) for j in range(nv + 1) for i in range(nu if closed else nu + 1)]; w = nu if closed else nu + 1
    F = [(j * w + i, j * w + (i + 1) % w, (j + 1) * w + (i + 1) % w, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
    o = mesh(name, V, F, slot); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if thick:
        m = o.modifiers.new('e', 'SOLIDIFY'); m.thickness = thick; m.offset = -1; apply(o)
    return shade(o, 60)


def outward(o, c):
    s = sum((f.center - Vector(c)).dot(f.normal) for f in o.data.polygons)
    if s < 0:
        o.data.flip_normals()
    return o


def base_scalp(f, k, t=.004, low=-.045, fr=.052):
    """Racines : calotte mate sous les mèches, bord flou par les mèches elles-mêmes."""
    def edge(lon):
        a, b = 89., -40.
        for _ in range(18):
            m = (a + b) / 2
            if k.scalp(k.at(lon, m), low, fr) < 0:
                a = m
            else:
                b = m
        return a + 1.1 * math.sin(lon * 1.9) * math.sin(lon * .77 + 1) + .8 * math.sin(lon * 4.3)
    E = [edge(i * 2) for i in range(180)]
    return outward(surface('racines', lambda u, v: k.at(u * 360, 90 + (np.interp(u * 180, range(181), E + E[:1]) - 90) * v, t * min(1, (1 - v) * 9 + .1)), 180, 14, 'hair'), k.c)


def lock(P, W, up, thick=.30, sides=4, twist=0.):
    """Mèche : ruban bombé à section fermée, effilé."""
    P = np.asarray(P); n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; V, F = [], []
    prof = [(-1, 0), (.06, .85), (1, 0)]
    m = len(prof)
    for i in range(n):
        nn = up[i] - T[i] * (up[i] @ T[i]); nn = unit(nn); b = np.cross(T[i], nn); a = twist * i / n; b, nn = b * math.cos(a) + nn * math.sin(a), nn * math.cos(a) - b * math.sin(a)
        V += [P[i] + b * x * W[i] / 2 + nn * y * W[i] * thick for x, y in prof]
    F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)]
    return V, F


class Mop:
    def __init__(s):
        s.V, s.F = [], []

    def add(s, VF):
        b = len(s.V); s.V += [tuple(v) for v in VF[0]]; s.F += [tuple(q + b for q in f) for f in VF[1]]

    def make(s, name='mèches'):
        o = fix(mesh(name, s.V, s.F, 'hair')); return shade(o, 75)


def roots(k, step, low, fr, rnd, tmax=0.):
    """Racines réparties régulièrement (spirale de Fibonacci) dans la zone des cheveux."""
    n = int(4 * math.pi * .1 ** 2 / step ** 2); out = []
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; a = i * 2.399963 + rnd.uniform(-.25, .25); r = math.sqrt(1 - z * z); p = k.c + np.array([math.cos(a) * r, math.sin(a) * r, z]) * k.r
        if k.scalp(p, low, fr) < -.001:
            out.append(p)
    return sorted(out, key=lambda p: p[2])


def comb(k, p, whorl, part=0.):
    """Sens naturel : en rayon depuis l'épi, ramené vers l'avant au-dessus, vers le bas sur les côtés."""
    n = k.normal(p); w = p - whorl; w -= n * (w @ n); w = unit(w + 1e-6); front = np.array([.35 * np.sign(p[0] - part + 1e-6), -1, 0]); top = ss(.02, .10, p[2] - k.c[2])
    d = w * (1 - .75 * top) + front * .75 * top + np.array([0, 0, -1.]) * (1 - top) * .8; d -= n * (d @ n); return unit(d)


def H_crop(f, short=False, seed=3):
    k, rnd = Skull(f), random.Random(seed); m = Mop(); whorl = k.at(165, 62)
    for p in roots(k, .0074 if not short else .0092, -.045, .052, rnd):
        top = float(ss(-.01, .075, p[2] - k.c[2])); d = comb(k, p, whorl, .02); n = k.normal(p); d = unit(d + np.cross(n, d) * rnd.uniform(-.22, .22) + np.cross(n, d) * .5 * math.sin(p[0] * 55 + p[1] * 38) * top); L = (.024 + .040 * top) * rnd.uniform(.8, 1.2) * (.55 if short else 1); lift = (.004 + .010 * top) * rnd.uniform(.6, 1.35) * (.4 if short else 1); P, U = [], []; q = p.copy(); s = 5
        fr_ = float(ss(.03, .08, -(p[1] - k.c[1]))) * top
        for i in range(s):
            t = i / (s - 1); h = .0022 + lift * math.sin(math.pi * min(1, t * .8 + .06)) + .010 * fr_ * t * t * (0 if short else 1); P.append(k.lift(q, h)); U.append(k.normal(q)); q = q + d * L / (s - 1); dn = k.normal(q); d = unit(d - dn * (d @ dn) + np.array([0, 0, -.10]))
        m.add(lock(P, np.interp(np.linspace(0, 1, s), [0, .25, .7, 1], [.55, 1, .75, .10]) * (.0098 if not short else .0105) * rnd.uniform(.8, 1.2), U))
    return [base_scalp(f, k), m.make()]


def H_curls(f, seed=5):
    """Boucles serrées : chaque mèche est un ressort, volume plein."""
    k, rnd = Skull(f), random.Random(seed); m = Mop()
    for p in roots(k, .0128, -.052, .045, rnd):
        n = k.normal(p); g = unit(n + np.array([0, 0, -.45]) + np.array([rnd.uniform(-.45, .45) for _ in range(3)])); a = unit(np.cross(g, (0, 0, 1.) if abs(g[2]) < .9 else (1., 0, 0))); b = np.cross(g, a); L = rnd.uniform(.034, .052) * (.72 + .28 * float(ss(-.05, .05, p[2] - k.c[2]))); R = rnd.uniform(.0075, .0110); turns = rnd.uniform(1.7, 2.5); ph = rnd.uniform(0, 6.28); s = 13; P, U = [], []
        for i in range(s):
            t = i / (s - 1); an = ph + t * turns * 2 * math.pi; r = R * (.35 + .65 * math.sin(math.pi * min(1, t * .75 + .15))); c = p + g * L * t + np.array([0, 0, -.012 * t * t]); q = c + (a * math.cos(an) + b * math.sin(an)) * r; P.append(k.lift(q, max(.002, k.height(q)))); U.append(a * math.cos(an) + b * math.sin(an))
        m.add(lock(P, np.interp(np.linspace(0, 1, s), [0, .2, .75, 1], [.6, 1, .85, .12]) * .0084, U, .42))
    return [base_scalp(f, k, .010, -.052, .045), m.make('boucles')]


def H_bun(f, seed=7):
    """Cheveux tirés en arrière, chignon torsadé, petites mèches libres aux tempes."""
    k, rnd = Skull(f), random.Random(seed); m = Mop(); knot = k.at(180, 50, .010)
    for p in roots(k, .0105, -.045, .022, rnd):
        s = 9; a = p; P, U = [], []
        for i in range(s):
            t = i / (s - 1); e = t * t * (3 - 2 * t) * .35 + t * .65; q = a * (1 - e) + knot * e; q = k.lift(q, .0025 + .0045 * math.sin(math.pi * min(1, t + .08)) + .006 * t ** 3); P.append(q); U.append(k.normal(q))
        m.add(lock(P, np.interp(np.linspace(0, 1, s), [0, .2, .8, 1], [.8, 1, .75, .5]) * .0125 * rnd.uniform(.85, 1.15), U, .22))
    c = knot + k.normal(knot) * .026; z = k.normal(knot); x = unit(np.cross(z, (0, 0, 1.))); y = np.cross(z, x)
    for i in range(46):                              # chignon : brins enroulés
        R, r = .021, .0175; ph, q0, wind = rnd.uniform(0, 6.28), rnd.uniform(0, 6.28), rnd.choice([1.15, 1.3, .9]); s = 13; P, U = [], []
        for j in range(s):
            t = j / (s - 1); a = ph + t * 4.2; b = q0 + t * wind * 2.4; o = (x * math.cos(a) + y * math.sin(a)); rr = r * rnd.uniform(.985, 1.015); P.append(c + o * (R + rr * math.cos(b)) + z * rr * math.sin(b) * .92); U.append(o * math.cos(b) + z * math.sin(b))
        m.add(lock(P, np.interp(np.linspace(0, 1, s), [0, .15, .85, 1], [.2, 1, 1, .15]) * .0105, U, .30))
    core = outward(surface('coeur', lambda u, v: c + (x * math.cos(u * 6.2832) + y * math.sin(u * 6.2832)) * .034 * math.sin(v * math.pi) - z * math.cos(v * math.pi) * .016, 24, 12, 'hair'), c)
    for sd in (1, -1):                               # mèches libres
        for i in range(2):
            p = k.at(sd * (74 + i * 7), 12 - i * 9, .002); s = 14; P = [p + np.array([sd * (.004 + .010 * math.sin(t * 2.6)), -.010 * t * (1 - i * .2), -.075 * t * (1 - i * .1)]) for t in np.linspace(0, 1, s)]; P = [k.lift(q, max(.004, k.height(q))) for q in P]; m.add(lock(P, np.interp(np.linspace(0, 1, s), [0, .3, 1], [.5, 1, .1]) * .0036, [k.normal(q) for q in P], .3))
    el = [c - z * .020 + (x * math.cos(a) + y * math.sin(a)) * .021 for a in np.arange(24) * math.pi / 12]; tie_ = tube('élastique', el, .0045, 'hair', 8, True)
    return [base_scalp(f, k, fr=.022), core, tie_, m.make()]


def fall(f, k, p, d, end, h, rnd, out=.012, step=.013, guard=.066, stiff=.72):
    """Mèche longue : suit le crâne, puis tombe, repoussée par le visage et les épaules."""
    if not hasattr(k, 'body'):
        k.body = tree_of(f.body)
    P, U, q = [], [], p.copy()
    for i in range(48):
        c = k.height(q); n = k.normal(q)
        if q[2] > k.c[2] - .055 and c < h:
            q = k.lift(q, h)
        if q[2] < k.c[2] + .030 and -(q[1] - k.c[1]) > .045 and abs(q[0]) < guard:   # dégage le visage
            q[0] = math.copysign(guard, q[0] if abs(q[0]) > 1e-4 else rnd.choice([-1, 1]))
        if q[2] < k.c[2] - .050:
            b = k.body.find_nearest(Vector(q)); v = q - np.array(b[0]); s = v @ np.array(b[1])
            if s < out:
                q = q + np.array(b[1]) * (out - s)
        if len(P) > 3 and q[2] < k.c[2] - .060 and q[2] > P[-1][2] - step * .42:   # posée sur l'épaule : la mèche s'arrête
            break
        P.append(q.copy()); U.append(unit(n * (1, 1, .35)) if q[2] > k.c[2] - .06 else unit((q[0], (q[1] - k.c[1]) * .9, .02)))
        if q[2] <= end:
            break
        g = stiff if q[2] > k.c[2] + .02 else .45; t = d - n * (d @ n) if q[2] > k.c[2] - .02 else d; d = unit(unit(t) * g + np.array([0, 0, -1.]) * (1 - g)); q = q + d * step
    return P, U


def parted(k, p, side=.022):
    """Raie de côté : les cheveux partent de part et d'autre."""
    n = k.normal(p); s = 1. if p[0] > side else -1.; d = np.array([s, .30 * (1 if p[1] > k.c[1] else -.15), -.15]); d -= n * (d @ n); return unit(d)


def sheet_hair(f, end, seed, wave=0., width=.0155, step=.0122, out=.012, fringe=False, slim=0., streak=.10, guard=.066):
    k, rnd = Skull(f), random.Random(seed); a, b = Mop(), Mop()
    for p in roots(k, step, -.050, .022, rnd):
        top = p[2] - k.c[2]; front = -(p[1] - k.c[1])
        if fringe and front > .045 and top > .055 and abs(p[0]) < .058:      # frange droite, au-dessus des sourcils
            P, U = [], []; q = p.copy(); n = k.normal(q); d = np.array([p[0] * 2.2, -1, 0]); d = unit(d - n * (d @ n))
            for i in range(9):
                q = k.lift(q, .006 + .004 * rnd.random()); P.append(q.copy()); U.append(k.normal(q))
                if q[2] < k.c[2] + .030 + rnd.uniform(-.003, .003):
                    break
                n = k.normal(q); d = unit(d - n * (d @ n) + np.array([0, 0, -.35])); q = q + d * .011
            if len(P) > 2:
                a.add(lock(P, np.interp(np.linspace(0, 1, len(P)), [0, .3, .85, 1], [.6, 1, .9, .3]) * .0105, U, .22))
            continue
        d = parted(k, p); e = end + rnd.uniform(-.018, .012) + slim * abs(p[0]); h = .004 + .010 * float(ss(-.02, .09, top)) + rnd.uniform(0, .004); P, U = fall(f, k, p, d, e, h, rnd, out + rnd.uniform(0, .010), .0105, guard)
        if len(P) < 4:
            continue
        P = np.array(P); n = len(P)
        for _ in range(3):
            P[1:-1] = P[1:-1] * .4 + (P[:-2] + P[2:]) * .3
        t = np.arange(n) * .0105
        if wave:
            ph = rnd.uniform(0, 1.2) + p[0] * 14; W_ = np.cross(np.gradient(P, axis=0), U); W_ /= np.linalg.norm(W_, axis=1, keepdims=True) + 1e-9; P = P + (W_ * np.sin(t * 58 + ph)[:, None] * .75 + np.array(U) * np.cos(t * 58 + ph)[:, None] * .6) * wave * ss(.03, .12, t)[:, None]
        g = np.linspace(0, n - 1, max(6, round(n * (.55 if wave else .42)))); P = np.array([[np.interp(v, range(n), P[:, c]) for c in range(3)] for v in g]); U = [unit([np.interp(v, range(n), [u[c] for u in U]) for c in range(3)]) for v in g]; n = len(P)
        (b if rnd.random() < streak else a).add(lock(P, np.interp(np.linspace(0, 1, n), [0, .12, .8, 1], [.55, 1, .85, .12]) * width * rnd.uniform(.8, 1.2), U, .24))
    c = b.make('mèches colorées'); c.data.materials.clear(); c.data.materials.append(mat('second'))
    return [base_scalp(f, k, fr=.022), a.make(), c]


def H_bob(f):
    """Carré à frange."""
    return sheet_hair(f, Skull(f).c[2] - .135, 11, fringe=True, guard=.060)


def H_long(f):
    """Longs ondulés, raie de côté."""
    return sheet_hair(f, Skull(f).c[2] - .275, 13, wave=.0052, width=.0165, step=.0130, out=.030, slim=.35)


def H_tail(f, seed=17):
    """Queue-de-cheval haute."""
    k, rnd = Skull(f), random.Random(seed); m, b = Mop(), Mop(); knot = k.at(180, 38, .012); z = k.normal(knot)
    for p in roots(k, .0100, -.048, .022, rnd):
        s = 9; P, U = [], []
        for i in range(s):
            t = i / (s - 1); q = p * (1 - t) + knot * t; q = k.lift(q, .0025 + .0045 * math.sin(math.pi * min(1, t + .08)) + .008 * t ** 3); P.append(q); U.append(k.normal(q))
        m.add(lock(P, np.interp(np.linspace(0, 1, s), [0, .2, .8, 1], [.8, 1, .75, .5]) * .0125 * rnd.uniform(.85, 1.15), U, .22))
    x = np.array([1., 0, 0]); c = knot + z * .012
    for i in range(150):
        a, r = rnd.uniform(0, 6.28), math.sqrt(rnd.random()); e = np.array([math.cos(a) * r, 0, math.sin(a) * r]); L = rnd.uniform(.17, .25); s = 13; P, U = [], []
        for j in range(s):
            t = j / (s - 1); g = .010 + .026 * math.sin(math.pi * min(1, t * .9 + .05)) * (1 - .35 * t); q = c + z * (.050 * math.sin(min(1, t * 1.7) * 1.57)) + np.array([0, .012 * t, -L * t * t * .9 - .02 * t]) + np.array([e[0] * g, e[2] * g * .7, e[2] * g * .3]) + x * .005 * math.sin(t * 9 + a); P.append(q); U.append(unit(np.array([e[0], .4 + e[2], .2])))
        (b if rnd.random() < .22 else m).add(lock(P, np.interp(np.linspace(0, 1, s), [0, .2, .8, 1], [.4, 1, .8, .1]) * .0095, U, .3))
    y = unit(np.cross(z, x)); el = tube('élastique', [c + (x * math.cos(a) + y * math.sin(a)) * .0125 for a in np.arange(24) * math.pi / 12], .0042, 'dark', 8, True); w = b.make('mèches colorées'); w.data.materials.clear(); w.data.materials.append(mat('second'))
    return [base_scalp(f, k, fr=.022), el, m.make(), w]


def H_locs(f, seed=19):
    """Locks épaisses, quelques bagues."""
    k, rnd = Skull(f), random.Random(seed); m, b, rings = Mop(), Mop(), []; prof = 5
    for p in roots(k, .0170, -.048, .022, rnd):
        d = parted(k, p, 0.) if p[1] < k.c[1] + .02 else unit(np.array([p[0] * 3, 1., -.2])); P, U = fall(f, k, p, d, k.c[2] - rnd.uniform(.115, .165), .0075, rnd, .016, .0190, .070); n = len(P)
        if n < 4:
            continue
        P = np.array(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); V = []; R = np.interp(np.linspace(0, 1, n), [0, .08, .9, 1], [.6, 1, .95, .35]) * rnd.uniform(.0050, .0062)
        for i in range(n):
            u = unit(U[i] - T[i] * (U[i] @ T[i])); w = np.cross(T[i], u); r = R[i] * (1 + .10 * math.sin(i * 2.4 + p[0] * 90)); V += [P[i] + (u * math.cos(a) + w * math.sin(a)) * r for a in np.arange(prof) * 2 * math.pi / prof + i * .35]
        F = [(i * prof + j, i * prof + (j + 1) % prof, (i + 1) * prof + (j + 1) % prof, (i + 1) * prof + j) for i in range(n - 1) for j in range(prof)] + [tuple(range(n * prof - prof, n * prof))]; (b if rnd.random() < .14 else m).add((V, F))
        if rnd.random() < .16:
            i = n - 4; u = unit(U[i] - T[i] * (U[i] @ T[i])); w = np.cross(T[i], u); rings.append(tube('bague', [P[i] + (u * math.cos(a) + w * math.sin(a)) * R[i] * 1.15 for a in np.arange(12) * math.pi / 6], .0016, 'gold', 6, True))
    w = b.make('mèches colorées'); w.data.materials.clear(); w.data.materials.append(mat('second')); return [base_scalp(f, k, fr=.022), m.make('locks'), w] + rings


def H_buzz(f):
    """Coupe rase."""
    k = Skull(f); return [base_scalp(f, k, .0022, fr=.022)]


def dome(k, low, t, slot, ny=28, nx=96, disp=lambda lon, v: 0., thick=.0025, squash=1., name='calotte'):
    """Coiffe sur le crâne. `low(lon)` : latitude du bord."""
    return outward(surface(name, lambda u, v: k.at(u * 360, 90 - (90 - low(u * 360)) * v, t * squash + disp(u * 360, v)), nx, ny, slot, thick=thick), k.c)


def H_cap(f):
    k = Skull(f); low = lambda lon: 6 + 7 * math.cos(math.radians(lon)); groove = lambda lon, v: -.0016 * math.exp(-((((lon + 30) % 60) - 30) / 1.6) ** 2) + .006 * math.sin(math.pi * min(1, v * 1.1)) * (1 + .5 * math.cos(math.radians(lon)))
    out = H_crop(f, True) + [dome(k, low, .013, 'clothA', disp=groove, nx=144)]
    def brim(u, v):                                 # visière cintrée, piquée
        a = (u - .5) * 118; p = k.at(a, low(a) + 2, .0145); x = (u - .5) * 2; d = np.array([.012 * x * v, -.078 * v * (1 - .93 * x * x) ** .5, -.012 * v - .021 * x * x * v + .0006 * math.sin(v * 44)]); return p + d
    b = surface('visière', brim, 40, 18, 'clothB', closed=False); m = b.modifiers.new('e', 'SOLIDIFY'); m.thickness = .0034; m.offset = 0; apply(b); fix(b); shade(b, 60)
    Q = [k.at(a, low(a) + 3.5, .0142) for a in np.arange(0, 360, 5)]; out += [b, bead('bouton', k.at(0, 90, .0135), (0, 0, 1), .0075, .004, 'clothB'), ribbon('bandeau', Q, [k.normal(q) for q in Q], .018, .0016, 'clothA', True)]
    for a in (75, -75):
        for l in (52, 44):
            p = k.at(a, l, .0185); out.append(bead('œillet', p, k.normal(p), .0034, .0014, 'clothB', 12))
    q = k.at(180, 9, .017); out.append(block('réglage', q, (.034, .005, .014), 'clothB', .002, facing(k.normal(q))))
    return out


def H_beanie(f):
    """Bonnet côtelé à revers."""
    k = Skull(f); r = lambda lon, a: a * (.5 + .5 * math.cos(math.radians(lon * 56))); low = lambda lon: 2 + 6 * math.cos(math.radians(lon))
    top = dome(k, low, .016, 'clothA', 30, 336, lambda lon, v: r(lon, .0026) * min(1, v * 3) + .010 * (1 - v) ** 2 + .0035 * math.sin(v * 9 + math.sin(math.radians(lon * 2))) * (1 - v), 0)
    def cuff(u, v):
        lon = u * 360; e = [(0, .0245), (.35, .0275), (.8, .026), (1, .020), (1.0, .013)]; i = min(int(v * 4), 3); w = v * 4 - i; la = e[i][0] * (1 - w) + e[i + 1][0] * w; t = e[i][1] * (1 - w) + e[i + 1][1] * w; return k.at(lon, low(lon) + 21 - la * 25, t + r(lon, .003))
    c = outward(surface('revers', cuff, 336, 8, 'clothB'), k.c); q = k.at(24, 14, .0295); lab = block('étiquette', q, (.024, .0022, .015), 'clothA', .001, facing(k.normal(q)))
    return H_crop(f, True) + [top, c, lab]


def H_visor(f):
    """Visière connectée : verre courbe, monture usinée, modules de tempe, ligne lumineuse."""
    k = Skull(f); c = k.c + np.array([0, -.012, -.002]); R = lambda t: np.array([.092 + t, .108 + t])
    def arc(a, z, t):
        r = R(t); return c + np.array([math.sin(a) * r[0], -math.cos(a) * r[1], z])
    A = 1.52
    def lens(u, v):
        a = (u - .5) * 2 * A; n_ = math.exp(-(a / .16) ** 2); h = .021 * (1 - .32 * abs(a / A) ** 3); return arc(a, .006 + (v - .5) * 2 * h + (.007 * n_ if v < .5 else 0) * (1 - v * 2), .002 - .004 * (v * 2 - 1) ** 2)
    L = surface('verre', lens, 64, 10, 'lens', closed=False); m = L.modifiers.new('e', 'SOLIDIFY'); m.thickness = .003; m.offset = 0; apply(L); fix(L); shade(L, 50); out = [L]; aa = np.linspace(-A * 1.0, A * 1.0, 72); N = [np.array([math.sin(a), -math.cos(a), 0]) for a in aa]
    out.append(ribbon('arcade', [arc(a, .006 + .021 * (1 - .32 * abs(a / A) ** 3) + .002, .0005) for a in aa], N, .009, .0035, 'trim')); out.append(ribbon('ligne', [arc(a, .006 + .021 * (1 - .32 * abs(a / A) ** 3) + .002, .0036) for a in aa * .92], [N[i] for i in range(72)], .0030, .0014, 'neon')); out.append(ribbon('bas', [arc(a, .006 - .021 * (1 - .32 * abs(a / A) ** 3) + .007 * math.exp(-(a / .16) ** 2), .0) for a in aa], N, .0045, .0025, 'trim'))
    for s in (1, -1):
        p = arc(s * 1.50, .006, .004); r = facing((s, -.05, 0)); out += [block('module', p + np.array([s * .001, .012, 0]), (.052, .012, .030), 'trim', .004, r, 3), block('veilleuse', p + np.array([s * .0072, .010, -.006]), (.026, .002, .003), 'neon', .0008, r), block('branche', p + np.array([s * -.002, .058, .002]), (.060, .005, .010), 'trim', .002, facing((s, .16, 0)))]
    return out


def H_phones(f):
    k = Skull(f); out = []; P = [k.c + np.array([math.sin(a) * .111, .010, math.cos(a) * .137 - .010]) for a in np.linspace(-1.62, 1.62, 60)]; N = [unit(p - (k.c + np.array([0, .010, -.01]))) for p in P]
    out += [ribbon('arceau', P, N, .026, .0045, 'clothB'), ribbon('coussin', [p - n * .005 for p, n in zip(P[14:46], N[14:46])], [-n for n in N[14:46]], .030, .006, 'trim')]
    for s in (1, -1):
        c = k.c + np.array([s * .098, .008, -.022]); X = np.array([s, 0, 0.]); el = lambda r, h: [c + X * h + np.array([0, math.cos(a) * r, math.sin(a) * r * 1.16]) for a in np.arange(40) * math.pi / 20]
        prof = [(.030, -.006), (.040, -.006), (.043, .000), (.042, .007), (.036, .009)]; V = np.array([el(r, h) for r, h in prof]).reshape(-1, 3); F = [(j * 40 + i, j * 40 + (i + 1) % 40, (j + 1) * 40 + (i + 1) % 40, (j + 1) * 40 + i) for j in range(4) for i in range(40)]; out.append(shade(fix(mesh('oreillette', [tuple(v) for v in V], F, 'trim')), 70))
        prof = [(.0365, .006), (.0375, .014), (.035, .021), (.028, .0235), (.027, .0225), (.012, .0225), (.0, .0235)]; V = np.array([el(r, h) for r, h in prof]).reshape(-1, 3); F = [(j * 40 + i, j * 40 + (i + 1) % 40, (j + 1) * 40 + (i + 1) % 40, (j + 1) * 40 + i) for j in range(6) for i in range(40)]; out.append(shade(fix(mesh('coque', [tuple(v) for v in V], F, 'clothB')), 40)); Q = np.array(el(.0315, .0232)); out.append(ribbon('anneau', Q, np.repeat([X], 40, 0), .0035, .0012, 'neon', True)); out.append(block('fourche', c + X * .012 + np.array([0, 0, .050]), (.010, .014, .040), 'trim', .003))
    return out


def H_mask(f):
    """Masque filtrant souple : coutures, joint, deux cartouches."""
    k = Skull(f); c = k.c + np.array([0, -.028, -.062]); r = np.array([.077, .098, .055])
    def fn(u, v):
        a = (u - .5) * 2 * 1.50; b = (v - .5) * 2 * 1.12 * (1 - .28 * abs((u - .5) * 2) ** 2.5); p = c + np.array([math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)]) * r; ridge = .007 * math.exp(-(a / .28) ** 2) * math.cos(b); return p + np.array([0, -ridge, 0]) + unit(p - c) * (.0010 * math.sin(v * 26) * (1 - abs(u - .5) * 2))
    o = surface('masque', fn, 56, 26, 'clothB', closed=False); m = o.modifiers.new('e', 'SOLIDIFY'); m.thickness = .0035; m.offset = 0; apply(o); fix(o); out = [shade(o, 70)]
    E = [fn(u, 1) for u in np.linspace(.02, .98, 40)]; E2 = [fn(u, 0) for u in np.linspace(.02, .98, 40)]; out += [tube('joint', E, .0028, 'trim'), tube('joint', E2, .0028, 'trim')]
    for s in (1, -1):
        p = fn(.5 + s * .20, .36); n = unit((p - c) / r ** 2); out += [bead('cartouche', p + n * .004, n, .0205, .013, 'trim', 28), bead('grille', p + n * .017, n, .0145, .003, 'trim', 20)]
        x = unit(np.cross(n, (0, 0, 1.))); y = np.cross(n, x)
        for i in range(-2, 3):
            w = math.sqrt(1 - (i / 2.8) ** 2) * .013; out.append(tube('fente', [p + n * .0205 + y * i * .0045 - x * w, p + n * .0205 + y * i * .0045 + x * w], .0011, 'trim', 6))
        P = [fn(.5 + s * .49, .55), k.at(s * 95, -8, .010), k.at(s * 130, 2, .012), k.at(s * 180, 8, .012)]; Q = resample(P, .01); out.append(ribbon('sangle', Q, [k.normal(q) for q in Q], .010, .0022, 'trim'))
    return out


def H_helmet(f):
    """Casque intégral d'intervention : coque en plaques, visière teintée, aérations, modules, ligne lumineuse."""
    k = Skull(f); c = k.c + np.array([0, .004, -.004]); r = np.array([.120, .142, .148])
    def shape(d, t=0.):
        q = d * (r + t); z = d[2]; low = float(ss(.1, .9, -z)); q[0] *= 1 - .16 * low; q[1] = q[1] * (1 - .10 * low * (d[1] > 0)) - .016 * float(ss(-.05, .75, -z)) * max(0, -d[1]) ** 2; return c + q
    sph = lambda a, b: np.array([math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)])
    win = lambda a: (math.radians(15 - 5 * abs(a / 1.35) ** 2), math.radians(-23 + 9 * abs(a / 1.35) ** 2)); A = 1.32; out = []
    def hood_(u, v):                                 # calotte au-dessus de la fenêtre
        a = u * 2 * math.pi - math.pi; hi = win(a)[0] if abs(a) < A else math.radians(-4 + 0 * a); return shape(sph(a, math.pi / 2 - (math.pi / 2 - hi) * v), .0015 * (abs(math.sin(a)) < .17) * (v > .1))
    def chin(u, v):                                  # mentonnière et nuque
        a = u * 2 * math.pi - math.pi; hi = win(a)[1] if abs(a) < A else math.radians(-7); lo = math.radians(-62 if abs(a) < 1.6 else -62 + 8 * float(ss(1.6, 2.6, abs(a)))); return shape(sph(a, hi + (lo - hi) * v), .003 * math.sin(math.pi * v))
    for fn, nm, sl in ((hood_, 'calotte', 'trim'), (chin, 'mentonnière', 'trim')):
        o = surface(nm, fn, 120, 26, sl); outward(o, c); m = o.modifiers.new('e', 'SOLIDIFY'); m.thickness = .006; m.offset = -1; m = o.modifiers.new('b', 'BEVEL'); m.width = .0016; m.segments = 2; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(50); apply(o); out.append(shade(o, 45))
    glass = surface('visière', lambda u, v: shape(sph((u - .5) * 2 * (A + .10), (lambda w: (w[0] + .05) + (w[1] - w[0] - .10) * v)(win((u - .5) * 2 * A))), -.0035 + .003 * math.sin(math.pi * v)), 64, 14, 'glass', closed=False); outward(glass, c); out.append(glass)
    aa = np.linspace(-A, A, 80)
    for w, t, wd in ((0, .001, .007), (1, .001, .007)):
        P = [shape(sph(a, win(a)[w]), t) for a in aa]; out.append(ribbon('joncs', P, [unit(p - c) for p in P], wd, .003, 'dark'))
    P = [shape(sph(a, win(a)[0] + .085), .0012) for a in np.linspace(-1.05, 1.05, 60)]; out.append(ribbon('ligne', P, [unit(p - c) for p in P], .0042, .0018, 'neon'))
    for s in (1, -1):                                # crête, plaques latérales, modules d'oreille, évents
        P = [shape(sph(s * .30 if b < 1.2 else s * .30, b) if b < math.pi / 2 else sph(math.pi - s * .30, math.pi - b), .001) for b in np.linspace(.55, 2.7, 60)]; out.append(ribbon('nervure', P, [unit(p - c) for p in P], .010, .0045, 'trim'))
        p = shape(sph(s * 1.62, -.10)); n = np.array([s, 0, 0.]); out += [bead('module', p - n * .004, n, .034, .013, 'dark', 36), bead('disque', p + n * .009, n, .022, .004, 'trim', 30)]; Q = np.array([p + n * .0125 + np.array([0, math.cos(a) * .0275, math.sin(a) * .0275]) for a in np.arange(40) * math.pi / 20]); out.append(ribbon('anneau', Q, np.repeat([n], 40, 0), .0028, .0012, 'neon', True))
        for i in range(3):
            q = shape(sph(s * (.30 + i * .13), -.62 - i * .02), .003); nn = unit(q - c); out.append(block('évent', q, (.013, .005, .020), 'dark', .0018, facing(nn)))
    q = shape(sph(0, -.60), .004); out.append(block('filtre', q, (.034, .012, .026), 'dark', .004, facing(unit(q - c)), 3)); P = [shape(sph(a, -1.06), -.002) for a in np.linspace(-math.pi, math.pi, 90, endpoint=False)]; out.append(tube('bourrelet', P, .0075, 'dark', 8, True))
    return out


# ------------------------------------------------------------------ chaussures
def last(f, s, top, puff, name, slot, vox=.0045):
    """Forme de la chaussure : pied du corps, orteils réunis, gonflé."""
    J = f.J; b = 18 if s > 0 else 22; ax = J[b]
    o = shell(f.body, name, lambda P, W: (P[:, 0] * s > 0) & (P[:, 2] < top + .05), lambda P, W: np.full(len(P), .0085), 0, slot); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); m = o.modifiers.new('v', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; apply(o)
    P = coords(o); E = neighbours(o.data); d = unit((J[b + 1] - ax) * (1, 1, 0)); t = (P - ax) @ d; low = 1 - ss(.11, .16, P[:, 2]); Q = smooth(P, E, 26, .5, None); Q = P + (Q - P) * (low * (.55 + .45 * ss(.02, .10, t)))[:, None]; put(o, Q); N = normals(o); put(o, Q + N * (puff * low + .002)[:, None])
    bm = bmesh.new(); bm.from_mesh(o.data)
    for co, no in (((0, 0, top), (0, -.18, 1) if top < .16 else (0, 0, 1)), ((0, 0, .016), (0, 0, -1))):
        if top < .16 and no[2] > 0:
            co = tuple(ax * (1, 1, 0) + np.array([0, 0, top]))
        bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=co, plane_no=no, clear_outer=True)
    bm.to_mesh(o.data); bm.free(); return o, ax, d


def outline(o, z, n=96, grow=.0):
    """Contour de la semelle : enveloppe du bas de la tige."""
    from scipy.spatial import ConvexHull
    P = coords(o); P = P[P[:, 2] < z][:, :2]; h = P[ConvexHull(P).vertices]; L = np.c_[h, np.zeros(len(h))]; Q = ring(L, n)
    for _ in range(10):
        Q = Q * .5 + (np.roll(Q, 1, 0) + np.roll(Q, -1, 0)) * .25
    N = normal_ring(Q); return Q + N * grow, N


def sole(o, ax, d, slot, prof, lug=0., heel=0., name='semelle'):
    """Semelle profilée : (retrait, hauteur) de bas en haut, crantée, avec relevé de pointe."""
    Q, N = outline(o, .055, 144); t = (Q - ax) @ d; hi, lo = t.max(), t.min(); toe = ss(hi - .075, hi, t) * .010; side = np.array([d[1], -d[0], 0]); w = (Q - ax) @ side; waist = np.exp(-((t - .045) / .035) ** 2) * .006; V, F = [], []; n = len(Q)
    Q = Q - N * waist[:, None]
    for j, (r, z) in enumerate(prof):
        cut_ = lug * ((np.arange(n) // 3) % 2) * (1 if j < 3 else 0); zz = z + toe * (1 if z < .02 else 1.05) + (heel * (t > .0 + .02) * (t < .075) if j < 2 else 0); V += [tuple(q) for q in Q + N * (r - cut_)[:, None] + np.c_[np.zeros(n), np.zeros(n), zz]]
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)] + [tuple(range(n))[::-1], tuple(range((len(prof) - 1) * n, len(prof) * n))]
    return shade(fix(mesh(name, V, F, slot)), 40)


def instep(T, ax, d, a, b, n):
    """Ligne du coup-de-pied, de la pointe (a) vers la cheville (b) le long du pied, vue de dessus."""
    C, N = [], []
    for t in np.linspace(a, b, n):
        h = T.ray_cast(Vector(ax * (1, 1, 0) + d * t + np.array([0, 0, .4])), Vector((0, 0, -1)), .5)
        if h[0] is not None:
            C.append(np.array(h[0])); N.append(np.array(h[1]))
    return np.array(C), np.array(N)


def across(T, p, n, side, w, k=9, lift=.002):
    """Lacet posé en travers, plaqué sur la tige."""
    C, N = [], []
    for x in np.linspace(-1, 1, k):
        o = p + side * x * w + n * .05; h = T.ray_cast(Vector(o), Vector(-n), .12)
        if h[0] is not None:
            m = np.array(h[1]); m = m if m @ n > 0 else -m; C.append(np.array(h[0]) + m * (lift + .0016 * (1 - x * x))); N.append(m)
    return np.array(C), np.array(N)


def overlay(o, where, t, slot, name):
    """Empiècement : zone de la tige recouverte d'une seconde épaisseur, bord net."""
    q = link(o.copy()); q.data = o.data.copy(); q.name = name; q.data.materials.clear(); q.data.materials.append(mat(slot)); bm = bmesh.new(); bm.from_mesh(q.data)
    for co, no in where:
        bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=co, plane_no=no, clear_outer=True)
    bm.to_mesh(q.data); bm.free(); N = normals(q); put(q, coords(q) + N * t); hem(q, t + .001); return shade(q, 50)


def laces(o, ax, d, a, b, n, w, slot, eye='metal'):
    T = tree_of(o); side = np.array([d[1], -d[0], 0]); C, N = instep(T, ax, d, a, b, n * 2); out = []
    for i in range(len(C)):
        p, m = C[i], unit(N[i] * (1, 1, 1)); x = side * (1 if i % 2 else -1); q = unit(side + d * .30 * (1 if i % 2 else -1)); L, M = across(T, p, m, q, w)
        if len(L) > 4 and np.linalg.norm(np.diff(L, axis=0), axis=1).max() < .02:
            out.append(ribbon('lacet', L, M, .0055, .0018, slot)); out += [bead('œillet', L[e], M[e], .0040, .0014, eye, 10) for e in (0, -1)]
    if len(C):
        p, m = C[-1] + N[-1] * .005, N[-1]
        for s in (1, -1):                            # nœud
            B = [p, p + side * s * .014 + m * .008 + d * .004, p + side * s * .027 + m * .004 + d * .012, p + side * s * .021 - m * .001 + d * .016, p + d * .003]; t = np.linspace(0, 1, 5); u = np.linspace(0, 1, 18); from_ = np.stack([np.interp(u, t, [q[i] for q in B]) for i in range(3)], 1)
            for _ in range(3):
                from_[1:-1] = from_[1:-1] * .5 + (from_[:-2] + from_[2:]) * .25
            out.append(tube('boucle', from_, .0019, slot, 6)); E = np.array([p + side * s * (.004 + .020 * t_) + d * .030 * t_ + m * (.003 - .010 * t_ * t_) for t_ in np.linspace(0, 1, 9)]); out.append(tube('bout', E, .0018, slot, 6))
        out.append(bead('nœud', p, m, .0052, .005, slot, 10))
    return out


def collar_pad(o, ax, r, slot):
    L = max(loops(o), key=lambda q: q[:, 2].mean()); Q = ring(L, 60)
    for _ in range(4):
        Q = Q * .5 + (np.roll(Q, 1, 0) + np.roll(Q, -1, 0)) * .25
    return tube('bourrelet', Q - normal_ring(Q) * r * .3, r, slot, 10, True)


def H_sneakers(f):
    out = []; J = f.J; z = 1.08 if f.big else 1.
    for s, b in ((1, 18), (-1, 22)):
        o, ax, d = last(f, s, .105 * z, .0035, 'tige', 'clothB'); shade(o, 70); P = coords(o); t1 = ((P - ax) @ d).max(); n3 = lambda v: tuple(v); parts = [o, collar_pad(o, ax, .0075, 'clothB')]
        parts.append(overlay(o, [(n3(ax * (1, 1, 0) + d * (t1 - .062) + (0, 0, .03)), n3(unit(-d + np.array([0, 0, .55]))))], .0022, 'clothA', 'bout')); parts.append(overlay(o, [(n3(ax * (1, 1, 0) + d * -.012 + (0, 0, .03)), n3(unit(d + np.array([0, 0, .30])))), ((0, 0, .088 * z), (0, 0, 1))], .0026, 'clothA', 'contrefort'))
        T = tree_of(o); side = np.array([d[1], -d[0], 0])
        for e in (1, -1):                            # empiècement latéral : trois lignes obliques
            for i in range(3):
                C, N = [], []
                for u in np.linspace(0, 1, 16):
                    c = ax * (1, 1, 0) + d * (.018 + i * .017 + .026 * u) * z + np.array([0, 0, (.034 + .044 * u - i * .004 * u) * z]); h = T.ray_cast(Vector(c), Vector(side * e), .12)
                    if h[0] is not None:
                        m = np.array(h[1]); C.append(np.array(h[0])); N.append(m if m @ (side * e) > 0 else -m)
                if len(C) > 6:
                    parts.append(ribbon('bande', C, N, .0075, .0022, 'neon' if i == 2 else 'clothA'))
        parts += laces(o, ax, d, t1 - .078, .030, 3, .021, 'white'); parts.append(sole(o, ax, d, 'sole', [(-.010, 0), (-.001, .0008), (.0035, .004), (.0035, .0105), (.0015, .0125), (.0045, .0145), (.0045, .024), (.0025, .0285), (-.004, .030), (-.016, .029)], .0022))
        for q in parts:
            f.pose(q)
        sock = shell(f.body, 'chaussette', (lambda s: lambda P, W: (P[:, 0] * s > 0) & (P[:, 2] > .06) & (P[:, 2] < .24))(s), lambda P, W: np.full(len(P), .0035), 2, 'clothA', [((0, 0, .205), (0, 0, 1), None), ((0, 0, .078), (0, 0, -1), None)]); hem(sock, .002); out += parts + [shade(sock, 70)]; R = ring(max(loops(sock), key=lambda q: q[:, 2].mean()), 60); out.append(f.pose(ribbon('bord', R - np.array([0, 0, .012]), normal_ring(R), .022, .0018, 'clothA', True)))
    return out


def H_boots(f):
    out = []; J = f.J; top = .265 if f.big else .245
    for s, b in ((1, 18), (-1, 22)):
        o, ax, d = last(f, s, top, .0045, 'tige', 'leather'); shade(o, 70); P = coords(o); t1 = ((P - ax) @ d).max(); side = np.array([d[1], -d[0], 0]); parts = [o, collar_pad(o, ax, .0075, 'leather')]; n3 = lambda v: tuple(v)
        parts += [overlay(o, [(n3(ax * (1, 1, 0) + d * (t1 - .066) + (0, 0, .03)), n3(unit(-d + np.array([0, 0, .5]))))], .0028, 'leather', 'coque'), overlay(o, [(n3(ax * (1, 1, 0) + d * -.008 + (0, 0, .03)), n3(unit(d + np.array([0, 0, .25])))), ((0, 0, .115), (0, 0, 1))], .0028, 'leather', 'contrefort')]
        parts += laces(o, ax, d, t1 - .085, .034, 2, .021, 'dark'); T = tree_of(o)
        for i, z in enumerate(np.linspace(.128, top - .022, 5)):   # laçage de la tige
            c = np.array([np.interp(z, [J[b][2], J[b - 1][2]], [J[b][0], J[b - 1][0]]), np.interp(z, [J[b][2], J[b - 1][2]], [J[b][1], J[b - 1][1]]), z]); C, N = [], []
            for a in np.linspace(-.62, .62, 11):
                q = d * math.cos(a) + side * math.sin(a) + np.array([0, 0, .10 * a * (1 if i % 2 else -1)]); h = T.ray_cast(Vector(c), Vector(q), .15)
                if h[0] is not None:
                    C.append(np.array(h[0]) + unit(q) * .002); N.append(unit(q))
            if len(C) > 5:
                parts.append(ribbon('lacet', C, N, .0055, .002, 'dark')); parts += [bead('crochet', C[e], N[e], .0048, .003, 'metal', 10) for e in (0, -1)]
        R = slice_ring(o, np.array([J[b][0], J[b][1], top - .055]), np.array([0, 0, 1.])); N = normal_ring(R); parts.append(ribbon('sangle', R, N, .020, .0035, 'leather', True)); i = int(np.argmax(R @ side * s)); parts.append(block('boucle', R[i] + N[i] * .006, (.026, .004, .026), 'metal', .002, facing(N[i])))
        parts.append(sole(o, ax, d, 'dark', [(-.010, 0), (-.001, .0008), (.005, .004), (.005, .016), (.002, .018), (.0055, .020), (.0055, .030), (.003, .0345), (-.004, .036), (-.016, .035)], .0055, .010))
        out += [f.pose(q) for q in parts]
    return out


# ------------------------------------------------------------------ sacs
def H_backpack(f):
    J = f.J; k = f.k; v = socle(f, .030); T = tree_of(v); z = J[3][2] - .075; h = ray(T, 0, z, BACK); y = h[0][1] + .062; out = []
    def bag(c, size, slot, r, puff, name):
        o = block(name, (0, 0, 0), size, slot, r, None, 5); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .04], cuts=9, use_grid_fill=True); bm.to_mesh(o.data); bm.free(); P = coords(o); q = P / (np.array(size) / 2); w = (1 - np.clip(np.abs(q), 0, 1) ** 2); N = normals(o); P = P + N * (puff * (w[:, 0] * w[:, 2] + w[:, 1] * .3) + .0016 * np.sin(P[:, 0] * 60 + np.sin(P[:, 2] * 34) * 2) * w[:, 2])[:, None]; P[:, 0] *= 1 - .14 * np.clip(q[:, 2], 0, 1) ** 2; put(o, P + np.array(c)); return shade(o, 60)
    out += [bag((0, y, z), (.265, .125, .385), 'clothB', .045, .012, 'corps'), bag((0, y + .074, z - .075), (.205, .060, .185), 'clothB', .024, .008, 'poche'), bag((0, y + .066, z + .085), (.190, .030, .080), 'trim', .012, .004, 'poche haute')]
    B = tree_of(out[0]); B2 = tree_of(out[1])
    for t, zz, w, hh in ((B, z + .150, .110, 0), (B2, z - .015, .092, 0)):   # fermetures
        C, N = onto(t, [(x, zz - .35 * abs(x) ** 2 / .11) for x in np.linspace(-w, w, 60)], BACK, .001); out += [ribbon('zip', C, N, .011, .0022, 'trim'), ribbon('dents', C, N, .0045, .0040, 'metal')]; out.append(block('tirette', C[-1] + N[-1] * .006 + np.array([0, 0, -.014]), (.007, .003, .026), 'metal', .0012, facing(N[-1])))
    q = line(B2, (-.055, z - .125), (.055, z - .125), BACK, .006, .003, 'neon'); out.append(q)
    for s in (1, -1):
        for dz in (.105, -.02):                      # sangles de compression
            P = [(s * .10, y + .055, z + dz), (s * .134, y + .030, z + dz), (s * .138, y - .010, z + dz), (s * .128, y - .050, z + dz)]; Q = resample(P, .008); N = np.array([unit((q - np.array([0, y - .02, z + dz])) * (1, 1, 0)) for q in Q]); out.append(ribbon('sangle', Q + N * .002, N, .018, .0025, 'trim')); out.append(block('clip', Q[len(Q) // 2] + N[len(Q) // 2] * .005, (.022, .007, .026), 'trim', .0025, facing(N[len(Q) // 2])))
        P = []                                       # bretelle : du haut du sac, par-dessus l'épaule, jusque sous le bras
        x0 = s * .088 * k
        for zz in np.linspace(J[3][2] + .055, f.neck + .035, 8):
            h = ray(T, x0, zz, BACK)
            if h:
                P.append(h[0])
        for yy in np.linspace(.05, -.06, 8):
            h = T.ray_cast(Vector((x0, yy, f.neck + .115)), Vector((0, 0, -1)), .6); P.append(np.array(h[0]))
        for u in np.linspace(0, 1, 12):
            h = ray(T, s * (.092 + .052 * u ** 2) * k, f.neck + .005 - u * .215, FRONT)
            if h:
                P.append(h[0])
        P = resample(P, .008)
        for _ in range(10):
            P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25
        c0 = np.array([0, .01, J[2][2] + .05]); N = np.array([unit((q - c0) * (.45, 1, 1)) for q in P]); out += [ribbon('bretelle', P, N, np.interp(np.linspace(0, 1, len(P)), [0, .2, .75, 1], [.036, .056, .052, .028]), .009, 'trim'), ribbon('galon', P + N * .0088, N, .020, .002, 'clothB')]
        e = P[-1]; Q = resample([e, (e + np.array([s * .035, .05, -.05])), np.array([s * .165 * k, .045, z - .10]), np.array([s * .115, y - .045, z - .165])], .01)
        for _ in range(12):
            Q[1:-1] = Q[1:-1] * .5 + (Q[:-2] + Q[2:]) * .25
        out += [ribbon('sangle basse', Q, np.array([unit((q - np.array([0, .01, q[2]]))) for q in Q]), .018, .0028, 'trim'), block('réglage', e + N[-1] * .008, (.030, .006, .020), 'metal', .002, facing(N[-1]))]
    out.append(tube('poignée', [(-.032, y - .045, z + .19), (-.026, y - .045, z + .222), (0, y - .045, z + .230), (.026, y - .045, z + .222), (.032, y - .045, z + .19)], .0062, 'trim')); bpy.data.objects.remove(v); return [f.pose(o) for o in out if o]


def H_satchel(f):
    """Sacoche en cuir : rabat, boucles, sangle en travers du buste."""
    J = f.J; k = f.k; v = socle(f, .030); T = tree_of(v); z = f.low - .085; h = T.ray_cast(Vector((0, .01, z + .05)), Vector((-1, 0, 0)), .4); x = h[0].x - .048; c = np.array([x, .015, z]); r = facing((-1, 0, 0)); out = [block('sac', c, (.255, .078, .185), 'leather', .016, r, 4), block('rabat', c + np.array([-.006, 0, .036]), (.268, .084, .125), 'leather', .014, r, 4), block('poche', c + np.array([-.036, 0, -.048]), (.180, .022, .078), 'clothB', .008, r, 3)]
    for s in (1, -1):
        p = c + np.array([-.050, s * .066, -.004]); out += [block('patte', p, (.024, .006, .098), 'leather', .0022, r), block('boucle', p + np.array([-.004, 0, -.018]), (.034, .004, .026), 'metal', .002, r), bead('rivet', p + np.array([-.003, 0, .036]), (-1, 0, 0), .005, .002, 'metal', 12)]
    P = [c + np.array([.0, -.118, .085])]
    for u in np.linspace(.10, 1, 26):
        xx = (x + .055) * (1 - u) + .100 * k * u; zz = (f.low + .015) * (1 - u) + (f.neck + .008) * u; h = ray(T, xx, zz, FRONT); h and P.append(h[0])
    for yy in np.linspace(-.05, .06, 8):
        h = T.ray_cast(Vector((.104 * k, yy, f.neck + .115)), Vector((0, 0, -1)), .6); P.append(np.array(h[0]))
    for u in np.linspace(1, .10, 26):
        xx = (x + .055) * (1 - u) + .100 * k * u; zz = (f.low + .015) * (1 - u) + (f.neck + .008) * u; h = ray(T, xx, zz, BACK); h and P.append(h[0])
    P.append(c + np.array([.0, .118, .085])); P = resample(P, .009)
    for _ in range(12):
        P[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25
    c0 = np.array([0, .01, 0]); N = np.array([unit(((q - c0) * (1, 1, 0)) + np.array([0, 0, .25 * float(ss(f.neck - .1, f.neck + .02, q[2]))])) for q in P]); out += [ribbon('sangle', P, N, .034, .0035, 'leather'), block('réglage', P[9] + N[9] * .006, (.042, .006, .034), 'metal', .002, facing(N[9]))]
    bpy.data.objects.remove(v); out = [f.pose(o) for o in out]
    return out


WEAR = {n[2:]: g for n, g in list(globals().items()) if n.startswith('H_')}
TRI = dict(bob=20000, long=26000, tail=20000, locs=17000, buzz=2400, crop=16000, curls=20000, bun=17000, cap=15000, beanie=17000, visor=3500, phones=4500, mask=4000, helmet=12000, sneakers=13000, boots=14000, backpack=11000, satchel=6000)
STRANDS = dict.fromkeys(('crop', 'curls', 'bun', 'cap', 'beanie', 'bob', 'long', 'tail', 'locs'), [1, .5, .12])
ON_HEAD = ('bob', 'long', 'tail', 'locs', 'buzz', 'crop', 'curls', 'bun', 'cap', 'beanie', 'visor', 'phones', 'mask', 'helmet')

if __name__ == '__main__':
    args = [a for a in sys.argv[3:] if not a.startswith('--')]; view = next((a[6:] for a in sys.argv if a.startswith('--vue=')), None)
    for n in args or [r + '-' + p for r in 'AB' for p in WEAR]:
        t = time.time(); bpy.ops.wm.open_mainfile(filepath=sys.argv[1]); R, p = n.split('-'); f = Fit(R, sys.argv[1])
        try:
            obs = [o for o in WEAR[p](f) if o]
        except Exception:
            import traceback; traceback.print_exc(file=sys.stdout); print('ÉCHEC', n, flush=True); continue
        if p in ON_HEAD:
            for o in obs:
                f.pose(o, fixed=HEAD)
        raw(obs, n, sys.argv[2], reach=.05 if p in ON_HEAD else .08, info={'tris': TRI[p], **({'strands': STRANDS[p]} if p in STRANDS else {})})
        if view:
            f.dummy.hide_render = f.bust.hide_render = f.nohand.hide_render = True
            if p in ON_HEAD:
                f.body.hide_render = True; k = Skull(f); s = surface('tête', lambda u, v: k.at(u * 360, 90 - 180 * v), 48, 24, 'skin'); shot(os.path.join(view, n + '.png'), tuple(k.c), .85, 40, 8, (560, 640), 10)
            elif p in ('sneakers', 'boots'):
                shot(os.path.join(view, n + '.png'), (0, -.03, .10), 1.1, 38, 22, (560, 640), 10)
            else:
                shot(os.path.join(view, n + '.png'), (0, 0, f.J[1][2]), 2.0, 145 if p == 'backpack' else -40, 6, (560, 640), 10)
        print('FAIT', n, round(time.time() - t), 's', flush=True)
