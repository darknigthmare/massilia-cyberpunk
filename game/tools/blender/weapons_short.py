"""Armes de poing et pistolets-mitrailleurs. Cotes en mm, bouche dans l'axe y = 18."""
import math
ARMS = {}


def arm(name):
    def reg(f): ARMS[name] = f; return f
    return reg


def lamp(w, z0, z1, y=-24, glow='neon'):
    """Module bas : corps strié, collerette, lentille."""
    w.loft('dark', [(z0, y, 11, 8, 3), (z0 + 4, y, 12.4, 9.4, 3.4), (z1 - 4, y, 12.4, 9.4, 3.4), (z1, y, 11, 8.6, 3)], .6); w.lathe('metal', [(0, 8), (5, 8.4), (5, 6.6), (1, 5.4), (1, 0), (0, 0)], (0, y, z1 - 1), 'z', 24, .35); w.lens((0, y, z1 + 1.6), 6.4, 1, glow, .12)
    w.ribs('trim', z0 + 6, z1 - 6, 5, y, 5.5, 12.3, .7); w.screw(0, y - 9.4, (z0 + z1) / 2, 3, 'y', 'metal', -1)


@arm('pistol')
def pistol(w):
    # Pistolet de service : glissière facettée, carcasse sombre, lampe basse.
    w.ext('paint', [(-76, 1), (88, 1), (92, 6, 2), (92, 26, 3), (84, 33.5), (-60, 33.5), (-76, 27, 2)], 13.6, 0, .55, 2, (4.2, 4.6),
          [w.para(-60 + i * 6.4, 17, 1.0, 14, 2.6, 3, e * 14.4, .3) for i in range(6) for e in (1, -1)] + [w.para(62 + i * 6.4, 17, 1.0, 12, 2.2, 3, e * 14.4, .3) for i in range(3) for e in (1, -1)] + [w.r_box((10, 26, 4), (9, 9, 20)), w.para(38, 24, 9, 3.2, 2, 40)])
    w.ext('metal', [(-14, 15), (23.5, 15), (23.5, 31.8, 1), (-14, 31.8, 1)], 9.4, 1.6, .5, 1); w.box('dark', (7, 28, -10), (4, 2.6, 3), .5); w.box('metal', (0, 23.6, 38), (10, 4.5, 12), .5)
    w.pframe('trim', 90, led='neon'); w.grip(); w.trigger(); w.barrel(70, 97, 7.0, 18, 'metal', 4.2); w.barrel(70, 94.5, 4.2, 5.4, 'dark', 2)
    w.irons(-62, 82, 33.4); w.screws([(52, -7)], 12.4, 1.8)
    w.ext('metal', [(-26, -1), (2, -1), (4, 3.2, 1), (-20, 4.2, 1.5), (-28, 3, 1)], (14.6, -11), 0, .5, 2); w.ribs('metal', -25, -14, 4, 1.6, 1.6, -14.5, .5, 0, False, .2)
    lamp(w, 58, 88); w.code('white', 24, 7.4, -13.6, .7, 4); w.chevrons('second', 48, 8, 13.6, 3, .8, True)
    w.hands('grip', 'cup'); return (0, 18, 98)


@arm('pacifier')
def pacifier(w):
    # Dispersion non létale : corps trapu et rond, bouche large, témoins bleus.
    w.loft('paint', [(-78, 14, 12, 11, 5), (-70, 16, 16.5, 15, 7), (30, 17, 17.5, 16.5, 7), (58, 17, 16, 15.5, 7), (66, 17, 13, 13, 6)], .8, 2, [w.para(-50 + i * 7, 18, 1.2, 9, 2, 3, e * 18, .3) for i in range(5) for e in (1, -1)] + [w.para(16, 20, 26, 7, 4, 2.5, e * 17.6) for e in (1, -1)])
    w.plate('second', [(-8, 14, 1), (38, 14, 1), (41, 26, 1), (-4, 26, 1)], 15.6, 1.2, sym=True); w.screws([(-3, 17), (35.5, 23)], 16.8, 1.7)
    for i in range(3): w.both(lambda e: w.box('blue', (e * 17, 20, 6 + i * 9), (.9, 3, 2.6), .4))
    w.lathe('trim', [(0, 12), (6, 15.5), (30, 16.4), (36, 16.4), (39, 14.5), (39, 11), (10, 9), (10, 0), (0, 0)], (0, 18, 62), 'z', 32, .7, 2, [w._rotbox((0, 18, 84), (30, 1.4, 7), a) for a in (0, 60, 120)]); w.torus('blue', (0, 18, 99.4), 12.6, 1.3, 'z', 32); w.rings('metal', 78, 92, 2, 18, 16.3, .8); w.lens((0, 18, 76), 9, 1, 'blue', .3)
    w.pframe('trim', 66, 13.4, 3); w.grip(base='second'); w.trigger(style=1); w.led(-34, 20, -4.6, 13.4, .8, 'neon')
    w.rail(-58, 22, 33, 8); w.irons(-62, 52, 32.5, dot='blue', h=9); lamp(w, 58, 86, -24, 'blue'); w.mark('second', [[(-62 + i * 5, 6), (-59.5 + i * 5, 6), (-56.5 + i * 5, 10.5), (-59 + i * 5, 10.5)] for i in range(5)], 15.2, True)
    w.hands('grip', 'cup'); return (0, 18, 102)


