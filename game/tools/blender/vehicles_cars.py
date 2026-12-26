"""Massilia v0.79 : automobiles et utilitaires. Une cage de subdivision par silhouette, puis joints, vitrages, optiques et mécanique."""
from vehicles_core import *

# Rangs de la cage, de l'avant vers l'arrière :
# avancée basse, avancée haute, z axe du dessus, z de l'arête de pavillon, x de cette arête, z de ceinture, x de ceinture, largeur (parts de demi-largeur)
SHAPE = {}
SHAPE['sedan'] = dict(rows=[
    (1.96, 1.93, .640, .605, .66, .53, .80, .80),
    (1.80, 1.78, .720, .700, .74, .62, .90, .915),
    (1.50, 1.48, .790, .790, .78, .72, .945, .975),
    (1.16, 1.22, .850, .850, .79, .80, .955, 1.0),
    (.80, 1.00, .915, .900, .78, .850, .945, 1.0),
    (.42, .52, 1.215, 1.140, .725, .870, .940, .995),
    (.02, .10, 1.410, 1.330, .660, .880, .950, .99),
    (-.42, -.42, 1.432, 1.352, .645, .895, .950, .995),
    (-.90, -.98, 1.400, 1.305, .630, .915, .955, 1.0),
    (-1.28, -1.44, 1.215, 1.130, .655, .930, .955, 1.0),
    (-1.58, -1.78, 1.015, .985, .715, .930, .940, .985),
    (-1.84, -1.96, .975, .955, .735, .910, .890, .945),
    (-2.00, -2.06, .965, .945, .715, .860, .830, .885),
], front=dict(A=2.10, bow=.15, prow=.52, up=.10, low=.10), rear=dict(A=-2.12, bow=.13, prow=.78, up=.03, low=.12), sill=(.215, .1565, .29), bowtop=.10, crease=dict(belt=.55, top=.45, sill=.6))

SEC = [(0, .90), (.13, .968), (.38, .980), (.63, 1.0), (.85, .985)]


def body_cage(d, hw):
    """Anneaux de 16 points par rang, deux calottes ; rend une cage fermée symétrique et ses arêtes tendues."""
    rows = d['rows']; n = len(rows); fa, fb = d['front'], d['rear']; zf, g, zr = d['sill']; sec = d.get('sec', SEC); bt = d.get('bowtop', .1)
    fs = [r[0] for r in rows]; R = []
    fas = lambda c, s: (lambda x, z: c['A'] - s * (c['bow'] * (x / hw) ** 2 / .64 + np.where(z > c['prow'], c['up'], c['low']) * (np.abs(z - c['prow']) / c.get('span', .35)) ** 1.7))
    for i, (fl, ft, zc, zk, xk, zb, xb, w) in enumerate(rows):
        t = (fs[0] - fl) / (fs[0] - fs[-1]); zs = g + (zf - g) * clamp(1 - t / .16) ** 1.5 + (zr - g) * clamp((t - .84) / .16) ** 1.3
        W = hw * w; P = [(0, fl, zs), (.32 * W, fl, zs), (.62 * W, fl, zs), (.82 * W, fl, zs)]
        P += [(W * sx, fl, zs + (zb - zs) * q) for q, sx in sec]
        P += [(xb * hw, fl, zb), (hw * (lerp(xb, xk, .5) + d.get('bulge', .025)), lerp(fl, ft - bt * xk ** 2, .5), lerp(zb, zk, .52))]
        for x, z in ((xk, zk), (xk * .86, lerp(zk, zc, .55)), (xk * .58, lerp(zk, zc, .84)), (xk * .29, lerp(zk, zc, .96)), (0, zc)):
            P.append((x * hw, ft - bt * x * x, z))
        R.append(np.array(P))
    for e, c, s, nx in ((0, fa, 1, 1), (n - 1, fb, -1, n - 2)):
        R[e][:, 1] = fas(c, s)(R[e][:, 0], R[e][:, 2]) - s * c.get('edge', .035)
        for q in (1, 2):   # les rangs voisins suivent le retrait de la calotte
            r = R[e + s * q]; lim = R[e + s * (q - 1)][:, 1] - s * (.07 + .05 * q); r[:, 1] = np.minimum(r[:, 1], lim) if s > 0 else np.maximum(r[:, 1], lim)
    V, F, cr = [], [], {}
    for r in R:
        V += list(r)
    m = 16; tag = lambda i, j: i * m + j
    for i in range(n - 1):
        for j in range(m - 1):
            F.append((tag(i, j), tag(i + 1, j), tag(i + 1, j + 1), tag(i, j + 1)))
    ce = d.get('crease', {}); ck, cs, cb = ce.get('top', .30), ce.get('sill', .5), ce.get('belt', .0)
    for i in range(n - 1):
        for j, c in ((11, ck), (4, cs), (9, cb)):
            cr[(tag(i, j), tag(i + 1, j))] = c
    for end, c, s in ((0, fa, 1), (n - 1, fb, -1)):
        r = R[end]; fy = fas(c, s); ids = {}
        zc0, zc1 = r[0][2], r[15][2]; side = r[4:12]; q = (side[:, 2] - side[0, 2]) / (side[-1, 2] - side[0, 2])
        for v in range(8):
            for u in range(5):
                if u == 4: ids[u, v] = tag(end, 4 + v); continue
                if v == 0: ids[u, v] = tag(end, u); continue
                if v == 7: ids[u, v] = tag(end, 15 - u); continue
                a, b = v / 7, u / 4; bot, top = r[u], r[15 - u]; cen = np.array([0, 0, zc0 + (zc1 - zc0) * q[v]]); sd = side[v]
                p = lerp(bot, top, q[v]) + lerp(cen, sd, b) - lerp(lerp(r[0], r[15], q[v]), lerp(r[4], r[11], q[v]), b)
                # la peau se referme : la calotte est un peu plus étroite que son bord
                p[1] = fy(p[0], p[2]); ids[u, v] = len(V); V.append(p)
        for v in range(7):
            for u in range(4):
                f = (ids[u, v], ids[u + 1, v], ids[u + 1, v + 1], ids[u, v + 1]); F.append(f if s > 0 else f[::-1])
        e = ce.get('front' if s > 0 else 'rear', .25)
        for j in range(4, 11):
            cr[(tag(end, j), tag(end, j + 1))] = e
        for j in range(11, 15):
            cr[(tag(end, j), tag(end, j + 1))] = ce.get('hood' if s > 0 else 'deck', .35)
    V = np.array(V); V = V * [1, -1, 1]; k = len(V)   # f → -Y
    M = np.where(np.abs(V[:, 0]) < 1e-9, np.arange(k), np.arange(k) + k); V2 = np.concatenate([V, V * [-1, 1, 1]])
    F2 = F + [tuple(int(M[a]) for a in f[::-1]) for f in F]; used = np.unique(np.array(F2)); lut = np.zeros(2 * k, int); lut[used] = np.arange(len(used))
    C = {}
    for (a, b), w in cr.items():
        for p, q in ((a, b), (int(M[a]), int(M[b]))):
            C[tuple(sorted((int(lut[p]), int(lut[q]))))] = w
    return V2[used], [tuple(int(lut[a]) for a in f) for f in F2], C, lut[np.arange(n * m)].reshape(n, m)


