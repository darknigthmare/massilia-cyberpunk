"""Armes d'épaule et armes lourdes. Cotes en mm, bouche dans l'axe y = 18."""
import math
ARMS = {}


def arm(name):
    def reg(f): ARMS[name] = f; return f
    return reg


def lower(w, slot='trim', hw=13, well=True, top=12.5, holes=True):
    """Boîtier bas : puits de chargeur, axes, sélecteur des deux côtés."""
    p = [(-102, top), (-96, -1, 3), (-66, -5, 3), (-60, -16, 3), (34, -16, 2)] + ([(36, -34, 2), (40, -37, 2), (86, -31, 2), (88, top)] if well else [(40, -12, 3), (88, -6, 3), (90, top)])
    w.ext(slot, p, hw, 0, .7, 2, (1.5, 2), [w.para(62, -22, 14, 3.6, 2, 2.4, e * hw) for e in (1, -1)] if well and holes else None); w.screws([(-88, 5), (-20, -2), (30, 3)], hw, 2.3); w.pin(hw, -11.5, .5, 2.3)
    w.both(lambda e: w.lathe('metal', [(0, 4.6), (1.4 * e, 4.6), (1.4 * e, 3), (.7 * e, 3), (.7 * e, 0), (0, 0)], (e * (hw - .3), -5, -40), 'x', 18, .3)); w.ext('metal', [(-41, -6.4), (-26, -4.6), (-26, -2.6), (-41, -3.6)], .7, -hw - 1.2, .3, 1)


def upper(w, slot='paint', z0=-104, z1=104, hw=16.8, top=40, cuts=None, port=True, nose=6):
    """Boîtier haut à pans, fenêtre d'éjection à droite, levier à gauche."""
    c = list(cuts() if cuts else [])
    w.ext(slot, [(z0, 12, 2), (z1 - 4, 12), (z1, 16, 2), (z1, top - nose, 3), (z1 - 8, top), (z0 + 20, top), (z0, top - 8, 3)], hw, 0, .6, 2, (3.4, 4.2), c + ([w.r_box((hw + .2, 24, 8), (6, 7.5, 31))] if port else []))
    if port:
        w.ext('metal', [(-20, 17.5), (37, 17.5), (37, 31), (-20, 31)], hw - 4.4, 0, .6, 2); w.lathe('dark', [(0, 0), (0, 2), (1, 2), (1, 0)], (hw - 4.6, 24, 26), 'x', 12, 0); w.box('trim', (hw + .4, 14.8, 8), (1.6, 1.6, 33), .5)
        w.ext('metal', [(-44, 23), (-34, 23), (-33, 29, 1), (-40, 30, 1)], (hw + 7.2, -14), 0, .6, 2)


def lathe_bolt(w, z=-58, y=26, x=16):
    """Levier de culasse coudé à boule."""
    w.tube('metal', [(x - 6, y, z), (x + 8, y - 3, z - 1), (x + 20, y - 12, z - 4)], 3.2, 12, 5); w.lathe('metal', [(-6, 0), (-6, 3), (-3.5, 6), (0, 7), (3.5, 6), (6, 3), (6, 0)], (x + 23, y - 15, z - 5), 'x', 18, 0)


@arm('rifle')
def rifle(w):
    # Fusil de milice : boîtier peint, garde-main et crosse de bois ajourés.
    upper(w, cuts=lambda: [w.para(-62, 26, 22, 1.5, 1.5, 3, -17.5, .6), w.para(70, 25, 14, 4.6, 3, 2, 17.8), w.para(70, 25, 14, 4.6, 3, 2, -17.8)]); lower(w); w.grip(); w.trigger(); w.mag(62, -28, 96, 19, 9.6, -4, 17, 'dark', 6)
    w.loft('wood', [(104, 13, 19.6, 19.4, 6), (112, 13.5, 20.6, 21, 7), (236, 14, 20.2, 20.4, 7), (252, 15, 17.5, 17, 6)], .7, 2, [w.slotc(130 + i * 25, 22, 8.6, 3.4) for i in range(5)] + [w.r_box((0, 38, 180), (10.5, 6, 90))])
    w.barrel(100, 262, 12.4, 20, 'dark', 6); w.loft('metal', [(250, 16, 18, 17.5, 6), (258, 16, 18, 17.5, 6), (262, 16, 15.5, 15, 5)], .6); w.loft('metal', [(100, 14, 20.4, 20.6, 6), (107, 14, 20.6, 20.8, 6)], .5); w.rail(-92, 252, 39.6, pitch=12)
    w.barrel(255, 452, 7.4, 18); w.barrel(255, 352, 4.6, 31, 'dark', 2.4); w.ext('trim', [(344, 10), (366, 10), (363, 34, 3), (347, 36, 3)], 8.4, 0, .7, 2, (1.4, 2)); w.screws([(355, 31)], 8.4, 1.7); w.brake(446, 18, 11.4, 46); w.torus('metal', (0, 18, 443), 8.4, 1.4); w.ext('dark', [(348, 35), (362, 35), (358, 50, 1), (353, 50, 1)], 2, 0, .5, 1)
    w.lathe('metal', [(0, 9), (6, 9), (6, 11.5), (14, 11.5), (14, 9), (40, 9), (40, 0), (0, 0)], (0, 20, -142), 'z', 24, .5)
    w.ext('wood', [(-118, 31, 4), (-122, 10, 5), (-196, -2, 10), (-240, -46, 6), (-286, -50, 4), (-286, 30, 5), (-250, 33, 10)], 14.2, 0, 1.2, 2, (3.2, 4), [w.r_ext([(-198, 8, 6), (-240, -8, 8), (-262, -26, 5), (-262, 6, 6)], 40)]); w.pad(-296, -53, 31); w.screws([(-134, 22), (-272, 12), (-272, -30)], 14, 2.6)
    w.holo(6, 39.6, 0); w.code('white', -56, 34.6, -14.2, .8, 2); w.mark('second', [[(44, 16.5), (52, 16.5), (56, 21), (48, 21)], [(55, 16.5), (57, 16.5), (61, 21), (59, 21)]], 16.8, True); w.hands('grip', 'fore', 185); return (0, 18, 492)


@arm('sniper')
def sniper(w):
    # Tir lointain : canon cannelé flottant, châssis squelette, lunette haute.
    upper(w, z1=96, hw=15.6, cuts=lambda: [w.para(66, 25, 18, 3, 3, 2.4, e * 16.4) for e in (1, -1)]); lathe_bolt(w); lower(w); w.grip(style=1); w.trigger(style=1); w.mag(62, -28, 58, 20, 9.6, 0, 0, 'dark', 3)
    w.loft('second', [(98, 11, 17, 17, 6), (106, 10.5, 20.4, 18.4, 7), (262, 12, 18, 15.5, 6), (292, 14, 12, 10, 4)], .8, 2, [w.para(140 + i * 27, 10, 10, 5, 4, 60) for i in range(5)] + [w.r_box((0, 32, 200), (10.8, 8, 110))])
    w.barrel(90, 604, 9.4, 20, 'metal', 4.4, 6); w.brake(596, 20, 14.5, 48, 'dark', 1); w.torus('dark', (0, 20, 592), 10.2, 1.8); w.barrel(120, 270, 4, 6, 'dark', 2)
    w.rail(-86, 92, 39.6, pitch=12); w.scope(6, 41, 190, 15, 23, cy=78); w.stock('tube', 'paint', z0=-104, y=20, z1=-300); w.bipod(276, 2); w.led(110, 146, 21, 20, .7) if False else None
    w.chevrons('second', -84, 24, 15.6, 3, .9, True); w.code('white', 34, 34.4, -14.8, .8, 5); w.hands('grip', 'fore', 185); return (0, 20, 643)


@arm('arc')
def arc(w):
    # Fusil à arc : six bobines nues entre deux longerons, cellule d'énergie en guise de chargeur.
    upper(w, hw=17, cuts=lambda: [w.para(-50, 26, 26, 5, 4, 2.4, e * 17.6) for e in (1, -1)], port=False); lower(w); w.grip(); w.trigger(style=1); w.led(-70, -30, 26, 15.4, 1.6); w.both(lambda e: [w.box('metal', (e * 16.6, 24, 4 + i * 9), (1.2, 7, 2.4), .5) for i in range(5)])
    w.loft('second', [(104, 9, 18, 13, 5), (110, 8, 20.6, 15, 6), (236, 9, 20, 14, 6), (250, 10, 16, 11, 5)], .8, 2, [w.para(128 + i * 24, 9, 7, 5, 3, 4, e * 20.6) for i in range(5) for e in (1, -1)]); w.rail(-92, 100, 39.6, pitch=12)
    w.both(lambda e: w.ext('trim', [(100, 20), (470, 23, 2), (478, 27, 2), (470, 31, 2), (100, 35)], 2.8, e * 17.5, .6, 2, (1.2, 1.2), [w.slotc(280 + i * 34, 27, 12, 2.2) for i in range(6)]))
    w.barrel(100, 520, 6.4, 24, 'metal', 3.4)
    for i in range(6):
        z = 268 + i * 36; w.lathe('dark', [(-7, 0), (-7, 14), (-4, 15.6), (4, 15.6), (7, 14), (7, 0)], (0, 24, z), 'z', 28, .5); w.rings('gold', z - 11, z + 11, 2, 24, 11.4, 2.2); w.torus('neon', (0, 24, z), 15.4, 1.5, 'z', 28)
    w.both(lambda e: w.ext('metal', [(478, 17), (520, 21.4, 1), (520, 26.6, 1), (478, 31)], 1.8, e * 9, .5, 1)); w.lathe('neon', [(0, 0), (0, 3.2), (.5, 3.2), (.5, 0)], (0, 24, 519.6), 'z', 14, 0)
    w.box('dark', (0, -40, 62), (11, 10, 20), 1, 2); w.cell(-112, -46, 62, 17.5, ax='y', win=4); w.tube('dark', [(-10, -44, 80), (-15, -24, 96), (-14, -2, 104), (-12, 4, 116)], 3, 10, 6); w.tube('gold', [(13, 32, 90), (19, 40, 110), (18, 40, 180), (17, 33, 250)], 1.8, 8, 9)
    w.stock('tube', 'paint', z1=-292); w.holo(2, 39.6, 2); w.chevrons('second', 66, 20, 17, 3, 1.1, True); w.hands('grip', 'fore', 180); return (0, 24, 522)


