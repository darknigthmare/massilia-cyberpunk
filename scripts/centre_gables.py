"""Infer symmetric, straight ridges from complete OSM ways and IGN roof cells.

All fits are in metres. The parent grid enforces class 6, a 75 cm inset,
valid terrain and at least 90% usable cells before testing roof profiles.
"""
import numpy as np
import shapely


def _solve(x, y, z):
    """Fit z = ridge - abs(a*x + b*y + offset) without external orientation."""
    # The principal downward curvature seeds the cross-ridge axis. Only the
    # seed uses a quadratic surface. Estimate the ridge position from high cells.
    terms = np.column_stack((x*x, 2*x*y, y*y, x, y, np.ones(len(z))))
    q, _, rank, _ = np.linalg.lstsq(terms, z, rcond=None)
    if rank < 6:
        return None
    curvature, axes = np.linalg.eigh([[q[0], q[1]], [q[1], q[2]]])
    if curvature[0] >= -.001 or abs(curvature[1]) > -.5 * curvature[0]:
        return None
    across = terms[:, 3:5] @ axes[:, 0]
    high = z >= np.percentile(z, 90)
    positive = across >= np.median(across[high])

    # On a fixed side of the ridge the absolute value is linear. A near-ridge
    # pixel can alternate sides. Require convergence in predicted elevations
    # to within 1 cm, or an unchanged partition, within a bounded iteration count.
    design = np.ones((len(z), 4))
    previous = None
    for _ in range(12):
        if min(positive.sum(), (~positive).sum()) < max(.20 * len(z), 15):
            return None
        design[:, :3] = terms[:, 3:] * np.where(positive, -1, 1)[:, None]
        c, _, rank, _ = np.linalg.lstsq(design, z, rcond=None)
        if rank < 4 or not .10 <= np.hypot(*c[:2]) <= .60:
            return None
        signed = terms[:, 3:] @ c[:3]
        prediction = c[3] - np.abs(signed)
        if (np.array_equal(positive, signed >= 0) or
                (previous is not None and np.max(np.abs(previous - prediction)) < .01)):
            return c
        previous, positive = prediction, signed >= 0
    return None


def fit_gable(footprint, x, y, z, ground, *, errors=None):
    """Return the ridge point, slope vector and validation for one whole roof."""
    if len(z) < 72 or np.ptp(z) < .65 or footprint.interiors:
        return None
    x0, y0 = x.mean(), y.mean()
    u, v = x - x0, y - y0
    c = _solve(u, v, z)
    if c is None:
        return None
    # Canonical sign for reproducibility when an eigensolver flips the axis.
    if c[np.argmax(np.abs(c[:2]))] < 0:
        c[:3] *= -1
    a, b, offset, peak = c
    norm2 = a*a + b*b
    east = round(float(x0 - a*offset/norm2), 3)
    north = round(float(y0 - b*offset/norm2), 3)
    a, b, peak = round(float(a), 5), round(float(b), 5), round(float(peak), 3)
    slope = np.hypot(a, b)
    signed = (x - east)*a + (y - north)*b
    # Samples must support both slopes and the ridge itself.
    if (not .10 <= slope <= .60 or min(signed.max(), -signed.min()) < .45 or
            (np.abs(signed) <= .50*slope).sum() < 6):
        return None
    residual = np.abs(peak - np.abs(signed) - z)
    if residual.max() > .45 or np.percentile(residual, 95) > .15:
        return None

    boundary = shapely.get_coordinates(footprint)
    hull = shapely.MultiPoint(np.column_stack((x, y))).convex_hull
    if shapely.distance(shapely.points(boundary), hull).max() > 2:
        return None
    edges = (boundary[:, 0] - east)*a + (boundary[:, 1] - north)*b
    # Reject split crests over courtyards or notches, and ridges running
    # through an existing vertex. The renderer cuts the same OSM triangles.
    if np.min(np.abs(edges)) < .01*slope or np.count_nonzero(np.diff(edges > 0)) != 2:
        return None
    low = peak - np.abs(edges).max()
    if low < ground + 1.7 or peak > ground + 150 or not .65 <= peak - low <= 5:
        return None

    # Re-estimate the orientation, position and slopes from scratch for each
    # fold. Exclude whole 2 m blocks and check both slopes against unseen data.
    folds = (np.floor(x/2) % 2) + 2*(np.floor(y/2) % 2)
    held = np.empty(len(z))
    flat = np.empty(len(z)) if errors is not None else None
    for fold in range(4):
        mask = folds == fold
        if mask.sum() < 4:
            return None
        trial = _solve(u[~mask], v[~mask], z[~mask])
        if trial is None:
            return None
        if trial[:2] @ c[:2] < 0:
            trial[:3] *= -1
        if (np.linalg.norm(trial[:2] - c[:2]) > .03 or
                abs(trial[2] - offset) > .10 or abs(trial[3] - peak) > .10):
            return None
        pred = trial[3] - np.abs(trial[0]*u[mask] + trial[1]*v[mask] + trial[2])
        held[mask] = np.abs(pred - z[mask])
        if flat is not None:
            # Compare on the same held-out cells. Refit the flat reference
            # on the training set without rounding it to the viewer grid.
            flat[mask] = np.abs(np.median(z[~mask]) - z[mask])
    p95 = np.percentile(held, 95)
    if p95 > .18 or held.max() > .5:
        return None
    if flat is not None:
        errors.extend([len(z), float(flat.sum()), float(held.sum()),
                       float(flat.mean()), float(held.mean())])
    return dict(east=east, north=north, altitude=peak, dx=a, dy=b,
                low=round(float(low), 2), high=round(peak, 2), heldP95=round(float(p95), 3))
