"""IGN roof evidence for four buildings near rue de Rome.

Run offline after preparing the bundled world:
    python3 scripts/rome_partial.py --cache /tmp/ignlidar

Keep the three partial estimates separate from the independently checked
two-level roof. None of these observations is an eaves measurement.
"""
import argparse
import json
from pathlib import Path

import laspy
import numpy as np
import rasterio
import shapely

import rome_edge
import rome_patch
import rome_step
from centre_eaves import inventory, match, protected_tags
from centre_heights import Building, PBF
from centre_lidar import SOURCES, checked, sha

CELL = 'V52-MC-E02-S05'
TILE = '0893-6247'
# Only the reviewed cadastral ways. Their cell fragments can be much smaller
# than the full PBF footprint, so always fit on inventory()'s native polygons.
PATCH = 'osm/way/69141985'
WAYS = {
    rome_edge.WAY: '2cddd26989f1d939f6a4a425a194f107931bcc9bd2f3566ec7d31f892b2ac3a1',
    'osm/way/69130309': 'a7eb7b6ee80639a9586047bbc7d0556b53d6c3c337af5ee3ddd3b930c07b6df7',
    'osm/way/69141487': 'bd974f113701ef94bbf426cc2b7077ae5bbd14afe23838b5ef8c469404faea14',
    'osm/way/69141985': '1dedc569eb91019fbaf1e981a2388ce98614ae707fbe2645f89c1fafc4b057df',
}
INSET = .75
TOLERANCE = .18


def reviewed_ways(manifest, fragments, native, protected):
    if manifest['source']['sha256'] != PBF:
        raise ValueError('Unexpected OSM source')
    cell = next(t for t in manifest['tiles'] if t['cellId'] == CELL)
    bounds = shapely.box(*cell['boundsL93'])
    ways = {}
    for key, geometry in WAYS.items():
        poly = native.get(key)
        if (key in protected or not fragments.get(key) or poly is None or
                not poly.is_valid or poly.geom_type != 'Polygon' or
                poly.intersection(bounds).area <= 0):
            raise ValueError(f'Protected or missing footprint: {key}')
        for tags in fragments[key]:
            if (tags.get('canonical_id') != key or tags.get('soma:layer') != 'buildings'
                    or tags.get('soma:geometry_sha256') != geometry
                    or tags.get('building') != 'yes' or 'wall' in tags
                    or 'building:levels' in tags or protected_tags(tags)
                    or not Building(key, tags, geometry, area=poly.area).group()):
                raise ValueError(f'Unreviewed building: {key}')
        ways[key] = poly
    return ways


def returns(cache, info, ways, tile=TILE):
    """Each query and its terrain nodes must fit in one pinned IGN tile."""
    laz = checked(cache / (tile + '.copc.laz'), info['lidar'], False)
    dtm = checked(cache / (tile + '.tif'), info['terrain'], False)
    west, north = (int(v)*1000 for v in tile.split('-'))
    bounds = shapely.total_bounds(list(ways.values()))
    with laspy.CopcReader.open(laz) as source:
        h = source.header
        if (h.point_count != info['points'] or h.parse_crs().to_epsg() != 2154 or
                np.any(h.scales != .01) or np.any(h.offsets != 0)):
            raise ValueError('Unexpected IGN point source')
        p = source.query(laspy.copc.Bounds(bounds[:2], bounds[2:]))
    keep = (p.synthetic == 0) & (p.withheld == 0)
    x, y, z = (v[keep].astype(np.float64) / 100 for v in (p.X, p.Y, p.Z))
    with rasterio.open(dtm) as r:
        if (r.shape != (2000, 2000) or r.nodata != -9999 or r.count != 1 or
                r.transform != rasterio.Affine(.5, 0, west-.25, 0, -.5, north+.25)
                or not shapely.box(*r.bounds).contains(shapely.box(*bounds))):
            raise ValueError('Incompatible terrain or out-of-tile footprint')
        ground = r.read(1, masked=True).filled(np.nan)
        i = (north*100 - p.Y[keep] + 25) // 50
        j = (p.X[keep] - west*100 + 25) // 50
    return x, y, z, p.classification[keep], p.point_source_id[keep], ground[i, j]


def dominant_plane(design, z):
    """Deterministic consensus, followed by least squares on inliers only."""
    rng = np.random.default_rng(2026)
    best = 0
    for _ in range(800):
        ids = rng.choice(len(z), 3, replace=False)
        try:
            candidate = np.linalg.solve(design[ids], z[ids])
        except np.linalg.LinAlgError:
            continue
        if np.linalg.norm(candidate[:2]) > .60:
            continue
        size = np.count_nonzero(np.abs(design @ candidate - z) < TOLERANCE)
        if size > best:
            best, coef = size, candidate
    if not best:
        return None
    for _ in range(20):
        mask = np.abs(design @ coef - z) < TOLERANCE
        coef, _, rank, _ = np.linalg.lstsq(design[mask], z[mask], rcond=None)
        if rank != 3 or np.linalg.norm(coef[:2]) > .60:
            return None
        residual = np.abs(design @ coef - z)
        if np.array_equal(mask, residual < TOLERANCE):
            return mask, residual[mask]
    return None