@arm('sibylle')
def sibylle(w):
    # Fusil devin : coque courte enveloppante, œil multiple qui regarde à la place du tireur.
    w.loft('paint', [(-292, -4, 13, 34, 6), (-278, -3, 15.6, 38, 8), (-190, 8, 17, 30, 9), (-100, 16, 17.6, 22, 9), (20, 20, 17.4, 20, 8), (70, 20, 16.6, 18.6, 8)], .9, 2, [w.para(-206, 20, 34, 5, 6, 3, e * 17.6) for e in (1, -1)] + [w.r_ext([(-262, -8, 5), (-206, -4, 5), (-214, -24, 5), (-262, -34, 5)], 60)], ang=32)
    w.pad(-299, -40, 31, 15); w.led(-240, -172, 20, 16, 1.4); w.loft('second', [(66, 12, 17, 18, 7), (74, 12, 20.6, 19.6, 8), (156, 13, 20, 18.6, 8), (178, 15, 13, 13, 6)], .8, 2, [w.para(92 + i * 16, 14, 3, 9, 5, 2.4, e * 20.6) for i in range(5) for e in (1, -1)])
    lower(w, well=False); w.grip(style=1); w.trigger(style=1); w.mag(-150, -14, 86, 19, 10, 5, 4, 'dark', 5, window='neon'); w.ext('trim', [(-178, 4), (-122, 4), (-124, -22, 3), (-176, -26, 3)], 12.8, 0, .8, 2, (1.4, 2))
    w.barrel(170, 404, 7.4, 18); w.brake(384, 18, 11.6, 40, 'dark', 1); w.ext('trim', [(176, 7), (330, 11, 3), (336, 16, 2), (176, 14)], 6, 0, .6, 2, (1.2, 1.6), [w.slotc(208 + i * 26, 11, 7, 1.7) for i in range(4)])
    w.rail(-70, 60, 39, pitch=12); w.loft('second', [(-52, 66, 15, 16, 5), (-46, 67, 19, 20, 7), (16, 68, 20, 20, 7), (26, 68, 17, 17, 6)], .8, 2, [w.para(-14 + i * 8, 68, 1.2, 10, 3, 2.4, e * 20) for i in range(3) for e in (1, -1)]); w.ext('dark', [(-40, 41), (18, 41), (12, 50), (-34, 50)], 10, 0, .7, 1)
    for x, y, r in ((0, 72, 9.4), (-10.4, 59, 4.6), (10.4, 59, 4.6), (0, 56, 3)): w.lathe('metal', [(0, r + 1.6), (3, r + 1.6), (3, r), (0, r)], (x, y, 24.6), 'z', 24, .35, 1, None, True); w.lens((x, y, 26), r, 1, 'lens' if r > 4 else 'tail', .35)
    w.box('dark', (0, 68, -52.4), (13, 12, 1.2), .6, 2); w.box('neon', (0, 68, -53.8), (10.5, .5, .4), .15); w.box('neon', (0, 72, -53.8), (.5, 5, .4), .15); w.torus('neon', (0, 68, -53.7), 6, .4, 'z', 28, 6)
    w.tube('dark', [(16, 60, -30), (20, 46, -44), (18, 34, -60), (15, 26, -76)], 2.2, 8, 5); w.hands('grip', 'fore', 112); return (0, 18, 424)


@arm('lacydon')
def lacydon(w):
    # Port antique : carabine doublée d'un lanceur court, renforts bronze.
    upper(w, hw=17.4, cuts=lambda: [w.para(-60, 25, 20, 4, 4, 2.4, -18)]); lower(w); w.grip(); w.trigger(); w.mag(62, -28, 92, 19, 9.8, -6, 10, 'trim', 6, window='neon'); w.stock('tube', 'trim', z1=-286)
    w.loft('second', [(104, 15, 18, 18, 6), (112, 14, 20.6, 21.6, 7), (232, 15, 20, 20.6, 7), (246, 17, 17, 16, 6)], .8, 2, [w.para(126 + i * 20, 24, 6, 3.4, 3, 60) for i in range(5)] + [w.r_box((0, 38, 172), (10.4, 6, 84))])
    w.barrel(100, 420, 7.6, 22); w.brake(402, 22, 12.4, 54, 'dark', 0); w.lathe('gold', [(0, 9), (0, 19), (4, 21), (10, 21), (12, 19.4), (76, 19.4), (78, 21.4), (88, 21.4), (90, 20), (90, 15.4), (30, 15), (30, 0), (0, 0)], (0, -8, 236), 'z', 32, .7, 2); w.lathe('dark', [(0, 0), (0, 14.6), (2, 14.6), (4, 9), (8, 5), (9, 0)], (0, -8, 292), 'z', 24, .5)
    for k in range(6): a = rad60(k); w._fin(w._bar((20 * math.cos(a), -8 + 20 * math.sin(a), 280), 60 * k, 1.2, 3.4, 26, 'trim'), .5, 1)
    w.ext('trim', [(240, 2), (262, 2), (262, 20), (240, 20)], 8, 0, .8, 2); w.ext('dark', [(246, 24), (330, 28, 3), (330, 34, 3), (246, 38)], 7, 0, .6, 2, (1.2, 1.6)); w.box('neon', (0, -30, 268), (3, 1, 14), .3); w.rail(-92, 244, 40, pitch=12); w.holo(4, 40, 2); w.led(-6, 90, 9, 13, 1)
    w.ext('dark', [(318, 33), (330, 33), (327, 50, 1), (322, 50, 1)], 1.8, 0, .5, 1); w.chevrons('gold', 54, 20, 17.4, 4, 1.2, True); w.hands('grip', 'fore', 180); return (0, 22, 456)


rad60 = lambda k: math.radians(60 * k)


@arm('bx-euromed-f4')
def euromed(w):
    # Dotation officielle : carénages clairs, jointures nettes, tout est encastré.
    w.ext('paint', [(-106, 10, 3), (108, 10), (112, 14, 2), (112, 36, 3), (102, 42), (-86, 42, 3), (-106, 32, 5)], 17.4, 0, .6, 2, (4, 5), [w.r_box((17.6, 24, 8), (6, 7, 30))]); w.ext('metal', [(-19, 18), (36, 18), (36, 30.5), (-19, 30.5)], 13, 0, .6, 1); w.plate('second', [(-94, 15, 2), (-28, 15, 1), (-34, 33, 1), (-86, 33, 3)], 16.2, 1.6, sym=True); w.plate('second', [(46, 15, 1), (104, 15, 1), (104, 32, 1), (52, 32, 1)], 16.2, 1.6, sym=True); w.led(-86, -46, 24, 17.6, 1)
    lower(w); w.grip(style=1, base='second'); w.trigger(style=1); w.mag(62, -28, 94, 19, 9.8, -4, 14, 'trim', 5, window='neon'); w.loft('second', [(112, 15, 18.4, 19, 6), (118, 14, 20.6, 21.6, 7), (264, 16, 19, 19, 6), (276, 18, 15, 14, 5)], .8, 2, [w.para(140 + i * 28, 13, 9, 6, 5, 3, e * 20.4) for i in range(4) for e in (1, -1)] + [w.r_box((0, 40, 190), (10.6, 6, 100))]); w.both(lambda e: [w.box('dark', (e * 17, 13, 140 + i * 28), (1, 6, 9), .5) for i in range(4)])
    w.barrel(100, 454, 7.4, 18); w.brake(444, 18, 12, 46, 'dark', 1); w.lathe('trim', [(0, 13), (30, 11), (34, 9), (34, 0), (0, 0)], (0, 18, 274), 'z', 28, .6); w.rail(-92, 268, 41.6, pitch=12); w.holo(2, 41.6, 0)
    w.stock('tube', 'second', z1=-294); w.led(122, 200, 27.5, 18.4, .8); w.screws([(-90, 19), (100, 19)], 17.8, 1.8); w.code('trim', 54, 28, 17.8, .8, 44, True); w.hands('grip', 'fore', 185); return (0, 18, 490)


