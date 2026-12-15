"""Additional IGN eaves references for the bundled Marseille centre.

Optional tool, never imported when building or playing. Prepare the world first,
then use the GIS versions in game/tools/metropole/requirements.txt. The cache
keeps original WFS pages for offline reproduction. Use a new directory for a
refresh. IGN WFS is live, so require the pinned snapshot to reproduce the table.

    python3 scripts/centre_eaves.py --cache /tmp/massilia-ign --download

Omit --download for offline verification. Add --write to regenerate the module.
The IGN field hauteur is relative to the lowest ground, not a ridge or a
surveyed roof surface. No height is derived by subtracting elevation fields.
"""
import argparse
from collections import defaultdict
from datetime import datetime
import gzip
import json
from pathlib import Path
import sys
import tempfile
from urllib.parse import urlencode

import osmium
from pyproj import Transformer
from shapely.geometry import Polygon, box, mapping, shape
from shapely.ops import unary_union

GAME = Path(__file__).resolve().parents[1] / 'game'
sys.path.insert(0, str(GAME))
from tools.metropole import acquire_bdtopo as wfs, building_heights as match
from tools.metropole.bootstrap import verify_world

WORLD = GAME / 'data/v69/world'
PBF = GAME / 'data/source/Marseille.osm.pbf'
OUTPUT = GAME / 'src/v78/centre-eaves-data.js'
# Four kilometres square, exceeding the complete 168-tile envelope by >300 m.
BBOX = (891000, 6245300, 895000, 6249300)
STEP = 1000
CENTRE_SHA = '29a1b16d110b8dd26d2dbfa779aeaa1c6344045cea726f7cbfc80f3e2ab685fd'
IGN_SHA = 'd02c64626e864feb394138529b2dc001526a9ad6ea576cf0f45f7c7283fcee77'
IGN_DATE = '2026-12-15'  # UTC date of the original 18 pages, not the date of a replay.
LIMITS = wfs.Limits(step=STEP)


def acquire(cache, download):
    """Check sorted pagination, deduplicate edge overlaps by stable IGN ID."""
    west, south, east, north = BBOX
    features, days = {}, set()
    for x in range(west, east, STEP):
        for y in range(south, north, STEP):
            seen, total, previous = set(), None, None
            for index in range(LIMITS.max_pages_per_query):
                path = cache / f'{x}-{y}-{index}.json'
                if not path.exists() and download:
                    params = {
                        'SERVICE': 'WFS', 'VERSION': '2.0.0', 'REQUEST': 'GetFeature',
                        'TYPENAMES': wfs.TYPE_NAME, 'SRSNAME': 'EPSG:2154',
                        'BBOX': f'{x},{y},{x + STEP},{y + STEP},EPSG:2154',
                        'COUNT': LIMITS.page_size, 'STARTINDEX': index * LIMITS.page_size,
                        'SORTBY': 'cleabs', 'OUTPUTFORMAT': 'application/json',
                    }
                    raw, _ = wfs.fetch_public(wfs.ENDPOINT + '?' + urlencode(params),
                                              LIMITS.page_bytes, LIMITS.timeout)
                else:
                    with path.open('rb') as stream:
                        raw = stream.read(LIMITS.page_bytes + 1)
                page = wfs.parse_page(raw, limit=LIMITS, expected=total, previous=previous, seen=seen)
                days.add(datetime.fromisoformat(page['timeStamp']).date().isoformat())
                if download and not path.exists():
                    with path.open('xb') as stream:
                        stream.write(raw)
                total = page['numberMatched']
                for feature in page['features']:
                    key = feature['properties']['cleabs']
                    if features.setdefault(key, feature) != feature:
                        raise ValueError(f'Conflicting IGN records for {key}')
                    if len(features) > match.MatchLimits.max_ign_features:
                        raise ValueError('IGN feature budget exceeded')
                    seen.add(key)
                    previous = key
                if len(seen) == total:
                    break
                if len(page['features']) != LIMITS.page_size:
                    raise ValueError(f'Truncated page in {path}')
            else:
                raise ValueError('Pagination budget exceeded')
    if len(days) != 1:
        raise ValueError('WFS responses span multiple acquisition dates')
    dataset = {'type': 'FeatureCollection', 'features': [features[key] for key in sorted(features)],
               'crs': {'type': 'name', 'properties': {'name': wfs.CRS}}}
    return dataset


