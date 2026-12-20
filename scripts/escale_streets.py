"""Reproduce the street furniture and labels along the 92 Escale itineraries.

Run with Python 3.11+, osmium 4.3.2, pyproj 3.7.2 and shapely 2.1.2:
  python3 scripts/escale_streets.py extrait.osm.pbf /tmp/voies.json
The second input is the JSON emitted by scripts/escale_ways.py on the
same Geofabrik snapshot. Neither input is downloaded by the game.
"""
import argparse
import collections
import gzip
import hashlib
import json
from pathlib import Path
import re
import struct
import unicodedata

import osmium
from pyproj import Transformer
from shapely import LineString, Point, STRtree, contains_xy, prepare
from shapely.geometry import shape
from shapely.ops import transform

if __package__:
    from .escale_signal_tags import signal_tags
else:
    from escale_signal_tags import signal_tags


DATA = Path(__file__).resolve().parents[1] / 'game/data/v78'
HALF = (0, 5.6, 4.6, 3.8, 3.2, 2.4)  # Escale model metres, not surveyed widths.
OBJECT_RANGE = 80
PLACE_RANGE = 200
SUPPLEMENTARY_RANGE = 1200
SUPPLEMENTARY_LIMIT = 3
OBJECTS = {
    ('natural', 'tree'): 'tree', ('amenity', 'bench'): 'bench',
    ('highway', 'street_lamp'): 'lamp', ('highway', 'traffic_signals'): 'signal',
    ('highway', 'bus_stop'): 'stop', ('railway', 'tram_stop'): 'stop',
}
# Restrict the label feed to named, public landmarks and retail amenities.
# No address fields, contacts, residential, medical or personal service tags.
PLACES = {
    'amenity': ('townhall', 'marketplace', 'library', 'theatre', 'arts_centre', 'cinema',
                'community_centre', 'fountain', 'bus_station', 'ferry_terminal', 'bicycle_rental',
                'cafe', 'restaurant', 'ice_cream', 'food_court', 'post_office'),
    'tourism': ('museum', 'viewpoint', 'attraction', 'gallery'),
    'historic': ('castle', 'city_gate', 'monument', 'ruins', 'fort'),
    'railway': ('station', 'subway_entrance'),
    'leisure': ('park', 'stadium', 'sports_centre', 'garden'),
    'shop': ('bakery', 'books', 'bicycle', 'convenience', 'electronics', 'computer',
             'supermarket', 'department_store', 'mall', 'outdoor', 'greengrocer'),
}


# Keep the short-range feed intact. Only when that feed is empty, prefer
# landmarks such as squares, libraries and named mountain passes within the
# same administrative boundary. A location label does not promise road access.
LANDMARKS = {
    'amenity': ('townhall', 'marketplace', 'library', 'theatre', 'arts_centre', 'cinema',
                'community_centre', 'fountain', 'post_office', 'exhibition_centre'),
    'tourism': ('museum', 'viewpoint', 'gallery', 'information', 'artwork'),
    'historic': ('castle', 'city_gate', 'monument', 'ruins', 'fort', 'archaeological_site',
                 'wayside_cross', 'memorial'),
    'railway': ('station', 'halt'),
    'leisure': ('park', 'stadium', 'garden'),
    'place': ('square',),
    'natural': ('peak', 'saddle'),
}


# Manual label review of the fixed extract: exclude bare personal names
# and initials even when the node is tagged as a shop or restaurant.
BARE_NAMES = {331100382, 4732618022, 5173620323, 7749927817, 9507817091,
              10947465107, 13029799957, 13737028378, 13825226201}
PRIVATE_SERVICES = re.compile(r'\b(PMI|protection|enfance|école|famille|soins)\b', re.IGNORECASE)


def scan_nodes(pbf):
    tags = [*OBJECTS, ('public_transport', 'platform'),
            *((key, value) for group in (PLACES, LANDMARKS)
              for key, values in group.items() for value in values)]
    nodes = osmium.FileProcessor(str(pbf), osmium.osm.NODE).with_filter(osmium.filter.TagFilter(*tags))
    for node in nodes:
        if not node.location.valid():
            continue
        lon, lat = node.location.lon, node.location.lat
        if not (4.52 <= lon <= 6.02 and 42.90 <= lat <= 43.95):
            continue
        fields = node.tags
        if fields.get('access') in ('private', 'no') or fields.get('indoor') == 'yes':
            continue
        kind = next((kind for (k, v), kind in OBJECTS.items() if fields.get(k) == v), None)
        if fields.get('public_transport') == 'platform' and (
                fields.get('tram') == 'yes' or fields.get('bus') == 'yes'):
            kind = 'stop'
        if kind is not None:
            yield node.id, lon, lat, 'objects', kind
            continue
        name = unicodedata.normalize('NFC', ' '.join(fields.get('name', '').split()))
        if (not 1 < len(name) <= 68 or node.id in BARE_NAMES or PRIVATE_SERVICES.search(name)
                or any(not c.isprintable() or c in '<>@' for c in name)):
            continue
        if any(fields.get(k) in values for k, values in PLACES.items()):
            yield node.id, lon, lat, 'places', name
        if fields.get('tourism') == 'information' and fields.get('information') not in ('map', 'guidepost', 'office'):
            continue
        if any(fields.get(k) in values for k, values in LANDMARKS.items()):
            yield node.id, lon, lat, 'supplementary', name