@arm('bx-phocee-libre-f2')
def phocee(w):
    # Réparable : tôles rivetées, bois, sangle nouée, pièces dépareillées.
    upper(w, hw=16.4, top=38, cuts=lambda: [w.slotc(-70 + i * 14, 27, 3, 3, 3, -17) for i in range(3)]); lower(w, 'dark'); w.grip('wood', 'leather', base='metal'); w.trigger()
    w.plate('second', [(44, 15, 1), (94, 13, 1), (98, 30, 1), (48, 33, 1)], 16.2, 1.5); w.plate('metal', [(-96, 16, 1), (-52, 15, 1), (-50, 24, 1), (-96, 27, 1)], -16.2, 1.4); w.screws([(49, 17.5), (93, 16), (94, 27), (52, 29.5)], 17.6, 1.6); [w.screw(-17.6, y, z, 1.6, 'x', 'gold', -1) for z, y in ((-92, 19), (-55, 18), (-55, 22), (-92, 24))]
    w.ext('metal', [(40, -30), (84, -30), (82, -106, 2), (42, -106, 2)], 11.4, 0, .8, 2, (1.4, 2), [w.r_box((e * 11.6, -50 - i * 14, 62), (.9, 2.4, 16)) for i in range(4) for e in (1, -1)]); w.torus('second', (0, 0, 0), .1, .05) if False else None; w.ext('leather', [(39, -78), (85, -78), (85, -92), (39, -92)], 12.4, 0, 1, 2)
    w.loft('wood', [(104, 13, 19, 19, 7), (114, 12, 20.6, 20, 8), (228, 14, 19.4, 18, 8), (244, 15, 16, 15, 7)], 1, 2, [w.slotc(140 + i * 30, 24, 9, 2.6) for i in range(4)] + [w.r_box((0, 36, 176), (9, 6, 90))]); [w.torus('leather', (0, 13, 222 + i * 4.4), 19.6, 2.6, 'z', 24, 8) for i in range(5)]
    w.barrel(100, 432, 7.6, 18, 'metal'); w.barrel(240, 336, 5, 32, 'metal', 2.6); w.ext('dark', [(330, 9), (348, 9), (346, 37, 3), (332, 37, 3)], 8, 0, .7, 2, (1.4, 2)); w.brake(422, 18, 11, 42, 'metal', 0); w.ext('dark', [(334, 36), (346, 36), (342, 50, 1), (338, 50, 1)], 2, 0, .5, 1); w.rail(-60, 98, 37.6, pitch=12); w.holo(0, 37.6, 1, reticle='amber')
    w.stock('slab', 'wood', z1=-284, acc='gold'); [w.torus('leather', (0, 20, -118 - i * 5), 14.6, 2.8, 'z', 20, 8) for i in range(4)]; w.tube('leather', [(-14, 4, 236), (-26, -14, 214), (-22, -34, 120), (-17, -40, 20), (-16, -18, -80), (-15, 0, -150)], 2.6, 8, 14); w.mark('second', [[(-40, 16), (-28, 16), (-24, 19), (-36, 19)], [(-40, 21), (-32, 21), (-28, 24), (-36, 24)]], -16.4); w.hands('grip', 'fore', 180); return (0, 18, 465)


@arm('bx-calanque-c8')
def calanque(w):
    # Carabine compacte de falaise : arêtes calcaires, tout le poids à l'arrière.
    w.ext('paint', [(-286, -34, 5), (-286, 34, 5), (-262, 38, 4), (-110, 40, 4), (76, 40), (84, 32, 2), (84, 10), (-92, 6), (-122, -8, 5), (-200, -22, 6), (-226, -44, 5)], 16.6, 0, .8, 2, (4.5, 5), [w.r_ext([(-262, -6, 5), (-206, 2, 5), (-214, -16, 5), (-258, -30, 5)], 60)] + [w.para(-60 + i * 30, 26, 10, 4, 5, 2.6, e * 17.2) for i in range(4) for e in (1, -1)] + [w.r_box((16.8, 24, -168), (6, 7, 28))])
    w.ext('metal', [(-194, 18), (-142, 18), (-142, 30.5), (-194, 30.5)], 12, 0, .6, 1); w.plate('second', [(-256, 12, 2), (-206, 12, 1), (-200, 30, 1), (-250, 30, 3)], 15.8, 1.6, sym=True); w.pad(-296, -38, 36, 15); lower(w, well=False, top=11); w.grip(); w.trigger(); w.mag(-152, -12, 74, 20, 10, 6, 2, 'trim', 5); w.ext('trim', [(-182, 2), (-122, 2), (-126, -20, 3), (-180, -26, 3)], 13, 0, .8, 2, (1.6, 2))
    w.loft('second', [(82, 14, 18, 18, 5), (90, 13, 20.8, 20.8, 7), (168, 15, 18.6, 18, 6), (182, 17, 14, 13, 5)], .8, 2, [w.para(104 + i * 18, 14, 5, 8, 4, 2.6, e * 20.4) for i in range(4) for e in (1, -1)]); w.barrel(170, 398, 8, 18, 'metal', 4.4, 6); w.brake(390, 18, 12.4, 40, 'dark', 2); w.ext('trim', [(180, 9), (250, 12, 3), (250, 24, 3), (180, 27)], 9, 0, .7, 2, (2, 2), [w.slotc(200 + i * 16, 18, 4.6, 2.4) for i in range(3)])
    w.rail(-120, 176, 39.6, pitch=12); w.holo(-2, 39.6, 1); w.chevrons('second', -94, 18, 16.6, 3, 1, True); w.screws([(-104, 32), (76, 16)], 16.6, 2.2); w.hands('grip', 'fore', 118); return (0, 18, 430)


@arm('bx-if-longue-vue')
def longue_vue(w):
    # Guet du château : très long canon manchonné, lunette de marine, verrou lent.
    upper(w, z1=100, hw=16, cuts=lambda: [w.para(-54, 26, 24, 3, 3, 2.4, -16.6)]); lathe_bolt(w, -62, 26, 16); lower(w, 'trim'); w.grip(); w.trigger(); w.mag(62, -28, 48, 21, 10.4, 0, 0, 'dark', 2)
    w.loft('second', [(100, 11, 18, 18, 6), (108, 9.5, 20.6, 17.6, 7), (300, 13, 17, 13, 6), (330, 15, 11, 9, 4)], .9, 2, [w.para(238 + i * 22, 11, 7, 4, 3, 60) for i in range(3)] + [w.para(150, 9, 40, 1.2, 1, 2.6, e * 20.6, .5) for e in (1, -1)] + [w.r_box((0, 31, 220), (11, 8, 130))]); w.barrel(90, 640, 9.8, 20, 'metal', 4.6, 8); w.can(626, 20, 16.5, 150, 'dark', 0); w.rings('gold', 330, 610, 4, 20, 10.2, 1.4)
    w.rail(-88, 130, 39.6, pitch=12); w.scope(14, 41, 232, 16, 27, cy=82); w.rings('gold', 118, 124, 2, 82, 27.4, .9); w.stock('slab', 'paint', z1=-306, acc='metal'); w.ext('dark', [(-184, 32), (-262, 34), (-258, 42, 5), (-190, 41, 5)], 11, 0, 1.2, 2, (2.4, 3)); w.bipod(306, 3, 110); w.code('white', 24, 34, -15, .8, 10); w.screws([(120, 2), (210, 4)], 20, 2.4); w.hands('grip', 'fore', 185); return (0, 20, 776)


@arm('bx-sodium')
def sodium(w):
    # Impulsion thermique : lampe à sodium, ailettes, cuves ambrées.
    upper(w, hw=17.4, cuts=lambda: [w.para(8, 25, 44, 7, 4, 2.6, e * 18) for e in (1, -1)], port=False); lower(w); w.grip(base='second'); w.trigger(style=1); w.both(lambda e: w.box('amber', (e * 15.2, 25, 8), (.6, 4.4, 38), .3)); w.both(lambda e: [w.box('dark', (e * 16, 25, -26 + i * 11.4), (1, 7, 1.6), .4) for i in range(7)])
    w.loft('second', [(104, 11, 18, 16, 6), (110, 9.5, 20.6, 17, 7), (220, 11, 20, 16, 7), (236, 13, 16, 12, 5)], .8, 2, [w.para(128 + i * 22, 10, 7, 4, 3, 3, e * 20.6) for i in range(4) for e in (1, -1)]); w.lathe('metal', [(0, 0), (0, 15), (8, 15), (8, 9), (180, 9), (180, 15), (190, 15), (190, 0)], (0, 22, 236), 'z', 28, .7); [w.lathe('trim', [(-2, 9), (-2, 20), (-1.2, 21), (1.2, 21), (2, 20), (2, 9)], (0, 22, 254 + i * 9), 'z', 32, .3, 1, None, True) for i in range(17) if i % 5 != 4]
    [w.torus('amber', (0, 22, 254 + (i * 5 + 4) * 9), 13, 4, 'z', 32) for i in range(3)]; w.barrel(420, 480, 9.6, 22, 'metal', 6); w.brake(464, 22, 16, 44, 'dark', 3); w.cell(238, 330, -14, 13.5, glow='amber', win=4); w.ext('trim', [(238, -4), (330, -4), (326, 8), (242, 8)], 7, 0, .7, 1)
    w.box('dark', (0, -38, 62), (11.4, 9, 20), 1, 2); w.ext('trim', [(42, -44), (82, -44), (82, -112, 4), (42, -112, 4)], 14, 0, .9, 2, (3, 3.4), [w.para(62, -78, 12, 24, 0, 3, e * 14.4) for e in (1, -1)]); w.both(lambda e: w.box('amber', (e * 12.4, -78, 62), (.7, 21, 9.6), .4)); w.tube('dark', [(-8, -14, 238), (-16, -30, 220), (-13, -36, 130), (-10, -40, 84)], 3, 10, 9)
    w.rail(-92, 200, 39.6, pitch=12); w.holo(-6, 39.6, 2, reticle='amber'); w.stock('frame', 'paint', z1=-286, acc='second'); w.chevrons('amber', 74, 18, 17.4, 4, 1, True); w.hands('grip', 'fore', 178); return (0, 22, 508)