@arm('nocturne')
def nocturne(w):
    # Discrétion : ligne basse et tendue, modérateur carré prolongeant la glissière, viseur reflex.
    w.ext('paint', [(-80, 2), (98, 2), (98, 31), (-46, 32), (-80, 24, 2)], 12.8, 0, .5, 2, (5, 4.4), [w.para(-66 + i * 5, 14, .9, 9, 3, 3, e * 13.6, .3) for i in range(7) for e in (1, -1)] + [w.r_box((10, 25, 6), (8, 8, 21)), w.r_box((0, 33, 60), (5, 2.2, 28))] + [w.para(66, 16, 24, 1, .6, 2, e * 13.6, .3) for e in (1, -1)])
    w.ext('metal', [(-14, 15), (26, 15), (26, 30.4, 1), (-14, 30.4, 1)], 8.8, 1.4, .5, 1)
    w.pframe('trim', 96, 11.8); w.grip(style=1); w.trigger(style=1)
    w.loft('dark', [(98, 17.5, 11, 13, 4), (101, 17.5, 11, 13, 4), (101.2, 17.5, 12.6, 14.6, 5), (238, 17.5, 12.6, 14.6, 5), (243, 17.5, 10.5, 12.5, 4)], .6, 2, [w.para(124 + i * 15, 17.5, 3.4, 5.5, 3, 1.4, e * 12.8) for i in range(7) for e in (1, -1)] + [w.r_box((0, 32.5, 170), (3.2, 2, 56))])
    w.lathe('metal', [(0, 6.5), (3, 6.5), (3, 4), (0, 4)], (0, 18, 241), 'z', 24, .3, 1, None, True); w.lathe('dark', [(0, 0), (0, 4), (.3, 4), (.3, 0)], (0, 18, 241.4), 'z', 12, 0); w.rings('metal', 100, 100.1, 1, 17.5, 9, 1)
    w.ext('dark', [(-60, 31), (-8, 31), (-10, 36, 1), (-58, 36, 1)], 9.5, 0, .5, 2); w.holo(-32, 32, 2, cy=52, reticle='tail'); w.box('tail', (0, 20, -80.3), (3, .8, .5), .2); w.led(24, 84, -5, 11.8, .5, 'tail')
    w.code('trim', -20, 8, -12.8, .8, 9, True); w.hands('grip', 'cup'); return (0, 18, 244)


@arm('bx-gabian-9')
def gabian9(w):
    # Fiable et léger : dessus blanc cassé en aile, ouïes en plumes.
    w.ext('paint', [(-74, 2), (84, 2), (90, 8, 3), (90, 22, 5), (74, 32, 6), (-50, 34, 8), (-74, 24, 3)], 13.4, 0, .7, 2, (4, 5), [w.para(-58 + i * 5.6, 13 + i * .8, .9, 8 + i * 1.1, 4 + i * .5, 3, e * 14.2, .3) for i in range(6) for e in (1, -1)] + [w.r_box((10, 26, 5), (9, 8, 20))])
    w.plate('second', [(-20, 8), (76, 7, 3), (83, 15, 3), (40, 19, 5), (-8, 13, 3)], 13.0, 1.0, sym=True); w.ext('metal', [(-13, 16), (24, 16), (24, 31.6, 1), (-13, 31.6, 1)], 9.2, 1.5, .5, 1); w.box('dark', (7, 28, -9), (4, 2.4, 3), .5)
    w.pframe('trim', 88); w.grip(base='second'); w.trigger(); w.barrel(68, 95, 7.2, 18, 'metal', 4.2); w.barrel(68, 92, 4, 5.6, 'metal', 2); w.irons(-60, 74, 33, dot='white')
    w.ext('metal', [(-30, 0), (0, 0), (3, 4, 1), (-24, 4.6, 2)], (14.4, -11), 0, .5, 2); w.screws([(56, -6)], 12.4, 1.8); w.ribs('trim', 58, 80, 6, -12.6, 2, 11.4, .8); w.chevrons('white', 58, 11.4, 14, 2, .7, True)
    w.hands('grip', 'cup'); return (0, 18, 96)