def shell(d, hw, box, level=3):
    """Peau de base mise aux cotes : box = (x max, y min, y max, z min, z max). Rend la peau et ses lignes de cage [rang, point] = (x, avant, z)."""
    V, F, C, ids = body_cage(d, hw); P, T = subdiv(V, F, level, C)
    lo, hi = P.min(0), P.max(0); X, y0, y1, z0, z1 = box
    P[:, 0] *= X / hi[0]; P[:, 1] = y0 + (P[:, 1] - lo[1]) / (hi[1] - lo[1]) * (y1 - y0); P[:, 2] = z0 + (P[:, 2] - lo[2]) / (hi[2] - lo[2]) * (z1 - z0)
    v = P[T]; vol = np.einsum('ij,ij->i', v[:, 0], np.cross(v[:, 1], v[:, 2])).sum(); L = P[ids] * [1, -1, 1]
    return Skin(P, T if vol > 0 else T[:, ::-1]), L


def only(fn, keep):
    """Champ limité à une zone de la carrosserie."""
    return lambda P: np.where(keep(P), fn(P), 9.)


class Body:
    """Une carrosserie en cours : peau, repères 2D et panier de pièces."""

    def __init__(self, spec, d):
        self.s = spec; self.d = d; self.hw = spec['hw']; self.bag = Bag(); x, b, f, z0, z1 = spec['box']; self.A, self.B, self.g, self.H = f, b, z0, z1
        self.skin, self.L = shell(d, self.hw, (x, -f, -b, z0, z1)); self.wh = spec['wheels']; self.R = spec['wr'] + spec.get('gap', .045)
        self.side = lambda P: np.c_[-P[:, 1], P[:, 2]]
        self.top = lambda P: np.c_[P[:, 0], -P[:, 1]]
        self.face = lambda P: P[:, [0, 2]]
        self.unroll()

    def unroll(self):
        P = self.skin.P; c = P[P[:, 0] == 0]
        for s, n in ((1, 'fs'), (-1, 'rs')):
            q = c[(-c[:, 1] * s > (self.A if s > 0 else -self.B) * .55) ]; q = q[np.argsort(q[:, 2])]; zz = np.linspace(q[0, 2], q[-1, 2], 40)
            ff = np.array([max((-q[:, 1] * s)[np.abs(q[:, 2] - z) < .035], default=0) for z in zz])
            setattr(self, n, lambda P, zz=zz, ff=ff, s=s: np.c_[P[:, 0] + .8 * np.maximum(0, np.interp(P[:, 2], zz, ff) + P[:, 1] * s), P[:, 2]])

    # --- lignes
    def ridge(self, j, n=8):
        """Ligne de cage j dans le plan (avant, z, x)."""
        return catmull(self.L[:, j][:, [1, 2, 0]], n)

    def zat(self, j, f):
        r = self.ridge(j)[::-1]; return np.interp(f, r[:, 0], r[:, 1])

    def xat(self, j, f):
        r = self.ridge(j)[::-1]; return np.interp(f, r[:, 0], r[:, 2])

    # --- champs
    def sideK(self, P):
        return P[:, 0] > .5 * self.hw

    def in_side(self, poly):
        return only(lambda P: sdpoly(self.side(P), poly), self.sideK)

    def in_top(self, poly, z):
        return only(lambda P: sdpoly(self.top(P), poly), lambda P: P[:, 2] > z)

    def in_front(self, poly):
        return only(lambda P: sdpoly(self.fs(P), poly), lambda P: -P[:, 1] > self.A * .55)

    def in_rear(self, poly):
        return only(lambda P: sdpoly(self.rs(P), poly), lambda P: -P[:, 1] < self.B * .55)

    def line(self, pts, where='side', z=.3):
        c, k = {'side': (self.side, self.sideK), 'top': (self.top, lambda P: P[:, 2] > z), 'front': (self.fs, lambda P: -P[:, 1] > self.A * .55), 'rear': (self.rs, lambda P: -P[:, 1] < self.B * .55)}[where]
        return only(lambda P: sdline(c(P), pts), k)

    def charts(self):
        s = self.skin; B, A = self.B, self.A; self.P0 = s.P.copy()
        self.cs = s.chart(self.side, lambda c, n: (n[:, 0] > .2) & (c[:, 0] > .4 * self.hw))
        self.ct = s.chart(self.top, lambda c, n: n[:, 2] > .15)
        self.cf = s.chart(self.fs, lambda c, n: (n[:, 1] < .3) & (-c[:, 1] > A * .55) & (n[:, 2] > -.75) & (n[:, 2] < .85))
        self.cr = s.chart(self.rs, lambda c, n: (n[:, 1] > -.3) & (-c[:, 1] < B * .55) & (n[:, 2] > -.75) & (n[:, 2] < .85))

    # --- opérations
    def glass(self, fn, seal=.017, slot='dark', depth=.0035):
        self.skin.op(fn, [(-.0055, -depth), (-.001, -depth - .003), (.0012, -depth - .003), (.003, -.0005), (seal, -.0005), (seal + .0025, -.0045), (seal + .0065, 0)], ['glass', 'glass', 'dark', slot, slot, 'dark', None])

    def pocket(self, fn, depth, dir=(0, 1, 0), slot='dark', wall='dark', rim=.005):
        self.skin.op(fn, [(-.0045, -depth), (-.0005, -.004), (rim, 0)], [slot, wall, None], dir)

    def panel(self, fn, slot, h=.003, e=.004):
        """Empiècement d'une autre matière, bordé d'un filet creux."""
        self.skin.op(fn, [(-e, h), (-.0008, -.002), (.0008, -.004), (e, 0)], [slot, slot, 'dark', None])

    # --- passages de roue
    def arches(self, flare=.022, width=.10, p=2., lip='trim'):
        hw, R = self.hw, self.R
        self.arch = []
        for f, wr, front in self.wh:
            R = wr + self.s.get('gap', .045); xin = self.s['wx'] - (self.s['ww'] * .5 + (.17 if front else .05))
            def rad(P, f=f, wr=wr, R=R):
                a, z = np.abs(-P[:, 1] - f), P[:, 2] - wr; z = np.maximum(z, 0) if p == 2 else np.maximum(z, 0); return (a ** p + z ** p) ** (1 / p) - R
            self.arch.append((f, wr, R, xin, rad, front))
        def bulge(P, N):
            o = np.zeros_like(P)
            for f, wr, R, xin, rad, _ in self.arch:
                r = rad(P); o[:, 0] = np.maximum(o[:, 0], flare * np.exp(-np.maximum(r, 0) ** 2 / width ** 2 * 1.6) * smooth(.62 * hw, .86 * hw, P[:, 0]) * smooth(-.02, .10, P[:, 2] - self.g))
            return o
        self.bulge = bulge

    def settle(self, fn=None, ratio=.27):
        """Fige la forme : modelé, repères, allègement."""
        self.skin.shape(fn or self.bulge); self.unroll(); self.charts(); self.skin.slim(ratio)

    def open_arches(self, lip=.0, cover=None):
        base = self.P0; hw = self.hw
        for f, wr, R, xin, rad, front in self.arch:
            fn = lambda P, rad=rad, xin=xin: np.maximum(rad(P), xin - P[:, 0]); self.skin.hole(fn)
            E = self.skin.border(rad); P = self.skin.P; N = self.skin.N; b = self.bag; a, c = E.T
            # retour de tôle, puis garde-boue nervuré et joue intérieure
            I = np.array([-1, 0, 0.]); rd = P * [0, 1, 1] - [0, -f, wr]; rd[:, 2] = np.maximum(rd[:, 2], 0); rd = unit(rd)
            q0, q1, q2 = P, P + I * .010 - rd * .004, P + I * .034 + rd * .002; k = len(P)
            V = np.concatenate([q0, q1, q2]); F = np.concatenate([np.stack([a, a + k, c + k], 1), np.stack([a, c + k, c], 1), np.stack([a + k, a + 2 * k, c + 2 * k], 1), np.stack([a + k, c + 2 * k, c + k], 1)])
            F = F[:, ::-1]; u, inv = np.unique(F, return_inverse=True); b.add((V[u], inv.reshape(-1, 3)), cover or 'trim', sym=True)
            n = 26; t = np.linspace(0, math.pi, n + 1); xo = P[np.unique(E)][:, 0].max(); rr = R + .010; low = np.concatenate([[-1], np.arange(n + 1), [n + 1]])
            ny = np.concatenate([[1], np.cos(t), [-1]]); nz = np.concatenate([[0], np.sin(t), [0]]); lows = [base[(np.abs(-base[:, 1] - f - e * rr) < .10) & (base[:, 0] < .75 * hw), 2].min() + .004 - wr for e in (1, -1)]
            zz = np.concatenate([[lows[0]], np.sin(t) * rr, [lows[1]]])
            xs = np.linspace(xin, xo - .012, 9); G = []
            for i, x in enumerate(xs):
                e = .007 if i % 2 else 0.; G.append(np.c_[np.full(n + 3, x), -f + ny * (rr + e), wr + zz + nz * e])
            G = np.array(G); V = G.reshape(-1, 3); F = grid_faces(len(xs), n + 3); m = V[F].mean(1); nn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
            if np.einsum('ij,ij->i', nn, m - [0, -f, wr]).sum() > 0: F = F[:, ::-1]
            b.add((V, F), 'dark', sym=True)
            W = G[0]; c0 = np.array([xin, -f, wr]); V = np.concatenate([W, [c0]]); i = np.arange(len(W)); F = np.stack([np.full(len(W), len(W)), i, (i + 1) % len(W)], 1)
            if np.cross(V[F[3, 1]] - V[F[3, 0]], V[F[3, 2]] - V[F[3, 0]])[0] < 0: F = F[:, ::-1]
            b.add((V, F), 'dark', sym=True)
            self.suspension(f, wr, xin, front)

    def suspension(self, f, wr, xin, front):
        """Porte-moyeu, triangle, combiné, étrier : fixes, la roue tourne devant."""
        b, x, y = self.bag, self.s['wx'], -f; w = self.s['ww'] * .5; k = wr / .34; S = 1 if front else -1
        q = Bag(); xi = x - w * .45
        q.add(rod((xi - .07 * k, y, wr), (xi + .005, y, wr), .058 * k, 14), 'metal')
        q.add(rbox((.024 * k, .036 * k, .115 * k), .01), 'dark', (xi - .055 * k, y + .012, wr + .01))
        for e in (-1, 1):
            q.add(rod((xi - .05 * k, y + .01, wr - .10 * k), (xin - .02, y + e * .15 * k, wr - .075 * k), .016 * k, 8), 'metal')
        q.add(rod((xi - .05 * k, y - S * .09 * k, wr + .02), (xin - .02, y - S * .12 * k, wr + .03), .011 * k, 8), 'metal')
        top = (xin + .03, y + .02, wr + (self.R * .80)); lo = (xi - .075 * k, y + .02, wr + .03); q.add(rod(lo, top, .019 * k, 10), 'metal')
        a, c = A3(lo), A3(top); t = np.linspace(0, 1, 34); Fr = frame(c - a); ang = t * 2 * np.pi * 4.5
        q.add(tube(a + (c - a) * (.28 + .66 * t[:, None]) + (np.cos(ang)[:, None] * Fr[:, 0] + np.sin(ang)[:, None] * Fr[:, 1]) * .042 * k, .0085 * k, 4), 'second')
        # étrier à cheval sur le disque, en haut et vers l'arrière de la roue
        for e, sx in ((-1, .017), (1, .017)):
            pr = [(math.cos(v) * r * wr, math.sin(v) * r * wr) for r, vs in ((.585, np.linspace(1.2, 1.94, 7)), (.40, np.linspace(1.9, 1.24, 6))) for v in vs]
            V, F = prism(fillet(pr, .008, 2), sx * k * .6, .003); R = np.stack([[0, 1, 0], [0, 0, 1], [1, 0, 0]], 1)
            q.add((V, F), 'second', (x - w * .10 + e * .024 * k, y, wr), R)
        for v in np.linspace(1.28, 1.86, 4):
            q.add(rbox((.03 * k, .010 * k, .013 * k), .003), 'second', (x - w * .10, y + math.cos(v) * .565 * wr, wr + math.sin(v) * .565 * wr), euler(math.degrees(v) - 90))
        b.merge(q, sym=True)