def sha(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def road_widths(roads):
    view = gzip.decompress(roads.read_bytes())
    pos, widths = 0, {}
    while pos < len(view):
        way, road_type, n = struct.unpack_from('<IBH', view, pos)
        pos += 7 + 4 * n
        if not (1 <= road_type < len(HALF) and n >= 2 and pos <= len(view)):
            raise ValueError(f'Tronçon invalide pour la voie {way}')
        widths[way] = HALF[road_type]
    return widths


def along_routes(routes, region, outlines, candidates):
    """Match the rounded point to one actual polyline within its commune."""
    project = Transformer.from_crs(4326, region['crs'], always_xy=True).transform
    areas = {f['properties']['code']: transform(project, shape(f['geometry']))
             for f in json.loads(outlines.read_bytes())['features']}
    prepare(list(areas.values()))
    codes = sorted(routes)
    lines = [LineString(routes[c]['points']) for c in codes]
    index = STRtree(lines)
    seen = set()
    ranges = dict(objects=OBJECT_RANGE, places=PLACE_RANGE, supplementary=SUPPLEMENTARY_RANGE)
    nearby = set()
    alternatives = collections.defaultdict(list)
    for osm_id, lon, lat, group, label in candidates:
        east, north = project(lon, lat)
        x, z = round(east - region['west'], 1), round(region['north'] - north, 1)
        if not (0 <= x < (region['width'] - 1) * region['step'] and
                0 <= z < (region['height'] - 1) * region['step']):
            continue
        point = Point(x, z)
        radius = ranges[group]
        for i in sorted(index.query(point, predicate='dwithin', distance=radius)):
            code = codes[i]
            if not contains_xy(areas[code], region['west'] + x, region['north'] - z):
                continue
            if (group, label, x, z) not in seen:
                seen.add((group, label, x, z))
                row = [label, x, z, osm_id]
                if group == 'supplementary':
                    alternatives[code].append((lines[i].distance(point), osm_id, row))
                else:
                    if group == 'places':
                        nearby.add(code)
                    yield code, group, row
            break
    for code in codes:
        if code in nearby:
            continue
        # Break ties by OSM ID, and retain just the nearest occurrence of a name.
        names = set()
        for _, _, row in sorted(alternatives[code]):
            key = row[0].casefold()
            if key not in names:
                names.add(key)
                yield code, 'supplementary', row
                if len(names) == SUPPLEMENTARY_LIMIT:
                    break


def build(pbf, ways, candidates):
    routes_path = DATA / 'escale-routes.json'
    outlines = DATA.parent / 'v69/acquisition/amp-communes-2026-10-25.geojson'
    roads = DATA / 'rade-roads.bin'
    routes = json.loads(routes_path.read_bytes())
    region = json.loads((DATA / 'rade-region.json').read_bytes())
    expected = next((name, s) for name, s in region['sources'].items() if name.endswith('.osm.pbf'))
    if (sha(pbf) != expected[1] or sha(roads) != region['roads']['sha256']
            or set(routes) != {a['code'] for a in region['anchors']}):
        raise ValueError('Extrait géographique ou inventaire communal incohérent')
    tags, widths, towns = json.loads(ways.read_bytes()), road_widths(roads), {}
    for code, route in routes.items():
        way = route['way']
        tag = tags[str(way)]
        if tag['avoid'] or tag['name'] != route['name'] or tag['direction'] not in (-1, 0, 1):
            raise ValueError(f'Attributs OSM incohérents pour la voie {way}')
        towns[code] = dict(half=widths[way], oneway=bool(tag['direction']), objects=[], places=[])
    supplemented = set()
    for code, group, row in along_routes(routes, region, outlines, candidates):
        if group == 'supplementary':
            supplemented.add(code)
            group = 'places'
        towns[code][group].append(row)
    for code, town in towns.items():
        town['objects'].sort(key=lambda row: row[3])
        if code not in supplemented:
            town['places'].sort(key=lambda row: row[3])
        if not town['places']:
            raise ValueError(f'Aucun repère public pour la commune {code}')
    signal_tags(pbf, towns, routes, tags)
    source = dict(credit='© contributeurs OpenStreetMap',
                  licence='https://opendatacommons.org/licenses/odbl/1-0/',
                  url='https://download.geofabrik.de/europe/france/' + expected[0],
                  sha256=expected[1], routesSha256=sha(routes_path), outlinesSha256=sha(outlines),
                  roadsSha256=region['roads']['sha256'], crs=region['crs'],
                  west=region['west'], north=region['north'], objectRange=OBJECT_RANGE,
                  placeRange=PLACE_RANGE, supplementaryRange=SUPPLEMENTARY_RANGE,
                  supplementaryLimit=SUPPLEMENTARY_LIMIT, supplementaryTowns=sorted(supplemented),
                  osmType='node', halfWidth='model')
    return dict(source=source, towns=towns)


def write(document, path):
    with path.open('w', encoding='utf-8', newline='\n') as out:
        json.dump(document, out, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
        out.write('\n')
    towns = document['towns']
    print(sha(path), path.stat().st_size, 'octets')
    for key in ('objects', 'places'):
        print(key, sum(len(t[key]) for t in towns.values()),
              'dans', sum(bool(t[key]) for t in towns.values()), 'communes')
    print(collections.Counter(o[0] for t in towns.values() for o in t['objects']))


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('pbf', type=Path)
    args.add_argument('ways', type=Path)
    args.add_argument('--output', type=Path, default=DATA / 'escale-streets.json')
    options = args.parse_args()
    write(build(options.pbf, options.ways, scan_nodes(options.pbf)), options.output)