@arm('bx-craie-p7')
def craie(w):
    # Signature réduite : coque lisse façon instrument chirurgical, court manchon annelé.
    w.loft('paint', [(-76, 14, 8, 9, 5), (-66, 16, 12.4, 14, 7), (-20, 18, 13.8, 16, 8), (50, 17.5, 13, 15, 8), (74, 17.5, 12, 13.6, 7)], .7, 2, [w.r_box((10, 26, 6), (9, 7, 18))] + [w.para(-46, 17, 14, 7, 5, 2.4, e * 14) for e in (1, -1)], arc=3, ang=34)
    for i in range(5): w.both(lambda e: w.box('trim', (e * 12.3, 17, -56 + i * 5), (.9, 6.4, 1.3), .4, rot=('x', 18)))
    w.ext('metal', [(-11, 17), (23, 17), (23, 31.6, 1), (-11, 31.6, 1)], 9, 1.4, .5, 1)
    w.lathe('white', [(0, 13.2), (3, 14), (9, 14), (11, 13.2), (11, 0), (0, 0)], (0, 17.5, 72), 'z', 32, .6, 2); w.can(82, 18, 13.4, 106, 'trim', 0); w.torus('neon', (0, 18, 96), 12.6, .7, 'z', 32, 6)
    w.pframe('trim', 74, 12, 4, lug=False); w.grip(style=1, base='white'); w.trigger(); w.irons(-52, 62, 32.5, dot='white', h=6); w.led(20, 60, 12, 13, .7, 'neon'); w.mark('white', [[(40, 20), (46, 20), (46, 22), (40, 22)], [(42, 18), (44, 18), (44, 24), (42, 24)]], 13.1, True)
    w.lathe('metal', [(0, 0), (0, 3.4), (1.2, 3), (1.2, 0)], (-13.6, 6, -30), 'x', 14, .3); w.hands('grip', 'cup'); return (0, 18, 189)


def cylinder(w, z0, z1, y, r, n, slot='metal', cap='gold', flute=5.2):
    """Barillet cannelé, chambres visibles."""
    l = z1 - z0; w.lathe(slot, [(0, 0), (0, r - 1), (1.5, r), (l - 3, r), (l, r - 3), (l, 0)], (0, y, z0), 'z', 36, .6, 2, [w.r_lathe([(l * .28, flute), (l + 4, flute)], ((r + 1.2) * math.cos((k + .5) * math.tau / n + math.pi / 2), y + (r + 1.2) * math.sin((k + .5) * math.tau / n + math.pi / 2), z0), 'z', 12) for k in range(n)])
    for k in range(n):
        a = k * math.tau / n + math.pi / 2; p = ((r - 7) * math.cos(a), y + (r - 7) * math.sin(a), z0 - 1.6); w.lathe(cap, [(0, 0), (0, 5), (2.4, 5), (2.4, 0)], p, 'z', 14, .3); w.lathe('metal', [(-.5, 0), (-.5, 1.8), (.4, 1.8), (.4, 0)], p, 'z', 10, 0); w.lathe('dark', [(0, 0), (0, 4.6), (.5, 4.6), (.5, 0)], (p[0], p[1], z1 - .2), 'z', 14, 0)


