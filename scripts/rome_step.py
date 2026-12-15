"""Two distinct levels inside the single reviewed courtyard outline.

The two LiDAR patches overlap in plan near the step. The edge is inferred,
never a surveyed wall. Estimate a flat lower patch and an upper mono-pitch,
then compare both assignments and elevations by withholding whole strips.
"""
import numpy as np
import shapely
from shapely.ops import split

from camas_volumes import _mesh, _check_partition

WAY = 'osm/way/69141487'
NEIGHBOUR = 'V52-MC-E02-S04'


def fit(xy, z):
    # Isolate the two supported height clusters, discarding sparse returns
    # near the adjacent, much taller building. No fixed altitude or heading.
    ordered = np.sort(z)
    groups = [g for g in np.split(ordered, np.flatnonzero(np.diff(ordered) > 1) + 1)
              if len(g) >= .15 * len(z)]
    if len(groups) != 2 or sum(map(len, groups)) < .95 * len(z):
        raise ValueError('Ambiguous courtyard levels')
    low, high = [(z >= g[0]) & (z <= g[-1]) for g in groups]
    design = np.column_stack((xy, np.ones(len(z))))
    plane, _, rank, _ = np.linalg.lstsq(design[high], z[high], rcond=None)
    slope = np.linalg.norm(plane[:2])
    floor = np.median(z[low])
    if (rank != 3 or not .10 <= slope <= .60 or np.ptp(z[low]) > .6 or
            np.percentile(np.abs(design[high] @ plane - z[high]), 95) > .20):
        raise ValueError('Unstable courtyard roof')
    # Search for an edge perpendicular to the slope at 1 cm resolution.
    # Penalize ambiguous points within 15 cm, cap the effect of outliers.
    normal = plane[:2] / slope
    proj = xy @ normal
    offsets = np.arange(np.floor(100*proj.min()), np.ceil(100*proj.max()) + 1) / 100
    margins = np.where(high[:, None], proj[:, None]-offsets, offsets-proj[:, None])
    scores = np.clip(.15 - margins[low | high], 0, .4).mean(axis=0)
    offset = np.median(offsets[scores == scores.min()])
    return low, high, floor, plane, normal, offset


