"""Two LiDAR surface medians inside a single cadastral outline at Le Camas."""

from shapely import LineString, Polygon
from shapely.ops import split

from camas_volumes import _check_partition, _mesh

WAY = 'osm/way/68991485'
GEOMETRY = 'db57f1a4d94b3d061fd96cf8562d723b82c91b26aa9d6d90dbbaa61333fcb06e'


def derive_wings(grid, footprint, tags):
    """Continue the recessed OSM wall across the roof. The join is inferred."""
    if (tags.get('soma:geometry_sha256') != GEOMETRY or
            tags.get('building') != 'apartments' or tags.get('building:levels') != '3' or
            tags.get('roof:levels') != '1' or not isinstance(footprint, Polygon) or
            not footprint.is_valid or footprint.interiors or not 216 < footprint.area < 217):
        raise ValueError('Unexpected Camas wing source')

    def corner(x, y):
        point, = [(e, n) for e, n in footprint.exterior.coords[:-1]
                  if abs(x-e) < .001 and abs(y-n) < .001]
        return point

    a = corner(894106.041, 6247084.483)
    b = corner(894105.634, 6247089.342)
    extension = tuple(q + 3*(q-p) for p, q in zip(a, b))
    pieces = sorted((p.normalize() for p in split(footprint, LineString([b, extension])).geoms),
                    key=lambda p: -p.area)
    if len(pieces) != 2 or not 72 < pieces[1].area < 73:
        raise ValueError('Unexpected Camas roof partition')
    _check_partition(footprint, pieces)
    parts = []
    for index, piece in enumerate(pieces):
        mesh = _mesh(piece, [pieces[1-index]])
        sample = grid.measure(piece)
        if (len(mesh['interiorWallsL93']) != 1 or not sample or sample[3] < 100
                or sample[3] < .9 * sample[4] or sample[5] > 20):
            raise ValueError('Unreliable Camas wing')
        parts.append(dict(mesh=mesh, sample=sample))
    # The storey count applies to the main body. The second median must
    # describe a distinct lower volume, with similar ground on either side.
    main, wing = (part['sample'] for part in parts)
    if (not 63 <= main[0]-main[1] <= 180 or main[0]-wing[0] < 40 or
            abs(main[1]-wing[1]) > 10 or wing[0]-wing[1] < 20):
        raise ValueError('Inconsistent Camas roof levels')
    return dict(id=WAY, geometrySHA256=GEOMETRY, parts=parts)
