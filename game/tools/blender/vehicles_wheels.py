"""Massilia v0.79 : roues normalisées (rayon 1, demi-largeur 1, côté extérieur +X) et rotor des volants."""
from vehicles_core import *

ROT = np.stack([[0, 1, 0], [0, 0, 1], [1, 0, 0]], 1).astype('f8')   # axe Z des pièces → X de la roue


def tyre(b, w, r, rim, grooves=4, blocks=44, side=.10):
    """Pneu : flancs galbés, rainures circulaires, pavés d'épaule. Tout en vrai relief."""
    h = r - rim; prof = [(rim + .02 * r, -w * .80), (rim + h * .35, -w * .97), (rim + h * .62, -w), (r - h * .16, -w * .955), (r - h * .05, -w * .86)]
    zs = np.linspace(-w * .74, w * .74, grooves * 2 + 1); g = .020 * r; top = lambda z: r - .022 * r * (z / w) ** 2
    rows = [(*p, 0) for p in prof] + [(top(-w * .80), -w * .80, 1)]
    e = w * .035
    for k in range(grooves):
        z = -w * .74 + (k + .5) * w * 1.48 / grooves; rows += [(top(z) - 0, z - e * 2.2, 2), (top(z) - g, z - e * 1.7, 0), (top(z) - g, z + e * 1.7, 0), (top(z), z + e * 2.2, 2)]
    rows += [(top(w * .80), w * .80, 1)] + [(a, -z, 0) for a, z in prof[::-1]]
    n = blocks * 4; t = np.arange(n) * 2 * np.pi / n; V = []
    for i in range(n):
        q = i % 4; sip = q >= 2
        for a, z, m in rows:
            d = 0
            if m == 1 and sip: d = g * .9
            V.append((math.cos(t[i]) * (a - d), math.sin(t[i]) * (a - d), z))
    b.add((np.array(V), grid_faces(n, len(rows), True)), 'tyre', R=ROT, angle=32)


def rimbase(b, w, r, rim, slot='rim'):
    """Jante creuse : rebords, puits, face interne."""
    k = rim; b.add(lathe([(k * .985, -w * .80), (k * 1.045, -w * .84), (k * 1.05, -w * .88), (k * 1.0, -w * .90), (k * .955, -w * .84), (k * .90, -w * .5), (k * .87, 0), (k * .90, w * .55), (k * .955, w * .82), (k * 1.0, w * .885), (k * 1.05, w * .87), (k * 1.045, w * .82)][::-1], 72), slot, R=ROT)


def brake(b, r, w):
    """Disque ventilé percé et son bol ; l'étrier, fixe, appartient à la caisse."""
    x = -w * .10; R0, R1 = .30 * r, .545 * r; b.add(lathe([(R0, -.012 * r), (R1 - .004 * r, -.012 * r), (R1, -.008 * r), (R1, .008 * r), (R1 - .004 * r, .012 * r), (R0, .012 * r)], 60, closed=True), 'metal', (x, 0, 0), ROT)
    b.add(lathe([(R0 + .01 * r, .012 * r), (R0, .02 * r), (.20 * r, .06 * r), (1e-6, .06 * r)], 32), 'trim', (x, 0, 0), ROT)
    for i in range(20):
        a = i * math.pi / 10; q = (.37 + .045 * (i % 3)) * r + .02 * r; b.add(disc(.012 * r, .0005 * r, .0002, 6), 'dark', (x + .0123 * r, math.cos(a) * q, math.sin(a) * q), ROT)


def hub(b, w, r, x, n=5, cap='trim', R=.115):
    b.add(lathe([(.17 * r, x - .10 * r), (.17 * r, x - .012 * r), (.155 * r, x), (1e-6, x)], 40), 'rim', R=ROT)
    for i in range(n):
        a = i * 2 * math.pi / n + .31; c = (x, math.cos(a) * R * r, math.sin(a) * R * r); b.add(disc(.027 * r, .004 * r, .001 * r, 14), 'dark', c, ROT); b.add(disc(.019 * r, .017 * r, .003 * r, 6), 'metal', c, ROT)
    b.add(lathe([(.066 * r, x - .01 * r), (.066 * r, x + .012 * r), (.056 * r, x + .022 * r), (.046 * r, x + .024 * r), (.042 * r, x + .019 * r), (1e-6, x + .019 * r)], 28), cap, R=ROT); b.add(ring(.049 * r, .0035 * r, 28, 6), 'neon', (x + .023 * r, 0, 0), ROT)