@arm('bx-silex')
def silex(w):
    # Revolver de pierre taillée : canon à éclats, barillet nu, cadre massif.
    w.ext('paint', [(-66, 0, 4), (32, 0), (36, -12), (52, -14, 2), (102, -4, 2), (106, 4, 2), (106, 29), (98, 35), (40, 36), (-44, 36, 3), (-60, 26, 4), (-70, 14, 4)], 12.4, 0, .6, 2, (3.2, 3.6), [w.r_ext([(-24, -4, 2), (28, -4, 2), (28, 31.5, 2), (-24, 31.5, 2)], 40)])
    for i, (a, b, c) in enumerate(((40, 60, 15), (58, 82, 12), (78, 104, 14))): w.both(lambda e: w.ext('second' if i == 1 else 'paint', [(a, 8), (b - 3, 5), (b, 8 + c), (a + 6, 11 + c)], (3.2, 1.5), e * 12.4, .5, 1, (1.6, 2.2)))
    cylinder(w, -20, 25, 13.5, 21.5, 6); w.barrel(28, 113, 9, 18, 'metal', 5); w.lathe('metal', [(0, 0), (0, 3.4), (54, 3.4), (56, 2.4), (56, 0)], (0, 2, 34), 'z', 14, .4)
    w.loft('dark', [(40, 38, 4.5, 3, 1), (100, 37, 4.5, 3, 1)], .4, 1, [w.r_box((0, 40, 46 + i * 7), (6, 2, 1.6)) for i in range(8)]); w.irons(-46, 97, 35.5, dot='amber', h=8)
    w.ext('metal', [(-62, 18), (-50, 18), (-54, 30, 3), (-68, 40, 3), (-73, 37, 2), (-64, 27, 3)], 4.2, 0, .7, 2); w.ribs('metal', -72, -66, 3, 38.5, 1, 4.2, .3); w.ext('trim', [(-66, 1), (38, 1), (36, -16), (-62, -16), (-70, -8, 3)], 11.4, 0, .7, 2, (1.4, 1.8)); w.grip('wood', 'dark', base='metal'); w.trigger(blade='metal'); w.screws([(-34, -7), (32, -8)], 11.4, 2.4); w.screws([(-38, 26)], 12.4, 2.4); w.code('white', 62, -1, -12.4, .7, 6)
    w.hands('grip', 'cup'); return (0, 18, 113)


@arm('bx-veilleur')
def veilleur(w):
    # Impulsion courte : fourche de cuivre et bobines entre deux joues.
    w.ext('paint', [(-74, 2), (56, 2), (60, 8, 2), (56, 34), (-40, 35, 4), (-74, 26, 4)], 15, 0, .7, 2, (4, 4), [w.para(0, 22, 30, 5, 4, 3, e * 15.6) for e in (1, -1)] + [w.para(-56 + i * 6, 14, 1, 8, 2, 3, e * 15.8, .3) for i in range(4) for e in (1, -1)])
    w.both(lambda e: w.ext('paint', [(44, 4), (96, 10, 2), (112, 15, 3), (112, 21, 3), (96, 27, 2), (44, 32)], (3.4, 3.4), e * 13.4, .6, 2, (2, 1.6), [w.slotc(82, 18.5, 14, 2.6)])); w.both(lambda e: w.ext('gold', [(92, 14), (116, 16.5, 1), (116, 19.5, 1), (92, 22)], 1.4, e * 9.2, .4, 1))
    w.lathe('metal', [(0, 0), (0, 4.6), (52, 4.6), (56, 2), (56, 0)], (0, 18, 54), 'z', 18, .5); w.coil('neon', 60, 100, 6.4, 7, 1.2, (0, 18)); w.rings('dark', 58, 102, 5, 18, 7.4, 1.5); w.cell(-22, 24, 24, 7.6, glow='neon', win=2); w.led(-20, 22, 21.5, 12.4, 1.2)
    for e in (1, -1): w.tube('dark', [(e * 9, 32, 26), (e * 12, 36, 40), (e * 10, 33, 54), (e * 6, 24, 60)], 1.7, 8, 4)
    w.pframe('trim', 60, 13, 3); w.grip(base='second'); w.trigger(style=1); w.irons(-54, 44, 34, h=7); w.chevrons('second', -30, 9, 15, 3, .9, True); w.hands('grip', 'cup'); return (0, 18, 118)