class NativeWays(osmium.SimpleHandler):
    """Restore closed way geometry from the original PBF, never from tile edges."""

    def __init__(self, fragments):
        super().__init__()
        self.fragments = fragments
        self.full = {}
        self.project = Transformer.from_crs(4326, 2154, always_xy=True).transform

    def way(self, way):
        key = f'osm/way/{way.id}'
        pieces = self.fragments.get(key)
        if not pieces or not way.is_closed():
            return
        refs = [str(n.ref) for n in way.nodes]
        if any(p.get('soma:node_refs') != refs for p in pieces) or key in self.full:
            raise ValueError(f'Inconsistent OSM way {key}')
        polygon = Polygon([self.project(n.lon, n.lat) for n in way.nodes])
        clips = [shape(p['soma:metricGeometry']) for p in pieces]
        if not polygon.is_valid or any(not clip.is_valid for clip in clips):
            return
        # Tiny rounding variation is possible between PROJ versions. Refuse
        # partial buildings, including ones cut by the outer world boundary.
        joined = unary_union(clips)
        if (joined.symmetric_difference(polygon).area > 1e-6 or
                joined.boundary.hausdorff_distance(polygon.boundary) > 1e-5):
            return
        self.full[key] = polygon


def protected_tags(p):
    """Preserve explicit roof models and ambiguous underground/elevated uses.

    Counted floors (building:levels, roof:levels) are not elevations. Keep
    those tags without treating them as measured heights or roof geometry.
    """
    ambiguous = ('height', 'building:part', 'roof:height', 'roof:shape', 'min_height',
                 'building:min_level', 'layer', 'level', 'min_level', 'max_level',
                 'location', 'building:levels:underground', 'tunnel', 'underground',
                 'parking:underground', 'abandoned:building')
    return (any(k in p for k in ambiguous) or match._osm_priority(p) is not None or
            p.get('parking') == 'underground' or p.get('building') in {'underground', 'roof'})


def inventory():
    from centre_fidelity import tiles

    manifest = verify_world(WORLD)
    parts = json.loads((WORLD.parent / 'building-parts.json').read_bytes())
    source = match.file_sha256(PBF)
    if (source != manifest['source']['sha256'] or parts['sourceSHA256'] != source or
            manifest['manifestContentSHA256'] != CENTRE_SHA):
        raise ValueError('Unexpected OSM snapshot or prepared centre')
    cells, fragments, legacy = {}, defaultdict(list), {}
    protected = set(parts['parents']) | set(parts['partParents']) | {r['id'] for r in parts['ambiguities']}
    for record, surface in tiles(WORLD, manifest):
        cell = record['cellId']
        if (cell in cells or record['sourceReceipt']['sha256'] != source or
                record.get('testOnly') or record.get('v53Synthetic') or record.get('v50Synthetic')):
            raise ValueError(f'Invalid prepared source {cell}')
        cells[cell] = record['contentSHA256']
        for key, row in surface['buildings'].items():
            protected.add(key)
            legacy[key] = row['ignId']
        for f in record['featureCollection']['features']:
            p = f['properties']
            if p.get('soma:layer') != 'buildings':
                continue
            key = p['canonical_id']
            if (key != f['id'] or fragments[key] and
                    p['soma:geometry_sha256'] != fragments[key][0]['soma:geometry_sha256']):
                raise ValueError(f'Conflicting fragments for {key}')
            if protected_tags(p):
                protected.add(key)
            fragments[key].append(p)
    reader = NativeWays(fragments)
    reader.apply_file(str(PBF), locations=True)
    return manifest, cells, fragments, reader.full, protected, set(legacy.values())


