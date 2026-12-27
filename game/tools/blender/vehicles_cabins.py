"""Massilia v0.79 : habitacles. Un intérieur par véhicule fermé, tiré des mêmes pièces et ajusté sur la caisse déjà livrée.
python vehicles_cabins.py <dossier .raw> [noms…]   puis   node tools/v79_cabins.cjs <dossier .raw>

La caisse est lue dans art/models/city-vehicles.s79 : largeurs, plancher et pavillon viennent de lancers de rayons,
l'habitacle ne peut donc pas traverser la tôle. Pavillon et montants sont l'envers de la caisse, dessiné par le jeu.
Écrit en (x, avant, haut) ; conduite à gauche : x positif. Os 1 : volant ou manche.
"""
import json, os, struct, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vehicles_bikes import *

PACK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../art/models/city-vehicles.s79')
"""Fiche : bassin du conducteur (avant), rangs arrière (avant, places), fin de l'espace, plancher au-dessus du bas de caisse.
`cloison` : paroi derrière les sièges avant ; `soute` : ce qui se trouve derrière ; `tablette` : début de la plage arrière."""
CABS = dict(
    micro=dict(hip=-.10, rows=[(-.74, 2)], shelf=-1.02, seat=.33), hatch=dict(hip=-.13, rows=[(-.83, 2)], shelf=-1.12), sedan=dict(hip=-.10, rows=[(-.92, 3)], shelf=-1.20),
    coupe=dict(hip=-.30, rows=[], shelf=-.72, floor=.14, seat=.17, sport=1), taxi=dict(hip=.20, rows=[(-.86, 3)], shelf=-1.18, seat=.32), limo=dict(hip=.40, rows=[(-1.18, 2)], shelf=-1.48, lounge=1),
    patrol=dict(hip=-.02, rows=[(-.90, 3)], shelf=-1.20, cage=-.46), rover=dict(hip=.06, rows=[(-.80, 3)], shelf=-1.12, seat=.34, floor=.20, wide=.56),
    van=dict(hip=.55, rows=[(-.32, 3), (-1.18, 3)], shelf=-1.50, floor=.24, seat=.36), minibus=dict(hip=1.52, rows=[(f, 4) for f in (.72, -.02, -.76, -1.50, -2.24)], end=1, floor=.32, seat=.44, bus=1),
    cargoVan=dict(hip=.76, wall=.24, load='rayons', floor=.28, seat=.38), service=dict(hip=.42, wall=-.10, load='rayons', floor=.24, seat=.36), medevac=dict(hip=.82, wall=.34, load='brancard', floor=.28, seat=.40),
    security=dict(hip=.56, wall=.02, load='bancs', floor=.26, seat=.38), prison=dict(hip=1.02, wall=.44, floor=.30, seat=.42), riotVan=dict(hip=1.06, wall=.46, floor=.32, seat=.46),
    industrial=dict(hip=1.90, truck=1), truck=dict(hip=2.14, truck=1), cargoTruck=dict(hip=2.64, truck=1), tanker=dict(hip=2.76, truck=1),
    airTaxi=dict(hip=.62, rows=[(-.26, 2)], shelf=-.62, seat=.14, floor=.13, air=1), airSedan=dict(hip=.52, rows=[(-.34, 2)], shelf=-.68, seat=.13, floor=.12, air=1),
    airVan=dict(hip=1.14, rows=[(.28, 2), (-.54, 2)], shelf=-.95, seat=.17, floor=.14, air=1), airBus=dict(hip=2.62, rows=[(f, 2) for f in (1.72, .92, .12, -.68, -1.48, -2.28)], shelf=-2.75, seat=.24, floor=.18, air=1, light=1),
    policeVTOL=dict(hip=1.04, rows=[(.16, 2)], shelf=-.28, seat=.16, floor=.14, air=1),
    boat=dict(boat=1, hip=-.32, seat=.46, room=(-1.19, .16, .66, .52), helm=1), tug=dict(boat=1, hip=.42, seat=.30, room=(-.09, 1.24, .72, 2.20), low=(-1.17, 1.16, .93, .70), helm=1),
    ferry=dict(boat=1, hip=1.18, seat=.34, room=(-.09, 2.06, 1.07, 2.60), low=(-3.74, 2.80, 1.72, .92), helm=1))


def body(name):
    """Caisse du paquet, premier niveau : sommets (x, avant, haut), triangles, matières."""
    b = open(PACK, 'rb').read(); n = struct.unpack_from('<I', b, 4)[0]; h = json.loads(b[8:8 + n]); at = (8 + n + 3) // 4 * 4; m = h['meshes'][name]; V, I = h['blocks']['v'], h['blocks']['i']
    v = np.frombuffer(b, 'u1', m['v'][1] * 16, at + V[1] + m['v'][0] * 16).reshape(-1, 16); l = m['lods'][0]; F = np.frombuffer(b, '<u2', l[1], at + I[1] + (m['i'][0] + l[0]) * 2).reshape(-1, 3).astype('i8')
    P = np.frombuffer(v[:, :6].tobytes(), '<u2').reshape(-1, 3) / 65535 * A3(m['s']) + A3(m['o']); return P[:, [0, 2, 1]], F, v[:, 6][F[:, 0]]


