"""Massilia v0.79 : véhicules, roues et rotor sous Blender.
python vehicles.py <dossier .raw> [noms…]   (sans nom : tout le paquet ; un nom = un modèle ; sortie déterministe)
Après l'empaquetage d'un véhicule fermé, relancer vehicles_cabins.py puis tools/v79_cabins.cjs : l'habitacle est mesuré sur la caisse
et les vitres claires (`panes`) sont à remarquer ; sans cela elles restent simplement opaques.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
import vehicles_cars as cars, vehicles_styles, vehicles_trucks as trucks, vehicles_bikes as bikes, vehicles_air as air, vehicles_boats as boats, vehicles_wheels as wheels

MODELS = {}
for k in cars.STYLE: MODELS[k] = (lambda k=k: cars.car(k), dict(ground=0, reach=.35, rays=32, info=dict(tris=48500, seams=[])))
for k in trucks.TRUCKS: MODELS[k] = (lambda k=k: trucks.build(k), dict(ground=0, reach=.45, rays=32, info=dict(tris=52000, seams=[])))
for k, f in bikes.BIKES.items(): MODELS[k] = (f, dict(ground=0, reach=.22, rays=32, info=dict(tris=48000, seams=[])))
for k in air.AIR: MODELS[k] = (lambda k=k: air.build(k), dict(ground=0, reach=.35, rays=32, info=dict(tris=52000, seams=[])))
for k in boats.BOATS: MODELS[k] = (lambda k=k: boats.build(k), dict(ground=-.2, reach=.5, rays=32, info=dict(tris=50000, seams=[], boat=1)))
MODELS['rotor'] = (air.rotor, dict(reach=.3, rays=32, info=dict(tris=4000)))
MODELS['wheelBike'] = (bikes.wheelbike, dict(reach=.4, rays=32, info=dict(tris=11000)))
for i in (0, 1, 2): MODELS[f'wheel{i}'] = (lambda i=i: wheels.wheel(i), dict(reach=.5, rays=32, info=dict(tris=11000)))


def main(folder, names):
    for n in names or MODELS:
        kit.reset(); fn, opt = MODELS[n]; bag = fn(); lo, hi = bag.bounds(); print(n, 'x', lo[0].round(3), hi[0].round(3), 'avant', (-hi[1]).round(3), (-lo[1]).round(3), 'z', lo[2].round(3), hi[2].round(3))
        kit.raw([bag.object(n)], n, folder, **opt)


if __name__ == '__main__':
    a = sys.argv[1:]; main(a[0], a[1:])
