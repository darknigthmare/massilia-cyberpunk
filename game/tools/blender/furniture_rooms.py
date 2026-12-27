"""Meubles d'intérieur des anciens lieux, et modules des volumes anonymes (comptoirs, rayonnages, portes, abris)."""
import math
from mathutils import Matrix
from beasts_kit import tau, turn
from furniture_kit import model


@model('table', 2400)
def table(w):
    w.rbox('wood', 0, 1035, 0, 2200, 45, 1150, 60, 'y', 10, 2); w.rbox('trim', 0, 1010, 0, 2120, 28, 1070, 50, 'y', 5); w.b('trim', 0, 940, 0, 1900, 70, 60, 6)
    for x in (-880, 880):
        for z in (-430, 430): w.tub('metal', [(x, 0, z), (x * .96, 1010, z * .9)], 28, 9); w.cyl('dark', (x, 0, z), 40, 24, 'y', 12, 5)
        w.b('metal', x * .97, 880, 0, 44, 44, 820, 5); w.b('metal', x * .99, 160, 0, 30, 30, 840, 4)
    w.b('metal', 0, 160, 0, 1740, 30, 30, 4); w.b('neon', 0, 1004, -536, 1900, 8, 10, 2); w.rbox('dark', 780, 1078, 380, 190, 14, 110, 20, 'y', 4); w.b('clothB', 780, 1090, 380, 60, 4, 8, 0)
    w.lathe('second', [(0, 0), (0, 38), (86, 44), (90, 37), (10, 30), (10, 0)], (-620, 1080, 200), 'y', 14, 0); w.b('trim', 420, 1080, -160, 230, 9, 320, 3, 1, ('y', 14)); w.b('glass', 420, 1089, -160, 206, 3, 296, 0, 1, ('y', 14))


@model('chair', 2400)
def chair(w):
    for x in (-300, 300): w.tub('metal', [(x, 14, -300), (x, 14, 300), (x * .98, 480, 250), (x * .98, 560, 280), (x * .94, 1400, 350)], 17, 8, 70, 4); w.tub('metal', [(x, 14, -300), (x, 520, -290), (x, 520, 240)], 17, 8, 60, 4)
    for z in (-280, 200): w.tub('metal', [(-300, 505, z), (300, 505, z)], 14, 7)
    w.rbox('paint', 0, 535, -10, 700, 60, 690, 110, 'y', 18, 3); w.rbox('leather', 0, 585, -20, 640, 62, 620, 110, 'y', 28, 3)
    with w.within(Matrix.Translation((0, 740, 292)) @ Matrix.Rotation(math.radians(7), 4, 'X')): w.rbox('paint', 0, 0, 0, 680, 690, 46, 110, 'z', 16, 3); w.rbox('leather', 0, 60, -36, 600, 560, 50, 90, 'z', 22, 3); w.b('dark', 0, 330, -62, 560, 8, 6, 2); w.b('neon', 0, 610, 27, 360, 10, 8, 3)
    [w.cyl('dark', (x, 0, z), 24, 14, 'y', 8, 3) for x in (-300, 300) for z in (-280, 280)]


@model('locker', 3400)
def locker(w):
    """Vestiaire à deux portes : ouïes, serrures à voyant, étiquettes, dessus incliné."""
    w.b('dark', 0, 0, 10, 940, 90, 580, 5); w.b('paint', 0, 85, 10, 1000, 1960, 630, 10, 2); w.prism('paint', [(-315, 2030), (330, 2030), (330, 2100), (-315, 2060)], -500, 500, 'x', 5)
    for e in (1, -1):
        x = e * 248; w.rbox('paint', x, 110, -312, 480, 1900, 26, 10, 'z', 5, 2); w.b('dark', 0, 100, -306, 8, 1920, 10, 0)
        for y in (330, 1690): [w.b('dark', x, y + i * 38, -327, 250, 14, 6, 2) for i in range(5)]; [w.prism('paint', [(-324, y + 14 + i * 38), (-342, y + 4 + i * 38), (-342, y + 10 + i * 38), (-324, y + 24 + i * 38)], x - 125, x + 125, 'x', 1) for i in range(5)]
        w.rbox('trim', x - e * 165, 980, -330, 90, 220, 16, 14, 'z', 4, 2); w.prism('metal', [(-336, 1020), (-366, 1030), (-366, 1140), (-336, 1150)], x - e * 165 - 14, x - e * 165 + 14, 'x', 4); w.b('neon' if e > 0 else 'amber', x - e * 165, 1172, -339, 44, 12, 6, 2)
        w.b('white', x + e * 40, 1540, -327, 160, 60, 5, 2); w.b('dark', x + e * 20, 1562, -331, 90, 12, 3, 0); [w.cyl('metal', (x + e * 238, y, -318), 9, 60, 'y', 8, 2) for y in (300, 1050, 1800)]


@model('lockerB', 3400)
def locker_b(w):
    """Variante : casiers superposés, une porte restée entrouverte, rouille et autocollants abstraits."""
    w.b('dark', 0, 0, 10, 940, 70, 580, 5); w.b('paint', 0, 65, 20, 1000, 2010, 610, 10, 2)
    for r in range(3):
        for e in (1, -1):
            x, y = e * 248, 90 + r * 660
            if r == 1 and e == 1:
                w.b('dark', x, y, -288, 450, 630, 10, 0); w.b('leather', x - 40, y + 40, -300, 260, 180, 40, 20, 2)
                with w.within(Matrix.Translation((x + 236, y, -300)) @ Matrix.Rotation(math.radians(-38), 4, 'Y')): w.rbox('second', -236, 0, -12, 470, 632, 24, 10, 'z', 5, 2); w.b('metal', -420, 280, -36, 30, 100, 20, 5)
                continue
            w.rbox('second' if (r + e) % 3 == 0 else 'paint', x, y, -298, 480, 638, 26, 10, 'z', 5, 2); [w.b('dark', x, y + 500 + i * 34, -313, 240, 13, 6, 2) for i in range(3)]; w.rbox('trim', x - e * 170, y + 230, -314, 70, 150, 14, 12, 'z', 3); w.b('metal', x - e * 170, y + 260, -328, 24, 90, 20, 5); w.b('neon' if r else 'tail', x - e * 170, y + 392, -314, 34, 10, 8, 2); w.b('white', x + e * 60, y + 90, -313, 130, 50, 4, 1)
    w.rbox('wood', -200, 2070, 60, 420, 190, 340, 14, 'y', 8, 2); w.rbox('second', 260, 2070, 30, 280, 130, 300, 30, 'y', 12, 2)


