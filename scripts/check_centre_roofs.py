"""Compare every newly sourced volume to its complete, original OSM way.

Run after preparing the viewer. The native renderer streams actual top faces,
including neighbouring fragments and the multi-volume Camas buildings.
"""
from collections import defaultdict
import hashlib
import json
import subprocess
import sys

import osmium
from pyproj import Transformer
from shapely.geometry import Polygon
from shapely.ops import unary_union

from centre_heights import GAME, PBF


class Audit(osmium.SimpleHandler):
    def __init__(self, roofs):
        super().__init__()
        self.roofs = roofs
        self.project = Transformer.from_crs(4326, 2154, always_xy=True).transform
        self.min_iou = 1
        self.max_error = 0
        self.total_area = 0
        self.checked = 0

    def way(self, way):
        key = f'osm/way/{way.id}'
        faces = self.roofs.pop(key, None)
        if not faces:
            return
        original = Polygon([self.project(n.lon, n.lat) for n in way.nodes])
        polygons = [Polygon(triangle) for triangle in faces]
        merged = unary_union(polygons)
        if not way.is_closed() or not original.is_valid or merged.is_empty or not merged.is_valid:
            raise ValueError(f'Invalid geometry: {key}')
        overlap = original.intersection(merged).area / original.union(merged).area
        gap = original.boundary.hausdorff_distance(merged.boundary)
        duplicates = abs(sum(p.area for p in polygons) - merged.area)
        if not (overlap >= .999 and gap <= .001 and duplicates <= .001):
            raise ValueError(f'{key}: IoU={overlap}, boundary error={gap} m, overlap={duplicates} m²')
        self.min_iou = min(self.min_iou, overlap)
        self.max_error = max(self.max_error, gap)
        self.total_area += original.area
        self.checked += 1


def verify(stream):
    path = GAME / 'data/source/Marseille.osm.pbf'
    with path.open('rb') as pbf:
        if hashlib.file_digest(pbf, 'sha256').hexdigest() != PBF:
            raise ValueError('Source PBF changed')
    roofs = defaultdict(list)
    for line in stream:
        key, triangles = json.loads(line)
        roofs[key].extend(triangles)
    # Distinct ways only. Single planes and gables are subsets of LiDAR
    # roofs. The six IGN volumes, two LiDAR wings and stepped courtyard
    # each contribute a single outline, as does each partial estimate.
    expected = 3640 + 1 + 8241 + 1 + 4 + 1 + 1 + 3
    if len(roofs) != expected:
        raise ValueError(f'Incomplete centre render: {len(roofs)}/{expected}')
    audit = Audit(roofs)
    audit.apply_file(str(path), locations=True)
    if roofs or audit.checked != expected:
        raise ValueError('Missing original OSM ways')
    print(f'Emprises complètes vérifiées : {audit.checked}/{expected} (100 %)')
    print(f'Somme des aires des objets : {audit.total_area:.2f} m²')
    print(f'IoU minimale : {audit.min_iou:.9f}')
    print(f'Écart maximal des contours : {audit.max_error:.9f} m')


if __name__ == '__main__':
    if sys.argv[1:] == ['--stdin']:
        verify(sys.stdin)
    elif len(sys.argv) == 1:
        command = ['node', 'scripts/centre_render.cjs', '--footprints']
        with subprocess.Popen(command, cwd=GAME.parent, stdout=subprocess.PIPE) as process:
            verify(process.stdout)
            if process.wait():
                raise SystemExit('Rendu natif incomplet')
    else:
        raise SystemExit('Usage: python3 scripts/check_centre_roofs.py [--stdin]')
