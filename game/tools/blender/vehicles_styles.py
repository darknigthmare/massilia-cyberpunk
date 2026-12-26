"""Massilia v0.79 : silhouettes et dessins des automobiles et utilitaires (fiches propres à chaque modèle)."""
from vehicles_cars import *


# ================================================================ étapes communes
def norm(c, end, pts):
    """Coordonnées de face normalisées : u = 1 à l'angle de caisse, t de 0 (lèvre basse) à 1 (bord de capot ou ceinture arrière)."""
    L = c.L[0 if end == 'front' else -1]; q = L[8] * [1, -1, 1]; f = c.fs if end == 'front' else c.rs; su = f(q[None])[0, 0]; z0, z1 = L[4][2], (L[15] if end == 'front' and L[15][2] < 1.4 else L[9])[2]
    return np.array([(u * su, lerp(z0, z1, t)) for u, t in pts])


def F_(c, *pts): return norm(c, 'front', pts)
def R_(c, *pts): return norm(c, 'rear', pts)


def form(c, crest=None, k=.013, dip=.020, zd=None, flare=.03, width=.11, p=2., ratio=.27):
    """Modelé des flancs : arête d'épaule, creux de porte, ailes."""
    c.arches(flare, width, p)
    if crest is None: return c.settle(None, ratio)
    a = np.array(crest); cr = lambda f: np.interp(f, a[:, 0], a[:, 1]); f0, f1 = [w[0] for w in c.wh][-1], c.wh[0][0]; zd = zd or lerp(c.g, a[:, 1].mean(), .52)
    c.skin.cut(lambda P: P[:, 2] - cr(-P[:, 1]))
    def fn(P, N):
        o = c.bulge(P, N); f, z = -P[:, 1], P[:, 2]; side = smooth(.65, .87, P[:, 0] / c.hw); d = z - cr(f); mid = smooth(f0 + .1, f0 + .7, f) * smooth(f1 - .1, f1 - .7, f)
        o[:, 0] += side * (k * np.exp(-np.abs(d) / .045) * smooth(a[0, 0], a[0, 0] + .4, f) * smooth(a[-1, 0], a[-1, 0] - .5, f) - dip * mid * np.exp(-((z - zd) / (.30 * (a[:, 1].mean() - c.g))) ** 2)); return o
    c.settle(fn, ratio)


def screen(c, cow, back, bow=.10, pil=.035, split=None, roofx=None, zmin=None):
    """Pare-brise (et toit vitré) en plan de dessus, de l'auvent `cow` jusqu'à `back`."""
    x = lambda f: c.xat(11, f) - pil; ff = np.linspace(cow - bow * .55, back, 14); A = [(x(f), f) for f in ff]; X = A[0][0]
    P = [(q, cow - bow * (q / X) ** 2 * .55) for q in np.linspace(0, X, 7)[:-1]] + A + [(q, back) for q in np.linspace(A[-1][0], 0, 4)[1:]]; P = np.array(P); P = np.concatenate([P, [(-.3, P[-1][1]), (-.3, P[0][1])]])
    z = zmin or c.zat(9, cow) - .02; c.glass(c.in_top(P, z))
    if split is not None:   # traverse de toit noire
        ban = [(q, split - .05 * q * q) for q in np.linspace(-.1, X + .1, 9)]; c.skin.op(only(tag(lambda P: np.abs(sdline(c.top(P), ban)) - .032, .035), lambda P: (P[:, 2] > z) & (P[:, 0] < c.xat(11, -P[:, 1]) - pil - .012)), [(-.0012, -.0035), (.0012, -.0055), (.003, -.0035)], ['dark', 'dark', 'glass'])


def backlight(c, f0, f1, pil=.042, bow=.03, zmin=None):
    """Lunette inclinée, plan de dessus, de f0 (haut) à f1 (base)."""
    A = [(c.xat(11, f) - pil, f) for f in np.linspace(f0, f1, 9)]; X = A[-1][0]
    P = np.array([(-.3, f0), (0, f0)] + A + [(q, f1 - .02 - bow * (1 - (q / X) ** 2)) for q in np.linspace(X - .03, 0, 5)] + [(-.3, f1 - .02 - bow)]); c.glass(c.in_top(P, zmin or c.zat(9, f1) - .02))


def tailglass(c, z0, z1, x0, x1, r=.05):
    """Lunette de hayon dans le plan arrière (abscisse déroulée)."""
    c.glass(c.in_rear(fillet([(-x0, z0), (x0, z0), (x1, z1), (-x1, z1)], r, 5)))


def hood(c, front, back, k=.97, bow=.16, z=.5, corner=True):
    """Capot : deux rives et un bord avant galbé."""
    side = [(c.xat(11, f) * k, f) for f in np.linspace(back, front - bow * .75, 8)]; X = side[-1][0]
    P = side + [(q, front - bow * (q / X) ** 2 * .72) for q in np.linspace(X * .93, -.1, 8)]; c.skin.groove(c.line(P, 'top', z))


def doors(c, cuts, zb=None, first=None, last=None, lean=.10, tops=None, r=.06):
    """Portes consécutives : cuts = coupes de l'avant vers l'arrière au niveau de la ceinture."""
    zb = zb or c.g + .115; zt = c.H + .3
    for i, (a, b) in enumerate(zip(cuts[:-1], cuts[1:])):
        za, zc = c.zat(9, a), c.zat(9, b); la = 0 if i == 0 else lean; lb = lean
        c.door(fillet([(b + lb * (zc - zb), zb), (a + la * (za - zb) - (.05 if i == 0 else 0), zb), (a, lerp(zb, za, .45) if i == 0 else za), (a - la * (zt - za), zt), (b - lb * (zt - zc), zt), (b, zc)], [r, r * (2 if i == 0 else 1), .25, 0, 0, 0], 6))


def slab(c, poly, up=1.0):
    """Joint d'un ouvrant quelconque sur le flanc (porte coulissante, trappe)."""
    fn = c.in_side(poly); d = getattr(c, 'base_dlo', None); c.skin.groove(tag(lambda P: np.where(d(P) > .018, fn(P), 9.) if d else fn(P), .05))


def flap(c, f, z, r=.052, sq=False):
    n = 4 if sq else 2; c.skin.groove(only(tag(lambda P: (np.abs(-P[:, 1] - f) ** n + np.abs(P[:, 2] - z) ** n) ** (1 / n) - r, .02), c.sideK), .0016, .009, .003)


def common(c, mir=None, lid=None, fin=None, wip=None, rep=None, big=False, sens=True, wl=.52):
    """Capteurs, rétroviseurs-caméras, essuie-glaces, répétiteurs."""
    if mir: c.mirrors(*mir, big=big)
    if lid is not None: c.ct.put(c.bag, lidar(.8), 0, lid, None, .0, up=(0, -1, 0))
    if fin is not None: c.ct.put(c.bag, shark(.8), 0, fin, None, .0, up=(0, 1, 0))
    if wip is not None:   # deux bras parallèles, pivots à l'auvent
        w = wl * c.hw / .92; c.wiper((.06, wip), (.06 + w, wip - .30)); c.wiper((-.56 * c.hw, wip - .04), (-.56 * c.hw + w * .95, wip - .26))
    if rep: c.cs.strip(c.bag, [rep, (rep[0] + .14, rep[1] - .006)], .010, .003, 'amber', .0, sym=True); c.cs.put(c.bag, puck(.016, 'lens'), rep[0] + .02, rep[1] - .07, None, .001, sym=True)
    if sens:
        for end, ch in (('front', c.cf), ('rear', c.cr)):
            for u in (.28, .68): ch.put(c.bag, puck(), *norm(c, end, [(u, .40)])[0], None, .001, sym=True)


def reartrim(c, z=(.56, .70), w=.36, plate_z=None, slot='paint'):
    """Logement de plaque, éclaireur, catadioptres."""
    m = plate_z or lerp(*z, .47); c.pocket(c.in_rear(fillet([(-.4, z[0]), (w, z[0]), (w + .06, z[1]), (-.4, z[1])], [0, .03, .03, 0], 4)), .022, (0, -1, 0), slot, slot, .010)
    c.cr.put(c.bag, plate(), 0, m, None, -.016); c.bar([(.0, z[1] - .012), (.25, z[1] - .012)], .010, 'white', 'rear', -.012, .006)


def diffuser(c, t=(.0, .24), u=.72, fins=(0, .16, .32, .48), h=.055, pat='lames'):
    a = R_(c, (0, t[0] + .06), (u, t[0] + .06), (u + .07, lerp(*t, .7)), (u - .02, t[1]), (0, t[1])); a[0, 0] = a[-1, 0] = -.3
    c.intake(fillet(a, [0, .03, .03, .03, 0], 4), .09, pat, .07, end='rear', lift=-.05); zc = a[:, 1].mean()
    for x in fins:
        y = c.cr.at(x, zc)[0][1]; c.bag.add(prism(fillet([(-.10, -h), (.045, -h * 1.1), (.055, h), (-.09, h)], .008, 2), .004, .0015), 'trim', (x, y - .06, zc - .02), np.stack([[0, 1, 0], [0, 0, 1], [1, 0, 0]], 1), sym=x > 0)