@model('archive', 4600)
def archive(w):
    """Meuble d'archives : tiroirs plats en bas, dossiers et boîtes sur les tablettes."""
    w.b('dark', 0, 0, 10, 1240, 80, 680, 5); w.b('paint', 0, 75, 340, 1300, 2025, 50, 6)
    for e in (1, -1): w.b('paint', e * 630, 75, 0, 40, 2025, 740, 7)
    for y in (75, 860, 1250, 1650, 2060): w.b('paint', 0, y, 0, 1250, 40, 730, 6)
    for i in range(4): y = 120 + i * 184; w.rbox('second' if i == 2 else 'paint', 0, y, -350, 1210, 172, 26, 8, 'z', 5, 2); [w.b('metal', x, y + 74, -376, 170, 20, 26, 6) for x in (-330, 330)]; w.b('white', 0, y + 60, -365, 120, 50, 4, 1)
    R = w.rng
    for r, y in enumerate((900, 1290, 1690)):
        x = -590
        while x < 560:
            k = float(R.uniform(26, 62)); h = float(R.uniform(230, 330)); big = R.random() < .16
            if big: k = 190; w.rbox('second', x + k / 2, y, -60, k - 6, 270, 460, 10, 'y', 6); w.b('dark', x + k / 2, y + 150, -292, 70, 30, 6, 2); w.b('neon' if R.random() < .4 else 'white', x + k / 2, y + 60, -292, 90, 30, 4, 1)
            else: sl = ('wood', 'clothA', 'second', 'trim', 'leather', 'paint')[int(R.integers(6))]; w.b(sl, x + k / 2, y, -70, k - 3, h, 420, 3); w.b('white' if R.random() < .5 else 'gold', x + k / 2, y + h * .6, -282, k * .5, h * .16, 4, 0)
            x += k + (60 if R.random() < .06 else 0)
    w.b('head', 0, 2048, -300, 1000, 8, 30, 2); w.b('neon', 0, 2084, -368, 1200, 10, 6, 2)


@model('bed', 3000)
def bed(w):
    """Couchage : châssis tubulaire, matelas capitonné, couverture repliée, oreiller."""
    for x in (-960, 960): w.tub('metal', [(x, 0, -370), (x, 760 if x < 0 else 560, -370), (x, 760 if x < 0 else 560, 370), (x, 0, 370)], 22, 9, 90); w.tub('metal', [(x, 360, -370), (x, 360, 370)], 16, 7); [w.cyl('dark', (x, 0, z), 32, 24, 'y', 10, 5) for z in (-370, 370)]
    for z in (-385, 385): w.b('paint', 0, 340, z, 1900, 110, 44, 8, 2)
    w.b('trim', 0, 420, 0, 1880, 26, 740, 5); w.rbox('second', 0, 446, 0, 1900, 210, 790, 90, 'y', 60, 4); w.rbox('clothA', 300, 520, 0, 1230, 160, 830, 60, 'y', 46, 4); w.rbox('clothA', -290, 600, 0, 230, 96, 836, 50, 'y', 40, 4)
    w.rbox('white', -720, 640, 0, 400, 130, 620, 110, 'y', 56, 4); w.b('neon', 0, 350, -410, 1500, 9, 8, 2); w.rbox('trim', -930, 660, -300, 60, 60, 60, 12, 'y', 5); w.lathe('amber', [(0, 0), (0, 24), (30, 20), (36, 0)], (-930, 720, -300), 'y', 10, 0)


@model('clinic', 4600)
def clinic(w):
    """Table de soins : piètement à vérin, assise articulée, bras d'examen, moniteur."""
    w.rbox('dark', 0, 0, 0, 1300, 70, 640, 120, 'y', 12, 2); w.rbox('paint', 0, 65, 0, 760, 420, 440, 70, 'y', 16, 2); w.rbox('metal', 0, 480, 0, 560, 90, 380, 40, 'y', 8); w.b('trim', 0, 560, 0, 2060, 60, 620, 12, 2)
    w.rbox('leather', 60, 615, 0, 1000, 140, 800, 90, 'y', 46, 4); w.rbox('leather', 850, 615, 0, 570, 130, 780, 90, 'y', 44, 4)
    with w.within(Matrix.Translation((-450, 640, 0)) @ Matrix.Rotation(math.radians(-24), 4, 'Z')): w.rbox('leather', -340, 0, 0, 680, 140, 800, 90, 'y', 46, 4); w.rbox('white', -540, 132, 0, 260, 74, 440, 70, 'y', 32, 3)
    for z in (-420, 420): w.tub('metal', [(-250, 610, z), (-250, 850, z), (420, 850, z), (420, 610, z)], 15, 7, 70)
    w.tub('metal', [(-900, 60, 330), (-900, 1560, 330), (-520, 1700, 200), (-340, 1640, 60)], 24, 9, 120, 5); w.lathe('second', [(0, 0), (10, 230), (46, 245), (80, 150), (100, 0)], (-330, 1540, 40), 'y', 24, 0); w.lathe('head', [(-6, 0), (-4, 190), (10, 200), (12, 0)], (-330, 1536, 40), 'y', 24, 0); w.torus('neon', (-330, 1560, 40), 236, 7, 'y', 24, 5)
    w.tub('metal', [(960, 560, 300), (960, 1220, 320)], 20, 8); w.screen(940, 1370, 270, 520, 360, 6, 6, kind='body'); w.tub('dark', [(960, 1200, 320), (1010, 800, 390), (900, 400, 360), (500, 120, 250)], 11, 5)
    w.vent(0, 130, -226, 440, 160, 5); w.b('neon', 0, 340, -226, 480, 10, 8, 2)


@model('shrine', 5200)
def shrine(w):
    """Autel de rue : soubassement de pierre, niche en arc, veilleuses, fleurs, ex-voto."""
    w.rbox('second', 0, 0, 0, 1500, 120, 800, 20, 'y', 12, 2); w.rbox('second', 0, 115, 20, 1380, 760, 700, 16, 'y', 12, 2); w.rbox('second', 0, 870, 0, 1520, 80, 800, 20, 'y', 14, 3); w.rbox('paint', 0, 210, -336, 1060, 560, 24, 16, 'z', 7, 2)
    for i in range(6): a = i * tau / 6; w.lathe('gold', [(0, 0), (-8, 34), (-16, 26), (-20, 0)], (130 * math.cos(a), 490 + 130 * math.sin(a), -346), 'z', 10, 0)
    w.lathe('neon', [(0, 0), (-10, 60), (-20, 44), (-24, 0)], (0, 490, -346), 'z', 16, 0); [w.b('white', x, 350 + (i % 2) * 150, -350, 90, 110, 8, 3) for i, x in enumerate((-430, -310, 310, 430))]
    A = [(x, 950) for x in (-560, )] + [(-560, 1500)] + [(560 * math.cos(math.pi - t * math.pi / 14) * 1., 1500 + 520 * math.sin(math.pi - t * math.pi / 14)) for t in range(1, 14)] + [(560, 1500), (560, 950)]
    B = [(400, 950), (400, 1500)] + [(400 * math.cos(t * math.pi / 14), 1500 + 370 * math.sin(t * math.pi / 14)) for t in range(1, 14)] + [(-400, 1500), (-400, 950)]
    w.prism('second', A + B, -260, 330, 'z', 8, 1, ang=20); w.prism('clothB', [(x * .74, y * 1.0 if y < 1000 else 950 + (y - 950) * .86) for x, y in A], 250, 300, 'z', 0); w.tub('neon', [(x, y, -272) for x, y in B[::-1]], 11, 5); w.tub('gold', [(x * .93, y - 20 if y > 1500 else y, -266) for x, y in A], 14, 6)
    w.lathe('gold', [(950, 0), (950, 120), (980, 110), (1010, 50), (1060, 44), (1100, 80), (1120, 78), (1120, 0)], (0, 0, 40), 'y', 18, 0); w.lathe('white', [(1120, 0), (1120, 92), (1300, 66), (1480, 84), (1560, 60), (1590, 34), (1650, 58), (1720, 52), (1760, 0)], (0, 0, 40), 'y', 16, 0); w.torus('gold', (0, 1690, 90), 120, 9, 'z', 24, 5)
    for i, (x, h) in enumerate(((-300, 90), (-210, 130), (-130, 70), (150, 110), (240, 80), (320, 140), (-620, 100), (620, 120), (680, 70))): z = -190 - 40 * (i % 3); w.lathe('white' if i % 3 else 'tail', [(0, 0), (0, 32), (h, 30), (h - 8, 22), (h - 8, 0)], (x, 950, z), 'y', 10, 0); w.lathe('amber', [(0, 0), (6, 9), (22, 7), (40, 0)], (x, 950 + h - 8, z), 'y', 6, 0)
    for e in (1, -1): w.lathe('paint', [(950, 0), (950, 60), (1080, 90), (1150, 60), (1170, 72), (1172, 0)], (e * 660, 0, 80), 'y', 14, 0); w.bush(e * 660, 1130, 80, 130, 260, 26, 'clothA', 26, 120); [w.lathe('skin', [(-18, 0), (-6, 32), (14, 28), (24, 0)], (e * 660 + 90 * math.cos(k * 1.3), 1300 + 40 * (k % 3), 80 + 90 * math.sin(k * 1.3)), 'y', 7, 0) for k in range(7)]


