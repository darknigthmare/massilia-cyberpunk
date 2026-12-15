"""Local BD TOPO correspondence for one contiguous block near rue de Rome.

The 13 proposed correspondences are pinned for review. Geometry, heights and
controls come from the same verified inventories as centre_eaves. Translation
is used only for overlap tests, never applied to a game coordinate or altitude.
"""
from itertools import combinations
from math import dist
from statistics import median

from shapely import force_2d
from shapely.affinity import translate
from shapely.geometry import box, shape


# Keep the four originally unresolved ways out of their entire control set.
TARGETS = {'osm/way/69127801', 'osm/way/69138163', 'osm/way/69140183', 'osm/way/69141699'}
PAIRS = {
    'osm/way/69123613': 'BATIMENT0000000266946780',
    'osm/way/69126443': 'BATIMENT0000000266946771',
    'osm/way/69127801': 'BATIMENT0000000266946775',
    'osm/way/69128895': 'BATIMENT0000000266946777',
    'osm/way/69130868': 'BATIMENT0000000266946781',
    'osm/way/69135152': 'BATIMENT0000000266946778',
    'osm/way/69136132': 'BATIMENT0000000266946770',
    'osm/way/69138163': 'BATIMENT0000000266946782',
    'osm/way/69140183': 'BATIMENT0000000266946779',
    'osm/way/69140633': 'BATIMENT0000000266946776',
    'osm/way/69141699': 'BATIMENT0000000266946774',
    'osm/way/69142300': 'BATIMENT0000000266946772',
    'osm/way/69142827': 'BATIMENT0000000266946773',
}


def _iou(a, b):
    area = a.intersection(b).area
    return area / (a.area + b.area - area)


def _check_neighbours(native, ign):
    """Ensure the same 15 shared boundaries, even before registration."""
    contacts = 0
    for first, second in combinations(PAIRS, 2):
        osm_edge = native[first].boundary.intersection(native[second].boundary)
        ign_edge = ign[PAIRS[first]].boundary.intersection(ign[PAIRS[second]].boundary)
        if bool(osm_edge.length) != bool(ign_edge.length) or abs(osm_edge.length - ign_edge.length) > .1:
            raise ValueError(f'Inconsistent shared boundary: {first}, {second}')
        if osm_edge.length:
            contacts += 1
    if contacts != 15:
        raise ValueError('Unexpected block topology')


def _registration(key, offsets, rnb):
    # One vote per national building ID. Two adjacent volumes share an RNB.
    seen = {rnb[key]}
    controls = []
    for other in PAIRS:
        if key in TARGETS and other in TARGETS:
            continue
        if rnb[other] not in seen:
            controls.append(other)
            seen.add(rnb[other])
    if len(controls) < 9:
        raise ValueError(f'Too few independent controls for {key}')
    delta = tuple(median(offsets[k][axis] for k in controls) for axis in (0, 1))
    if dist(delta, (0, 0)) > 1.1 or any(dist(delta, offset) > .06 for offset in offsets.values()):
        raise ValueError(f'Inconsistent local translation for {key}')
    return delta[0], delta[1], controls


def registered_eaves(dataset, fragments, native, protected, occupied):
    """Check all 13 matches or fail. The caller verifies WFS and PBF digests."""
    from centre_eaves import match, protected_tags

    # Index the complete neighbourhood, including protected buildings. The
    # buffer exceeds the largest permitted shift. Fail closed on any fragment
    # that might challenge a match without an available complete outline.
    site = box(893520, 6245900, 893630, 6246000)
    search = site.buffer(2)
    osm = {k: p for k, p in native.items() if search.intersects(p)}
    partial = [shape(p['soma:metricGeometry']).envelope
               for k, pieces in fragments.items() if k not in native for p in pieces]
    ign, props = {}, {}
    for feature in dataset['features']:
        geom = force_2d(shape(feature['geometry']))
        if not search.intersects(geom.envelope):
            continue
        fields = feature['properties']
        ident = fields['cleabs']
        if ident in ign or not geom.is_valid or geom.area <= .01:
            raise ValueError(f'Invalid neighbouring IGN geometry: {ident}')
        ign[ident], props[ident] = geom, fields

    offsets, rnb = {}, {}
    for key, ident in PAIRS.items():
        if (key in protected or ident in occupied or key not in osm or ident not in ign
                or not fragments.get(key) or any(protected_tags(p) for p in fragments[key])
                or not site.contains(osm[key]) or not site.contains(ign[ident])):
            raise ValueError(f'Unavailable or protected Rome reference: {key}')
        row = props[ident]
        if (row.get('etat_de_l_objet') != 'En service' or not row.get('identifiants_rnb')
                or any(type(row.get(field)) not in (int, float)
                       for field in ('hauteur', 'altitude_minimale_sol', 'precision_altimetrique'))
                or not .05 < row['hauteur'] <= 1000 or not -1000 <= row['altitude_minimale_sol'] <= 9000
                or row.get('methode_d_acquisition_altimetrique') not in ('Corrélation', 'Interpolation bâti BDTopo')
                or not 0 < row['precision_altimetrique'] <= 2.5):
            raise ValueError(f'Unusable IGN fields: {ident}')
        a, b = osm[key].centroid, ign[ident].centroid
        offsets[key] = a.x - b.x, a.y - b.y
        rnb[key] = row['identifiants_rnb']
    _check_neighbours(osm, ign)

    rows, proof = {}, {}
    for key, ident in PAIRS.items():
        dx, dy, controls = _registration(key, offsets, rnb)
        original, footprint = ign[ident], osm[key]
        aligned = translate(original, dx, dy)
        if any(p.intersects(original) or p.intersects(aligned) for p in partial):
            raise ValueError(f'Unresolved adjacent OSM fragment: {key}')
        # Compare against both registered and unregistered competitors. This
        # also protects against neighbours in a separate cadastral block.
        inverse = translate(footprint, -dx, -dy)
        iou = _iou(footprint, aligned)
        margin = iou - max(max(_iou(footprint, p), _iou(inverse, p))
                           for k, p in ign.items() if k != ident)
        reciprocal = iou - max(max(_iou(original, p), _iou(aligned, p))
                               for k, p in osm.items() if k != key)
        error = footprint.boundary.hausdorff_distance(aligned.boundary)
        if (iou < max(.97, match.MIN_IOU) or error > .08
                or min(margin, reciprocal) < match.MIN_MARGIN):
            raise ValueError(f'Insufficient registered match: {key}')
        row = props[ident]
        rows[key] = [row['hauteur'], row['altitude_minimale_sol'], ident, iou, margin, reciprocal]
        proof[key] = dict(dx=dx, dy=dy, originalIoU=_iou(footprint, original),
                          controls=controls, boundaryError=error, rnb=rnb[key],
                          precision=row['precision_altimetrique'],
                          method=row['methode_d_acquisition_altimetrique'])
    return rows, proof