@arm('bx-corniche-s')
def corniche(w):
    # Tir au belvédère : ligne de chasse, noyer et bronze, lunette courte.
    upper(w, hw=15.8, cuts=lambda: [w.para(-60, 25, 20, 1.1, 1, 2.6, e * 16.4, .5) for e in (1, -1)]); lower(w, 'paint', 12.8, holes=False); w.grip('wood', 'wood', base='gold'); w.trigger(slot='metal'); w.mag(62, -28, 62, 19, 9.6, -3, 4, 'metal', 4, 'wood')
    w.loft('wood', [(102, 12, 18.6, 18.6, 7), (112, 11, 20.8, 19.4, 9), (240, 13, 18.6, 16.4, 8), (318, 15, 14, 12, 6), (330, 16, 10, 9, 4)], 1, 2, [w.r_box((0, 34, 220), (9, 8, 130))] + [w.slotc(230 + i * 26, 15, 8, 2.4) for i in range(3)], arc=2, ang=34); w.barrel(98, 588, 8.2, 20, 'metal', 4.2); w.barrel(120, 420, 4.4, 34, 'metal', 2.2); w.rings('gold', 332, 420, 2, 24, 12, 1.8); w.brake(578, 20, 12.4, 48, 'dark', 1)
    w.ext('gold', [(414, 12), (426, 12), (424, 40, 3), (416, 40, 3)], 7, 0, .7, 2, (1.2, 1.6)); w.ext('dark', [(416, 39), (428, 39), (424, 52, 1), (420, 52, 1)], 1.8, 0, .5, 1); w.rail(-86, 98, 39.6, pitch=12); w.scope(8, 41, 172, 14, 20, cy=76, tur='gold'); w.stock('slab', 'wood', z1=-298, acc='gold'); w.ext('leather', [(-184, 33), (-262, 35), (-258, 41, 4), (-190, 40, 4)], 11.4, 0, 1.2, 2, (2.4, 3)); w.mark('gold', [[(48, 17), (92, 17), (92, 18), (48, 18)], [(48, 30), (92, 30), (92, 31), (48, 31)], [(66, 22), (74, 22), (70, 27)]], 15.8, True); w.hands('grip', 'fore', 185); return (0, 20, 626)


@arm('bx-darse')
def darse(w):
    # Fusil de quai à répétition rapide : caisson, gros chargeur boîte, quincaillerie de bord.
    w.ext('paint', [(-104, 9, 2), (118, 9), (118, 40, 2), (104, 46), (-84, 46, 3), (-104, 34, 4)], 19, 0, .8, 2, (4, 5), [w.r_box((19, 26, 8), (6, 9, 34))] + [w.para(80, 26, 20, 6, 5, 2.6, e * 19.4) for e in (1, -1)]); w.ext('metal', [(-22, 18), (39, 18), (39, 34), (-22, 34)], 14.4, 0, .6, 1); w.box('metal', (-22, 28, -44), (5, 4, 6), 1, 2)
    lower(w, top=10); w.grip(); w.trigger(); w.ext('trim', [(38, -30), (86, -30), (84, -122, 4), (42, -122, 4)], 15.5, 0, 1, 2, (2.4, 3), [w.r_box((e * 15.8, -50 - i * 13, 62), (1.2, 3.4, 17)) for i in range(5) for e in (1, -1)]); w.both(lambda e: w.box('tail', (e * 13.4, -76, 78), (1.8, 34, 1.4), .4))
    w.loft('second', [(118, 14, 18, 19, 5), (124, 13, 20.8, 20.8, 6), (240, 14, 20.4, 20, 6), (248, 15, 17, 17, 5)], .8, 2, [w.para(142 + i * 18, 13, 3.4, 11, 5, 2.6, e * 20.8) for i in range(5) for e in (1, -1)] + [w.r_box((0, 40, 184), (11, 8, 80))]); w.barrel(110, 480, 11.6, 20, 'metal', 8.4); w.lathe('dark', [(0, 11), (3, 16), (30, 16), (32, 11)], (0, 20, 250), 'z', 28, .6, 2, None, True); w.brake(474, 20, 17, 50, 'dark', 1); w.barrel(246, 330, 6.4, 0, 'dark', 3)
    w.ext('metal', [(322, -8), (336, -8), (334, 34, 3), (324, 34, 3)], 9, 0, .7, 2, (1.4, 2)); w.rail(-90, 244, 45.6, pitch=12); w.holo(0, 45.6, 0); w.stock('tube', 'trim', z1=-290); w.torus('gold', (-20, 14, -90), 7, 1.7, 'x', 20); w.chevrons('second', -84, 24, 19, 4, 1.3, True); w.hands('grip', 'fore', 184); return (0, 20, 524)


@arm('alt-frioul')
def frioul(w):
    # Archipel : bullpup guidé à îlots flottants, capteur bas et arc dorsal.
    w.ext('paint', [(-290, -30, 5), (-290, 30, 6), (-240, 42, 8), (-60, 42, 4), (90, 38, 2), (96, 12, 2), (-90, 7), (-130, -4, 6), (-206, -12, 8), (-236, -38, 6)], 17, 0, .8, 2, (5, 5), [w.r_ext([(-268, 0, 5), (-150, 14, 8), (-160, 28, 6), (-262, 22, 6)], 60)] + [w.para(-20, 25, 48, 5, 5, 2.6, e * 17.4) for e in (1, -1)]); w.led(-60, 20, 25, 15.6, 1.6); w.cell(-252, -172, 14, 9, glow='neon', win=5)
    w.pad(-300, -34, 32, 15); lower(w, well=False, top=11); w.grip(style=1, base='second'); w.trigger(style=1); w.ext('trim', [(-184, 0), (-124, 4), (-126, -20, 3), (-182, -26, 3)], 13.4, 0, .8, 2, (1.6, 2)); w.ext('dark', [(-176, -20), (-132, -20), (-136, -106, 3), (-176, -106, 3)], 11.6, 0, .8, 2, (1.8, 2.2), [w.r_box((e * 12, -50 - i * 14, -155), (1, 2.6, 15)) for i in range(4) for e in (1, -1)])
    w.loft('second', [(92, 14, 17, 17, 6), (100, 13, 20.6, 20.4, 8), (166, 14, 19, 18, 7), (176, 15, 14, 13, 5)], .8, 2, [w.para(118 + i * 20, 14, 5, 7, 5, 2.4, e * 20.6) for i in range(3) for e in (1, -1)]); w.barrel(170, 470, 7.4, 18); w.both(lambda e: w.ext('paint', [(176, 10), (330, 14, 2), (346, 18, 2), (330, 24, 2), (176, 28)], 2.4, e * 12.4, .6, 2, (1.2, 1.2), [w.para(210 + i * 30, 18.6, 9, 2.8, 3, 60) for i in range(4)])); w.brake(446, 18, 11.6, 44, 'dark', 0)
    w.ext('second', [(176, 6), (300, 9, 3), (308, 3, 3), (290, -10, 4), (190, -14, 5)], 11, 0, .8, 2, (3, 3)); w.lathe('metal', [(0, 8.6), (6, 8.6), (6, 7), (0, 7)], (0, 0, 300), 'z', 24, .4, 1, None, True); w.lens((0, 0, 303), 7, 1, 'lens', .4); w.box('neon', (0, -1, 240), (11.3, .8, 22), .25)
    w.rail(-120, 90, 39, pitch=12); w.loft('second', [(-46, 60, 14, 13, 4), (-40, 62, 17, 16, 6), (16, 62, 17, 16, 6), (22, 62, 14, 13, 5)], .8, 2) if False else w.holo(-8, 39, 2); w.tube('dark', [(0, 44, -210), (0, 56, -190), (0, 58, -130), (0, 46, -106)], 3.4, 10, 7); w.chevrons('second', 52, 18, 17, 3, 1, True); w.hands('grip', 'fore', 124); return (0, 18, 490)