def clipline(pts, field, step=.012):
    """Morceaux d'une polyligne 2D où field < 0."""
    P = [A3(pts[0])]
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = A3(a), A3(b); k = max(1, int(np.linalg.norm(b - a) / step)); P += [lerp(a, b, (i + 1) / k) for i in range(k)]
    P = np.array(P); m = field(P) < 0; out = []; cur = []
    for p, ok in zip(P, m):
        if ok: cur.append(p)
        elif cur: out.append(np.array(cur)); cur = []
    if cur: out.append(np.array(cur))
    return [c for c in out if len(c) > 1]


# ---------------------------------------------------------------- organes communs
def projector(r=.034):
    """Module de projecteur : lentille bombée, bague, jupe à ailettes."""
    b = Bag(); b.add(lathe([(r, -.03), (r, .004), (r * .93, .008), (r * .82, .008), (r * .80, -.004)], 16), 'metal')
    b.add(lathe([(r * .80, -.004), (r * .72, .004), (r * .5, .011), (r * .25, .0145), (1e-6, .0155)], 16), 'lens')
    b.add(lathe([(r * 1.16, -.026), (r * 1.16, -.004), (r * 1.10, -.001), (r * 1.0, -.001)], 16), 'dark')
    b.add(ring(r * 1.05, r * .045, 18, 5), 'head', (0, 0, .001)); return b


