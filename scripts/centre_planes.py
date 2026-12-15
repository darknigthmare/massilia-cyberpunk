"""Conservative single-plane fits to classified IGN building returns."""
import numpy as np
import shapely


def refine_profile(coords, z, c):
    """Refine a plane or ridge on its training samples only.

    Give errors beyond 10 cm proportionally more weight, so a small area
    with systematic error can correct the fit. Never remove returns. The
    caller applies the original unweighted tests to every candidate.
    """
    ridge = len(c) > 3
    design = coords if not ridge else np.ones((len(z), len(c)))
    if len(c) == 6:
        design[:, 4:] = coords[:, :2]
    for _ in range(12):
        if ridge:
            positive = coords @ c[:3] >= 0
            if min(positive.sum(), (~positive).sum()) < max(.20 * len(z), 15):
                return None
            design[:, :3] = coords * np.where(positive, -1, 1)[:, None]
        error = np.abs(design @ c - z)
        if error.max() > .90:
            return None
        root = np.sqrt(np.maximum(1., error/.10))
        trial, _, rank, _ = np.linalg.lstsq(design*root[:, None], z*root, rcond=None)
        if rank != len(c):
            return None
        tilt = trial[4:] if len(c) == 6 else 0.
        if any(not .10 <= np.linalg.norm(tilt + s*trial[:2]) <= .60 for s in (-1, 1)):
            return None
        if np.abs(design @ (trial-c)).max() < .001:
            return trial
        # Damp changes in weights and in assignment near a ridge.
        c = (c+trial)/2
    return None


def _solve(design, z, weighted):
    c, _, rank, _ = np.linalg.lstsq(design, z, rcond=None)
    if rank != 3:
        return None
    return refine_profile(design, z, c) if weighted else c


def fit_plane(footprint, x, y, z, ground):
    """Fit in local metres. Test out of sample on four spatial groups.

    Only the plan is derived here. The renderer lifts original OSM triangles
    and wall endpoints with the same function, including across tile seams.
    """
    if len(z) < 48 or np.ptp(z) < .45:
        return None
    x0, y0 = round(float(x.mean()), 2), round(float(y.mean()), 2)
    design = np.column_stack((x - x0, y - y0, np.ones(len(z))))
    for weighted in (False, True):
        result = _fit(footprint, x, y, z, ground, x0, y0, design, weighted)
        if result is not None:
            return result
    return None


def _fit(footprint, x, y, z, ground, x0, y0, design, weighted):
    coefficients = _solve(design, z, weighted)
    if coefficients is None or not .10 <= np.linalg.norm(coefficients[:2]) <= .60:
        return None
    a, b, centre = (
        round(float(coefficients[0]), 5), round(float(coefficients[1]), 5),
        round(float(coefficients[2]), 3))
    residual = np.abs(design @ [a, b, centre] - z)
    if residual.max() > .45 or np.percentile(residual, 95) > .15:
        return None
    # An otherwise coherent roof over a single wing cannot be extended
    # over a courtyard building with unobserved extremities.
    boundary = shapely.get_coordinates(footprint)
    hull = shapely.MultiPoint(np.column_stack((x, y))).convex_hull
    if shapely.distance(shapely.points(boundary), hull).max() > 2:
        return None
    edges = centre + (boundary[:, 0] - x0)*a + (boundary[:, 1] - y0)*b
    if edges.min() < ground + 1.7 or edges.max() > ground + 150 or not .65 <= np.ptp(edges) <= 5:
        return None

    # Hold out 2 m blocks, never isolated points from the fitted pixel.
    folds = (np.floor(x/2) % 2) + 2*(np.floor(y/2) % 2)
    held = np.zeros(len(z))
    for fold in range(4):
        mask = folds == fold
        if mask.sum() < 4:
            return None
        trial = _solve(design[~mask], z[~mask], weighted)
        if trial is None or np.linalg.norm(trial[:2] - coefficients[:2]) > .03:
            return None
        held[mask] = np.abs(design[mask] @ trial - z[mask])
    p95 = float(np.percentile(held, 95))
    if p95 > .18 or held.max() > .5:
        return None
    return dict(east=x0, north=y0, altitude=centre, dx=a, dy=b,
                low=round(float(edges.min()), 2), high=round(float(edges.max()), 2),
                heldP95=round(p95, 3))