@arm('alt-vallon')
def vallon(w):
    # Fusil de crête : gros bois massif, canon lourd, lunette simple.
    upper(w, hw=17.2, top=41, cuts=lambda: [w.para(68, 26, 18, 2, 2, 2.4, -17.8)]); lower(w, 'paint', 13.2, holes=False); w.grip('wood', 'leather', base='metal'); w.trigger(slot='metal'); w.ext('metal', [(40, -30), (86, -30), (84, -88, 2), (42, -88, 2)], 11.6, 0, .8, 2, (1.4, 2), [w.para(62, -58, 3, 20, 0, 1, e * 12) for e in (1, -1)])
    w.loft('wood', [(104, 12, 19, 19.6, 6), (110, 11.5, 20.8, 20, 7), (270, 12, 20, 17.4, 7), (286, 14, 15, 13, 5)], 1, 2, [w.para(196 + i * 24, 14, 8, 3, 2, 60) for i in range(4)] + [w.r_box((0, 34, 196), (10, 8, 100))]); w.barrel(100, 540, 9.6, 20, 'metal', 4.8); w.barrel(280, 390, 5.6, 34, 'dark', 2.8); w.ext('metal', [(382, 9), (402, 9), (400, 41, 3), (384, 41, 3)], 9.4, 0, .8, 2, (1.6, 2)); w.brake(530, 20, 14, 54, 'dark', 0)
    w.ext('dark', [(386, 40), (400, 40), (396, 54, 1), (390, 54, 1)], 2, 0, .5, 1); w.rail(-88, 100, 40.6, pitch=12); w.scope(4, 42, 160, 14, 19, cy=77); w.stock('slab', 'wood', z1=-292); w.rings('leather', -186, -166, 4, 6, 26, 2.4) if False else None; w.ext('leather', [(-176, 36, 3), (-236, 38, 3), (-236, -28, 4), (-206, -24, 4), (-176, 2, 6)], 15.6, 0, 1.2, 2, (2, 2.4)); [w.lathe('gold', [(-9, 0), (-9, 4.4), (9, 4.4), (11, 3), (11, 0)], (15.6, 22 - i * 11, -206), 'z', 14, .4) for i in range(4)]
    w.mark('second', [[(-90, 17), (-60, 17), (-60, 18.6), (-90, 18.6)], [(-90, 20.6), (-72, 20.6), (-72, 22.2), (-90, 22.2)]], 17.2, True); w.hands('grip', 'fore', 180); return (0, 20, 584)


@arm('alt-etoile')
def etoile(w):
    # Accélérateur : deux rails ouverts, neuf anneaux en perspective, étoile de bouche.
    upper(w, hw=17.6, cuts=lambda: [w.para(0, 26, 60, 5.6, 5, 2.4, e * 18.2) for e in (1, -1)], port=False); w.led(-50, 50, 26, 16, 1.8); lower(w); w.grip(style=1, base='second'); w.trigger(style=1); w.box('dark', (0, -38, 62), (11, 9, 21), 1, 2); w.cell(-104, -44, 62, 19, ax='y', win=3)
    w.loft('second', [(104, 9, 18, 14, 5), (110, 8, 20.6, 15.6, 6), (262, 10, 19, 13, 6), (300, 13, 11, 8, 3)], .8, 2, [w.para(130 + i * 30, 8, 10, 4, 4, 3, e * 20.4) for i in range(5) for e in (1, -1)]); w.both(lambda e: w.ext('paint', [(100, 19), (610, 24, 2), (626, 29, 2), (600, 34, 2), (100, 40)], 3.2, e * 11.5, .7, 2, (1.4, 1.6))); w.both(lambda e: w.ext('gold', [(104, 27), (640, 27.4, .6), (640, 30.4, .6), (104, 31)], 1.2, e * 6.4, .3, 1))
    for i in range(9):
        z = 292 + i * 36; q = 22 - i * .9; w.lathe('trim', [(-5, q - 3), (-5, q), (-3, q + 1.6), (3, q + 1.6), (5, q), (5, q - 3)], (0, 29, z), 'z', 32, .4, 1, None, True); w.torus('neon', (0, 29, z), q - 3.2, 1.1, 'z', 28, 6)
        if i % 2 == 0: w.box('metal', (0, 29 + q + 1.6, z), (3, 1.6, 4), .5)
    w.ext('trim', [(290, 6), (600, 13, 2), (600, 17, 2), (290, 14)], 4, 0, .6, 1, None, [w.slotc(330 + i * 40, 11.5 + i * .3, 14, 1.6) for i in range(6)])
    for k in range(4): a = 45 + 90 * k; t = math.radians(a); w.tube('metal', [(14 * math.cos(t), 29 + 14 * math.sin(t), 606), (19 * math.cos(t), 29 + 19 * math.sin(t), 630), (13 * math.cos(t), 29 + 13 * math.sin(t), 660)], lambda u: 3.2 - 2 * u, 10, 5)
    w.lathe('neon', [(-4, 0), (-3, 2.4), (0, 3.4), (3, 2.4), (4, 0)], (0, 29, 636), 'z', 14, 0); w.rail(-90, 96, 39.6, pitch=12); w.scope(0, 41, 176, 15, 21, cy=78, style=1); w.stock('frame', 'paint', z1=-296, acc='second'); w.both(lambda e: w.tube('dark', [(e * 14, -40, 66), (e * 17, -20, 92), (e * 16, 8, 106), (e * 13, 22, 130)], 2.6, 10, 6)); w.chevrons('second', 76, 17, 17.6, 4, .9, True); w.hands('grip', 'fore', 185); return (0, 29, 660)


# ---------------------------------------------------------------- fusils à pompe (main gauche à z = 155)
def shells(w, x, y, z0, n=4, slot='tail', p=19):
    """Porte-cartouches latéral."""
    w.box('dark', (x * .93, y - 4, z0 + (n - 1) * p / 2), (2.4, 8, n * p / 2 + 1), .8, 2)
    for i in range(n): z = z0 + i * p; s = 1 if x > 0 else -1; w.lathe(slot, [(0, 0), (0, 8), (42, 8), (43.5, 7), (43.5, 0)], (x + s * 6.5, y - 22, z), 'y', 18, .5); w.lathe('gold', [(-9, 0), (-9, 9), (-7.4, 9), (-7.4, 8.3), (0, 8.3), (0, 0)], (x + s * 6.5, y - 22, z), 'y', 18, .3); w.box('trim', (x + s * 6.5, y - 2, z), (9.4, 3, p * .47), .7, 1)


def pump(w, slot, z=155, l=52, n=9, y=6, r=(20.6, 16.4)):
    """Fût coulissant cannelé, dans le volume de la main gauche."""
    w.loft(slot, [(z - l, y, r[0] * .84, r[1] * .84, 6), (z - l + 7, y, *r, 7), (z + l - 9, y, *r, 7), (z + l, y, r[0] * .8, r[1] * .8, 5)], .9, 2, [w.r_box((e * (r[0] + .3), y - 1, z - l + 16 + i * (2 * l - 30) / (n - 1)), (1.5, r[1] * .62, 1.7)) for i in range(n) for e in (1, -1)])


@arm('shotgun')
def shotgun(w):
    # Pompe de quartier : acier, bois patiné, cartouches rouges à portée.
    w.ext('paint', [(-92, 4, 6), (76, 4), (80, 8, 2), (80, 42, 2), (-56, 42, 3), (-92, 24, 14)], 18, 0, .9, 2, (4.5, 5), [w.r_box((18, 26, 4), (6, 8, 32))] + [w.para(-8, 18, 60, 1, 1, 2.4, -18.5, .4)]); w.ext('metal', [(-24, 18.6), (34, 18.6), (34, 33.4), (-24, 33.4)], 13.4, 0, .6, 1); w.ext('trim', [(-90, 5), (44, 5), (42, -16), (-60, -16), (-70, -6, 4)], 12.8, 0, .8, 2, (1.6, 2)); w.pin(12.8, -11, .5, 2.6); w.screws([(-22, -6), (36, -5)], 12.8, 2.6)
    w.grip('wood', 'wood', base='metal'); w.trigger(slot='metal'); w.barrel(76, 391, 11.8, 27, 'metal', 9); w.barrel(76, 326, 11, 2, 'dark', 3); w.lathe('metal', [(0, 12.4), (12, 12.4), (15, 10), (15, 0), (0, 0)], (0, 2, 316), 'z', 24, .6); w.ext('trim', [(300, -6), (312, -6), (310, 40, 4), (302, 40, 4)], 9, 0, .8, 2, (2, 2)); pump(w, 'wood')
    w.ext('dark', [(80, 38.5), (386, 38.5), (386, 41, .5), (80, 41, .5)], 4, 0, .4, 1, None, [w.slotc(104 + i * 24, 39.5, 8, 1) for i in range(12)]); w.lathe('amber', [(-3, 0), (-3, 2), (3, 2), (3, 0)], (0, 43, 382), 'z', 12, .3); w.ext('dark', [(-46, 41), (-34, 41), (-36, 48, 1), (-44, 48, 1)], 8, 0, .5, 1, None, [w.r_box((0, 48, -40), (2.6, 4, 12))]); shells(w, -18, 24, -34)
    w.stock('slab', 'wood', z0=-88, y=14, z1=-288); w.code('white', 46, 34, 17.4, .8, 3); w.hands('grip', 'fore', 155); return (0, 27, 391)


