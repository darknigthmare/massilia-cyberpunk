"""Massilia v0.79 : motos, trois-roues et roue de moto. Tout est écrit en (x, avant, haut)."""
from vehicles_cars import *
import vehicles_wheels as W


class FBag(Bag):
    """Panier dont le deuxième axe pointe vers l'avant ; retourné à l'ajout vers le repère commun."""

    def add(self, part, slot, at=(0, 0, 0), R=None, scale=None, sym=False, angle=47.):
        n = len(self.raw); super().add(part, slot, at, R, scale, sym, angle)
        for i in range(n, len(self.raw)):
            V, F, s, a = self.raw[i]; self.raw[i] = (V * [1, -1, 1], F[:, ::-1], s, a)
        return self

    def fit(self, k, anchor, side, goal):
        """Ajuste une extrémité sur la cote voulue, sans bouger ce qui est en deçà de l'ancre."""
        V = np.concatenate([q[0] for q in self.raw]); e = (V[:, k].max() if side > 0 else V[:, k].min()); r = (goal - anchor) / (e - anchor)
        def fn(P):
            P = P.copy(); m = (P[:, k] - anchor) * side > 0; P[m, k] = anchor + (P[m, k] - anchor) * r; return P
        self.transform(fn); return r


RB = np.stack([[1, 0, 0], [0, 0, 1], [0, -1, 0]], 1).astype('f8')   # face vers l'arrière
RF = np.stack([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], 1).astype('f8')   # face vers l'avant
RS = np.stack([[0, 1, 0], [0, 0, 1], [1, 0, 0]], 1).astype('f8')    # plaque (avant, haut), épaisseur en x
RX = euler(0, 90, 0)


def pan(b, up, lo, x, th, slot, n=12, m=8, crown=.02, power=2.2, sym=True):
    """Panneau galbé à chants vifs. up, lo : courbes (avant, haut) ; x(u, v) : distance au plan médian."""
    U, L = catmull(up, 6), catmull(lo, 6); q = np.linspace(0, 1, n + 1); it = lambda C: np.stack([np.interp(q, np.linspace(0, 1, len(C)), C[:, i]) for i in (0, 1)], 1); U, L = it(U), it(L); S = []
    for i, u in enumerate(q):
        out = []
        for v in np.linspace(0, 1, m + 1): p = lerp(L[i], U[i], v); out.append((x(u, v) + crown * (1 - abs(2 * v - 1) ** power) * (1 - abs(2 * u - 1) ** 6 * .5), *p))
        out = np.array(out); e = out.copy(); e[0] = lerp(out[0], out[1], .10); e[-1] = lerp(out[-1], out[-2], .10); inn = out - [th, 0, 0]; rim = [out[-1] - [th * .35, 0, 0]], [out[0] - [th * .35, 0, 0]]
        S.append(np.concatenate([e, rim[0], inn[::-1], rim[1]]))
    b.add(loft(S), slot, sym=sym)


def fender(b, f0, z0, R, w, a0, a1, slot, drop=.035, th=.005, tip=.6):
    """Garde-boue en gouttière autour d'une roue ; angles depuis l'avant, vers le haut."""
    S = []; n = 22
    for i, a in enumerate(np.radians(np.linspace(a0, a1, n + 1))):
        k = 1 - (1 - tip) * abs(2 * i / n - 1) ** 3; t = np.linspace(-1, 1, 11); arch = [(w * k * v, R + .012 * (1 - v * v) - drop * abs(v) ** 5) for v in t]; inn = [(x * .955, r - th) for x, r in arch[::-1]]
        S.append([(x, f0 + math.cos(a) * r, z0 + math.sin(a) * r) for x, r in arch + inn])
    b.add(loft(S), slot)