def nose(c, kind, **k):
    """Dessins de proue."""
    P = lambda *a: F_(c, *a)
    if kind == 'lame':       # lame continue et optiques effilées, prise alvéolée, veines
        c.lamp(fillet(P((.44, .80), (1.0, .85), (1.24, .99), (1.16, 1.02), (.76, .95), (.46, .87)), .008, 3), [(*q, .019) for q in P((.72, .87), (.80, .885), (.88, .90))], [curve(P((.46, .845), (.66, .89), (.94, .95), (1.19, 1.0)))], .05, w=.007)
        a = P((0, .825), (.395, .825), (.395, .865), (0, .865)); a[0, 0] = a[3, 0] = -.2; c.skin.op(c.in_front(a), [(-.003, -.010), (0, -.004), (.004, 0)], ['dark', 'dark', None], (0, 1, 0)); c.bar(P((0, .845), (.39, .845)), .008, 'neon', lift=-.007)
        a = P((0, .16), (.50, .16), (.59, .42), (.51, .49), (0, .49)); a[0, 0] = a[-1, 0] = -.2; c.intake(fillet(a, [0, .03, .03, .03, 0], 4), .08, 'nid', .046)
        c.intake(fillet(P((.72, .13), (.83, .15), (.90, .58), (.80, .54)), .015, 4), .07, 'lames', .045); c.cf.put(c.bag, puck(.02, 'lens'), *P((0, .32))[0], None, -.02); c.cf.put(c.bag, plate(), 0, P((0, .655))[0, 1], None, .002)
    if kind == 'oeil':       # masque noir, deux yeux ronds, bouche souriante
        a = P((0, .56), (.72, .56), (1.08, .66), (1.10, .86), (.80, .95), (0, .93)); a[0, 0] = a[-1, 0] = -.2; c.panel(c.in_front(fillet(a, [0, .05, .07, .06, .06, 0], 5)), 'trim', .002)
        s, z = P((.80, .755))[0]
        for q in (1,): c.cf.put(c.bag, projector(.052), s, z, None, .010, sym=True); c.cf.put(c.bag, (ring(.066, .0055, 30, 6)), s, z, 'head', .006, sym=True)
        c.bar(P((0, .80), (.52, .80)), .010, 'neon', lift=.001); c.cf.put(c.bag, puck(.020, 'lens'), *P((0, .66))[0], None, .003)
        a = P((0, .10), (.46, .10), (.62, .30), (.56, .36), (0, .30)); a[0, 0] = a[-1, 0] = -.2; c.intake(fillet(a, [0, .04, .04, .03, 0], 5), .07, 'lames', .036); c.cf.put(c.bag, plate(.24), 0, P((0, .435))[0, 1], None, .002)
        c.lamp(fillet(P((.78, .22), (.95, .24), (.97, .36), (.80, .34)), .012, 3), [], [P((.80, .28), (.95, .30))], .03, slot='amber', shelf=0, w=.012)
    if kind == 'pixels':     # colonnes de pixels verticales et bandeau noir
        c.lamp(fillet(P((.74, .52), (.98, .54), (1.10, .96), (.86, .94)), .012, 3), [], [], .035, shelf=0)
        for i in range(4):
            for j in range(2):
                q = P((.79 + j * .115 + i * .032, .585 + i * .10))[0]; c.cf.put(c.bag, rbox((.030, .0185, .010), .004), *q, 'head' if (i + j) % 3 else 'metal', -.016, sym=True)
        a = P((0, .74), (.70, .74), (.74, .90), (0, .90)); a[0, 0] = a[3, 0] = -.2; c.panel(c.in_front(fillet(a, [0, .015, .015, 0], 3)), 'trim', -.002)
        for i in range(9): c.cf.put(c.bag, rbox((.022, .006, .004), .0015), *P((.03 + i * .075, .82))[0], 'neon' if i % 3 != 2 else 'metal', -.001, sym=True)
        a = P((0, .12), (.62, .12), (.68, .44), (0, .44)); a[0, 0] = a[3, 0] = -.2; c.intake(fillet(a, [0, .025, .025, 0], 4), .08, 'barreaux', .042); c.cf.put(c.bag, plate(), 0, P((0, .59))[0, 1], None, .002)
        c.intake(fillet(P((.80, .12), (.93, .14), (.95, .38), (.83, .38)), .012, 3), .05, 'lames', .04)
    if kind == 'croc':       # coupé : crochets lumineux, grandes ouïes, lame carbone
        c.lamp(fillet(P((.56, .74), (.92, .78), (1.13, .95), (1.08, 1.0), (.88, .93), (.58, .84)), .007, 3), [(*q, .017) for q in P((.72, .80), (.80, .82))], [curve(P((.58, .81), (.86, .88), (1.09, .965)))], .055, w=.007)
        a = P((.58, .12), (.90, .16), (1.02, .62), (.92, .68), (.70, .50)); c.intake(fillet(a, .025, 4), .10, 'nid', .040); c.bar(curve(P((.70, .54), (.88, .66), (.97, .69), (1.035, .62), (.93, .20))), .009, 'head', lift=-.004, step=.02)
        a = P((0, .08), (.44, .08), (.50, .26), (.38, .40), (0, .40)); a[0, 0] = a[-1, 0] = -.2; c.intake(fillet(a, [0, .025, .025, .04, 0], 4), .10, 'nid', .040); c.cf.put(c.bag, plate(.22, .05), 0, P((0, .58))[0, 1], None, .002)
        a = P((0, .03), (.62, .04), (.96, .10), (1.06, .13)); c.cf.strip(c.bag, a, .060, .010, 'trim', .004, .04, sym=True)
    if kind == 'calandre':   # limousine : haute calandre à lames verticales rétroéclairées
        a = P((0, .22), (.38, .22), (.44, .60), (.42, .94), (0, .94)); a[0, 0] = a[-1, 0] = -.2; q = fillet(a, [0, .03, .05, .03, 0], 4); c.intake(q, .05, 'barreaux', .044, 'metal', lift=-.012, w=.013); c.bar(q[1:-1], .012, 'metal', lift=-.002, h=.008, step=.03)
        c.bar(P((0, .30), (.38, .30)), .010, 'neon', lift=-.034, h=.006)
        c.lamp(fillet(P((.54, .76), (1.02, .78), (1.20, .90), (1.12, .97), (.56, .93)), .012, 4), [(*q, .021) for q in P((.66, .845), (.76, .85), (.86, .855))], [P((.56, .91), (1.10, .95)), P((.57, .785), (1.0, .80))], .05, w=.007)
        c.intake(fillet(P((.56, .16), (.92, .18), (.94, .36), (.58, .34)), .015, 4), .06, 'lames', .034); c.bar(P((.54, .40), (.95, .42)), .010, 'metal'); c.cf.put(c.bag, plate(.25, .05), 0, P((0, .11))[0, 1], None, .006)
    if kind == 'mur':        # véhicule de service : bandeau technique, blocs carrés
        a = P((0, .60), (1.05, .62), (1.16, .70), (1.14, .93), (0, .93)); a[0, 0] = a[-1, 0] = -.2; c.pocket(c.in_front(fillet(a, [0, .03, .03, .03, 0], 4)), .018, slot='trim', wall='trim', rim=.007)
        for u in k.get('mods', (.70, .86)):
            q = P((u, .775))[0]; c.cf.put(c.bag, rbox((.056, .050, .012), .006), *q, 'dark', -.014, sym=True); c.cf.put(c.bag, projector(.036), *q, None, .004, sym=True)
        c.bar(P((.60, .90), (1.10, .905)), .010, 'head', lift=-.012, h=.010); c.bar(P((0, .90), (.50, .90)), .008, 'neon', lift=-.014, h=.006)
        for t in (.66, .72, .78, .84): c.bar(P((0, t), (.54, t)), .012, 'dark', lift=-.017, h=.012, step=.05)
        for q in P((1.03, .77)): c.cf.put(c.bag, rbox((.018, .046, .008), .004), *q, 'amber', -.012, sym=True)
        a = P((0, .12), (.60, .12), (.66, .40), (0, .40)); a[0, 0] = a[3, 0] = -.2; c.intake(fillet(a, [0, .02, .02, 0], 4), .07, k.get('pat', 'lames'), .040); c.cf.put(c.bag, plate(), 0, P((0, .50))[0, 1], None, .002)
        c.lamp(fillet(P((.78, .18), (.94, .19), (.95, .36), (.80, .35)), .012, 3), [(*P((.865, .27))[0], .020)], [], .035, shelf=0)
    if kind == 'haut':       # fourgon : optiques verticales montant vers le montant
        c.lamp(fillet(P((.80, .60), (1.04, .62), (1.22, .92), (1.24, 1.06), (1.14, 1.06), (1.02, .84), (.82, .72)), .012, 4), [(*q, .024) for q in P((.89, .665), (1.0, .69))], [curve(P((.83, .73), (1.0, .775), (1.10, .87), (1.19, 1.04)))], .045, w=.009, shelf=3)
        a = P((0, .66), (.74, .66), (.76, .74), (0, .74)); a[0, 0] = a[3, 0] = -.2; c.panel(c.in_front(fillet(a, [0, .01, .01, 0], 3)), 'trim', -.004); c.bar(P((0, .70), (.72, .70)), .008, 'neon', lift=-.002)
        a = P((0, .14), (.70, .14), (.78, .30), (.72, .46), (0, .46)); a[0, 0] = a[-1, 0] = -.2; c.intake(fillet(a, [0, .03, .05, .03, 0], 4), .08, k.get('pat', 'lames'), .038); c.cf.put(c.bag, plate(), 0, P((0, .55))[0, 1], None, .002)
        c.intake(fillet(P((.86, .14), (.98, .16), (1.0, .42), (.88, .42)), .014, 4), .05, 'lames', .045)


def tail(c, kind, **k):
    """Dessins de poupe."""
    P = lambda *a: R_(c, *a)
    def cen(a): a[0, 0] = a[-1, 0] = -.2; return a
    if kind == 'bandeau':
        c.tailpanel(fillet(cen(P((0, .93), (.68, .93), (1.0, .87), (1.20, .90), (1.10, .99), (.68, 1.01), (0, 1.01))), [0, 0, .01, .01, .01, 0, 0], 3), P((.92, .915), (1.08, .91)), P((.44, .955), (.57, .955))); c.bar(P((0, .985), (.68, .985), (1.10, .965)), .006, 'tail', 'rear', -.004, .008)
    if kind == 'boucles':
        a = fillet(P((.78, .62), (1.04, .64), (1.10, .92), (.82, .92)), .03, 5); c.pocket(c.in_rear(a), .020, (0, -1, 0)); m = a.mean(0); c.cr.strip(c.bag, m + (a - m) * .82, .016, .012, 'tail', -.016, .02, sym=True, closed=True); c.cr.strip(c.bag, m + (a - m) * .45, .012, .010, 'amber', -.016, .02, sym=True, closed=True)
    if kind == 'pixels':
        c.lamp(fillet(P((.76, .56), (1.04, .58), (1.10, 1.02), (.82, 1.02)), .012, 3), [], [], .030, 'rear', shelf=0)
        for i in range(5):
            for j in range(2):
                q = P((.825 + j * .125 + i * .014, .625 + i * .088))[0]; c.cr.put(c.bag, rbox((.034, .0165, .010), .004), *q, 'tail' if i not in (1,) else ('amber' if j else 'white'), -.014, sym=True)
        a = cen(P((0, .86), (.72, .86), (.74, .98), (0, .98))); c.panel(c.in_rear(fillet(a, [0, .01, .01, 0], 3)), 'trim', -.002); c.bar(P((0, .92), (.70, .92)), .010, 'tail', 'rear', -.001)
    if kind == 'fil':
        c.lamp(fillet(P((.50, .80), (1.02, .78), (1.22, .95), (1.14, 1.0), (.96, .90), (.52, .90)), .010, 3), [], [curve(P((.52, .865), (.96, .855), (1.16, .965))), P((.60, .82), (.98, .81))], .030, 'rear', 'tail', 1, .010); c.bar(P((0, .87), (.49, .87)), .010, 'tail', 'rear', -.002, .006); c.bar(P((.70, .84), (.86, .838)), .010, 'amber', 'rear', -.018, .008)
    if kind == 'colonne':    # feux verticaux hauts des fourgons
        z0, z1 = k.get('z', (.70, 1.35)); u = k.get('u', (.90, 1.0)); a = P((u[0], 0), (u[1], 0)); s0, s1 = a[0, 0], a[1, 0]; q = fillet([(s0, z0), (s1, z0), (s1, z1), (s0, z1)], .014, 3); c.lamp(q, [], [], .026, 'rear', shelf=0)
        m, w = (s0 + s1) / 2, (s1 - s0) * .36; n = 4; h = (z1 - z0) / n
        for i, sl in enumerate(('white', 'amber', 'tail', 'tail')):
            z = z0 + (i + .5) * h; c.cr.put(c.bag, rbox((w, h * .42, .009), .006), m, z, sl, -.012, sym=True)
            for e in (-.2, .2): c.cr.put(c.bag, rbox((w * .9, .003, .003), .001), m, z + e * h, 'trim', -.002, sym=True)


# ================================================================ berline
SHAPE['sedan']['rows'][0] = (1.96, 1.93, .640, .605, .66, .53, .85, .86); SHAPE['sedan']['rows'][1] = (1.80, 1.78, .720, .700, .74, .62, .93, .955); SHAPE['sedan']['rows'][2] = (1.50, 1.48, .790, .790, .78, .72, .955, .99)
spec('sedan', 1.062, (-2.129, 2.094, .1565, 1.4255), .92, .34, (1.34, -1.34))


def sedan(c):
    form(c, [(-2.1, .80), (-1.3, .815), (.3, .775), (1.5, .72), (2.1, .66)])
    c.dlo(-1.50, .92, [(-.33, .10)], top=.036); screen(c, 1.0, -.955, split=.03); backlight(c, -1.07, -1.72)
    doors(c, [.86, -.36, -1.42]); c.handle(-.04, .815); c.handle(-1.08, .845); hood(c, 1.90, 1.0); flap(c, -1.68, .845)
    c.skin.groove(c.line([(.66, -1.79), (.64, -1.95), (.63, -2.2)], 'top', .88)); c.skin.groove(c.line([(.63, .89), (.63, .775), (.60, .755), (-.1, .755)], 'rear'))
    c.skin.groove(c.line([(1.74, .28), (1.70, .52), (1.72, .64)])); c.skin.groove(c.line([(-1.76, .34), (-1.80, .60), (-1.86, .72)]))
    c.rocker(lambda f: c.g + .062 + .10 * smooth(-1.6, -2.1, f) + .03 * smooth(1.6, 2.1, f))
    nose(c, 'lame'); tail(c, 'bandeau'); reartrim(c); diffuser(c); common(c, (.76, .925), .02, -1.0, 1.02, (1.00, .745))