@arm('breach')
def breach(w):
    # Ouvre-porte : court, massif, gueule dentée, plaques boulonnées.
    w.ext('paint', [(-92, 4, 3), (84, 4), (88, 10, 2), (88, 36, 3), (76, 46), (-70, 46, 4), (-92, 34, 6)], 19, 0, .9, 2, (5, 6), [w.r_box((19, 25, 4), (6, 8, 32))]); w.ext('metal', [(-24, 17.6), (34, 17.6), (34, 32.4), (-24, 32.4)], 14.2, 0, .6, 1); w.plate('second', [(46, 9, 1), (84, 9, 1), (84, 34, 1), (56, 34, 1)], 18.2, 2, sym=True); w.screws([(51.5, 12), (80, 12), (80, 30.5), (60, 30.5)], 20.2, 2.4); w.led(-78, -34, 27, 19, 1.4)
    w.ext('trim', [(-90, 5), (46, 5), (44, -16), (-60, -16), (-74, -6, 4)], 13, 0, .8, 2, (1.6, 2)); w.pin(13, -11, .5, 2.6); w.grip(base='second'); w.trigger(style=1); w.barrel(80, 290, 13, 24, 'metal', 9.4); w.barrel(80, 246, 11, -1, 'dark', 3); w.lathe('dark', [(0, 14), (4, 19), (24, 19), (30, 17.6), (46, 17.6), (46, 10), (0, 10)], (0, 24, 250), 'z', 32, .7, 2, [w._rotbox((0, 24, 296), (30, 4, 9), a) for a in (0, 45, 90, 135)] + [w.para(268, 24, 3.4, 9, 3, 40)], True); w.rings('neon', 249, 250, 1, 24, 15.4, 1.6)
    pump(w, 'trim', l=50); w.rail(-74, 80, 45.6, pitch=12); w.holo(-6, 45.6, 1); shells(w, -19, 24, -30, 4); w.stock('frame', 'trim', z0=-90, y=20, z1=-280, acc='second'); w.mark('second', [[(-20 + i * 9, 36), (-15 + i * 9, 36), (-11 + i * 9, 41), (-16 + i * 9, 41)] for i in range(7)], 17.6, True); w.hands('grip', 'fore', 155); return (0, 24, 302)


@arm('bx-forge-12')
def forge12(w):
    # Sortie d'atelier : pièces fondues épaisses, ailettes, vis apparentes.
    w.ext('paint', [(-94, 2, 6), (78, 2), (84, 10, 3), (84, 38, 4), (68, 48, 3), (-60, 46, 5), (-94, 28, 10)], 18.6, 0, 1.3, 2, (6, 6), [w.r_box((18.6, 25, 4), (6, 8, 32))] + [w.para(-66 + i * 9, 26, 2.2, 9, 3, 2.6, e * 19.2, .8) for i in range(4) for e in (1, -1)]); w.ext('metal', [(-24, 17.6), (34, 17.6), (34, 32.4), (-24, 32.4)], 14, 0, .6, 1); w.screws([(48, 12), (74, 12), (74, 36), (48, 38), (-28, 38)], 18.6, 3)
    w.ext('trim', [(-90, 4), (46, 4), (44, -16), (-60, -16), (-74, -7, 4)], 13, 0, 1, 2, (1.8, 2.2)); w.pin(13, -11, .5, 2.8); w.grip(base='metal'); w.trigger(slot='metal'); w.barrel(78, 369, 13, 26, 'metal', 9.4); [w.lathe('trim', [(-2.2, 11), (-2.2, 19), (-1.4, 20), (1.4, 20), (2.2, 19), (2.2, 11)], (0, 26, 214 + i * 9), 'z', 28, .4, 1, None, True) for i in range(9)]; w.barrel(78, 300, 11, 0, 'dark', 3); w.lathe('gold', [(0, 12.6), (10, 12.6), (14, 9), (14, 0), (0, 0)], (0, 0, 292), 'z', 24, .6)
    pump(w, 'second', l=50, n=7); w.ext('trim', [(300, 14), (318, 14), (316, 44, 4), (302, 44, 4)], 10, 0, 1, 2, (2.4, 2.4)); w.lathe('amber', [(-4, 0), (-4, 2.2), (4, 2.2), (4, 0)], (0, 46, 309), 'z', 12, .3); w.rail(-54, 62, 46.6, pitch=12); w.holo(-2, 46.6, 0, reticle='amber'); shells(w, -18.6, 24, -26, 4); w.stock('tube', 'paint', z0=-92, y=18, z1=-286, acc='gold'); w.mark('amber', [[(-20 + i * 8, 5), (-16 + i * 8, 5), (-12 + i * 8, 9.6), (-16 + i * 8, 9.6)] for i in range(7)], 18.6, True) if False else None; w.hands('grip', 'fore', 155); return (0, 26, 369)


@arm('alt-rascasse')
def rascasse(w):
    # Poisson de roche : bouclier hérissé, gueule large, crêtes dorsales.
    w.ext('paint', [(-90, 4, 4), (78, 4), (90, 14, 3), (84, 40, 3), (-50, 48, 4), (-90, 30, 8)], 19, 0, .9, 2, (6, 6), [w.r_box((19, 25, 4), (6, 8, 30))]); w.ext('metal', [(-22, 17.6), (32, 17.6), (32, 32.4), (-22, 32.4)], 14, 0, .6, 1)
    for i in range(5): w.both(lambda e: w.ext('paint', [(-66 + i * 14, 38), (-52 + i * 14, 38), (-60 + i * 14 - 8, 58 + 3 * math.sin(i * .8), .8)], 1.6, e * 13.5, .5, 1, (1.4, 1)))
    for i in range(4): w.both(lambda e: w.ext('second', [(54 + i * 9, 34 - i * 6), (68 + i * 9, 30 - i * 6), (60 + i * 9, 44 - i * 5, .8)], 1.8, e * (19 + i * .3), .5, 1, (1.4, 1)))
    w.ext('trim', [(-88, 5), (46, 5), (44, -16), (-60, -16), (-72, -6, 4)], 13, 0, .8, 2, (1.6, 2)); w.pin(13, -11, .5, 2.6); w.grip(style=1, base='second'); w.trigger(style=1); w.barrel(80, 226, 14, 22, 'metal', 10.5); w.lathe('dark', [(0, 15), (6, 19), (20, 21), (34, 23.5), (40, 22), (40, 13), (0, 11)], (0, 22, 206), 'z', 32, .7, 2, [w._rotbox((0, 22, 246), (34, 3.4, 13), a) for a in (0, 36, 72, 108, 144)], True); w.torus('neon', (0, 22, 208), 17, 1.4, 'z', 32)
    pump(w, 'trim', z=152, l=48); w.lathe('trim', [(-15, 0), (-15, 30), (-12, 34), (12, 34), (15, 30), (15, 0)], (0, -48, 62), 'x', 36, .9, 2); w.ext('trim', [(44, -12), (82, 0), (82, -36), (44, -36)], 12.4, 0, .8, 1); [w.both(lambda e: w.lathe('tail', [(0, 0), (0, 5.6), (1.4 * e, 5), (1.4 * e, 0)], (e * 14.8, -48 + 22 * math.sin(k * math.tau / 6), 62 + 22 * math.cos(k * math.tau / 6)), 'x', 16, .3)) for k in range(6)]; w.both(lambda e: w.lathe('metal', [(0, 9), (3 * e, 8), (3 * e, 0), (0, 0)], (e * 14.8, -48, 62), 'x', 20, .5))
    w.led(-76, -34, 25, 19, 1.4); w.ext('dark', [(-40, 46), (30, 44), (26, 50, 1), (-36, 51, 1)], 9, 0, .5, 1); w.holo(-4, 47, 2); w.stock('wire', z0=-88, y=22, z1=-236); w.hands('grip', 'fore', 152); return (0, 22, 246)


