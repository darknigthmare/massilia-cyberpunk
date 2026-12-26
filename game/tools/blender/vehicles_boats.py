"""Massilia v0.79 : bateaux. Coque à bordés, pont creux, roufs vitrés et gréement de service. Écrit en (x, avant, haut)."""
from vehicles_bikes import *

B_ = dict(boat=(1.10, 2.90, .72, 2.3, .42), tug=(1.55, 4.20, .95, 3.2, .42), ferry=(2.10, 6.10, 1.15, 2.6, .30))   # demi-largeur, demi-longueur, livet, plénitude, tonture


class Boat:
    def __init__(self, kind, deckslot='wood', bulwark=.26):
        self.hw, self.A, self.dk, self.p, self.sh = B_[kind]; self.b = FBag(); self.bw = bulwark; self.kind = kind; self.build(deckslot)

    def sheer(self, f): return self.dk + self.sh * clamp((f + self.A * .2) / (self.A * 1.2)) ** 2
    def deck(self, f): return self.sheer(f) - self.bw

    def stem(self, z): h = clamp((z + .5) / (self.dk + .5 + self.sh)); return self.A - (1 - h) ** 1.25 * self.A * (.22 if self.kind != 'tug' else .14)

    def half(self, f, z):
        """Demi-largeur de la coque à l'abscisse f et à la hauteur z."""
        F = self.stem(z); t = clamp((f + self.A * .1) / (F + self.A * .1)); plan = np.sqrt(np.maximum(0, 1 - t ** self.p)); h = clamp((z + .5) / (self.sheer(f) + .5)); mid = .52 + .48 * h ** .5; bow = .22 + .78 * h ** .95; q = lerp(mid, bow, smooth(.15, .85, t)); st = lerp(.92, 1, smooth(-self.A, -self.A * .8, f)); return self.hw * plan * q * st + .004

    def build(self, deckslot):
        b, A = self.b, self.A; U = np.r_[np.linspace(0, .52, 14)[:-1], .52 + .48 * np.sin(np.linspace(0, math.pi / 2, 30))]
        kz = lambda u: -.5 + .34 * smooth(.70, 1.0, u) ** 2
        def pt(u, zf): f0 = lerp(-A, A, u); z = zf(u, f0); f = lerp(-A, self.stem(z), u); return f, z
        band = lambda rows, slot, off=0., close=None: self._band(U, rows, slot, off)
        lo = [lambda u, f, k=k: lerp(kz(u), .10, k) for k in (0, .10, .28, .5, .75, 1)]; hi = [lambda u, f, k=k: lerp(.15, self.sheer(f) - .02, k) for k in np.linspace(0, 1, 9)]
        band(lo, 'second'); band([lambda u, f: .10, lambda u, f: .15], 'white', .006); band(hi, 'paint')
        # fond, plat-bord, pavois intérieur, pont bombé, tableau arrière
        n = len(U); K = [(self.half(*pt(u, lo[0])), *pt(u, lo[0])) for u in U]; V = np.array([(s * x, f, z) for x, f, z in K for s in (1, -1)]); b.add((V, self._up(V, grid_faces(n, 2), -1)), 'second')
        C = np.array([(self.half(*pt(u, hi[-1])), *pt(u, hi[-1])) for u in U]); self.C = C
        def rowset(L, slot, side, ang=38.):
            V = np.array(L).transpose(1, 0, 2).reshape(-1, 3); F = grid_faces(n, len(L)); m = V[F].mean(1); nn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); g = (nn @ A3(side)).sum(); b.add((V, F if g > 0 else F[:, ::-1]), slot, sym=True, angle=ang)
        off = lambda d, z: np.c_[np.maximum(C[:, 0] + d, 0), C[:, 1] + (d if d < 0 else d * .7) * smooth(A * .6, A, C[:, 1]), C[:, 2] + z]
        rowset([off(0, 0), off(.030, .0), off(.036, .018), off(.030, .038), off(.0, .046), off(-.055, .046), off(-.075, .034), off(-.075, .0)], 'trim', (0, 0, 1)); 
        def wall(k):
            R = []
            for u in U: f0 = lerp(-A, A, u); z = lerp(self.sheer(f0), self.deck(f0), k); f = lerp(-A, self.stem(z), u); R.append((max(self.half(f, z) - .075, 0), f - .10 * smooth(A * .6, A, f0), z))
            return np.array(R)
        dz = wall(1.); rowset([off(-.075, .0)] + [wall(k) for k in (.2, .5, .8, 1)], 'white', (-1, 0, .3))
        D = lambda k: np.c_[dz[:, 0] * k, dz[:, 1], dz[:, 2] + .03 * (1 - k * k)]; rowset([D(k) for k in (1, .75, .5, .25, 0)], deckslot, (0, 0, 1)); self.D = dz
        if deckslot == 'wood':   # joints de lattes
            for x in np.arange(.06, self.hw, .12):
                m = dz[:, 0] > x + .02; q = dz[m]
                if len(q) > 1: k = x / q[:, 0]; Z = q[:, 2] + .03 * (1 - k * k) + .0025; L = [np.c_[np.full(len(q), x + e), q[:, 1], Z] for e in (-.004, .004)]; V = np.stack(L, 1).reshape(-1, 3); b.add((V, self._up(V, grid_faces(len(q), 2), 1)), 'dark', sym=True)
        Z = [kz(0), -.42, -.25, -.05, .10, .15, .35, .55, self.sheer(-A) - .02]
        for i in range(len(Z) - 1): p = [(s * self.half(-A, z), -A, z) for z in Z[i:i + 2] for s in (-1, 1)]; b.add((np.array(p), np.array([(0, 1, 3), (0, 3, 2)])), 'second' if Z[i] < .09 else 'white' if Z[i] < .14 else 'paint')
        zt = self.sheer(-A); w = self.half(-A, zt); b.add(rbox((w, .045, .025), .008), 'trim', (0, -A + .03, zt + .004)); b.add(rbox((w - .06, .008, self.bw / 2), .003), 'white', (0, -A + .065, zt - self.bw / 2)); self.zt, self.wt = zt, w
        # bourrelets, dalots, virures
        for dzz, r, sl in ((-.10, .035, 'tyre'), (-.36 if self.dk > .8 else -.30, .020, 'tyre')):
            P = np.array([(self.half(f, z) + .006, f, z) for f, z in [pt(u, lambda u, f: self.sheer(f) + dzz) for u in U]]); b.add(sweep(P, [(-r, -.01), (r, -.01), (r * .75, r * .8), (0, r * 1.05), (-r * .75, r * .8)][::-1], np.stack([np.ones(len(P)) * .6, P[:, 1] / A * .8 * (P[:, 1] > 0), 0 * P[:, 0]], 1)), sl, sym=True)
        for f in np.linspace(-A * .8, A * .45, 5 if A < 5 else 9): z = self.deck(f) + .035; b.add(prism(fillet([(-.08, -.016), (.08, -.016), (.08, .016), (-.08, .016)], .014, 3), .006, .002), 'dark', (self.half(f, z) + .001, f, z), RS, sym=True)
        for f in np.linspace(-A * .75, A * .5, 5 if A < 5 else 8): P = [(self.half(f, z) + .0012, f, z) for z in np.linspace(.17, self.sheer(f) - .16, 7)]; b.add(sweep(P, flat(.005, .001, 0), (1, 0, 0)), 'dark', sym=True)

    def _up(self, V, F, s):
        n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); return F if n[:, 2].sum() * s > 0 else F[:, ::-1]

    def _band(self, U, rows, slot, off):
        V = []
        for u in U:
            for r in rows: f0 = lerp(-self.A, self.A, u); z = float(r(u, f0)); f = lerp(-self.A, self.stem(z), u); V.append((self.half(f, z) + off if u < .999 else off * .5, f + off * (u > .9), z))
        V = np.array(V); F = grid_faces(len(U), len(rows)); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])[:, 0].sum(); self.b.add((V, F if n > 0 else F[:, ::-1]), slot, sym=True, angle=50)

    # --- superstructures
    def house(self, f0, f1, w, z0, z1, slot='paint', lean=.22, r=.10, tum=.03, over=.09, roof='white', base=True):
        b = self.b; h = z1 - z0
        def plan(t): e = f1 - lean * t; k = w * (1 - tum * t); return fillet([(-k, f0), (k, f0), (k, e), (-k, e)], [.05, .05, r, r], 5)
        S = lambda t, z: np.c_[plan(t), np.full(len(plan(t)), z)]; b.add(loft([S(t, z0 + h * t) for t in (0, .33, .66, 1)]), slot)
        if base: b.add(sweep(np.c_[plan(0), np.full(len(plan(0)), z0 + .03)], flat(.05, .010), [(p[0] / w, (p[1] - (f0 + f1) / 2) / (f1 - f0), 0) for p in plan(0)], True), 'trim')
        P = plan(1); c = P.mean(0); G = lambda k, z: np.c_[(P - c) * [1 + k / w, 1 + k / ((f1 - f0) / 2)] + c, np.full(len(P), z)]
        b.add(loft([G(.0, z1 - .012), G(over * .96, z1 - .005), G(over, z1 + .010), G(over * .99, z1 + .040), G(over * .70, z1 + .062), G(-w * .5, z1 + .078)]), roof); b.add(loft([G(over + .001, z1 + .012), G(over + .008, z1 + .016), G(over + .008, z1 + .030), G(over + .001, z1 + .034)], False, False), 'trim')
        H = dict(f0=f0, f1=f1, w=w, z0=z0, z1=z1, lean=lean, tum=tum, h=h, top=z1 + .078); sx = lambda s: np.stack([[0, s, 0], unit(A3([-s * w * tum / h, 0, 1])), unit(A3([s, 0, w * tum / h]))], 1); H['side'] = lambda s, f, z, l=0.: (A3([s * (w * (1 - tum * (z - z0) / h) + l), f, z]), sx(s)); H['front'] = lambda x, z, l=0.: (A3([x, f1 - lean * (z - z0) / h + l, z]), np.stack([[-1, 0, 0], unit(A3([0, -lean / h, 1])), unit(A3([0, 1, lean / h]))], 1)); H['back'] = lambda x, z, l=0.: (A3([x, f0 - l, z]), RB)
        return H

    def pane(self, at, w, h, r=.035, skew=0., frame_='trim', glass='glass'):
        """Vitre affleurante : joint, cadre biseauté, vis."""
        p, R = at; q = fillet([(-w, -h), (w, -h), (w + skew, h), (-w + skew, h)], r, 5); b = self.b; b.add(prism(q, .006, .002, False, 0), glass, p, R); o = fillet([(-w - .022, -h - .022), (w + .022, -h - .022), (w + .022 + skew, h + .022), (-w - .022 + skew, h + .022)], r + .02, 5); b.add(sweep(np.c_[(q + o) / 2, np.zeros(len(q))], flat(.024, .014, .3), (0, 0, 1), True), frame_, p, R)

    def windows(self, H, z, h, n, gap=.05, margin=.12, f0=None, f1=None, slant=True):
        a = (H['f0'] if f0 is None else f0) + margin; c = (H['f1'] if f1 is None else f1) - H['lean'] * .75 - margin; st = (c - a) / n
        for i in range(n):
            f = a + (i + .5) * st
            for s in (-1, 1): self.pane(H['side'](s, f, z), st / 2 - gap / 2 - .01, h)

    def fronts(self, H, z, h, n, wiper=True):
        w = H['w'] * (1 - H['tum'] * .6) - .10; st = 2 * w / n
        for i in range(n):
            x = -w + (i + .5) * st; self.pane(H['front'](x, z), st / 2 - .035, h)
            if wiper: p, R = H['front'](x, z + h * .82, .018); q = lambda u, v, l=0.: p + R @ A3([u, v, l]); self.b.add(rod(q(.0, 0), q(st * .22, -h * 1.25, .004), .006, 6), 'dark'); self.b.add(rod(q(st * .10, -h * 1.45, .001), q(st * .30, -h * .75, .001), .006, 6), 'tyre'); self.b.add(disc(.018, .012, .003, 12), 'dark', q(0, 0), R)

    def doorp(self, at, w=.30, h=.72, glass=True):
        p, R = at; b = self.b; q = lambda u, v, l=0.: p + R @ A3([u, v, l]); P = fillet([(-w, -h), (w, -h), (w, h), (-w, h)], .07, 5); b.add(prism(P, .012, .004, False, 0), 'white', p, R); b.add(sweep(np.c_[P * 1.03, np.zeros(len(P))], flat(.03, .018, .3), (0, 0, 1), True), 'trim', p, R)
        if glass: self.pane((q(0, h * .45, .010), R), w * .60, h * .32, .06)
        b.add(ring(.055, .008, 22, 6), 'metal', q(w * .55, -h * .10, .035), R); b.add(rod(q(w * .55, -h * .1, .01), q(w * .55, -h * .1, .036), .010, 8), 'metal'); [b.add(rbox((.02, .045, .012), .004), 'metal', q(-w * .96, v * h, .018), R) for v in (-.7, 0, .7)]; b.add(tube([q(w + .07, -h * .45, 0), q(w + .07, -h * .43, .05), q(w + .07, h * .40, .05), q(w + .07, h * .42, 0)], .011, 8, 3), 'metal')

    def rail(self, f0, f1, h=.62, inset_=.05, base=None, n=None, y=None, x=None):
        """Balcon : montants à platine, main courante et filières ; suit le livet."""
        b = self.b; n = n or max(2, round((f1 - f0) / .72)); X = x or (lambda f: max(self.half(f, self.sheer(f)) - inset_, .03)); Z = y or (lambda f: self.sheer(f) + .03); fs = np.linspace(f0, f1, n * 5 + 1)
        for dz, r in ((h, .016), (h * .66, .008), (h * .34, .008)): P = np.array([(X(f), f, Z(f) + dz) for f in fs]); b.add(tube(P, r, 9 if r > .01 else 6), 'metal', sym=True)
        for f in np.linspace(f0, f1, n + 1): b.add(rod((X(f), f, Z(f) - .02), (X(f), f, Z(f) + h), .013, 9), 'metal', sym=True); b.add(disc(.030, .008, .003, 14), 'metal', (X(f), f, Z(f) + .006), sym=True)
        b.add(tube([(X(f0), f0, Z(f0) + h), (X(f0), f0 - .10, Z(f0) + h * .85), (X(f0), f0 - .10, Z(f0) + h * .2), (X(f0), f0, Z(f0))], .013, 8, 4), 'metal', sym=True)

    def cleat(self, x, f, z, k=1., sym=True):
        b = self.b; b.add(rbox((.028 * k, .09 * k, .008), .003), 'metal', (x, f, z + .006), sym=sym); [b.add(rod((x, f + e * .035 * k, z), (x, f + e * .035 * k, z + .05 * k), .013 * k, 10), 'metal', sym=sym) for e in (-1, 1)]; b.add(tube([(x, f - .125 * k, z + .060 * k), (x, f - .05 * k, z + .052 * k), (x, f + .05 * k, z + .052 * k), (x, f + .125 * k, z + .060 * k)], [.007 * k, .014 * k, .014 * k, .007 * k], 9, 4), 'metal', sym=sym)

    def bollard(self, x, f, z, k=1.):
        b = self.b; b.add(rbox((.19 * k, .10 * k, .012), .004), 'dark', (x, f, z + .010), sym=True)
        for e in (-1, 1): b.add(lathe([(.062, 0), (.055, .02), (.055, .24), (.072, .26), (.072, .285), (.05, .30), (1e-6, .30)], 20), 'metal', (x + e * .10 * k, f, z), scale=(k, k, k), sym=True)
        P = [(x + math.cos(t) * .105 * k * (1 if math.sin(t * .5) > -2 else 1) + 0, f + math.sin(t) * .07 * k, z + (.05 + .006 * t) * k) for t in np.linspace(0, 6 * math.pi, 60)]; b.add(tube(P, .014 * k, 6), 'wood', sym=True)

    def fender(self, f, z, r=.15, t=.055):
        """Pneu de défense pendu à ses cordages."""
        b = self.b; x = self.half(f, z) + t * .9; b.add(ring(r, t, 30, 10), 'tyre', (x, f, z), RX, sym=True); [b.add(rbox((t * 1.02, .010, .016), .003), 'tyre', (x, f + math.cos(a) * (r + t * .96), z + math.sin(a) * (r + t * .96)), RS_x(a), sym=True) for a in np.arange(10) * math.pi / 5]; zt = self.sheer(f) + .02; [b.add(rod((x - .01, f + e * r * .5, z + r * .85), (self.half(f, zt) - .02, f + e * .05, zt), .010, 6), 'wood', sym=True) for e in (-1, 1)]

    def lifebuoy(self, at, r=.17):
        p, R = at; b = self.b; q = lambda l=0.: p + R @ A3([0, 0, l]); b.add(ring(r, .040, 32, 10), 'amber', q(.04), R)
        for a in np.arange(4) * math.pi / 2 + .785: c = q(.04) + R @ A3([math.cos(a) * r, math.sin(a) * r, 0]); b.add(ring(.0415, .006, 16, 6, 5.), 'white', c, R @ euler(0, 0, math.degrees(a)) @ euler(90))
        b.add(rbox((.02, r * 1.05, .010), .004), 'metal', q(.006), R)

    def radar(self, f, z, k=1.):
        b = self.b; b.add(lathe([(.10, 0), (.11, .01), (.10, .10), (.075, .13), (1e-6, .13)], 24), 'white', (0, f, z), scale=(k, k, k)); b.add(rbox((.42 * k, .035 * k, .028 * k), .012), 'white', (0, f, z + .165 * k), euler(0, 0, 28)); b.add(rbox((.40 * k, .004, .016 * k), .002), 'trim', (math.sin(.49) * -.036 * k, f + .033 * k, z + .165 * k), euler(0, 0, 28))

    def mast(self, f, z, top, lights=2, yard=.4):
        b = self.b; b.add(rod((0, f, z), (0, f - .06, top), .034, 14, .018), 'metal'); y = lerp(z, top, .70); fy = f - .042; b.add(tube([(-yard, fy, y - .02), (0, fy, y + .02), (yard, fy, y - .02)], .013, 8, 4), 'metal'); [b.add(rod((s * yard * .9, fy, y), (0, fy - .008, lerp(z, top, .92)), .004, 5), 'metal') for s in (-1, 1)]
        for s in (-1, 1): b.add(rod((s * yard * .85, fy, y - .01), (s * yard * .85, fy, y + .42), .005, 6, .003), 'dark'); b.add(cap(.018, .05, .008, 12), 'white', (s * yard * .85, fy, y - .01))
        for i in range(lights): q = lerp(z, top, .45 + i * .22); b.add(lathe([(.035, 0), (.040, .008), (.040, .016), (.030, .020), (.030, .055), (.040, .060), (.036, .074), (1e-6, .078)], 16), 'dark', (0, f + .05, q)); b.add(lathe([(.031, .021), (.032, .038), (.031, .054)], 16), 'white', (0, f + .05, q)); b.add(rbox((.012, .04, .008), .003), 'metal', (0, f + .01, q))
        b.add(lathe([(.03, 0), (.036, .01), (.034, .05), (.018, .070), (1e-6, .072)], 14), 'white', (0, f - .06, top - .075))

    def searchlight(self, x, f, z, k=1., sym=True):
        for s in (-1, 1) if sym else (1,): self.b.add(rod((s * x, f, z), (s * x, f, z + .10 * k), .016, 10), 'metal'); self.b.add(lathe([(.02, -.10), (.065, -.07), (.080, 0), (.085, .02), (.074, .024)], 22), 'dark', (s * x, f, z + .17 * k), RF, scale=(k, k, k)); self.b.merge(projector(.066 * k), (s * x, f + .018, z + .17 * k), RF)

    def navlights(self, H, f, z):
        for s, sl in ((1, 'tail'), (-1, 'neon')): p, R = H['side'](s, f, z); b = self.b; b.add(rbox((.10, .05, .008), .003), 'dark', p + R @ A3([0, 0, .006]), R); b.add(rbox((.09, .006, .035), .003), 'dark', p + R @ A3([-s * .0, -.03, .035]), R); b.add(blob((.022, .028, .022), 1), sl, p + R @ A3([0, .008, .03]), R)

    def anchor(self, z, k=1.):
        b = self.b; f = self.A * .80
        for s in (-1, 1): x = self.half(f, z); n = unit(A3([s * 1, .55, .12])); M = frame(n, (0, 0, 1)); p = A3([s * (x + .02), f, z]); q = lambda u, v, l=0.: p + M @ A3([u * k, v * k, l]); b.add(rod(q(0, .16, .02), q(0, -.14, .035), .018 * k, 10), 'metal'); [b.add(prism(fillet([(0, -.15), (e * .15, -.03), (e * .13, .03), (e * .035, -.09)], .008, 2), .012, .004), 'metal', q(0, 0, .035), M) for e in (-1, 1)]; b.add(ring(.05, .012, 18, 6), 'dark', q(0, .18, .004), M)

    def windlass(self, f):
        b = self.b; z = self.deck(f) + .03; b.add(rbox((.20, .13, .015), .005), 'dark', (0, f, z + .012)); b.add(rblock((.09, .09, .09), .03, 4), 'second', (0, f, z + .11)); [b.add(lathe([(.075, 0), (.045, .02), (.040, .055), (.050, .085), (.075, .10), (.075, .115), (1e-6, .118)], 22), 'metal', (s * .09, f, z + .12), euler(0, 90 * s, 0)) for s in (-1, 1)]
        for i in range(9): b.add(ring(.020, .006, 12, 5, 1.), 'metal', (0, f + .12 + i * .034, z + .085 - i * .008), euler(0, 90, 0) if i % 2 else euler(0, 0, 0), scale=None)

    def hatch(self, x, f, z, w=.24, l=.24):
        b = self.b; b.add(rbox((w, l, .035), .012), 'white', (x, f, z + .03)); b.add(rbox((w * .86, l * .86, .012), .006), 'trim', (x, f, z + .068)); [b.add(rbox((.012, .03, .010), .003), 'metal', (x + e * w * .6, f - l, z + .055)) for e in (-1, 1)]; b.add(rbox((.03, .010, .008), .003), 'metal', (x, f + l * .9, z + .078))

    def crate(self, x, f, z, s=(.22, .22, .14), slot='wood', rot=0.):
        b = self.b; M = euler(0, 0, rot); q = lambda *p: A3([x, f, z + s[2]]) + M @ A3(p); b.add(rbox((s[0] * .95, s[1] * .95, s[2] * .90), .004), 'dark', q(0, 0, -.01), M)
        for i in range(3):
            zz = -s[2] + (i + .5) * 2 * s[2] / 3
            for e in (-1, 1): b.add(rbox((s[0], .008, s[2] / 3 * .84), .003), slot, q(0, e * s[1], zz), M); b.add(rbox((.008, s[1], s[2] / 3 * .84), .003), slot, q(e * s[0], 0, zz), M)
        [b.add(rbox((.014, .014, s[2]), .003), slot, q(a * s[0] * .95, c * s[1] * .95, 0), M) for a in (-1, 1) for c in (-1, 1)]

    def coil(self, x, f, z, r=.16, turns=4):
        t = np.linspace(0, turns * 2 * math.pi, turns * 20); self.b.add(tube(np.c_[x + np.cos(t) * (r - t * .004), f + np.sin(t) * (r - t * .004), z + .016 + t * .0045], .016, 6), 'wood')