class Cabin:
    def __init__(self, kind):
        self.kind = kind; self.s = s = CABS[kind]; P, F, S = body(kind); self.P, self.F, self.S = P, F, S; self.b = FBag(); self.w = FBag(); self.info = {}
        self.tree = BVHTree.FromPolygons(P.tolist(), F.tolist(), all_triangles=True)
        G = F[S == SL['glass']]; N = unit(np.cross(P[G[:, 1]] - P[G[:, 0]], P[G[:, 2]] - P[G[:, 0]])); C = P[G].mean(1); self.glass = P[G].reshape(-1, 3)
        side = np.abs(C[:, 0]) > .62 * np.abs(P[G][:, :, 0]).max(); q = P[G[side]].reshape(-1, 3); fs = np.linspace(q[:, 1].min(), q[:, 1].max(), 26); bz = [q[np.abs(q[:, 1] - f) < .07][:, 2].min() if (np.abs(q[:, 1] - f) < .07).any() else np.nan for f in fs]; bz = A3(bz); k = np.isfinite(bz)
        bz = np.interp(fs, fs[k], bz[k]); self.fs, self.bz = fs, np.array([np.median(bz[max(0, i - 2):i + 3]) for i in range(len(bz))]); c = self.glass[np.abs(self.glass[:, 0]) < .25]; i = c[:, 1].argmax(); self.cowl = c[i, 1], c[i, 2]; self.g = P[:, 2].min()

    # --- mesures sur la caisse
    def ray(self, p, d, far=9.):
        h = self.tree.ray_cast(Vector(p), Vector(d), far); return None if h[0] is None else h[3]

    def half(self, f, z):
        d = self.ray((.0, f, z), (1, 0, 0), 4); return .0 if d is None else d

    def belt(self, f): return float(np.interp(f, self.fs, self.bz))
    def top(self, f, x=0.): z = self.belt(f) + .05; d = self.ray((x, f, z), (0, 0, 1), 3); return z + (d or .4)

    def clear(self, f, x):
        """Vrai sous un toit vitré : rien n'y est accroché."""
        h = self.tree.ray_cast(Vector((x, f, self.belt(f) + .05)), Vector((0, 0, 1)), 3); return h[0] is not None and self.S[h[2]] == SL['glass']

    def widths(self, fs, zs, gap=.016, soft=2):
        """Demi-largeur libre sur une grille, rabattue sur ses voisines pour ne jamais couper un passage de roue."""
        W = np.array([[self.half(f, z) for z in zs] for f in fs]); Q = W.copy(); n, m = W.shape
        for i in range(n):
            for j in range(m): Q[i, j] = W[max(0, i - 1):i + 2, max(0, j - 1):j + 2].min()
        for _ in range(soft): Q[1:-1] = np.minimum((Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4, W[1:-1])
        return np.maximum(Q - gap, .05)

    def sheet(self, G, slot, up, sym=False, angle=47., bag=None):
        """Nappe de points [i][j], tournée vers `up` (point ou direction visible)."""
        G = A3(G); n, m = G.shape[:2]; V = G.reshape(-1, 3); F = grid_faces(n, m); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); (bag or self.b).add((V, F if (c @ A3(up)).sum() > 0 else F[:, ::-1]), slot, sym=sym, angle=angle)

    # --- pièces
    def seat(self, x, f, z, w=.25, h=.60, tilt=14, head=True, base=None, slot='clothA', edge='leather', sport=False, light=False, face=1):
        """Siège : assise et dossier à bourrelets, appuie-tête, glissières. (f, z) : bassin ; face -1 : dos à la route."""
        b = self.b; M = euler(tilt); D = np.diag([1., face, 1.]); O = A3([x, f, z]); k = 1 if not light else 0; q = FBag()
        def put(part, sl, at=(0, 0, 0), R=None, sym=False): q.add(part, sl, at, R, sym=sym)
        up = lambda u, v, t: A3([0, -.12, -.03]) + M @ A3([u, v, t])
        if light:   # siège de transport : coque et deux coussins
            put(rblock((w, .215, .045), .035, 1), slot, (0, .09, -.075)); put(rblock((w, .035, h * .5), .032, 1), slot, up(0, -.02, h * .5), M); put(rbox((w * .96, .014, h * .47), .008), 'trim', up(0, -.062, h * .5), M); put(tube([up(-w * .55, -.03, h * .98), up(-w * .5, -.03, h * 1.09), up(w * .5, -.03, h * 1.09), up(w * .55, -.03, h * .98)], .011, 6, 2), 'metal')
        else:
            put(rblock((w * .66, .225, .055), .035, 2), slot, (0, .105, -.085), euler(-5)); put(rblock((w * .20, .235, .070), .048, 2), edge, (w * .80, .10, -.070), euler(-5), True); put(rblock((w * .94, .040, .050), .036, 2), edge, (0, .325, -.075))
            put(rblock((w * .62, .042, h * .46), .036, 2), slot, up(0, -.030, h * .48), M); put(rblock((w * .19, .062, h * .44), .046, 2), edge, up(w * .79, .006 if not sport else .022, h * .45), M @ euler(0, 0, 14), True); put(rblock((w * .80, .050, .070), .044, 2), edge, up(0, -.034, h * .93), M)
            put(rbox((w * .84, .018, h * .46), .012), 'trim', up(0, -.080, h * .49), M); [put(rbox((w * .60, .003, .0025), .001), 'dark', up(0, .0125, h * t), M) for t in (.24, .42, .60, .76)]
            put(rbox((.016, .11, .035), .010), 'trim', (w * .99, .02, -.10), sym=True)
        if head: put(rblock((.128 if not light else .10, .042, .074), .036, 2 if not light else 1), edge, up(0, -.012, h + (.105 if not sport else .085)), M); [put(rod(up(s * .05, -.03, h * .96), up(s * .05, -.02, h + .10), .006, 6), 'metal') for s in (-1, 1)]
        lo = (base if base is not None else z - .30) - z
        if lo < -.17: put(rbox((w * .62, .17, (-.13 - lo) / 2), .02), 'dark', (0, .08, (-.13 + lo) / 2)); [put(rbox((.014, .23, .010), .004), 'metal', (s * w * .66, .08, lo + .012)) for s in (-1, 1)]
        for V, F, s_, a in q.raw: V = V * [1, -1, 1]; F = F[:, ::-1]; V = V * [1, face, 1]; b.add((V, F if face > 0 else F[:, ::-1]), s_, O, angle=a)

    def bench(self, x0, x1, f, z, n, h=.56, tilt=17, base=None):
        """Banquette : une assise, n dossiers et appuie-tête."""
        b = self.b; M = euler(tilt); w = (x1 - x0) / 2; c = (x0 + x1) / 2; up = lambda u, v, t: A3([c, f - .12, z - .03]) + M @ A3([u, v, t]); lo = base if base is not None else z - .28
        b.add(rblock((w, .235, .060), .045, 2), 'leather', (c, f + .09, z - .085), euler(-6)); b.add(rblock((w, .055, h * .5), .045, 2), 'leather', up(0, -.045, h * .5), M); b.add(rbox((w * .97, .02, max(.03, (z - .13 - lo) / 2)), .01), 'dark', (c, f + .22, (z - .13 + lo) / 2)); u = 2 * w / n
        for i in range(n):
            q = -w + (i + .5) * u; b.add(rblock((u * .40, .195, .030), .026, 2), 'clothA', (c + q, f + .10, z - .045), euler(-6)); b.add(rblock((u * .40, .024, h * .40), .022, 2), 'clothA', up(q, .002, h * .50), M); b.add(rblock((.10, .036, .062), .030, 2), 'leather', up(q, -.020, h + .085), M); [b.add(rod(up(q + s * .045, -.04, h * .94), up(q + s * .045, -.03, h + .06), .006, 6), 'metal') for s in (-1, 1)]
            if i: b.add(rbox((.004, .16, .008), .002), 'dark', (c + q - u / 2, f + .10, z - .026), euler(-6))

    def tub(self, f0, f1, zf, z1=None, n=22, cards=True):
        """Plancher et garnitures de porte jusqu'à la ceinture, avec rebord sous la vitre."""
        fs = np.linspace(f0, f1, n); b = self.b; t = A3([0, .10, .22, .40, .58, .74, .86, .94, 1.]); L = []
        for f in fs: zb = (z1 or self.belt(f)) - .012; L.append([lerp(zf, zb, k) for k in t])
        W = self.widths_on(fs, L); G = []
        prof = A3([.0, .012, .020, .034, .046, .052, .044, .024, .0])   # modelé de la garniture
        for i, f in enumerate(fs): G.append([(W[i, j] - prof[j], f, L[i][j]) for j in range(len(t))])
        G = A3(G); self.sheet(G[:, :4], 'trim', (-1, 0, .1), True); self.sheet(G[:, 3:7], 'clothA' if cards else 'trim', (-1, 0, .1), True); self.sheet(G[:, 6:], 'trim', (-1, 0, .6), True)
        X = np.linspace(-1, 1, 9); self.sheet([[(x * (W[i, 0] + .006), f, zf + (.012 if abs(x) > .9 else 0)) for x in X] for i, f in enumerate(fs)], 'dark', (0, 0, 1)); self.G, self.Gf = G, fs; return G

    def widths_on(self, fs, L, gap=.016):
        W = np.array([[self.half(f, z) for z in l] for f, l in zip(fs, L)]); Q = W.copy(); n, m = W.shape
        for i in range(n):
            for j in range(m): Q[i, j] = W[max(0, i - 1):i + 2, max(0, j - 1):j + 2].min()
        return np.maximum(Q - gap, .06)

    def card(self, f, z):
        """Point de la garniture gauche à l'abscisse f et à la hauteur z."""
        i = int(np.clip(np.searchsorted(self.Gf, f), 1, len(self.Gf) - 1)); return float(min(np.interp(z, self.G[q][:, 2], self.G[q][:, 0]) for q in (i - 1, i)))

    def door(self, f, z, l=.30):
        """Accoudoir, poignée, contacteurs et haut-parleur de porte."""
        b = self.b; x = min(self.card(f + e * l, z) for e in (-.8, 0, .8)); b.add(rblock((.036, l, .026), .022, 2), 'leather', (x - .022, f, z), sym=True); b.add(rbox((.016, l * .30, .004), .002), 'dark', (x - .030, f + l * .55, z + .027), sym=True); [b.add(rbox((.006, .012, .004), .002), 'metal', (x - .030, f + l * (.42 + i * .13), z + .031), sym=True) for i in range(3)]
        q = self.card(f + l * .8, z + .10); b.add(tube([(q - .004, f + l * .55, z + .10), (q - .020, f + l * .62, z + .105), (q - .020, f + l * .95, z + .108), (q - .004, f + l * 1.02, z + .105)], .007, 6, 3), 'metal', sym=True)
        q = self.card(f + l * .7, z - .17); b.add(ring(.060, .006, 18, 5), 'dark', (q - .004, f + l * .7, z - .17), RX, sym=True); b.add(disc(.056, .003, .001, 18), 'dark', (q - .002, f + l * .7, z - .17), RX, sym=True)

    def across(self, prof, slot, up, k=11, bow=0., gap=.020, split=None, x0=-1., x1=1.):
        """Nappe transversale : profil (avant, haut) tendu d'une paroi à l'autre."""
        P = A3(prof); W = np.array([min(self.half(f, z), self.half(f - .03, z), self.half(f + .03, z)) for f, z in P]) - gap; W = np.maximum(W, .10); X = np.linspace(x0, x1, k); G = np.array([[(x * W[j], P[j, 0] - bow * x * x, P[j, 1]) for j in range(len(P))] for x in X]); self.sheet(G, slot, up); return W

    def screen(self, bag, x, f, z, w, h, tilt=12, lines=5, seed=0, yaw=0):
        """Écran discret : dalle sombre bordée, quelques traits lumineux."""
        M = euler(90 - tilt) if not yaw else euler(0, 0, yaw) @ euler(90 - tilt); at = lambda u, v, l=0.: A3([x, f, z]) + M @ A3([u, v, l]); bag.add(prism(fillet([(-w, -h), (w, -h), (w, h), (-w, h)], .010, 2), .006, .002), 'dark', at(0, 0), M); bag.add(rbox((w - .006, h - .006, .0012), .0005), 'lens', at(0, 0, .0066), M); r = np.random.default_rng(seed + 7)
        for i in range(lines): u = r.uniform(.12, .42) * w; bag.add(rbox((u, .0014, .0005), .0002), 'neon', at(-w * .86 + u, lerp(h * .66, -h * .66, i / max(1, lines - 1)), .0082), M)
        bag.add(ring(min(w, h) * .42, .0012, 20, 4), 'neon', at(w * .52, 0, .0078), M)

    def dash(self, hip, eye, zf, fw, xd, low=.0):
        """Planche de bord : dessus vers le pare-brise, casquette, façade, bouches d'air, écran central et combiné."""
        b = self.b; fc, zc = self.cowl; fb = hip[0] + .60; zt = min(self.belt(min(fb, self.fs[-1])) + .02, eye[1] - .25 + low); fc = min(fc - .025, self.nose(zc - .02)); zc = zc - .015
        if fc < fb + .10: fb = fc - .10
        top = [(fc, zc), (lerp(fc, fb, .30), lerp(zc, zt, .5)), (lerp(fc, fb, .65), zt - .004), (fb + .05, zt), (fb + .012, zt - .008), (fb, zt - .028)]; self.across(top, 'trim', (0, -.2, 1), 13, .03)
        self.across([(fb + .004, zt - .030), (fb + .016, zt - .045), (fb + .018, zt - .095), (fb + .004, zt - .108)], 'dark', (0, -1, 0), 13, .03); self.across([(fb + .002, zt - .106), (fb - .012, zt - .125), (fb + .004, zt - .185), (fb + .055, zt - .235)], 'leather', (0, -1, 0), 13, .03)
        self.across([(fb + .055, zt - .233), (fb + .10, zt - .30), (fb + .16, lerp(zt - .30, zf, .45)), (fw, zf + .10), (fw, zf - .01)], 'trim', (0, -1, .2), 9, .0); self.fb, self.zt = fb, zt
        bw = lambda x: fb - .03 * (x / max(.3, self.half(fb, zt - .07))) ** 2; X = self.half(fb, zt - .07) - .13
        for x in (-X, -.13, .13, X):   # bouches d'air
            b.add(rbox((.062, .008, .020), .006), 'metal', (x, bw(x) + .012, zt - .070)); b.add(rbox((.056, .009, .015), .004), 'dark', (x, bw(x) + .0095, zt - .070)); [b.add(rbox((.054, .004, .0014), .0006), 'trim', (x, bw(x) + .001, zt - .070 + e * .006)) for e in (-1, 0, 1)]
        self.across([(fb - .0135, zt - .122), (fb - .0155, zt - .125), (fb - .0145, zt - .129)], 'neon', (0, -1, 0), 13, .03, .10)
        # combiné du conducteur sous sa casquette, écran central
        b.add(rblock((.165, .06, .012), .010, 2), 'trim', (xd, fb + .012, zt + .058), euler(-6)); [b.add(rbox((.007, .05, .034), .005), 'trim', (xd + s * .160, fb + .016, zt + .024)) for s in (-1, 1)]; self.screen(b, xd, fb + .030, zt + .018, .145, .036, 12, 3, 1); self.screen(b, 0 if xd > .25 else -.02, fb - .035, zt - .030, .125 if xd > .3 else .10, .072, 14, 5, 2)

    def nose(self, z):
        d = self.ray((0, self.info['hip'][2] if 'hip' in self.info else self.cowl[0] - .6, z), (0, 1, 0), 4); return 9. if d is None else (self.info['hip'][2] if 'hip' in self.info else self.cowl[0] - .6) + d - .03

    def wheel(self, c, r, up, kind='auto'):
        """Volant : jante gainée, moyeu, branches et commandes ; colonne et commodos fixes. `up` : élévation de l'axe."""
        w, b = self.w, self.b; M = euler(90 - up); at = lambda u, v, l=0.: A3(c) + M @ A3([u, v, l]); n = M @ A3([0, 0, 1.])
        if kind == 'air':   # manche à poignées
            for s in (-1, 1): w.add(tube([at(s * .05, -.03), at(s * r * .8, -.03), at(s * r, .02), at(s * r * 1.02, .10), at(s * r * .84, .135)], [.013, .014, .017, .017, .013], 10, 5), 'leather')
            w.add(rblock((.062, .042, .020), .016, 2), 'trim', at(0, -.02, .0), M); w.add(rbox((.034, .016, .002), .001), 'lens', at(0, -.012, .021), M); w.add(rbox((.020, .001, .0006), .0003), 'neon', at(0, -.012, .0235), M); [w.add(disc(.007, .004, .001, 10), 'tail' if s > 0 else 'metal', at(s * r * .84, .142, .006), M) for s in (-1, 1)]
        elif kind == 'boat':
            w.add(ring(r, .013, 36, 8), 'metal', c, M); w.add(ring(r * .985, .016, 36, 6, .5), 'wood', c, M)
            for a in np.arange(5) * 2 * math.pi / 5 + .314: w.add(rod(at(math.cos(a) * .03, math.sin(a) * .03, -.02), at(math.cos(a) * r, math.sin(a) * r), .008, 8), 'metal')
            w.add(disc(.036, .018, .005, 18), 'metal', at(0, 0, -.014), M)
        else:
            t = np.linspace(0, 2 * math.pi, 41)[:-1]; flat_ = np.where(np.sin(t) < -.78, .955, 1.); w.add(tube(np.array([at(math.cos(a) * r, math.sin(a) * r * k) for a, k in zip(t, flat_)]), .0155, 9, closed=True), 'leather'); w.add(rblock((r * .36, r * .30, .020), .016, 2), 'trim', at(0, -r * .02, -.012), M); w.add(rbox((r * .15, .0012, .0012), .0004), 'metal', at(0, r * .10, .010), M)
            for a, k in ((0, 1), (180, 1), (270, .9)):
                q = math.radians(a); d = A3([math.cos(q), math.sin(q)]); w.add(sweep([at(*(d * r * .28), -.014), at(*(d * r * .70), -.012), at(*(d * r * .97 * k), -.002)], [(-.020, -.005), (.020, -.005), (.016, .005), (-.016, .005)], n), 'trim')
            [w.add(rbox((.020, .010, .003), .002), 'metal', at(s * r * .55, 0, -.003), M) for s in (-1, 1)]
        e = A3(c) - n * .30; b.add(rod(A3(c) - n * .03, e, .030, 12, .040), 'trim')
        if kind == 'auto': [b.add(rod(A3(c) - n * .055 + A3([s * .03, 0, 0]), A3(c) - n * .05 + A3([s * .15, 0, .012]), .0065, 6), 'dark') for s in (-1, 1)]
        self.info['wheel'] = [round(float(v), 4) for v in (c[0], c[2], c[1], r, math.radians(up))]

    def driver(self, xd, hipf, zf, seat, reach=.42, room=.15):
        """Place du conducteur : bassin, œil, échelle, d'après la hauteur libre sous pavillon."""
        zc = min(self.top(hipf - e, xd) for e in (0, .08, .16)); hz = zf + seat; k = 1.; eye = hz + .69
        if eye > zc - room: d = eye - (zc - room); q = min(d, max(0, hz - zf - .13)); hz -= q; k = min(1, (zc - room - hz) / .69); eye = hz + .69 * max(k, .62)
        self.info.update(hip=[round(float(v), 4) for v in (xd, hz, hipf)], eye=[round(float(v), 4) for v in (xd, eye, hipf - .02)], k=round(float(max(k, .62)), 3), foot=[round(float(v), 4) for v in (zf + .07, hipf + reach + .33)]); return (hipf, hz), (hipf - .02, eye)

    def pedals(self, xd, f, zf):
        for x in (-.10, .02): self.b.add(rbox((.028 if x < 0 else .036, .006, .045), .004), 'metal', (xd + x, f, zf + .13), euler(-28)); self.b.add(rod((xd + x, f + .01, zf + .16), (xd + x, f + .08, zf + .30), .007, 6), 'dark')

    def console(self, f0, f1, zf, zt, w=.105):
        b = self.b; b.add(rblock((w, (f1 - f0) / 2, (zt - zf) / 2), .035, 2), 'trim', (0, (f0 + f1) / 2, (zf + zt) / 2)); b.add(rblock((w * .92, .15, .030), .024, 2), 'leather', (0, f0 + .16, zt + .020)); [b.add(ring(.037, .004, 16, 5), 'metal', (0, f0 + .40 + i * .095, zt + .003)) for i in (0, 1)]; [b.add(disc(.035, .002, .001, 14), 'dark', (0, f0 + .40 + i * .095, zt + .001)) for i in (0, 1)]; f = min(f1 - .06, f0 + .60); b.add(rblock((.024, .034, .030), .016, 2), 'leather', (0, f, zt + .045)); b.add(rbox((.034, .055, .004), .002), 'metal', (0, f, zt + .003)); b.add(rbox((.03, .0015, .001), .0004), 'neon', (0, f + .048, zt + .008))

    def bulkhead(self, f, z0, slot='trim', win=False, face=0, t=.012):
        """Cloison transversale ajustée au pavillon ; `win` : lucarne grillagée."""
        zc = min(self.top(f), self.top(f - .04), self.top(f + .04)) - .03; zs = np.linspace(z0, zc, 12); W = np.array([min(self.half(f, z), self.half(f - .05, z), self.half(f + .05, z)) for z in zs]) - .022; W = np.maximum(W, .1)
        for s, e in ((1, 1), (-1, -1)): self.sheet([[(x * w, f + s * t, z) for x in np.linspace(-1, 1, 5)] for z, w in zip(zs, W)], slot if s > 0 else 'clothB', (0, s, 0))
        x = W[4] * .9
        for i in range(1, 4): z = lerp(z0, zc, i / 4.4); [self.b.add(rbox((min(x, W[int(i / 4.4 * 11)] * .92), .004, .010), .003), 'dark', (0, f + s * (t + .003), z)) for s in (-1, 1)]
        if win: z = min(zc - .20, z0 + (zc - z0) * .74); [self.b.add(prism(fillet([(-.24, -.10), (.24, -.10), (.24, .10), (-.24, .10)], .03, 3), .004, .001), 'lens', (0, f + s * (t + .003), z), RF if s > 0 else RB) for s in (-1, 1)]; [self.b.add(rbox((.003, .003, .10), .001), 'metal', (-.20 + i * .057, f + s * (t + .010), z)) for i in range(8) for s in (-1, 1)]

    def trims(self, hipf, rows, xd):
        """Pare-soleil, rétroviseur, poignées de maintien, ceintures."""
        b = self.b; fc, zc = self.cowl; f = hipf + .16; z = self.top(f) - .03; fh = f
        if z - self.info['eye'][1] < .06: return
        for q in np.arange(f, fc, .02):   # traverse haute : dernier point où le pavillon est encore haut
            if self.top(q) < self.top(f) - .06: break
            fh = q
        zt = self.top(fh) - .035
        if not self.s.get('air'): b.add(rblock((.105, .012, .030), .010, 2), 'dark', (0, fh - .02, zt - .045)); b.add(rbox((.098, .002, .024), .001), 'lens', (0, fh - .034, zt - .045)); b.add(rod((0, fh, zt + .02), (0, fh - .01, zt - .03), .008, 6), 'dark')
        for s in (-1, 1) if not self.clear(fh - .07, xd) else (): h = self.top(fh - .07, s * xd); b.add(rblock((.145, .070, .008), .007, 2), 'clothB', (s * xd, fh - .08, h - .030), euler(-6))
        for q in [hipf] + [r[0] for r in rows[:2] if not self.s.get('bus')]:   # sangle de ceinture au montant
            zb = self.belt(q - .26); zh = min(zb + .30, self.top(q - .26, .4) - .10); xa, xb = self.half(q - .26, zh) - .03, self.card(q - .26, zb - .30) - .012
            if xa > .3: b.add(sweep([(xa, q - .26, zh), (min(xa + .02, self.half(q - .26, zb + .02) - .02), q - .255, zb + .02), (xb, q - .25, zb - .30)], flat(.044, .0025), (-1, 0, 0)), 'dark', sym=True); b.add(rblock((.010, .024, .030), .008, 2), 'trim', (xa, q - .26, zh), sym=True)

    # --- compositions
    def road(self):
        s = self.s; P = self.P; g = self.g if self.g < .2 else self.g; fl = s.get('floor', .10); tr = s.get('truck'); air = s.get('air'); hf = s['hip']; b = self.b; hw = self.half(hf, self.belt(hf) - .06)
        zf = 1.065 if tr else max(g, self.under(hf)) + fl; xd = min(.56 if tr else .40, hw * (.40 if air else .46 if hw < .8 else .44)); w = min(.265, xd * .70); hip, eye = self.driver(xd, hf, zf, .40 if tr else s.get('seat', .27), room=.16 if not air else .14); hz = hip[1]; fw = min(hf + .98, self.nose(zf + .25)); rows = s.get('rows', [])
        wall = s.get('wall'); f0 = s.get('shelf', wall if wall is not None else None); back = self.rear(hf) + .03 if s.get('end') or tr or wall is not None else f0 - .05; self.tub(back if wall is None or s.get('load') else wall, fw, zf, n=26 if hf - back > 2.2 else 20)
        self.dash(hip, eye, zf, fw, xd, -.02 if air else .0); up = 26 if not tr else 48; c = (xd, hf + (.42 if not tr else .46), hz + (.335 if not tr else .33)); r = .178 if not tr else .215; near = min(1, self.info['k'] + .1); self.wheel(c if not air else (xd, hf + .43 * near, hz + .27 * near), r if not air else .125, up if not air else 28, 'air' if air else 'auto'); self.pedals(xd, min(hf + .78, fw - .10), zf)
        sp = s.get('sport'); sh = (.60 if not air else .54) if not tr else .64; low = lambda f, x, z: max(.30, min(sh, (min(self.top(f - e, x) for e in (.10, .22, .32)) - z - .19) / .94))   # dossier sous le pavillon
        for x in (xd, -xd): self.seat(x, hf, hz, w, low(hf, xd, hz), 16 if not air else 20, True, zf, sport=sp)
        if not s.get('bus') and not tr and w < xd - .09: self.console(hf - .26, min(hf + .56, self.fb + .05), zf, hz + .02, min(.11, xd - w - .012))
        if tr: self.console(hf - .20, hf + .40, zf, hz - .02, .16)
        self.door(hf + .14, min(hz + .16, self.belt(hf) - .06), .26)
        for i, (f, n) in enumerate(rows):
            zz = hz + (.0 if not air else .02); W = s.get('wide') or min(self.card(q, zz - .06) for q in (f - .1, f, f + .3)) - .012; Wt = min(self.half(f - .20, zz + .35), self.half(f - .25, zz + .5) + .04) - .05; W = s.get('wide') or min(W, Wt + .06)
            if s.get('bus'):
                for sd in (-1, 1): u = min(.215, (W - .20) / 4); [self.seat(sd * (W - u * (1 + 2 * k)), f, zf + .42, u * .95, .62, 12, True, zf, light=True) for k in (0, 1)]
            elif s.get('lounge') or n == 2: u = min(.27, W * .46); [self.seat(sd * (W - u - .01) if W < .75 else sd * W * .52, f, zz, u, low(f, W - u, zz), 18, True, zf, light=bool(s.get('light'))) for sd in (-1, 1)]
            else: self.bench(-W, W, f, zz, n, .56 if not air else .50, 18, zf)
            if not s.get('bus') and f - .2 > back: self.door(f + .16, min(hz + .16, self.belt(f) - .06), .22)
        if s.get('lounge'): b.add(rblock((.12, .32, .20), .03, 2), 'trim', (0, rows[0][0] + .10, hz - .06)); b.add(rblock((.11, .20, .020), .016, 2), 'wood', (0, rows[0][0] + .16, hz + .155)); self.screen(b, 0, hf - .40, hz + .36, .20, .11, 0, 5, 4); b.add(rbox((.02, .03, .12), .008), 'trim', (0, hf - .37, hz + .20))
        if s.get('shelf') is not None: self.shelf(f0, hz)
        if s.get('cage') is not None:   # séparation grillagée
            f = s['cage']; z0, z1 = hz + .10, self.top(f) - .05; x = min(self.half(f, z1 - .06), self.half(f, z0)) - .05; b.add(tube([(-x, f, z0), (-x, f, z1), (x, f, z1), (x, f, z0), (-x, f, z0)], .011, 6), 'metal'); [b.add(rod((u, f, z0), (u, f, z1), .0035, 4), 'metal') for u in np.linspace(-x, x, 15)[1:-1]]; [b.add(rod((-x, f, u), (x, f, u), .0035, 4), 'metal') for u in np.linspace(z0, z1, 6)[1:-1]]
        if tr: self.sleeper(hf, back, zf, hz)
        if s.get('bus'): self.bus(rows, zf, hf, xd)
        if wall is not None: self.bulkhead(wall, zf, 'trim', s.get('load') != 'rayons'); s.get('load') and self.load(s['load'], back, wall - .02, zf)
        if s.get('end'): pass
        self.trims(hf, rows, xd)
        if air and self.top(hf + .18) > eye[1] + .22: b.add(rblock((.10, .16, .022), .016, 2), 'dark', (0, hf + .18, self.top(hf + .18) - .035)); [b.add(rbox((.007, .010, .005), .002), sl, (-.06 + i * .03, hf + .12, self.top(hf + .18) - .060)) for i, sl in enumerate(('metal', 'amber', 'metal', 'neon', 'metal'))]

    def under(self, f):
        d = self.ray((.12, f, self.belt(f) - .05), (0, 0, -1), 3); return self.belt(f) - .05 - (d or .5) + .004

    def rear(self, f):
        z = self.belt(f) - .10; d = min(self.ray((x, f, z), (0, -1, 0), 9) or 9 for x in (0, .3, -.3)); return f - d

    def shelf(self, f, hz):
        """Plage arrière et dossier fermant le coffre."""
        z = self.belt(max(f, self.fs[0])); e = f
        for q in np.arange(f - .02, f - 1.6, -.02):   # jusqu'à la lunette ou la tôle
            if self.half(q, z - .005) < .20 or (self.ray((0, q, z - .005), (0, 0, 1), 2) or 0) < .035: break
            e = q
        b = self.b; self.across([(f + .02, z - .05), (f - .01, z - .012), (f - .03, z - .006), (lerp(f, e, .5), z - .006), (e + .01, z - .010)], 'trim', (0, 0, 1), 9, 0, .014); self.across([(f + .02, z - .05), (f + .03, hz - .02), (f + .03, hz - .32)], 'dark', (0, 1, 0), 7, 0, .014)
        if e < f - .22:
            x = self.half((e + f) / 2, z - .01) * .62; [b.add(ring(.055, .004, 18, 5), 'metal', (s * x, (e + f) / 2, z - .001)) for s in (-1, 1)]; [b.add(disc(.052, .002, .001, 16), 'dark', (s * x, (e + f) / 2, z - .002)) for s in (-1, 1)]

    def sleeper(self, hf, back, zf, hz):
        """Couchette du camion, rideau et coffre haut."""
        b = self.b; f = (back + hf - .42) / 2; l = max(.12, (hf - .42 - back) / 2 - .02); W = self.half(f, hz + .05) - .05; b.add(rblock((W, l, .07), .05, 2), 'clothA', (0, f, hz + .02)); b.add(rbox((W, l * .96, max(.05, (hz - .05 - zf) / 2)), .015), 'trim', (0, f, (hz - .05 + zf) / 2)); b.add(rblock((.17, l * .7, .05), .045, 2), 'clothB', (-W + .22, f, hz + .115)); z = self.top(f) - .16; b.add(rblock((W * .94, l * .7, .10), .03, 2), 'trim', (0, f - .02, z)); [b.add(rbox((.05, .004, .008), .002), 'metal', (x, f - .02 + l * .71, z - .06)) for x in (-W * .5, 0, W * .5)]
        n = 9; [b.add(rblock((.016, .022, .36), .014, 1), 'clothB', (s * (W - .02), f + l * .55 + i * .034 - .05, hz + .50)) for s in (-1, 1) for i in range(4)]

    def bus(self, rows, zf, hf, xd):
        """Barres, cloison du poste et afficheur de bord."""
        b = self.b; z1 = self.top(0) - .05; f1, f0 = hf - .52, rows[-1][0] - .1
        for s in (-1, 1): b.add(rod((s * .26, f0, z1 - .10), (s * .26, f1, z1 - .10), .015, 8), 'metal')
        for i, f in enumerate(np.linspace(f1 - .1, f0 + .3, 4)): s = 1 if i % 2 else -1; b.add(rod((s * .26, f, zf), (s * .26, f, z1 - .10), .015, 8), 'amber' if 0 else 'metal'); [b.add(tube([(e * .26, f - .25, z1 - .10), (e * .26, f - .25, z1 - .20), (e * .26 - .04, f - .25, z1 - .28), (e * .26 + .04, f - .25, z1 - .28), (e * .26, f - .25, z1 - .20)], .006, 5), 'leather') for e in (-1, 1)]
        W = self.half(f1, zf + .7) - .05; b.add(rbox(((W - .16) / 2, .012, .40), .006), 'trim', ((W + .16) / 2, f1, zf + .55)); b.add(rod((.16, f1, zf), (.16, f1, z1), .017, 8), 'metal'); self.screen(b, 0, f1 + .02, z1 - .10, .26, .06, -4, 3, 6)
        b.add(rbox((.10, .09, .22), .015), 'metal', (-.24, hf + .34, zf + .70)); b.add(rod((-.24, hf + .34, zf), (-.24, hf + .34, zf + .50), .028, 10), 'metal'); b.add(rbox((.07, .004, .05), .002), 'lens', (-.24, hf + .246, zf + .82))

    def load(self, kind, f0, f1, zf):
        b = self.b; m, l = (f0 + f1) / 2, (f1 - f0) / 2; z1 = self.top(m) - .08; W = min(self.half(q, zf + h) for q in np.linspace(f0 + .1, f1 - .1, 7) for h in (.45, .8)) - .05
        r = np.random.default_rng(len(self.kind))
        if kind == 'rayons':
            for s in (-1, 1):
                w = .15; x = s * (W - w); n = 3
                for i in range(n): z = zf + .42 + i * min(.36, (z1 - zf - .5) / n); X = s * (min(self.half(q, z) for q in (f0 + .1, m, f1 - .1)) - .05 - w); b.add(rbox((w, l * .92, .010), .004), 'metal', (X, m, z)); b.add(rbox((.006, l * .92, .024), .003), 'metal', (X - s * w, m, z + .015)); f = f0 + .14; k = 0
                while f < f1 - .22: q = r.uniform(.09, .16); b.add(rblock((w * .82, q, .085), .012, 1), ('second', 'trim', 'clothB', 'leather')[int(r.integers(4))], (X, f + q, z + .098)); f += 2 * q + .02
                for q in (f0 + .06, f1 - .06): b.add(rbox((.012, .012, (z1 - zf) * .46), .003), 'metal', (x - s * w * .9, q, zf + (z1 - zf) * .47))
        if kind == 'brancard':
            x = -.18; b.add(rblock((.26, .86, .045), .035, 2), 'leather', (x, m - .1, zf + .52)); b.add(rblock((.23, .26, .035), .03, 2), 'white', (x, m + .46, zf + .60), euler(18)); b.add(tube([(x - .29, m - .95, zf + .50), (x - .29, m + .75, zf + .50), (x + .29, m + .75, zf + .50), (x + .29, m - .95, zf + .50), (x - .29, m - .95, zf + .50)], .014, 8), 'metal'); [b.add(rod((x + s * .24, m + e * .55, zf + .02), (x - s * .24 * .2, m - e * .1, zf + .48), .012, 6), 'metal') for s in (-1, 1) for e in (-1, 1)]
            X = min(self.half(q, zf + 1.1) for q in (f0 + .1, m, f1 - .1)) - .20; b.add(rblock((.15, l * .80, .24), .015, 1), 'white', (X, m, zf + .28)); b.add(rblock((.15, l * .80, .17), .015, 1), 'white', (X, m, z1 - .20)); [b.add(rbox((.003, l * .18, .14), .002), 'lens', (X - .152, m + e * l * .5, z1 - .20)) for e in (-1, 0, 1)]; self.screen(b, X - .10, m + .3, zf + .74, .13, .09, 0, 5, 9, 90); b.add(rod((-X + .05, m + .5, z1 - .02), (-X + .05, m + .5, z1 - .34), .006, 6), 'metal'); b.add(rblock((.05, .025, .08), .02, 2), 'white', (-X + .05, m + .5, z1 - .40))
        if kind == 'bancs':
            for s in (-1, 1):
                X = s * (W - .18); b.add(rblock((.19, l * .90, .035), .03, 2), 'leather', (X, m, zf + .44)); b.add(rbox((.02, l * .90, .20), .01), 'trim', (X - s * .12, m, zf + .21)); b.add(rblock((.03, l * .90, .22), .025, 2), 'leather', (s * (W - .02), m, zf + .72)); b.add(rod((X, f0 + .1, z1 - .06), (X, f1 - .1, z1 - .06), .014, 8), 'metal'); [b.add(rbox((.17, .010, .016), .004), 'metal', (X, f0 + .1 + (i + .5) * (2 * l - .2) / 4, zf + .485)) for i in range(4)]

    # --- bateaux
    def ship(self):
        s = self.s; b = self.b; a, c, w, zf = s['room']; hf = s['hip']; xd = .0 if w < 1 else .30; zt = zf + (1.40 if self.kind == 'boat' else 1.10); self.P0 = zt
        self.top = lambda f, x=0.: min(zt, (self.ray((x, f, zf + .3), (0, 0, 1), 3) or 9) + zf + .3); hip, eye = self.driver(xd, hf, zf, s['seat'], room=.13); hz = hip[1]
        def floor(a, c, w, z, slot='wood'): b.add(rbox((w - .02, (c - a) / 2 - .01, .008), .003), slot, (0, (a + c) / 2, z)); [b.add(rbox((w - .03, .002, .001), .0004), 'dark', (0, f, z + .009)) for f in np.arange(a + .1, c - .05, .12)]
        floor(a, c, w, zf); fb = min(hf + .60, c - .16); zd = eye[1] - .30; W = w - .06; q = [(c - .05, zd - .02), (fb + .06, zd), (fb, zd - .02), (fb - .02, zd - .09), (fb + .05, zd - .16), (fb + .07, zf + .02)]; wd = lambda z: w * (1 - .03 * (z - zf) / 1.2) - .035
        G = lambda q: np.array([[(x * wd(z), f, z) for f, z in q] for x in np.linspace(-1, 1, 7)]); self.sheet(G(q[:3]), 'wood', (0, -.2, 1)); self.sheet(G(q[2:]), 'trim', (0, -1, .1))
        self.screen(b, xd, fb + .055, zd + .055, .15, .060, 24, 4, 1); [self.screen(b, xd + e * min(.40, W * .58), fb + .055, zd + .05, .10, .052, 24, 4, 3 + e) for e in (-1, 1)]; self.wheel((xd, hf + .43, hz + .27), .19, 24, 'boat')
        x = xd - .27; b.add(rbox((.035, .055, .022), .008), 'dark', (x, fb + .03, zd + .012)); [b.add(rod((x + e * .014, fb + .02, zd + .02), (x + e * .014, fb - .02 + e * .02, zd + .12), .006, 6), 'metal') for e in (-1, 1)]; [b.add(blob((.013, .013, .013), 1), 'tail' if e > 0 else 'dark', (x + e * .014, fb - .02 + e * .02, zd + .125)) for e in (-1, 1)]
        b.add(rblock((.035, .02, .05), .015, 2), 'dark', (xd + .27, fb - .015, zd - .07)); b.add(tube([(xd + .27, fb - .03, zd - .11), (xd + .29, fb - .06, zd - .20), (xd + .24, fb - .05, zd - .14)], .005, 5, 4), 'dark')
        self.seat(xd, hf, hz, .235, .52, 10, True, None); b.add(rod((xd, hf + .06, zf), (xd, hf + .06, hz - .10), .035, 12), 'metal'); b.add(disc(.13, .012, .004, 20), 'dark', (xd, hf + .06, zf + .014))
        if self.kind == 'boat': [b.add(rblock((.14, .30, .05), .04, 2), 'leather', (e * (w - .19), -.86, zf + .40)) for e in (-1, 1)]; [b.add(rbox((.13, .29, .17), .01), 'wood', (e * (w - .19), -.86, zf + .18)) for e in (-1, 1)]; b.add(rblock((.12, .02, .13), .01, 1), 'amber', (-.44, -1.15, zf + .86))
        if w > 1: self.seat(-.45, hf, hz, .235, .52, 10, True, zf); b.add(rblock((.30, .10, .20), .02, 1), 'wood', (-.70, a + .16, zf + .22))
        if self.kind == 'tug': b.add(rblock((.50, .09, .18), .02, 1), 'wood', (0, a + .13, zf + .19))
        if 'low' in s:
            a, c, w, z = s['low']; z = self.deck(a, c, z); floor(a, c, w, z, 'trim')
            if self.kind == 'ferry':
                for f in np.arange(a + .75, c - .3, .98):
                    for sd in (-1, 1): [self.seat(sd * (w - .32 - .50 * k), f, z + .43, .235, .60, 12, True, z, light=True) for k in (0, 1)]
                for f in np.arange(a + 1.2, c - .4, 1.96): [b.add(rod((e * .26, f, z), (e * .26, f, z + 1.50), .014, 8), 'metal') for e in (-1, 1)]
            else:
                b.add(rblock((.42, .30, .018), .012, 1), 'wood', (0, .40, z + .72)); b.add(rod((0, .40, z), (0, .40, z + .71), .04, 10), 'metal'); [b.add(rblock((.17, .80, .05), .04, 2), 'leather', (e * (w - .22), .30, z + .45)) for e in (-1, 1)]; [b.add(rbox((.16, .79, .20), .01), 'wood', (e * (w - .22), .30, z + .21)) for e in (-1, 1)]; b.add(rblock((.30, .22, .44), .015, 1), 'white', (-.55, a + .28, z + .45)); b.add(rbox((.31, .23, .012), .004), 'metal', (-.55, a + .28, z + .90))

    def deck(self, a, c, z):
        """Le plancher d'un rouf ne peut pas descendre sous le pont."""
        return max([z] + [z + 1.2 - (self.ray((x, f, z + 1.2), (0, 0, -1), 1.3) or 1.2) for x in (.35,) for f in (a + .3, (a + c) / 2)]) if 0 else z

    def fit(self):
        """Dernière garde : tout sommet encore dehors est ramené contre la paroi intérieure."""
        n = 0
        for bag in (self.b, self.w):
            for i, (V, F, s, a) in enumerate(bag.raw):
                V = V.copy()
                for j, (x, y, z) in enumerate(V):
                    if abs(x) < .2: continue
                    f = -y; h = self.tree.ray_cast(Vector((0, f, z)), Vector((math.copysign(1, x), 0, 0)), 4)
                    if h[0] is not None and h[1][0] * x > 0 and abs(x) > h[3] - .006: V[j, 0] = math.copysign(max(h[3] - .006, .05), x); n += 1
                bag.raw[i] = (V, F, s, a)
        return n

    def build(self):
        self.ship() if self.s.get('boat') else self.road(); n = self.fit(); print(self.kind, 'sommets ramenés', n, self.info); return self


def shaded(cab):
    """Occlusion de l'habitacle dans sa caisse : la tôle ferme le ciel, pas les vitres."""
    k = cab.S != SL['glass']; B = cab.P * [1, -1, 1]; T = cab.F[k][:, ::-1]; base = kit_occlusion
    def fn(P, N, F, reach, rays, ground):
        tree = BVHTree.FromPolygons(np.concatenate([P, B]).tolist(), np.concatenate([F, T + len(P)]).tolist(), all_triangles=True); keep = kit.BVHTree
        class Fixed:
            @staticmethod
            def FromPolygons(*a, **q): return tree
        kit.BVHTree = Fixed
        try: return base(P, N, F, reach, rays, ground)
        finally: kit.BVHTree = keep
    return fn


kit_occlusion = kit.occlusion


def main(folder, names):
    for n in names or CABS:
        kit.reset(); c = Cabin(n).build(); a = c.b.object(n + '-in', False); w = c.w.object('volant', False); g = w.vertex_groups.new(name='1'); g.add(list(range(len(w.data.vertices))), 1, 'REPLACE'); kit.occlusion = shaded(c)
        kit.raw([a, w], n + '-in', folder, reach=.9, rays=28, info=dict(cabin=1, **c.info))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