@model('bodypod', 4200)
def bodypod(w):
    """Caisson médical vertical : coque galbée, vitre bombée, couronne de conduites."""
    w.rbox('dark', 0, 0, 0, 1100, 110, 1100, 220, 'y', 12, 2, 5); w.rbox('paint', 0, 105, 60, 1060, 2000, 960, 280, 'y', 30, 3, 6); w.rbox('trim', 0, 2090, 40, 1000, 110, 900, 260, 'y', 20, 2, 5)
    w.rbox('trim', 0, 420, -400, 800, 1540, 110, 190, 'z', 16, 2, 5); w.rbox('dark', 0, 490, -452, 670, 1400, 20, 170, 'z', 3, 1, 5)
    n = 9; P = [(330 * math.sin(a), -462 - 105 * math.cos(a) + 18) for a in [math.pi * (i / (n - 1) - .5) for i in range(n)]]; w.prism('glass', [(x, z) for x, z in P], 560, 1830, 'y', 16, 2, ang=60)
    for y in (540, 1815): w.prism('metal', [(x * 1.05, z - 6 if abs(x) < 300 else z) for x, z in P], y, y + 34, 'y', 6, ang=60)
    for e in (1, -1): w.b('neon', e * 372, 560, -466, 12, 1290, 16, 4); w.tub('metal', [(e * 420, 200, -330), (e * 470, 500, -400), (e * 470, 1700, -400), (e * 400, 2080, -260)], 26, 8); w.tub('dark', [(e * 260, 2180, 100), (e * 330, 2330, 200), (e * 200, 2330, 420), (e * 160, 1900, 560), (e * 160, 200, 550)], 34, 8)
    w.screen(0, 330, -452, 420, 170, 3, 0, deep=24, kind='graph'); w.leds(0, 2010, -462, 5, 60); w.cyl('metal', (0, 2195, 40), 170, 60, 'y', 18, 12)


@model('tank', 2600)
def tank(w):
    """Cuve de culture de paillasse : tube lumineux tenu par trois montants, spirale et raccords."""
    w.cyl('dark', (0, 0, 0), 280, 120, 'y', 24, 14); w.cyl('trim', (0, 118, 0), 252, 70, 'y', 24, 10); w.cyl('trim', (0, 1500, 0), 252, 70, 'y', 24, 10); w.cyl('dark', (0, 1568, 0), 272, 90, 'y', 24, 18); w.cyl('metal', (0, 1655, 0), 90, 45, 'y', 14, 6)
    w.cyl('glass', (0, 186, 0), 222, 1316, 'y', 24, 2)
    for y in (430, 840, 1250): w.lathe('neon', [(-9, 224), (9, 224), (9, 232), (-9, 232)], (0, y, 0), 'y', 24, 0, bore=True)
    for i in range(3): a = math.tau * i / 3 + .5; w.cyl('metal', (252 * math.sin(a), 110, 252 * math.cos(a)), 15, 1470, 'y', 8, 3)
    w.tub('neon', [(230 * math.sin(t * .5), 240 + t * 24, 230 * math.cos(t * .5)) for t in range(51)], 9, 5)
    w.tub('dark', [(0, 1690, 0), (0, 1760, 60), (0, 1690, 200), (0, 1560, 288), (0, 60, 292)], 20, 7); w.rbox('second', 0, 40, -276, 190, 130, 40, 12, 'z', 4); w.leds(0, 120, -298, 4, 34)


@model('consent', 3400)
def consent(w):
    """Borne d'accueil : pupitre et grand écran, lecteur de main."""
    w.rbox('dark', 0, 0, 0, 1080, 70, 640, 60, 'y', 8, 2); w.prism('paint', [(-270, 65), (290, 65), (290, 1190, 40), (100, 1240, 40), (-310, 1080, 50), (-310, 990, 40)], -520, 520, 'x', 16, 3); [w.prism('trim', [(-290, 60), (310, 60), (310, 1205, 50), (100, 1262, 50), (-330, 1094, 60), (-330, 970, 50)], e * 524 - 14, e * 524 + 14, 'x', 6, 2) for e in (1, -1)]
    with w.within(Matrix.Translation((0, 1165, -110)) @ Matrix.Rotation(-math.radians(21), 4, 'X')): w.rbox('glass', 0, 0, -20, 900, 12, 300, 30, 'y', 4); w.lathe('neon', [(10, 78), (16, 78), (16, 88), (10, 88)], (-280, 0, -20), 'y', 22, 0, bore=True); w.rbox('clothB', -280, 10, -30, 74, 6, 80, 24, 'y', 1); [w.b('clothB', -310 + i * 20, 10, 40, 12, 6, 46, 1) for i in range(4)]; [w.b('white' if i else 'neon', 170, 11, 60 - i * 50, 400 - i * 60, 5, 18, 1) for i in range(4)]
    w.rbox('trim', 0, 1190, 160, 130, 170, 60, 20, 'z', 6); w.screen(0, 1720, 110, 900, 760, 22, 5, kind='body'); w.rbox('dark', 0, 330, -276, 820, 520, 14, 30, 'z', 4); w.b('neon', 0, 300, -276, 820, 12, 10, 3); w.vent(0, 420, -284, 560, 260, 7)


