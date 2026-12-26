"""Massilia v0.79 : aéronefs urbains à rotors carénés. Coque tendue, verrière affleurante, carénages, train, gouvernes."""
from vehicles_styles import *


def airshape(F, B, H, g, W, Z, belt, xk=.66, drop=.10, sill=(.22, .24), front=None, rear=None, crease=None, sec=None, bt=.10, lean=0.):
    """W : (avant, largeur) ; Z : (avant, hauteur) ; belt : (avant, ceinture)."""
    L = F - B; fs = [F - .16] + [F - L * t for t in (.09, .17, .26, .35, .44, .53, .62, .71, .80, .88)] + [B + .24, B + .11]; ip = lambda T, f: np.interp(f, *A3(sorted(T)).T); r = []
    for f in fs:
        w, z, b = ip(W, f), ip(Z, f), ip(belt, f); d = min(drop, (z - b) * .42); r.append((f, f + lean * 0, z, z - d, w * xk, b, w * .975, w))
    fr = dict(A=F, bow=.30, prow=ip(belt, F) - .02, up=.10, low=.12, edge=.05); fr.update(front or {}); rr = dict(A=B, bow=.16, prow=ip(belt, B), up=.05, low=.12, edge=.04); rr.update(rear or {}); cr = dict(belt=.55, top=.35, sill=.35, front=.2, rear=.45, hood=.2, deck=.4); cr.update(crease or {})
    return dict(rows=r, front=fr, rear=rr, sill=(g + sill[0], g, g + sill[1]), bowtop=bt, crease=cr, sec=sec or [(0, .72), (.12, .86), (.36, .965), (.62, 1.0), (.86, .992)], bulge=.02)


A_ = dict(   # demi-largeur, (arrière, avant, bas, haut de coque), hors tout x, rotors (x, z, [avant…], rayon, extérieur du carénage)
    airTaxi=((.66), (-2.40, 2.457, .27, 1.285), 1.465, (.91, .75, (1.212, -1.358), .39, .555)), airSedan=((.70), (-2.58, 2.633, .25, 1.17), 1.515, (.96, .75, (1.30, -1.456), .39, .555)),
    airVan=((.90), (-2.92, 2.992, .26, 1.47), 1.659, (1.11, .75, (1.475, -1.652), .39, .549)), airBus=((.76), (-4.58, 4.626, .34, 1.90), 2.237, (1.424, 1.08, (2.852, 0, -2.852), .65, .813)), policeVTOL=((.78), (-3.10, 3.218, .27, 1.36), 1.873, (1.161, .75, (1.587, -1.778), .55, .712)))