def RS_x(a):
    c, s = math.cos(a), math.sin(a); return np.stack([[1, 0, 0], [0, -s, c], [0, c, s]], 1) * [1, 1, 1] if False else np.stack([[1, 0, 0], [0, c, s], [0, -s, c]], 1)


def liferaft(b, x, f, z, k=1.):
    b.add(lathe([(1e-6, -.34), (.13, -.34), (.165, -.31), (.17, -.02), (.178, -.012), (.178, .012), (.17, .02), (.165, .31), (.13, .34), (1e-6, .34)], 26), 'white', (x, f, z + .19 * k), euler(90), scale=(k, k, k), sym=True); [b.add(ring(.174 * k, .007, 26, 6), 'dark', (x, f + e * k, z + .19 * k), euler(90), sym=True) for e in (-.2, .2)]; b.add(rbox((.15 * k, .22 * k, .02), .006), 'metal', (x, f, z + .02), sym=True)


def boat():
    B = Boat('boat'); b, A, hw = B.b, B.A, B.hw; z = B.deck(-.5); H = B.house(-1.20, .42, .68, z - .02, 1.93, 'paint', .24); B.windows(H, 1.46, .23, 3); B.fronts(H, 1.46, .23, 3); B.doorp(H['back'](.12, 1.22), .25, .62)
    [B.pane(H['side'](s, .10, .86), .10, .10, .09, frame_='metal') for s in (-1, 1)]; B.navlights(H, .06, 1.80); B.lifebuoy(H['side'](1, -1.0, 1.02), .15) if False else B.lifebuoy(H['back'](-.42, 1.30), .15)
    B.rail(.45, A * .90, .56); B.windlass(A * .66); B.anchor(.80, .8); B.cleat(hw * .80, -A * .82, B.zt + .05); B.cleat(.30, A * .62, B.deck(A * .62) + .02); [B.cleat(B.half(f, B.sheer(f)) - .035, f, B.sheer(f) + .045, .8) for f in (-.2,)]
    for f in (-1.75, -.40, 1.0): B.fender(f - .0, .36, .13, .052)
    top = H['top']; B.mast(-.55, top - .01, 3.11, 1, .40); B.radar(-.12, top, .75); b.add(rbox((.26, .36, .012), .006), 'dark', (.0, -.72, top + .005)) if False else None; B.searchlight(.40, .10, top, .8, False); [b.add(tube([(s * .60, -1.05, top - .03), (s * .60, -1.02, top + .05), (s * .60, -.20, top + .05), (s * .60, -.17, top - .03)], .012, 8, 3), 'metal') for s in (-1, 1)]; b.add(rod((-.42, -.95, top - .02), (-.42, -1.0, top + 1.0), .006, 6, .003), 'white')
    # hors-bord : capot, embase, presse
    f = -A - .12; b.add(crisp([(f + .16, 1.10, .78, .10, .4, .8, .9), (f + .10, 1.18, .74, .145, .4, .82, .9), (f - .05, 1.20, .72, .155, .4, .8, .9), (f - .13, 1.12, .74, .12, .4, .8, .9)], 5, .03), 'dark'); b.add(sweep([(.152, f + .10, .90), (.162, f - .05, .90)], flat(.05, .004), (1, 0, 0)), 'second', sym=True); b.add(rbox((.156, .15, .006), .002), 'neon', (0, f, .80)); b.add(spindle([(f + .05, 0, .30, .05, .42, 4), (f - .02, 0, .30, .055, .42, 4), (f - .09, 0, .30, .03, .42, 4)], 16), 'trim'); b.add(rbox((.10, .06, .07), .015), 'metal', (0, -A - .03, .70)); b.add(rbox((.09, .13, .008), .003), 'trim', (0, f - .02, .02)); b.add(rod((0, f + .08, -.32), (0, f - .12, -.32), .05, 16, .038), 'trim'); [b.add(prism(fillet([(.02, -.03), (.13, -.06), (.15, .02), (.03, .035)], .015, 3), .006, .002), 'metal', (0, f - .11, -.32), euler(90) @ euler(0, 0, a) @ euler(20)) for a in (0, 120, 240)]; b.add(tube([(.05, -A + .05, .74), (.10, -A + .20, .66), (.20, -A + .30, B.deck(-A) + .05)], .016, 8, 5), 'dark')
    # bancs, caisses de marée, casiers, cordage
    zd = B.deck(-A * .7) + .03; B.crate(-.62, -1.75, zd, rot=4); B.crate(-.60, -1.76, zd + .29, (.21, .21, .12), rot=-7); B.crate(.62, -2.15, zd, (.20, .26, .13), 'amber', -3); B.coil(.45, -1.55, zd, .15, 5); B.hatch(0, -2.0, zd - .005, .24, .30); B.hatch(0, 1.05, B.deck(1.05) + .02, .24, .24)
    b.merge(plate(.18, .05), (0, -A - .004, .46), RB) if False else None; b.add(rbox((.10, .10, .012), .004), 'metal', (0, A * .985 - .03, B.sheer(A) + .055)); return b