STYLE['sedan'] = sedan


def beacons(c, f, w=.42, k=1.):
    """Rampe de feux : socle profilé, modules bleus et ambre nervurés, projecteur central."""
    y = -f; z = c.ct.at(0, f)[0][2]; z1 = c.ct.at(w, f)[0][2]; b = c.bag; h = z + .030
    b.add(loft([np.c_[np.full(14, x), y + oval(14, 3)[:, 0] * .095 * q, h + oval(14, 3)[:, 1] * .016] for x, q in ((-w, .75), (-w * .96, .95), (-w * .5, 1), (0, 1.05), (w * .5, 1), (w * .96, .95), (w, .75))]), 'trim')
    for s in (-1, 1): b.add(rbox((.022, .05, .5 * abs(h - z1) + .012), .006), 'dark', (s * w * .8, y, (h + z1) / 2 - .008))
    n = 4; d = w * .80 / n
    for i in range(n):
        x = w * .17 + (i + .5) * d; sl = 'blue' if i < 3 else 'amber'
        for s in (-1, 1):
            S = [np.c_[s * x + np.array([-1, -1, 1, 1]) * d * .44 * q, y + np.array([-1, 1, 1, -1]) * .080 * q, np.full(4, h + zz)] for zz, q in ((.013, 1.), (.040, .97), (.050, .84))]; b.add(loft([fillet3(q, .012) for q in S]), sl)
            b.add(rbox((d * .30, .004, .010), .002), 'metal', (s * x, y - .079, h + .026))
    b.add(rbox((w * .15, .072, .022), .008), 'dark', (0, y, h + .028)); b.add(projector(.019).arrays()[0::2][0:0] if False else disc(.018, .010, .003, 16), 'lens', (0, y - .072, h + .030), euler(90))
    return h + .05


def fillet3(q, r):
    p = fillet(q[:, :2], r, 2); return np.c_[p, np.full(len(p), q[0, 2])]


def pushbar(c, z0, z1, w, out=.10, r=.026, mid=1, slot='trim'):
    """Pare-buffle tubulaire sur platines, avec patins caoutchouc."""
    b = c.bag; y0 = -c.cf.at(0, (z0 + z1) / 2)[0][1]; y = -(y0 + out - r); a = .04
    pts = [(-w, y + .09, z0 + .02), (-w * .98, y + .01, z0 + a * 2), (-w * .92, y, lerp(z0, z1, .55)), (-w * .80, y + .02, z1 - .02), (-w * .55, y + .025, z1), (0, y + .02, z1)]; pts = pts + [(-p[0], *p[1:]) for p in pts[-2::-1]]
    b.add(tube(pts, r, 10, 4), slot)
    for i in range(mid):
        z = lerp(z0, z1, (i + 1) / (mid + 1.4)); b.add(tube([(-w * .94, y + .004, z), (0, y - .012, z), (w * .94, y + .004, z)], r * .8, 8, 5), slot)
    for s in (-1, 1):
        b.add(prism(fillet([(-.05, z0 - .02), (.10, z0 - .02), (.13, z0 + .10), (.02, z1 - .03), (-.035, z1 - .03)], .015, 3), .006, .002), slot, (s * w * .52, y + .005, 0), np.stack([[0, 1, 0], [0, 0, 1], [1, 0, 0]], 1))
        b.add(rbox((.020, .012, (z1 - z0) * .36), .006), 'tyre', (s * w * .52, y - .012, (z0 + z1) / 2))
        for q in (.25, .75): b.merge(bolt(.007), (s * (w * .52 + .008), y + .05, lerp(z0, z1, q) - .03), frame((s, 0, 0)))


def rack(c, f0, f1, k=.30, h=.075, bars=3, slot='metal', x=None):
    """Galerie : longerons tubulaires, pieds, traverses profilées."""
    b = c.bag; x = x or c.hw * .60; z = max(c.ct.at(x, f)[0][2] for f in np.linspace(f0, f1, 5)) + h
    for s in (-1, 1):
        b.add(tube([(s * x, -f0 + .02, z - h * .8), (s * x, -f0 - .03, z - .01), (s * x, -f0 - .10, z), (s * x, -f1 + .10, z), (s * x, -f1 + .03, z - .01), (s * x, -f1 - .02, z - h * .8)], .015, 8, 3), slot)
        for f in np.linspace(f0 + .10, f1 - .10, bars):
            q = c.ct.at(x, f)[0][2]; b.add(rbox((.014, .03, (z - q) / 2 + .006), .005), 'trim', (s * x, -f, (z + q) / 2)); b.merge(bolt(.006), (s * (x + .014), -f, q + .02), frame((s, 0, 0)))
    for f in np.linspace(f0 + .10, f1 - .10, bars): b.add(sweep([(-x, -f, z + .004), (x, -f, z + .004)], flat(.055, .018, .4), (0, 0, 1)), slot)
    return z


# ================================================================ micro-citadine : œuf haut sur roues, hayon vertical
SHAPE['micro'] = dict(rows=[
    (1.36, 1.30, .800, .770, .70, .60, .88, .88), (1.20, 1.18, .890, .872, .78, .73, .95, .965), (.98, 1.02, .955, .935, .82, .83, .97, .99), (.72, .86, 1.03, 1.00, .83, .885, .975, 1.0),
    (.42, .50, 1.31, 1.225, .79, .90, .97, 1.0), (.10, .14, 1.515, 1.42, .735, .915, .965, 1.0), (-.35, -.35, 1.577, 1.475, .715, .93, .965, 1.0), (-.80, -.85, 1.565, 1.46, .705, .945, .965, 1.0),
    (-1.10, -1.16, 1.525, 1.42, .70, .95, .955, .99), (-1.27, -1.30, 1.475, 1.37, .68, .95, .93, .965), (-1.40, -1.36, 1.41, 1.31, .65, .94, .89, .91)],
    front=dict(A=1.475, bow=.17, prow=.50, up=.07, low=.05), rear=dict(A=-1.508, bow=.11, prow=.62, up=.17, low=.04, span=.8), sill=(.205, .158, .235), bowtop=.10, crease=dict(belt=.45, top=.35, sill=.85))
spec('micro', .926, (-1.508, 1.475, .158, 1.577), .79, .30, (.94, -.94))


def micro(c):
    form(c, [(-1.5, .80), (-.9, .80), (.4, .79), (1.5, .72)], .010, .016, flare=.034)
    c.dlo(-1.22, .78, [(-.33, .04)], top=.045, low=.02, r=(.05, .06)); screen(c, .90, -.95, split=.10); z = c.L[-1, 9][2]
    c.dl2 = None; tailglass(c, z + .045, 1.36, .60, .50, .06)
    doors(c, [.74, -.36], lean=.04); c.handle(-.16, .84); hood(c, 1.27, .92, bow=.14, z=.6); flap(c, -1.18, .83, .05, True)
    c.skin.groove(c.line([(.70, 1.5), (.735, .95), (.74, .50), (.66, .46), (-.1, .46)], 'rear')); c.skin.groove(c.line([(1.25, .28), (1.20, .55), (1.26, .72)]))
    c.rocker(lambda f: c.g + .07 + .06 * smooth(1.0, 1.4, f) + .06 * smooth(-1.0, -1.4, f), 'second'); nose(c, 'oeil'); tail(c, 'boucles'); reartrim(c, (.56, .69), .30); diffuser(c, (.0, .18), .62, (0, .22, .44), .035)
    c.cr.strip(c.bag, [(0, 1.425), (.20, 1.420)], .012, .006, 'tail', .001, sym=True)
    common(c, (.62, .955), .12, -.95, .93, (.86, .80), wl=.44)


# ================================================================ compacte : deux volumes nets, becquet, pixels
SHAPE['hatch'] = dict(rows=[
    (1.60, 1.56, .720, .690, .70, .57, .87, .88), (1.44, 1.42, .800, .782, .77, .67, .945, .965), (1.18, 1.18, .865, .855, .80, .77, .96, .995), (.90, .98, .920, .905, .80, .85, .965, 1.0),
    (.60, .76, .985, .955, .795, .880, .965, 1.0), (.28, .36, 1.255, 1.175, .745, .895, .96, 1.0), (-.06, -.02, 1.435, 1.345, .69, .91, .955, .995), (-.50, -.50, 1.484, 1.388, .67, .925, .955, 1.0), (-.95, -1.02, 1.465, 1.365, .66, .94, .96, 1.0),
    (-1.30, -1.34, 1.415, 1.31, .655, .955, .955, 1.0), (-1.52, -1.52, 1.35, 1.245, .64, .955, .93, .975), (-1.66, -1.56, 1.275, 1.18, .62, .945, .89, .92)],
    front=dict(A=1.724, bow=.13, prow=.55, up=.07, low=.07), rear=dict(A=-1.76, bow=.10, prow=.72, up=.26, low=.06, span=.72), sill=(.205, .1526, .27), bowtop=.10, crease=dict(belt=.6, top=.5, sill=.9, hood=.5, front=.4, rear=.4))
spec('hatch', .996, (-1.76, 1.724, .1526, 1.484), .86, .32, (1.075, -1.075))


def hatch(c):
    form(c, [(-1.8, .82), (-1.1, .83), (.3, .78), (1.2, .72), (1.75, .66)], .015, .022, flare=.032, p=2.5)
    c.dlo(-1.36, .76, [(-.40, .10), (-1.10, -.25)], top=.040, r=(.02, .03)); screen(c, .86, -.08); z = c.L[-1, 9][2]
    tailglass(c, z + .03, 1.225, .64, .50, .05); doors(c, [.70, -.43, -1.20]); c.handle(-.12, .835); c.handle(-.86, .855); hood(c, 1.55, .86, bow=.14); flap(c, -1.42, .85, .05, True)
    c.skin.op(c.in_top([(-.3, -.16), (.50, -.16), (.49, -1.16), (-.3, -1.16)], 1.2), [(-.004, -.002), (0, -.006), (.004, 0)], ['second', 'dark', None])
    c.skin.groove(c.line([(.70, 1.4), (.745, .96), (.70, .84), (.70, .50), (.60, .46), (-.1, .46)], 'rear')); c.skin.groove(c.line([(1.44, .26), (1.40, .5), (1.44, .66)])); c.skin.groove(c.line([(-1.46, .28), (-1.50, .60)]))
    c.rocker(lambda f: c.g + .075 + .09 * smooth(-1.3, -1.7, f) + .05 * smooth(1.25, 1.6, f)); nose(c, 'pixels'); tail(c, 'pixels'); reartrim(c, (.57, .71)); diffuser(c, (0, .22), .66, (0, .18, .36), .045)
    c.bag.add(loft([np.c_[np.full(12, x), 1.46 + d + oval(12, 2.2)[:, 0] * l, h - .012 + oval(12, 2.2)[:, 1] * t] for x, d, l, h, t in [(-.56, -.03, .11, 1.290, .012), (-.47, .02, .15, 1.362, .017), (0, .04, .17, 1.392, .018), (.47, .02, .15, 1.362, .017), (.56, -.03, .11, 1.290, .012)]]), 'trim'); c.bag.add(rbox((.20, .006, .006), .002), 'tail', (0, 1.665, 1.382))
    common(c, (.56, .945), None, -1.05, .88, (.80, .76), wl=.46); c.ct.put(c.bag, lidar(.7), 0, .02, None, .0, up=(0, -1, 0))


