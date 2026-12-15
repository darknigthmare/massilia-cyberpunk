"""Infer straight ridges from complete OSM ways and IGN roof cells.

All fits are in metres. The parent grid enforces class 6, a 75 cm inset,
valid terrain and at least 90% usable cells before testing roof profiles.
"""
import numpy as np
import shapely

from centre_planes import refine_profile


def _gradient_axis(x, y, z):
    """Find the cross-ridge direction from neighbouring half-metre cells.

    The two planes share the same gradient along the ridge. Their gradient
    difference is perpendicular to it, even when their pitches differ.
    Use only complete east/north stencils in the current training set.
    """
    cells = 2 * np.column_stack((x - x.min(), y - y.min()))
    if np.max(np.abs(cells - np.rint(cells))) > 1.e-6:
        return None
    east, north = np.rint(cells).astype(np.int64).T
    # A guard column prevents the east neighbour from wrapping to a new row.
    width = east.max() + 2
    index = east + width*north
    order = np.argsort(index)
    keys = index[order]
    if np.any(np.diff(keys) == 0):
        return None
    neighbours = keys[:, None] + [1, width]
    positions = np.searchsorted(keys, neighbours)
    present = np.all(positions < len(keys), axis=1)
    present[present] &= np.all(keys[positions[present]] == neighbours[present], axis=1)
    if present.sum() < max(20, .20*len(z)):
        return None
    levels = z[order]
    gradients = 2 * (levels[positions[present]] - levels[present, None])
    variance, axes = np.linalg.eigh(np.cov(gradients.T))
    if variance[1] < .005 or variance[0] > .40*variance[1]:
        return None
    return axes[:, 1]


def _solve(x, y, z):
    """Fit z = ridge - abs(a*x + b*y + offset) without external orientation."""
    # The principal downward curvature seeds the cross-ridge axis. Only the
    # seed uses a quadratic surface. Estimate the ridge position from high cells.
    terms = np.column_stack((x*x, 2*x*y, y*y, x, y, np.ones(len(z))))
    q, _, rank, _ = np.linalg.lstsq(terms, z, rcond=None)
    if rank < 6:
        return None
    curvature, axes = np.linalg.eigh([[q[0], q[1]], [q[1], q[2]]])
    if curvature[0] < -.001 and abs(curvature[1]) <= -.5 * curvature[0]:
        result = _from_axis(terms, z, axes[:, 0])
        if result is not None:
            return result
    # A narrow footprint or a missing group of blocks can distort quadratic
    # curvature. Retry the same solver and quality checks with a local seed.
    axis = _gradient_axis(x, y, z)
    return None if axis is None else _from_axis(terms, z, axis)


def _from_axis(terms, z, axis):
    across = terms[:, 3:5] @ axis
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


def _tilted(x, y, z):
    """Fit two independent planes, using their intersection as the ridge.

    z = h + tx*x + ty*y - abs(a*x + b*y + offset). The mean gradient
    (tx, ty) can represent different pitches and a slight fall along the
    crest. Its zero value recovers the primary horizontal symmetric model.
    """
    seed = _solve(x, y, z)
    if seed is None:
        return None
    coords = np.column_stack((x, y, np.ones(len(z))))
    positive = coords @ seed[:3] >= 0
    design = np.ones((len(z), 6))
    design[:, 4:] = coords[:, :2]
    previous = None
    for _ in range(12):
        if min(positive.sum(), (~positive).sum()) < max(.20 * len(z), 15):
            return None
        design[:, :3] = coords * np.where(positive, -1, 1)[:, None]
        c, _, rank, _ = np.linalg.lstsq(design, z, rcond=None)
        if rank < 6 or any(not .10 <= np.linalg.norm(c[4:] + s*c[:2]) <= .60 for s in (-1, 1)):
            return None
        signed = coords @ c[:3]
        prediction = design[:, 3:] @ c[3:] - np.abs(signed)
        if (np.array_equal(positive, signed >= 0) or
                (previous is not None and np.max(np.abs(previous - prediction)) < .01)):
            return c
        previous, positive = prediction, signed >= 0
    return None


def fit_gable(footprint, x, y, z, ground, *, errors=None):
    """Prefer the original symmetric model. Retry only rejected candidates."""
    if len(z) < 72 or np.ptp(z) < .65 or footprint.interiors:
        return None
    for weighted in (False, True):
        for solver in (_solve, _tilted):
            result = _fit(footprint, x, y, z, ground, solver, errors, weighted)
            if result is not None:
                return result
    return None


