"""Massilia v0.79 : les 47 armes de la vue subjective, modelées sous Blender. Formes fictives et décoratives.

python weapons.py <dossier .raw> [noms…]
puis : node tools/v79_blender_pack.cjs weapons <dossier .raw>
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from kit import raw, reset
from weapons_kit import Arm

import weapons_long, weapons_melee, weapons_short

ARMS = {**weapons_short.ARMS, **weapons_long.ARMS, **weapons_melee.ARMS}


# armes à bobines, lunettes ou ailettes nombreuses : tours moins fins pour tenir 42 000 triangles
FINE = {'sniper': .85, 'arc': .68, 'bx-if-longue-vue': .64, 'bx-sodium': .72, 'alt-etoile': .6, 'bx-orage': .62, 'brasier': .64, 'bx-mistral-l': .64, 'bx-mole-support': .85}


def build(name):
    reset(); w = Arm(); w.q = FINE.get(name, 1.); tip = ARMS[name](w); obs, t = w.done(); return w, obs, t, tip


if __name__ == '__main__':
    out, names = sys.argv[1], sys.argv[2:] or list(ARMS)
    for name in names:
        w, obs, t, tip = build(name)
        raw(obs, name, out, reach=.045, rays=32, info={**w.info, 'tip': [round(v / 1000, 4) for v in tip]})
