"""Reproduce the flyover's local height estimates from the verified centre assets.

All dimensions here are models, never new source matches. A complete OSM object,
including all its clipped fragments, has one vote and one prediction.
"""
import argparse
from bisect import bisect_right
from collections import defaultdict
from dataclasses import dataclass, field
from heapq import nsmallest
import json
from pathlib import Path
from statistics import median, mean

from centre_fidelity import GAME, tiles, verify_world

TARGET = 'V52-MC-E05-S01'
NEIGHBOURS = 21
PBF = '0d16c8cd7c77945b22cb0a018f19a7d0bd1b3a2cbf05c137fa62e3aa8fd56d82'
PROOF = 'b59beeccdebebf2d3c94cb628afd2f5c0d5ca76d060f4f03d56cbf50f8db84bc'
OUTPUT = GAME / 'src/v78/centre-height-data.js'


@dataclass
class Building:
    key: str
    tags: dict
    geometry: str
    height: float | None = None
    cells: set = field(default_factory=set)
    area: float = 0
    east: float = 0
    north: float = 0

    def add_mesh(self, mesh):
        for a, b, c in mesh['trianglesL93']:
            area = abs((b[0]-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(b[1]-a[1])) / 2
            self.area += area
            self.east += area * (a[0]+b[0]+c[0]) / 3
            self.north += area * (a[1]+b[1]+c[1]) / 3

    def finish_centroid(self):
        # Until the last fragment has been seen these are area-weighted sums.
        if self.area:
            self.east /= self.area
            self.north /= self.area

    def group(self):
        p = self.tags
        kind = p.get('building')
        if kind not in ('yes', 'apartments') or self.area <= 0:
            return None
        if any(k in p for k in ('height', 'min_height', 'building:min_level', 'building:part',
                                'roof:shape', 'roof:height', 'layer', 'location', 'amenity',
                                'power', 'heritage', 'historic', 'man_made', 'tourism')):
            return None
        if 'wall' in p:
            if kind != 'yes' or p['wall'] != 'no' or 'building:levels' in p:
                return None
            kind = 'wall-no'
        if 'building:levels' in p:
            levels = str(p['building:levels'])
            if levels not in {str(n) for n in range(1, 10)}:
                return None
            return kind + '/levels/' + levels
        return kind + '/area/' + str(bisect_right((25, 50, 100, 200, 400), self.area))

    def baseline(self):
        if 'building:levels' in self.tags:
            return 3.05 * int(self.tags['building:levels']) + .6
        # Same FNV-1a fallback as viewer-metropole-viewer-core for yes/apartments.
        seed = 2166136261
        for char in self.key:
            seed = ((seed ^ ord(char)) * 16777619) & 0xffffffff
        return 8 + (seed % 8) * 1.35


def inventory(root):
    manifest = verify_world(root)
    if manifest['source']['sha256'] != PBF or manifest['heightReferences']['proofSHA256'] != PROOF:
        raise ValueError('Sources du centre différentes')
    # Do not publish estimates for outlines already replaced by building
    # parts, or for legacy authoritative rows predating the eaves proof.
    parts = json.loads((root.parent / 'building-parts.json').read_bytes())
    if parts['sourceSHA256'] != PBF:
        raise ValueError('Parties de bâtiments issues d’une autre source')
    excluded = set(parts['parents'])
    objects, bindings = {}, {}
    for vector, surfaces in tiles(root, manifest):
        cell = vector['cellId']
        if vector['sourceReceipt']['sha256'] != PBF or cell in bindings:
            raise ValueError(cell)
        bindings[cell] = vector['contentSHA256']
        for f in vector['featureCollection']['features']:
            p = f['properties']
            if p.get('soma:layer') != 'buildings':
                continue
            key = p['canonical_id']
            tags = {k: v for k, v in p.items() if not k.startswith('soma:')}
            obj = objects.setdefault(key, Building(key, tags, p['soma:geometry_sha256']))
            if obj.tags != tags or obj.geometry != p['soma:geometry_sha256'] or cell in obj.cells:
                raise ValueError('Fragments incohérents ' + key)
            obj.cells.add(cell)
            for mesh in p.get('soma:mesh53', []):
                obj.add_mesh(mesh)
            ref = surfaces['buildings'].get(key)
            if ref and ref.get('heightSource') != 'ign-bdtopo-height':
                excluded.add(key)
            elif ref:
                if not (ref['canonicalId'] == key and ref['geometrySHA256'] == obj.geometry
                        and ref['decision'] == 'accepted-conservative-match'
                        and ref['proofSHA256'] == PROOF and ref['sourceSHA256'] == PBF
                        and ref['heightKind'] == 'eaves' and ref['cellContentSHA256'] == bindings[cell]
                        and 0 < ref['height'] <= 1000 and obj.height in (None, ref['height'])):
                    raise ValueError('Référence incohérente ' + key)
                obj.height = ref['height']
    if sum(obj.height is not None for obj in objects.values()) != manifest['heightReferences']['references']:
        raise ValueError('Inventaire des références incomplet')
    for key in excluded:
        objects.pop(key, None)
    for obj in objects.values():
        obj.finish_centroid()
    return objects, bindings


def estimate(obj, references, exclude_cells=False):
    distances = []
    for other in references:
        if exclude_cells and not obj.cells.isdisjoint(other.cells):
            continue
        dx, dy = obj.east - other.east, obj.north - other.north
        distances.append((dx*dx + dy*dy, other.key, other.height))
    if len(distances) < NEIGHBOURS:
        return None
    return median(height for _, _, height in nsmallest(NEIGHBOURS, distances))


def errors(objects, references):
    result = []
    for obj in objects:
        height = estimate(obj, references, exclude_cells=True)
        if height is not None:
            result.append((abs(obj.height - obj.baseline()), abs(obj.height - height)))
    return result


def summarize(pairs):
    return {'samples': len(pairs), 'beforeMAE': round(mean(x for x, _ in pairs), 3),
            'afterMAE': round(mean(y for _, y in pairs), 3)}


def derive(objects, bindings):
    groups = defaultdict(list)
    for obj in objects.values():
        group = obj.group()
        if group:
            groups[group].append(obj)
    accepted, predictions, control, target = {}, {}, [], []
    for key, group in sorted(groups.items()):
        matched = [o for o in group if o.height is not None]
        # Hold Camas out of group selection. Exclude every fragment of the
        # validation object's cells to avoid testing on the same street block.
        train = [o for o in matched if TARGET not in o.cells]
        pairs = errors(train, train)
        if len(pairs) < 30:
            continue
        quality = summarize(pairs)
        if quality['afterMAE'] >= .9 * quality['beforeMAE']:
            continue
        accepted[key] = quality
        control.extend(pairs)
        target.extend(errors([o for o in matched if TARGET in o.cells], train))
        for obj in group:
            if obj.height is None:
                predictions[obj.key] = estimate(obj, matched)
    return {'pbf': PBF, 'proof': PROOF, 'neighbours': NEIGHBOURS, 'cells': bindings,
            'groups': accepted, 'validation': summarize(control), 'holdout': summarize(target),
            'estimates': predictions}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Regenerate the source table')
    args = parser.parse_args()
    objects, bindings = inventory(GAME / 'data/v69/world')
    data = derive(objects, bindings)
    encoded = ('// OSM contributors (ODbL) + IGN BD TOPO (Licence Ouverte 2.0). '
               'Derived estimates only. Rebuild: python3 scripts/centre_heights.py --write\n'
               'globalThis.__SOMA_CENTRE_HEIGHT_DATA__=' +
               json.dumps(data, sort_keys=True, separators=(',', ':'), allow_nan=False) + ';\n')
    if args.write:
        OUTPUT.write_bytes(encoded.encode())
    elif OUTPUT.read_bytes() != encoded.encode():
        raise SystemExit('Table de hauteurs différente de la dérivation vérifiée')
    print(json.dumps({k: data[k] for k in ('validation', 'holdout', 'groups')}, indent=2))
    print('Estimates:', len(data['estimates']), 'target:',
          sum(TARGET in objects[key].cells for key in data['estimates']))


if __name__ == '__main__':
    main()
