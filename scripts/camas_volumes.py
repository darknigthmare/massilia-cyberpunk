"""Six IGN eaves volumes inside a single Camas OSM outline.

Keep the five shared BD TOPO edges. Extend their ends only across the
centimetric disagreement with the OSM boundary, assigning the narrow
uncovered strips to the adjacent volumes. This is an inferred partition.
No IGN outer edge replaces the OSM exterior or bridges its open courtyard.
"""
from itertools import combinations

from shapely import constrained_delaunay_triangles, force_2d
from shapely.geometry import LineString, Polygon, shape
from shapely.ops import polygonize, unary_union

import centre_eaves


WAY = 'osm/way/68983397'
IGN_IDS = (
    'BATIMENT0000000266957745', 'BATIMENT0000000266957747',
    'BATIMENT0000000266957749', 'BATIMENT0000000266957751',
    'BATIMENT0000000266960110', 'BATIMENT0000000266960111',
)
# Area tolerance in m² for double precision intersections in EPSG:2154.
EPS = 1e-6


def _check_partition(parent, parts):
    merged = unary_union(parts)
    if (not isinstance(merged, Polygon) or merged.interiors or not merged.is_valid
            or merged.symmetric_difference(parent).area > EPS
            or abs(sum(p.area for p in parts) - parent.area) > EPS
            or any(a.intersection(b).area > EPS for a, b in combinations(parts, 2))):
        raise ValueError('Incomplete or overlapping Camas partition')


def _split(footprint, sources):
    edges = []
    for a, b in combinations(sources.values(), 2):
        edge = a.intersection(b)
        if edge.is_empty:
            continue
        if not isinstance(edge, LineString) or len(edge.coords) != 2 or edge.length < 1:
            raise ValueError('Expected one straight IGN party wall')
        start, end = edge.coords
        dx, dy = ((q - p) * .25 / edge.length for p, q in zip(start, end))
        edges.append(LineString([(start[0] - dx, start[1] - dy),
                                 (end[0] + dx, end[1] + dy)]))
    pieces = list(polygonize(unary_union([footprint.exterior, *edges])))
    if len(edges) != 5 or len(pieces) != 6:
        raise ValueError('Unexpected IGN wall topology')
    _check_partition(footprint, pieces)

    result = {}
    for piece in pieces:
        # Match by actual overlap. Every original IGN face clipped to OSM
        # must remain in exactly one part, and any fill must stay local.
        owners = [key for key, source in sources.items()
                  if piece.intersection(source).area > EPS]
        if len(owners) != 1 or owners[0] in result:
            raise ValueError('Ambiguous IGN volume')
        key = owners[0]
        source = sources[key]
        if (not piece.is_valid or piece.interiors or piece.difference(footprint).area > EPS
                or source.intersection(footprint).difference(piece).area > EPS
                or piece.intersection(source).area / piece.union(source).area < .99
                or not source.buffer(.10).covers(piece)):
            raise ValueError(f'Invalid Camas boundary adjustment for {key}')
        result[key] = piece.normalize()
    return result


def _mesh(piece, neighbours):
    # As in the native centre meshes, rings and triangles are clockwise,
    # walls run counterclockwise. Keep the shared edges for elevation steps.
    ring = list(piece.exterior.coords)
    triangles = sorted((t.normalize() for t in constrained_delaunay_triangles(piece).geoms),
                       key=lambda t: tuple(t.exterior.coords))
    _check_partition(piece, triangles)
    walls = list(zip(reversed(ring[1:]), reversed(ring[:-1])))
    internal = [edge for edge in walls if any(other.boundary.covers(LineString(edge))
                                               for other in neighbours)]
    return dict(areaM2=piece.area, ringsL93=[ring], wallsL93=walls,
                interiorWallsL93=internal,
                trianglesL93=[list(t.exterior.coords)[:-1] for t in triangles])


def derive_volumes(cache, footprint):
    """Derive the six parts from the pinned WFS cache and projected PBF way."""
    if (not isinstance(footprint, Polygon) or not footprint.is_valid or footprint.interiors
            or not 832 < footprint.area < 833):
        raise ValueError(f'Expected complete footprint for {WAY}')
    # Bind the projected source to millimetres across PROJ versions.
    coords = [[round(x, 3), round(y, 3)] for x, y in footprint.normalize().exterior.coords]
    if centre_eaves.match.digest(coords) != '09f2ce29d9e7e7bec0a3940dda0f61cd14ead2875fd482789b0336799de8eaf8':
        raise ValueError(f'Unexpected PBF geometry for {WAY}')
    dataset = centre_eaves.acquire(cache, False)
    if centre_eaves.match.digest(dataset) != centre_eaves.IGN_SHA:
        raise ValueError('Unexpected IGN BD TOPO snapshot')
    sources, properties = {}, {}
    for feature in dataset['features']:
        props = feature['properties']
        key = props['cleabs']
        if key not in IGN_IDS:
            continue
        geometry = force_2d(shape(feature['geometry']))
        if (props['etat_de_l_objet'] != 'En service' or not geometry.is_valid
                or props['hauteur'] <= 0 or props['altitude_minimale_sol'] is None):
            raise ValueError(f'Unusable IGN reference {key}')
        sources[key] = geometry
        properties[key] = props
    if set(sources) != set(IGN_IDS):
        raise ValueError('Missing Camas BD TOPO volume')
    combined = unary_union(list(sources.values()))
    iou = combined.intersection(footprint).area / combined.union(footprint).area
    if iou < .995:
        raise ValueError('IGN volumes do not match the Camas outline')
    pieces = _split(footprint, sources)
    parts = []
    for key in IGN_IDS:
        props = properties[key]
        mesh = _mesh(pieces[key], [p for k, p in pieces.items() if k != key])
        parts.append(dict(ignId=key, height=props['hauteur'],
                          groundAltitude=props['altitude_minimale_sol'], mesh=mesh))
    shared = [edge for part in parts for edge in part['mesh']['interiorWallsL93']]
    if len(shared) != 10 or any((b, a) not in shared for a, b in shared):
        raise ValueError('Unpaired Camas party walls')
    return dict(id=WAY, iou=iou, parts=parts)
