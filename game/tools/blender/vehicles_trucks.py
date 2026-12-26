"""Massilia v0.79 : camions. Cabine avancée issue d'une cage de subdivision, châssis complet, caisses et équipements."""
from vehicles_styles import *

SIDE = np.stack([[0, 1, 0], [0, 0, 1], [1, 0, 0]], 1).astype('f8')   # plaque dessinée en (y, z), épaisseur en x


def cabshape(F, B, H, g, w=.97, rake=.24, belt=1.42, tall=False, sharp=.6):
    zk = H - .13; r = []
    for f, ft, dz, xk, W in ((F - .12, F - .16, -.10, .80, .93), (F - .30, F - .40, -.02, .85, .985), (F - .62, F - .72, 0, .865, 1.0), (F - 1.0, F - 1.05, 0, .87, 1.0), (B + .34, B + .34, 0, .87, 1.0), (B + .16, B + .16, -.01, .865, .995), (B + .07, B + .07, -.05, .84, .97)):
        r.append((f, ft, H + dz, zk + dz, xk, belt, W * .985, W))
    return dict(rows=r, front=dict(A=F, bow=.13, prow=1.0, up=rake, low=.06, span=1.5, edge=.05), rear=dict(A=B, bow=.02, prow=1.4, up=.02, low=.02, span=1.2, edge=.03), sill=(g + .02, g, g), bowtop=.10, crease=dict(belt=.3, top=sharp, sill=.9, front=.45, hood=.45, rear=.8, deck=.8), sec=[(0, .95), (.10, .985), (.36, 1.0), (.68, 1.0), (.88, .998)], bulge=.012)


# avant, arrière, haut de cabine, haut hors tout, x avec rétroviseurs, demi-largeur, rayon, essieux, recul de cabine
T = dict(industrial=(2.867, -2.885, 2.55, 1.323, 1.14, .48, (1.725, -1.725), .97), truck=(3.148, -3.161, 2.55, 1.357, 1.175, .48, (1.875, -1.875, -.843), 1.005),
         cargoTruck=(3.691, -3.709, 2.62, 1.409, 1.225, .50, (2.175, -2.175, -1.10), 1.055), tanker=(3.804, -3.815, 2.55, 1.424, 1.24, .51, (2.225, -2.225, -1.1285), 1.07))