@arm('alt-goeland')
def goeland(w):
    # Pistolet guidé : long nez fendu, antennes en ailes, viseur large.
    w.ext('paint', [(-80, 2), (106, 2), (114, 8, 2), (100, 18), (114, 24), (108, 33, 2), (-40, 36, 4), (-80, 26, 3)], 14.4, 0, .6, 2, (4, 5), [w.para(-66 + i * 6, 16, 1, 10, 3, 3, e * 15.2, .3) for i in range(5) for e in (1, -1)] + [w.r_box((11, 27, 2), (9, 8, 18)), w.para(62, 25, 22, 2.6, 2, 40)])
    w.ext('metal', [(-14, 17), (19, 17), (19, 33, 1), (-14, 33, 1)], 10, 1.4, .5, 1); w.both(lambda e: w.ext('second', [(36, 9), (92, 6, 2), (100, 12, 2), (50, 18, 2)], 1.6, e * 14.6, .5, 1, (.8, 1))); w.both(lambda e: w.ext('second', [(18, 33), (66, 31), (30, 42, 1), (12, 42, 1)], 1.3, e * 11.5, .45, 1))
    w.pframe('trim', 104, 13, led='neon'); w.grip(); w.trigger(style=1); w.barrel(80, 118, 6.4, 18, 'metal', 4); w.lens((0, 27.5, 108), 3.6, 1, 'lens', .3); w.lathe('metal', [(0, 4.2), (2.4, 4.2), (2.4, 3.4), (0, 3.4)], (0, 27.5, 106.5), 'z', 18, .3, 1, None, True)
    w.ext('dark', [(-62, 34), (-2, 34), (-6, 39, 1), (-58, 39, 1)], 10, 0, .5, 2); w.holo(-32, 35, 2, cy=56); lamp(w, 62, 98); w.screws([(56, -6)], 13, 1.8); w.code('white', 26, 6, -14.4, .7, 12); w.hands('grip', 'cup'); return (0, 18, 119)


@arm('alt-burin')
def burin(w):
    # Ciseau à froid : bloc court taillé en biseau, canon bas dans l'axe du poignet.
    w.ext('paint', [(-64, 0, 4), (30, 0), (34, -13), (72, -15, 2), (86, 0, 2), (82, 30), (60, 42, 2), (-36, 42, 3), (-62, 28, 4)], 15.6, 0, .8, 2, (5, 5), [w.r_ext([(-22, -5, 2), (25, -5, 2), (25, 37, 2), (-22, 37, 2)], 50)] + [w.para(48 + i * 9, 30, 1.8, 5, 3, 3, e * 16) for i in range(3) for e in (1, -1)])
    cylinder(w, -18, 22, 15, 24, 5, 'metal', 'tail', 6.4); w.plate('second', [(32, -6, 1), (70, -9, 1), (79, 2, 1), (76, 13, 1), (32, 13, 1)], 15.4, 1.6, sym=True); w.screws([(37, -1), (37, 8), (70, 8)], 17, 2.2)
    w.barrel(30, 91, 11, 18, 'metal', 6.4); w.brake(80, 18, 14, 16, 'dark', 2); w.ext('metal', [(-58, 20), (-46, 20), (-50, 34, 3), (-64, 46, 3), (-70, 42, 2), (-61, 31, 3)], 5, 0, .8, 2)
    w.ext('trim', [(-64, 1), (36, 1), (34, -16), (-60, -16), (-68, -8, 3)], 12.8, 0, .8, 2, (1.6, 2)); w.grip(base='second'); w.trigger(style=1); w.rail(-30, 54, 42, 8.6); w.irons(-38, 60, 42, dot='amber', h=9); w.led(-50, -30, 10, 15.6, 1.2); w.screws([(-34, -7)], 12.8, 2.6)
    w.mark('amber', [[(40 + i * 7, 15.5), (43 + i * 7, 15.5), (46 + i * 7, 20), (43 + i * 7, 20)] for i in range(5)], 15.6, True); w.hands('grip', 'cup'); return (0, 18, 97)


@arm('alt-oursin')
def oursin(w):
    # Oursin : sphère émettrice hérissée d'électrodes, non létale.
    w.loft('paint', [(-76, 14, 10, 10, 5), (-64, 17, 15.5, 16, 7), (20, 18, 16.5, 18, 8), (52, 18, 15.5, 17, 8), (60, 18, 12, 13, 6)], .8, 2, [w.para(-40 + i * 9, 18, 1.4, 10, 2, 3, e * 17, .4) for i in range(6) for e in (1, -1)], arc=2, ang=34)
    c = (0, 18, 84); w.lathe('dark', [(-24, 0), (-24, 11), (-18, 15), (-8, 18.5), (0, 19.5), (8, 18), (14, 14), (18, 9), (18, 0)], c, 'z', 32, .4); w.rings('metal', 62, 66, 2, 18, 14.6, 1.6); w.torus('neon', c, 19.6, 1.2, 'z', 36, 6)
    for i in range(3):
        t = [.35, .85, 1.35][i]; m = [5, 9, 12][i]
        for k in range(m):
            a = math.tau * (k + .5 * i) / m; d = (math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)); L = [40, 35, 31][i]; w.tube('gold' if i == 0 else 'metal', [tuple(c[q] + d[q] * 15 for q in range(3)), tuple(c[q] + d[q] * L * .8 for q in range(3)), tuple(c[q] + d[q] * L for q in range(3))], lambda u: 2.0 - 1.6 * u, 7, 9); w.lathe('neon', [(-1, 0), (-1, 1.0), (1, 1.0), (1, 0)], tuple(c[q] + d[q] * L * .97 for q in range(3)), 'z', 6, 0) if i < 2 else None
    w.pframe('trim', 60, 13.4, 3); w.grip(base='second'); w.trigger(); w.ext('dark', [(-56, 34), (0, 35), (-4, 39, 1), (-52, 39, 1)], 10, 0, .5, 2); w.holo(-28, 35, 1, cy=57); w.cell(-20, 18, 7, 7, 13.4, win=2); w.cell(-20, 18, 7, 7, -13.4, win=2)
    w.hands('grip', 'cup'); return (0, 18, 126)