def matching_records(manifest, fragments, native):
    """Include the full competitor set, even legacy objects and partial ways.

    The existing native catalogue adapter builds its own comparison-only
    records from original closed rings. Their internal batch IDs and new
    projection hashes are never passed to the viewer as tile identities.
    """
    from tools.metropole.match_catalogues import internal_records, Limits

    for tile in manifest['tiles']:
        with gzip.open(WORLD / tile['vector']['path']) as stream:
            record = json.load(stream)
        collection = record['featureCollection']
        collection['features'] = [f for f in collection['features'] if f['id'] not in native]
        yield record
    rows = []
    for key, polygon in native.items():
        props = {k: v for k, v in fragments[key][0].items() if k not in ('soma:metricGeometry', 'soma:mesh53')}
        props['soma:geometry_sha256'] = match.digest(mapping(polygon))
        rows.append((key, match.canonical(props), polygon.wkb))
    yield from internal_records(rows, manifest['source']['sha256'], Limits())


def derive(cache, download):
    dataset = acquire(cache, download)
    digest = match.digest(dataset)
    if digest != IGN_SHA:
        raise ValueError(f'IGN snapshot changed, review new source: {digest}')
    manifest, cells, fragments, native, protected, occupied = inventory()
    receipt = dict(id='IGN BD TOPO V3 WFS', sha256=digest, date=IGN_DATE, fields=wfs.FIELDS,
                   license='Licence Ouverte 2.0', crs='EPSG:2154', units='m', verticalDatum='NGF-IGN69')
    with tempfile.TemporaryDirectory(dir=cache) as scratch:
        path = Path(scratch) / 'centre.geojson'
        path.write_bytes(match.canonical(dataset).encode())
        result = match.match_building_heights(matching_records(manifest, fragments, native),
                                              path, receipt, scratch=scratch)
        match.validate_matches(result)
    ign = {f['properties']['cleabs']: f for f in dataset['features']}
    region = unary_union([box(*tile['boundsL93']) for tile in manifest['tiles']])
    if not box(*BBOX).contains(region):
        raise ValueError('Centre outside query area')
    eaves = {}
    for row in result['matches'].values():
        key, ident = row['canonicalId'], row['ignId']
        if key not in native or key in protected or ident in occupied:
            continue
        feature = ign[ident]
        if (feature['properties']['etat_de_l_objet'] != 'En service' or
                not region.contains(shape(feature['geometry']))):
            continue
        if key in eaves or row['geometrySHA256'] != match.digest(mapping(native[key])):
            raise ValueError(f'Invalid native match {key}')
        occupied.add(ident)
        eaves[key] = [row['height'], row['groundAltitude'], ident, row['iou'],
                      row['margin'], row['reciprocalMargin']]
    from rome_eaves import registered_eaves
    registered, registration = registered_eaves(dataset, fragments, native, protected | set(eaves), occupied)
    if set(registered) != set(registration) or set(registered).intersection(eaves):
        raise ValueError('Unexpected local registration')
    eaves.update(registered)
    data = dict(registration=registration, pbf=manifest['source']['sha256'], cells=cells, eaves=eaves,
                date=IGN_DATE, provider='IGN', layer=wfs.TYPE_NAME, endpoint=wfs.ENDPOINT, bbox=BBOX,
                license=receipt['license'], crs='EPSG:2154', units='m', verticalDatum='NGF-IGN69',
                heightKind='eaves', roofSurveyed=False, ignSourceSHA256=digest,
                ignFeatures=len(ign), policy=result['policy'], worldSHA256=CENTRE_SHA)
    data['proofSHA256'] = match.digest(data)
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', required=True, type=Path, help='WFS pages outside this checkout')
    parser.add_argument('--download', action='store_true', help='Retrieve missing WFS pages over HTTPS')
    parser.add_argument('--write', action='store_true', help='Regenerate the viewer module instead of comparing')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    data = derive(args.cache, args.download)
    code = ('// © IGN BD TOPO, Licence Ouverte 2.0. © OpenStreetMap contributors, ODbL 1.0.\n'
            'globalThis.__SOMA_CENTRE_EAVES_DATA__=' + match.canonical(data) + ';\n').encode()
    if len(code) > 1_800_000 or b'</script' in code.lower():
        raise ValueError('Invalid viewer payload')
    if args.write:
        OUTPUT.write_bytes(code)
    elif code != OUTPUT.read_bytes():
        raise ValueError('Viewer data differs from verified source matches')
    print(data['date'], len(data['cells']), 'cells,', len(data['eaves']), 'additional eaves,', len(code), 'bytes')


if __name__ == '__main__':
    main()
