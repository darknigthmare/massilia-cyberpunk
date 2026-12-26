"""Massilia v0.79 : robots, animaux, tramway et petits objets (paquets « creatures » et « beasts »). Formes inventées.

python beasts.py <dossier .raw> [noms…]
puis : node tools/v79_blender_pack.cjs creatures|beasts <dossier .raw>/<paquet>
"""
import importlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import raw, reset
from beasts_kit import Beast

ALL = {}
for m, t in (('beasts_life', 'LIFE'), ('beasts_sea', 'SEA'), ('beasts_machines', 'MACHINES'), ('beasts_things', 'THINGS')):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), m + '.py')): ALL.update(getattr(importlib.import_module(m), t))
CREATURES = ('skiff', 'drone', 'droneHostile', 'guard', 'guardHeavy', 'service', 'turret', 'dog', 'cat', 'rat', 'gull')


def build(name):
    reset(); w = Beast(); f, goal = ALL[name]; f(w); obs, t = w.done(goal); return w, obs, t


if __name__ == '__main__':
    out, names = sys.argv[1], sys.argv[2:] or list(ALL)
    for name in names:
        w, obs, t = build(name); size = max(max((ob.matrix_world @ v.co)[i] for ob in obs for v in ob.data.vertices) - min((ob.matrix_world @ v.co)[i] for ob in obs for v in ob.data.vertices) for i in range(3))
        raw(obs, name, os.path.join(out, 'creatures' if name in CREATURES else 'beasts'), reach=min(.4, size * .2), rays=32, info={**w.info, 'tris': ALL[name][1]})
