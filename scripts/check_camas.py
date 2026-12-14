"""Cross-check rendered footprints against original OSM ways, not a physical survey.

Optional GIS dependencies are pinned in game/tools/metropole/requirements.txt.
Export full WGS84 outlines so later source matching need not rely on tile clips.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

import osmium
from pyproj import Transformer
from shapely.geometry import Polygon, box, mapping
from shapely.geometry.polygon import orient
from shapely.ops import transform, unary_union

ROOT = Path(__file__).resolve().parents[1]
PBF = ROOT / 'game/data/source/Marseille.osm.pbf'
RECEIPT = ROOT / 'game/data/v69/OSM_SOURCE_RECEIPT.json'


class Camas(osmium.SimpleHandler):
    def __init__(self, scene):
        super().__init__()
        self.scene = scene
        self.clip = box(*scene['bounds'])
        self.project = Transformer.from_crs(4326, 2154, always_xy=True).transform
        self.metrics = {}
        self.unmatched = []

    def way(self, way):
        key = f'osm/way/{way.id}'
        row = self.scene['roofs'].get(key)
        if not row:
            return
        polygon = Polygon([(n.lon, n.lat) for n in way.nodes])
        if key in self.metrics or not way.is_closed() or not polygon.is_valid:
            raise ValueError(f'Contour OSM invalide ou dupliqué : {key}')
        source = transform(self.project, polygon).intersection(self.clip)
        rendered = unary_union([Polygon(t) for t in row['triangles']])
        if source.is_empty or rendered.is_empty or not rendered.is_valid:
            raise ValueError(f'Emprise absente ou invalide : {key}')
        overlap = source.intersection(rendered).area / source.union(rendered).area
        gap = source.boundary.hausdorff_distance(rendered.boundary)
        # Numerical tolerance for local Float32 render coordinates only.
        if not (overlap >= .999 and gap <= .001):
            raise ValueError(f'{key} : IoU {overlap}, distance {gap} m')
        self.metrics[key] = (overlap, gap)
        if row['estimated']:
            self.unmatched.append({
                'type': 'Feature', 'id': key, 'geometry': mapping(orient(polygon)),
                'properties': {
                    'osm_id': key, 'osm_url': f'https://www.openstreetmap.org/way/{way.id}',
                    'cell': self.scene['cell'], 'model_source': row['source'],
                    'building': way.tags.get('building'), 'wall': way.tags.get('wall'),
                    'levels': way.tags.get('building:levels'), 'roof_levels': way.tags.get('roof:levels'),
                    'amenity': way.tags.get('amenity'), 'shelter_type': way.tags.get('shelter_type'),
                },
            })


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--export-missing', type=Path, help='New GeoJSON file, full OSM outlines')
    args = parser.parse_args()
    receipt = json.loads(RECEIPT.read_bytes())
    with PBF.open('rb') as stream:
        if hashlib.file_digest(stream, 'sha256').hexdigest() != receipt['sha256']:
            raise ValueError('Extrait OSM différent du reçu')
    scene = json.loads(subprocess.check_output(['node', 'scripts/camas_roofs.cjs'], cwd=ROOT))
    if scene['source'] != receipt['sha256']:
        raise ValueError('Le monde du survol ne correspond pas au PBF vérifié')
    audit = Camas(scene)
    audit.apply_file(str(PBF), locations=True)
    if audit.metrics.keys() != scene['roofs'].keys() or len(audit.metrics) != 548:
        raise ValueError('Inventaire des objets du Camas incomplet')
    if len(audit.unmatched) != 137:
        raise ValueError('La couverture des hauteurs a changé, vérifier les sources')
    print(f"{scene['cell']} — {len(audit.metrics)}/548 emprises conformes à l’extrait (100 %)")
    print('IoU minimale', min(pair[0] for pair in audit.metrics.values()))
    print('Distance de Hausdorff discrète maximale (m)', max(pair[1] for pair in audit.metrics.values()))
    if args.export_missing:
        collection = {'type': 'FeatureCollection', 'features': audit.unmatched,
                      'attribution': receipt['attribution'], 'license': receipt['license'],
                      'sourceSHA256': receipt['sha256'], 'date': receipt['osmSnapshotTimestampUTC'],
                      'scope': 'Full OSM ways intersecting the tile. Heights are unknown.'}
        with args.export_missing.open('x', encoding='utf-8') as stream:
            json.dump(collection, stream, allow_nan=False, ensure_ascii=False)
        print(len(audit.unmatched), 'contours exportés dans', args.export_missing)


if __name__ == '__main__':
    main()