def estimate(poly, samples, inset):
    """Require independent support for both surfaces in every flight strip."""
    x, y, z, classes, strips, ground = samples
    core = poly.buffer(-inset)
    inside = shapely.contains_xy(core, x, y)
    ids = np.flatnonzero(inside & (classes == 6))
    if (not 300 <= len(ids) <= 2000 or len(ids) < .90*inside.sum() or
            np.any(classes[inside] == 2) or not np.isfinite(ground[ids]).all() or
            not np.isfinite(z[ids]).all()):
        raise ValueError('Incomplete courtyard evidence')
    indices = ids[np.lexsort((strips[ids], z[ids], y[ids], x[ids]))]
    points = np.column_stack((x[indices], y[indices]))
    origin = np.array(poly.centroid.coords[0])
    xy = points - origin
    z, strips, ground = z[indices], strips[indices], ground[indices]
    bands = np.unique(strips)
    if len(bands) < 3 or bands.min() <= 0:
        raise ValueError('Not enough independent flight strips')
    low, high, floor, plane, normal, offset = fit(xy, z)
    used = low | high
    distance = xy @ normal - offset
    correct = (distance > 0) == high
    if (correct[used].mean() < .90 or np.any(np.abs(distance[used & ~correct]) > .60)
            or not 1.7 <= np.median(z[used]) - np.median(ground[used]) <= 8):
        raise ValueError('Uncertain courtyard separation')
    results = []
    # Compute the overall prediction error, INCLUDING boundary ambiguity
    # and neighbours. Also report which points selected the wrong level.
    for band in bands:
        test = strips == band
        if min((test & low).sum(), (test & high).sum()) < 25:
            raise ValueError('Missing level in flight strip')
        _, _, base, upper, n, cut = fit(xy[~test], z[~test])
        side = xy @ n - cut
        predicted = np.where(side > 0, xy @ upper[:2] + upper[2], base)
        error = np.abs(predicted - z)
        # Check assignment and agreement on the same two height populations.
        # Where the plane changes the geometry is uncertain by up to one
        # inset width. Include even isolated high returns in raw diagnostics.
        supported = test & used
        wrong = supported & ((side > 0) != high)
        if (abs(offset-cut) > .25 or np.linalg.norm(n-normal) > .06 or
                wrong.sum() > .15*(test & used).sum() or np.any(abs(side[wrong]) > .75)
                or np.mean(error[supported] <= .30) < .85):
            raise ValueError('Unstable courtyard edge in held-out strip')
        results.append(dict(id=int(band), points=int(test.sum()), within30cm=int((error[test] <= .30).sum()),
                            supported=int(supported.sum()), supportedWithin30cm=int((error[supported] <= .30).sum()),
                            offset=round(float(cut), 3), wrong=int(wrong.sum()),
                            p95=round(float(np.percentile(error[test], 95)), 3)))

    if sum(r['within30cm'] for r in results) < .90 * len(z):
        raise ValueError('Insufficient agreement across all building returns')
    pos = origin + normal * offset
    along = np.array([normal[1], -normal[0]])
    edge = shapely.LineString([pos-20*along, pos+20*along])
    def divide(shape):
        parts = sorted(split(shape, edge).geoms,
                       key=lambda part: np.array(part.centroid.coords[0]) @ normal)
        if len(parts) != 2 or any(p.interiors for p in parts):
            raise ValueError('Invalid courtyard partition')
        _check_partition(shape, parts)
        return parts
    pieces = divide(poly)
    surfaces = []
    for upper, (mask, part) in enumerate(zip((low, high), divide(core))):
        hull = shapely.MultiPoint(points[mask]).convex_hull
        coverage = hull.intersection(part).area / part.area
        if coverage < .85 or np.ptp([np.median(z[mask & (strips == b)]) for b in bands]) > .30:
            raise ValueError('Insufficient coverage of courtyard level')
        top = round(float(np.median(z[mask])), 3)
        base = round(float(np.median(ground[mask])), 3)
        coefficients = plane if upper else (0, 0, floor)
        dx, dy, altitude = (round(float(v), 6) for v in coefficients)
        coords = np.array(pieces[upper].exterior.coords) - origin
        profile = coords @ [dx, dy] + altitude
        if (profile.min() < base + 1.25 or profile.max() > base + 8 or
                (upper and profile.min() < floor + 1)):
            raise ValueError('Invalid clearance at step')
        surfaces.append(dict(topNGF=top, groundNGF=base, height=round(top-base, 3),
                             dx=dx, dy=dy, altitude=altitude, points=int(mask.sum()),
                             coverage=round(coverage*100, 1)))
    proof = dict(centre=origin.tolist(), normal=normal.tolist(), offset=round(float(offset), 4),
                 totalPoints=int(inside.sum()), buildingPoints=len(z), bands=results,
                 surfaces=surfaces, assigned=int(correct[used].sum()))
    return proof, pieces


def tiled_meshes(poly, pieces, boxes):
    """Split the same two surfaces at cell limits. Never extrude a tile cut."""
    tiles = {}
    for key, bounds in boxes.items():
        parts = [part.intersection(bounds).normalize() for part in pieces]
        _check_partition(poly.intersection(bounds), parts)
        meshes = []
        for i, part in enumerate(parts):
            if part.geom_type != 'Polygon' or part.is_empty:
                raise ValueError('Unexpected cell cut')
            mesh = _mesh(part, [parts[1-i]])
            mesh['wallsL93'] = [edge for edge in mesh['wallsL93']
                                if not bounds.boundary.covers(shapely.LineString(edge))]
            meshes.append(mesh)
        edges = [e for m in meshes for e in m['interiorWallsL93']]
        if len(edges) != 2 or edges[0] != edges[1][::-1]:
            raise ValueError('Unmatched courtyard step')
        tiles[key] = meshes
    return tiles