# ================================================================ coupé : bas, capot long, voûte tombante, hanches
SHAPE['coupe'] = dict(rows=[
    (1.90, 1.87, .600, .565, .64, .50, .86, .87), (1.74, 1.70, .690, .675, .73, .60, .94, .965), (1.45, 1.42, .770, .785, .79, .71, .955, 1.0), (1.08, 1.08, .820, .820, .79, .765, .945, .985),
    (.62, .78, .885, .865, .76, .800, .925, .97), (.24, .32, 1.115, 1.045, .70, .815, .92, .96), (-.16, -.12, 1.285, 1.205, .63, .835, .92, .965), (-.52, -.55, 1.316, 1.232, .605, .855, .93, .985), (-.92, -1.02, 1.255, 1.165, .59, .885, .955, 1.0),
    (-1.24, -1.42, 1.115, 1.040, .62, .905, .965, 1.0), (-1.55, -1.74, .985, .950, .69, .905, .95, .995), (-1.82, -1.92, .925, .905, .72, .875, .90, .955), (-1.96, -2.00, .915, .890, .70, .82, .84, .89)],
    front=dict(A=2.024, bow=.17, prow=.42, up=.10, low=.06), rear=dict(A=-2.06, bow=.14, prow=.80, up=.02, low=.13), sill=(.185, .157, .30), bowtop=.10, crease=dict(belt=.6, top=.45, sill=.9, hood=.5, front=.4, rear=.45, deck=.6))
spec('coupe', 1.066, (-2.06, 2.024, .157, 1.3157), .93, .35, (1.30, -1.30))


def coupe(c):
    form(c, [(-2.1, .77), (-1.35, .83), (-.6, .70), (.4, .63), (1.0, .60)], .016, .030, zd=.44, flare=.045, width=.14)
    c.dlo(-1.26, .70, [], top=.034, low=.014, r=(.015, .02)); screen(c, .78, -.82, split=-.18); backlight(c, -.95, -1.62, pil=.05)
    doors(c, [.66, -.72], lean=.16, r=.08); c.handle(-.44, .775, .07); hood(c, 1.74, .74, k=.93, bow=.18, z=.5); flap(c, -1.62, .82, .048)
    # évents : aile avant, capot, prise latérale
    c.pocket(c.in_side(fillet([(-.80, .40), (-.70, .40), (-.86, .70), (-1.02, .73), (-.97, .62)], .02, 3)), .05, (-1, 0, 0)); c.pocket(c.in_side(fillet([(.76, .45), (.90, .50), (.84, .56), (.73, .54)], .012, 3)), .03, (-1, 0, 0))
    for i in range(3): c.pocket(c.in_top(fillet([(.24 + i * .012, 1.20 - i * .055), (.46 + i * .008, 1.17 - i * .055), (.46 + i * .008, 1.14 - i * .055), (.24 + i * .012, 1.17 - i * .055)], .008, 2), .6), .025, (0, 0, -1))
    c.skin.groove(c.line([(.70, -1.66), (.68, -2.2)], 'top', .80)); c.skin.groove(c.line([(1.68, .24), (1.66, .5), (1.62, .62)])); c.skin.groove(c.line([(-1.72, .32), (-1.76, .56), (-1.84, .70)]))
    c.rocker(lambda f: c.g + .075 + .15 * smooth(-1.6, -2.1, f) + .02 * smooth(1.6, 2.0, f)); nose(c, 'croc'); tail(c, 'fil'); reartrim(c, (.50, .62), .32, slot='trim'); diffuser(c, (0, .36), .74, (0, .13, .26, .39, .52), .06, 'nid')
    for s in (-1, 1): c.bag.add(prism(fillet([(-.06, 0), (.04, 0), (.10, .115), (-.01, .115)], .01, 3), .006, .002), 'trim', (s * .46, 1.83, .925), np.stack([[0, 1, 0], [0, 0, 1], [1, 0, 0]], 1))
    c.bag.add(loft([np.c_[np.full(14, x), 1.90 + d + oval(14, 2)[:, 0] * l, 1.050 + h + oval(14, 2)[:, 1] * t] for x, d, l, h, t in [(-.76, -.02, .085, -.02, .008), (-.70, 0, .10, -.004, .011), (0, .02, .115, .004, .013), (.70, 0, .10, -.004, .011), (.76, -.02, .085, -.02, .008)]]), 'trim')
    c.cs.strip(c.bag, [(.62, .245), (-.72, .245)], .030, .022, 'trim', .0, .1, sym=True); common(c, (.50, .855), None, None, .80, (.98, .70), wl=.46)


# ================================================================ taxi : monocorps à portes larges, enseigne
SHAPE['taxi'] = dict(rows=[
    (1.98, 1.93, .740, .710, .70, .58, .87, .88), (1.82, 1.80, .820, .800, .77, .69, .945, .965), (1.54, 1.54, .890, .880, .81, .80, .96, 1.0), (1.20, 1.32, .960, .940, .81, .875, .96, 1.0),
    (.84, .92, 1.215, 1.130, .775, .895, .955, 1.0), (.38, .44, 1.460, 1.360, .715, .91, .95, .995), (-.15, -.15, 1.550, 1.445, .695, .92, .95, .995), (-.75, -.80, 1.545, 1.440, .69, .93, .955, 1.0), (-1.25, -1.35, 1.500, 1.390, .68, .945, .955, 1.0),
    (-1.62, -1.72, 1.420, 1.310, .665, .95, .945, .985), (-1.86, -1.86, 1.340, 1.235, .645, .945, .91, .95), (-2.02, -1.92, 1.265, 1.165, .62, .93, .87, .89)],
    front=dict(A=2.117, bow=.15, prow=.56, up=.07, low=.06), rear=dict(A=-2.141, bow=.11, prow=.68, up=.24, low=.07, span=.7), sill=(.20, .1565, .27), bowtop=.10, crease=dict(belt=.5, top=.4, sill=.9, front=.3, rear=.35))
spec('taxi', 1.062, (-2.141, 2.117, .1565, 1.565), .92, .34, (1.35, -1.35))


def taxi(c):
    form(c, [(-2.2, .82), (-1.3, .83), (.3, .80), (1.5, .74), (2.1, .66)], .012, .018)
    c.dlo(-1.74, 1.20, [(.70, -.35), (-.18, .02), (-1.24, .02)], top=.040, low=.018, r=(.04, .04)); screen(c, 1.34, .36); z = c.L[-1, 9][2]; tailglass(c, z + .04, 1.22, .66, .54, .05)
    doors(c, [1.10, -.18, -1.24], lean=.02); c.handle(.02, .84, .10); c.handle(-1.06, .85, .10); hood(c, 1.92, 1.30, bow=.15); flap(c, -1.78, .84)
    c.cs.strip(c.bag, [(-.26, .905 - .012), (-1.95, .905 + .0)], .016, .010, 'metal', .0, .08, sym=True)   # rail de porte coulissante
    c.panel(c.in_side(fillet([(-1.18, .52), (1.02, .50), (1.02, .62), (-1.18, .64)], .01, 3)), 'second', .001); c.skin.groove(c.line([(.72, 1.4), (.77, .96), (.74, .50), (.64, .46), (-.1, .46)], 'rear'))
    c.skin.groove(c.line([(1.76, .28), (1.72, .54), (1.76, .70)])); c.skin.groove(c.line([(-1.78, .30), (-1.80, .62)]))
    c.rocker(lambda f: c.g + .075 + .08 * smooth(-1.6, -2.1, f) + .04 * smooth(1.6, 2.1, f)); nose(c, 'haut'); tail(c, 'bandeau'); reartrim(c, (.55, .69)); diffuser(c, (0, .20), .66, (0, .2, .4), .04)
    # enseigne de toit : deux faces lumineuses, lidar intégré
    h = c.ct.at(0, -.12)[0][2]; b = c.bag; S = lambda q, z: np.c_[oval(20, 4)[:, 0] * .36 * q, .12 + oval(20, 3)[:, 1] * .085 * q, np.full(20, h + z)]
    b.add(loft([S(1.1, -.02), S(1.08, .012), S(1.0, .024)]), 'trim'); b.add(loft([S(.97, .022), S(.97, .085), S(.93, .100)]), 'neon'); b.add(loft([S(.99, .096), S(.98, .108), S(.88, .118)]), 'trim')
    for x in (-.24, -.12, 0, .12, .24): b.add(rbox((.003, .088, .036), .001), 'trim', (x, .12, h + .056))
    common(c, (1.0, .97), None, -1.45, 1.36, (1.20, .80)); c.ct.put(b, lidar(.55), 0, .42, None, -.002, up=(0, -1, 0))


# ================================================================ limousine : trois volumes, six glaces, calandre haute
SHAPE['limo'] = dict(rows=[
    (2.55, 2.53, .790, .765, .74, .62, .89, .90), (2.38, 2.36, .840, .825, .80, .73, .95, .97), (2.05, 2.03, .890, .880, .82, .81, .96, 1.0), (1.72, 1.74, .925, .915, .82, .865, .96, 1.0),
    (1.36, 1.50, .985, .955, .80, .895, .955, 1.0), (.98, 1.04, 1.260, 1.180, .745, .905, .95, 1.0), (.58, .62, 1.435, 1.345, .685, .915, .95, 1.0), (.05, .05, 1.482, 1.385, .67, .92, .95, 1.0), (-.60, -.62, 1.484, 1.385, .67, .93, .955, 1.0), (-1.18, -1.24, 1.450, 1.345, .665, .94, .955, 1.0),
    (-1.62, -1.72, 1.260, 1.175, .69, .95, .955, 1.0), (-1.92, -2.02, 1.040, 1.005, .745, .95, .945, .99), (-2.28, -2.36, .990, .970, .77, .93, .925, .97), (-2.52, -2.58, .970, .945, .75, .87, .88, .90)],
    front=dict(A=2.676, bow=.10, prow=.60, up=.04, low=.05), rear=dict(A=-2.716, bow=.10, prow=.70, up=.05, low=.08), sill=(.20, .157, .25), bowtop=.09, crease=dict(belt=.7, top=.55, sill=.95, hood=.6, front=.5, rear=.5, deck=.6))
spec('limo', 1.129, (-2.716, 2.676, .157, 1.4839), .99, .36, (1.775, -1.775))


def limo(c):
    form(c, [(-2.75, .84), (-1.7, .85), (.8, .82), (2.1, .78), (2.7, .74)], .014, .014, flare=.026)
    c.dlo(-1.66, 1.40, [(.42, .04), (-.24, .0), (-1.14, -.06)], top=.040, low=.016, r=(.03, .02)); screen(c, 1.50, .60); backlight(c, -1.34, -1.98, pil=.05); c.glass(c.in_top(fillet([(-.4, .40), (.50, .38), (.50, -.10), (-.4, -.10)], [0, .05, .05, 0], 4), 1.2))
    doors(c, [1.34, .40, -.24, -1.30], lean=.03, r=.04); c.handle(.62, .835); c.handle(-.02, .84); c.handle(-.50, .845); hood(c, 2.50, 1.52, bow=.12, z=.6); flap(c, -2.14, .855, .05, True)
    c.cs.strip(c.bag, [(2.36, .40), (-2.30, .40)], .016, .006, 'metal', .0, .08, sym=True) if False else None
    for a, b in ((1.30, .43), (.36, -.22), (-.28, -1.14)): c.cs.strip(c.bag, [(a, .365), (b, .365)], .018, .007, 'metal', .001, .08, sym=True)
    c.cs.strip(c.bag, [(-1.60, .905), (1.36, .868)], .008, .004, 'metal', -.001, .10, sym=True) if False else None
    c.skin.groove(c.line([(.72, -2.03), (.70, -2.20), (.69, -2.8)], 'top', .88)); c.skin.groove(c.line([(.72, .92), (.70, .56), (.62, .52), (-.1, .52)], 'rear')); c.skin.groove(c.line([(2.20, .26), (2.18, .5), (2.24, .72)])); c.skin.groove(c.line([(-2.20, .28), (-2.22, .60)]))
    c.rocker(lambda f: c.g + .080 + .05 * smooth(-2.1, -2.7, f)); nose(c, 'calandre'); tail(c, 'fil'); reartrim(c, (.58, .72), .34); diffuser(c, (0, .18), .60, (0, .3), .035); c.bar(R_(c, (0, .24), (1.0, .24)), .012, 'metal', 'rear')
    common(c, (1.28, .945), .52, -1.30, 1.52, (1.44, .80)); 
    for s in (-1, 1): c.bag.add(rod((s * .62, 2.20, .97), (s * .62, 2.30, 1.30), .0045, 6, .002), 'metal')


