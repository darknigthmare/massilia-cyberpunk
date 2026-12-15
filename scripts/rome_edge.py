"""Partial height of the elongated annex by the convent.

Use a single vote per occupied 50 cm cell for elevation. Require the upper
cluster to be confined to the shared edge and continuous with the neighbour
in every flight strip. This is not a full roof or an eaves measurement.
"""
import numpy as np
import shapely

WAY = 'osm/way/69138504'
NEIGHBOUR = 'osm/way/69129145'
TILE = '0893-6246'


def _grid(xy, z):
    # Quantize the original centimetres, with the same node origin as the DTM.
    nodes = (np.rint(xy * 100).astype(np.int64) + 25) // 50
    cells, index = np.unique(nodes, axis=0, return_inverse=True)
    index = index.ravel()
    return np.array([np.median(z[index == i]) for i in range(len(cells))])


def _groups(z):
    ordered = np.sort(z)
    gaps = np.flatnonzero(np.diff(ordered) > 4)
    if len(gaps) != 1:
        raise ValueError('Missing or ambiguous gap to the adjoining roof')
    low = z <= ordered[gaps[0]]
    if not 2/3 <= low.mean() <= .90:
        raise ValueError('No dominant lower cluster')
    return low


def _continuity(along, across, z, band, upper, length):
    """Fit the adjoining plane through returns on both sides of the wall."""
    strip = (band & (along > 2) & (along < length-2) & (abs(across) < 1.1)
             & (abs(z-upper) < 1))
    u, v = along[strip], across[strip]
    if min((v < -.25).sum(), (v > .25).sum()) < 50 or np.ptp(u) < .75*length:
        raise ValueError('Insufficient returns across the boundary')
    design = np.column_stack((u, v, np.ones(len(u))))
    coef, _, rank, _ = np.linalg.lstsq(design, z[strip], rcond=None)
    error = np.percentile(abs(design @ coef - z[strip]), 95)
    if rank != 3 or error > .18 or not -.60 <= coef[1] <= -.10:
        raise ValueError('Upper patch inconsistent with adjoining slope')
    return dict(points=len(v), slope=round(float(coef[1]), 4), p95=round(float(error), 4))


def estimate(poly, neighbour, samples, inset):
    edge = poly.boundary.intersection(neighbour.boundary)
    if edge.geom_type != 'LineString' or len(edge.coords) != 2 or edge.length < 20:
        raise ValueError('Unexpected common wall')
    a, b = np.array(edge.coords)
    axis = (b-a)/edge.length
    normal = np.array([-axis[1], axis[0]])
    if (poly.centroid.coords[0] - a) @ normal < 0:
        normal *= -1
    x, y, z, classes, strips, ground = samples
    core = poly.buffer(-inset)
    inside = shapely.contains_xy(core, x, y)
    roof = classes == 6
    ids = np.flatnonzero(inside & roof)
    if (len(ids) < 900 or len(ids) < .50*inside.sum() or np.any(classes[inside] == 2)
            or not np.isfinite(ground[ids]).all() or not np.isfinite(z[roof]).all()):
        raise ValueError('Incomplete annex evidence')
    ids = ids[np.lexsort((strips[ids], z[ids], y[ids], x[ids]))]
    xy = np.column_stack((x, y))
    along, across = (xy-a) @ axis, (xy-a) @ normal
    low = _groups(z[ids])
    used, high = ids[low], ids[~low]
    if np.min(across[high]) < 0 or np.max(across[high]) > 1.5:
        raise ValueError('Upper roof extends into the building interior')
    coverage = shapely.MultiPoint(xy[used]).convex_hull.intersection(core).area / core.area
    grid = _grid(xy[used], z[used])
    lo, top, hi = np.percentile(grid, [10, 50, 90])
    base = np.median(ground[used])
    if (coverage < .80 or len(grid) < 150 or hi-lo > 2 or
            not 1.7 <= top-base <= 8 or np.mean(abs(grid-top) <= 1) < .90):
        raise ValueError('Unstable lower roof')
    bands = np.unique(strips[ids])
    if len(bands) < 3 or bands.min() <= 0:
        raise ValueError('Missing independent strips')
    checks = []
    for band in bands:
        test = strips[ids] == band
        train = ids[~test]
        support = train[_groups(z[train])]
        predicted = np.median(_grid(xy[support], z[support]))
        local = ids[test]
        target = local[_groups(z[local])]
        within = int((abs(z[target]-predicted) <= 1).sum())
        if len(target) < 150 or within < .80 * len(target):
            raise ValueError('Insufficient held-out support')
        proof = _continuity(along, across, z, roof & (strips == band),
                            np.median(z[high]), edge.length)
        checks.append(dict(id=int(band), points=len(target), within1m=within,
                           topNGF=round(float(np.median(_grid(xy[target], z[target]))), 3),
                           predicted=round(float(predicted), 3), adjoiningPlane=proof))
    delta = np.ptp([r['topNGF'] for r in checks])
    if (delta > .30 or sum(r['points'] for r in checks) != len(used)
            or sum(r['within1m'] for r in checks) < .90*len(used)):
        raise ValueError('Disagreement between flight strips')
    return dict(topNGF=round(float(top), 3), groundNGF=round(float(base), 3),
                height=round(float(top-base), 3), points=len(used), buildingPoints=len(ids),
                totalPoints=int(inside.sum()), coverage=round(100*coverage, 1),
                strips=checks, stripCount=len(checks), stripRange=round(float(delta), 3),
                gridCells=len(grid), adjacent=NEIGHBOUR, rejected=len(high),
                edgeWidth=round(float(np.max(across[high])), 3), coverageEligible=False)
