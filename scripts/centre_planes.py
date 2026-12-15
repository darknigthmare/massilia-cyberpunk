"""Conservative single-plane fits to classified IGN building returns."""
import numpy as np
import shapely


def fit_plane(footprint, x, y, z, ground):
    """Fit in local metres. Test out of sample on four spatial groups.

    Only the plan is derived here. The renderer lifts original OSM triangles
    and wall endpoints with the same function, including across tile seams.
    """
    if len(z) < 48 or np.ptp(z) < .45:
        return None
    x0, y0 = round(float(x.mean()), 2), round(float(y.mean()), 2)
    design = np.column_stack((x - x0, y - y0, np.ones(len(z))))
    coefficients, _, rank, _ = np.linalg.lstsq(design, z, rcond=None)
    if rank != 3 or not .10 <= np.linalg.norm(coefficients[:2]) <= .60:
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
        trial, _, rank, _ = np.linalg.lstsq(design[~mask], z[~mask], rcond=None)
        if rank != 3 or np.linalg.norm(trial[:2] - coefficients[:2]) > .03:
            return None
        held[mask] = np.abs(design[mask] @ trial - z[mask])
    p95 = float(np.percentile(held, 95))
    if p95 > .18 or held.max() > .5:
        return None
    return dict(east=x0, north=y0, altitude=centre, dx=a, dy=b,
                low=round(float(edges.min()), 2), high=round(float(edges.max()), 2),
                heldP95=round(p95, 3))