def cab(kind, style):
    F, B, H, xm, hw, wr, wh, wx = T[kind]; back = wh[0] - .66; g = .46; W = hw * .975
    s = dict(mx=xm, box=(W, back, F, g, H), hw=W, wr=wr, ww=.30, wx=wx, wheels=[(wh[0], wr, True)], gap=.075); d = cabshape(F, back, H, g, **style.get('shape', {}))
    c = Car(s, d); c.kind = kind; c.F, c.B2, c.back = F, B, back; crest = [(back, 1.30), (F, 1.26)]
    c.arches(.012, .10, 3.); c.skin.cut(lambda P: P[:, 2] - 1.30)
    c.settle(lambda P, N: c.bulge(P, N) + np.stack([.008 * smooth(.8, .95, P[:, 0] / W) * np.exp(-np.abs(P[:, 2] - 1.30) / .05), 0 * P[:, 0], 0 * P[:, 0]], 1), .33)
    # pare-brise panoramique, porte, custode
    q = fillet([(-W * 1.06, 1.36), (W * 1.06, 1.36), (W * 1.00, 2.20), (-W * 1.00, 2.20)], .09, 6); c.glass(c.in_front(q)); f1 = F - .50; f0 = back + .56
    c.dlo(f0, f1, (), top=.18, low=.02, r=(.07, .06)); dz = .74
    dp = fillet([(f0 - .10, 1.10), (f0 - .02, 1.02), (f1 + .02, dz), (f1 + .14, dz), (f1 + .17, 1.4), (f1 + .02, 2.38), (f0 - .10, 2.38)], [.05, .10, .10, .05, .2, .07, .07], 5); fn = c.in_side(dp); bd = c.base_dlo; c.skin.groove(tag(lambda P: np.where(bd(P) > .018, fn(P), 9.), .05)); c.handle(f0 + .10, 1.21, .075)
    if style.get('sleeper'): c.glass(c.in_side(fillet([(back + .12, 1.62), (back + .34, 1.62), (back + .34, 2.06), (back + .12, 2.06)], .05, 4)))
    # face : calandre, optiques, pare-chocs
    fr = lambda *a: np.array([(u * W, z) for u, z in a]); st = style.get('face', 0)
    if st == 0:
        a = fr((0, .92), (.66, .92), (.62, 1.24), (0, 1.24)); a[0, 0] = a[-1, 0] = -.2; c.intake(fillet(a, [0, .03, .04, 0], 4), .06, 'lames', .046, frame_=None); c.bar(fr((0, 1.29), (.90, 1.29)), .010, 'neon', lift=0)
        c.lamp(fillet(fr((.62, .60), (1.02, .60), (1.12, .76), (1.02, .84), (.64, .80)), .02, 4), [(*q, .034) for q in fr((.74, .70), (.88, .705))], [curve(fr((.66, .79), (.98, .82), (1.09, .76), (1.0, .63)))], .055, w=.010)
    elif st == 1:
        a = fr((0, .66), (.50, .66), (.60, .90), (.60, 1.24), (0, 1.24)); a[0, 0] = a[-1, 0] = -.2; c.intake(fillet(a, [0, .03, .05, .04, 0], 4), .07, 'nid', .060); [c.bar(fr((0, z), (.58, z)), .022, 'metal', lift=-.004, h=.012) for z in (.93, 1.08)]
        c.lamp(fillet(fr((.70, .62), (.94, .62), (1.00, 1.14), (.76, 1.14)), .02, 4), [(*q, .034) for q in fr((.825, .70), (.84, .80))], [fr((.80, .90), (.83, 1.11)), fr((.90, .90), (.93, 1.11))], .055, w=.012); c.bar(fr((.0, 1.30), (.55, 1.30)), .010, 'neon', lift=0)
    else:
        a = fr((0, .90), (.95, .90), (1.0, 1.24), (0, 1.24)); a[0, 0] = a[-1, 0] = -.2; c.panel(c.in_front(fillet(a, [0, .05, .05, 0], 4)), 'trim', -.004); [c.bar(fr((0, z), (.92, z)), .010, 'metal', lift=-.004, h=.007) for z in (.97, 1.04, 1.11, 1.18)]; c.bar(fr((0, .925), (.90, .925)), .008, 'neon', lift=-.003)
        for u in (.70, .86): c.cf.put(c.bag, projector(.050), *fr((u, .70))[0], None, .006, sym=True)
        c.lamp(fillet(fr((.60, .61), (.96, .61), (.98, .80), (.60, .80)), .03, 4), [], [], .03, shelf=0); c.bar(fr((.62, .835), (1.02, .835)), .014, 'head', lift=.0)
    a = fr((0, .52), (.50, .52), (.54, .66), (0, .66)); a[0, 0] = a[-1, 0] = -.2
    if st != 1: c.intake(fillet(a, [0, .02, .02, 0], 3), .05, 'barreaux', .055)
    c.cf.put(c.bag, plate(), 0, .80 if st != 1 else .565, None, .002); c.skin.groove(c.in_front(np.array([(-3, .88), (3, .88), (3, .2), (-3, .2)]))) if False else None; c.skin.groove(c.line(fr((0, 1.33), (1.0, 1.33)) if st else fr((0, 1.325), (1.0, 1.325)), 'front'))
    zr = lambda f: g + .10 + 0 * f; c.rocker(zr)
    # essuie-glaces, pare-soleil, feux de gabarit, marchepieds creusés
    for x0, x1 in ((-.16, .30), (.42, .84), (-.74, -.30)):
        for lift, w, sl, a in ((.012, .014, 'dark', 0), (.004, .012, 'trim', .22)):
            P, N = c.cf.path([(lerp(x0, x1, a), lerp(1.37, 1.60, a) - .02 * a), (x1, 1.58)], lift, .08); c.bag.add(sweep(P, flat(w, .010, .3), N), sl)
    P, N = c.cf.path([(-W * .92, 2.245), (W * .92, 2.245)], .03, .10); c.bag.add(sweep(P + [0, -.05, 0], [(-.055, -.02), (.035, .015), (.04, .030), (-.055, -.008)], N), 'trim')
    for x in (-.72, -.30, 0, .30, .72): c.ct.put(c.bag, blob((.035, .06, .018), 1), x, F - .52, 'amber', .012, up=(0, -1, 0))
    for i in range(3):
        z = .60 + i * .16; f = f1 - .03 - i * .045; c.pocket(c.in_side(fillet([(f - .30 if i == 0 else f - .30 + i * .04, z), (f + .06, z), (f + .06, z + .11), (f - .30 + i * .04, z + .11)], .015, 3)), .10, (-1, 0, 0)) if f - .30 > wh[0] + wr + .10 or i > 0 and False else None
    b = c.bag
    for s_ in (-1, 1):   # marches basses rapportées
        for i, z in enumerate((.50, .72)):
            y = -(wh[0] + wr + .28); b.add(rbox((.10, .15, .014), .006), 'metal', (s_ * (W - .05), y, z)); [b.add(rbox((.085, .006, .005), .002), 'dark', (s_ * (W - .045), y - .11 + k * .055, z + .015)) for k in range(5)]
        # rétroviseurs-caméras hauts sur potence, et rampe de maintien
        x0, z0 = W * .90, H - .34; f = F - .44; ex = xm - .055
        b.add(tube([(s_ * x0, -f, z0), (s_ * lerp(x0, ex, .6), -f - .05, z0 + .03), (s_ * ex, -f - .06, z0 - .02), (s_ * ex, -f - .06, z0 - .12)], .020, 10, 4), 'trim'); b.add(blob((.050, .06, .15), 2, .35), 'trim', (s_ * ex, -f - .05, z0 - .26)); b.add(disc(.024, .006, .002, 16), 'lens', (s_ * ex, -f + .012, z0 - .18), euler(-90)); b.add(rbox((.034, .004, .07), .003), 'glass', (s_ * ex, -f + .010, z0 - .29))
        b.add(tube([(s_ * (W + .000), -(back + .50), 1.20), (s_ * (W + .045), -(back + .50), 1.24), (s_ * (W + .035), -(back + .50), 1.90), (s_ * (W - .02), -(back + .50), 1.95)], .013, 8, 4), 'metal')
    b.add(lidar(1.1).arrays()[0:0] if False else disc(.05, .03, .01, 20), 'dark', (0, -F + .62, H + .02)); b.merge(lidar(.9), (0, -F + .62, H + .045)); c.ct.put(b, shark(1.), .45, back + .4, None, .0, up=(0, 1, 0))
    for x in (.30, .42): b.add(lathe([(.012, 0), (.014, .20), (.030, .30), (.042, .34), (.038, .342), (.01, .30)], 16), 'metal', (x * -1, -F + .95 - .0, H + .045), euler(90)); b.add(rbox((.02, .02, .03), .005), 'dark', (-x, -F + .92, H + .02))
    return c


