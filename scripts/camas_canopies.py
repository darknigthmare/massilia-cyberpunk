"""Estimate only the four Camas shelter heights for the centre viewer.

The 2021 IGN LiDAR HD returns under the trees are classified as high vegetation
(5), even in the narrow planar clusters. Agreement across strips, the local
control ring and the OSM shelter footprints support a visual interpretation.
They do not identify the material or establish a surveyed roof or eaves height.
Keep both the source classification and the partial spatial coverage visible.
"""
import hashlib

import laspy
import numpy as np
import rasterio
from shapely import MultiPoint, Polygon, contains_xy


# Only this pair of IGN tiles (0894-6247, Lambert-93, IGN69) and the four
# complete OSM footprints at Camas. No spatial search for other candidates.
LAZ_SHA256 = 'f6ff7a3da008d3f77ec7312085fc446893c2f6926ebc1d8d62e131c60ccfa4c5'
MNT_SHA256 = 'f51a095a3f512894464fd306f7e80457f6c560a15a18671185df60e4f2d035cb'
CENTRES = {
    'osm/way/605285332': (894279.99, 6246960.04),
    'osm/way/605285333': (894298.05, 6246961.93),
    'osm/way/605285334': (894296.18, 6246975.48),
    'osm/way/605285335': (894278.12, 6246973.59),
}


def _estimate(key, polygon, xy, z, heights, classes, strips):
    # Examine all echoes in this broad vertical interval, without pruning
    # residuals after the fit. Leave a gap around the OSM outline for offset.
    band = (heights > 1.8) & (heights < 4.2)
    ring = polygon.buffer(2).difference(polygon.buffer(.75))
    control = contains_xy(ring, *xy.T)
    if control.sum() < 300 or np.any(control & band):
        raise ValueError(f'{key}: inconclusive control ring')
    selected = contains_xy(polygon, *xy.T) & band
    if selected.sum() < 50 or not np.all(classes[selected] == 5):
        raise ValueError(f'{key}: insufficient or changed returns')
    ids, counts = np.unique(strips[selected], return_counts=True)
    if ids.tolist() != [42, 60] or min(counts) < 20:
        raise ValueError(f'{key}: insufficient independent strip support')
    medians = [np.median(heights[selected & (strips == i)]) for i in ids]
    delta = abs(medians[0] - medians[1])
    if delta > .05:
        raise ValueError(f'{key}: strip heights disagree')

    points = xy[selected]
    coverage = MultiPoint(points).convex_hull.area / polygon.area
    if coverage < .35:
        raise ValueError(f'{key}: returns too concentrated')
    # Fit absolute elevations. The terrain model is only subtracted to
    # estimate relative heights, never to flatten the candidate plane.
    design = np.column_stack((points - points.mean(axis=0), np.ones(len(points))))
    plane, _, rank, _ = np.linalg.lstsq(design, z[selected], rcond=None)
    p95 = np.percentile(np.abs(z[selected] - design @ plane), 95)
    if rank != 3 or np.linalg.norm(plane[:2]) > .15 or p95 > .10:
        raise ValueError(f'{key}: no coherent shallow plane')
    return {
        'height': round(float(np.median(heights[selected])), 1),
        'points': len(points),
        'classification': 5,
        'strips': len(ids),
        'stripDelta': round(float(delta), 4),
        'planeP95': round(float(p95), 4),
        'coverage': round(float(coverage), 4),
        'controlPoints': int(control.sum()),
    }


def derive_canopies(laz, mnt, footprints):
    """Return all four estimates in metres or reject the entire derivation."""
    for key, centre in CENTRES.items():
        polygon = footprints.get(key)
        if (not isinstance(polygon, Polygon) or not polygon.is_valid or polygon.interiors
                or not 9 < polygon.area < 11
                or np.linalg.norm(np.array(polygon.centroid.coords[0]) - centre) > .02):
            raise ValueError(f'{key}: unexpected Camas footprint')
    for path, expected in ((laz, LAZ_SHA256), (mnt, MNT_SHA256)):
        with path.open('rb') as stream:
            if hashlib.file_digest(stream, 'sha256').hexdigest() != expected:
                raise ValueError(f'{path}: unexpected IGN source')

    bounds = laspy.copc.Bounds(np.array([894265., 6246948.]), np.array([894311., 6246986.]))
    with laspy.CopcReader.open(laz) as reader:
        cloud = reader.query(bounds)
    xy = np.column_stack((cloud.x, cloud.y))
    z = np.asarray(cloud.z)
    with rasterio.open(mnt) as terrain:
        # Native 0.5 m cells, no interpolation across gaps.
        ground = np.ma.vstack(list(terrain.sample(xy, indexes=1, masked=True)))[:, 0]
    if np.ma.is_masked(ground) or not np.all(np.isfinite(ground)):
        raise ValueError('Missing terrain in Camas survey area')
    heights = z - np.asarray(ground)
    return {key: _estimate(key, footprints[key], xy, z, heights, cloud.classification,
                           cloud.point_source_id) for key in CENTRES}