def _fit(footprint, x, y, z, ground, solver, errors, weighted):
    tilted = solver is _tilted

    def solve(x, y, z):
        seed = solver(x, y, z)
        if weighted and seed is not None:
            return refine_profile(np.column_stack((x, y, np.ones(len(z)))), z, seed)
        return seed

    x0, y0 = x.mean(), y.mean()
    u, v = x - x0, y - y0
    c = solve(u, v, z)
    if c is None:
        return None
    # Canonical sign for reproducibility when an eigensolver flips the axis.
    if c[np.argmax(np.abs(c[:2]))] < 0:
        c[:3] *= -1
    a, b, offset, peak = c[:4]
    norm2 = a*a + b*b
    east = round(float(x0 - a*offset/norm2), 3)
    north = round(float(y0 - b*offset/norm2), 3)
    tx, ty = 0., 0.
    if tilted:
        peak += c[4]*(east - x0) + c[5]*(north - y0)
        tx, ty = round(float(c[4]), 5), round(float(c[5]), 5)
    a, b, peak = round(float(a), 5), round(float(b), 5), round(float(peak), 3)
    slope = np.hypot(a, b)
    signed = (x - east)*a + (y - north)*b
    # Samples must support both slopes and the ridge itself.
    if (not .10 <= slope <= .60 or min(signed.max(), -signed.min()) < .45 or
            (np.abs(signed) <= .50*slope).sum() < 6):
        return None
    if tilted:
        # Both pitches must still fall away from the ridge. Bound the
        # imbalance to 35% of the mean cross-slope, and ridge grade to 4%.
        if (abs(a*tx + b*ty) > .35*slope**2 or abs(a*ty - b*tx) > .04*slope or
                any(not .10 <= np.hypot(tx + s*a, ty + s*b) <= .60 for s in (-1, 1))):
            return None
    residual = np.abs(peak + tx*(x - east) + ty*(y - north) - np.abs(signed) - z)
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
    low, high = peak - np.abs(edges).max(), peak
    if tilted:
        # Extrema of a piecewise linear roof occur at original polygon
        # vertices or at the two new vertices where the ridge meets a wall.
        i = np.flatnonzero(np.diff(edges > 0))
        fraction = edges[i] / (edges[i] - edges[i + 1])
        ends = boundary[i] + (boundary[i + 1] - boundary[i]) * fraction[:, None]
        wall = peak + tx*(boundary[:, 0] - east) + ty*(boundary[:, 1] - north) - np.abs(edges)
        crest = peak + tx*(ends[:, 0] - east) + ty*(ends[:, 1] - north)
        low, high = min(wall.min(), crest.min()), max(wall.max(), crest.max())
    if low < ground + 1.7 or high > ground + 150 or not .65 <= high - low <= 5:
        return None

    # Re-estimate the orientation, position and slopes from scratch for each
    # fold. Exclude whole 2 m blocks and check both slopes against unseen data.
    folds = (np.floor(x/2) % 2) + 2*(np.floor(y/2) % 2)
    held = np.empty(len(z))
    flat = np.empty(len(z)) if errors is not None else None
    # The tilted model's intercept refers to the local origin, not the crest.
    reference_height = c[3] if tilted else peak
    for fold in range(4):
        mask = folds == fold
        if mask.sum() < 4:
            return None
        trial = solve(u[~mask], v[~mask], z[~mask])
        if trial is None:
            return None
        if trial[:2] @ c[:2] < 0:
            trial[:3] *= -1
        if (np.linalg.norm(trial[:2] - c[:2]) > .03 or
                abs(trial[2] - offset) > .10 or abs(trial[3] - reference_height) > .10):
            return None
        pred = trial[3] - np.abs(trial[0]*u[mask] + trial[1]*v[mask] + trial[2])
        if tilted:
            delta = trial - c
            if any(np.linalg.norm(delta[4:] + s*delta[:2]) > .03 for s in (-1, 1)):
                return None
            pred += trial[4]*u[mask] + trial[5]*v[mask]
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
    result = dict(east=east, north=north, altitude=peak, dx=a, dy=b,
                  low=round(float(low), 2), high=round(float(high), 2), heldP95=round(float(p95), 3))
    if tilted:
        result.update(tiltX=tx, tiltY=ty)
    return result