def chassis(c, bed=1.0, tank='h2'):
    """Longerons en C, traverses, essieux, ressorts à air, réservoirs, pare-cycliste, ailes, feux."""
    b = c.bag; F, B, H, xm, hw, wr, wh, wx = T[c.kind]; f0, f1 = B + .06, F - .55; m, l = -(f0 + f1) / 2, (f1 - f0) / 2; z = bed - .17
    for s in (-1, 1):
        b.add(rbox((.010, l, .10), .003), 'dark', (s * .40, m, z)); [b.add(rbox((.036, l, .008), .003), 'dark', (s * .372, m, z + e * .095)) for e in (-1, 1)]
        for i in range(int(l * 2 / .30)): b.add(disc(.012, .006, .002, 6), 'metal', (s * .413, -(f0 + .2 + i * .30), z + (.05 if i % 2 else -.05)), euler(0, 90, 0))
    for t in np.linspace(.03, .92, 7): b.add(rbox((.37, .035, .05), .01), 'dark', (0, -lerp(f0, f1, t), z))
    b.add(rod((0, -(f1 - .4), z - .12), (0, -(wh[-1 if len(wh) == 2 else 1] + .1), wr + .02), .045, 12), 'metal')
    b.add(rbox((.26, .42, .20), .05), 'metal', (0, -(wh[0] + .35), z - .12)); [b.add(rbox((.265, .012, .21), .004), 'dark', (0, -(wh[0] + .05 + i * .10), z - .12)) for i in range(7)]
    for f in wh[1:]:
        b.add(rod((-wx + .12, -f, wr), (wx - .12, -f, wr), .065, 14), 'dark'); b.add(blob((.17, .20, .17), 2, .2), 'dark', (0, -f, wr))
        for s in (-1, 1):
            x = s * .52; b.add(lathe([(.10, 0), (.115, .03), (.10, .06), (.115, .09), (.10, .12), (.09, .15)], 20), 'tyre', (x, -f + .24, wr - .02)); b.add(rbox((.04, .34, .022), .006), 'metal', (x, -f + .02, wr - .05)); b.add(rod((x, -f - .22, wr - .03), (x, -f - .12, z + .08), .026, 10), 'metal')
            b.add(lathe([(.23 * wr / .48, -.02), (.24 * wr / .48, .0), (.24 * wr / .48, .07), (.20 * wr / .48, .09), (.08, .10)], 24), 'dark', (s * (wx - .11), -f, wr), euler(0, 90 * s, 0)); b.add(rod((x, -f + .10, wr + .12), (x, -f + .28, wr + .12), .055, 14), 'metal')
    c.suspended = True
    # ailes arrière en arc
    R = wr + .07; L = sorted(wh[1:]); ya, yb = L[0], L[-1]; t1 = np.radians(np.linspace(200, 90, 12)); t2 = np.radians(np.linspace(90, -20, 12)); arc = [(ya + math.cos(t) * R, wr + math.sin(t) * R) for t in t1] + [(yb + math.cos(t) * R, wr + math.sin(t) * R) for t in t2]
    top = bed - .075; arc = [(f, min(zz, top)) for f, zz in arc]
    for s in (-1, 1): b.add(sweep([(s * wx, -f, zz) for f, zz in arc], flat(.33, .012, .3), None if False else np.array([(0, -(f - np.clip(f, ya, yb)) * 1., max(zz - wr, .02)) for f, zz in arc])), 'trim'); b.add(rbox((.16, .006, .17), .003), 'tyre', (s * wx, -(ya - R - .015), .40))
    # flanc : réservoirs, coffres, garde-corps
    a, d = wh[0] - wr - .20, L[-1] + wr + .22; mid, h = (a + d) / 2, (a - d) / 2
    if h > .25:
        for s in (-1, 1):
            r = .23
            if s > 0 or tank == 'h2':
                b.add(lathe([(1e-6, -h * .96), (r * .55, -h * .95), (r * .9, -h * .86), (r, -h * .74), (r, h * .74), (r * .9, h * .86), (r * .55, h * .95), (1e-6, h * .96)], 28), 'metal' if s > 0 else 'second', (s * (hw - .30), -mid, .62), euler(90))
                for e in (-.62, 0, .62): b.add(lathe([(r + .002, -.025), (r + .010, -.022), (r + .010, .022), (r + .002, .025)], 28), 'dark', (s * (hw - .30), -mid + e * h, .62), euler(90)); b.add(rbox((.05, .025, .16), .006), 'dark', (s * .47, -mid + e * h, z - .06))
                b.add(disc(.045, .03, .008, 14), 'trim', (s * (hw - .16), -mid - h * .5, .80), euler(0, 35 * s, 0))
            else:
                b.add(rbox((.20, h * .92, .21), .02), 'trim', (s * (hw - .28), -mid, .64)); [b.add(rbox((.008, .010, .17), .003), 'metal', (s * (hw - .078), -mid - h * .8 + i * h * .8 / 5, .64)) for i in range(10)]
            for zz in (.42, .60) if tank != 'jupe' else (): b.add(rbox((.012, h * .98, .040), .006), 'metal', (s * (hw - .035), -mid, zz))
    # poutre anti-encastrement, feux, plaque, attelage
    y = -B - .05; b.add(rbox((hw * .92, .035, .055), .012), 'trim', (0, y, .50)); [b.add(rbox((.02, .05, .16), .005), 'dark', (s * .40, y - .04, .62)) for s in (-1, 1)]
    for s in (-1, 1):
        b.add(rbox((.20, .028, .060), .012), 'dark', (s * (hw - .28), y - .02, .68))
        for i, sl in enumerate(('tail', 'tail', 'amber', 'white')): b.add(rbox((.040, .010, .042), .008), sl, (s * (hw - .43 + i * .095 * 1), y + .014, .68)); b.add(ring(.030, .003, 14, 5), 'metal', (s * (hw - .43 + i * .095), y + .025, .68), euler(90))
        b.add(prism(fillet([(-.045, -.045), (.045, -.045), (0, .04)], .006, 2), .003, .001), 'tail', (s * .52, y + .038, .50), euler(90))
    b.merge(plate(), (0, y + .040, .50), np.stack([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], 1).astype('f8')); b.add(disc(.05, .05, .012, 16), 'metal', (0, y - .0, .66), euler(90))
    # flexibles cabine-caisse
    for i, sl in enumerate(('tail', 'blue', 'amber')):
        t = np.linspace(0, 1, 60); x = -.22 + i * .07; cb = c.back; P = np.c_[x + .028 * np.cos(t * 50), -(cb + .02) + .16 * t + .0, bed + .30 - .22 * np.sin(t * np.pi) + .028 * np.sin(t * 50)]; b.add(tube(P, .007, 5), 'dark' if i == 1 else 'trim')