def measure(footprint, x, y, z, classes, strips, ground):
    """Report only the dominant patch. Coverage refers to its clipped hull."""
    core = footprint.buffer(-INSET)
    inside = shapely.contains_xy(core, x, y)
    roof = inside & (classes == 6)
    if (roof.sum() < 300 or np.any(classes[inside] == 2)
            or not np.isfinite(ground[roof]).all() or not np.isfinite(z[roof]).all()):
        return None
    # COPC traversal order is not a source property.
    ids = np.flatnonzero(roof)
    ids = ids[np.lexsort((strips[ids], z[ids], y[ids], x[ids]))]
    design = np.column_stack((x[ids] - footprint.centroid.x,
                              y[ids] - footprint.centroid.y, np.ones(len(ids))))
    fit = dominant_plane(design, z[ids])
    if fit is None:
        return None
    mask, residual = fit
    used = ids[mask]
    if len(used) < 300 or len(used) < .60 * len(ids):
        return None
    bands = []
    for strip in np.unique(strips[used]):
        band = used[strips[used] == strip]
        if len(band) < 80 or strip <= 0:
            return None
        bands.append(dict(id=int(strip), points=len(band), topNGF=round(float(np.median(z[band])), 3)))
    delta = np.ptp([b['topNGF'] for b in bands])
    hull = shapely.MultiPoint(np.column_stack((x[used], y[used]))).convex_hull
    ratio = hull.intersection(core).area / core.area
    lo, top, hi = np.percentile(z[used], [10, 50, 90])
    base = np.median(ground[used])
    if (len(bands) < 3 or delta > .30 or ratio < .50
            or hi - lo > 1 or not 1.7 <= top - base <= 8):
        return None

    def metres(v):
        return round(float(v), 3)

    return dict(height=metres(top - base), topNGF=metres(top), groundNGF=metres(base),
                p10NGF=metres(lo), p90NGF=metres(hi), spread=metres(hi - lo),
                points=len(used), buildingPoints=len(ids), totalPoints=int(inside.sum()),
                coverage=round(float(100 * ratio), 1), stripCount=len(bands),
                strips=bands, stripRange=metres(delta), residualMax=metres(residual.max()),
                coverageEligible=False)


def derive(cache):
    manifest, cells, fragments, native, protected, _ = inventory()
    ways = reviewed_ways(manifest, fragments, native, protected)
    source = json.loads(SOURCES.read_bytes())
    if source['crs'] != 'EPSG:2154' or source['verticalDatum'] != 'NGF-IGN69':
        raise ValueError('Unexpected reference system')
    info = source['tiles'][TILE]
    annex = ways.pop(rome_edge.WAY)
    neighbour = native[rome_edge.NEIGHBOUR]
    # Include the 1.1 m cross-boundary control strip on the adjoining roof.
    southern = returns(cache, source['tiles'][rome_edge.TILE],
                       {rome_edge.WAY: annex.buffer(1.25)}, rome_edge.TILE)
    samples = returns(cache, info, ways)
    row = rome_edge.estimate(annex, neighbour, southern, INSET)
    partial = {rome_edge.WAY: dict(row, geometrySHA256=WAYS[rome_edge.WAY])}
    for key, polygon in ways.items():
        if key == rome_step.WAY:
            continue
        row = measure(polygon, *samples)
        if not row:
            raise ValueError(f'Insufficient partial evidence: {key}')
        if key == PATCH:
            row['patch'] = rome_patch.patch(polygon, samples, dominant_plane, INSET)
        partial[key] = dict(row, geometrySHA256=WAYS[key])
    polygon = ways[rome_step.WAY]
    step, pieces = rome_step.estimate(polygon, samples, INSET)
    boxes = {t['cellId']: shapely.box(*t['boundsL93']) for t in manifest['tiles']
             if t['cellId'] in (CELL, rome_step.NEIGHBOUR)}
    if len(boxes) != 2 or not shapely.union_all(list(boxes.values())).covers(polygon):
        raise ValueError('Courtyard outside the reviewed cells')
    step.update(id=rome_step.WAY, geometrySHA256=WAYS[rome_step.WAY],
                tiles=rome_step.tiled_meshes(polygon, pieces, boxes))
    result = dict(step=step, pbf=PBF, cell=CELL, cellSHA256=cells[CELL], sourceSHA256=sha(SOURCES),
                  tiles={t: {k: source['tiles'][t][k]['sha256'] for k in ('lidar', 'terrain')}
                         for t in (TILE, rome_edge.TILE)},
                  inset=INSET, tolerance=TOLERANCE, partial=partial)
    result['proofSHA256'] = match.digest(result)
    return result


def publish(result, write):
    target = Path(__file__).resolve().parents[1] / 'game/src/v78/rome-partial-data.js'
    source = ('// IGN LiDAR HD + MNT (Licence Ouverte 2.0), © OpenStreetMap contributors (ODbL 1.0).\n'
              'globalThis.__SOMA_ROME_PARTIAL_DATA__=' + match.canonical(result) + ';\n').encode()
    if b'</script' in source.lower() or len(source) > 10000:
        raise ValueError('Invalid partial observation payload')
    if write:
        target.write_bytes(source)
    elif target.read_bytes() != source:
        raise ValueError('Partial observations differ from verified data')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, required=True)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    result = derive(args.cache)
    publish(result, args.write)
    print(len(result['partial']), 'partial observations', result['proofSHA256'])