# ---------------------------------------------------------------- pistolets-mitrailleurs (main gauche à z = 120)
def lower(w, slot='trim', z1=62, hw=13, mag=None, top=8, led=None):
    """Boîtier bas avec puits de chargeur évasé."""
    w.ext(slot, [(-86, top), (-84, -1, 3), (-62, -4, 3), (-56, -16, 3), (30, -16, 2), (31, -34, 2), (34, -37, 2), (z1 + 3, -35, 2), (z1 + 2, -14, 3), (z1 + 14, -8, 3), (z1 + 14, top)], hw, 0, .7, 2, (1.5, 2), [w.para(z1 - 14, -20, 10, 5, 2, 2.4, e * hw) for e in (1, -1)])
    w.pin(hw, -11.5, .5, 2.2); w.pin(hw, 1, -72, 2.6); w.screws([(-20, -4)], hw, 2.2); w.lathe('metal', [(0, 4.4), (-1.4, 4.4), (-1.4, 2.8), (-.6, 2.8), (-.6, 0), (0, 0)], (-hw + .3, -7, -40), 'x', 18, .3)


@arm('smg')
def smg(w):
    # Arme de rue : coque monobloc, gueule fendue, filets lumineux.
    w.ext('paint', [(-96, 9, 2), (150, 9, 3), (164, 14, 2), (164, 30, 3), (152, 37), (-78, 38, 2), (-96, 30, 4)], 17, 0, .7, 2, (4, 5), [w.r_box((17, 24, 4), (6, 7, 26))] + [w.para(92 + i * 17, 25, 5.5, 4, 3, 60) for i in range(4)] + [w.para(-62, 25, 20, 6, 4, 2.4, e * 17.4) for e in (1, -1)])
    w.ext('metal', [(-20, 18), (29, 18), (29, 30, 1), (-20, 30, 1)], 12.6, 0, .5, 1); w.loft('dark', [(82, 8, 18.6, 14, 6), (90, 7, 20.4, 14.6, 6), (156, 8, 19.4, 14, 6), (162, 9, 16, 11, 4)], .8, 2, [w.para(100 + i * 11, 2, 2, 7, 2, 3, e * 20.6, .6) for i in range(5) for e in (1, -1)])
    lower(w); w.grip(); w.trigger(style=1); w.mag(48, -28, 104, 14.5, 9, -5, 5, 'dark', 7, window='neon'); w.rail(-74, 146, 37.6); w.holo(-14, 37.6, 0)
    w.barrel(160, 205, 8, 18); w.brake(200, 18, 13, 48, 'dark', 1); w.stock('wire', z0=-94, y=22, z1=-196); w.led(-40, 70, 13.4, 17, 1); w.box('trim', (-17.6, 25, 60), (3, 3, 8), .7, 2); w.chevrons('second', 72, 20, 17, 3, 1, True); w.code('white', -52, 14, 17, .8, 8)
    w.hands('grip', 'fore', 120); return (0, 18, 248)


