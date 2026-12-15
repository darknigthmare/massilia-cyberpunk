"""Delineate one inclined patch of the reviewed 69141985 courtyard.

A partial observation must already pass rome_partial.measure. The unobserved
side is excluded from all claims about roof coverage and model accuracy.
"""
import numpy as np
import shapely
from shapely.ops import split


def _fit(design, z, classes, dominant_plane):
    # Only classified building returns can support the inclined surface.
    roof = classes == 6
    result = dominant_plane(design[roof], z[roof])
    if result is None:
        raise ValueError('No dominant plane')
    mask, _ = result
    plane, _, rank, _ = np.linalg.lstsq(design[roof][mask], z[roof][mask], rcond=None)
    slope = np.linalg.norm(plane[:2])
    if rank != 3 or not .10 <= slope <= .60:
        raise ValueError('No stable inclined surface')
    normal = plane[:2] / slope
    positive = np.zeros(len(z), dtype=bool)
    positive[roof] = mask
    # Infer an edge across the slope. All other returns count against
    # extending the patch. Clip penalties to limit isolated obstructions.
    proj = design[:, :2] @ normal
    cuts = np.arange(np.floor(100*proj.min()), np.ceil(100*proj.max()) + 1) / 100
    margin = np.where(positive[:, None], proj[:, None] - cuts, cuts - proj[:, None])
    score = np.clip(.15 - margin, 0, .40).mean(axis=0)
    return plane, normal, float(np.median(cuts[score == score.min()]))


def patch(poly, samples, dominant_plane, inset):
    """Refit plane and boundary without each entire flight strip in turn."""
    x, y, z, classes, strips, ground = samples
    core = poly.buffer(-inset)
    if poly.interiors or core.is_empty or core.geom_type != 'Polygon':
        raise ValueError('Invalid courtyard outline')
    ids = np.flatnonzero(shapely.contains_xy(core, x, y))
    ids = ids[np.lexsort((strips[ids], z[ids], y[ids], x[ids]))]
    points = np.column_stack((x[ids], y[ids]))
    origin = np.array(poly.centroid.coords[0])
    design = np.column_stack((points - origin, np.ones(len(ids))))
    z, classes, strips = z[ids], classes[ids], strips[ids]
    bands = np.unique(strips)
    if (not 300 <= len(ids) <= 2000 or (classes == 6).sum() < 300 or
            np.any(classes == 2) or len(bands) < 3 or bands.min() <= 0 or
            not np.isfinite(ground[ids]).all() or not np.isfinite(z).all()):
        raise ValueError('Incomplete courtyard evidence')
    plane, normal, offset = _fit(design, z, classes, dominant_plane)
    side = design[:, :2] @ normal > offset
    main = side & (classes == 6)
    if (main.sum() < 300 or main.sum() < .90*side.sum() or
            np.max(np.abs(z[main] - design[main] @ plane)) > .30):
        raise ValueError('Uncertain extent of inclined patch')

    results = []
    for band in bands:
        test = strips == band
        if (test & main).sum() < 80:
            raise ValueError('Insufficient support in flight strip')
        trial, axis, cut = _fit(design[~test], z[~test], classes[~test], dominant_plane)
        # Do not filter held returns by classification or residual. Restrict
        # their extent using only the line estimated from the training strips.
        held = test & (design[:, :2] @ axis > cut)
        if (held & (classes == 6)).sum() < 80:
            raise ValueError('Insufficient held-out building returns')
        errors = np.abs(z[held] - design[held] @ trial)
        p95 = np.percentile(errors, 95)
        if (abs(cut-offset) > .25 or np.linalg.norm(axis-normal) > .06 or
                np.linalg.norm(trial[:2]-plane[:2]) > .03 or
                np.mean(errors <= .30) < .90 or p95 > .18):
            raise ValueError('Unstable patch in held-out strip')
        results.append(dict(id=int(band), points=int(held.sum()), within30=int((errors <= .30).sum()),
                            p95=round(float(p95), 4), offset=round(cut, 4)))

    point = origin + normal*offset
    along = np.array([normal[1], -normal[0]])
    boundary = shapely.LineString([point - 20*along, point + 20*along])

    def upper(geom):
        parts = split(geom, boundary).geoms
        if len(parts) != 2:
            raise ValueError('Invalid patch intersection')
        return max(parts, key=lambda a: np.array(a.centroid.coords[0]) @ normal)

    part = upper(core)
    coverage = shapely.MultiPoint(points[main]).convex_hull.intersection(part).area / part.area
    if coverage < .85:
        raise ValueError('Insufficient coverage of inclined patch')
    dx, dy, altitude = (round(float(v), 8) for v in plane)
    return dict(centre=origin.tolist(), dx=dx, dy=dy, altitude=altitude, offset=round(offset, 4),
                totalPoints=int(side.sum()), points=int(main.sum()), coverage=round(coverage*100, 2),
                bands=results, area=round(upper(poly).area, 3), coverageEligible=False)