def chain(b, x, c0, r0, c1, r1, slot='metal'):
    """Chaîne à maillons sur deux pignons (avant, haut)."""
    c0, c1 = A3(c0), A3(c1); d = c1 - c0; L = np.hypot(*d); a = math.atan2(d[1], d[0]); off = math.asin((r0 - r1) / L)
    A = [c0 + r0 * np.array([math.cos(t), math.sin(t)]) for t in np.linspace(a + math.pi / 2 - off, a + 1.5 * math.pi + off, 14)] ; B = [c1 + r1 * np.array([math.cos(t), math.sin(t)]) for t in np.linspace(a - math.pi / 2 + off, a + math.pi / 2 - off, 14)]
    P = np.array(A + B + [A[0]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = int(s[-1] / .036); q = (np.arange(n) + .5) * s[-1] / n; C = np.stack([np.interp(q, s, P[:, i]) for i in (0, 1)], 1); T = np.roll(C, -1, 0) - np.roll(C, 1, 0)
    for i, (p, t) in enumerate(zip(C, T)):
        for e in (-1, 1): b.add(prism(fillet([(-.020, -.0065), (.020, -.0065), (.020, .0065), (-.020, .0065)], .006, 2), .0014, .0005), slot, (x + e * (.0065 if i % 2 else .0038), *p), RS_at(t))
    for c, r in ((c0, r0), (c1, r1)):
        k = max(10, int(r * 2 * math.pi / .03)); tt = np.arange(k * 4) * 2 * math.pi / (k * 4); rr = np.where(np.arange(k * 4) % 4 < 2, r + .004, r - .008); b.add(prism(np.c_[np.cos(tt) * rr, np.sin(tt) * rr], .0025, .0008), 'metal', (x, *c), RS); b.add(disc(r * .55, .006, .002, 20), 'dark', (x, *c), RX)


def RS_at(t):
    a = math.atan2(t[1], t[0]); c, s = math.cos(a), math.sin(a); return np.stack([[0, c, s], [0, -s, c], [1, 0, 0]], 1)


def spring(b, p, q, R=.030, r=.006, n=7, slot='amber'):
    p, q = A3(p), A3(q); M = frame(q - p); L = np.linalg.norm(q - p); t = np.linspace(0, 1, n * 12 + 1); C = np.c_[np.cos(t * n * 6.2832) * R, np.sin(t * n * 6.2832) * R, L * (.14 + .60 * t)] @ M.T + p
    b.add(tube(C, r, 6), slot); b.add(rod(p, lerp(p, q, .55), R * .62, 12), 'dark'); b.add(rod(lerp(p, q, .5), q, R * .34, 10), 'metal'); b.add(rod(lerp(p, q, .10), lerp(p, q, .14), R * 1.25, 16), 'metal'); b.add(rod(lerp(p, q, .74), lerp(p, q, .78), R * 1.25, 16), 'metal'); b.add(rod(lerp(p, q, .80) + [R * 1.1, 0, 0], lerp(p, q, .98) + [R * 1.1, 0, 0], R * .55, 12), 'gold')


def fins(b, c, size, n, slot='metal', r=.006):
    """Bloc à ailettes horizontales."""
    x, f, z = size; b.add(rbox((x * .90, f * .92, z), .012), 'dark', c)
    for i in range(n): b.add(rbox((x, f, z / n * .42), min(r, z / n * .3)), slot, (c[0], c[1], c[2] - z + (i + .5) * 2 * z / n))


def fork(b, D, upside=True, gaiter=False):
    """Fourche : fourreaux, tubes, tés, axe, étriers à quatre pistons, durites."""
    wf, rf = D['wf'], D['rf']; T = D['top']; ax = A3([0, wf, rf]); t = A3([0, *T]); d = unit(t - ax); s0 = .098
    pt = lambda k, x=s0: A3([x, *lerp(ax, t, k)[1:]])
    for s in (-1, 1):
        P = lambda k, e=0: A3([s * (s0 + e), *lerp(ax, t, k)[1:]])
        if upside: b.add(rod(P(.40), P(1.03), .0285, 18), D.get('tube', 'gold')); b.add(rod(P(.08), P(.44), .0215, 16), 'metal'); b.add(rod(P(.385), P(.425), .032, 18), 'dark')
        else: b.add(rod(P(.02), P(.52), .030, 18), 'metal'); b.add(rod(P(.48), P(1.03), .0215, 16), 'metal'); b.add(rod(P(.505), P(.535), .033, 18), 'dark')
        if gaiter: [b.add(lathe([(.024, 0), (.034, .010), (.024, .020)], 14), 'tyre', lerp(P(.46), P(.74), i / 9), frame(d)) for i in range(9)]
        b.add(blob((.024, .045, .060), 2, .35), 'dark' if upside else 'metal', P(.03), frame(d, (0, 1, 0))); b.add(rod(P(1.03), P(1.045), .020, 6), 'metal'); b.add(disc(.024, .010, .003, 18), 'metal', (s * (s0 + .030), wf, rf), RX); b.add(disc(.012, .014, .002, 6), 'dark', (s * (s0 + .032), wf, rf), RX)
        # étrier radial
        a = math.radians(152); r = rf * .47; c = (s * .078, wf + math.cos(a) * r, rf + math.sin(a) * r); M = RS_at((-math.sin(a), math.cos(a))); b.add(prism(fillet([(-.055, -.030), (.055, -.030), (.048, .034), (-.048, .034)], .012, 4), .024, .006), D.get('cal', 'gold'), c, M); [b.add(disc(.013, .027, .003, 12), 'metal', A3(c) + M @ A3([u, .002, 0]), M) for u in (-.026, .026)]; b.add(rod(A3(c), P(.10), .011, 8), 'metal')
        b.add(tube([A3(c) + [s * .01, -.03, .03], (s * .10, *(lerp(ax, t, .35)[1:] + [-.05, 0])), (s * .06, *(lerp(ax, t, .7)[1:] + [-.045, 0])), (s * .03, *(lerp(ax, t, .95)[1:] + [-.03, 0]))], .0045, 6, 6), 'dark')
    for k, h in ((.72, .017), (.985, .013)):
        c = lerp(ax, t, k) - unit(np.cross([1, 0, 0], d)) * .0; b.add(prism(fillet([(-.135, -.030), (-.06, -.052), (.06, -.052), (.135, -.030), (.135, .030), (.05, .036), (-.05, .036), (-.135, .030)], .02, 4), h, .004), 'dark' if upside else 'metal', c, frame(d, (0, 1, 0)))
    b.add(rod(lerp(ax, t, .70) + [0, -.035, 0], lerp(ax, t, 1.02) + [0, -.035, 0], .030, 16), 'dark'); b.add(rod((-.10, wf, rf), (.10, wf, rf), .012, 10), 'metal'); return ax, t, d


def bars(b, D, high=.0, mirror=(.33, .16, .0), guards=False, wide=1.):
    """Guidon : tube, poignées moletées, leviers, commodos, rétroviseurs, écran de bord."""
    x, z, f, _ = D['ride']; T = D['top']; c = (0, T[0] - .01, T[1] + .045)
    C = catmull([(0, c[1], c[2]), (.06, c[1], c[2] + .004), (x * .55, c[1] - .015, lerp(c[2], z, .75) + high), (x * .72, f + .02, z + .004), (x + .055, f - .035, z - .008)], 8)
    b.add(tube(np.concatenate([C[::-1] * [-1, 1, 1], C[1:]]), .0115, 10), 'dark'); [b.add(rbox((.018, .026, .030), .006), 'metal', (s * .045, c[1], c[2] - .010)) for s in (-1, 1)]
    for s in (-1, 1):
        g0, g1 = A3([s * (x - .055), f + .008, z + .002]), A3([s * (x + .062), f - .037, z - .009]); d = unit(g1 - g0); b.add(rod(g0, g1, .0165, 16), 'tyre')
        [b.add(rod(lerp(g0, g1, .10 + i * .085), lerp(g0, g1, .13 + i * .085), .0182, 12), 'tyre') for i in range(10)]; b.add(rod(g1, g1 + d * .020, .015, 14), 'metal'); b.add(rod(g0 - d * .008, g0, .024, 16), 'dark')
        b.add(rbox((.026, .020, .017), .006), 'dark', g0 - d * .042 + [0, .004, .002], euler(0, 0, -18 * s)); [b.add(disc(.0055, .004, .001, 10), sl, g0 - d * (.030 + i * .013) + [0, -.014, .016]) for i, sl in enumerate(('amber', 'tail' if s < 0 else 'blue', 'white'))]
        L = catmull([g0 - d * .035 + [0, .03, 0], g0 - d * .01 + [0, .052, -.004], g0 + d * .055 + [0, .060, -.006], g1 + [0, .050, -.004]], 5); b.add(sweep(L, flat(.012, .007, .3), (0, .2, 1)), 'metal'); b.add(blob((.007, .007, .007), 1), 'metal', L[-1]); b.add(rbox((.020, .016, .010), .004), 'dark', g0 - d * .034 + [0, .026, 0])
        b.add(tube([L[0], L[0] + [-s * .03, .05, -.01], (s * .07, T[0] + .06, z - .02), (s * .035, T[0] + .01, T[1] - .10)], .0042, 6, 7), 'dark'); b.add(rbox((.022, .016, .012), .005), 'trim', g0 - d * .036 + [0, .030, .022])
        if mirror:
            mx, mh, mf = mirror; e = A3([s * mx, f + mf, z + mh]); b.add(tube([g0 - d * .03 + [0, .02, .01], g0 - d * .02 + [0, .03, mh * .5], e + [-s * .05, .012, -.012]], .0052, 8, 5), 'dark'); b.add(rblock((.062, .018, .036), .016), 'trim', e, euler(0, -8 * s, -10 * s)); b.add(prism(fillet([(-.050, -.024), (.050, -.024), (.044, .026), (-.044, .026)], .014, 4), .002, .0008), 'glass', e + [0, -.0155, 0], euler(0, 8 * s, -10 * s) @ RB)
        if guards:
            G = catmull([g0 - d * .05 + [0, .055, -.01], g0 + d * .03 + [0, .092, -.004], g1 + [0, .072, -.004], g1 + d * .030 + [0, .004, 0]], 6); b.add(sweep(G, [(-.036, 0), (.040, 0), (.034, .006), (-.028, .006)], np.cross(unit(np.gradient(G, axis=0)), [0, 0, s * 1.])), 'paint')
    b.add(rbox((.062, .010, .036), .008), 'dark', (0, c[1] + .045, c[2] + .040), euler(-35)); b.add(prism(fillet([(-.054, -.028), (.054, -.028), (.054, .028), (-.054, .028)], .006, 3), .0015, .0005), 'glass', (0, c[1] + .0385, c[2] + .0485), euler(-35) @ RB @ euler(0)); [b.add(rbox((w, .0008, .0022), .0004), sl, (u, c[1] + .0352 + v * .57, c[2] + .050 + v * .82), euler(-35)) for u, v, w, sl in ((-.025, .010, .020, 'neon'), (.020, .010, .026, 'neon'), (0, -.010, .040, 'amber'))]


def rearend(b, D, beam=.030, slot='metal', two=False):
    """Bras oscillant caissonné, axe, tendeurs, étrier arrière, repose-pieds, sélecteur."""
    wr, rr, pv = -D['wr'], D['rr'], D['pivot']; w = D['ww'] / 2 + .038
    for s in (-1, 1):
        P = catmull([(s * .080, pv[0] + .02, pv[1]), (s * (w - .012), pv[0] - .10, pv[1] + .004), (s * w, (pv[0] + wr) / 2, (pv[1] + rr) / 2 + .025), (s * w, wr + .06, rr + .006), (s * w, wr - .045, rr)], 5); b.add(sweep(P, fillet([(-beam, -.014), (beam, -.014), (beam, .014), (-beam, .014)], .008, 3), (1, 0, 0), scale=np.interp(np.linspace(0, 1, len(P)), [0, .3, 1], [1.25, 1.15, .85])), slot)
        b.add(disc(.021, .008, .003, 6), 'metal', (s * (w + .020), wr, rr), RX); b.add(rbox((.004, .030, .012), .002), 'dark', (s * (w + .015), wr - .020, rr)); b.add(rod((s * (w + .012), wr - .075, rr), (s * (w + .012), wr - .02, rr), .005, 8), 'metal')
        # platines et repose-pieds
        f, z = D.get('peg', (-.16, .42)); b.add(prism(fillet([(f - .05, z - .02), (f + .04, z - .03), (pv[0] + .05, pv[1] + .06), (pv[0] - .03, pv[1] + .08)], .012, 3), .005, .002), 'dark', (s * .135, 0, 0), RS); b.add(rod((s * .13, f, z - .010), (s * .235, f + .004, z - .012), .013, 10), 'metal'); [b.add(rod((s * (.165 + i * .012), f, z - .010), (s * (.169 + i * .012), f, z - .010), .0155, 10), 'tyre') for i in range(6)]
        b.add(sweep([(s * .148, f + .02, z + .0), (s * .150, f + .09, z - .005), (s * .152, f + .16, z + .015)], flat(.010, .008), (1, 0, 0)), 'metal'); b.add(rod((s * .148, f + .16, z + .015), (s * .195, f + .16, z + .015), .008, 8), 'tyre'); b.add(disc(.011, .009, .002, 6), 'metal', (s * .140, f + .02, z), RX)
    b.add(rod((-.11, pv[0], pv[1]), (.11, pv[0], pv[1]), .024, 14), 'dark'); b.add(rod((-w, wr, rr), (w, wr, rr), .012, 10), 'metal'); a = math.radians(38); c = (-.070, wr + math.cos(a) * rr * .47, rr + math.sin(a) * rr * .47); b.add(rbox((.022, .040, .026), .008), D.get('cal', 'gold'), c, euler(-50)); b.add(tube([c, (-w - .01, wr + .22, rr + .06), (-w, pv[0] - .05, pv[1] + .04), (-.12, pv[0] + .06, pv[1] + .02)], .004, 6, 5), 'dark')


def seat(b, rows, slot='tyre', m=18, piping='dark', stitches=True):
    """Selle bombée. rows : (avant, z dessus, demi-largeur, épaisseur)."""
    R = catmull(rows, 5); b.add(spindle([(f, 0, z - h, w, h, 3.2) for f, z, w, h in R], m), slot, angle=55)
    for s in (-1, 1): b.add(tube([(s * w * .985, f, z - h * 1.05) for f, z, w, h in R[2:-2]], .0035, 5), piping)
    if stitches:
        for f, z, w, h in R[4:-3:4]: o = oval(24, 3.2)[1:12]; b.add(tube([(x * w * 1.004, f, z - h + y * h * 1.004) for x, y in o], .0022, 4), piping)


def tailplate(b, f, z, w=.10, plate_=True, drop=.16, slot='trim'):
    """Feu à diodes, clignotants, support et plaque vierge."""
    b.add(rbox((w, .020, .018), .007), 'dark', (0, f, z)); [b.add(rbox((w * .13, .006, .008), .002), 'tail', (-w * .74 + i * w * .37, f - .018, z)) for i in range(5)]; b.add(rbox((w * .9, .004, .002), .001), 'tail', (0, f - .020, z + .013))
    if plate_:
        b.add(sweep([(0, f + .03, z - .015), (0, f - .01, z - drop * .5), (0, f - .035, z - drop)], flat(.10, .010), (0, -1, 0)), slot); b.merge(plate(.09, .055), (0, f - .050, z - drop - .035), euler(-12) @ RB); b.add(rbox((.02, .006, .006), .002), 'head', (0, f - .046, z - drop + .032))
        for s in (-1, 1): b.add(rod((s * .04, f - .018, z - drop * .55), (s * .125, f - .022, z - drop * .55), .006, 8), 'dark'); b.add(blob((.030, .016, .012), 2, .2), 'amber', (s * .145, f - .022, z - drop * .55))


def silencer(b, P, r0=.022, r1=.046, L=.34, slot='metal', x=-1):
    """Ligne d'échappement et silencieux à embout."""
    P = A3(P); b.add(tube(P, r0, 12, 7), slot); a = P[-1]; d = unit(P[-1] - P[-2]); M = frame(d); b.add(lathe([(r0, 0), (r1 * .9, .05), (r1, .07), (r1, L - .05), (r1 * .92, L - .02), (r1 * .80, L), (r1 * .62, L), (r1 * .55, L - .04), (1e-6, L - .05)], 22), 'dark' if slot != 'metal' else 'metal', a, M); b.add(ring(r1 * 1.01, .003, 22, 6), 'dark', a + d * .08, M); b.add(ring(r1 * 1.01, .003, 22, 6), 'dark', a + d * (L - .06), M)


def lamp_round(b, c, r=.085, tilt=0):
    M = euler(tilt) @ RF; b.add(lathe([(r * .15, -r * 1.05), (r * .75, -r * .8), (r * 1.02, -r * .2), (r * 1.06, .01), (r * .98, .018), (r * .92, .010)], 28), 'dark', c, M); b.add(lathe([(r * .93, .004), (r * .80, -.012), (r * .45, -.028), (r * .30, -.028)], 28), 'metal', c, M); b.add(ring(r * .80, r * .055, 30, 6), 'head', A3(c) + M @ A3([0, 0, .004]), M); b.merge(projector(r * .32), A3(c) + M @ A3([0, 0, -.004]), M); b.add(rbox((r * .72, .006, .004), .002), 'metal', A3(c) + M @ A3([0, 0, .004]), M)


SPECB = dict(streetBike=dict(wf=.73, wr=.73, rf=.33, rr=.33, wwf=.14, ww=.17, ride=(.269, 1.05, .205, .845), top=(.335, .965), box=(.369, .973, -1.031, .280, 1.298)),
             courierBike=dict(wf=.76, wr=.76, rf=.34, rr=.34, wwf=.14, ww=.17, ride=(.283, 1.05, .235, .845), top=(.355, .965), box=(.386, 1.0, -1.060, .279, 1.362)),
             cruiserBike=dict(wf=.86, wr=.86, rf=.36, rr=.36, wwf=.14, ww=.17, ride=(.324, 1.15, .335, .745), top=(.475, 1.03), box=(.429, 1.102, -1.163, .280, 1.485)),
             offroadBike=dict(wf=.78, wr=.78, rf=.40, rr=.40, wwf=.14, ww=.17, ride=(.297, 1.17, .255, .965), top=(.385, 1.085), box=(.399, 1.084, -1.084, .280, 1.361)),
             policeBike=dict(wf=.81, wr=.81, rf=.36, rr=.36, wwf=.14, ww=.17, ride=(.304, 1.05, .285, .845), top=(.415, .965), box=(.406, 1.05, -1.113, .280, 1.450)))


def sportbody(b, D, tour=False, naked=False):
    """Moto routière électrique : poutres, batterie à ailettes, moteur axial, carénage en panneaux."""
    T = D['top']; pv = D['pivot'] = (-.27, .43); wf, wr = D['wf'], D['wr']; dx = (wf - .73)
    fork(b, D); rearend(b, D, .032)
    # cadre à double poutre et boucle arrière
    for s in (-1, 1):
        P = catmull([(s * .040, T[0] - .055, T[1] - .11), (s * .125, T[0] - .16, T[1] - .15), (s * .150, .02, .70), (s * .135, -.18, .56), (s * .105, pv[0], pv[1])], 5); b.add(sweep(P, fillet([(-.036, -.013), (.036, -.013), (.036, .013), (-.036, .013)], .009, 3), (1, 0, 0)), 'second')
        b.add(tube([(s * .10, -.16, .62), (s * .085, -.42, .74), (s * .055, -.74, .85)], .013, 8, 4), 'dark'); b.add(tube([(s * .10, -.22, .50), (s * .08, -.48, .68), (s * .055, -.72, .83)], .011, 8, 4), 'dark')
        b.add(disc(.030, .010, .004, 20), 'metal', (s * .125, pv[0], pv[1]), RX); b.add(disc(.016, .013, .002, 6), 'dark', (s * .127, pv[0], pv[1]), RX)
    spring(b, (.0, -.20, .43), (.0, -.27, .72), .034, .0065, 6)
    # groupe motopropulseur
    fins(b, (0, .11 + dx * .4, .565), (.118, .175, .155), 9, 'metal'); b.add(rbox((.122, .012, .16), .006), 'dark', (0, .19 + dx * .4, .565)); b.add(rbox((.090, .16, .035), .012), 'dark', (0, .10 + dx * .4, .390)); b.add(rbox((.05, .13, .014), .006), 'trim', (0, .12, .350))
    for s in (-1, 1):
        b.add(lathe([(.120, 0), (.120, .020), (.108, .030), (.080, .032), (.074, .024), (.040, .024), (.034, .034), (1e-6, .036)], 34), 'metal', (s * .095, -.135, .445), RX if s > 0 else euler(0, -90, 0)); [b.add(disc(.006, .006, .001, 6), 'dark', (s * .127, -.135 + math.cos(a) * .096, .445 + math.sin(a) * .096), RX) for a in np.arange(8) * math.pi / 4 + .2]; b.add(ring(.057, .0028, 30, 6), 'neon', (s * .1205, -.135, .445), RX)
    b.add(disc(.112, .095, .010, 30), 'dark', (0, -.135, .445), RX); [b.add(tube([(.06, .20 + dx * .4, .70 - i * .025), (.135, .12, .68 - i * .035), (.130, -.03, .58 - i * .02), (.115, -.09, .53 - i * .012)], .008, 8, 6), 'amber') for i in range(3)]
    chain(b, .112, (-.135, .445), .042, (-wr, D['rr']), .088); b.add(sweep([(.112, -.24, .545), (.112, -.42, .515), (.112, -.60, .465)], flat(.030, .006), (0, 0, 1)), 'trim')
    # radiateur et sabot
    b.add(rbox((.115, .010, .085), .006), 'dark', (0, .345 + dx * .7, .60), euler(-14)); [b.add(rbox((.108, .003, .003), .001), 'metal', (0, .357 + dx * .7 + (i * .013 - .08) * .24, .60 + i * .013 - .08), euler(-14)) for i in range(13)]
    # réservoir factice : dos sculpté, trappe de charge
    b.add(crisp([(T[0] - .045, .925, .820, .060, .5, .7, .7), (T[0] - .10, .950, .790, .120, .52, .74, .75), (.12, .962, .770, .158, .55, .74, .72), (.0, .935, .765, .146, .58, .72, .70), (-.11, .885, .760, .098, .55, .72, .75), (-.20, .845, .762, .068, .5, .7, .8)], 6), 'paint'); b.add(crisp([(.27, .80, .70, .085, .5, .9, .8), (.15, .80, .69, .118, .5, .9, .8), (-.10, .79, .68, .110, .5, .9, .8), (-.19, .79, .70, .080, .5, .9, .8)], 3), 'trim')
    b.add(disc(.036, .010, .002, 26), 'dark', (0, .09, .957), euler(-4)); b.add(ring(.030, .002, 26, 6), 'neon', (0, .09, .963), euler(-4)); [b.add(disc(.003, .008, .001, 6), 'metal', (math.cos(a) * .024, .09 + math.sin(a) * .024, .957)) for a in np.arange(6) * math.pi / 3]
    # selle et coque arrière
    seat(b, [(-.10, .848, .055, .030), (-.18, .846, .085, .034), (-.32, .848, .122, .036), (-.42, .872, .120, .034), (-.46, .892, .10, .024)])
    b.add(crisp([(-.34, .835, .760, .085, .5, .8, .7), (-.46, .868, .772, .112, .55, .8, .6), (-.62, .912, .815, .104, .55, .8, .6), (-.80, .945, .875, .078, .5, .8, .6), (-.955, .962, .925, .046, .5, .8, .7)], 5), 'paint'); seat(b, [(-.50, .918, .070, .018), (-.58, .932, .088, .022), (-.70, .952, .080, .020), (-.80, .966, .055, .012)])
    tailplate(b, -.955, .940, .050)
    # nez
    S = dx * .75
    if not naked:
        up = [(.30 + S, 1.035), (.44 + S, 1.02), (.56 + S, .94)]; lo = [(.27 + S, .80), (.42 + S, .77), (.575 + S, .815)]
        b.add(crisp([(.34 + S, .985, .825, .168, .55, .80, .60), (.43 + S, .985, .822, .172, .55, .78, .55), (.53 + S, .960, .826, .145, .52, .74, .50), (.60 + S, .925, .835, .098, .50, .70, .55), (.640 + S, .895, .848, .050, .5, .7, .6)], 6), 'paint')
        for s in (-1, 1):   # optiques effilées
            q = [A3([s * x, f + S, z]) for x, f, z in ((.028, .640, .876), (.075, .614, .884), (.122, .560, .896), (.158, .485, .908))]; N = [unit(A3([s * .25, 1, .15]))] * 1; C = catmull(q, 5); nn = np.array([unit(A3([s * lerp(.15, 1.4, t), 1, .1])) for t in np.linspace(0, 1, len(C))]); b.add(sweep(C, flat(.030, .010, .3), nn), 'dark'); b.add(sweep(C + nn * .009 + [0, 0, .009], flat(.006, .003), nn), 'head'); b.merge(projector(.0105), C[4] + nn[4] * .004 + [0, 0, -.004], frame(nn[4])); b.merge(projector(.0105), C[7] + nn[7] * .004 + [0, 0, -.004], frame(nn[8]))
        b.add(rbox((.050, .020, .020), .008), 'dark', (0, .612 + S, .838)); [b.add(rbox((.046, .022, .002), .0008), 'metal', (0, .613 + S, .829 + i * .009)) for i in range(3)]
        # flancs de carénage à ouïe
        pan(b, [(.52 + S, .850), (.36 + S, .815), (.16, .735), (-.07, .655)], [(.42 + S, .690), (.33 + S, .540), (.24, .410), (.10, .372)], lambda u, v: lerp(.150, .150, u) + .020 * v - .030 * (1 - v) ** 2, .010, 'paint', 16, 10, .022)
        pan(b, [(.30 + S * .5, .385), (.10, .375), (-.02, .385)], [(.27 + S * .5, .345), (.10, .305), (-.05, .322)], lambda u, v: lerp(.055, .085, u) + .055 * v, .010, 'second', 10, 6, .010)
        for i in range(3): b.add(prism(fillet([(.10 - i * .055, .600 - i * .02), (.135 - i * .055, .600 - i * .02), (.085 - i * .055, .480 - i * .015), (.055 - i * .055, .480 - i * .015)], .006, 2), .003, .001), 'dark', (.1895 - i * .001, 0, 0), RS, sym=True)
        b.add(sweep([(.182, .40 + S, .745), (.189, .25, .655), (.180, .05, .575)], flat(.012, .004), (1, 0, .1)), 'neon', sym=True)
        W_ = .19 if tour else .10; zt = 1.36 if tour else 1.235; b.add(screen_shell([(lerp(.52, .33, t) + S, lerp(.965, zt, t ** (1.0 if tour else 1.1)), lerp(.125, .12 + .04 * tour, t) + .025 * math.sin(t * 3.1) - (.045 if t > .95 else 0)) for t in (0, .3, .6, .85, 1.0)]), 'glass')
        b.add(tube([(-.12, .47 + S, .99), (-.08, .42 + S, 1.06), (.08, .42 + S, 1.06), (.12, .47 + S, .99)], .007, 8, 5), 'dark')
    else:
        b.add(spindle([(.40 + S, 0, .905, .085, .075, 3), (.47 + S, 0, .905, .100, .082, 3), (.53 + S, 0, .895, .088, .070, 2.8), (.555 + S, 0, .890, .060, .050, 2.6)], 24, n=4), 'paint'); b.add(prism(fillet([(-.072, -.042), (.072, -.042), (.080, .030), (-.080, .030)], .018, 4), .010, .003), 'dark', (0, .552 + S, .890), RF); b.add(sweep([(-.066, .566 + S, .918), (0, .568 + S, .921), (.066, .566 + S, .918)], flat(.007, .003), (0, 1, 0)), 'head'); [b.merge(projector(.019), (u, .562 + S, .882), RF) for u in (-.036, .036)]
        b.add(screen_shell([(.53 + S, .965, .085), (.49 + S, 1.04, .098), (.43 + S, 1.12, .080)]), 'glass')
        pan(b, [(.40 + S, .800), (.26, .770), (.10, .735)], [(.37 + S, .660), (.27, .640), (.14, .660)], lambda u, v: .135 + .015 * v, .010, 'paint', 10, 6, .016)
    fender(b, wf, D['rf'], D['rf'] + .020, .080, 46, 128, 'paint'); [b.add(sweep([(s * .080, wf - .02, D['rf'] + D['rf'] * .85), (s * .098, wf - .06, D['rf'] + .20)], flat(.022, .006), (s, 0, 0)), 'dark') for s in (-1, 1)]
    fender(b, -wr, D['rr'], D['rr'] + .024, .092, 38, 128, 'trim', .03)
    b.add(tube([(.11, pv[0] + .04, .36), (.135, pv[0] - .04, .32), (.150, pv[0] - .17, .30)], .009, 8, 4), 'metal')


def crisp(rows, n=5, r=.012, mirrorx=0.):
    """Coque tendue à arêtes. rows : (avant, z haut, z bas, demi-largeur, hauteur relative de l'arête, largeur haute, largeur basse)."""
    S = []
    for f, zt, zb, w, m, kt, kb in catmull(rows, n):
        h = zt - zb; P = [(w * kb, zb), (w, zb + h * m), (w * kt, zt - h * .10), (w * kt * .45, zt)]; q = P + [(-x, z) for x, z in P[::-1]]; e = min(r, w * .3, h * .22); q = fillet(q, [e, e * .8, e * 1.4, e, e, e * 1.4, e * .8, e], 3); S.append(np.c_[q[:, 0], np.full(len(q), f), q[:, 1]])
    return loft(S)


def screen_shell(rows, th=.004, m=11):
    """Bulle transparente cintrée. rows : (avant, haut, demi-largeur)."""
    S = []
    for f, z, w in catmull(rows, 4): t = np.linspace(-1, 1, m); a = [(w * v, f - abs(v) ** 2.2 * w * .62, z - .012 * v * v) for v in t]; S.append(a + [(x * .97, y - th, zz - th * .4) for x, y, zz in a[::-1]])
    return loft(S)


def finish(b, D):
    X, F1, F0, Z0, Z1 = D['box']; V = np.concatenate([q[0] for q in b.raw]); print('avant', -V[:, 1].min(), F1, 'bas', V[:, 2].min(), Z0); k = [b.fit(0, .24, 1, X), b.fit(0, -.24, -1, -X), b.fit(1, D['wr'], 1, -F0), b.fit(2, .98, 1, Z1)]; print('ajustements', np.round(k, 2)); return b


def bike(kind):
    D = dict(SPECB[kind]); b = FBag()
    if kind == 'streetBike': sportbody(b, D); bars(b, D, mirror=(.312, .215, .06))
    if kind == 'courierBike':
        sportbody(b, D, naked=True); bars(b, D, mirror=(.33, .17, .03)); box = (0, -.80, 1.165)   # coffre de livraison isotherme
        b.add(rblock((.200, .215, .185), .038, 5), 'white', box); b.add(rbox((.203, .218, .0035), .001), 'dark', (0, -.80, 1.262)); [b.add(rbox((.006, .16, .006), .002), 'neon', (s * .1995, -.80, 1.225)) for s in (-1, 1)]; [b.add(prism(fillet([(-.10, -.06), (.10, -.06), (.10, .06), (-.10, .06)], .02, 4), .004, .0015), 'second' if s > 0 else 'second', (s * .1975, -.80, 1.13), RS) for s in (-1, 1)]
        b.add(prism(fillet([(-.13, -.05), (.13, -.05), (.13, .05), (-.13, .05)], .02, 4), .004, .0015), 'amber', (0, -1.0125, 1.12), RB); b.add(rbox((.030, .010, .022), .005), 'metal', (0, -1.014, 1.262)); [b.add(rbox((.018, .006, .035), .003), 'metal', (s * .13, -.586, 1.262)) for s in (-1, 1)]
        b.add(rbox((.15, .17, .008), .004), 'dark', (0, -.79, .972)); [b.add(tube([(s * .13, -.62, .965), (s * .14, -.95, .965), (s * .06, -.99, .965)], .009, 8, 4), 'metal') for s in (-1, 1)]; [b.add(tube([(s * .09, -.60 - i * .22, .86), (s * .12, -.62 - i * .22, .965)], .009, 8, 2), 'metal') for s in (-1, 1) for i in (0, 1)]
        for s in (-1, 1): b.add(tube([(s * .10, .30, .70), (s * .235, .26, .62), (s * .245, .20, .47), (s * .11, .14, .37)], .012, 10, 6), 'dark'); b.add(rod((s * .243, .245, .59), (s * .247, .21, .50), .018, 12), 'tyre'); b.add(rbox((.008, .11, .09), .006), 'trim', (s * .148, -.50, .66))
    if kind == 'policeBike':
        sportbody(b, D, tour=True); bars(b, D, mirror=(.345, .165, .08))
        for s in (-1, 1):   # sacoches rigides, gyrophares, arceaux
            b.add(rblock((.082, .205, .150), .045, 5), 'paint', (s * .232, -.72, .650)); b.add(rbox((.084, .207, .0035), .001), 'dark', (s * .232, -.72, .735)); b.add(rbox((.004, .17, .020), .002), 'white', (s * .312, -.72, .66)); b.add(rbox((.006, .035, .012), .003), 'metal', (s * .312, -.72, .742)); b.add(rbox((.05, .04, .02), .006), 'dark', (s * .135, -.70, .66))
            b.add(lathe([(.030, 0), (.034, .008), (.030, .016)], 18), 'dark', (s * .150, .545, .985)); b.add(lathe([(.028, .014), (.028, .042), (.020, .056), (1e-6, .060)], 18), 'blue', (s * .150, .545, .985)); b.add(rbox((.010, .022, .010), .003), 'blue', (s * .178, .47, .855)); b.add(tube([(s * .10, .33, .72), (s * .255, .29, .64), (s * .265, .22, .47), (s * .11, .16, .37)], .013, 10, 6), 'metal')
        b.add(rblock((.130, .090, .050), .028, 4), 'trim', (0, -.86, 1.005)); b.add(rod((.09, -.90, 1.03), (.09, -.90, 1.40), .006, 8, .004), 'dark'); b.add(lathe([(.012, 0), (.018, .010), (.018, .030), (.010, .042), (1e-6, .044)], 14), 'amber', (.09, -.90, 1.395)); b.add(rbox((.10, .010, .014), .004), 'blue', (0, -.952, 1.005))
    if kind == 'cruiserBike': cruiser(b, D)
    if kind == 'offroadBike': offroad(b, D)
    return finish(b, D)


def cylinder(b, c, tilt, x=0):
    """Cylindre à ailettes, culasse et cache-culbuteurs."""
    M = euler(tilt); at = lambda u, v, w: A3(c) + M @ A3([u, v, w]); b.add(rod(at(x, 0, 0), at(x, 0, .22), .056, 22), 'dark')
    for i in range(9): b.add(prism(fillet([(-.082, -.074), (.082, -.074), (.082, .074), (-.082, .074)], .026, 4), .0038, .0012), 'metal', at(x, 0, .035 + i * .0165), M)
    b.add(rbox((.080, .076, .024), .012), 'metal', at(x, 0, .205), M); b.add(blob((.074, .064, .030), 2, .5), 'metal', at(x, 0, .250), M); [b.add(disc(.007, .006, .0015, 6), 'dark', at(x + u, v, .282 if False else .272), M) for u in (-.045, .045) for v in (-.035, .035)]; [b.add(rod(at(x - .092, v, -.02), at(x - .080, v * .8, .22), .0085, 8), 'metal') for v in (-.022, .022)]


def cruiser(b, D):
    T = D['top']; pv = D['pivot'] = (-.32, .40); D.update(tube='metal', cal='metal'); D['peg'] = (-.16, .42); fork(b, D, upside=False); rearend(b, D, .026, 'dark'); wf, wr = D['wf'], D['wr']
    for s in (-1, 1):
        b.add(tube([(s * .03, T[0] - .07, T[1] - .13), (s * .085, .34, .62), (s * .11, .28, .36), (s * .12, .16, .315), (s * .12, -.20, .32), (s * .115, -.36, .42), (s * .10, -.42, .60)], .019, 10, 7), 'dark'); b.add(tube([(s * .03, T[0] - .07, T[1] - .10), (s * .05, .10, .80), (s * .09, -.28, .66), (s * .10, -.60, .69), (s * .09, -.86, .74)], .018, 10, 7), 'dark')
        spring(b, (s * .135, -.70, .42), (s * .125, -.56, .68), .028, .006, 8, 'metal')
    # bicylindre en V, carters, filtre, double échappement
    c = (0, -.02, .50); b.add(rblock((.085, .215, .115), .045, 5), 'metal', (0, -.03, .435)); cylinder(b, (0, .035, .50), -24); cylinder(b, (0, -.075, .50), 24)
    b.add(lathe([(.105, 0), (.105, .012), (.092, .030), (.040, .036), (1e-6, .038)], 32), 'metal', (-.080, .03, .43), euler(0, -90, 0)); b.add(lathe([(.120, 0), (.120, .018), (.106, .034), (.050, .040), (1e-6, .042)], 32), 'metal', (.078, -.07, .42), RX); [b.add(disc(.006, .005, .001, 6), 'dark', (.111, -.07 + math.cos(a) * .110, .42 + math.sin(a) * .110), RX) for a in np.arange(8) * math.pi / 4]
    b.add(disc(.085, .030, .010, 32), 'metal', (-.135, -.02, .70), RX); b.add(disc(.072, .034, .002, 32), 'dark', (-.135, -.02, .70), RX); [b.add(ring(.05 + i * .010, .002, 24, 5), 'metal', (-.170, -.02, .70), RX) for i in range(2)]; b.add(rod((-.03, -.02, .70), (-.12, -.02, .70), .030, 14), 'metal')
    silencer(b, [(-.05, .13, .70), (-.13, .22, .62), (-.17, .20, .45), (-.175, .05, .335), (-.18, -.30, .335)], .023, .040, .62); silencer(b, [(-.05, -.18, .69), (-.12, -.25, .62), (-.175, -.27, .50), (-.185, -.40, .44)], .023, .040, .52)
    chain(b, .118, (-.10, .41), .052, (-wr, D['rr']), .105, 'dark')
    b.add(spindle([(.36, 0, .885, .045, .035, 2.3), (.30, 0, .890, .100, .072, 2.4), (.16, 0, .885, .150, .098, 2.4), (.0, 0, .850, .135, .088, 2.3), (-.12, 0, .805, .080, .050, 2.3), (-.20, 0, .780, .035, .020, 2.2)], 28, n=5), 'paint'); b.add(sweep([(0, .33, .925), (0, .16, .978), (0, .0, .935), (0, -.10, .855)], flat(.045, .006), (0, 0, 1)), 'metal'); b.add(disc(.032, .010, .004, 24), 'metal', (.0, .17, .990))
    b.add(tube([(.137, .27, .905), (.156, .12, .885), (.120, -.06, .835)], .004, 6, 6), 'gold', sym=True)
    seat(b, [(-.10, .790, .075, .025), (-.18, .772, .125, .040), (-.34, .768, .165, .046), (-.47, .800, .150, .050), (-.52, .835, .125, .050)], 'tyre'); seat(b, [(-.54, .835, .100, .030), (-.62, .840, .112, .030), (-.78, .845, .090, .025), (-.84, .840, .055, .015)], 'tyre')
    fender(b, wf, D['rf'], D['rf'] + .026, .092, 38, 150, 'paint', .075, .006, .85); fender(b, -wr, D['rr'], D['rr'] + .034, .115, 40, 139, 'paint', .10, .006, .85); [b.add(sweep([(s * .118, -.60, .69), (s * .121, -.86, .75), (s * .112, -1.00, .69)], flat(.022, .008), (s, 0, 0)), 'metal') for s in (-1, 1)]
    for s in (-1, 1):   # sacoches souples sanglées
        b.add(rblock((.070, .185, .140), .050, 5), 'dark', (s * .225, -.80, .560)); b.add(rblock((.077, .191, .055), .040, 5), 'tyre', (s * .226, -.80, .665)); [b.add(sweep([(s * .230, -.80 + u, .725), (s * .298, -.80 + u, .690), (s * .302, -.80 + u, .60), (s * .298, -.80 + u, .52)], flat(.026, .005), (s, 0, .3)), 'dark') for u in (-.09, .09)]; [b.add(rbox((.004, .016, .014), .002), 'metal', (s * .305, -.80 + u, .585)) for u in (-.09, .09)]
    lamp_round(b, (0, T[0] + .175, T[1] - .11), .095); [lamp_round(b, (s * .175, T[0] + .135, T[1] - .16), .050) for s in (-1, 1)]; b.add(tube([(-.175, T[0] + .09, T[1] - .16), (0, T[0] + .05, T[1] - .15), (.175, T[0] + .09, T[1] - .16)], .010, 8, 5), 'metal')
    b.add(screen_shell([(T[0] + .135, 1.02, .150), (T[0] + .10, 1.18, .205), (T[0] + .05, 1.36, .205), (T[0] + .01, 1.475, .150)]), 'glass'); b.add(sweep([(-.19, T[0] - .005, 1.13), (0, T[0] + .128, 1.13), (.19, T[0] - .005, 1.13)], flat(.018, .006), (0, 1, 0)), 'metal'); [b.add(rod((s * .10, T[0] + .02, T[1] - .02), (s * .12, T[0] + .08, 1.20), .007, 8), 'metal') for s in (-1, 1)]
    bars(b, D, mirror=(.372, .115, -.02)); tailplate(b, -1.115, .66, .06, True, .10); b.add(tube([(.12, -.22, .35), (.16, -.30, .305), (.17, -.42, .29)], .010, 8, 4), 'metal')


def offroad(b, D):
    T = D['top']; pv = D['pivot'] = (-.26, .50); D['peg'] = (-.16, .43); D['cal'] = 'dark'; fork(b, D); rearend(b, D, .030, 'metal'); wf, wr = D['wf'], D['wr']
    for s in (-1, 1): b.add(tube([(s * .03, T[0] - .06, T[1] - .12), (s * .07, .26, .72), (s * .085, .20, .43), (s * .09, .02, .375), (s * .10, -.20, .40), (s * .10, -.27, .50), (s * .095, -.24, .72), (s * .05, T[0] - .12, T[1] - .13)], .017, 10, 7), 'second'); b.add(tube([(s * .09, -.24, .76), (s * .075, -.52, .87), (s * .05, -.80, .95)], .012, 8, 4), 'dark'); b.add(tube([(s * .09, -.25, .60), (s * .075, -.50, .78), (s * .05, -.74, .92)], .011, 8, 4), 'dark')
    spring(b, (0, -.22, .47), (0, -.27, .79), .036, .007, 7, 'amber')
    # monocylindre incliné, carters magnésium, refroidisseurs, échappement haut
    b.add(rblock((.092, .165, .105), .045, 5), 'metal', (0, -.03, .465)); cylinder(b, (0, .085, .52), -12); b.add(lathe([(.090, 0), (.090, .018), (.078, .032), (.030, .036), (1e-6, .037)], 28), 'gold', (-.088, -.06, .47), euler(0, -90, 0)); b.add(lathe([(.075, 0), (.075, .016), (.065, .028), (1e-6, .032)], 28), 'dark', (.088, .03, .46), RX); [b.add(disc(.005, .005, .001, 6), 'dark', (-.120, -.06 + math.cos(a) * .082, .47 + math.sin(a) * .082), RX) for a in np.arange(7) * math.pi * 2 / 7]
    silencer(b, [(-.02, .18, .70), (-.05, .25, .60), (-.115, .15, .56), (-.125, -.08, .66), (-.125, -.32, .76), (-.120, -.42, .81)], .020, .047, .38); chain(b, .108, (-.13, .48), .040, (-wr, D['rr']), .100)
    for s in (-1, 1):
        b.add(rbox((.016, .034, .095), .006), 'dark', (s * .118, .275, .77), euler(-14)); [b.add(rbox((.004, .036, .0025), .001), 'metal', (s * .134, .278 - (i * .015 - .08) * -.25 * -1, .77 + i * .015 - .08), euler(-14)) for i in range(11)]
    b.add(sweep([(0, .235, .60), (0, .20, .37), (0, .02, .310), (0, -.17, .345)], [(-.10, 0), (-.13, .04), (-.125, .044), (-.095, .006), (.095, .006), (.125, .044), (.13, .04), (.10, 0)][::-1], (0, 1, 1)), 'metal') if False else b.add(rbox((.105, .17, .007), .004), 'metal', (0, .02, .322)); [b.add(rbox((.10, .010, .004), .002), 'dark', (0, -.08 + i * .05, .313)) for i in range(5)]
    b.add(spindle([(.29, 0, .960, .055, .055, 2.6), (.20, 0, .955, .115, .075, 2.7), (.06, 0, .940, .120, .070, 2.7), (-.06, 0, .915, .085, .050, 2.6), (-.14, 0, .900, .055, .030, 2.5)], 24, n=5), 'paint'); b.add(disc(.034, .012, .004, 22), 'dark', (0, .15, 1.032), euler(5)); b.add(tube([(0, .15, 1.045), (0, .22, 1.09), (0, .30, 1.10)], .004, 6, 4), 'dark')
    pan(b, [(.42, .985), (.28, .960), (.05, .900), (-.10, .890)], [(.33, .760), (.25, .720), (.08, .770), (-.08, .840)], lambda u, v: .140 - .045 * u + .015 * v, .009, 'paint', 14, 8, .020); pan(b, [(.22, .775), (.10, .800), (-.06, .845)], [(.18, .700), (.08, .730), (-.05, .800)], lambda u, v: .118 - .012 * u, .008, 'second', 8, 5, .012)
    pan(b, [(-.20, .885), (-.42, .915), (-.66, .985)], [(-.22, .690), (-.40, .735), (-.62, .930)], lambda u, v: lerp(.115, .080, u), .008, 'second', 12, 7, .014)
    seat(b, [(.08, .992, .045, .022), (-.06, .982, .070, .032), (-.25, .966, .105, .038), (-.50, .984, .115, .036), (-.72, 1.008, .085, .024), (-.80, 1.012, .05, .012)], 'tyre')
    b.add(loft([[(s_ * w, f, z + dz) for s_, dz in ((-1, -.020), (-.72, 0), (0, .012), (.72, 0), (1, -.020), (.95, -.026), (.68, -.007), (0, .004), (-.68, -.007), (-.95, -.026))] for f, z, w in catmull([(.44, .905, .070), (.58, .935, .095), (.80, .950, .100), (1.0, .930, .080), (1.075, .915, .045)], 5)]), 'paint')   # garde-boue haut
    b.add(loft([[(s_ * w, f, z + dz) for s_, dz in ((-1, -.045), (-.8, 0), (0, .012), (.8, 0), (1, -.045), (.95, -.045), (.75, -.007), (0, .004), (-.75, -.007), (-.95, -.045))] for f, z, w in catmull([(-.62, .955, .085), (-.80, .985, .092), (-.96, .990, .080), (-1.05, .975, .055)], 5)]), 'paint')
    # plaque phare
    b.add(prism(fillet([(-.095, -.13), (.095, -.13), (.120, .06), (.075, .12), (-.075, .12), (-.120, .06)], .025, 4), .012, .005), 'white', (0, T[0] + .150, 1.045), euler(18) @ RF); b.add(prism(fillet([(-.068, -.055), (.068, -.055), (.085, .030), (-.085, .030)], .016, 4), .008, .002), 'dark', (0, T[0] + .168, 1.030), euler(18) @ RF); [b.merge(projector(.022), (u, T[0] + .182, 1.018), euler(18) @ RF) for u in (-.034, .034)]; b.add(sweep([(-.066, T[0] + .172, 1.050), (0, T[0] + .173, 1.050), (.066, T[0] + .172, 1.050)], flat(.007, .003), (0, 1, .3)), 'head')
    bars(b, D, high=.01, mirror=(.355, .145, .02), guards=True); tailplate(b, -.985, .945, .045, True, .12); b.add(tube([(.10, -.18, .42), (.14, -.24, .36), (.155, -.34, .30)], .009, 8, 4), 'metal')


def trike():
    """Trois-roues de service : berceau tubulaire, coque ouverte, caisson arrière, pare-brise."""
    b = FBag(); wf, r = .75, .29; D = dict(wf=wf, rf=r, rr=r, top=(.47, .98), ride=(.255, 1.0, .33, .8), cal='amber'); fork(b, D, upside=True); fender(b, wf, r, r + .034, .110, 40, 150, 'paint', .05, .006, .9)
    b.add(spindle([(.60, 0, .640, .060, .060, 2.6), (.54, 0, .640, .150, .120, 2.8), (.42, 0, .630, .215, .175, 3), (.32, 0, .580, .235, .200, 3.2), (.24, 0, .520, .230, .150, 3.4)], 28, n=5), 'paint')
    S = lambda f, w, z0, z1: (f, 0, (z0 + z1) / 2, w, (z1 - z0) / 2, 6); b.add(spindle([S(.32, .20, .33, .44), S(.22, .255, .29, .41), S(-.10, .275, .275, .40), S(-.34, .28, .28, .42)], 28, n=4), 'paint'); b.add(rbox((.225, .26, .006), .003), 'tyre', (0, -.03, .404)); [b.add(rbox((.215, .004, .003), .001), 'dark', (0, -.25 + i * .035, .411)) for i in range(14)]
    b.add(spindle([S(-.20, .19, .40, .66), S(-.26, .245, .38, .70), S(-.60, .29, .36, .80), S(-.88, .285, .38, .82), S(-.95, .25, .42, .80)], 30, n=4), 'paint'); seat(b, [(-.14, .715, .10, .025), (-.20, .735, .165, .045), (-.36, .730, .185, .050), (-.43, .745, .165, .040)])
    M = euler(-12); b.add(rblock((.165, .042, .185), .040, 5), 'tyre', (0, -.485, .925), M); [b.add(sweep([(-.14, -.4385 - i * .010, .85 + i * .055), (0, -.4335 - i * .010, .85 + i * .055), (.14, -.4385 - i * .010, .85 + i * .055)], flat(.004, .004), (0, 1, 0)), 'dark') for i in range(4)]; b.add(rblock((.095, .036, .055), .034, 4), 'tyre', (0, -.535, 1.155), M); [b.add(rod((s * .045, -.525, 1.08), (s * .045, -.535, 1.14), .007, 8), 'metal') for s in (-1, 1)]
    # caisson de service à volet
    c = (0, -.755, .985); b.add(rblock((.300, .215, .165), .045, 5), 'white', c); b.add(rbox((.303, .218, .003), .001), 'dark', (0, -.755, 1.085)); [b.add(rbox((.004, .17, .006), .002), 'neon', (s * .2995, -.755, 1.055)) for s in (-1, 1)]; b.add(prism(fillet([(-.21, -.10), (.21, -.10), (.21, .09), (-.21, .09)], .02, 4), .004, .0015), 'second', (0, -.969, .965), RB); [b.add(rbox((.19, .003, .003), .001), 'dark', (0, -.9745, .89 + i * .025)) for i in range(7)]; b.add(rbox((.035, .010, .014), .004), 'metal', (0, -.976, 1.075)); [b.add(prism(fillet([(-.10, -.05), (.10, -.05), (.10, .05), (-.10, .05)], .02, 4), .003, .001), 'amber', (s * .2985, -.755, .96), RS) for s in (-1, 1)]
    for s in (-1, 1):
        b.add(rod((s * .24, -.89, 1.14), (s * .24, -.90, 1.52), .0055, 8, .0035), 'dark'); b.add(lathe([(.012, 0), (.016, .02), (.010, .05), (.006, .06)], 12), 'metal', (s * .24, -.89, 1.13)); b.add(tube([(s * .26, -.55, 1.15), (s * .27, -.57, 1.175), (s * .27, -.93, 1.175), (s * .26, -.95, 1.15)], .008, 8, 3), 'metal')
        fender(b, -.75, r, r + .035, .0, 0, 1, 'trim') if False else None
        # ailes arrière, triangles, amortisseurs, moyeux-moteurs
        S_ = FBag(); fender(S_, -.75, r, r + .038, .118, 28, 138, 'paint', .05, .006, .92); b.merge(rebase(S_), (s * .408, 0, 0)); b.add(rbox((.055, .13, .016), .006), 'trim', (s * .275, -.72, r + .30)); b.add(rbox((.05, .20, .012), .005), 'trim', (s * .265, -.75, r + .325)) if False else None
        [b.add(rod((s * .16, -.75 + e, .33), (s * .33, -.75, .29), .013, 10), 'metal') for e in (-.14, .14)]; [b.add(rod((s * .18, -.75 + e, .47), (s * .32, -.75, .37), .011, 10), 'metal') for e in (-.10, .10)]; spring(b, (s * .30, -.66, .33), (s * .20, -.62, .62), .030, .006, 6, 'amber'); b.add(disc(.075, .035, .008, 24), 'dark', (s * .325, -.75, r), RX)
        b.add(tube([(s * .215, .40, .72), (s * .262, .28, .50), (s * .285, .10, .42), (s * .285, -.22, .43), (s * .26, -.30, .60)], .016, 10, 7), 'dark'); b.add(rbox((.05, .010, .035), .006), 'dark', (s * .20, -.955, .60)); [b.add(rbox((.019, .005, .026), .003), sl, (s * (.18 + i * .042), -.966, .60)) for i, sl in enumerate(('tail', 'amber'))]
        lamp_round(b, (s * .150, .600, .665), .055)
        x, z, f = .255, 1.0, .33
    b.merge(plate(.11, .05), (0, -.962, .50), RB); b.add(rbox((.235, .025, .035), .010), 'trim', (0, -.94, .43)); b.add(rbox((.16, .010, .012), .004), 'neon', (0, .585, .735)) if False else None
    # pare-brise à arceau, essuie-glace, guidon
    b.add(screen_shell([(.545, .76, .185), (.52, .95, .235), (.45, 1.17, .250), (.36, 1.33, .215)], .005, 13), 'glass'); H = catmull([(.215, .36, .72), (.245, .37, .95), (.250, .31, 1.17), (.215, .25, 1.335), (.10, .32, 1.375), (0, .345, 1.38)], 6); b.add(tube(np.concatenate([H, H[::-1][1:] * [-1, 1, 1]]), .012, 10), 'dark'); b.add(tube([(.03, .555, .775), (.06, .535, .93), (.09, .50, 1.05)], .005, 6, 4), 'dark')
    bars(b, D, mirror=(.375, .10, .02)); b.add(rbox((.045, .03, .03), .008), 'dark', (0, .30, 1.38)); b.add(rbox((.036, .024, .012), .004), 'amber', (0, .30, 1.415))
    b.add(rbox((.20, .30, .02), .008), 'dark', (0, -.02, .262)); X, F1, F0, Z0, Z1 = .4347, .9228, -.9851, .2483, 1.530; k = [b.fit(2, .98, 1, Z1)]; print('ajustements', np.round(k, 2)); return b


def rebase(b):
    """Remet un sous-panier dans le repère d'écriture avant fusion."""
    q = FBag(); q.raw = [(V * [1, -1, 1], F[:, ::-1], s, a) for V, F, s, a in b.raw]; return q


def wheelbike():
    """Roue de moto : pneu à dessin directionnel, bâtons forgés en Y, deux disques, pignon."""
    r, w = .34, .075; b = Bag(); rim = .725 * r; ROT = W.ROT; prof = []
    n = 60; m = 17; a = np.linspace(-1, 1, m); V = []
    for i in range(n * 2):
        t = i * math.pi / n
        for j, u in enumerate(a):
            ang = u * 1.42; z = math.sin(ang) * w; rr = r - w * .82 * (1 - math.cos(ang)); g = 0; h = (i * 1.0 / 2 + abs(u) * 5.0) % 5
            if .16 < abs(u) < .86 and h < .95: g = .0055
            rr -= g; V.append((math.cos(t) * rr, math.sin(t) * rr, z))
        V += [(math.cos(t) * rim * 1.04, math.sin(t) * rim * 1.04, w * .80), (math.cos(t) * rim * 1.04, math.sin(t) * rim * 1.04, -w * .80)]
    b.add((np.array(V), grid_faces(n * 2, m + 2, True, True)), 'tyre', R=ROT, angle=34)
    b.add(lathe([(rim * .97, -w * .74), (rim * 1.05, -w * .82), (rim * 1.07, -w * .78), (rim * 1.07, w * .78), (rim * 1.05, w * .82), (rim * .97, w * .74), (rim * .90, w * .45), (rim * .88, 0), (rim * .90, -w * .45)], 64, closed=True), 'rim', R=ROT)
    for s in (-1, 1): b.add(ring(rim * 1.035, .0022, 60, 5), 'neon' if s > 0 else 'amber', (s * w * .835, 0, 0), ROT)
    for i in range(5):
        for s in (-1, 1): W.spoke(b, [(.15 * r, .013, .036 * r, .026, 0), (.32 * r, .012, .034 * r, .024, s * .012 * r), (.50 * r, .011, .026 * r, .022, s * .060 * r), (.66 * r, .012, .030 * r, .024, s * .125 * r)], 5, phase=0) if i == 0 else None
    b.add(lathe([(.115 * r, -w * .72), (.150 * r, -w * .5), (.165 * r, -.02), (.165 * r, .02), (.150 * r, w * .5), (.115 * r, w * .72)], 30), 'rim', R=ROT); b.add(rod((-w * .80, 0, 0), (w * .80, 0, 0), .045 * r, 14), 'metal')
    for s in (-1, 1):   # disques pétale percés et leur araignée
        t = np.arange(96) * 2 * math.pi / 96; o = .515 * r + .012 * r * np.cos(t * 12); q = np.array([[(math.cos(a_) * R, math.sin(a_) * R, z) for R, z in ((.375 * r, -.002), (O - .0008, -.002), (O, 0), (O - .0008, .002), (.375 * r, .002))] for a_, O in zip(t, o)]).reshape(-1, 3); b.add((q, grid_faces(96, 5, True, True)), 'metal', (s * w * .745, 0, 0), ROT)
        for i in range(24): a_ = i * math.pi / 12; R = (.41 + .035 * (i % 3)) * r; b.add(disc(.009 * r, .0024, .0002, 7), 'dark', (s * w * .745, math.cos(a_) * R, math.sin(a_) * R), ROT)
        for i in range(6): a_ = i * math.pi / 3; e = np.stack([[0, math.cos(a_), math.sin(a_)], [0, -math.sin(a_), math.cos(a_)], [1, 0, 0]], 1); b.add(prism(fillet([(.11 * r, -.035 * r), (.39 * r, -.020 * r), (.39 * r, .020 * r), (.11 * r, .035 * r)], .008 * r, 2), .0022, .0006), 'trim', (s * w * .72, 0, 0), e); b.add(disc(.017 * r, .0045, .001, 10), 'gold', (s * w * .745, math.cos(a_) * .385 * r, math.sin(a_) * .385 * r), ROT)
        b.add(disc(.095 * r, .004, .0015, 22), 'dark', (s * w * .76, 0, 0), ROT)
    b.add(rod((w * .1, 0, rim * .89), (w * .35, 0, rim * .80), .004, 8), 'metal'); V = np.concatenate([q[0] for q in b.raw]); k = np.abs(V).max(0); b.transform(lambda P: P / [k[0] / .83, r, r]); return b


BIKES = {k: (lambda k=k: bike(k)) for k in SPECB}; BIKES['trike'] = trike