def boxbody(c, z0, z1, f0, f1, w, style):
    b = c.bag; m, l = -(f0 + f1) / 2, (f1 - f0) / 2; h = (z1 - z0) / 2; zc = (z0 + z1) / 2
    if style == 'tole':   # flancs nervurés en vraie tôle ondulée
        p = .16; n = int(2 * l / p); y0 = m - n * p / 2; prof = [(0, 0), (.055, 0), (.075, .022), (.140, .022), (.16, 0)]; ys = [(y0 + i * p + a, d) for i in range(n) for a, d in prof[:-1]] + [(y0 + n * p, 0)]
        for s in (-1, 1):
            V = [(s * (w - .030 + d), y, z) for y, d in ys for z in (z0 + .07, z1 - .07)]; F = grid_faces(len(ys), 2, flip=s < 0); b.add((np.array(V), F), 'second', angle=30)
            for z in (z0 + .05, z1 - .05): b.add(rbox((.026, l, .055), .008), 'metal', (s * (w - .022), m, z))
        for s in (-1, 1): [b.add(rbox((.035, .040, h), .008), 'metal', (s * (w - .030), m + e * (l - .035), zc)) for e in (-1, 1)]
        b.add(rbox((w - .04, l - .02, h - .02), .02), 'second', (0, m, zc)); [b.add(rbox((w - .05, .020, .010), .004), 'metal', (0, m + t * l, z1 - .002)) for t in np.linspace(-.88, .88, 8)]
        [b.add(rbox((w * .9, .010, .02), .004), 'metal', (0, m - l + .002, z0 + .25 + i * .30)) for i in range(int(h * 2 / .34))]
    else:                 # caisse isotherme lisse, arêtes rondes, panneaux affleurants
        S = lambda k, y: np.array([(x * k, y, zc + (z - zc) * k) for x, z in fillet([(-w, z0), (w, z0), (w, z1), (-w, z1)], [.02, .02, .11, .11], 5)]); b.add(loft([S(.97, m - l), S(.992, m - l + .02), S(1, m - l + .05), S(1, m + l - .04), S(.992, m + l - .01), S(.975, m + l)]), 'second')
        for s in (-1, 1):
            for i in range(4): b.add(rbox((.005, .004, h - .10), .0015), 'dark', (s * (w + .0008), m - l * .6 + i * l * .4, zc - .02))
            b.add(rbox((.014, l - .02, .045), .006), 'metal', (s * (w + .002), m, z0 + .06)); b.add(rbox((.006, l - .10, .010), .003), 'neon', (s * (w + .004), m, z0 + .16)); b.add(rbox((.006, l * .97, .11), .004), 'paint', (s * (w + .002), m, zc - .15))
            [b.add(rbox((.010, .045, .015), .004), 'amber', (s * (w + .010), m - l * .85 + i * l * .425, z0 + .06)) for i in range(5)]
    # battants, crémones, charnières
    y = m + l
    for s in (-1, 1):
        b.add(rbox((w * .475, .012, h - .09), .010), 'second', (s * w * .485, y + .006, zc)); b.add(rbox((w * .40, .006, h * .36), .006), 'second', (s * w * .485, y + .020, zc - h * .45)) if style == 'tole' else None
        for x in (.18, .72): b.add(rod((s * w * x, y + .035, z0 + .06), (s * w * x, y + .035, z1 - .06), .014, 10), 'metal'); [b.add(rbox((.030, .020, .022), .005), 'metal', (s * w * x, y + .028, z)) for z in (z0 + .10, lerp(z0, z1, .38), lerp(z0, z1, .7), z1 - .10)]; b.add(rbox((.07, .010, .018), .005), 'metal', (s * (w * x + .05), y + .046, lerp(z0, z1, .27)))
        for z in np.linspace(z0 + .18, z1 - .18, 4): b.add(rbox((.035, .020, .030), .006), 'trim', (s * (w - .035), y + .016, z))
        b.add(rbox((.05, .012, .018), .005), 'tail', (s * (w - .12), y + .012, z1 - .035)); b.add(rbox((.025, .012, h - .02), .006), 'metal', (s * (w - .022), y + .004, zc))
    b.add(rbox((w, .016, .040), .008), 'metal', (0, y + .002, z1 - .035)); b.add(rbox((w, .030, .045), .008), 'metal', (0, y, z0 + .02)); b.add(rbox((w * .96, l, .035), .008), 'dark', (0, m, z0 - .03))