def lidar(k=1.):
    b = Bag(); b.add(lathe([(.062, -.02), (.062, .008), (.056, .014), (.050, .015)], 24), 'trim', scale=(k, k, k)); b.add(lathe([(.048, .012), (.048, .040)], 24), 'lens', scale=(k, k, k))
    b.add(lathe([(.050, .040), (.052, .043), (.052, .050), (.046, .055), (1e-6, .057)], 24), 'dark', scale=(k, k, k)); b.add(ring(.0495, .002, 24, 6), 'neon', (0, 0, .0135 * k), scale=(k, k, k)); return b


def puck(r=.011, slot='dark'):
    b = Bag(); b.add(disc(r, .003, .001, 14), 'trim'); b.add(disc(r * .62, .004, .001, 12), slot); return b


def bolt(r=.008, h=.004):
    b = Bag(); b.add(disc(r * 1.35, h * .35, .0006, 12), 'metal'); b.add(disc(r, h, .001, 6), 'metal'); return b


def plate(w=.26, h=.055, frame='trim'):
    b = Bag(); b.add(prism(fillet([(-w, -h), (w, -h), (w, h), (-w, h)], .008, 3), .004, .0015), 'white'); r = fillet([(-w - .006, -h - .006), (w + .006, -h - .006), (w + .006, h + .006), (-w - .006, h + .006)], .010, 3)
    b.add(sweep(np.c_[r, np.zeros(len(r))], flat(.008, .008), (0, 0, 1), True), frame); b.add(disc(.005, .0065, .001, 6), 'metal', (w * .62, h * .72, 0), sym=True); return b