# ================================================================ patrouille : berline haute, protections, rampe
SHAPE['patrol'] = dict(rows=[
    (2.12, 2.09, .800, .775, .73, .62, .88, .89), (1.96, 1.94, .860, .842, .79, .74, .95, .97), (1.62, 1.62, .915, .905, .81, .83, .96, 1.0), (1.26, 1.32, .950, .940, .81, .885, .96, 1.0),
    (.90, 1.08, 1.005, .975, .79, .915, .955, 1.0), (.52, .60, 1.290, 1.210, .74, .925, .95, .995), (.12, .16, 1.465, 1.370, .685, .935, .95, .99), (-.38, -.40, 1.500, 1.405, .67, .945, .95, .995), (-.95, -1.02, 1.475, 1.370, .66, .96, .955, 1.0),
    (-1.40, -1.55, 1.315, 1.225, .67, .975, .955, 1.0), (-1.72, -1.88, 1.105, 1.055, .71, .975, .945, .99), (-2.00, -2.10, 1.035, 1.005, .73, .945, .905, .95), (-2.18, -2.22, 1.015, .985, .71, .89, .86, .89)],
    front=dict(A=2.255, bow=.13, prow=.58, up=.05, low=.09), rear=dict(A=-2.306, bow=.11, prow=.80, up=.04, low=.13), sill=(.26, .187, .33), bowtop=.10, crease=dict(belt=.65, top=.5, sill=.95, hood=.6, front=.55, rear=.5, deck=.5))
spec('patrol', 1.113, (-2.306, 2.255, .187, 1.52), .98, .37, (1.45, -1.45))


def patrol(c):
    form(c, [(-2.3, .86), (-1.4, .87), (.3, .84), (1.6, .80), (2.3, .74)], .017, .022, flare=.036, p=2.7)
    c.dlo(-1.62, 1.00, [(-.34, .08), (-1.22, -.2)], top=.040, r=(.02, .02)); screen(c, 1.08, .14); backlight(c, -1.14, -1.84, pil=.05)
    doors(c, [.94, -.36, -1.34], lean=.08); c.handle(-.04, .885); c.handle(-1.0, .91); hood(c, 2.06, 1.08, bow=.14, z=.6); flap(c, -1.86, .88, .055, True)
    c.panel(c.in_side(fillet([(-1.32, .44), (.88, .44), (.94, .60), (-1.36, .60)], .02, 3)), 'trim', .006); c.panel(c.in_side(fillet([(-1.28, .655), (.86, .655), (.875, .715), (-1.30, .715)], .01, 3)), 'second', .001)
    for f in (-1.2, -.8, -.02, .4, .8): c.cs.put(c.bag, bolt(.009), f, .52, None, .006, sym=True)
    c.pocket(c.in_top(fillet([(.18, 1.86), (.42, 1.80), (.40, 1.66), (.20, 1.70)], .02, 3), .7), .022, (0, 0, -1)); c.skin.groove(c.line([(.66, -1.9), (.64, -2.4)], 'top', .95)); c.skin.groove(c.line([(.64, .96), (.64, .64), (.56, .60), (-.1, .60)], 'rear'))
    c.skin.groove(c.line([(1.86, .32), (1.84, .6), (1.90, .74)])); c.skin.groove(c.line([(-1.88, .36), (-1.92, .66)])); c.rocker(lambda f: c.g + .11 + .10 * smooth(-1.7, -2.2, f) + .06 * smooth(1.8, 2.2, f))
    nose(c, 'mur'); tail(c, 'pixels'); reartrim(c, (.66, .80), .32); diffuser(c, (0, .20), .62, (0, .25), .05); beacons(c, -.16, .50); pushbar(c, .36, .80, .52, .105)
    common(c, (.80, .985), None, None, 1.10, (1.12, .84), sens=False); c.bag.add(rod((-.46, 1.55, 1.18), (-.46, 1.70, 1.60), .004, 6, .0015), 'dark'); c.ct.put(c.bag, disc(.022, .02, .004, 12), -.46, -1.55, 'trim', .0)
    c.bag.add(projector(.045).arrays()[0], 'trim') if False else None


# ================================================================ tout-terrain : volumes francs, élargisseurs, galerie, secours
SHAPE['rover'] = dict(rows=[
    (2.10, 2.08, 1.030, 1.005, .80, .84, .90, .90), (1.94, 1.92, 1.080, 1.065, .84, .95, .955, .97), (1.60, 1.60, 1.110, 1.100, .85, 1.03, .965, 1.0), (1.20, 1.24, 1.130, 1.120, .85, 1.08, .965, 1.0),
    (.84, .98, 1.170, 1.150, .84, 1.11, .96, 1.0), (.58, .66, 1.520, 1.440, .80, 1.12, .96, 1.0), (.28, .32, 1.800, 1.715, .765, 1.125, .955, .995), (-.30, -.30, 1.862, 1.770, .755, 1.13, .955, .995), (-1.00, -1.02, 1.862, 1.770, .755, 1.135, .955, 1.0),
    (-1.62, -1.66, 1.850, 1.755, .75, 1.14, .955, 1.0), (-1.98, -2.00, 1.825, 1.725, .745, 1.14, .945, .99), (-2.12, -2.10, 1.780, 1.680, .73, 1.12, .915, .94)],
    front=dict(A=2.215, bow=.09, prow=.75, up=.03, low=.11, edge=.05), rear=dict(A=-2.225, bow=.06, prow=.80, up=.06, low=.07, span=.9, edge=.05), sill=(.40, .288, .42), bowtop=.06, crease=dict(belt=.75, top=.65, sill=.95, hood=.65, front=.6, rear=.65, deck=.65))
spec('rover', 1.179, (-2.225, 2.215, .288, 1.862), 1.0, .46, (1.41, -1.41), gap=.075, inn=.085)


def rover(c):
    form(c, [(-2.3, 1.02), (-1.4, 1.02), (.3, 1.02), (1.6, 1.0), (2.3, .96)], .014, .016, flare=.022, width=.09, p=3.2)
    for f, wr, R, xin, rad, fr in c.arch: c.skin.op(only(tag(lambda P, rad=rad: rad(P) - .075, .05), lambda P, f=f: (P[:, 0] > .62 * c.hw) & (np.abs(-P[:, 1] - f) < .9)), [(-.006, .022), (-.0005, .016), (.0005, -.003), (.004, 0)], ['trim', 'trim', 'dark', None])
    c.dlo(-1.92, .92, [(-.24, .02), (-1.16, .02)], top=.052, low=.022, pil=.06, r=(.03, .03)); screen(c, 1.0, .33, bow=.07, pil=.045); z = c.L[-1, 9][2]; tailglass(c, z + .06, 1.68, .70, .64, .04)
    doors(c, [.86, -.24, -1.16], zb=.44, lean=.02, r=.04); c.handle(-.02, 1.045); c.handle(-.94, 1.05); hood(c, 2.02, 1.0, k=.95, bow=.09, z=.9); flap(c, -1.62, .99, .07, True)
    c.panel(c.in_side(fillet([(-.74, .47), (.72, .47), (.76, .60), (-.76, .60)], .02, 3)), 'trim', .010)
    c.pocket(c.in_side(fillet([(1.02, .90), (1.24, .90), (1.24, .97), (1.02, .97)], .01, 3)), .02, (-1, 0, 0)); [c.cs.strip(c.bag, [(1.04, .915 + i * .02), (1.22, .915 + i * .02)], .006, .012, 'trim', -.015, .05, sym=True) for i in range(3)]
    c.skin.groove(c.line([(.80, 1.80), (.82, .66), (.74, .62), (-.1, .62)], 'rear')); c.skin.groove(c.line([(2.0, .50), (2.0, .95)])); c.rocker(lambda f: c.g + .13 + .16 * smooth(1.7, 2.1, f) + .16 * smooth(-1.7, -2.1, f))
    nose(c, 'mur', pat='nid'); tail(c, 'colonne', z=(.80, 1.14), u=(.88, 1.02)); reartrim(c, (.66, .80), .30); b = c.bag; z = rack(c, -1.80, .20, h=.045, bars=5, slot='trim', x=.66)
    b.add(rbox((.50, .035, .042), .010), 'trim', (0, -.26, z + .03)); [b.merge(projector(.036), (x, -.298, z + .03), euler(90)) for x in (-.40, -.24, -.08, .08, .24, .40)]
    b.add(rbox((.18, .13, .095), .02), 'second', (-.36, 1.25, z + .105)); b.add(rbox((.17, .12, .008), .004), 'trim', (-.36, 1.25, z + .19)); [b.add(rbox((.014, .135, .098), .004), 'dark', (-.36 + x, 1.25, z + .105)) for x in (-.10, .10)]
    b.add(rbox((.42, .010, .13), .006), 'metal', (.18, .85, z + .022), euler(90)); [b.add(rbox((.40, .006, .006), .002), 'dark', (.18, .74 + i * .036, z + .034)) for i in range(7)]
    # roue de secours sur support
    import vehicles_wheels as W; w = W.wheel(2, True); R = np.stack([[0, 1, 0], [1, 0, 0], [0, 0, 1]], 1).astype('f8'); R[:, 2] *= -1
    b.merge(w, (0, 2.355, .98), euler(0, 0, 90), (.085, .37, .37)); b.add(rod((0, 2.18, .98), (0, 2.32, .98), .09, 14), 'dark'); b.add(rbox((.30, .02, .05), .01), 'trim', (0, 2.235, .98))
    pushbar(c, .50, .98, .60, .115, .028, 2); [b.add(ring(.042, .012, 20, 8), 'metal', (s * .56, -2.20, .47), euler(0, 90, 0)) for s in (-1, 1)]; b.add(rbox((.16, .05, .05), .012), 'metal', (0, -2.20, .50))
    for s in (-1, 1): b.add(tube([(s * .93, .70, .33), (s * 1.0, .62, .335), (s * 1.0, -.62, .335), (s * .93, -.70, .33)], .026, 10, 4), 'trim')
    b.add(tube([(.97, -.95, 1.10), (1.0, -.93, 1.16), (.83, -.60, 1.78), (.82, -.58, 1.88)], .024, 10, 4), 'trim'); b.add(rbox((.036, .05, .05), .012), 'trim', (.82, -.60, 1.92))
    common(c, (.74, 1.17), None, None, 1.0, (1.06, 1.05), big=True, sens=False)


STYLE.update(micro=micro, hatch=hatch, coupe=coupe, taxi=taxi, limo=limo, patrol=patrol, rover=rover)


# ================================================================ utilitaires monovolumes
def vanshape(F, B, H, g, belt, nose_, cow, hdr, w=.955, roof=.80, hoodx=.84, tail_=.02, prow=.60, front=None, rear=None, crease=None, bt=.09, drop=.02, zr=.06, zf=.06, tum=.93):
    """Fourgon : capot court, pavillon droit, poupe verticale. cow et hdr : positions de l'auvent et du haut de pare-brise."""
    zk = H - .085; M = lerp(cow, hdr, .5); r = []
    r += [(F - .11, F - .14, nose_ - .10, nose_ - .13, hoodx - .10, belt * .72, .87, .88), (F - .27, F - .28, nose_ - .01, nose_ - .035, hoodx - .03, belt * .83, .95, .965), (lerp(F - .27, cow, .55), lerp(F - .28, cow, .6), lerp(nose_, belt, .45) + .01, lerp(nose_, belt, .45) - .01, hoodx, belt * .93, .965, 1.0)]
    r += [(cow - .18, cow, belt + .045, belt + .01, hoodx, belt - .02, .965, 1.0), (M - .12, M, lerp(belt, H, .60), lerp(belt, zk, .55), lerp(hoodx, roof, .55), belt, .965, 1.0), (hdr - .10, hdr, H - .035, zk - .045, roof + .005, belt + .005, .965, .998)]
    for t in (.12, .45, .78): r.append((lerp(hdr - .1, B + .28, t), lerp(hdr, B + .28, t), H if t < .7 else H - drop * .3, zk, roof, belt + .01, .967, 1.0))
    r += [(B + .20, B + .19, H - drop, zk - drop, roof, belt + .01, .955, .99), (B + .085, B + .075 + tail_, H - drop - .035, zk - drop - .035, roof - .02, belt + .005, .925, .945)]
    fr = dict(A=F, bow=.13, prow=prow, up=.05, low=.05); fr.update(front or {}); rr = dict(A=B, bow=.05, prow=.7, up=tail_ + .03, low=.03, span=H * .6, edge=.035); rr.update(rear or {}); cr = dict(belt=.35, top=.45, sill=.95, front=.35, rear=.6, deck=.6, hood=.4); cr.update(crease or {})
    return dict(rows=r, front=fr, rear=rr, sill=(g + zf, g, g + zr), bowtop=bt, crease=cr, sec=[(0, .945), (.13, .975), (.38, .990), (.63, 1.0), (.85, .990)], bulge=.022)