def tug():
    B = Boat('tug', 'trim', .30); b, A, hw = B.b, B.A, B.hw; z = B.deck(0); H = B.house(-1.18, 1.42, .95, z - .02, 2.12, 'paint', .26, .22); B.windows(H, 1.62, .20, 4, .10); B.fronts(H, 1.62, .20, 3, False); B.doorp(H['back'](.38, 1.40), .27, .64); B.lifebuoy(H['back'](-.45, 1.45), .19); G = B.house(-.10, 1.30, .74, H['top'] - .02, 3.32, 'white', -.14, .14, .02, .12, 'paint', False)
    B.windows(G, 2.86, .30, 3); B.fronts(G, 2.86, .30, 3); B.doorp(G['back'](0, 2.72), .24, .50); b.add(sweep([(-.76, 1.36, 2.47), (.76, 1.36, 2.47)], flat(.03, .010), (0, 1, 0)), 'second') if False else None; B.navlights(G, 1.0, 3.18)
    t = H['top']; X = lambda f: .97; B.rail(-1.18, -.20, .60, y=lambda f: t - .02, x=X, n=2); b.add(tube([(-.97, -1.18, t + .58), (.97, -1.18, t + .58)], .016, 9, 2), 'metal'); b.add(tube([(-.97, -1.18, t + .30), (.97, -1.18, t + .30)], .009, 7, 2), 'metal')
    # cheminée carénée, échappements, manches à air
    b.add(loft([np.c_[oval(30, 2.8)[:, 0] * .27 * k, -.78 + oval(30, 2.8)[:, 1] * .33 * k - .10 * (zz - t), np.full(30, zz)] for zz, k in ((t - .02, 1.05), (t + .5, 1.0), (3.30, .97), (3.36, .92))]), 'second'); b.add(loft([np.c_[oval(30, 2.8)[:, 0] * .272, -.78 + oval(30, 2.8)[:, 1] * .333 - .10 * (zz - t), np.full(30, zz)] for zz in (2.92, 3.10)], False, False), 'paint'); [b.add(tube([(x, -.92, 3.30), (x, -.94, 3.50), (x, -1.02, 3.64)], .055, 14, 5), 'dark') for x in (-.10, .10)]; [b.add(rbox((.004, .16, .008), .002), 'dark', (s * .284, -.83, 2.42 + i * .04)) for s in (-1, 1) for i in range(8)]
    for s in (-1, 1): b.add(tube([(s * .72, -.55, t - .03), (s * .72, -.55, t + .34), (s * .72, -.47, t + .44), (s * .72, -.36, t + .44)], [.06, .06, .075, .11], 16, 5), 'white'); b.add(disc(.095, .004, .001, 18), 'dark', (s * .72, -.362, t + .44), RF)
    top = G['top']; B.mast(.35, top - .01, 5.02, 2, .52); B.radar(.82, top, .95); B.searchlight(.50, 1.05, top, 1.0); b.add(rbox((.05, .18, .05), .02), 'metal', (-.40, .35, top + .08)); b.add(lathe([(.03, 0), (.045, .14), (.085, .18)], 16), 'metal', (-.40, .50, top + .08), RF)
    # treuil de remorque, croc, arceau, chaumards
    zd = B.deck(-A * .5) + .03; f = -1.95; b.add(rbox((.55, .42, .02), .006), 'dark', (0, f, zd + .015)); b.add(rod((-.42, f, zd + .34), (.42, f, zd + .34), .10, 20), 'metal'); t_ = np.linspace(0, 1, 420); b.add(tube(np.c_[-.36 + .72 * t_, f + np.cos(t_ * 2 * math.pi * 17) * .165, zd + .34 + np.sin(t_ * 2 * math.pi * 17) * .165], .021, 5), 'wood')
    for s in (-1, 1): b.add(disc(.27, .018, .006, 34), 'amber', (s * .42, f, zd + .34), RX); b.add(prism(fillet([(f - .28, zd), (f + .28, zd), (f + .10, zd + .46), (f - .10, zd + .46)], .04, 3), .022, .006), 'dark', (s * .50, 0, 0), RS); b.add(rod((s * .52, f, zd + .34), (s * .60, f, zd + .34), .07, 16), 'metal')
    b.add(tube([(-.98, -2.75, zd), (-.96, -2.80, zd + .72), (-.75, -2.82, zd + .92), (.75, -2.82, zd + .92), (.96, -2.80, zd + .72), (.98, -2.75, zd)], .055, 12, 5), 'metal'); b.add(rod((0, -2.12, zd + .42), (0, -3.95, B.zt + .06), .021, 8), 'wood'); [B.bollard(.62, q, B.deck(q) + .02, 1.1) for q in (-3.35,)]; B.bollard(.42, 2.55, B.deck(2.55) + .02, 1.1); B.windlass(3.0); B.anchor(.95, 1.1)
    b.add(rod((-.25, -A + .03, B.zt + .05), (.25, -A + .03, B.zt + .05), .06, 14), 'metal'); B.hatch(-.55, -2.95, zd, .26, .26); B.coil(.70, -2.6, zd, .20, 5); B.hatch(0, 1.95, B.deck(1.95) + .02, .30, .24); [liferaft(b, .62, -.86, t - .02, .85)] if False else None
    B.rail(-A * .90, -A * .40, .55); [B.fender(q, .44, .20, .082) for q in (-3.0, -1.85, -.70, .45, 1.60)]
    # bourrelet d'étrave
    S = []
    for a in np.linspace(-1, 1, 25): q = A * (1 - .20 * abs(a) ** 1.6); zz = B.sheer(q) - .22; S.append((math.copysign(B.half(q, zz) + .05, a) * (abs(a) > .02), min(q, B.stem(zz)) + .055, zz))
    b.add(tube(S, .112, 14), 'tyre'); [b.add(ring(.115, .012, 16, 6), 'dark', S[i], frame(A3(S[i + 1]) - A3(S[i - 1]))) for i in range(2, 23, 2)]
    # tuyautages et lance incendie
    b.add(tube([(.85, 1.60, z), (.85, 1.62, z + .35), (.60, 1.64, z + .42), (-.60, 1.64, z + .42), (-.85, 1.62, z + .35), (-.85, 1.60, z)], .022, 9, 4), 'tail'); b.add(rod((0, .10, top), (0, .10, top + .22), .045, 14), 'tail'); b.add(rod((0, .06, top + .26), (0, .52, top + .36), .034, 12, .024), 'tail'); b.add(disc(.05, .07, .01, 14), 'metal', (0, .10, top + .26), RX); return b