def mirror_cam(out=.16, big=False):
    """Rétroviseur-caméra : bras profilé, corps effilé, lentille arrière, répétiteur. X vers l'extérieur, Y vers l'arrière."""
    b = Bag(); k = 1.35 if big else 1.
    S = [np.c_[np.full(14, x), y + oval(14, 2.2)[:, 0] * a, z + oval(14, 2.2)[:, 1] * h] for x, y, z, a, h in catmull([(-.02, 0, -.035, .055, .016), (out * .3, .006, -.022, .036, .011), (out * .6, .010, 0, .034, .011), (out * .74, .012, .012, .036, .014)], 4)]
    b.add(loft(S), 'trim')
    P = spindle([(-.085 * k, 0, 0, .004, .004), (-.070 * k, 0, 0, .026 * k, .018 * k, 2.4), (-.03 * k, 0, 0, .042 * k, .031 * k, 2.8), (.03 * k, 0, 0, .046 * k, .035 * k, 3.2), (.068 * k, 0, 0, .042 * k, .032 * k, 3.4)], 16, n=3)
    c = (out * .74 + .02, .014, .022); b.add(P, 'paint', c)
    o = oval(18, 3.4); b.add(loft([np.c_[o[:, 0] * .040 * k, np.full(18, y), o[:, 1] * .030 * k] for y in (.066 * k, .072 * k)]), 'dark', c)
    b.add(disc(.016 * k, .006, .002, 16), 'lens', (c[0], c[1] + .074 * k, c[2]), euler(-90)); b.add(ring(.017 * k, .0022, 18, 6), 'metal', (c[0], c[1] + .077 * k, c[2]), euler(-90))
    b.add(sweep(catmull([(.018 * k, -.066 * k, .004), (.036 * k, -.04 * k, .006), (.0455 * k, 0, .006), (.0465 * k, .035 * k, .006)], 4), flat(.006, .002), (1, -.4, 0)), 'amber', c); return b


def shark(k=1.):
    b = Bag(); S = [np.c_[oval(12, 2)[:, 0] * w, y + oval(12, 2)[:, 1] * l, np.full(12, z)] for z, y, l, w in ((-.01, 0, .085, .034), (.004, .002, .078, .029), (.02, .014, .058, .018), (.04, .032, .034, .009), (.052, .042, .018, .004))]
    b.add(loft(S, False), 'paint', scale=(k, k, k)); return b