def van_base(c, cow, hdr, crest, cuts=(), rearglass=None, dl=None, k=.010, dip=.014, flare=.026, p=2.6, clad=.10, slot='trim', top=.075, **s):
    """Étapes communes des fourgons."""
    form(c, crest, k, dip, flare=flare, p=p, width=.10); f0 = dl if dl is not None else hdr - .62
    c.dlo(f0, cow - .13, list(cuts), top=top, low=.03, r=(.05, .05), pil=.055); screen(c, cow - .02, hdr + .02, bow=.10, pil=.05)
    b, a = c.wh[-1][0], c.wh[0][0]; h = c.g + clad; c.rocker(lambda f: h + .10 * smooth(a + .3, a + .75, f) + .07 * smooth(b - .3, b - .7, f), slot)
    if rearglass: tailglass(c, *rearglass)


def reardoors(c, z0, z1, x, hinges=3, glass=None, bars=False, handle=True):
    """Battants arrière : joint central, contour, charnières, crémone."""
    c.skin.groove(only(tag(lambda P: P[:, 0] + 0 - .0, .05), lambda P: (-P[:, 1] < c.B * .7) & (P[:, 2] > z0) & (P[:, 2] < z1)), .004, .012, .004)
    c.skin.groove(c.in_rear(fillet([(-x, z0), (x, z0), (x * .985, z1), (-x * .985, z1)], .05, 5)))
    if glass: c.glass(c.in_rear(fillet([(glass[2], glass[0]), (glass[3], glass[0]), (glass[3] * .97, glass[1]), (glass[2], glass[1])], .04, 4)))
    for i in range(hinges):
        z = lerp(z0, z1, (i + .5) / hinges); c.cr.put(c.bag, rbox((.042, .022, .012), .005), x + .004, z, 'trim', .006, sym=True); c.cr.put(c.bag, disc(.013, .030, .003, 10), x + .012, z, 'metal', .012, up=(1, 0, 0), sym=True)
    if handle:
        z = lerp(z0, z1, .30); c.cr.put(c.bag, rbox((.030, .10, .010), .006), .075, z, 'trim', .004); c.cr.strip(c.bag, [(.075, z - .07), (.075, z + .07)], .016, .018, 'metal', .012, .03)
        for zz in (z0 + .06, z1 - .06): c.cr.put(c.bag, rbox((.016, .03, .010), .004), .075, zz, 'metal', .004)
        c.cr.strip(c.bag, [(.075, z0 + .05), (.075, z1 - .05)], .010, .010, 'metal', .004, .10)


def step(c, w=.55, z=None):
    """Marchepied arrière antidérapant et crochet."""
    z = z or c.g + .12; y = -c.cr.at(0, z + .05)[0][1]; b = c.bag; b.add(rbox((w, .055, .022), .008), 'trim', (0, -y + .01, z)); [b.add(rbox((w * .95, .004, .003), .001), 'metal', (0, -y - .02 + i * .018, z + .023)) for i in range(4)]
    b.add(rbox((.035, .05, .035), .008), 'metal', (0, -y + .02, z - .05)); b.add(disc(.025, .02, .008, 14), 'metal', (0, -y + .075, z - .03))


def ribs(c, pts, w=.030, h=.007, slot='paint'):
    """Nervures de panneau embouties."""
    for p in pts: c.cs.strip(c.bag, p, w, h, slot, -.0015, .12, .45, sym=True)


def slider(c, f0, f1, z):
    c.cs.strip(c.bag, [(f0, z), (f1, z)], .030, .012, 'trim', .0, .15, sym=True); c.cs.strip(c.bag, [(f0 + .01, z), (f1 - .01, z)], .010, .015, 'metal', .0, .15, sym=True)


def roofbox(c, f0, f1, w, h, slot='white', louv=True, r=.03):
    """Groupe de toit caréné à ouïes."""
    y = -(f0 + f1) / 2; l = abs(f1 - f0) / 2; z = c.ct.at(0, -y)[0][2] - .02; b = c.bag; q = lambda k, zz: fillet3(np.array([(-w * k, y - l * k * 1.0, zz), (w * k, y - l * k, zz), (w * k, y + l * k, zz), (-w * k, y + l * k, zz)]), .05)
    b.add(loft([q(1.05, z), q(1.04, z + .02), q(1, z + .03), q(.985, z + h * .75), q(.93, z + h), q(.90, z + h + .004)]), slot)
    if louv:
        for s in (-1, 1): b.add(ring(min(w, l) * .42, .012, 28, 8), 'trim', (0, y + s * l * .48, z + h + .006)); [b.add(rbox((min(w, l) * .40, .006, .004), .0015), 'dark', (0, y + s * l * .48, z + h + .006), euler(0, 0, a)) for a in (0, 60, 120)]; b.add(disc(min(w, l) * .38, .003, .001, 24), 'dark', (0, y + s * l * .48, z + h + .002))
        for i in range(6): b.add(rbox((w * .7, .004, .006), .002), 'trim', (0, y - l * .985, z + h * (.25 + i * .08)), euler(-20))


def V_(kind, xm, hdr, hw, wr, wh, shape, **k):
    spec(kind, xm, hdr, hw, wr, wh, **k); SHAPE[kind] = vanshape(hdr[1], hdr[0], hdr[3], hdr[2], **shape)


V_('van', 1.122, (-2.388, 2.193, .1484, 1.9624), .98, .36, (1.38, -1.38), dict(belt=1.06, nose_=.98, cow=1.50, hdr=.72, roof=.79))
V_('cargoVan', 1.145, (-2.679, 2.459, .149, 2.115), 1.01, .38, (1.525, -1.525), dict(belt=1.12, nose_=1.03, cow=1.74, hdr=1.02, roof=.83, prow=.66, drop=.01, crease=dict(belt=.2, top=.6)))
V_('minibus', 1.226, (-3.124, 2.883, .149, 2.45), 1.09, .40, (1.775, -1.775), dict(belt=1.10, nose_=1.02, cow=2.62, hdr=2.02, roof=.83, hoodx=.86, prow=.72, drop=.0, bt=.12, front=dict(bow=.17, up=.03), crease=dict(top=.4, front=.25)))
V_('service', 1.086, (-2.193, 2.024, .149, 1.99), .95, .35, (1.275, -1.275), dict(belt=1.05, nose_=.95, cow=1.36, hdr=.70, roof=.82, crease=dict(belt=.5, top=.6, front=.5)))
V_('medevac', 1.158, (-2.687, 2.524, .149, 2.36), 1.025, .38, (1.60, -1.60), dict(belt=1.14, nose_=1.03, cow=1.80, hdr=1.16, roof=.84, prow=.66))
V_('security', 1.143, (-2.530, 2.365, .199, 2.02), 1.01, .38, (1.50, -1.50), dict(belt=1.20, nose_=1.08, cow=1.56, hdr=1.02, roof=.80, prow=.70, crease=dict(belt=.8, top=.8, front=.8, hood=.8, rear=.8, deck=.8), front=dict(bow=.09)))
V_('prison', 1.226, (-2.862, 2.809, .209, 2.41), 1.09, .41, (1.775, -1.775), dict(belt=1.24, nose_=1.10, cow=2.02, hdr=1.46, roof=.86, prow=.72, crease=dict(belt=.6, top=.8, front=.6, rear=.8, deck=.8)))
V_('riotVan', 1.269, (-3.239, 2.96, .222, 2.46), 1.13, .43, (1.86, -1.86), dict(belt=1.36, nose_=1.16, cow=2.12, hdr=1.66, roof=.80, prow=.80, crease=dict(belt=.95, top=.9, front=.9, hood=.9, rear=.9, deck=.9, sill=1.), front=dict(bow=.08, up=.10, low=.12)), gap=.06)


def van(c):
    van_base(c, 1.50, .72, [(-2.4, 1.0), (-1.4, .99), (.5, .97), (1.6, .90), (2.2, .82)], [(.50, .02), (-.66, .02), (-1.36, .02)], (1.10, 1.78, .72, .66, .07), dl=-2.10, top=.07)
    doors(c, [1.30, .46], lean=.03); slab(c, fillet([(-.68, .27), (.44, .27), (.42, 3), (-.70, 3)], [.06, .06, 0, 0], 4)) if False else doors(c, [.46, -.70], lean=.03); c.handle(.62, .99); c.handle(.28, .995); slider(c, -2.0, -.72, .965)
    hood(c, 2.02, 1.46, bow=.12, z=.8); flap(c, -1.92, .86, .06, True); c.skin.groove(c.line([(.82, 1.92), (.84, .60), (.74, .54), (-.1, .54)], 'rear')); c.skin.groove(c.line([(1.84, .28), (1.82, .62), (1.88, .86)])); c.skin.groove(c.line([(-1.86, .30), (-1.88, .62)]))
    nose(c, 'haut'); tail(c, 'colonne', z=(.92, 1.72), u=(.92, 1.03)); reartrim(c, (.72, .88)); rack(c, -2.0, .35, h=.05, bars=2, x=.72, slot='trim') if False else None
    for s in (-1, 1): c.ct.strip(c.bag, [(s * .70, -2.05), (s * .70, .45)], .035, .022, 'trim', .0, .15)
    c.bag.add(loft([np.c_[np.full(12, x), 2.30 + oval(12, 2)[:, 0] * l, 1.925 + h + oval(12, 2)[:, 1] * .014] for x, l, h in [(-.66, .07, -.035), (-.5, .10, 0), (0, .11, .008), (.5, .10, 0), (.66, .07, -.035)]]), 'paint'); c.bar([(0, 1.845), (.16, 1.845)], .012, 'tail', 'rear', .0, .006)
    common(c, (1.26, 1.10), .56, -1.8, 1.52, (1.58, .92), big=True, wl=.56)