def ferry():
    B = Boat('ferry', 'trim', .26); b, A, hw = B.b, B.A, B.hw; z = B.deck(0); H = B.house(-3.75, 3.18, 1.74, z - .02, 2.50, 'paint', .40, .30, .02, .10); B.windows(H, 1.80, .36, 9, .06, .16); B.fronts(H, 1.80, .36, 5); B.doorp(H['back'](.62, 1.62), .32, .66); B.doorp(H['back'](-.62, 1.62), .32, .66); B.lifebuoy(H['back'](0, 1.65), .20); G = B.house(-.10, 2.52, 1.10, H['top'] - .02, 3.68, 'white', .46, .22, .03, .11, 'white', False)
    B.windows(G, 3.18, .27, 4); B.fronts(G, 3.18, .27, 4); B.doorp(G['back'](0, 3.12), .28, .48); B.navlights(G, 1.75, 3.50); t = H['top']
    for s in (-1, 1): p, R = H['side'](s, 0, 1.20, .002); b.add(prism(fillet([(-3.6, -.05), (2.9, -.05), (2.84, .05), (-3.6, .05)] if s > 0 else [(-2.9, -.05), (3.6, -.05), (3.6, .05), (-2.84, .05)], .01, 2), .003, .001, False, 0), 'white', p, R); [B.lifebuoy(H['side'](s, f, 1.13), .15) for f in (-2.9, 1.9)] if False else None
    # pont supérieur : garde-corps, bancs, tente solaire
    X = lambda f: 1.72; Y = lambda f: t - .02; B.rail(-3.75, -.35, .68, y=Y, x=X, n=5); [b.add(tube([(-1.72, -3.75, t + h), (1.72, -3.75, t + h)], r, 9, 2), 'metal') for h, r in ((.66, .016), (.43, .008), (.21, .008))]; [b.add(rod((x, -3.75, t - .02), (x, -3.75, t + .66), .013, 9), 'metal') for x in (-.86, 0, .86)]; b.add(rbox((1.55, 1.75, .006), .002), 'trim', (0, -1.98, t + .004))
    for f in (-3.15, -2.35, -1.55):
        for s in (-1, 1): [b.add(rbox((.62, .050, .014), .006), 'wood', (s * .86, f + e * .085, t + .30)) for e in (-1.4, 0, 1.4)]; [b.add(rbox((.62, .010, .034), .005), 'wood', (s * .86, f - .20 - i * .025, t + .42 + i * .085), euler(16)) for i in range(3)]; [b.add(tube([(s * .86 + e * .50, f + .14, t), (s * .86 + e * .50, f + .14, t + .28), (s * .86 + e * .50, f - .15, t + .28), (s * .86 + e * .50, f - .27, t + .62)], .015, 8, 4), 'metal') for e in (-1, 1)]; [b.add(rod((s * .86 + e * .50, f - .14, t), (s * .86 + e * .50, f - .14, t + .28), .015, 8), 'metal') for e in (-1, 1)]
    for s in (-1, 1): [b.add(tube([(s * 1.60, f, t), (s * 1.60, f, t + .95), (s * 1.48, f, t + 1.12), (0, f, t + 1.20)], .024, 10, 5), 'metal') for f in (-3.55, -2.0, -.48)]
    for i in range(4):
        for s in (-1, 1): f = -3.12 + i * .74; q, M = A3([s * .72, f, t + 1.205]), euler(0, 3.4 * s, 0); b.add(rbox((.66, .345, .014), .005), 'metal', q, M); b.add(rbox((.64, .325, .004), .001), 'glass', q + M @ A3([0, 0, .013]), M); [b.add(rbox((.0025, .325, .001), .0004), 'metal', q + M @ A3([u, 0, .0175]), M) for u in np.linspace(-.48, .48, 6)]
    top = G['top']; B.mast(.62, top - .01, 5.20, 2, .62); B.radar(1.30, top, 1.1); B.searchlight(.72, 1.75, top, 1.1); [b.add(rod((s * .85, .10, top - .02), (s * .87, .0, top + 1.05), .008, 6, .004), 'white') for s in (-1, 1)]; b.add(rblock((.40, .30, .07), .03, 4), 'white', (0, .25, top + .05)); [b.add(ring(.15, .010, 24, 6), 'trim', (e * .20, .25, top + .122)) for e in (-1, 1)]; liferaft(b, 1.36, .55, t - .01, .95); liferaft(b, 1.36, 1.35, t - .01, .95)
    n = [(-.9 + i * .18, 'neon') for i in range(11)]; p, R = H['front'](0, 2.32, .012); b.add(rbox((1.10, .075, .012), .005), 'dark', p, R); [b.add(rbox((.055 if i % 3 else .075, .030 if i % 2 else .038, .003), .002), 'neon', p + R @ A3([x, 0, .013]), R) for i, (x, _) in enumerate(n)]
    # bande lumineuse de coque, portes d'embarquement, échelle, hublots
    b.add(sweep([(B.half(f, .62) + .004, f, .62) for f in np.linspace(-A * .92, A * .70, 40)], flat(.040, .008), (1, .1, 0)), 'neon', sym=True)
    for s in (-1, 1):
        for f in (-2.6, 1.2): B.doorp(H['side'](s, f, 1.66, .012), .36, .74) if False else None
    for f in np.linspace(-3.0, 2.4, 7): zz = .36; b.add(ring(.095, .016, 24, 7), 'metal', (B.half(f, zz) + .004, f, zz), RX, sym=True); b.add(disc(.092, .005, .001, 22), 'glass', (B.half(f, zz), f, zz), RX, sym=True)
    B.rail(A * .55, A * .92, .62); B.rail(-A * .97, -A * .64, .62); B.windlass(4.35); B.anchor(.95, 1.1); B.bollard(.60, 3.85, B.deck(3.85) + .02); B.bollard(1.05, -5.45, B.deck(-5.4) + .02); [B.fender(f, .40, .17, .068) for f in (-4.6, -2.05, .10, 1.80)]
    # échelle vers le pont supérieur, coffres, passerelle repliée
    x = 1.30; zd = B.deck(-4) + .03; [b.add(rod((x + e * .22, -4.45, zd), (x + e * .22, -3.80, t + .62), .020, 10), 'metal') for e in (-1, 1)]; [b.add(rbox((.21, .07, .010), .004), 'trim', (x, lerp(-4.42, -3.86, i / 7), lerp(zd + .16, t - .05, i / 7))) for i in range(8)]; [b.add(rblock((.42, .20, .19), .03, 4), 'white', (q, -4.25, zd + .20)) for q in (-1.05,)]; b.add(rbox((.422, .202, .003), .001), 'dark', (-1.05, -4.25, zd + .30)); B.hatch(0, -5.0, zd, .34, .34); B.coil(-.55, -5.35, zd, .20, 5); B.hatch(0, 3.72, B.deck(3.72) + .02, .30, .26) if False else None
    b.add(rbox((.36, .035, .74), .012), 'metal', (-1.15, -A + .13, zd + .76)); [b.add(rbox((.33, .012, .010), .003), 'dark', (-1.15, -A + .172, zd + .15 + i * .12)) for i in range(11)]; b.add(rbox((.55, .06, .11), .02), 'dark', (0, -A - .005, .42)) if False else None; return b


BOATS = dict(boat=boat, tug=tug, ferry=ferry); BOX = dict(boat=(1.158, 2.9385, -3.1718, -.507, 3.121), tug=(1.649, 4.2353, -4.234, -.510, 5.029), ferry=(2.191, 6.143, -6.136, -.508, 5.222))


def build(kind):
    b = BOATS[kind](); lo, hi = b.bounds(); print(kind, 'visé', BOX[kind], 'brut', hi[0].round(3), (-lo[1]).round(3), (-hi[1]).round(3), lo[2].round(3), hi[2].round(3)); return b
