"""Reproduce the IGN names along Escale routes from GeoPF WFS Toponymie.

Run online with --save-responses DIR to keep the raw GeoJSON in a local
directory. Use --response DIR to replay the same snapshot offline.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path
import urllib.request

DATA = Path(__file__).resolve().parents[1] / 'game' / 'data' / 'v78'
WFS = ('https://data.geopf.fr/wfs/ows?service=WFS&request=GetFeature&version=2.0.0'
       '&typeNames=BDTOPO_V3%3Atoponymie&srsName=EPSG%3A2154'
       '&bbox={bbox},EPSG%3A2154&outputFormat=application%2Fjson')
# CLEABS + exact spelling disambiguate aliases. Check the original status as
# well: a collected name must never be silently promoted to a validated one.
# Neither status establishes public access or the location of an entrance.
SELECTION = {
    '13015': [
        ('PAIHABIT0000000040324916', 'Sous le Crêt', 'Validé'),
        ('PAIHABIT0000000040324926', 'Pibou', 'Validé'),
    ],
    '13020': [
        ('PAIHABIT0000000040325687', 'Chante-Coucou', 'Validé'),
        ('PAIHABIT0000000040325686', 'La Reyne', 'Validé'),
        ('SURFACTI0000000040211883', 'Jardin de la Gare', 'Collecté'),
    ],
    '13023': [
        ('PAIHABIT0000000040327700', 'Ferrageon', 'Validé'),
        ('PAIHABIT0000000040327702', 'Les Calades', 'Validé'),
    ],
    '13037': [
        ('PAIHABIT0000000040323813', 'Suchier', 'Validé'),
        ('PAIHABIT0000000040323809', 'Les Émeries', 'Validé'),
        ('SURFACTI0000000224744212', 'Place Jean Henri Fabre', 'Collecté'),
        ('SURFACTI0000000224744739', 'Place de la Picholine', 'Collecté'),
        ('SURFACTI0000000224744740', 'Place du 15 août 1979', 'Collecté'),
    ],
    '13040': [
        ('PAIHABIT0000000040324784', "Font d'Aurumy et Masse", 'Validé'),
        ('SURFACTI0000002101613408', "Gymnase intercommunal Font d'Aurumy", 'Collecté'),
    ],
    '13043': [
        ('PAIHABIT0000000040326434', 'Faucon', 'Validé'),
        ('SURFACTI0000000298178919', 'Poste de Gignac-la-Nerthe', 'Collecté'),
        ('SURFACTI0000002498428407', 'Bibliothèque Yvan Audouard', 'Collecté'),
    ],
    '13060': [
        ('SURFACTI0000000040209204', 'Église Saint-Marc', 'Validé'),
        ('SURFACTI0000000040212604', 'Mairie de Meyreuil', 'Validé'),
        ('SURFACTI0000002275473008', "Place de l'Hôtel de Ville", 'Collecté'),
    ],
    '13070': [
        ('SURFACTI0000000040212200', 'La Pennelle', 'Validé'),
        ('SURFACTI0000000040212894', 'Mairie de la Penne-sur-Huveaune', 'Validé'),
        ('SURFACTI0000000040212201', 'Place Père André Cerise', 'Collecté'),
    ],
    '13073': [
        ('PAIHABIT0000000040326306', 'Les Ermites', 'Validé'),
        ('PAIHABIT0000000247631984', 'Le Deven', 'Collecté'),
    ],
    '13079': [
        ('COURDEAU0000002000796990', 'Ruisseau de Saint-Pancrace', 'Validé'),
        ('ITI_AUT_0000002205108751', 'Sentier des Vignerons', 'Collecté'),
        ('SURFACTI0000000216873786', 'Square Jean Casanova', 'Collecté'),
    ],
    '13086': [
        ('SURFACTI0000000322937023', 'Salle Raymond Reynaud', 'Collecté'),
        ('PAIHABIT0000000256028332', 'Quartier de la Gare', 'Collecté'),
    ],
    '13095': [
        ('SURFACTI0000000040212536', 'Mairie de Saint-Marc-Jaumegarde', 'Validé'),
        ('PAIHABIT0000002200129820', 'Château de Saint-Marc-Jaumegarde', 'Collecté'),
    ],
    '13113': [
        ('PAIHABIT0000000220122532', 'Vallon du Claou', 'Collecté'),
        ('SURFACTI0000002501776221', 'Vénaqua Club', 'Collecté'),
    ],
    '84089': [
        ('PAIHABIT0000000037905091', 'Vesse', 'Validé'),
        ('SURFACTI0000000224281683', 'Place Frédéric Chopin', 'Collecté'),
        ('SURFACTI0000000224281698', 'Square Paul Valéry', 'Collecté'),
    ],
}


def distance(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy or 1)
    t = min(1, max(0, t))
    return math.dist(p, [a[0] + dx * t, a[1] + dy * t])


def query(code, points, region):
    if code == '13037':  # Preserve the first extract and its published link.
        return WFS.format(bbox='876420,6274910,877260,6275580')
    xs, zs = zip(*points)
    east, north = region['west'], region['north']
    bounds = (math.floor(east + min(xs) - 201), math.floor(north - max(zs) - 201),
              math.ceil(east + max(xs) + 201), math.ceil(north - min(zs) + 201))
    return WFS.format(bbox=','.join(map(str, bounds)))


def response(code, url, saved, save):
    filename = code + '-toponymie.json'
    if saved:
        return json.loads((saved / filename if saved.is_dir() else saved).read_bytes())
    with urllib.request.urlopen(url, timeout=60) as stream:
        raw = stream.read()
    document = json.loads(raw)
    if save:
        save.mkdir(parents=True, exist_ok=True)
        (save / filename).write_bytes(raw)
    return document


def build(saved=None, save=None):
    raw = (DATA / 'escale-routes.json').read_bytes()
    routes = json.loads(raw)
    region = json.loads((DATA / 'rade-region.json').read_bytes())
    anchors, towns, urls = {}, {}, {}
    for code, selection in SELECTION.items():
        path = routes[code]['points']
        urls[code] = query(code, path, region)
        document = response(code, urls[code], saved, save)
        if not document['crs']['properties']['name'].endswith('2154') or region['crs'] != 'EPSG:2154':
            raise ValueError('Lambert-93 requis.')
        rows = []
        for key, name, status in selection:
            matches = [f for f in document['features'] if f['properties']['cleabs_de_l_objet'] == key
                       and f['properties']['graphie_du_toponyme'] == name.lower()]
            if len(matches) != 1 or key in anchors:
                raise ValueError('Toponyme absent ou ambigu ' + key)
            feature = matches[0]
            properties = feature['properties']
            if properties['statut_du_toponyme'] != status or status not in ('Collecté', 'Validé'):
                raise ValueError('Statut du toponyme à revoir ' + key)
            x, y = feature['geometry']['coordinates']
            p = [round(x - region['west'], 2), round(region['north'] - y, 2)]
            if (feature['geometry']['type'] != 'Point' or not all(map(math.isfinite, p)) or
                    min(distance(p, a, b) for a, b in zip(path, path[1:])) > 200):
                raise ValueError('Repère hors périmètre ' + key)
            kind = properties['nature_de_l_objet'] or properties['classe_de_l_objet']
            anchors[key] = [x, y, properties['graphie_du_toponyme'], kind]
            rows.append([name, *p, key, status])
        towns[code] = rows
    source = dict(credit='IGN, BD TOPO, Toponymie', licence='https://www.etalab.gouv.fr/licence-ouverte-open-licence/',
                  url=urls['13037'], urls=urls, crs=region['crs'], anchors=anchors,
                  routesSha256=hashlib.sha256(raw).hexdigest())
    # Keep the original label and IGN status. The business register
    # concerns the operator only and does not determine the building use.
    historical = {'SURFACTI0000002501776221': {
        'siret': '49036111000011', 'closed': '2026-03-06',
        'url': 'https://recherche-entreprises.api.gouv.fr/search?q=venaqua&code_commune=13113'}}
    if not historical.keys() <= anchors.keys():
        raise ValueError('Repère historique absent.')
    return dict(source=source, towns=towns, historical=historical)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group()
    source.add_argument('--response', type=Path, help='Directory of WFS responses or a combined GeoJSON file.')
    source.add_argument('--save-responses', type=Path, help='Save the raw GeoJSON for each query in this directory.')
    parser.add_argument('--output', type=Path, default=DATA / 'escale-toponymy.json')
    args = parser.parse_args()
    args.output.write_text(json.dumps(build(args.response, args.save_responses),
                                      ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
