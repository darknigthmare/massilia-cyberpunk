"""Reproduce the five IGN names at La Fare-les-Oliviers from a GeoPF WFS response."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import urllib.request

DATA = Path(__file__).resolve().parents[1] / 'game' / 'data' / 'v78'
URL = ('https://data.geopf.fr/wfs/ows?service=WFS&request=GetFeature&version=2.0.0'
       '&typeNames=BDTOPO_V3%3Atoponymie&srsName=EPSG%3A2154'
       '&bbox=876420,6274910,877260,6275580,EPSG%3A2154&outputFormat=application%2Fjson')
# CLEABS + exact spelling disambiguate aliases. Do not equate name validation
# with the existence of an accessible point at the toponym's label location.
SELECTION = {
    'PAIHABIT0000000040323813': 'Suchier',
    'PAIHABIT0000000040323809': 'Les Émeries',
    'SURFACTI0000000224744212': 'Place Jean Henri Fabre',
    'SURFACTI0000000224744739': 'Place de la Picholine',
    'SURFACTI0000000224744740': 'Place du 15 août 1979',
}


def distance(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)
    t = min(1, max(0, t))
    return math.dist(p, [a[0] + dx * t, a[1] + dy * t])


def build(document):
    raw = (DATA / 'escale-routes.json').read_bytes()
    path = json.loads(raw)['13037']['points']
    region = json.loads((DATA / 'rade-region.json').read_bytes())
    if not document['crs']['properties']['name'].endswith('2154') or region['crs'] != 'EPSG:2154':
        raise ValueError('Lambert-93 requis.')
    anchors, rows = {}, []
    for key, name in SELECTION.items():
        feature, = [f for f in document['features'] if f['properties']['cleabs_de_l_objet'] == key
                    and f['properties']['graphie_du_toponyme'] == name.lower()]
        properties = feature['properties']
        x, y = feature['geometry']['coordinates']
        p = [round(x - region['west'], 2), round(region['north'] - y, 2)]
        if (feature['geometry']['type'] != 'Point' or not all(map(math.isfinite, p)) or
                min(distance(p, a, b) for a, b in zip(path, path[1:])) > 200):
            raise ValueError('Repère hors périmètre ' + key)
        anchors[key] = [x, y, properties['graphie_du_toponyme'], properties['nature_de_l_objet']]
        rows.append([name, *p, key, properties['statut_du_toponyme']])
    source = dict(credit='IGN, BD TOPO, Toponymie', licence='https://www.etalab.gouv.fr/licence-ouverte-open-licence/',
                  url=URL, crs=region['crs'], anchors=anchors, routesSha256=hashlib.sha256(raw).hexdigest())
    return dict(source=source, towns={'13037': rows})


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--response', type=Path, help='Use a saved WFS GeoJSON response.')
    parser.add_argument('--output', type=Path, default=DATA / 'escale-toponymy.json')
    args = parser.parse_args()
    if args.response:
        data = args.response.read_bytes()
    else:
        with urllib.request.urlopen(URL, timeout=60) as response:
            data = response.read()
    args.output.write_text(json.dumps(build(json.loads(data)), ensure_ascii=False, separators=(',', ':')) + '\n',
                           encoding='utf8')