def cargovan(c):
    van_base(c, 1.74, 1.02, [(-2.7, .98), (-1.5, .98), (.7, .98), (1.9, .92), (2.5, .84)], flare=.022, dl=.42)
    doors(c, [1.54, .40], lean=.03); c.handle(.58, 1.03); d = fillet([(-.92, .28), (.32, .28), (.31, 1.94), (-.93, 1.94)], .07, 5); c.skin.groove(c.in_side(d)); c.handle(.18, 1.03); slider(c, -2.45, -.98, 1.10)
    c.pocket(c.in_side(fillet([(-.80, 1.24), (.20, 1.24), (.19, 1.82), (-.81, 1.82)], .06, 5)), .010, (-1, 0, 0), 'paint', 'paint', .012); c.pocket(c.in_side(fillet([(-2.46, 1.24), (-1.06, 1.24), (-1.06, 1.82), (-2.44, 1.82)], .06, 5)), .010, (-1, 0, 0), 'paint', 'paint', .012)
    ribs(c, [[(-2.36, 1.36 + i * .115), (-1.16, 1.36 + i * .115)] for i in range(4)]); c.panel(c.in_side(fillet([(-1.02, .56), (1.02, .56), (1.02, .66), (-1.02, .66)], .02, 3)), 'trim', .010)
    hood(c, 2.28, 1.70, bow=.12, z=.8); flap(c, 1.28, .82, .05, True); reardoors(c, .52, 1.96, .84, 3, (1.24, 1.78, .10, .70)); c.skin.groove(c.line([(2.06, .28), (2.04, .62), (2.12, .90)])); nose(c, 'haut', pat='nid'); tail(c, 'colonne', z=(.72, 1.30), u=(.92, 1.03)); c.cr.put(c.bag, plate(), .40, .70, None, .004) if False else c.cr.put(c.bag, plate(.24), -.42, .66, None, .003); step(c, .70)
    z = rack(c, -2.45, .60, h=.075, bars=4, x=.74); [c.bag.add(rod((x, -.45, z + .05), (x, 2.35, z + .05), .026, 10), 'metal' if x < 0 else 'second') for x in (-.42, .30, .37)] if False else None
    common(c, (1.50, 1.20), .84, None, 1.76, (1.72, 1.0), big=True, wl=.58)


def minibus(c):
    van_base(c, 2.62, 2.02, [(-3.1, .96), (-1.7, .96), (1.7, .95), (2.9, .86)], [(1.90, .0), (1.12, .0), (.30, .0), (-.52, .0), (-1.34, .0), (-2.16, .0)], (1.28, 2.10, .80, .74, .07), dl=-2.86, top=.13, k=.008, clad=.12)
    for s in (0,): slab(c, fillet([(1.16, .26), (1.88, .26), (1.88, 3), (1.16, 3)], [.05, .05, 0, 0], 4)); c.cs.strip(c.bag, [(1.52, .30), (1.52, 1.10)], .012, .004, 'dark', .0, .1, sym=True)
    doors(c, [2.40, 1.92], lean=.0, r=.04); c.handle(2.06, .98, .06); c.handle(1.32, 1.0, .05); c.panel(c.in_side(fillet([(-2.92, .74), (1.05, .74), (1.05, .86), (-2.92, .86)], .02, 3)), 'second', .001)
    for f in (-.9, -.2, .5): c.skin.groove(c.in_side(fillet([(f - .30, .34), (f + .30, .34), (f + .30, .64), (f - .30, .64)], .03, 3))); c.cs.put(c.bag, disc(.016, .004, .001, 14), f + .24, .58, 'metal', .0, sym=True)
    hood(c, 2.72, 2.60, bow=.17, z=.8) if False else c.skin.groove(c.line([(0, .93), (.78, .93), (.90, .80)], 'front')); nose(c, 'haut'); tail(c, 'colonne', z=(.72, 1.22), u=(.90, 1.02)); reartrim(c, (.62, .78)); c.skin.groove(c.in_rear(fillet([(-.7, .86), (.72, .86), (.72, 1.14), (-.7, 1.14)], .03, 3)))
    for i in range(6): c.bar([(0, .90 + i * .040), (.62, .90 + i * .040)], .020, 'trim', 'rear', .0, .012, step=.08)
    h = c.ct.at(0, 1.96)[0]; b = c.bag; b.add(rbox((.62, .06, .085), .02), 'trim', (0, -1.93, h[2] + .010)); b.add(rbox((.56, .004, .058), .002), 'dark', (0, -1.992, h[2] + .012))
    for i in range(11): b.add(rbox((.018 if i % 3 else .030, .003, .034 if i % 2 else .040), .002), 'neon', (-.45 + i * .09, -1.996, h[2] + .012))
    roofbox(c, -1.70, -.30, .62, .16); c.pocket(c.in_top(fillet([(-.4, .35), (.36, .35), (.36, 1.0), (-.4, 1.0)], .05, 4), 2.2), .012, (0, 0, 1), 'second', 'trim')
    common(c, (2.38, 1.24), None, -2.4, 2.62, (2.28, .92), big=True, wl=.60)


def ladder(b, x, y0, y1, z, w=.20, slot='amber'):
    """Échelle coulissante à barreaux striés."""
    for s in (-1, 1): b.add(rbox((.014, (y1 - y0) / 2, .032), .006), slot, (x + s * w, (y0 + y1) / 2, z)); [b.add(rbox((.018, .03, .036), .005), 'dark', (x + s * w, y, z)) for y in (y0, y1)]
    for i in range(int((y1 - y0) / .28)): b.add(rod((x - w, y0 + .16 + i * .28, z), (x + w, y0 + .16 + i * .28, z), .013, 8), 'metal')


def service(c):
    van_base(c, 1.36, .70, [(-2.2, .96), (-1.2, .96), (.4, .95), (1.4, .88), (2.0, .78)], (1.14, 1.72, .60, .54, .05) and (), dl=.02, k=.014, dip=.02, clad=.13)
    doors(c, [1.16, .0], lean=.03); c.handle(.18, .98); z = c.base_dlo
    for i, (a, b, u, v) in enumerate([(-1.96, -1.02, 1.04, 1.76), (-.96, -.10, 1.04, 1.76), (-.80, -.10, .36, .96)]):   # coffres latéraux
        q = fillet([(a, u), (b, u), (b, v), (a, v)], .04, 4); c.skin.groove(c.in_side(q)); m = (a + b) / 2; c.pocket(c.in_side(fillet([(m - .07, u + .05), (m + .07, u + .05), (m + .07, u + .11), (m - .07, u + .11)], .012, 3)), .022, (-1, 0, 0)); c.cs.strip(c.bag, [(m - .055, u + .085), (m + .055, u + .085)], .018, .010, 'metal', -.012, .04, sym=True)
        for f in (a + .10, b - .10): c.cs.put(c.bag, rbox((.030, .014, .008), .004), f, v - .004, 'trim', .004, sym=True)
    c.panel(c.in_side(fillet([(-2.02, .985), (-.06, .985), (-.06, 1.02), (-2.02, 1.02)], .004, 2)), 'second', .001); reardoors(c, .50, 1.80, .78, 3, (1.16, 1.66, .10, .62)); hood(c, 1.86, 1.34, bow=.12, z=.7); flap(c, 1.02, .78, .05, True)
    c.skin.groove(c.line([(1.72, .28), (1.70, .56), (1.76, .80)])); nose(c, 'mur'); tail(c, 'colonne', z=(.66, 1.12), u=(.90, 1.03)); c.cr.put(c.bag, plate(.24), -.40, .62, None, .003); step(c, .62)
    z = rack(c, -2.0, .40, h=.06, bars=4, x=.70, slot='trim'); ladder(c.bag, -.30, -.30, 2.02, z + .055); ladder(c.bag, .34, -.10, 1.80, z + .055, .16, 'metal')
    c.bag.add(rod((.68, .10, z + .06), (.68, 1.9, z + .06), .045, 14), 'second') if False else None; c.bag.add(disc(.055, .045, .012, 18), 'amber', (0, -.52, c.ct.at(0, .52)[0][2] + .04)); c.bag.add(disc(.062, .014, .004, 18), 'dark', (0, -.52, c.ct.at(0, .52)[0][2] + .006))
    common(c, (1.12, 1.14), None, None, 1.38, (1.40, .92), big=True, wl=.54)


def cross(b, p, n, k=.17, slot='neon'):
    """Croix d'urgence à six branches, simple, sans emblème."""
    R = frame(n); 
    for a in (0, 60, 120): b.add(rbox((k * .20, k, .004), .002), slot, p, R @ euler(0, 0, a))


def medevac(c):
    van_base(c, 1.80, 1.16, [(-2.7, 1.0), (-1.6, 1.0), (.8, 1.0), (2.0, .94), (2.5, .86)], (), dl=.56, clad=.12)
    doors(c, [1.60, .54], lean=.03); c.handle(.72, 1.05); d = fillet([(-.62, .28), (.46, .28), (.45, 2.12), (-.63, 2.12)], .08, 5); c.skin.groove(c.in_side(d)); c.handle(.32, 1.05); slider(c, -2.2, -.70, 1.16)
    c.glass(c.in_side(fillet([(-.48, 1.36), (.32, 1.36), (.31, 1.94), (-.49, 1.94)], .07, 5))); q = fillet([(-2.42, 1.42), (-.82, 1.42), (-.83, 1.94), (-2.42, 1.94)], .07, 5); c.glass(c.in_side(q)); c.skin.op(c.in_side(fillet([(-2.36, 1.42), (-.88, 1.42), (-.88, 1.74), (-2.36, 1.74)], .02, 3)), [(-.0006, -.003), (.0006, -.0034)], ['white', 'white'])
    c.panel(c.in_side(np.array([(-2.70, .84), (2.02, .84), (2.12, .91), (2.02, .98), (-2.70, .98)])), 'white', .001); c.cs.strip(c.bag, [(-2.55, .91), (1.96, .91)], .020, .004, 'neon', .001, .12, sym=True)
    for i in range(9): c.panel(c.in_side([(-2.50 + i * .48, .62), (-2.36 + i * .48, .62), (-2.24 + i * .48, .76), (-2.38 + i * .48, .76)]), 'second', .001) if -2.5 + i * .48 not in () and abs(-2.43 + i * .48 + 1.6) > .5 and abs(-2.43 + i * .48 - 1.6) > .5 else None
    p, n = c.cs.at(-1.62, 1.60, .006); cross(c.bag, p, n, .16); cross(c.bag, p * [-1, 1, 1], n * [-1, 1, 1], .16)
    reardoors(c, .52, 2.16, .84, 3, (1.36, 1.96, .10, .68)); hood(c, 2.34, 1.78, bow=.12, z=.8); flap(c, -2.2, .62, .055, True); nose(c, 'haut'); tail(c, 'colonne', z=(.72, 1.34), u=(.92, 1.03)); c.cr.put(c.bag, plate(.24), -.42, .68, None, .003); step(c, .78)
    # pavillon : carénage lumineux avant, rampe arrière, climatisation
    z = c.ct.at(0, .92)[0][2]; b = c.bag; b.add(loft([np.c_[np.full(16, x), -.90 + oval(16, 2.4)[:, 0] * l, z + h + oval(16, 2.4)[:, 1] * t] for x, l, h, t in [(-.80, .10, -.02, .020), (-.72, .17, .015, .045), (0, .22, .035, .055), (.72, .17, .015, .045), (.80, .10, -.02, .020)]]), 'paint')
    for s in (-1, 1): [b.add(rbox((.066, .016, .024), .008), 'blue' if i % 2 else 'white', (s * (.16 + i * .15), -1.085 + i * .012, z + .028)) for i in range(4)]
    for s in (-1, 1): [b.add(rbox((.05, .010, .028), .006), 'blue' if i < 2 else 'amber', (s * (.30 + i * .13), 2.668, 2.235)) for i in range(3)]
    roofbox(c, -1.40, -.40, .46, .085); [c.cs.put(b, rbox((.07, .028, .012), .006), f, 2.10, 'blue', .004, sym=True) for f in (-2.3, .1)]
    common(c, (1.56, 1.26), None, -1.75, 1.82, (1.78, 1.04), big=True, wl=.58)


def armour(c, plates, z_b=.018):
    """Plaques rapportées, cintrées sur le flanc : chant chanfreiné, vis à chaque coin."""
    for q, slot in plates:
        A, B, C, D = A3(q); w = np.linalg.norm(B - A); h = np.linalg.norm(D - A); pt = lambda u, v: lerp(lerp(A, B, u), lerp(D, C, u), v); e = .012
        us = np.r_[0, 0, e / w, np.linspace(0, 1, max(4, int(w / .10)))[1:-1], 1 - e / w, 1, 1]; vs = np.r_[0, 0, e / h, np.linspace(0, 1, max(3, int(h / .10)))[1:-1], 1 - e / h, 1, 1]; V = []
        for i, u in enumerate(us):
            for j, v in enumerate(vs):
                o = i in (0, len(us) - 1) or j in (0, len(vs) - 1); m = i in (1, len(us) - 2) or j in (1, len(vs) - 2); p, n = c.cs.at(*pt(u, v), 0.); V.append(p + n * (-.010 if o else z_b - .006 if m else z_b))
        F = grid_faces(len(us), len(vs)); V = np.array(V); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]).sum(0); c.bag.add((V, F if n[0] > 0 else F[:, ::-1]), slot, sym=True, angle=30)
        for u in (.03 / w, 1 - .03 / w):
            for v in (.03 / h, .5, 1 - .03 / h): c.cs.put(c.bag, bolt(.010, .005), *pt(u, v), None, z_b, sym=True)