@arm('bx-mistral-k')
def mistral_k(w):
    # Mobilité : squelette ajouré, flancs percés comme un gréement.
    w.ext('paint', [(-88, 10, 2), (158, 10, 4), (166, 18, 3), (158, 34, 4), (-70, 38, 3), (-88, 28, 4)], 15.4, 0, .7, 2, (3, 4), [w.r_box((16, 24, 4), (6, 6.4, 24)), w.r_ext([(82, 15, 2), (102, 15, 2), (92, 30, 2)], 60), w.r_ext([(98, 31, 2), (108, 15, 2), (118, 31, 2)], 60), w.r_ext([(114, 15, 2), (134, 15, 2), (124, 30, 2)], 60), w.r_ext([(130, 31, 2), (140, 15, 2), (150, 29, 2)], 60), w.r_ext([(-76, 15, 2), (-50, 15, 2), (-62, 32, 2)], 60)])
    w.barrel(40, 205, 7, 22, 'metal', 3.6); w.ext('metal', [(-20, 18), (27, 18), (27, 30, 1), (-20, 30, 1)], 11.6, 0, .5, 1); w.loft('trim', [(80, 5, 17, 12, 5), (86, 4.5, 19.6, 12.5, 6), (150, 5.5, 18.6, 12, 6), (156, 7, 14, 9, 4)], .8, 2, [w.slotc(98 + i * 13, 3, 4, 2.6) for i in range(4)])
    lower(w, 'trim', 60, 12.4, top=10); w.grip(style=1); w.trigger(); w.mag(47, -28, 118, 13.5, 8.6, -4, 9, 'metal', 8, 'trim'); w.rail(-64, 60, 37.6); w.holo(-12, 37.6, 1); w.brake(198, 18 + 4, 11.5, 40, 'dark', 0); w.stock('wire', z0=-86, y=22, z1=-196)
    w.ext('metal', [(-52, 24), (-42, 24), (-40, 30, 1), (-48, 31, 1)], (22, -14), 0, .5, 2); w.ext('dark', [(148, 33), (162, 33), (158, 48, 1), (153, 48, 1)], 1.8, 0, .5, 1); w.mark('second', [[(4 + i * 9, 13), (9 + i * 9, 13), (12 + i * 9, 16.5), (7 + i * 9, 16.5)] for i in range(4)], 15.4, True); w.screws([(72, 14), (-82, 20)], 15.4, 2)
    w.hands('grip', 'fore', 120); return (0, 22, 238)


@arm('bx-velours-compact')
def velours(w):
    # Discrétion : coque galbée sans arête, manchon dodu cerclé.
    w.loft('paint', [(-104, 16, 10, 12, 6), (-88, 18, 16, 18, 9), (-20, 20, 18, 19, 9), (70, 20, 18, 18, 9), (118, 17, 20, 22, 10), (156, 17, 18.6, 20, 9), (168, 18, 14, 14, 7)], 1, 2, [w.r_box((17, 26, 2), (6, 6.4, 22))] + [w.para(-52, 18, 20, 1.3, 1, 3, e * 18, .5) for e in (1, -1)], arc=3, ang=36)
    for i in range(4): w.both(lambda e: w.ext('second', [(104 + i * 13, 6), (108 + i * 13, 6), (116 + i * 13, 28, 1), (112 + i * 13, 28, 1)], 1.2, e * 19.2, .5, 1))
    w.ext('metal', [(-18, 20), (23, 20), (23, 32, 1), (-18, 32, 1)], 13.4, 0, .5, 1); lower(w, 'trim', 60, 12.6, top=8); w.grip(style=1, base='second'); w.trigger(); w.mag(47, -28, 82, 13.5, 8.8, -5, 3, 'trim', 4, window='neon')
    w.can(166, 18, 16, 140, 'dark', 2); w.rings('gold', 170, 300, 2, 18, 15.8, .8); w.ext('dark', [(-60, 37), (40, 37), (36, 42, 1), (-56, 42, 1)], 9, 0, .6, 2); w.holo(-14, 39, 1); w.stock('arc') if False else None
    w.ext('leather', [(-100, 28, 6), (-150, 30, 10), (-190, 28, 5), (-194, -14, 6), (-176, -16, 6), (-150, 4, 14), (-100, 6, 6)], 12.6, 0, 1.6, 2, (5, 5)); w.pad(-198, -18, 29, 12.6, 'second', 5); w.led(-34, 60, 11, 17.6, .7); w.code('gold', 74, 34, 15.2, .6, 3) if False else None
    w.hands('grip', 'fore', 120); return (0, 18, 307)