class Car(Body):
    """Berlines et dérivés : vitrage, ouvrants, faces et équipements décrits par une fiche."""

    def lamp(self, poly, modules=(), drl=(), depth=.045, end='front', slot='head', shelf=2, w=.010):
        front = end == 'front'; ch = self.cf if front else self.cr; fld = (self.in_front if front else self.in_rear)(poly); self.pocket(fld, depth, (0, 1, 0) if front else (0, -1, 0))
        P = A3(poly); lo, hi = P.min(0), P.max(0)
        for i in range(shelf):  # gradins du réflecteur
            z = lerp(lo[1], hi[1], (i + 1) / (shelf + 1))
            for c in clipline([(lo[0], z), (hi[0], z)], lambda q: sdpoly(q, poly) + .006, .02):
                ch.strip(self.bag, c, .0035, .022, 'metal', -depth + .002, .03, sym=True)
        for s, z, r in modules:
            ch.put(self.bag, projector(r), s, z, None, -.022, sym=True)
        for d in drl:
            ch.strip(self.bag, d, w, .010, slot, -.014, .02, sym=True)

    def bar(self, pts, w, slot, end='front', lift=-.001, h=.006, sym=True, step=.03):
        (self.cf if end == 'front' else self.cr).strip(self.bag, pts, w, h, slot, lift, step, sym=sym)

    def intake(self, poly, depth=.07, pattern='lames', pitch=.026, slot='trim', end='front', lift=-.026, w=.006, frame_=None):
        front = end == 'front'; ch = self.cf if front else self.cr; self.pocket((self.in_front if front else self.in_rear)(poly), depth, (0, 1, 0) if front else (0, -1, 0), rim=.008)
        P = A3(poly); lo, hi = P.min(0), P.max(0); fld = lambda q: sdpoly(np.abs(q) * [1, 1] if False else np.c_[np.abs(q[:, 0]), q[:, 1]], poly) + .002; L = []
        if pattern == 'lames':
            n = max(1, int((hi[1] - lo[1]) / pitch)); L = [[(max(lo[0], 0), lerp(lo[1], hi[1], (i + .5) / n)), (hi[0], lerp(lo[1], hi[1], (i + .5) / n))] for i in range(n)]
        elif pattern == 'barreaux':
            n = max(1, int((hi[0] - max(lo[0], 0)) / pitch)); L = [[(max(lo[0], 0) + (i + .5) * pitch, lo[1]), (max(lo[0], 0) + (i + .5) * pitch, hi[1])] for i in range(n)]
        else:  # nid d'abeilles
            a = pitch * .58; r = 0; z = lo[1]
            while z < hi[1] + a:
                zig = []; x = max(lo[0], 0) - pitch * (0 if r % 2 else .5); k = 0
                while x < hi[0] + pitch:
                    zig += [(x, z + (0 if k % 2 else a * .5)), ]; x += pitch * .5; k += 1
                L.append(zig)
                for i, (x, zz) in enumerate(zig):
                    if i % 2 == 0: L.append([(x, zz), (x, zz + a)])
                z += a * 1.5; r += 1
        for l in L:
            l = A3(l); l = l[l[:, 0] >= -pitch]
            if len(l) < 2: continue
            for c in clipline(l, lambda q: np.where(q[:, 0] < -1e-6, 9, fld(q)), .009):
                if np.linalg.norm(c[-1] - c[0]) > .006: ch.strip(self.bag, c[[0, -1]] if pattern != 'nid' else c, w, .012, slot, lift, .035, .0, sym=True)
        if frame_: ch.strip(self.bag, P, .009, .005, frame_, .0, .03, closed=True, sym=True)

    # --- vitrages latéraux
    def dlo(self, f0, f1, cuts=(), top=.040, low=.016, pil=.045, r=(.03, .02), glassy=True):
        """Baie latérale de f0 (arrière) à f1 (avant) entre ceinture et pavillon ; cuts : montants (position, inclinaison)."""
        ff = np.linspace(f0, f1, 26); U, L = self.zat(11, ff) - top, self.zat(9, ff) + low; k = U > L + .012; ff, U, L = ff[k], U[k], L[k]
        poly = np.concatenate([np.c_[ff, L], np.c_[ff, U][::-1]]); n = len(ff); rr = np.zeros(2 * n); rr[0] = rr[-1] = r[0]; rr[n - 1] = rr[n] = r[1]; poly = fillet(poly, rr, 5); self.dl = poly
        base = self.in_side(poly); C = sorted(cuts); self.glass(base)
        for f, lean in C:  # montant noir affleurant entre deux vitres
            z0 = self.zat(9, f); d = lambda P, f=f, lean=lean, z0=z0: np.abs(-P[:, 1] - f + (P[:, 2] - z0) * lean) - pil / 2
            fn = lambda P, d=d, base=base: np.maximum(d(P), base(P) + .001); self.skin.op(fn, [(-.0035, -.0015), (-.0012, -.006), (.0035, -.0035)], ['trim', 'dark', 'glass'])
        self.base_dlo = base

    def door(self, poly, clip=True, top_ok=False):
        fn = self.in_side(poly)
        g = fn
        if clip:
            arcs = [(rad, R) for f, wr, R, xin, rad, front in self.arch]; g = lambda P: np.maximum.reduce([fn(P)] + [-(rad(P) - .055) for rad, R in arcs])
        d = getattr(self, 'base_dlo', None); h = (lambda P: np.where(d(P) > .018, g(P), 9.)) if d is not None and not top_ok else g
        self.skin.groove(h)

    def handle(self, f, z, w=.085, slot='metal'):
        self.skin.groove(self.in_side(fillet([(f - w, z - .015), (f + w, z - .015), (f + w, z + .015), (f - w, z + .015)], .012, 4)), .0014, .008, .003)
        self.cs.strip(self.bag, [(f - w * .82, z), (f + w * .82, z)], .010, .0025, slot, .0, .04, sym=True)

    def rocker(self, h=.085, slot='trim', step=.004):
        """Bas de caisse, jupes et dessous d'une autre matière, avec arête creusée."""
        z = h if callable(h) else (lambda f: np.full(np.shape(f), self.g + h)); fn = lambda P: P[:, 2] - z(-P[:, 1]); self.skin.op(fn, [(-.0025, -step), (-.0002, -step - .003), (.0012, -.004), (.006, 0)], [slot, 'dark', None, None])

    def underside(self):
        """Plancher, longerons, bac de batterie, traverses."""
        a = min(f for f, *_ in self.wh); c = max(f for f, *_ in self.wh); z = self.g; b = self.bag; w = self.hw * .72
        L0, L1 = a + self.R + .06, c - self.R - .06; m, h = (L0 + L1) / 2, (L1 - L0) / 2
        b.add(rbox((w, h, .018), .008), 'trim', (0, -m, z - .006))
        for t in np.linspace(-.8, .8, 5): b.add(rbox((w * .92, .018, .008), .004), 'metal', (0, -m - t * h, z - .026))
        for f in (a, c): b.add(rbox((self.hw * .30, self.R * .95, .02), .01), 'dark', (0, -f, z + .012)); b.add(rod((-self.s['wx'] + .15, -f, self.s['wr'] * .8), (self.s['wx'] - .15, -f, self.s['wr'] * .8), .028, 10), 'metal')

    def wiper(self, piv, tip, field=None):
        """Essuie-glace posé sur le pare-brise (plan de dessus)."""
        P, N = self.ct.path([piv, tip], .012, .05); b = self.bag; b.add(sweep(P, flat(.014, .009, .3), N, scale=np.linspace(1.2, .6, len(P))), 'dark')
        a, c = A3(piv), A3(tip); d = unit(c - a); q = c + d * .0; blade = [lerp(a, c, .28), c + d * .06]
        P2, N2 = self.ct.path(blade, .004, .05); b.add(sweep(P2, [(-.005, 0), (.005, 0), (.0025, .012), (-.0025, .012)], N2), 'trim'); self.ct.put(b, disc(.016, .010, .003, 14), *piv, 'dark', .004)

    def mirrors(self, f, z, big=False, out=None):
        p, n = self.cs.at(f, z); w = self.s['mx'] - p[0]; m = mirror_cam(max(.05, (w - .085 * (1.0 if not big else 1.1)) / .74), big); self.bag.merge(m, p, None, None, True)

    def tailpanel(self, poly, amber=None, white=None, depth=.006, slot='tail'):
        self.skin.op(self.in_rear(poly), [(-.006, -depth), (-.0008, -depth - .006), (.0008, -.007), (.006, 0)], [slot, 'dark', 'dark', None])
        for q, s in ((amber, 'amber'), (white, 'white')):
            if q is not None: self.skin.op(self.in_rear(q), [(-.003, -depth), (0, -depth - .004), (.003, -depth)], [s, 'dark', 'dark'])