def aero(n=22, t=.16):
    """Profil d'aile unité (corde de 0 à 1 vers l'arrière), épaisseur relative t."""
    u = (1 - np.cos(np.linspace(0, math.pi, n // 2 + 1))) / 2; y = 5 * t * (.2969 * np.sqrt(u) - .126 * u - .3516 * u ** 2 + .2843 * u ** 3 - .1036 * u ** 4); return np.concatenate([np.c_[u, y], np.c_[u, -y][-2:0:-1]])


def wing(b, stations, slot='paint', flap=.28, tab='second', t=.13, sym=True, lift=(0, 0, 1)):
    """Voilure. stations : (x, avant, z, corde). Gouverne articulée séparée par une fente."""
    q = aero(24, t); S = A3(stations); up = A3(lift)
    def body(a, c, k=1.):
        m = (q[:, 0] >= a) & (q[:, 0] <= c); u = np.clip(q[:, 0], a, c); y = np.interp(u, np.linspace(0, 1, 60), 5 * t * (.2969 * np.sqrt(np.linspace(0, 1, 60)) - .126 * np.linspace(0, 1, 60) - .3516 * np.linspace(0, 1, 60) ** 2 + .2843 * np.linspace(0, 1, 60) ** 3 - .1036 * np.linspace(0, 1, 60) ** 4)); s = np.where(np.arange(len(q)) <= 12, 1, -1); return np.c_[u, y * s]
    for a, c, sl in ((0, 1 - flap, slot), (1 - flap + .012, 1, tab)):
        P = body(a, c); R = catmull(S, 4); secs = [np.array([(x, -f + u * ch, z) + up * (y * ch) for u, y in P]) for x, f, z, ch in R]; b.add(loft(secs), sl, sym=sym, angle=50)
    e = S[-1]; b.add(loft([[(e[0] + d, -e[1] + u * e[3], e[2]) + up * y * e[3] * k for u, y in q] for d, k in ((-.002, 1.10), (.012, 1.05), (.020, .5))]), 'trim', sym=sym)


def ductset(c, slot='second', glow='neon', arms=5):
    """Carénages : lèvre d'admission, chemise, redresseurs, moyeu moteur, mât profilé, feux."""
    hw, box, xm, (x, z, fs, r, ro) = A_[c.kind]; b = c.bag; k = r / .39; ri = r + .020 * k; w = ro - ri; h = .115 * k
    P = [(ri + .006, -h * .86), (ri, -h * .55), (ri, h * .30), (ri + w * .07, h * .72), (ri + w * .24, h * .98), (ri + w * .46, h), (ri + w * .72, h * .74), (ri + w * .93, h * .34), (ro, -h * .05), (ri + w * .97, -h * .36), (ri + w * .78, -h * .70), (ri + w * .45, -h * .95), (ri + w * .16, -h)]
    n = 72
    for i, f in enumerate(fs):
        q = Bag(); q.add(lathe(P[1:9][::1] if False else P[2:9], n), slot); q.add(lathe([P[8], P[9], P[10]], n), 'paint'); q.add(lathe([P[10], P[11], P[12], P[0], P[1], P[2]], n), 'trim')
        q.add(lathe([(ro - .001, -h * .10), (ro + .0025, -h * .08), (ro + .0025, h * .01), (ro - .001, h * .03)], n), 'dark'); q.add(ring(ri - .001, .0035 * k, n, 6), glow, (0, 0, h * .30)); q.add(ring(ri + w * .47, .0022, n, 5), 'dark', (0, 0, h * 1.0))
        for a in np.arange(12) * math.pi / 6 + .26: q.add(cap(.007 * k, .004, .001, 6), 'metal', (math.cos(a) * (ri + w * .62), math.sin(a) * (ri + w * .62), h * .865), frame((math.cos(a) * .55, math.sin(a) * .55, 1)))
        for a in np.arange(6) * math.pi / 3 + .52: q.add(rbox((w * .17, .0016, .003), .0008), 'dark', (math.cos(a) * (ri + w * .42), math.sin(a) * (ri + w * .42), h * .985), euler(0, 0, math.degrees(a)))
        for a in np.arange(arms) * 2 * math.pi / arms + .3:   # redresseurs sous l'hélice
            u = A3([math.cos(a), math.sin(a), 0]); v = A3([-u[1], u[0], 0]); pr = aero(12, .26); q.add(loft([[u * R + v * (y * ch) + A3([0, 0, -h * .50 - uu * ch]) for uu, y in pr] for R, ch in ((.05 * k, .085 * k), (ri * .6, .065 * k), (ri + .012, .080 * k))]), 'trim')
        q.add(lathe([(1e-6, -h * 1.35), (.030 * k, -h * 1.30), (.058 * k, -h * 1.05), (.070 * k, -h * .6), (.066 * k, -.034 * k), (1e-6, -.034 * k)], 26), 'dark'); [q.add(lathe([(.071 * k, zz), (.074 * k, zz + .003), (.071 * k, zz + .006)], 26), 'metal', (0, 0, 0)) for zz in (-h * .75, -h * .58)]
        b.merge(q, (x, -f, z), sym=True)
        # mât d'emplanture : raccord épais entre coque et carénage, biellette, ligne électrique
        xi = max(.10, c.xat(8, f) - .10); xo = x - ri - .004; xo = max(xo, xi + .05); pr = oval(26, 2.3); [b.add(loft([np.c_[np.full(26, X), -f + pr[:, 0] * L, z - .01 + pr[:, 1] * T] for X, L, T in ((xi, .44 * k, h * 1.05), (lerp(xi, xo, .6), .37 * k, h * .92), (xo - .01, .31 * k, h * .76))]), 'paint', sym=True)]
        lx = x + ro * math.cos(.0); a = .55 if i == 0 else -.55; p = A3([x + math.cos(a) * ro * .995, -f - math.sin(a) * ro * .995, z + h * .02]); b.add(blob((.018, .040, .016), 1), 'tail' if i else 'white', p, euler(0, 0, -math.degrees(a)), sym=True)


def skids(c, x, f0, f1, zt, z0=.018, r=.026, slot='trim'):
    """Patins : sabots, traverses cintrées, colliers, marchepied."""
    b = c.bag
    for s in (-1, 1):
        b.add(tube([(s * x, -f0 + .02, z0 + r), (s * x, -f1 + .30, z0 + r), (s * x, -f1 + .10, z0 + r + .02), (s * x, -f1, z0 + r + .11)], r, 12, 6), 'metal'); b.add(rod((s * x, -f1, z0 + r + .11), (s * x, -f1 - .012, z0 + r + .125), r * 1.1, 12), 'dark'); b.add(rbox((r * .8, (f1 - f0) * .30, .006), .002), 'dark', (s * x, -(f0 + f1) / 2, z0 + .004)); b.add(rbox((.055, .16, .008), .004), slot, (s * (x - .01), -(f0 + f1) / 2 - .05, z0 + r * 2 + .06)); [b.add(rbox((.010, .010, .035), .003), 'dark', (s * (x - .01), -(f0 + f1) / 2 - .05 + e * .12, z0 + r * 2 + .025)) for e in (-1, 1)]
    for t in (.24, .74):
        f = lerp(f0, f1, t); P = catmull([(-x, -f, z0 + r), (-x * .88, -f, lerp(z0, zt, .62)), (-x * .45, -f, zt), (x * .45, -f, zt), (x * .88, -f, lerp(z0, zt, .62)), (x, -f, z0 + r)], 6); b.add(sweep(P, [(np.cos(a) * .034, np.sin(a) * .016) for a in np.arange(12) * math.pi / 6], (0, 0, 1) if False else np.array([(p[0] * .8, 0, 1.) for p in P])), slot); [b.add(disc(r * 1.35, .045, .008, 14), 'dark', (s * x, -f, z0 + r), euler(90)) for s in (-1, 1)]


def leg(c, x, f, zt, z0=.0, wheel_=False):
    """Atterrisseur : amortisseur oléo, contre-fiche, trappe et patin articulé."""
    b = c.bag
    for s in (-1, 1) if x else (1,):
        a, e = A3([s * x * .82, -f, zt + .06]), A3([s * x, -f, z0 + (.085 if wheel_ else .035)]); b.add(rod(a, lerp(a, e, .62), .032, 16), 'trim'); b.add(rod(lerp(a, e, .55), e, .020, 14), 'metal'); b.add(rod(lerp(a, e, .60), lerp(a, e, .66), .038, 16), 'dark'); b.add(rod(lerp(a, e, .5), (s * x * .6, -f + .22, zt + .04), .014, 10), 'metal'); b.add(tube([lerp(a, e, .3) + [0, -.045, 0], lerp(a, e, .6) + [0, -.065, 0], lerp(a, e, .95) + [0, -.03, 0]], .006, 6, 4), 'dark')
        if wheel_: [(b.add(lathe([(.045, -.022), (.078, -.024), (.085, -.014), (.085, .014), (.078, .024), (.045, .022)], 28), 'tyre', e + [d * .045, 0, 0], euler(0, 90)), b.add(disc(.045, .020, .004, 20), 'metal', e + [d * .045, 0, 0], euler(0, 90)), b.add(disc(.018, .025, .003, 6), 'dark', e + [d * .045, 0, 0], euler(0, 90))) for d in (-1, 1)]; b.add(rod(e - [.06, 0, 0], e + [.06, 0, 0], .012, 8), 'metal')
        else: b.add(lathe([(.075, -.034), (.085, -.026), (.080, -.012), (.045, .004), (1e-6, .010)], 26), 'dark', e); b.add(ring(.066, .005, 26, 6), 'metal', e + [0, 0, -.008]); b.add(blob((.026, .026, .022), 1), 'metal', e + [0, 0, .008])
        b.add(prism(fillet([(-.15, 0), (.15, 0), (.11, .14), (-.11, .14)], .02, 3), .005, .002), 'paint', (s * (x * .82 + .055 * (1 if x else 0)), -f + (.0 if x else .06), zt - .055), SIDE_ if x else euler(90) @ np.eye(3))


SIDE_ = np.stack([[0, 1, 0], [0, 0, 1], [1, 0, 0]], 1).astype('f8')


def hull(kind, shape, crest, k=.014, belly=.10):
    hw, box, xm, fans = A_[kind]; s = dict(mx=xm, box=(hw, *box), hw=hw, wr=.3, ww=.2, wx=hw, wheels=[]); d = airshape(box[1], box[0], box[3], box[2], **shape); c = Car(s, d); c.kind = kind; c.arches(); a = A3(sorted(crest)); cr = lambda f: np.interp(f, a[:, 0], a[:, 1]); c.skin.cut(lambda P: P[:, 2] - cr(-P[:, 1]))
    def fn(P, N):
        o = np.zeros_like(P); dd = P[:, 2] - cr(-P[:, 1]); side = smooth(.30, .55, N[:, 0]); o[:, 0] += side * (k * np.exp(-np.abs(dd) / .05) - .018 * np.exp(-((dd + .16) / .09) ** 2)); return o
    c.settle(fn, .30); c.crest = cr; return c


def canopy(c, cow, hdr, f0, cuts, top=.05, pil=.045, bow=.14):
    c.dlo(f0, cow - .20, cuts, top=top, low=.020, r=(.06, .05), pil=.05); screen(c, cow, hdr, bow=bow, pil=pil)


def airnose(c, kind, zl):
    """Face avant : signature lumineuse, prise d'air, capteurs."""
    xm = c.xat(8, c.A - .30); f = lambda *p: np.array([(u * xm, z) for u, z in p])
    if kind == 'lame':
        q = f((.34, zl), (1.02, zl + .055), (1.10, zl + .10), (.40, zl + .040)); c.lamp(fillet(q, .008, 3), [(*p, .021) for p in f((.62, zl + .036), (.78, zl + .052))], [curve(f((.38, zl + .032), (.74, zl + .072), (1.06, zl + .094)))], .035, shelf=0, w=.009); c.bar(f((0, zl + .02), (.36, zl + .022)), .009, 'neon')
    elif kind == 'anneaux':
        for u in (.42, .74): c.cf.put(c.bag, projector(.040), u * xm, zl, None, .004, sym=True); c.cf.put(c.bag, ring(.058, .0045, 30, 6), u * xm, zl, 'head', .006, sym=True)
        c.bar(curve(f((0, zl + .07), (.6, zl + .085), (1.05, zl + .11))), .010, 'head')
    else:
        q = f((0, zl - .02), (.98, zl + .02), (1.04, zl + .085), (0, zl + .055)); q[0, 0] = q[-1, 0] = -.2; c.panel(c.in_front(fillet(q, [0, .02, .02, 0], 3)), 'trim', -.004); c.bar(curve(f((0, zl + .018), (.5, zl + .032), (.98, zl + .058))), .013, 'head', lift=-.003); [c.cf.put(c.bag, projector(.017), u * xm, zl + .028 * u, None, .0, sym=True) for u in (.55, .70)] if False else None
    a = f((0, zl - .20), (.50, zl - .19), (.62, zl - .10), (0, zl - .11)); a[0, 0] = a[-1, 0] = -.2; c.intake(fillet(a, [0, .02, .02, 0], 3), .06, 'nid' if kind == 'anneaux' else 'lames', .030 if kind != 'anneaux' else .045)
    for u, z in ((.80, zl - .12), (.28, zl - .045)): c.cf.put(c.bag, puck(.013), u * xm, z, None, .0, sym=True)


def airtail(c, zt, kind='bandeau', exhaust=True):
    xm = abs(c.xat(8, c.B + .28)); f = lambda *p: np.array([(u * xm, z) for u, z in p])
    c.bar(curve(f((0, zt), (.6, zt + .004), (1.0, zt + .030))), .016, 'tail', 'rear', .0); c.bar(f((.62, zt - .040), (.95, zt - .018)), .010, 'amber', 'rear', .0)
    if exhaust:
        a = f((0, zt - .22), (.62, zt - .21), (.74, zt - .08), (0, zt - .07)); a[0, 0] = a[-1, 0] = -.2; c.intake(fillet(a, [0, .03, .03, 0], 4), .11, 'lames', .036, end='rear', lift=-.03); c.bar(f((0, zt - .235), (.60, zt - .228)), .007, 'neon', 'rear', .0)
    c.cr.put(c.bag, plate(.13, .045), 0, zt + .085 if zt + .14 < c.L[-1, 15][2] - .03 else zt - .285, None, .002)


def details(c, hatches=(), vents=(), ant=None):
    for f, x, a, l in hatches: c.skin.groove(c.in_top(fillet([(x - a, f - l), (x + a, f - l), (x + a, f + l), (x - a, f + l)], .02, 3), c.g + .2), .0022, .010, .003)
    for f, x, a, l in vents:
        c.pocket(c.in_top(fillet([(x - a, f - l), (x + a, f - l), (x + a, f + l), (x - a, f + l)], .02, 3), c.g + .2), .025, (0, 0, 1)); n = max(3, int(l * 2 / .035)); [c.ct.strip(c.bag, [(x - a, f - l + (i + .5) * 2 * l / n), (x + a, f - l + (i + .5) * 2 * l / n)], .013, .006, 'trim', -.006, .1, sym=True) for i in range(n)]
    if ant is not None: c.ct.put(c.bag, shark(1.), .0, ant, None, .0, up=(0, 1, 0)); c.ct.put(c.bag, lidar(.75), 0, ant + .30, None, .010)
    # ventre : quille technique, trappes, phare d'atterrissage
    b = c.bag; z = c.g; L = (c.A - c.B) * .28; b.add(rbox((c.hw * .46, L, .022), .010), 'trim', (0, 0, z)); [b.add(rbox((c.hw * .42, .012, .006), .002), 'metal', (0, t * L, z - .024)) for t in np.linspace(-.8, .8, 6)]; b.add(rbox((.05, .05, .02), .008), 'dark', (0, -L * 1.05, z)); b.merge(projector(.034), (0, -L * 1.06, z - .018), euler(155))


def pitot(c, f, x):
    p, n = c.ct.at(x, f); c.bag.add(tube([p, p + [0, -.03, .05], p + [0, -.10, .055]], .005, 8, 4), 'metal', sym=True)


def airtaxi():
    c = hull('airTaxi', dict(W=[(2.457, .42), (2.1, .54), (1.65, .66), (1.212, .74), (.7, .92), (.15, 1.0), (-.4, .98), (-.9, .84), (-1.358, .68), (-1.9, .58), (-2.4, .46)], Z=[(2.457, .70), (2.1, .80), (1.7, .92), (1.2, 1.10), (.7, 1.235), (.1, 1.285), (-.5, 1.27), (-1.1, 1.17), (-1.7, 1.02), (-2.4, .92)], belt=[(2.457, .58), (1.6, .68), (.5, .74), (-1., .80), (-2.4, .80)]), [(-2.4, .70), (0, .60), (2.4, .50)])
    canopy(c, 1.90, .42, -1.42, [(.30, .10), (-.62, .10)]); doors(c, [1.18, .32, -.62], zb=.40, lean=.06, r=.06); c.handle(.42, .69, .06); c.handle(-.52, .72, .06); airnose(c, 'bande', .52); airtail(c, .72); ductset(c); details(c, [(-1.72, .0, .22, .16)], [(-1.35, .20, .09, .14)], -.55)
    b = c.bag; z = c.ct.at(0, .05)[0][2]; b.add(rbox((.25, .075, .012), .006), 'dark', (0, -.02, z + .012)); b.add(rblock((.225, .055, .036), .020, 4), 'neon', (0, -.02, z + .055)); [b.add(rbox((.006, .057, .038), .002), 'dark', (x, -.02, z + .055)) for x in (-.13, 0, .13)]; c.panel(c.in_side([(-1.0, .515), (1.1, .490), (1.1, .525), (-1.0, .550)]), 'second', .001)
    wing(b, [(.20, -1.98, .88, .40), (.52, -2.10, .985, .30), (.80, -2.20, 1.10, .20)], 'paint', lift=(-.35, 0, .94)); skids(c, .60, -1.10, 1.15, .27); return c


def airsedan():
    c = hull('airSedan', dict(W=[(2.633, .36), (2.25, .52), (1.75, .64), (1.30, .70), (.75, .90), (.15, 1.0), (-.45, .97), (-1.0, .80), (-1.456, .68), (-2.0, .62), (-2.58, .50)], Z=[(2.633, .60), (2.2, .70), (1.75, .79), (1.2, .95), (.7, 1.10), (.05, 1.17), (-.55, 1.15), (-1.2, 1.03), (-1.8, .90), (-2.58, .82)], belt=[(2.633, .50), (1.6, .61), (.5, .68), (-1., .73), (-2.58, .72)], xk=.62, drop=.09, crease=dict(belt=.75)), [(-2.58, .64), (0, .54), (2.6, .43)], .018)
    canopy(c, 1.86, -.85, -1.30, [(-.05, .14)], top=.045, bow=.16); doors(c, [1.10, -.05], zb=.36, lean=.08, r=.07); c.handle(.06, .615, .06); airnose(c, 'bande', .44); airtail(c, .655); ductset(c, 'trim'); details(c, [(-1.95, .0, .28, .18)], [(-1.42, .22, .08, .16)])
    b = c.bag; wing(b, [(0, -1.75, .84, .62), (0, -1.98, 1.05, .42), (0, -2.12, 1.262, .27)], 'second', lift=(1, 0, 0), t=.09, sym=False) if False else fin(b, [(-1.72, .84, .62), (-1.95, 1.05, .43), (-2.10, 1.262, .28)], 'second'); wing(b, [(.24, -2.02, .78, .36), (.58, -2.14, .80, .27), (.86, -2.24, .845, .17)], 'paint')
    leg(c, .46, .82, .30); leg(c, .46, -.86, .30); c.bag.add(lidar(.6).arrays()[0:0] if False else rbox((.03, .05, .012), .005), 'dark', (0, -1.98, .765)); return c


def fin(b, st, slot='second', t=.10, x=0., cant=0.):
    """Dérive et gouverne de direction. st : (avant, z, corde)."""
    q = aero(24, t); S = catmull(st, 5); m = 1 - .30
    for a, c_, sl in ((0, m, slot), (m + .012, 1, 'paint' if slot != 'paint' else 'second')):
        u = np.clip(q[:, 0], a, c_); g = np.linspace(0, 1, 80); y = np.interp(u, g, 5 * t * (.2969 * np.sqrt(g) - .126 * g - .3516 * g ** 2 + .2843 * g ** 3 - .1036 * g ** 4)) * np.where(np.arange(len(q)) <= 12, 1, -1); b.add(loft([np.c_[x + cant * (z - st[0][1]) + y * ch, -f + u * ch, np.full(len(u), z)] for f, z, ch in S]), sl, angle=50)
    f, z, ch = st[-1]; b.add(rbox((.010, ch * .42, .008), .003), 'dark', (x + cant * (z - st[0][1]), -f + ch * .48, z + .002)); b.add(blob((.011, .025, .011), 1), 'tail', (x + cant * (z - st[0][1]), -f + ch * .9, z + .004))


def airvan():
    c = hull('airVan', dict(W=[(2.992, .46), (2.5, .62), (2.05, .68), (1.475, .68), (.95, .80), (.35, 1.0), (-.5, 1.0), (-1.10, .80), (-1.652, .68), (-2.25, .68), (-2.92, .60)], Z=[(2.992, .74), (2.6, .86), (2.15, 1.04), (1.6, 1.28), (1.1, 1.42), (.3, 1.47), (-1.0, 1.46), (-1.9, 1.40), (-2.5, 1.28), (-2.92, 1.18)], belt=[(2.992, .60), (2.2, .70), (1., .82), (-1., .86), (-2.92, .88)], xk=.72, drop=.12, crease=dict(belt=.4, top=.45)), [(-2.92, .74), (0, .62), (2.9, .50)])
    canopy(c, 2.42, 1.10, -2.10, [(.86, .06), (-.30, .0), (-1.28, .0)], top=.075); d = fillet([(-.62, .38), (.80, .38), (.76, 3), (-.62, 3)], [.08, .08, 0, 0], 5); slab(c, d); c.handle(.62, .80, .06); c.cs.strip(c.bag, [(-1.40, .84), (-.66, .84)], .022, .010, 'metal', .0, .12, sym=True)
    airnose(c, 'anneaux', .55); airtail(c, .80); ductset(c, 'second'); details(c, [(.2, .0, .30, .34)], [(-1.55, .26, .12, .20), (-2.05, .26, .12, .16)], -.45); c.skin.groove(c.in_rear(fillet([(-.42, .60), (.42, .60), (.38, 1.10), (-.38, 1.10)], .05, 4)), .0025, .010, .003) if False else None
    b = c.bag; wing(b, [(.34, -2.30, 1.06, .50), (.80, -2.42, 1.08, .36), (1.12, -2.50, 1.11, .26)], 'paint'); [fin(b, [(-2.44, 1.10, .36), (-2.58, 1.28, .27), (-2.66, 1.44, .18)], 'second', x=s * 1.10, cant=0) for s in (-1, 1)]; skids(c, .78, -1.45, 1.50, .27, r=.030); return c


def airbus():
    c = hull('airBus', dict(W=[(4.626, .50), (4.1, .70), (3.5, .86), (2.9, .90), (1.45, 1.0), (0, .92), (-1.45, 1.0), (-2.9, .90), (-3.7, .86), (-4.58, .62)], Z=[(4.626, .98), (4.2, 1.16), (3.7, 1.46), (3.1, 1.74), (2.5, 1.86), (1., 1.90), (-1.5, 1.90), (-3., 1.86), (-3.9, 1.68), (-4.58, 1.50)], belt=[(4.626, .82), (3.6, 1.02), (2., 1.18), (-2, 1.20), (-4.58, 1.16)], xk=.76, drop=.14, sill=(.30, .36), crease=dict(belt=.3, top=.5)), [(-4.58, 1.0), (0, .92), (4.5, .74)])
    canopy(c, 3.98, 2.90, -3.70, [(2.52, .05), (1.66, .0), (.80, .0), (-.06, .0), (-.92, .0), (-1.78, .0), (-2.64, .0)], top=.12, bow=.18); [slab(c, fillet([(a, .48), (a + .86, .48), (a + .86, 3), (a, 3)], [.08, .08, 0, 0], 5)) for a in (1.66, -1.78)]; [c.cs.strip(c.bag, [(a + .43, .52), (a + .43, 1.17)], .012, .004, 'dark', .0, .1, sym=True) for a in (1.66, -1.78)]
    c.panel(c.in_side([(-4.2, .78), (3.9, .70), (3.9, .76), (-4.2, .84)]), 'second', .001); airnose(c, 'bande', .74); airtail(c, 1.06); ductset(c, 'second', arms=5); details(c, [(1.9, .0, .34, .40), (-1.4, .0, .34, .40)], [(-2.9, .30, .14, .26), (-3.4, .30, .14, .18)], .55)
    b = c.bag; h = c.cf.at(0, 1.0)[0]; b.add(rbox((.30, .02, .04), .010), 'dark', (0, h[1] - .002, .945), euler(-18)); [b.add(rbox((.014, .003, .020 if i % 2 else .014), .001), 'amber', (-.22 + i * .055, h[1] - .024, .945), euler(-18)) for i in range(9)]
    for f in (.2,): z = c.ct.at(0, f)[0][2]; b.add(rblock((.42, .55, .060), .035, 4), 'second', (0, -f, z + .012)); [b.add(ring(.17, .010, 28, 6), 'trim', (0, -f + e * .26, z + .076)) for e in (-1, 1)]; [b.add(rbox((.16, .005, .004), .0015), 'dark', (0, -f + e * .26, z + .074), euler(0, 0, a)) for e in (-1, 1) for a in (0, 45, 90, 135)]
    wing(b, [(.45, -3.75, 1.45, .62), (1.05, -3.92, 1.50, .42), (1.50, -4.05, 1.58, .28)], 'paint'); leg(c, 0, 3.05, .42, 0.012, True); leg(c, .58, -1.55, .36, .012, True); return c


def policevtol():
    c = hull('policeVTOL', dict(W=[(3.218, .36), (2.7, .52), (2.1, .64), (1.587, .68), (1.0, .88), (.25, 1.0), (-.6, .97), (-1.2, .78), (-1.778, .62), (-2.4, .50), (-3.10, .36)], Z=[(3.218, .64), (2.7, .78), (2.15, .96), (1.6, 1.16), (1., 1.31), (.2, 1.36), (-.7, 1.34), (-1.5, 1.18), (-2.3, 1.02), (-3.1, .94)], belt=[(3.218, .52), (2.1, .66), (.8, .76), (-1., .82), (-3.1, .80)], xk=.64, crease=dict(belt=.8, top=.6, sill=.6)), [(-3.1, .70), (0, .58), (3.1, .44)], .020)
    canopy(c, 2.38, .72, -1.10, [(.62, .10), (-.30, .08)], top=.055, bow=.16); doors(c, [1.38, .62], zb=.42, lean=.05, r=.05); d = fillet([(-.98, .40), (.50, .40), (.44, 3), (-1.05, 3)], [.06, .06, 0, 0], 4); slab(c, d); c.handle(.34, .74, .06); c.handle(.74, .72, .06); c.panel(c.in_side([(-1.1, .485), (1.4, .45), (1.4, .505), (-1.1, .54)]), 'second', .001)
    airnose(c, 'bande', .46); airtail(c, .73); ductset(c, 'second', 'blue'); details(c, [(-1.95, .0, .20, .20)], [(-1.45, .20, .09, .20)], -.55)
    b = c.bag; z = c.ct.at(0, .30)[0][2]; beacon = [(x, 'blue' if x < 0 else 'amber') for x in (-.26, -.15, .15, .26)]; b.add(rbox((.36, .070, .012), .006), 'dark', (0, -.30, z + .010)); [b.add(rblock((.050, .055, .030), .016, 3), sl, (x, -.30, z + .048)) for x, sl in beacon]; b.add(rblock((.075, .058, .032), .010, 3), 'dark', (0, -.30, z + .048))
    # empennage en T, tourelle optique, projecteur, treuil
    fin(b, [(-2.28, .92, .74), (-2.55, 1.32, .52), (-2.72, 1.72, .38)], 'second'); wing(b, [(.0, -2.70, 1.745, .40), (.45, -2.76, 1.750, .32), (.86, -2.84, 1.765, .22)], 'paint', t=.12)
    y = -2.35; b.add(disc(.095, .030, .008, 28), 'trim', (0, y, .335)); b.add(lathe([(1e-6, -.155), (.045, -.145), (.080, -.105), (.090, -.055), (.080, -.01), (1e-6, 0)], 28), 'dark', (0, y, .325)); b.merge(projector(.034), (-.03, y - .082, .270), euler(100)); b.merge(projector(.020), (.045, y - .076, .265), euler(100))
    b.add(rod((.40, -1.25, .31), (.40, -1.25, .22), .016, 10), 'metal'); b.add(rod((.40, -1.16, .20), (.40, -1.36, .19), .062, 20), 'trim'); b.merge(projector(.052), (.40, -1.375, .19), euler(88)); [b.add(blob((.014, .03, .014), 1), 'blue', (s * 1.161, -1.587 - .705, .765)) for s in (-1, 1)]; pitot(c, 2.75, .16)
    leg(c, .52, 1.05, .33); leg(c, .52, -1.05, .33); return c


AIR = dict(airTaxi=airtaxi, airSedan=airsedan, airVan=airvan, airBus=airbus, policeVTOL=policevtol)


def build(kind):
    c = AIR[kind](); c.skin.bake(c.bag); V = c.bag.bounds(); return c.bag


def rotor():
    """Hélice carénée : cinq pales vrillées à saumon effilé, moyeu, cône et contrepoids. Rayon 1, axe vertical."""
    b = Bag(); q = aero(20, .11); st = catmull([(.13, .085, 34, .0), (.24, .14, 30, .0), (.45, .175, 22, .004), (.70, .15, 15, .008), (.90, .11, 11, .006), (.965, .060, 10, -.012), (.985, .020, 10, -.028)], 5)
    S = []
    for r, ch, tw, off in st: a = math.radians(tw); u, y = (q[:, 0] - .35) * ch * 1.55, q[:, 1] * ch * 1.55 * (1.5 if r < .3 else 1.05); S.append(np.c_[u * math.cos(a) + y * math.sin(a) + off, np.full(len(q), r), -u * math.sin(a) + y * math.cos(a)])
    V, F = loft(S); m = V[F].mean(1)[:, 1]
    for i in range(5):
        R = euler(0, 0, i * 72); b.add((V, F), np.where(m > .90, SL['amber'], SL['dark']), R=R, angle=50); b.add(rod((0, .06, 0), (0, .165, 0), .036, 14, .030), 'metal', R=R); b.add(rod((.028, .10, .022), (.028, .10, .040), .010, 6), 'metal', R=R); b.add(rod((-.028, .10, .022), (-.028, .10, .040), .010, 6), 'metal', R=R)
    b.add(lathe([(1e-6, -.066), (.085, -.066), (.100, -.054), (.104, .0), (.098, .034), (.080, .052), (.052, .066), (.020, .073), (1e-6, .074)], 36), 'trim'); b.add(ring(.088, .004, 36, 6), 'neon', (0, 0, .045)); return b