def valve(b, w, r, rim):
    b.add(rod((w * .60, rim * .84, 0), (w * .80, rim * .79, 0), .011 * r, 8), 'metal')


def spoke(b, rows, n, slot='rim', phase=0., m=1):
    """Branches forgées. rows : (rayon, x, demi-largeur, épaisseur, dévers) ; section à nervure centrale."""
    R = catmull(rows, 4); sec = []
    for r, x, hw, th, sk in R:
        sec.append([(x - th, sk - hw), (x - th * .25, sk - hw * 1.04), (x, sk - hw * .72), (x - th * .20, sk - hw * .30), (x - th * .20, sk + hw * .30), (x, sk + hw * .72), (x - th * .25, sk + hw * 1.04), (x - th, sk + hw)])
    S = np.array([[(x, t, r) for x, t in s] for s, (r, *_ ) in zip(sec, R)]); V, F = loft(S, False, False)
    for i in range(n):
        for e in range(m): b.add((V, F), slot, R=euler(math.degrees(phase + i * 2 * math.pi / n)))


def wheel(style, lite=False):
    """lite : roue de secours, sans frein ni sculptures fines."""
    r, w = .34, .115; b = Bag(); rim = .70 * r; tyre(b, w, r, rim, 2 if lite else 4, 18 if lite else 44); rimbase(b, w, r, rim)
    if not lite: brake(b, r, w); valve(b, w, r, rim)
    if style == 0:   # cinq branches dédoublées, tournées
        for s in (-1, 1): spoke(b, [(.10 * r, w * .52, .030 * r, .07 * r, s * .035 * r), (.30 * r, w * .60, .024 * r, .055 * r, s * .060 * r), (.52 * r, w * .70, .020 * r, .045 * r, s * .095 * r), (.675 * r, w * .72, .028 * r, .05 * r, s * .135 * r)], 5)
        hub(b, w, r, w * .56)
    elif style == 1:  # turbine aérodynamique : pales en tôle galbée et anneau
        spoke(b, [(.12 * r, w * .50, .034 * r, .05 * r, 0), (.32 * r, w * .62, .050 * r, .03 * r, .03 * r), (.52 * r, w * .72, .068 * r, .025 * r, .10 * r), (.68 * r, w * .74, .078 * r, .03 * r, .20 * r)], 9)
        b.add(lathe([(.60 * r, w * .70), (.615 * r, w * .745), (.665 * r, w * .77), (.68 * r, w * .74)][::-1], 72), 'second', R=ROT); hub(b, w, r, w * .56, 5)
    else:            # voile plein boulonné, tout-terrain
        N = 8; b.add(lathe([(.665 * r, w * .60), (.62 * r, w * .66), (.58 * r, w * .66), (.52 * r, w * .50), (.34 * r, w * .42), (.26 * r, w * .52), (.17 * r, w * .56)][::-1], 64), 'metal', R=ROT)
        spoke(b, [(.15 * r, w * .56, .045 * r, .05 * r, 0), (.30 * r, w * .60, .034 * r, .05 * r, 0), (.50 * r, w * .66, .036 * r, .04 * r, 0), (.66 * r, w * .68, .055 * r, .04 * r, 0)], N)
        for i in range(16):
            a = i * math.pi / 8 + .196; b.add(disc(.017 * r, .012 * r, .002 * r, 6), 'gold', (w * .665, math.cos(a) * .60 * r, math.sin(a) * .60 * r), ROT)
        for i in range(N):
            a = (i + .5) * 2 * math.pi / N; e = np.stack([[0, math.cos(a), math.sin(a)], [0, -math.sin(a), math.cos(a)], [1, 0, 0]], 1)
            b.add(prism(fillet([(.33 * r, -.05 * r), (.49 * r, -.075 * r), (.49 * r, .075 * r), (.33 * r, .05 * r)], .02 * r, 3), .002, .0008), 'dark', (w * .475, 0, 0), e)
        hub(b, w, r, w * .60, 6, 'trim')
    b.transform(lambda V: V / [w, r, r]); return b