@arm('alt-planier')
def planier(w):
    # Le phare : deux canons superposés aux bagues claires, lanterne ambrée, bois sombre.
    w.ext('paint', [(-90, 4, 6), (72, 2, 3), (78, 8, 2), (78, 46, 2), (56, 50, 6), (-40, 46, 10), (-90, 24, 14)], 17.6, 0, 1, 2, (5, 5), [w.para(4, 26, 54, 13, 6, 1.2, e * 17.9, 3) for e in (1, -1)]); w.mark('gold', [[(-34, 16), (40, 16), (40, 17.2), (-34, 17.2)], [(-26, 35), (46, 35), (46, 36.2), (-26, 36.2)], [(0, 21), (12, 21), (16, 26), (12, 31), (0, 31), (4, 26)], [(-18, 23), (-6, 26), (-18, 29)], [(34, 23), (22, 26), (34, 29)]], 16.8, True); w.lathe('metal', [(-17.9, 0), (-17.9, 5), (17.9, 5), (17.9, 0)], (0, 12, 66), 'x', 20, .5)
    w.ext('metal', [(-88, 5), (42, 4), (40, -16), (-60, -16), (-72, -6, 4)], 12.4, 0, .8, 2, (1.6, 2)); w.pin(12.4, -11, .5, 2.6); w.grip('wood', 'wood', base='gold'); w.trigger(slot='gold'); w.barrel(74, 526, 12, 39 - 1, 'metal', 9.2); w.barrel(74, 526, 12, 13, 'metal', 9.2); [w.loft('white' if i % 2 else 'tail', [(z, 25.5, 15.4, 27.6, 14), (z + 9, 25.5, 15.4, 27.6, 14)], .8, 2, arc=5, ang=40) for i, z in enumerate((300, 340, 380, 420, 460, 500))]
    w.ext('dark', [(76, 22), (524, 22), (524, 29), (76, 29)], 3, 0, .4, 1); w.ext('dark', [(78, 49), (522, 49.4), (522, 52), (78, 51.6)], 4, 0, .4, 1, None, [w.slotc(110 + i * 34, 50.3, 11, .9) for i in range(12)]); w.lathe('amber', [(-3, 0), (-3, 2.2), (3, 2.2), (3, 0)], (0, 54, 516), 'z', 12, .3); w.lathe('amber', [(-5, 0), (-5, 5), (5, 5), (5, 0)], (0, 55, 40), 'y', 20, .4); w.lathe('gold', [(-6, 7), (-6, 3), (8, 3), (8, 6), (10, 4), (12, 0), (-6, 0)], (0, 55, 40), 'y', 20, .4) if False else None
    w.loft('wood', [(80, 4, 17, 14, 6), (90, 4, 20.6, 16, 8), (226, 5, 19, 14, 8), (262, 8, 13, 9, 5)], 1, 2, [w.para(120 + i * 13, 2, 1.4, 8, 5, 2.4, e * 20.8, .5) for i in range(7) for e in (1, -1)], arc=2, ang=34); w.ext('metal', [(-52, 40), (-34, 46), (-42, 52, 2), (-60, 46, 2)], 4, 0, .7, 2); w.stock('slab', 'wood', z0=-86, y=12, z1=-290, acc='gold'); w.hands('grip', 'fore', 155); return (0, 26, 526)


# ---------------------------------------------------------------- armes lourdes (main gauche « foreh » à z = 145)
def heavy(w, cuts=None, slot='paint', y1=50, back='slab', handle=True, second='trim'):
    """Base commune : gros boîtier, poignée de portage, crosse."""
    w.ext(slot, [(-122, 8, 5), (92, 8), (98, 14, 3), (98, y1 - 8, 4), (84, y1), (-100, y1), (-122, y1 - 14, 5)], 26, 0, 1, 2, (6, 7), cuts() if cuts else None); w.ext('trim', [(-120, 9), (50, 9), (46, -16), (-60, -16), (-66, -4, 4), (-116, -2, 4)], 13.6, 0, .9, 2, (1.6, 2)); w.pin(13.6, -11, .5, 2.8); w.screws([(-104, 3), (-22, -5), (36, -5)], 13.6, 2.8); w.screws([(-108, 18), (-108, 32), (86, 18)], 26, 3); w.grip(); w.trigger(style=1)
    if handle:
        w.tube('dark', [(0, y1 - 4, -30), (0, y1 + 34, -22), (0, y1 + 42, -8), (0, y1 + 43, 60), (0, y1 + 34, 74), (0, y1 - 4, 82)], 6, 14, 7); w.tube('trim', [(0, y1 + 43, 0), (0, y1 + 43.4, 26), (0, y1 + 43, 54)], 8.6, 16, 14); [w.torus('dark', (0, y1 + 43, 4 + i * 6.6), 8.4, 1.1, 'z', 18, 6) for i in range(8)]; w.box('trim', (0, y1 + 1, -30), (10, 4, 10), 1, 2); w.box('trim', (0, y1 + 1, 80), (10, 4, 10), 1, 2)
    w.stock(back, second, z0=-120, y=24, z1=-288)


def foreh(w, slot='trim', z0=98, z1=194, y=14, hw=27.4, hh=25.6, cuts=None):
    w.loft(slot, [(z0, y, hw * .86, hh * .86, 8), (z0 + 7, y, hw, hh, 9), (z1 - 9, y, hw, hh, 9), (z1, y, hw * .82, hh * .82, 7)], .9, 2, cuts() if cuts else None)


def belt(w, y=28, x=-26, n=9, slot='gold'):
    """Bande souple entre le coffre latéral et le boîtier."""
    for i in range(n):
        t = i / (n - 1); a = t * 1.75; px, py = x - 6 - 26 * math.sin(a), y - 30 * (1 - math.cos(a)) - 4 * t; w.lathe(slot, [(0, 0), (0, 4.3), (34, 4.3), (37, 3.4), (48, 1.2), (48, 0)], (px, py, 2), 'z', 12, .3); w.box('metal', (px, py, 14), (5, 4.9, 2.2), .8); w.box('metal', (px, py, 28), (5, 4.9, 2.2), .8)


@arm('brasier')
def brasier(w):
    # Fournaise portative : manchon rougeoyant percé, coffre latéral, radiateur.
    heavy(w, lambda: [w.para(-70 + i * 13, 32, 3, 9, 4, 3, e * 26.8, 1) for i in range(7) for e in (1, -1)]); w.both(lambda e: w.box('neon', (e * 23.6, 32, -30), (.6, 7, 46), .3)); foreh(w, cuts=lambda: [w.para(118 + i * 14, 26, 3, 6, 3, 3, e * 27.8, 1) for i in range(5) for e in (1, -1)])
    w.lathe('dark', [(0, 20), (4, 24), (150, 22), (156, 17), (156, 12), (0, 12)], (0, 18, 192), 'z', 32, .8, 2, [w._rotbox((0, 18, 212 + i * 24), (40, 4.4, 8), a + 30 * (i % 2)) for i in range(6) for a in (0, 60, 120)], True); w.lathe('neon', [(0, 0), (0, 9.6), (148, 9.6), (148, 0)], (0, 18, 194), 'z', 18, 0); w.barrel(330, 452, 10, 18, 'metal', 6); w.brake(436, 18, 16, 44, 'dark', 3)
    w.ext('trim', [(-18, 10, 5), (78, 10, 5), (78, -72, 9), (-18, -72, 9)], 21, -50, 1.1, 2, (4, 5), [w.para(30, -30, 34, 24, 0, 2.4, -71.5, 5)]); [w.box('second' if False else 'dark', (-70.6, -48 + i * 12, 30), (1.4, 2.6, 28), .7, 1) for i in range(4)]; w.box('neon', (-71.4, 2, 30), (.6, 1.2, 20), .3); w.screws([(-9, 1), (69, 1), (-9, -62), (69, -62)], -71, 3); belt(w); w.bipod(350, 4, 80); w.hands('grip', 'foreh', 146); return (0, 18, 480)


@arm('bx-mole-support')
def mole(w):
    # Jetée de béton : tout en masse, canon à ailettes longues, coffre bas.
    heavy(w, lambda: [w.para(-10, 30, 70, 8, 6, 2.6, e * 26.6, 2) for e in (1, -1)], y1=52); w.both(lambda e: [w.box('metal', (e * 24, 30, -64 + i * 18), (1.4, 6, 5.6), .7, 1) for i in range(7)]); foreh(w, 'trim', cuts=lambda: [w.r_box((e * 28, 14, 116 + i * 11), (1.6, 14, 2.4)) for i in range(6) for e in (1, -1)])
    w.barrel(190, 540, 12, 20, 'metal', 6.4); [w._fin(w._bar((17 * math.cos(math.radians(a)), 20 + 17 * math.sin(math.radians(a)), 300), a, 6, 1.5, 104, 'dark'), .5, 1) for a in range(0, 360, 40)]; w.rings('trim', 200, 400, 5, 20, 21.6, 2.2, k=8); w.brake(520, 20, 18, 42, 'dark', 1); w.ext('trim', [(402, 6), (426, 6), (422, 46, 4), (406, 46, 4)], 12, 0, .9, 2, (2, 2.4)); w.ext('dark', [(406, 45), (420, 45), (416, 60, 1), (410, 60, 1)], 2.2, 0, .5, 1)
    w.ext('trim', [(-14, 12, 4), (92, 12, 4), (86, -84, 6), (-8, -84, 6)], 24, -52, 1.2, 2, (4, 5), [w.para(40, -40 + i * 22, 36, 6, 0, 2.6, -76.4, 2) for i in range(3)]); w.tube('metal', [(-52, 12, 6), (-52, 26, 10), (-52, 26, 66), (-52, 12, 72)], 3, 10, 6); w.screws([(-4, 3), (82, 3), (0, -76), (78, -76)], -76, 3); belt(w, 30); w.rings('neon', 98, 98.1, 1, 20, 15, 1.2); w.led(-90, -30, 14, 26, 1.3)
    w.bipod(420, 2, 100, 44); w.mark('second', [[(-92 + i * 11, 41), (-86 + i * 11, 41), (-81 + i * 11, 46), (-87 + i * 11, 46)] for i in range(8)], 24.6, True); w.hands('grip', 'foreh', 146); return (0, 20, 562)