# ---------------------------------------------------------------- modules des volumes anonymes
@model('counter', 3000)
def counter(w):
    """Module de comptoir : 2 × 1,2 × 1 m ; se juxtapose, joues identiques."""
    w.b('dark', 0, 0, 40, 2000, 110, 860, 0); w.b('paint', 0, 105, 30, 1998, 980, 880, 3); w.b('second', 0, 1130, -20, 2000, 60, 1040, 0); w.b('trim', 0, 1085, -10, 1999, 48, 980, 0); w.tub('second', [(-1000, 1160, -536), (1000, 1160, -536)], 30, 8)
    for i in range(3): x = -667 + i * 667; w.rbox('trim', x, 190, -418, 620, 800, 26, 16, 'z', 6, 2); w.rbox('paint', x, 232, -430, 540, 716, 22, 12, 'z', 8, 2)
    w.b('neon', 0, 1070, -500, 2000, 12, 14, 0); w.b('neon', 0, 100, -404, 2000, 10, 10, 0); w.tub('metal', [(-1000, 190, -560), (1000, 190, -560)], 22, 8); [w.tub('metal', [(x, 190, -560), (x, 230, -430)], 15, 6) for x in (-660, 660)]


@model('till', 3200)
def till(w):
    """Dessus de comptoir : écran de caisse, lecteur, plateau, bouteilles."""
    w.rbox('trim', -520, 0, 60, 300, 26, 260, 40, 'y', 7); w.tub('metal', [(-520, 20, 100), (-520, 230, 110)], 18, 8); w.screen(-520, 330, 70, 460, 300, 12, 10); w.rbox('dark', -120, 0, -160, 130, 60, 200, 24, 'y', 10, 2); w.b('neon', -120, 62, -200, 80, 5, 60, 1); w.rbox('metal', 480, 0, 0, 620, 20, 420, 40, 'y', 6, 2)
    for i in range(7): x, z = 280 + (i % 4) * 130, -90 + (i // 4) * 170; h = 180 + (i * 47) % 110; w.lathe(('clothA', 'amber', 'glass', 'clothB', 'second')[i % 5], [(0, 0), (0, 38), (h * .58, 38), (h * .75, 15), (h, 14), (h, 0)], (x, 18, z), 'y', 12, 0)
    for i in range(3): w.lathe('white', [(0, 0), (0, 30), (80, 38), (84, 32), (10, 24), (10, 0)], (120, 0, -120 + i * 100), 'y', 12, 0)


@model('shelf', 7000)
def shelf(w):
    """Gondole de magasin double face : 2 m de long, 2,6 m de haut, 1,1 m de profondeur ; articles anonymes."""
    w.b('dark', 0, 0, 0, 1990, 140, 1080, 8); w.b('paint', 0, 130, 0, 1970, 2420, 50, 5); w.b('trim', 0, 2520, 0, 2000, 80, 300, 10, 2); R = w.rng
    for e in (1, -1): w.b('metal', e * 985, 130, 0, 30, 2440, 90, 5)
    for k in (0, 180):
        with w.within(turn('y', k)):
            w.b('head', 0, 2505, -140, 1900, 10, 30, 2)
            for r in range(5):
                y = 140 + r * 470; d = 500 - r * 45; w.b('metal', 0, y, -d / 2 - 20, 1960, 24, d, 4); w.b('second', 0, y - 14, -d - 24, 1960, 46, 10, 3); [w.b('neon' if (i + r) % 5 == 0 else 'white', -820 + i * 330, y - 4, -d - 30, 90, 26, 4, 1) for i in range(6)]
                x = -930
                while x < 900:
                    q = int(R.integers(5)); ww = float(R.uniform(80, 210)); h = float(R.uniform(110, 330)); sl = ('paint', 'second', 'clothA', 'clothB', 'amber', 'wood', 'trim', 'gold', 'leather')[int(R.integers(9))]; z = -d + 70
                    if q < 3: w.b(sl, x + ww / 2, y + 24, z, ww - 8, h, 150, 6); w.b('white', x + ww / 2, y + 24 + h * .4, z - 76, ww * .6, h * .22, 4, 0)
                    else: rr = min(ww, 120) / 2; w.lathe(sl, [(0, 0), (0, rr), (h * .8, rr), (h, rr * (.4 if q == 3 else .95)), (h, 0)], (x + rr, y + 24, z), 'y', 9, 0); ww = rr * 2 + 8
                    x += ww + (110 if R.random() < .12 else 4)


@model('bay', 6000)
def bay(w):
    """Allée de baies : module de 2,2 m de profondeur, 1,1 m de large, 3,45 m de haut ; façades des deux côtés (±x)."""
    w.b('dark', 0, 0, 0, 2180, 120, 1098, 0); w.b('paint', 0, 115, 0, 2080, 3200, 1096, 8); w.b('trim', 0, 3300, 0, 2180, 150, 1098, 6)
    for k in (90, -90):
        with w.within(turn('y', k)):
            w.hoop('trim', 0, 120, -1050, 1080, 3180, 70, 60, 16, 6); w.b('dark', 0, 180, -1042, 960, 3060, 10, 0); y = 210; i = 0
            while y < 3060:
                h = (100, 200, 100, 100, 300, 200)[i % 6]
                w.b('metal' if i % 5 == 2 else 'trim', 0, y + 4, -1062, 900, h - 9, 30, 5)
                if h == 100: w.b('dark', 80, y + 26, -1080, 520, 44, 6, 1); [w.b('neon' if (i + j) % 3 else 'amber', -400 + j * 36, y + 42, -1080, 20, 11, 6, 0) for j in range(5)]
                elif h == 200: [w.rbox('dark', -375 + j * 150, y + 26, -1080, 130, 146, 10, 8, 'z', 2) for j in range(6)]; [w.b('clothB' if (j + i) % 4 else 'neon', -375 + j * 150, y + 150, -1087, 50, 9, 5, 0) for j in range(6)]
                else: w.rbox('dark', 0, y + 30, -1080, 840, 230, 8, 10, 'z', 2); [w.lathe('metal', [(-3, 0), (-3, 92), (-9, 92), (-9, 78), (-5, 78), (-5, 0)], (-270 + j * 270, y + 145, -1080), 'z', 14, 0) for j in range(3)]; [w.torus('neon', (-270 + j * 270, y + 145, -1088), 84, 4, 'z', 14, 4) for j in range(3)]
                y += h; i += 1
            w.b('neon', 0, 3225, -1086, 820, 16, 8, 3); w.tub('dark', [(430, 300, -1080), (450, 1200, -1120), (430, 2300, -1115), (440, 3200, -1070)], 14, 5); w.tub('neon', [(-450, 500, -1078), (-465, 1300, -1104), (-450, 2100, -1078)], 7, 4)
    w.tub('metal', [(-700, 3500, -549), (-700, 3500, 549)], 60, 8); w.tub('dark', [(500, 3480, -549), (520, 3500, 0), (500, 3480, 549)], 44, 6)


@model('rail', 1800)
def rail(w):
    """Garde-corps : module de 2,5 m, main courante, lisses et tôle perforée basse."""
    for x in (-1200, 1200): w.b('dark', x, 0, 0, 130, 18, 130, 4); w.b('trim', x, 10, 0, 56, 1000, 56, 7); [w.cyl('metal', (x + a, 16, b), 9, 12, 'y', 6, 2) for a in (-45, 45) for b in (-45, 45)]
    w.tub('metal', [(-1250, 1030, 0), (1250, 1030, 0)], 30, 10); w.b('neon', 0, 990, 0, 2380, 9, 16, 2)
    for y in (430, 620, 810): w.tub('metal', [(-1200, y, 0), (1200, y, 0)], 13, 7)
    w.rbox('paint', 0, 100, 0, 2280, 260, 16, 20, 'z', 4, 2); [w.rbox('dark', -980 + i * 280, 165, 0, 170, 130, 20, 40, 'z', 1) for i in range(8)]


@model('cover', 3400)
def cover(w):
    """Abri de composite : 2 × 1,2 × 1,6 m ; bloc biseauté, plaques boulonnées, prises de levage."""
    w.b('dark', 0, 0, 0, 1900, 90, 1420, 8); w.prism('second', [(-790, 70), (790, 70), (790, 330, 30), (560, 780, 60), (520, 1150, 60), (-520, 1150, 60), (-560, 780, 60), (-790, 330, 30)], -990, 990, 'x', 18, 2, 4)
    for e in (1, -1): w.prism('trim', [(-800, 120), (800, 120), (800, 340, 30), (575, 790, 60), (535, 1165, 60), (-535, 1165, 60), (-575, 790, 60), (-800, 340, 30)], e * 720 - 60, e * 720 + 60, 'x', 9, 2, 4)
    for k in (0, 180):
        with w.within(turn('y', k)):
            w.rbox('paint', 0, 130, -800, 1180, 190, 20, 16, 'z', 6, 2); w.bolts([(x, y) for x in (-540, 540) for y in (165, 285)], -811, 14); w.stripes(0, 185, -812, 900, 80, 10)
            with w.within(Matrix.Translation((0, 370, -778)) @ Matrix.Rotation(math.radians(27), 4, 'X')): w.rbox('paint', 0, 20, 0, 1160, 400, 26, 20, 'z', 7, 2); [w.bolt(x, y, -14, 14) for x in (-530, 530) for y in (60, 380)]; w.b('neon', 0, 60, -16, 700, 12, 8, 3)
            w.rbox('trim', 0, 850, -545, 900, 220, 26, 30, 'z', 8, 2)
    for x in (-420, 420): w.tub('metal', [(x - 90, 1140, 0), (x - 80, 1230, 0), (x + 80, 1230, 0), (x + 90, 1140, 0)], 18, 7, 40)
    w.rbox('dark', 0, 1148, 0, 560, 12, 760, 40, 'y', 4)


@model('gate', 4200)
def gate(w):
    """Porte de service : montants, linteau équipé, deux vantaux ; passage de 3,2 m, hauteur 2,7 m."""
    for e in (1, -1): w.b('paint', e * 1840, 0, 0, 400, 2700, 550, 16, 2); w.b('dark', e * 1840, 0, 0, 440, 130, 590, 10); [w.rbox('trim', e * 1840, 300, z, 250, 1900, 20, 24, 'z', 6, 2) for z in (-280, 280)]; [w.b('neon', e * 1660, 200, z, 16, 2060, 14, 4) for z in (-270, 270)]; [w.rbox('dark', e * 1840, 1080, z * 1.03, 160, 300, 20, 16, 'z', 4, 2) for z in (-285, 285)]; [w.b('neon' if e > 0 else 'clothB', e * 1840, 1290, z * 1.03, 90, 40, 26, 3) for z in (-285, 285)]
    w.b('paint', 0, 2290, 0, 4060, 410, 560, 16, 2); w.b('trim', 0, 2250, 0, 3280, 60, 420, 8)
    for k in (0, 180):
        with w.within(turn('y', k)): w.rbox('dark', 0, 2370, -286, 2300, 220, 16, 30, 'z', 4, 2); w.b('neon', 0, 2470, -297, 1900, 26, 8, 6); w.vent(-1500, 2360, -284, 420, 230, 5); w.vent(1500, 2360, -284, 420, 230, 5)
    w.b('metal', 0, 0, 0, 3300, 34, 420, 6); w.stripes(0, 0, -216, 3000, 32, 24)
    for e in (1, -1):
        w.b('trim', e * 800, 30, 0, 1590, 2230, 90, 8, 2)
        for k in (0, 180):
            s = e if k == 0 else -e
            with w.within(turn('y', k)): w.rbox('paint', s * 800, 120, -52, 1420, 760, 24, 30, 'z', 8, 2); w.rbox('paint', s * 800, 1580, -52, 1420, 580, 24, 30, 'z', 8, 2); w.rbox('dark', s * 800, 960, -50, 1420, 540, 14, 30, 'z', 4); w.rbox('glass', s * 760, 1020, -56, 1080, 420, 10, 30, 'z', 3); w.tub('metal', [(s * 90, 940, -60), (s * 90, 960, -110), (s * 90, 1480, -110), (s * 90, 1500, -60)], 16, 7, 30)
    w.b('dark', 0, 40, 0, 14, 2200, 100, 0)


@model('plaque', 2000)
def plaque(w):
    """Panneau d'information : 0,92 × 1,42 m, épaisseur 0,12 m ; bas du cadre à zéro."""
    w.rbox('trim', 0, 0, 0, 920, 1420, 110, 50, 'z', 12, 3); w.hoop('metal', 0, 14, -52, 890, 1390, 20, 14, 40, 4); w.screen(0, 830, -50, 780, 980, 27, kind='data', deep=26); w.rbox('dark', 0, 90, -56, 780, 200, 14, 20, 'z', 4); w.b('neon', 0, 60, -58, 700, 10, 8, 2); [w.cyl('metal', (-280 + 80 * i, 190, -62), 20, -10, 'z', 12, 4) for i in range(4)]; w.b('clothB', 200, 170, -64, 220, 40, 6, 2)


@model('lift', 5200)
def lift(w):
    """Pont élévateur : quatre colonnes, deux chemins de roulement ; 4,5 × 6 m."""
    for x in (-2100, 2100):
        for z in (-2700, 2700): w.b('dark', x, 0, z, 420, 24, 420, 6); w.b('paint', x, 20, z, 210, 2380, 210, 12, 2); w.b('metal', x - math.copysign(108, x), 60, z, 12, 2280, 90, 2); [w.cyl('metal', (x + a, 22, z + b), 20, 22, 'y', 6, 4) for a in (-160, 160) for b in (-160, 160)]; w.b('trim', x, 2390, z, 250, 50, 250, 8)
    for z in (-2700, 2700): w.b('paint', 0, 180, z, 4150, 150, 190, 10)
    for x in (-1050, 1050): w.b('trim', x, 230, 0, 620, 110, 5900, 10); w.b('metal', x, 338, 0, 560, 14, 5800, 3); [w.b('dark', x, 350, -2700 + i * 385, 500, 8, 60, 2) for i in range(15)]; [w.b('amber', x + e * 300, 338, 0, 24, 40, 5800, 4) for e in (1, -1)]; w.prism('metal', [(-2950, 338), (-2950, 230), (-3000 - 400, 10), (-3000 - 440, 10)], x - 280, x + 280, 'x', 3)
    w.rbox('paint', -2100, 1000, -2860, 330, 520, 130, 26, 'z', 10, 2); w.screen(-2100, 1390, -2928, 240, 170, 3, deep=14); [w.cyl(('neon', 'amber', 'tail')[i], (-2180 + i * 80, 1130, -2925), 26, -20, 'z', 12, 5) for i in range(3)]; w.cyl('metal', (-2100, 120, -2480), 150, 420, 'y', 16, 14); w.b('neon', 0, 250, -2798, 3700, 12, 8, 3)


@model('sofa', 3000)
def sofa(w):
    """Banquette de club : module de 1,35 m, capitons verticaux, accoudoirs gainés."""
    w.b('dark', 0, 60, 20, 1240, 120, 820, 10); w.b('neon', 0, 90, -396, 1200, 14, 10, 4); [w.cyl('metal', (x, 0, z), 24, 70, 'y', 8, 4) for x in (-560, 560) for z in (-330, 380)]
    w.rbox('leather', 0, 175, 0, 1330, 200, 900, 90, 'y', 40, 3); w.rbox('leather', 0, 360, -60, 1080, 210, 760, 110, 'y', 70, 5)
    for i in range(5): w.rbox('leather', -440 + i * 220, 480, 350, 222, 560, 190, 80, 'y', 60, 4)
    w.tub('metal', [(-620, 1040, 440), (620, 1040, 440)], 18, 8)
    for e in (1, -1): w.rbox('leather', e * 600, 180, 30, 150, 520, 930, 66, 'y', 54, 4); w.rbox('wood', e * 600, 694, 0, 130, 26, 700, 40, 'y', 8, 2)


@model('roundTable', 1800)
def roundtable(w):
    w.lathe('dark', [(0, 0), (0, 330), (20, 325), (60, 90), (90, 60), (640, 52), (690, 150), (700, 0)], (0, 0, 0), 'y', 26, 4); w.lathe('second', [(690, 0), (690, 520), (704, 550), (736, 550), (750, 530), (750, 0)], (0, 0, 0), 'y', 32, 0); w.torus('neon', (0, 706, 0), 546, 9, 'y', 36, 5)
    w.lathe('glass', [(750, 0), (750, 40), (770, 6), (850, 6), (870, 44), (960, 52), (964, 44), (880, 0)], (180, 0, -120), 'y', 14, 0); w.lathe('amber', [(870, 0), (872, 40), (930, 46), (932, 0)], (180, 0, -120), 'y', 14, 0); w.lathe('clothB', [(750, 0), (750, 34), (880, 38), (884, 0)], (-160, 0, 100), 'y', 12, 0); w.lathe('gold', [(750, 0), (750, 80), (762, 86), (766, 0)], (-20, 0, -260), 'y', 16, 0)


@model('stool', 1500)
def stool(w):
    w.lathe('dark', [(0, 0), (0, 250), (16, 246), (40, 80), (60, 44), (560, 34), (600, 90), (610, 0)], (0, 0, 0), 'y', 22, 0); w.torus('metal', (0, 260, 0), 170, 14, 'y', 22, 6); [w.tub('metal', [(40 * math.cos(a), 300, 40 * math.sin(a)), (170 * math.cos(a), 260, 170 * math.sin(a))], 9, 5) for a in (0, 2.1, 4.2)]; w.lathe('leather', [(600, 0), (600, 215), (630, 240), (680, 236), (704, 190), (712, 0)], (0, 0, 0), 'y', 26, 0); w.torus('neon', (0, 606, 0), 222, 7, 'y', 26, 5)


@model('workbench', 5600)
def workbench(w):
    """Établi : module de 2,6 m, plateau épais, étau, tiroirs, panneau d'outils bas."""
    for x in (-1180, 1180): [w.b('trim', x, 0, z, 90, 980, 90, 7) for z in (-500, 500)]; w.b('trim', x, 120, 0, 70, 70, 980, 5)
    w.b('trim', 0, 220, 0, 2300, 40, 960, 5); w.b('trim', 0, 890, 0, 2440, 90, 1060, 6); w.rbox('wood', 0, 975, 0, 2590, 90, 1240, 16, 'y', 9, 2); w.b('metal', 0, 978, -624, 2580, 84, 12, 3)
    w.b('paint', 780, 270, -30, 700, 620, 900, 8); [w.rbox('paint', 780, 285 + i * 200, -486, 670, 186, 24, 8, 'z', 5, 2) for i in range(3)]; [w.b('metal', 780, 380 + i * 200, -506, 260, 22, 24, 6) for i in range(3)]
    w.rbox('second', -650, 262, 0, 560, 380, 560, 30, 'y', 12, 2); w.lathe('paint', [(0, 0), (0, 200), (30, 210), (330, 210), (360, 200), (360, 0)], (-40, 262, 60), 'y', 18, 0)
    w.b('paint', -900, 1062, -430, 260, 60, 260, 10); w.b('paint', -900, 1110, -470, 200, 150, 120, 14, 2); w.b('paint', -900, 1110, -330, 200, 150, 90, 14, 2); w.b('metal', -900, 1200, -404, 190, 62, 12, 3); w.cyl('metal', (-900, 1170, -530), 20, -130, 'z', 10, 5); w.tub('metal', [(-1010, 1170, -640), (-790, 1170, -640)], 9, 6)
    w.b('trim', 0, 1062, 560, 2560, 420, 30, 6); [w.tub('metal', [(-1000 + i * 190, 1420, 536), (-1000 + i * 190, 1190 + (i * 37) % 90, 536)], 11, 6) for i in range(8)]; [w.b(('paint', 'amber', 'clothB', 'tail')[i % 4], -1000 + i * 190, 1330, 530, 40, 110, 34, 8) for i in range(8)]; w.b('head', 0, 1488, 480, 2200, 14, 60, 3); w.b('trim', 0, 1498, 500, 2300, 24, 130, 5)
    w.rbox('dark', 330, 1062, -120, 560, 14, 420, 30, 'y', 4); w.rbox('metal', 300, 1074, -100, 230, 70, 160, 20, 'y', 8, 2); w.tub('neon', [(380, 1100, -60), (520, 1080, 60), (700, 1072, 40)], 7, 5); w.screen(900, 1260, 300, 460, 300, 8, 8, kind='graph'); w.b('trim', 900, 1062, 320, 220, 40, 160, 8); w.tub('dark', [(-300, 1062, 300), (-300, 1300, 260), (-160, 1420, 60), (-60, 1360, -60)], 13, 6); w.lathe('second', [(0, 0), (0, 90), (60, 40), (80, 0)], (-60, 1300, -70), 'y', 16, 0)


@model('bigTable', 3600)
def bigtable(w):
    """Grande table : module de 2 m, plateau de noyer cerclé, canal de câbles lumineux."""
    w.rbox('wood', 0, 920, 0, 2000, 80, 1900, 6, 'y', 8, 2); w.b('trim', 0, 885, 0, 1960, 38, 1820, 5); w.b('dark', 0, 996, 0, 2000, 8, 130, 0); w.b('neon', 0, 1000, -52, 1990, 6, 8, 0); w.b('neon', 0, 1000, 52, 1990, 6, 8, 0)
    for x in (-700, 700): w.prism('trim', [(-640, 0), (640, 0), (640, 60, 20), (230, 120, 60), (190, 760, 60), (560, 850, 40), (560, 890), (-560, 890), (-560, 850, 40), (-190, 760, 60), (-230, 120, 60), (-640, 60, 20)], x - 45, x + 45, 'x', 10, 2)
    w.b('trim', 0, 300, 0, 1400, 120, 60, 10)
    w.rbox('dark', -500, 1000, -520, 420, 18, 300, 24, 'y', 5); w.b('clothB', -500, 1018, -560, 330, 4, 150, 0); w.lathe('white', [(0, 0), (0, 40), (88, 46), (92, 38), (10, 30), (10, 0)], (60, 1000, -560), 'y', 14, 0); w.b('white', 500, 1000, -420, 300, 10, 400, 3, 1, ('y', 12)); w.b('leather', 560, 1010, 480, 330, 46, 430, 10, 2, ('y', -9)); w.lathe('second', [(0, 0), (0, 90), (40, 190), (70, 200), (74, 185), (20, 80), (20, 0)], (-420, 1000, 460), 'y', 18, 0)
    [w.lathe(('amber', 'clothA', 'skin')[i % 3], [(-36, 0), (-20, 34), (12, 38), (36, 20), (40, 0)], (-420 + 80 * math.cos(i * 1.6), 1130 + 30 * (i % 2), 460 + 80 * math.sin(i * 1.6)), 'y', 9, 0) for i in range(5)]


@model('rack', 5600)
def rack(w):
    """Rayonnage lourd : module de 1,9 m, trois niveaux, cartons, bacs et bidons."""
    for x in (-910, 910):
        for z in (-560, 560): w.b('paint', x, 0, z, 70, 3000, 70, 6); w.b('dark', x, 0, z, 130, 16, 130, 3)
        for i in range(4): w.tub('metal', [(x, 200 + i * 700, -540), (x, 850 + i * 700 if i < 3 else 2900, 540)], 15, 6)
    R = w.rng
    for r, y in enumerate((130, 1080, 2030)):
        for z in (-560, 560): w.b('amber' if r % 2 else 'paint', 0, y, z, 1780, 110, 56, 6)
        w.b('metal', 0, y + 100, 0, 1780, 18, 1100, 3); x = -840
        while x < 700:
            q = int(R.integers(4)); ww = float(R.uniform(330, 560)); h = float(R.uniform(280, 620)); d = float(R.uniform(640, 980))
            if x + ww > 880: break
            if q < 2: w.b('wood', x + ww / 2, y + 118, 0, ww - 20, h, d, 8); w.b('white', x + ww / 2, y + 118 + h * .55, -d / 2 - 2, ww * .3, h * .2, 4, 1); w.b('second', x + ww / 2, y + 118, 0, 60, h + 3, d + 5, 1)
            elif q == 2: w.rbox('second', x + ww / 2, y + 118, 0, ww - 20, h, d, 40, 'y', 14, 2); w.rbox('trim', x + ww / 2, y + 110 + h, 0, ww - 6, 40, d + 14, 40, 'y', 9, 2); w.b('neon', x + ww / 2, y + 118 + h * .6, -d / 2 - 3, 90, 14, 6, 2)
            else: rr = ww * .4; w.lathe('clothB', [(0, 0), (0, rr), (h * .9, rr), (h, rr * .7), (h, 0)], (x + ww / 2, y + 118, -120), 'y', 18, 6)
            x += ww + 20


@model('wardrobe', 3000)
def wardrobe(w):
    w.b('dark', 0, 0, 0, 1920, 90, 1100, 6); w.b('wood', 0, 85, 20, 2000, 2280, 1160, 10, 2); w.b('trim', 0, 2350, 0, 2020, 50, 1200, 8, 2)
    for e in (1, -1): w.rbox('paint', e * 495, 110, -572, 970, 2220, 30, 10, 'z', 6, 2); [w.rbox('wood', e * 495, 150 + i * 550, -590, 880, 510, 12, 16, 'z', 4) for i in range(4)]; w.b('metal', e * 60, 900, -612, 24, 620, 36, 7); w.b('neon', e * 26, 130, -590, 8, 2180, 8, 2)
    w.rbox('leather', -480, 2400, 60, 760, 260, 520, 60, 'y', 30, 3); [w.b('metal', -480 + e * 200, 2450, -204, 50, 160, 14, 4) for e in (1, -1)]; w.tub('leather', [(-600, 2600, -200), (-580, 2650, -240), (-380, 2650, -240), (-360, 2600, -200)], 16, 6)


@model('labbench', 4600)
def labbench(w):
    """Paillasse : module de 2,3 m, plan clair, bacs, instruments et tubes éclairés."""
    w.b('dark', 0, 0, 20, 2280, 90, 1700, 5); w.b('paint', 0, 85, 20, 2296, 760, 1800, 3); w.b('second', 0, 840, 0, 2300, 66, 2000, 3); w.b('neon', 0, 822, -990, 2300, 10, 10, 0)
    for k in (0, 180):
        with w.within(turn('y', k)): [w.rbox('second' if i == 1 else 'paint', -765 + i * 765, 130, -884, 720, 660, 24, 12, 'z', 6, 2) for i in range(3)]; [w.b('metal', -765 + i * 765, 700, -908, 260, 22, 26, 6) for i in range(3)]
    w.b('trim', 0, 1240, 0, 2100, 30, 360, 6); [w.b('metal', x, 900, 0, 30, 350, 260, 4) for x in (-1000, 1000)]; w.b('head', 0, 1230, 0, 1900, 10, 40, 2)
    [w.lathe(('clothB', 'neon', 'amber', 'clothA')[i % 4], [(0, 0), (0, 30), (120 + (i * 31) % 90, 30), (150 + (i * 31) % 90, 12), (190 + (i * 31) % 90, 12), (190 + (i * 31) % 90, 0)], (-850 + i * 150, 1270, -60 + (i % 2) * 110), 'y', 10, 0) for i in range(11)]
    w.rbox('second', -620, 905, -480, 520, 260, 420, 50, 'y', 18, 2); w.cyl('trim', (-620, 1160, -480), 170, 40, 'y', 22, 10); w.torus('neon', (-620, 1200, -480), 150, 7, 'y', 22, 5); w.leds(-620, 1010, -694, 4, 40)
    w.rbox('trim', 420, 905, -560, 330, 40, 300, 30, 'y', 8, 2); w.tub('second', [(420, 940, -440), (420, 1250, -440), (420, 1330, -520)], 44, 10); w.tub('trim', [(420, 1350, -540), (420, 1130, -600)], 34, 10); w.b('metal', 420, 1040, -590, 220, 20, 180, 5); w.screen(700, 1100, 520, 520, 340, 5, 0, kind='body'); w.b('trim', 700, 905, 540, 240, 40, 160, 8); w.rbox('metal', -300, 902, 560, 620, 12, 480, 60, 'y', 4); w.tub('metal', [(-300, 905, 830), (-300, 1190, 830), (-300, 1190, 640)], 18, 8, 80)


@model('desk', 5200)
def desk(w):
    """Bureau de guichet : 2,4 × 1,1 × 1 m, double écran, clavier, lampe, dossiers."""
    w.b('dark', 0, 0, 30, 2300, 70, 800, 5); w.rbox('paint', 0, 60, -380, 2380, 960, 60, 30, 'z', 12, 2); w.rbox('trim', 0, 180, -416, 2100, 640, 20, 26, 'z', 6, 2); w.b('neon', 0, 890, -416, 2200, 12, 12, 3)
    for e in (1, -1): w.b('paint', e * 1150, 60, 20, 60, 960, 780, 9, 2); w.b('paint', e * 890, 90, 120, 460, 850, 620, 8)
    w.rbox('wood', 0, 1010, 0, 2420, 60, 1000, 30, 'y', 12, 2); w.b('trim', 0, 1066, -430, 2380, 190, 40, 8, 2); w.rbox('second', 0, 1246, -450, 2420, 34, 300, 20, 'y', 9, 2)
    with w.within(turn('y', 180)): [w.screen(x, 1420, -60, 600, 380, 4 + i, 4, kind=k) for i, (x, k) in enumerate(((-420, 'data'), (240, 'map')))]; [w.b('trim', x, 1070, 0, 240, 24, 180, 7) or w.tub('metal', [(x, 1090, 10), (x, 1300, 10)], 18, 8) for x in (-420, 240)]; w.rbox('trim', -90, 1070, -300, 620, 22, 210, 20, 'y', 5); [w.b('second', -370 + i * 56, 1090, -365 + r * 48, 44, 10, 38, 3) for i in range(11) for r in range(3)]
    w.b('white', 860, 1070, 180, 230, 40, 320, 3, 1, ('y', 8)); w.b('second', 870, 1110, 190, 230, 30, 310, 3, 1, ('y', -5)); w.tub('metal', [(-1000, 1070, 200), (-1000, 1400, 160), (-820, 1560, 60)], 14, 7, 40); w.lathe('paint', [(0, 0), (0, 110), (70, 60), (100, 0)], (-800, 1470, 50), 'y', 16, 0); w.lathe('head', [(-4, 0), (-4, 90), (4, 90), (4, 0)], (-800, 1470, 50), 'y', 14, 0); w.cyl('trim', (-1000, 1070, 200), 90, 20, 'y', 16, 6)


@model('wallScreen', 1800)
def wallscreen(w):
    """Écran mural 2 × 1,2 m, origine au bas du cadre ; pour les panneaux et consoles plaqués au mur."""
    w.rbox('trim', 0, 0, 0, 2000, 1200, 90, 40, 'z', 12, 2); w.screen(0, 640, -40, 1880, 1040, 33, kind='map', deep=24); w.b('neon', 0, 40, -50, 1700, 14, 10, 3); w.leds(840, 70, -46, 3, 34)


@model('mural', 2600)
def mural(w):
    """Panneau technique mural : 1,45 × 2,7 m ; gaines, coffret, réglettes."""
    w.b('paint', 0, 0, 20, 1450, 2700, 50, 6); [w.rbox('trim', x, 60, -8, 660, 2580, 22, 18, 'z', 6, 2) for x in (-355, 355)]; w.bolts([(x, y) for x in (-650, -60, 60, 650) for y in (110, 2590)], -20, 12)
    w.rbox('paint', -355, 1200, -30, 500, 760, 50, 20, 'z', 9, 2); w.vent(-355, 1270, -56, 380, 260, 6); w.screen(-355, 1780, -54, 360, 200, 7, deep=14); w.rbox('dark', 355, 300, -20, 520, 900, 14, 20, 'z', 4)
    [w.tub(('metal', 'dark', 'second')[i % 3], [(200 + i * 78, 2600, -40), (200 + i * 78, 1350, -40), (160 + i * 90, 1150, -44), (160 + i * 90, 320, -36)], 16, 6) for i in range(5)]; [w.b('metal', 355, y, -44, 480, 40, 30, 5) for y in (520, 1500, 2300)]; w.b('neon', -355, 2300, -24, 480, 16, 10, 4); w.leds(-355, 1120, -24, 6, 60); w.vent(-355, 240, -22, 480, 560, 8)


@model('counterBox', 2200)
def counterbox(w):
    """Meuble bas générique : 1 × 1 × 1 m, panneaux embossés, dessus débordant ; variante étroite des modules."""
    w.b('dark', 0, 0, 0, 940, 80, 940, 5); w.b('paint', 0, 75, 0, 970, 860, 970, 8); w.rbox('second', 0, 930, 0, 1000, 70, 1000, 16, 'y', 12, 2)
    for k in range(4):
        with w.within(turn('y', 90 * k)): w.rbox('trim', 0, 130, -486, 860, 730, 18, 22, 'z', 5, 2); w.rbox('paint', 0, 170, -494, 780, 650, 14, 16, 'z', 5, 2); w.b('neon', 0, 906, -490, 900, 10, 8, 2)
    w.b('metal', 0, 620, -510, 260, 22, 24, 6)


@model('ceilingLight', 900)
def ceilinglight(w):
    """Réglette suspendue 2,2 m ; origine au bas."""
    w.prism('trim', [(-170, 20), (170, 20), (120, 86, 10), (-120, 86, 10)], -1100, 1100, 'x', 6, 2); w.b('head', 0, 0, 0, 2080, 26, 220, 8, 2); [w.b('neon', 0, 14, z, 2080, 10, 14, 2) for z in (-150, 150)]; [w.b('dark', x, 0, 0, 24, 30, 330, 5) for x in (-1085, 1085)]; [w.tub('metal', [(x, 80, 0), (x, 300, 0)], 6, 5) for x in (-800, 800)]


@model('railEnd', 900)
def rail_end(w):
    """Retour de garde-corps : 0,8 m."""
    for x in (-350, 350): w.b('dark', x, 0, 0, 120, 18, 120, 4); w.b('trim', x, 10, 0, 50, 1000, 50, 7)
    w.tub('metal', [(-400, 1030, 0), (400, 1030, 0)], 30, 10); w.rbox('paint', 0, 100, 0, 620, 260, 16, 20, 'z', 4, 2); [w.tub('metal', [(-350, y, 0), (350, y, 0)], 13, 7) for y in (430, 620, 810)]; w.b('neon', 0, 990, 0, 640, 9, 16, 2)