def frigo(b, y, z, w=.62):
    b.add(rblock((w, .17, .30), .07, 5), 'second', (0, y, z)); b.add(rbox((w * .80, .012, .15), .01), 'dark', (0, y - .160, z + .02)); [b.add(rbox((w * .78, .010, .007), .003), 'metal', (0, y - .172, z - .10 + i * .034)) for i in range(8)]
    for s in (-1, 1): b.add(ring(.10, .008, 22, 6), 'metal', (s * w * .4, y - .176, z + .02), euler(90))


def industrial():
    c = cab('industrial', dict(shape=dict(sharp=.75, rake=.20), face=1)); chassis(c, 1.0, 'mix'); b = c.bag; F, B, H, xm, hw, wr, wh, wx = T['industrial']; f1, f0 = c.back - .72, B + .03; m, l = -(f0 + f1) / 2, (f1 - f0) / 2; w = hw * .985
    b.add(rbox((w, l, .035), .008), 'dark', (0, m, .925)); [b.add(rbox((w * .955 / 9, l - .03, .014), .004), 'wood', (-w * .955 + (i + .5) * w * 1.91 / 9, m, .968)) for i in range(9)]
    for s in (-1, 1):   # ridelles à panneaux
        for i in range(2):
            y = m - l / 2 + i * l; b.add(rbox((.018, l / 2 - .035, .16), .008), 'second', (s * (w - .020), y, 1.13)); [b.add(rbox((.008, l / 2 - .07, .016), .005), 'second', (s * (w + .002), y, 1.04 + k * .09)) for k in range(3)]; [b.add(rbox((.014, .018, .05), .004), 'metal', (s * (w + .004), y + e * l * .30, .97)) for e in (-1, 1)]
        [b.add(rbox((.026, .030, .21), .006), 'dark', (s * (w - .020), m + e * (l - .02), 1.12)) for e in (-1, 0, 1)]
    b.add(rbox((w - .04, .018, .16), .008), 'second', (0, m + l - .02, 1.13)); [b.add(rbox((w - .08, .008, .016), .005), 'second', (0, m + l, 1.04 + k * .09)) for k in range(3)]
    b.add(rbox((w, .020, .30), .01), 'dark', (0, m - l + .02, 1.24)); [b.add(rbox((w * .92, .010, .020), .005), 'metal', (0, m - l + .045, 1.06 + i * .09)) for i in range(5)]
    # grue articulée repliée au-dessus du plateau
    y = -(c.back - .34); A = 'amber'; b.add(rbox((.46, .22, .10), .02), 'dark', (0, y, 1.0)); b.add(lathe([(.23, 0), (.23, .06), (.19, .10), (.17, .55), (.20, .60), (.20, .68), (1e-6, .70)], 28), A, (0, y, 1.08)); [b.merge(bolt(.014, .008), (math.cos(a) * .205, y + math.sin(a) * .205, 1.145)) for a in np.arange(10) * math.pi / 5]
    p0, p1, p2 = A3((0, y + .02, 1.76)), A3((0, y + 1.05, 2.71)), A3((0, m + l - .42, 2.12))
    def beam(a, e, h, w_, sl, tp=.8):
        d = unit(e - a); R = np.stack([[1, 0, 0], np.cross(d, [1, 0, 0]), d], 1).astype('f8'); L = np.linalg.norm(e - a); q = fillet([(-w_, -h), (w_, -h), (w_, h), (-w_, h)], w_ * .35, 3); b.add(loft([np.c_[q * k, np.full(len(q), z * L)] for z, k in ((-.03, .9), (0, 1), (.5, .97), (.97, tp), (1.0, tp * .92))]), sl, a, R); return R
    beam(p0, p1, .115, .085, A); beam(p1, p2, .085, .068, A); beam(lerp(p1, p2, .55), lerp(p1, p2, 1.22), .055, .044, 'metal', .95); tip = lerp(p1, p2, 1.22)
    for q, r in ((p0, .13), (p1, .115)): b.add(disc(r, .105, .012, 24), 'dark', q, euler(0, 90, 0)); b.add(disc(r * .5, .118, .006, 12), 'metal', q, euler(0, 90, 0))
    for a, e in ((p0 + [0, .18, -.35], lerp(p0, p1, .62) + [0, .05, -.10]), (lerp(p0, p1, .55) + [0, .02, .13], lerp(p1, p2, .22) + [0, 0, .11])): b.add(rod(a, lerp(a, e, .58), .045, 14), 'dark'); b.add(rod(lerp(a, e, .55), e, .026, 12), 'metal')
    for s in (-1, 1): b.add(tube([p0 + [s * .10, .05, .02], lerp(p0, p1, .5) + [s * .105, .0, .10], p1 + [s * .12, 0, .06], lerp(p1, p2, .5) + [s * .085, 0, .05]], .011, 6, 6), 'trim')
    b.add(rod(tip, tip - [0, 0, .34], .008, 6), 'metal'); b.add(disc(.075, .030, .010, 18), 'dark', tip, euler(0, 90, 0)); b.add(rbox((.05, .035, .06), .012), A, tip - [0, 0, .38]); t = np.linspace(-1.9, 2.3, 14); b.add(tube(np.c_[np.sin(t) * .062, 0 * t, np.cos(t) * .062] + tip - [0, 0, .50], np.interp(t, [-1.9, 0, 2.3], [.016, .020, .008]), 8), 'metal')
    for s in (-1, 1): b.add(rbox((.09, .07, .055), .012), A, (s * (hw - .16), y, .98)); b.add(rod((s * (hw - .08), y, .95), (s * (hw - .08), y, .50), .045, 14), 'metal'); b.add(disc(.10, .018, .006, 18), 'dark', (s * (hw - .08), y, .48)); [b.add(rbox((.006, .02, .018), .002), 'dark', (s * (hw - .066), y - .05 + i * .05, .98)) for i in range(3)]
    # chargement : palettes, caisses sanglées, touret
    for x, yy, h_ in ((-.48, m + .12, .24), (.46, m + .30, .30)):
        [b.add(rbox((.055, .46, .014), .003), 'wood', (x - .30 + i * .15, yy, 1.10)) for i in range(5)]; [b.add(rbox((.36, .04, .04), .004), 'wood', (x, yy + e * .40, 1.045)) for e in (-1, 0, 1)]; b.add(rbox((.35, .44, h_), .015), 'trim', (x, yy, 1.12 + h_)); [b.add(rbox((.356, .022, h_ + .004), .004), 'metal', (x, yy + e * .25, 1.12 + h_)) for e in (-1, 1)]; [b.add(rbox((.30, .446, .006), .002), 'dark', (x, yy, 1.12 + h_ * k)) for k in (.5, 1.0, 1.5)]
    b.add(disc(.055, .045, .014, 18), 'amber', (0, -F + .86, H + .07)); return c