def car(kind):
    s = SPEC[kind]; d = SHAPE[s.get('shape', kind)]; c = Car(s, d); STYLE[kind](c); c.skin.bake(c.bag, c.s.get('paint', 'paint')); return c.bag


SPEC, STYLE = {}, {}


def spec(kind, xm, box, hw, wr, wheels, ww=.23, inn=.125, **k):
    SPEC[kind] = dict(mx=xm, box=(hw, *box), hw=hw, wr=wr, ww=ww, wx=hw - inn, wheels=[(f, wr, i == 0) for i, f in enumerate(wheels)], **k)


# (hors tout en X avec rétroviseurs), (arrière, avant, bas, haut), demi-largeur de caisse, rayon et axes des roues : relevés sur l'ancien paquet
spec('sedan', 1.062, (-2.129, 2.094, .1565, 1.4255), .92, .34, (1.34, -1.34))


def sedan(c):
    c.arches(.020, .11)
    crest = lambda f: np.interp(f, [-2.1, -1.3, .3, 1.5, 2.1], [.80, .815, .775, .72, .66])
    c.skin.cut(lambda P: P[:, 2] - crest(-P[:, 1]))
    def sculpt(P, N):
        o = c.bulge(P, N); f, z = -P[:, 1], P[:, 2]; side = smooth(.6, .8, P[:, 0]); d = z - crest(f); mid = smooth(-1.25, -.7, f) * smooth(1.2, .7, f)
        o[:, 0] += side * (.013 * np.exp(-np.abs(d) / .045) * smooth(-2.05, -1.6, f) * smooth(2.0, 1.4, f) - .020 * mid * np.exp(-((z - .50 - .10 * (f + 1) / 2) / .11) ** 2)); return o
    c.settle(sculpt)
    # vitrages : pare-brise et toit d'un seul tenant, lunette, baie latérale
    fw = np.linspace(0, 1, 7); L = c.L
    c.dlo(-1.50, .92, [(-.33, .10)], top=.036)
    xs = c.xat
    A = [(xs(11, f) - .035, f) for f in np.linspace(.95, -.92, 12)]; cow = [(x, 1.00 - .10 * (x / .7) ** 2) for x in np.linspace(0, A[0][0], 6)[:-1]]; hd = [(x, -.955 + .0 * x) for x in np.linspace(A[-1][0], 0, 4)[1:]]
    P = np.array(cow + A + hd); P = np.concatenate([P, [(-.2, P[-1][1]), (-.2, P[0][1])]]); c.glass(c.in_top(P, .85))
    ban = [(x, .03 - .05 * x * x) for x in np.linspace(-.1, .62, 8)]; c.skin.op(only(lambda P: sdline(c.top(P), ban) - .035, lambda P: (P[:, 2] > .85) & (P[:, 0] < xs(11, .03) - .045)), [(-.0012, -.0035), (.0012, -.0055), (.003, -.0035)], ['dark', 'dark', 'glass'])
    A = [(xs(11, f) - .04, f) for f in np.linspace(-1.07, -1.72, 8)]; P = np.array([(-.2, -1.05), (0, -1.05)] + A + [(x, -1.765 - .03 * (1 - (x / .66) ** 2)) for x in np.linspace(A[-1][0] - .02, 0, 5)] + [(-.2, -1.795)]); c.glass(c.in_top(P, .85))
    # ouvrants
    zb = c.g + .115
    c.door(fillet([(-.335, zb), (.80, zb), (.90, .55), (.86, 1.2), (-.40, 1.2)], [.05, .10, .2, 0, 0], 6))
    c.door(fillet([(-1.30, zb), (-.335, zb), (-.40, 1.2), (-1.32, 1.2), (-1.36, .8)], [.04, .05, 0, 0, .1], 6))
    c.handle(-.02, .815); c.handle(-1.0, .845)
    hd = [(xs(11, f) * .97 + .01, f) for f in np.linspace(1.03, 1.88, 9)]; c.skin.groove(c.line(hd + [(x, 1.93 - .16 * (x / .7) ** 2) for x in np.linspace(hd[-1][0] - .03, -.1, 6)], 'top', .55))
    dk = [(.60, -1.80), (.62, -1.95), (.60, -2.2)]; c.skin.groove(c.line(dk, 'top', .88)); c.skin.groove(c.line([(.62, 1.2), (.60, .80), (.52, .74), (.36, .72), (.34, .56), (-.1, .56)], 'rear'))
    c.skin.groove(c.line([(1.72, .30), (1.66, .60), (1.60, .72)])); c.skin.groove(c.line([(-1.74, .34), (-1.80, .60), (-1.84, .72)]))
    c.skin.groove(only(lambda P: np.hypot(-P[:, 1] + 1.40, P[:, 2] - .90) - .052, c.sideK), .0016, .009, .003)
    c.rocker(lambda f: c.g + .062 + .10 * smooth(-1.6, -2.1, f) + .03 * smooth(1.6, 2.1, f))
    # face avant : lame continue, optiques effilées, prise basse alvéolée, veines verticales
    c.lamp(fillet([(.40, .565), (.92, .590), (1.13, .655), (1.06, .672), (.70, .640), (.42, .600)], .008, 3), [(.66, .606, .019), (.735, .613, .019), (.81, .621, .019)], [[(.42, .585), (.60, .612), (.86, .642), (1.09, .662)]], .05, w=.007)
    c.skin.op(c.in_front([(-.2, .578), (.36, .578), (.36, .594), (-.2, .594)]), [(-.003, -.010), (0, -.004), (.004, 0)], ['dark', 'dark', None], (0, 1, 0)); c.bar([(0, .586), (.355, .586)], .008, 'neon', lift=-.007)
    c.intake(fillet([(-.2, .285), (.46, .285), (.54, .40), (.47, .43), (-.2, .43)], [0, .03, .03, .03, 0], 4), .08, 'nid', .046)
    c.intake(fillet([(.66, .27), (.76, .28), (.82, .47), (.73, .45)], .015, 4), .07, 'lames', .045)
    c.cf.put(c.bag, plate(), 0, .50, None, .002)
    for a in (.22, .56): c.cf.put(c.bag, puck(), a, .475 if a < .5 else .50, None, .001, sym=True)
    c.cf.put(c.bag, puck(.02, 'lens'), 0, .357, None, -.02)
    # face arrière : bandeau lumineux, diffuseur à dérives
    c.tailpanel(fillet([(-.2, .835), (.62, .835), (.93, .80), (1.10, .815), (1.0, .872), (.62, .880), (-.2, .880)], [0, 0, .01, .01, .01, 0, 0], 3), fillet([(.80, .826), (.96, .815), (1.0, .828), (.80, .842)], .004, 2), fillet([(.36, .841), (.50, .841), (.50, .853), (.36, .853)], .003, 2))
    c.bar([(0, .866), (.62, .866), (1.0, .850)], .006, 'tail', 'rear', -.004, .008)
    c.intake(fillet([(-.2, .33), (.60, .33), (.66, .42), (.58, .455), (-.2, .455)], [0, .03, .03, .03, 0], 4), .09, 'lames', .07, end='rear', lift=-.05)
    for x in (0, .14, .28, .42): c.bag.add(prism(fillet([(-.11, -.07), (.06, -.09), (.075, .06), (-.09, .06)], .008, 2), .004, .0015), 'trim', (x, 1.97, .375), np.stack([[0, 1, 0], [0, 0, 1], [1, 0, 0]], 1), sym=x > 0)
    c.cr.put(c.bag, plate(), 0, .64, None, .0); c.bar([(.0, .715), (.25, .715)], .012, 'trim', 'rear', 0, .012)
    for a in (.25, .60): c.cr.put(c.bag, puck(), a, .51, None, .001, sym=True)
    c.bar([(.70, .50), (.86, .52)], .018, 'tail', 'rear', -.001, .004)
    c.mirrors(.76, .925); c.wiper((-.10, 1.03), (.50, .66)); c.wiper((-.62, .90), (-.08, .76))
    c.ct.put(c.bag, lidar(.8), 0, .02, None, .0, up=(0, -1, 0)); c.ct.put(c.bag, shark(.8), 0, -1.0, None, .0, up=(0, 1, 0))
    c.cs.put(c.bag, puck(.016, 'lens'), 1.03, .68, None, .001, sym=True); c.cs.strip(c.bag, [(1.02, .745), (1.16, .738)], .010, .003, 'amber', .0, sym=True)
    c.open_arches(); c.underside()


STYLE['sedan'] = sedan