@arm('choeur')
def choeur(w):
    # Le chœur : pavillon de cloche, anneaux vibrants, tuyaux d'orgue.
    heavy(w, lambda: [w.para(-20, 30, 74, 10, 4, 2.6, e * 26.6, 3) for e in (1, -1)]); w.both(lambda e: [w.lathe('gold', [(0, 0), (0, 3.6), (70 + 12 * i, 3.6), (70 + 12 * i, 2.6), (62 + 12 * i, 2.6), (62 + 12 * i, 0)], (e * 25, 23 + i * 7, -88), 'z', 14, .3) for i in range(3)]); foreh(w, 'trim', cuts=lambda: [w.slotc(120 + i * 18, 24, 5, 3.4, 4, e * 27.6) for i in range(4) for e in (1, -1)])
    P = [(0, 20), (30, 22), (90, 27), (140, 36), (172, 48), (186, 58), (190, 60), (193, 59), (192, 55), (178, 46), (146, 33), (96, 23), (30, 17), (0, 16)]; w.lathe('second', [(z, r * .92) for z, r in P], (0, 20, 192), 'z', 48, 0, bore=True); w.obs[-1].data.set_sharp_from_angle(angle=.9)
    for z, r in ((214, 21.6), (262, 25), (312, 31.6), (356, 42.6)): w.torus('metal', (0, 20, z), r, 2.2, 'z', 40, 8, 1.4)
    w.torus('neon', (0, 20, 376), 50.4, 1.3, 'z', 48, 6); w.lathe('neon', [(-12, 0), (-10, 8), (0, 13), (10, 8), (12, 0)], (0, 20, 300), 'z', 24, 0); w.tube('metal', [(0, 20, 230), (0, 20, 262), (0, 20, 290)], 4, 12, 14); [w.tube('metal', [(0, 20, 300), (18 * math.cos(a), 20 + 18 * math.sin(a), 318), (29 * math.cos(a), 20 + 29 * math.sin(a), 330)], 1.8, 8, 6) for a in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6)]
    for i in range(6): a = math.radians(30 + 60 * i); w.tube('dark', [(22 * math.cos(a), 20 + 22 * math.sin(a), 190), (31 * math.cos(a), 20 + 31 * math.sin(a), 240), (31 * math.cos(a), 20 + 31 * math.sin(a), 290), (37 * math.cos(a), 20 + 37 * math.sin(a), 330)], 2, 8, 10)
    w.cell(-96, -10, -28, 19, 0 - 38, win=5) if False else w.cell(20, 90, -30, 20, 0, win=4); w.ext('trim', [(28, -6), (82, 8), (82, 12), (28, 12)], 11, 0, .8, 1); w.led(-90, 40, 14, 26, 1.2); w.hands('grip', 'foreh', 146); return (0, 20, 385)


@arm('bx-orage')
def orage(w):
    # Condensateur de tempête : tore, fourches isolées, tambour lumineux.
    heavy(w, lambda: [w.para(-68 + i * 26, 30, 9, 10, 5, 3, e * 26.8, 1.6) for i in range(6) for e in (1, -1)], slot='paint', second='second'); w.both(lambda e: [w.lens((e * 24, 30, 0), .01) if False else w.box('neon', (e * 24, 30, -68 + i * 26), (.7, 7, 5), .4) for i in range(6)]); foreh(w, 'second', cuts=lambda: [w.para(144, 16, 34, 9, 4, 2.4, e * 27.6, 3) for e in (1, -1)])
    w.both(lambda e: w.ext('second', [(190, 4, 3), (400, 12, 2), (418, 20, 2), (400, 28, 2), (190, 36, 3)], 4.4, e * 24, .8, 2, (2, 2.4), [w.slotc(230 + i * 38, 20, 13, 4) for i in range(5)])); w.lathe('metal', [(0, 0), (0, 9), (230, 9), (240, 4), (240, 0)], (0, 20, 190), 'z', 24, .6)
    for i in range(6): z = 210 + i * 34; w.torus('gold', (0, 20, z), 14, 4.4, 'z', 28, 10); w.torus('neon', (0, 20, z + 9), 12.4, 1.4, 'z', 28, 6); w.lathe('white', [(11, 9), (11, 13), (13, 14.4), (17, 14.4), (19, 13), (23, 13), (23, 9)], (0, 20, z), 'z', 24, .4, 1, None, True)
    w.both(lambda e: w.tube('metal', [(e * 24, 20, 410), (e * 22, 20, 428), (e * 12, 20, 440)], lambda u: 3.6 - 2.4 * u, 10, 4)); w.lathe('neon', [(-6, 0), (-4, 4), (0, 5.4), (4, 4), (6, 0)], (0, 20, 434), 'z', 16, 0); w.cell(-4, 96, -36, 25, 0, win=6); w.ext('trim', [(20, -8), (84, 4), (84, 12), (20, 12)], 12, 0, .8, 1)
    w.both(lambda e: w.tube('dark', [(e * 18, -30, 90), (e * 27, -16, 112), (e * 27, -13, 176), (e * 20, 6, 200)], 3, 10, 8)); w.mark('amber', [[(40, 41), (50, 41), (45, 48)]], 24.4, True) if False else None; w.hands('grip', 'foreh', 146); return (0, 20, 440)


@arm('bx-mistral-l')
def mistral_l(w):
    # Souffle chaud : deux bouteilles ambrées, lance ventilée, veilleuse bleue.
    heavy(w, lambda: [w.para(-86 + i * 9, 32, 2, 9, 4, 3, e * 26.8, .8) for i in range(6) for e in (1, -1)]); w.both(lambda e: w.plate('second', [(-24, 16, 2), (76, 16, 2), (82, 40, 2), (-14, 40, 4)], e * 25, 1.8)); w.lathe('white', [(0, 13), (-1.6, 13), (-1.6, 11), (0, 11)], (-26.6, 28, 30), 'x', 28, .3, 1, None, True); w.box('tail', (-28, 31, 33), (.4, .7, 7), .2, rot=('x', -40)); foreh(w, 'trim', cuts=lambda: [w.para(122 + i * 15, 14, 3, 14, 5, 3, e * 27.8, 1) for i in range(4) for e in (1, -1)])
    w.both(lambda e: [w.lathe('amber', [(0, 0), (4, 9), (12, 17), (24, 20), (118, 20), (130, 17), (138, 9), (140, 0)], (e * 24, -46, -46 + 26), 'z', 28, .5), w.rings('metal', 8, 88, 3, -46, 20.4, 1.8, e * 24, 1.6), w.lathe('metal', [(0, 0), (0, 7), (8, 7), (8, 5), (14, 5), (14, 0)], (e * 24, -46, 118), 'z', 16, .4)]) if False else None
    for e in (1, -1):
        x = e * 43; w.lathe('amber', [(0, 0), (4, 10), (12, 16), (22, 18), (102, 18), (112, 16), (120, 10), (124, 0)], (x, 4, -76), 'z', 28, 0); w.obs[-1].data.set_sharp_from_angle(angle=.8); w.rings('metal', -52, 26, 3, 4, 18.4, 1.8, x, 1.6); w.lathe('metal', [(0, 0), (0, 7), (8, 7), (8, 5), (16, 5), (16, 0)], (x, 4, 44), 'z', 16, .4); w.box('trim', (e * 28, 12, -12), (6, 6, 34), 1, 2); w.tube('dark', [(x, 4, 58), (x - e * 1, 2, 78), (e * 33, 4, 92), (e * 26, 10, 104)], 3.2, 10, 5)
    w.barrel(190, 330, 13, 20, 'metal', 8); w.lathe('dark', [(0, 15), (8, 21), (20, 23), (110, 23), (118, 20), (118, 16), (0, 14)], (0, 20, 322), 'z', 32, .8, 2, [w._rotbox((0, 20, 350 + i * 26), (40, 4, 8), a + 30 * (i % 2)) for i in range(3) for a in (0, 60, 120)], True); w.rings('gold', 204, 310, 6, 20, 13.8, 1.8); w.tube('metal', [(0, -4, 196), (0, -12, 230), (0, -12, 400), (0, -4, 436)], 3.6, 10, 12); w.lathe('metal', [(0, 5.4), (16, 5.4), (16, 3.6), (0, 3.6)], (0, -3, 430), 'z', 16, .4, 1, None, True); w.lathe('blue', [(0, 3), (8, 2.4), (18, 0)], (0, -3, 440), 'z', 12, 0)
    w.box('trim', (0, -7, 330), (6, 8, 7), 1, 2); w.box('trim', (0, -7, 250), (5, 6, 6), 1, 2); w.hands('grip', 'foreh', 146); return (0, 20, 440)