@arm('alt-sirocco')
def sirocco(w):
    # Vent chaud : canon chemisé percé, tambour, prises d'air.
    w.ext('paint', [(-96, 9, 3), (84, 9), (90, 14, 2), (86, 36), (-70, 40, 3), (-96, 30, 5)], 18, 0, .8, 2, (5, 5), [w.r_box((18, 25, 2), (6, 7, 24))] + [w.para(-76 + i * 8, 24, 2, 9, 5, 4, e * 18.4, .8) for i in range(5) for e in (1, -1)])
    w.ext('metal', [(-20, 18), (24, 18), (24, 31, 1), (-20, 31, 1)], 13.6, 0, .5, 1); w.lathe('second', [(0, 17), (4, 19.6), (96, 18.6), (104, 15), (104, 10), (0, 10)], (0, 16, 86), 'z', 28, .8, 2, [w._rotbox((0, 16, 104 + i * 17), (40, 3.2, 5), a) for i in range(5) for a in (30, 90, 150)], True); w.lathe('neon', [(0, 0), (0, 8.4), (96, 8.4), (96, 0)], (0, 16, 88), 'z', 16, 0)
    w.barrel(180, 250, 8, 18); w.brake(236, 18, 13.5, 44, 'dark', 3); lower(w, 'trim', 62, 13.4); w.grip(); w.trigger(style=1)
    w.lathe('dark', [(-19, 0), (-19, 38), (-16, 42), (16, 42), (19, 38), (19, 0)], (0, -64, 58), 'x', 40, .9, 2); w.both(lambda e: w.lathe('metal', [(0, 24), (2 * e, 24), (2 * e, 20), (.6 * e, 18), (.6 * e, 9), (3 * e, 8), (3 * e, 0), (0, 0)], (e * 18.6, -64, 58), 'x', 32, .4))
    for k in range(9): a = k * math.tau / 9 + .2; w.both(lambda e: w.lathe('trim', [(0, 0), (0, 4.4), (1.3 * e, 3.6), (1.3 * e, 0)], (e * 18.8, -64 + 31 * math.sin(a), 58 + 31 * math.cos(a)), 'x', 12, .3))
    w.ext('dark', [(44, -30), (72, -30), (70, -20), (46, -20)], 11, 0, .7, 1); w.rail(-66, 80, 39.6); w.holo(-10, 39.6, 0); w.stock('frame', z0=-94, y=22, z1=-196, acc='second'); w.led(-20, 74, 13, 18, 1.1); w.chevrons('second', 40, 20, 18, 4, 1, True); w.hands('grip', 'fore', 128); return (0, 18, 280)


@arm('alt-tramontane')
def tramontane(w):
    # Vent froid : long modérateur intégral effilé, crosse mince.
    w.ext('paint', [(-92, 10, 2), (96, 10), (100, 34), (-60, 38, 2), (-92, 28, 4)], 15, 0, .6, 2, (4, 5), [w.r_box((16, 24, 2), (6, 6.6, 22))] + [w.para(-58, 24, 18, 1.1, .8, 3, e * 15.4, .4) for e in (1, -1)] + [w.para(-52, 19, 18, 1.1, .8, 3, e * 15.4, .4) for e in (1, -1)])
    w.ext('metal', [(-19, 18), (23, 18), (23, 30, 1), (-19, 30, 1)], 11, 0, .5, 1); w.loft('paint', [(98, 15, 17, 19, 7), (106, 15, 19.6, 21, 8), (170, 16, 18.4, 19.5, 8), (330, 18, 14.4, 14.4, 6), (336, 18, 13, 13, 5)], .8, 2, [w.para(188 + i * 15, 18, 1.6, 9 - i * .4, 3, 2.2, e * (18.6 - i * .32), .6) for i in range(9) for e in (1, -1)] + [w.r_box((0, 36, 150), (9.6, 4, 40))])
    w.lathe('dark', [(0, 12), (4, 13), (30, 12), (33, 10), (33, 5), (20, 4.6), (20, 0), (0, 0)], (0, 18, 335), 'z', 28, .5, 2); w.torus('neon', (0, 18, 337.5), 12.4, .9, 'z', 32, 6); lower(w, 'trim', 60, 12.4, top=10); w.grip(style=1); w.trigger(style=1); w.mag(47, -28, 100, 13.5, 8.6, -5, 4, 'dark', 5, window='neon')
    w.rail(-54, 150, 37); w.holo(-12, 37, 2); w.stock('frame', z0=-90, y=20, z1=-196); w.led(108, 162, 9.5, 19, .8); w.led(-40, 60, 13, 15, .7); w.code('white', 70, 25, 15, .8, 21, True); w.hands('grip', 'fore', 138); return (0, 18, 368)
