"""Estimate roof heights and slopes from IGN HD returns inside complete OSM ways.

Optional, offline. A classified return is evidence of a surface, not an eaves
measurement. Do not alter OSM footprints or the v69 terrain and height proofs.
"""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
from urllib.request import urlopen

import laspy
import numpy as np
import rasterio
import shapely

from centre_heights import GAME, PBF, TARGET
from centre_planes import fit_plane
from centre_gables import fit_gable

SOURCES = Path(__file__).with_name('centre_lidar_sources.json')
OUTPUT = GAME / 'src/v78/centre-lidar-data.js'
ORIGIN = (891000, 6249000)
SIDE = 8000  # 4 km at 50 cm, pixel centres coincide with the IGN DTM nodes
TILES = {f'{x:04}-{y}' for x in range(891, 895) for y in range(6246, 6250)}


def sha(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def checked(path, ref, download):
    if download and not path.exists():
        if not ref['url'].startswith('https://data.geopf.fr/'):
            raise ValueError('Unexpected data host')
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(path.suffix + '.part')
        with urlopen(ref['url'], timeout=180) as src, tmp.open('wb') as out:
            shutil.copyfileobj(src, out)
        if sha(tmp) != ref['sha256']:
            raise ValueError(f'IGN delivery changed: {path}')
        tmp.replace(path)
    elif sha(path) != ref['sha256']:
        raise ValueError(f'Invalid source: {path}')
    return path


class Grid:
    def __init__(self):
        self.ground = np.full((SIDE, SIDE), np.nan, np.float32)
        self.count = np.zeros((SIDE, SIDE), np.uint32)
        self.total = np.zeros((SIDE, SIDE), np.int64)
        self.low = np.full((SIDE, SIDE), 2**31 - 1, np.int32)
        self.high = np.full((SIDE, SIDE), -2**31, np.int32)

    def load(self, tile, laz, dtm, annexes=None):
        x, y = (int(k) * 1000 for k in tile.split('-'))
        row, col = 2 * (ORIGIN[1] - y), 2 * (x - ORIGIN[0])
        with rasterio.open(dtm) as r:
            if (r.shape != (2000, 2000) or r.count != 1 or r.nodata != -9999 or
                    r.transform != rasterio.Affine(.5, 0, x - .25, 0, -.5, y + .25) or
                    not (r.crs.to_epsg() == 2154 or r.crs.to_wkt().startswith('PROJCS["EPSG:2154",'))):
                raise ValueError(f'Unexpected IGN DTM: {dtm}')
            self.ground[row:row+2000, col:col+2000] = r.read(1, masked=True).filled(np.nan)
        with laspy.open(laz) as src:
            h = src.header
            if (h.parse_crs().to_epsg() != 2154 or np.any(h.scales != .01) or
                    np.any(h.offsets != 0) or h.mins[0] < x or h.maxs[0] > x+1000 or
                    h.mins[1] < y-1000 or h.maxs[1] > y):
                raise ValueError(f'Unexpected LiDAR coordinates: {laz}')
            seen = 0
            for p in src.chunk_iterator(1_000_000):
                seen += len(p)
                if annexes is not None:
                    annexes.add(p)
                roof = (p.classification == 6) & (p.withheld == 0) & (p.synthetic == 0)
                self.add(p.X[roof], p.Y[roof], p.Z[roof])
            if seen != h.point_count:
                raise ValueError(f'Incomplete LAZ: {laz}')
            return seen

    def add(self, x, y, z):
        # Integer centimetres avoid rounding a point into different pixels
        # depending on its original tile. Accumulate across tile boundaries.
        i = (ORIGIN[1]*100 - y + 25) // 50
        j = (x - ORIGIN[0]*100 + 25) // 50
        inside = (i >= 0) & (i < SIDE) & (j >= 0) & (j < SIDE)
        indices = (i[inside], j[inside])
        z = z[inside]
        np.add.at(self.count, indices, 1)
        np.add.at(self.total, indices, z)
        np.minimum.at(self.low, indices, z)
        np.maximum.at(self.high, indices, z)

    def measure(self, footprint, *, profiles=None, gables=None, key=None, gable_errors=None):
        # Even the furthest corner of a 50 cm pixel stays >39 cm inside.
        interior = footprint.buffer(-.75)
        if interior.is_empty:
            return None
        w, s, e, n = interior.bounds
        rows = np.arange(np.ceil(2*(ORIGIN[1]-n)), np.floor(2*(ORIGIN[1]-s))+1, dtype=int)
        cols = np.arange(np.ceil(2*(w-ORIGIN[0])), np.floor(2*(e-ORIGIN[0]))+1, dtype=int)
        if (not rows.size or not cols.size or rows[0] < 0 or cols[0] < 0 or
                rows[-1] >= SIDE or cols[-1] >= SIDE):
            return None
        mask = shapely.contains_xy(interior, ORIGIN[0]+cols/2, ORIGIN[1]-rows[:, None]/2)
        i, j = mask.nonzero()
        nodes = (rows[i], cols[j])
        counts = self.count[nodes]
        terrain = self.ground[nodes]
        # Discard single hits, NoData and vertical returns on parapets/walls.
        valid = ((counts >= 2) & np.isfinite(terrain) &
                 (self.high[nodes].astype(np.int64) - self.low[nodes] <= 150))
        used = int(valid.sum())
        if used < 12 or used < .7 * len(i):
            return None
        # Avoid overweighting seams, dense flight strips and broad overlaps.
        levels = self.total[nodes][valid] / counts[valid] / 100
        ground = np.median(terrain[valid].astype(np.float64))
        lo, top, hi = np.percentile(levels, [10, 50, 90])
        height = top - ground
        if not 2 <= height <= 150 or hi - lo > min(7, max(2.5, .35 * height)):
            return None
        if profiles is not None and key and used >= .9 * len(i):
            x = ORIGIN[0] + nodes[1][valid]/2
            y = ORIGIN[1] - nodes[0][valid]/2
            plane = fit_plane(footprint, x, y, levels, round(ground * 10)/10)
            if plane:
                profiles[key] = plane
            elif gables is not None:
                errors = [] if gable_errors is not None else None
                gable = fit_gable(footprint, x, y, levels, round(ground * 10)/10, errors=errors)
                if gable:
                    gables[key] = gable
                    if gable_errors is not None:
                        gable_errors[key] = errors
        return [round(top * 10), round(ground * 10), int(counts[valid].sum()),
                used, len(i), round((hi-lo) * 10)]


class AnnexPoints:
    """Index raw returns near small footprints without retaining the full cloud.

    The one-metre mask only accelerates candidate selection. Final membership
    uses each unrounded XY position and the complete inset OSM polygon.
    """
    def __init__(self, ways):
        self.mask = np.zeros((SIDE//2, SIDE//2), dtype=bool)
        self.chunks = []
        for geom in ways.values():
            w, s, e, n = geom.bounds
            i, j = int(ORIGIN[1]-n), int(w-ORIGIN[0])
            self.mask[max(0,i):int(ORIGIN[1]-s)+1, max(0,j):int(e-ORIGIN[0])+1] = True

    def add(self, points):
        i = (ORIGIN[1]*100 - points.Y) // 100
        j = (points.X - ORIGIN[0]*100) // 100
        size = len(self.mask)
        valid = ((i >= 0) & (i < size) & (j >= 0) & (j < size) &
                 (points.withheld == 0) & (points.synthetic == 0))
        selected, = np.where(valid)
        selected = selected[self.mask[i[selected], j[selected]]]
        if len(selected):
            self.chunks.append(np.column_stack((
                points.X[selected], points.Y[selected], points.Z[selected],
                points.classification[selected], points.point_source_id[selected])))

    def measure(self, ways, ground):
        if not self.chunks:
            return {}
        samples = np.vstack(self.chunks)
        x, y, z, classes, strips = samples[np.argsort(samples[:, 0])].T
        # Read the shared DTM only once all adjacent tiles have been loaded.
        i = (ORIGIN[1]*100 - y + 25) // 50
        j = (x - ORIGIN[0]*100 + 25) // 50
        inside = (i >= 0) & (i < SIDE) & (j >= 0) & (j < SIDE)
        terrain = np.full(len(i), np.nan)
        terrain[inside] = ground[i[inside], j[inside]]
        return small_roofs(ways, x/100, y/100, z/100, classes, strips, terrain)


def small_roofs(ways, x, y, z, classes, strips, ground):
    """Assess small roofs using direct points sorted by easting."""
    derived = {}
    for key, footprint in ways.items():
        core = footprint.buffer(-.2)
        if core.is_empty:
            continue
        w, s, e, n = core.bounds
        idx = np.arange(np.searchsorted(x, w), np.searchsorted(x, e, side='right'))
        idx = idx[(y[idx] >= s) & (y[idx] <= n)]
        idx = idx[shapely.contains_xy(core, x[idx], y[idx])]
        roof = idx[classes[idx] == 6]
        if len(roof) < 20 or len(roof) < .7 * len(idx) or not np.isfinite(ground[roof]).all():
            continue
        hull = shapely.MultiPoint(np.column_stack((x[roof], y[roof]))).convex_hull
        coverage = hull.intersection(core).area / core.area
        ids, counts = np.unique(strips[roof], return_counts=True)
        supporting = [np.median(z[roof[strips[roof] == i]]) for i in ids[counts >= 5]]
        lo, top, hi = np.percentile(z[roof], [10, 50, 90])
        base = np.median(ground[roof])
        if (coverage >= .55 and len(supporting) >= 2 and np.ptp(supporting) <= .3 and
                hi-lo <= .8 and 1.7 <= top-base <= 8):
            derived[key] = [round(top*10), round(base*10), len(roof), round(coverage*100),
                            len(supporting), round((hi-lo)*10)]
    return derived


def load_grid(cache, download, annexes):
    sources = json.loads(SOURCES.read_bytes())['tiles']
    if set(sources) != TILES:
        raise ValueError('Incomplete centre tile set')
    grid, paths = Grid(), {}
    for i, (tile, info) in enumerate(sources.items(), 1):
        laz = checked(cache / (tile + '.copc.laz'), info['lidar'], download)
        dtm = checked(cache / (tile + '.tif'), info['terrain'], download)
        paths[tile] = (laz, dtm)
        if grid.load(tile, laz, dtm, annexes) != info['points']:
            raise ValueError(f'Point count changed: {tile}')
        print(f'{i}/{len(TILES)} {tile}', flush=True)
    return grid, paths


def eligible(tags):
    """Restrict LiDAR to simple buildings after the common priority filter."""
    if tags.get('building') not in {
        'yes', 'apartments', 'convent', 'house', 'residential', 'office',
        'school', 'university', 'hotel', 'retail', 'garage', 'garages',
        'commercial', 'service', 'industrial', 'detached', 'kiosk', 'shed',
    }:
        return False
    if any(k in tags for k in ('amenity', 'power', 'heritage', 'historic', 'man_made', 'tourism')):
        return False
    if 'wall' in tags:
        return (tags['building'] == 'yes' and tags['wall'] == 'no' and
                'building:levels' not in tags)
    return 'building:levels' not in tags or str(tags['building:levels']) in tuple('123456789')


def derive(cache, download, wfs_cache, *, gable_errors=None):
    from camas_canopies import derive_canopies
    from camas_volumes import derive_volumes
    from camas_wings import WAY as wing_id, derive_wings
    from centre_eaves import OUTPUT as eaves_file, inventory, match

    manifest, cells, fragments, native, protected, occupied = inventory()
    eaves = json.loads(eaves_file.read_text().split('=', 1)[1].removesuffix(';\n'))
    proof = eaves.pop('proofSHA256')
    if proof != match.digest(eaves) or eaves['pbf'] != PBF or eaves['cells'] != cells:
        raise ValueError('Invalid eaves dataset')
    occupied.update(row[2] for row in eaves['eaves'].values())
    ways = {k: v for k, v in native.items() if k not in protected and k not in eaves['eaves']}
    target = next(t for t in manifest['tiles'] if t['cellId'] == TARGET)
    bounds = shapely.box(*target['boundsL93'])
    camas = {k for k, v in ways.items() if bounds.intersection(v).area > 0}
    volumes = derive_volumes(wfs_cache, ways['osm/way/68983397'])
    if any(part['ignId'] in occupied for part in volumes['parts']):
        raise ValueError('Building volume already matched elsewhere')
    volumes['geometrySHA256'] = fragments[volumes['id']][0]['soma:geometry_sha256']
    candidates = {k: v for k, v in ways.items() if k != volumes['id'] and eligible(fragments[k][0])}
    small = {k: v for k, v in candidates.items()
             if v.area < 25 and 'building:levels' not in fragments[k][0]}
    points = AnnexPoints(small)
    grid, paths = load_grid(cache, download, points)
    shelters = derive_canopies(*paths['0894-6247'], ways)
    roofs, profiles, gables = {}, {}, {}
    for key, geom in candidates.items():
        p = fragments[key][0]
        row = grid.measure(geom, profiles=profiles, gables=gables, key=key, gable_errors=gable_errors)
        levels = int(p.get('building:levels', 0))
        # Reject a low annex, a taller neighbour or old data inconsistent
        # with the declared storey count. OSM explicit heights are excluded.
        if row and (not levels or 2.1 * levels <= (row[0]-row[1])/10 <= 5 * levels + 3):
            roofs[key] = row
    if wing_id not in candidates or wing_id in roofs or len(fragments[wing_id]) != 1:
        raise ValueError('Unexpected coverage for Camas wings')
    wings = derive_wings(grid, candidates[wing_id], fragments[wing_id][0])
    profiles = {k: v for k, v in profiles.items() if k in roofs}
    gables = {k: v for k, v in gables.items() if k in roofs}
    annexes = points.measure({k: v for k, v in small.items() if k not in roofs}, grid.ground)
    for name, group in [('roofs', roofs), ('annexes', annexes), ('profiles', profiles),
                        ('gables', gables), ('shelters', shelters)]:
        print(name, len(group), 'Camas', len(camas.intersection(group)))
    return {'pbf': PBF, 'sourcesSHA256': sha(SOURCES), 'eavesProof': proof,
            'roofs': roofs, 'annexes': annexes, 'profiles': profiles, 'gables': gables,
            'shelters': shelters, 'volumes': volumes, 'wings': wings}


def publish(data, write):
    encoded = ('// IGN LiDAR HD + MNT + BD TOPO (Licence Ouverte 2.0). '
               '© OpenStreetMap contributors (ODbL 1.0). See scripts/centre_lidar.py.\n'
               'globalThis.__SOMA_CENTRE_LIDAR_DATA__=' +
               json.dumps(data, sort_keys=True, separators=(',', ':'), allow_nan=False) + ';\n').encode()
    if len(encoded) > 1_800_000 or b'</script' in encoded.lower():
        raise ValueError('Invalid viewer payload')
    if write:
        OUTPUT.write_bytes(encoded)
    elif encoded != OUTPUT.read_bytes():
        raise ValueError('Viewer data differs from verified derivation')


def export_gable_errors(path, gables, errors):
    """Save cell counts, absolute error sums and means in metres (flat then gable).

    Restrict the comparison to profiles surviving the final storey check.
    The same folds were used in selection, so this measures internal fit only.
    """
    rows = {k: errors[k] for k in sorted(gables)}
    count = sum(row[0] for row in rows.values())
    if not count:
        raise ValueError('No gables for error comparison')
    flat = sum(row[1] for row in rows.values()) / count
    gable = sum(row[2] for row in rows.values()) / count
    with path.open('x', encoding='utf-8') as stream:
        json.dump(rows, stream, indent=2, allow_nan=False)
    print(f'Contrôle interne sur {len(rows)} toits retenus, {count} mailles. '
          f'Écart absolu moyen par maille, médiane plane {flat:.6f} m, deux pans {gable:.6f} m.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', required=True, type=Path, help='Directory for the 32 IGN source files')
    parser.add_argument('--wfs-cache', required=True, type=Path, help='WFS pages from centre_eaves.py')
    parser.add_argument('--download', action='store_true', help='Download missing LiDAR and DTM files')
    parser.add_argument('--write', action='store_true', help='Publish the derived table')
    parser.add_argument('--gable-errors', type=Path, help='New JSON file for held-out errors by selected roof')
    args = parser.parse_args()
    if args.gable_errors and args.gable_errors.exists():
        parser.error('--gable-errors requires a new file')
    errors = {} if args.gable_errors else None
    data = derive(args.cache, args.download, args.wfs_cache, gable_errors=errors)
    publish(data, args.write)
    if args.gable_errors:
        export_gable_errors(args.gable_errors, data['gables'], errors)


if __name__ == '__main__':
    main()
