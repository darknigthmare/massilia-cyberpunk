"""Reproduce the supplemental Escale map labels from the same frozen OSM extract.

Python 3.11+, osmium 4.3.2, pyproj 3.7.2, shapely 2.1.2:
  python3 scripts/escale_nearby.py extrait.osm.pbf

The selection below was reviewed among named features within 200 m of the
routes. Each label is pinned to an actual member node, not an area centre or
a projection onto a road. A map label makes no claim of visibility or access.
"""
import argparse
import json
from pathlib import Path

import osmium
from pyproj import Transformer
from shapely import LineString, Point, contains_xy
from shapely.geometry import shape
from shapely.ops import transform

if __package__:
    from .escale_streets import DATA, PLACE_RANGE, sha
else:
    from escale_streets import DATA, PLACE_RANGE, sha


# INSEE: (OSM way or None for a standalone node, anchor node, tag, value, category)
REVIEWED = {
    '13003': (105409059, 1214210882, 'historic', 'ruins', 'ruines'),
    '13007': (39450386, 472491137, 'waterway', 'river', 'rivière'),
    '13008': (777305647, 7253134251, 'highway', 'path', 'sentier VTT'),
    '13012': (66336488, 803984138, 'building', 'church', 'église'),
    '13021': (190924374, 2015235726, 'natural', 'beach', 'plage'),
    '13025': (None, 4789802379, 'public_transport', 'platform', 'arrêt'),
    '13031': (None, 2199306607, 'place', 'locality', 'lieu-dit'),
    '13037': (28201509, 309752860, 'highway', 'unclassified', 'jonction'),
    '13044': (1453573155, 13330374945, 'waterway', 'canal', 'canal enterré'),
    '13059': (1152910833, 10723494435, 'waterway', 'canal', 'canal'),
    '13082': (62927839, 782824933, 'building', 'chapel', 'chapelle'),
    '13090': (127010171, 1406561293, 'waterway', 'stream', 'ruisseau'),
    '13099': (924807938, 9345823844, 'waterway', 'canal', 'canal'),
    '13105': (1364058202, 10673946953, 'waterway', 'canal', 'canal'),
    '83120': (671989580, 6292833895, 'leisure', 'sports_centre', 'stade'),
}


def read_features(pbf, routes):
    node_ids = {row[1] for row in REVIEWED.values()}
    way_ids = {row[0] for row in REVIEWED.values() if row[0]}
    way_ids.update(routes[c]['way'] for c, row in REVIEWED.items() if row[-1] == 'jonction')
    nodes, ways = {}, {}
    objects = osmium.FileProcessor(str(pbf), osmium.osm.NODE | osmium.osm.WAY)
    for obj in objects.with_filter(osmium.filter.IdFilter(sorted(node_ids | way_ids))):
        # OSM node and way IDs belong to separate namespaces.
        if obj.is_node() and obj.id in node_ids:
            nodes[obj.id] = (obj.location.lon, obj.location.lat, dict(obj.tags))
        elif obj.is_way() and obj.id in way_ids:
            ways[obj.id] = ({p.ref for p in obj.nodes}, dict(obj.tags))
    if nodes.keys() != node_ids or ways.keys() != way_ids:
        raise ValueError('Nœud ou voie absent de l’extrait OSM')
    return nodes, ways


def build(pbf):
    streets_path = DATA / 'escale-streets.json'
    routes_path = DATA / 'escale-routes.json'
    outlines = DATA.parent / 'v69/acquisition/amp-communes-2026-10-25.geojson'
    streets = json.loads(streets_path.read_bytes())
    routes = json.loads(routes_path.read_bytes())
    base = streets['source']
    if (sha(pbf) != base['sha256'] or sha(routes_path) != base['routesSha256']
            or sha(outlines) != base['outlinesSha256'] or PLACE_RANGE != base['placeRange']):
        raise ValueError('Les sources ne correspondent pas au relevé des rues')
    project = Transformer.from_crs(4326, base['crs'], always_xy=True).transform
    areas = {f['properties']['code']: transform(project, shape(f['geometry']))
             for f in json.loads(outlines.read_bytes())['features']
             if f['properties']['code'] in REVIEWED}
    nodes, ways = read_features(pbf, routes)
    anchors, towns = {}, {}
    for code, (way, node, key, value, category) in REVIEWED.items():
        route = routes[code]
        line = LineString(route['points'])
        places = streets['towns'][code]['places']
        if any(line.distance(Point(x, z)) <= PLACE_RANGE for _, x, z, _ in places):
            raise ValueError(f'Un lieu proche existe déjà pour {code}')
        lon, lat, tags = nodes[node]
        if way:
            members, tags = ways[way]
            if node not in members:
                raise ValueError(f'Le nœud {node} ne fait pas partie de la voie {way}')
        name = tags.get('name', '')
        if (tags.get(key) != value or tags.get('access') in ('no', 'private')
                or tags.get('indoor') == 'yes' or 'fixme' in tags
                or not name.strip() or name.casefold() == route['name'].casefold()
                or any(name.casefold() == p[0].casefold() for p in places)):
            raise ValueError(f'Repère invalide pour {code}')
        x0, y0 = project(lon, lat)
        x, z = round(x0 - base['west'], 1), round(base['north'] - y0, 1)
        if (not contains_xy(areas[code], x0, y0)
                or not contains_xy(areas[code], base['west'] + x, base['north'] - z)
                or line.distance(Point(x, z)) > PLACE_RANGE):
            raise ValueError(f'Repère hors périmètre pour {code}')

        label = name
        if category == 'jonction':
            if (way == route['way'] or node not in ways[route['way']][0]
                    or line.distance(Point(x, z)) > 2):
                raise ValueError(f'Embranchement non vérifié pour {code}')
            label = 'Jonction · ' + name
        elif category == 'canal enterré':
            if tags.get('tunnel') != 'culvert':
                raise ValueError(f'Canal couvert non vérifié pour {code}')
            # The frozen Grans name has an unmatched opening parenthesis.
            if name.count('(') == name.count(')') + 1:
                label += ')'
        elif category == 'sentier VTT' and 'mtb:scale' not in tags:
            raise ValueError(f'Sentier VTT non vérifié pour {code}')
        anchors[code] = dict(node=node, lon=lon, lat=lat, key=key, value=value, name=name)
        towns[code] = [[label, x, z, way or node, 'way' if way else 'node', category]]
    source = {key: base[key] for key in ('credit', 'licence', 'url', 'sha256', 'routesSha256',
                                        'outlinesSha256', 'crs', 'west', 'north', 'placeRange')}
    source.update(streetsSha256=sha(streets_path), anchors=anchors)
    return dict(source=source, towns=towns)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('pbf', type=Path)
    args.add_argument('--output', type=Path, default=DATA / 'escale-nearby.json')
    options = args.parse_args()
    document = build(options.pbf)
    with options.output.open('w', encoding='utf-8', newline='\n') as out:
        json.dump(document, out, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
        out.write('\n')
    print(sha(options.output), len(document['towns']), 'communes')