def truck():
    c = cab('truck', dict(shape=dict(sharp=.55, rake=.26), face=0, sleeper=True)); chassis(c, 1.0, 'mix'); F, B, H, xm, hw, wr, wh, wx = T['truck']; boxbody(c, .99, 2.86, B + .03, c.back - .16, hw * .985, 'tole'); b = c.bag
    z = c.ct.at(0, F - .80)[0][2]; b.add(rbox((.50, .10, .020), .010), 'dark', (0, -F + .86, z + .03)); [b.add(blob((.10, .070, .040), 2, .3), 'amber', (s * .34, -F + .86, z + .075)) for s in (-1, 1)]; return c


def cargo():
    c = cab('cargoTruck', dict(shape=dict(sharp=.4, rake=.34), face=2, sleeper=True)); chassis(c, 1.0, 'jupe'); F, B, H, xm, hw, wr, wh, wx = T['cargoTruck']; b = c.bag; boxbody(c, .99, 3.165, B + .03, c.back - .30, hw * .99, 'lisse'); frigo(b, -(c.back - .16), 2.86, .72)
    # déflecteur de toit et joues, jupes latérales
    y = lambda f: -f; rows = [(F - .62, H - .02, .55, .02), (F - .85, H + .06, .72, .10), (F - 1.25, H + .20, .84, .26), (c.back + .30, H + .33, .90, .40), (c.back + .06, H + .37, .90, .43)]
    S = []
    for f, z, k, h in catmull(rows, 3): q = fillet([(-hw * k, z - h), (hw * k, z - h), (hw * k * .97, z), (-hw * k * .97, z)], [.01, .01, min(.10, h * .6), min(.10, h * .6)], 4); S.append(np.c_[q[:, 0], np.full(len(q), y(f)), q[:, 1]])
    b.add(loft(S), 'paint'); [b.add(rbox((.05, .10, .012), .006), 'dark', (s * .30, y(F - 1.30), H + .235), euler(-14)) for s in (-1, 1)]
    for s in (-1, 1):
        b.add(prism(fillet([(y(c.back) - .02, 1.15), (y(c.back) + .20, 1.15), (y(c.back) + .20, H - .12), (y(c.back) - .02, H - .12)], .03, 3), .010, .004), 'paint', (s * (hw * .955), 0, 0), SIDE); a, d = wh[0] - wr - .10, max(wh[1:]) + wr + .13; m, l = -(a + d) / 2, (a - d) / 2
        b.add(prism(fillet([(m - l, .34), (m + l, .34), (m + l, .92), (m - l, .92)], .03, 3), .012, .005), 'trim', (s * (hw - .018), 0, 0), SIDE); [b.add(rbox((.004, l * .94, .010), .003), 'neon' if i == 0 else 'metal', (s * (hw - .004), m, .84 - i * .10)) for i in range(4)]; b.add(prism(fillet([(m - .17, .46), (m + .17, .46), (m + .17, .74), (m - .17, .74)], .02, 3), .014, .003), 'trim', (s * (hw - .012), l * .4, 0), SIDE)
    return c


