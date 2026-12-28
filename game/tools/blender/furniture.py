"""Massilia v0.79 : mobilier des anciens lieux (paquet « furniture »). Formes inventées, sans texte ni marque.

python furniture.py <dossier .raw> [noms…]
puis : node tools/v79_blender_pack.cjs furniture <dossier .raw>
Les dimensions suivent celles des volumes du jeu à l'échelle 1 : l'image change, l'encombrement non.
"""
import importlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import raw, reset
from furniture_kit import Fit, MODELS

for m in ('street', 'work', 'rooms'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'furniture_' + m + '.py')): importlib.import_module('furniture_' + m)


if __name__ == '__main__':
    out, names = sys.argv[1], sys.argv[2:] or list(MODELS)
    for name in names:
        f, goal, info = MODELS[name]; reset(); w = Fit(); f(w); obs, t = w.done(goal)
        P = [ob.matrix_world @ v.co for ob in obs for v in ob.data.vertices]; size = max(max(p[i] for p in P) - min(p[i] for p in P) for i in range(3))
        raw(obs, name, out, ground=0, reach=min(.22, size * .08), rays=24, info={**w.info, **info, 'tris': goal})