def security(c):
    van_base(c, 1.56, 1.02, [(-2.5, 1.10), (-1.4, 1.10), (.6, 1.10), (1.6, 1.04), (2.4, .98)], (), dl=.44, k=.018, dip=.0, p=3.2, clad=.14, top=.10)
    doors(c, [1.36, .42], lean=.0, r=.03); c.handle(.58, 1.10); d = fillet([(-1.02, .40), (.32, .40), (.32, 1.86), (-1.02, 1.86)], .04, 3); c.skin.groove(c.in_side(d)); c.handle(.18, 1.08)
    armour(c, [([(-.92, .50), (.22, .50), (.22, .98), (-.92, .98)], 'paint'), ([(-.92, 1.18), (.22, 1.18), (.22, 1.76), (-.92, 1.76)], 'paint'), ([(-2.40, 1.18), (-1.12, 1.18), (-1.12, 1.76), (-2.36, 1.76)], 'paint'), ([(.54, .50), (.98, .50), (1.14, .98), (.54, .98)], 'paint')])
    c.glass(c.in_side(fillet([(-.62, 1.40), (-.08, 1.40), (-.08, 1.56), (-.62, 1.56)], .03, 3)), .022, 'metal') if False else None
    for f in (-1.90,): c.pocket(c.in_side(fillet([(f - .24, 1.32), (f + .24, 1.32), (f + .24, 1.62), (f - .24, 1.62)], .02, 3)), .020, (-1, 0, 0)); [c.cs.strip(c.bag, [(f - .22, 1.355 + i * .046), (f + .22, 1.355 + i * .046)], .030, .010, 'trim', -.006, .2, sym=True) for i in range(6)]
    c.panel(c.in_side([(-2.50, 1.03), (.40, 1.03), (.40, 1.08), (-2.50, 1.08)]), 'second', .001); reardoors(c, .56, 1.80, .82, 4, (1.40, 1.60, .22, .62)); hood(c, 2.18, 1.52, bow=.09, z=.8); flap(c, -2.0, .82, .06, True); nose(c, 'mur', pat='barreaux'); tail(c, 'colonne', z=(.72, 1.12), u=(.90, 1.02)); c.cr.put(c.bag, plate(.24), -.42, .72, None, .003); step(c, .74)
    beacons(c, .78, .52); pushbar(c, .38, 1.0, .62, .10, .030, 2); common(c, (1.30, 1.28), None, None, 1.58, (1.60, 1.0), big=True, sens=False, wl=.52)
    for f in (-.2, -1.4): c.ct.put(c.bag, disc(.13, .035, .012, 24), 0, f, 'trim', .015); c.ct.put(c.bag, disc(.09, .012, .005, 20), 0, f, 'dark', .048)


def prison(c):
    van_base(c, 2.02, 1.46, [(-2.9, 1.14), (-1.8, 1.14), (1.0, 1.14), (2.2, 1.08), (2.8, .98)], (), dl=.86, k=.016, dip=.0, p=3., clad=.15, top=.11)
    doors(c, [1.80, .84], lean=.0, r=.03); c.handle(1.00, 1.14); c.skin.groove(c.line([(.70, .2), (.70, 2.6)])); b = c.bag
    for i, f in enumerate((-2.28, -1.52, -.76, .0)):   # cellules : jour étroit, barreaux, cadre boulonné
        q = fillet([(f - .27, 1.62), (f + .27, 1.62), (f + .27, 1.88), (f - .27, 1.88)], .03, 3); c.pocket(c.in_side(q), .035, (-1, 0, 0), 'glass', 'dark'); c.cs.strip(b, fillet([(f - .30, 1.59), (f + .30, 1.59), (f + .30, 1.91), (f - .30, 1.91)], .035, 3), .034, .012, 'trim', .0, .08, sym=True, closed=True)
        for k in range(7): c.cs.strip(b, [(f - .225 + k * .075, 1.60), (f - .225 + k * .075, 1.90)], .015, .015, 'metal', -.012, .2, sym=True)
        for s in (-1, 1): [c.cs.put(b, bolt(.008, .004), f + s * .30, z, None, .012, sym=True) for z in (1.60, 1.75, 1.90)]
    ribs(c, [[(f, 1.24), (f, 2.16)] for f in (-2.66, -1.90, -1.14, -.38, .42)], .045, .012); ribs(c, [[(-2.66, 1.40), (.50, 1.40)]], .035, .010); c.panel(c.in_side([(-2.80, .92), (1.72, .92), (1.72, 1.06), (-2.80, 1.06)]), 'second', .001)
    c.panel(c.in_side(fillet([(-1.24, .46), (.60, .46), (.60, .80), (-1.24, .80)], .03, 3)), 'trim', .008); reardoors(c, .60, 2.18, .90, 4, (1.62, 1.92, .16, .66)); [c.cr.strip(b, [(.22 + i * .09, 1.60), (.22 + i * .09, 1.94)], .016, .016, 'metal', .0, .2, sym=True) for i in range(5)]
    hood(c, 2.62, 1.98, bow=.12, z=.9); nose(c, 'mur', pat='nid'); tail(c, 'colonne', z=(.76, 1.24), u=(.92, 1.03)); c.cr.put(b, plate(.24), -.44, .74, None, .003); step(c, .82); beacons(c, 1.10, .56); roofbox(c, -1.9, -.9, .48, .10, 'trim'); pushbar(c, .40, .78, .56, .06, .026, 1) if False else None
    common(c, (1.76, 1.34), None, None, 2.04, (2.02, 1.06), big=True, wl=.60)


def riotvan(c):
    van_base(c, 2.12, 1.66, [(-3.2, 1.26), (-2.0, 1.26), (1.2, 1.26), (2.2, 1.20), (2.9, 1.08)], (), dl=1.06, k=.020, dip=.0, flare=.016, p=3.6, clad=.18, top=.16); b = c.bag
    doors(c, [1.90, 1.00], zb=.62, lean=.0, r=.03); c.handle(1.16, 1.27); d = fillet([(-.10, .62), (.86, .62), (.86, 2.16), (-.10, 2.16)], .04, 3); c.skin.groove(c.in_side(d)); c.handle(.70, 1.20)
    armour(c, [([(-.02, .72), (.78, .72), (.78, 1.14), (-.02, 1.14)], 'paint'), ([(-1.22, .72), (-.22, .72), (-.22, 1.16), (-1.22, 1.16)], 'paint'), ([(-3.02, 1.36), (-1.72, 1.36), (-1.72, 2.08), (-2.94, 2.08)], 'paint'), ([(-1.60, 1.36), (-.22, 1.36), (-.22, 2.08), (-1.60, 2.08)], 'paint'), ([(1.12, .72), (1.32, .72), (1.52, 1.14), (1.12, 1.14)], 'paint')], .022)
    for f, w in ((-2.32, .30), (-.91, .30), (.38, .26)):   # hublots blindés à volet et meurtrière
        c.glass(c.in_side(fillet([(f - w, 1.60), (f + w, 1.60), (f + w, 1.84), (f - w, 1.84)], .03, 3)), .034, 'metal', -.026); c.cs.put(b, ring(.034, .010, 18, 6), f, 1.46, 'metal', .026, sym=True); c.cs.put(b, disc(.026, .006, .002, 16), f, 1.46, 'dark', .024, sym=True); c.cs.strip(b, [(f - w - .04, 1.90), (f + w + .04, 1.90)], .030, .055, 'trim', .020, .3, sym=True)
    c.panel(c.in_side([(-3.12, 1.20), (.96, 1.20), (.96, 1.27), (-3.12, 1.27)]), 'second', .001); reardoors(c, .66, 2.14, .92, 4, (1.60, 1.84, .24, .66)); hood(c, 2.78, 2.06, bow=.08, z=.9); nose(c, 'mur', pat='barreaux'); tail(c, 'colonne', z=(.80, 1.20), u=(.90, 1.02)); c.cr.put(b, plate(.24), -.44, .80, None, .003); step(c, .84)
    # lame de dégagement à étançons
    y = -3.06; S = [(x, y + abs(x) * .06 + .02 * (z > .7), z) for x in () for z in ()]
    pr = [(.0, .30), (-.035, .36), (-.045, .52), (-.03, .66), (.02, .74), (.045, .73), (.0, .64), (-.012, .52), (.0, .38), (.03, .31)]
    b.add(loft([[(x, y + abs(x) * .07 + p, z) for p, z in pr] for x in np.linspace(-1.06, 1.06, 9)]), 'trim'); [b.add(prism([(-.02, .36), (.10, .40), (.13, .60), (0, .66)], .010, .003), 'trim', (x, y + abs(x) * .07 + .02, 0), np.stack([[0, 1, 0], [0, 0, 1], [1, 0, 0]], 1)) for x in np.linspace(-.9, .9, 7)]
    for s in (-1, 1): b.add(rod((s * .55, y + .06, .50), (s * .55, -2.80, .56), .040, 12), 'metal'); b.add(rod((s * .55, y + .06, .62), (s * .55, -2.78, .82), .022, 10), 'metal'); b.add(rbox((.05, .012, .05), .004), 'amber', (s * .98, y + .02, .66))
    for i in range(12): b.add(rbox((.030, .006, .045), .002), 'amber' if i % 2 else 'dark', (-.88 + i * .16, y + abs(-.88 + i * .16) * .07 - .044, .40), euler(0, 25, 0))
    # grille de pare-brise relevable, tourelle à projecteur et lanceur d'eau, rampes
    beacons(c, 1.30, .62); z = c.ct.at(0, .3)[0][2]; b.add(disc(.36, .030, .010, 36), 'trim', (0, -.30, z + .02)); b.add(lathe([(.30, .03), (.30, .10), (.26, .15), (.18, .175), (1e-6, .18)], 32), 'paint', (0, -.30, z)); [b.merge(bolt(.012, .006), (math.cos(a) * .325, -.30 + math.sin(a) * .325, z + .052)) for a in np.arange(12) * math.pi / 6]
    b.add(rod((0, -.42, z + .125), (0, -.98, z + .150), .042, 14), 'dark'); b.add(rod((0, -.94, z + .149), (0, -1.02, z + .152), .056, 14), 'metal'); b.merge(projector(.05), (.17, -.55, z + .12), euler(90)); b.add(rbox((.055, .10, .055), .012), 'dark', (.17, -.45, z + .12))
    for f in (-1.0, -2.2): c.ct.put(b, rbox((.34, .26, .030), .012), 0, f, 'paint', .02); c.ct.put(b, rbox((.06, .02, .03), .008), 0, f - .16, 'metal', .06)
    for s in (-1, 1):
        P, N = c.ct.path([(s * .74, .9), (s * .74, -2.7)], .08, .25); b.add(tube(np.concatenate([[P[0] - N[0] * .09], P, [P[-1] - N[-1] * .09]]), .018, 10), 'trim'); [b.add(rod(p, p - n * .09, .012, 8), 'trim') for p, n in zip(P[3:-2:4], N[3:-2:4])]; [b.merge(projector(.034), (s * (.62 + i * .13), -1.66, 2.36), euler(90)) for i in (0, 1)] if False else None
    common(c, (1.86, 1.50), None, None, 2.14, (2.24, 1.20), big=True, sens=False, wl=.56)


STYLE.update(van=van, cargoVan=cargovan, minibus=minibus, service=service, medevac=medevac, security=security, prison=prison, riotVan=riotvan)