def tanker():
    c = cab('tanker', dict(shape=dict(sharp=.6, rake=.22), face=1, sleeper=True)); chassis(c, 1.0, 'mix'); F, B, H, xm, hw, wr, wh, wx = T['tanker']; b = c.bag; f0, f1 = B + .16, c.back - .24; m, l = -(f0 + f1) / 2, (f1 - f0) / 2; rx, rz, zc = hw * .955, .74, 1.80
    o = oval(44, 2.35); P = [(l * 1.004, .10), (l * 1.0, .30), (l * .985, .55), (l * .955, .80), (l * .915, .94), (l * .87, 1.0)]; prof = [(-a, k) for a, k in P] + [(a, k) for a, k in P[::-1]]; S = lambda k, y, e=0: np.c_[o[:, 0] * (rx * k + e), np.full(44, m + y), zc + o[:, 1] * (rz * k + e)]; b.add(loft([S(k, y) for y, k in prof]), 'metal')
    for t in np.linspace(-.80, .80, 5): b.add(loft([S(1, t * l - .035, .001), S(1, t * l - .028, .014), S(1, t * l + .028, .014), S(1, t * l + .035, .001)], False, False), 'second' if abs(t) > .1 else 'dark')
    for s in (-1, 1): b.add(rbox((.05, l * .86, .13), .015), 'dark', (s * .46, m, 1.05)); [b.add(prism(fillet([(-.10, 0), (.10, 0), (.16, .22), (-.16, .22)], .01, 2), .014, .004), 'dark', (s * .62, m + t * l, .98), euler(0, 0, 0) @ SIDE) for t in (-.7, -.25, .25, .7)]
    zt = zc + rz; b.add(rbox((.26, l * .80, .012), .005), 'trim', (0, m, zt + .010)); [b.add(rbox((.25, .006, .005), .002), 'metal', (0, m - l * .78 + i * l * 1.56 / 24, zt + .024)) for i in range(25)]
    for t in (-.55, 0, .55): b.add(disc(.22, .045, .012, 28), 'metal', (0, m + t * l, zt + .035)); b.add(disc(.17, .018, .008, 24), 'trim', (0, m + t * l, zt + .090)); b.add(rod((-.17, m + t * l, zt + .115), (.17, m + t * l, zt + .115), .010, 8), 'metal'); [b.merge(bolt(.010, .006), (math.cos(a) * .195, m + t * l + math.sin(a) * .195, zt + .082)) for a in np.arange(8) * math.pi / 4]
    for s in (-1, 1):   # garde-corps rabattu, coffre de vannes, échelle, plaque orange vierge
        b.add(tube([(s * .36, m - l * .80, zt - .02), (s * .37, m - l * .78, zt + .11), (s * .37, m + l * .78, zt + .11), (s * .36, m + l * .80, zt - .02)], .014, 8, 3), 'metal'); [b.add(rod((s * .37, m + t * l, zt - .05), (s * .37, m + t * l, zt + .11), .009, 6), 'metal') for t in (-.4, 0, .4)]
        b.add(tube([(s * .80, m - l * .84, 1.02), (s * (hw - .05), m - l * .80, .985), (s * (hw - .05), m + l * .80, .985), (s * .80, m + l * .84, 1.02)], .050, 10, 3), 'dark')
    y = m + l
    for s in (-1, 1): b.add(tube([(s * .20 + .52, y + .03, .74), (s * .20 + .52, y + .05, 1.6), (s * .20 + .50, y - .05, zt - .20), (s * .20 + .34, y - .36, zt + .04)], .016, 8, 4), 'metal')
    [b.add(rod((.32, y + .045 - max(0, i - 5) * .03, .82 + i * .22), (.72, y + .045 - max(0, i - 5) * .03, .82 + i * .22), .012, 8), 'metal') for i in range(8)]
    b.add(rbox((.40, .10, .15), .02), 'trim', (-.52, y - .02, 1.02)); [b.add(disc(.055, .04, .010, 18), 'metal', (-.78 + i * .17, y + .10, 1.02), euler(90)) for i in range(4)]; [b.add(rbox((.050, .008, .010), .003), 'tail', (-.78 + i * .17, y + .145, 1.02)) for i in range(4)]
    b.add(prism(fillet([(-.15, -.11), (.15, -.11), (.15, .11), (-.15, .11)], .012, 3), .004, .002), 'amber', (-.52, y + .02, 1.42), euler(90)); [c.bag.add(rbox((.006, .12, .012), .003), 'amber', (s * (rx + .012), m + t * l, zc)) for s in (-1, 1) for t in (-.4, .4)]
    return c


TRUCKS = dict(industrial=industrial, truck=truck, cargoTruck=cargo, tanker=tanker)


def build(kind):
    c = TRUCKS[kind](); c.open_arches(); c.skin.bake(c.bag); return c.bag
