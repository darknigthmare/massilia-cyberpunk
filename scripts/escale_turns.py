"""Export forward pursuit turn candidates on the original Rade OSM network.

python3 scripts/escale_turns.py /path/to/amp.osm.pbf [--check]
Requires osmium and pyproj only to regenerate. The simplified road network
is used for driving geometry, never to infer connectivity or permissions.
"""
import argparse
from collections import defaultdict
import gzip
import hashlib
import json
import math
from pathlib import Path
import struct

DATA = Path(__file__).resolve().parents[1] / 'game' / 'data' / 'v78'
PATROLS = ('13001', '13002', '13005', '13009', '13013', '13020', '13022', '13028',
           '13043', '13050', '13055', '13087', '13091', '13103', '13105', '13106')
TOLERANCE = 3
LIMIT = 60


def sections(raw):
    data = gzip.decompress(raw)
    offset = 0
    while offset < len(data):
        way, kind, n = struct.unpack_from('<IBH', data, offset)
        offset += 7
        if kind != 1:  # no trunk / motorway
            yield way, [(2 * x, 2 * z) for x, z in
                        struct.iter_unpack('<HH', data[offset:offset + 4 * n])]
        offset += 4 * n


def extract(path, main, modeled):
    import osmium
    from pyproj import Transformer

    def ways(ids):
        return osmium.FileProcessor(str(path), osmium.osm.WAY).with_filter(
            osmium.filter.IdFilter(list(ids)))

    shared = {n.ref for w in ways(main) for n in w.nodes}
    connected = {}
    for w in ways(modeled):
        refs = [n.ref for n in w.nodes]
        if not shared.isdisjoint(refs):
            connected[w.id] = refs, dict(w.tags)
    if not main.issubset(connected):
        raise ValueError('Patrol way missing from this extract')

    required = {ref for refs, _ in connected.values() for ref in refs}
    project = Transformer.from_crs(4326, 2154, always_xy=True).transform
    nodes = {}
    source = osmium.FileProcessor(str(path), osmium.osm.NODE)
    for n in source.with_filter(osmium.filter.IdFilter(list(required))):
        x, y = project(n.lon, n.lat)
        nodes[n.id] = (x - 840000, 6300000 - y), dict(n.tags)
    if required != nodes.keys():
        raise ValueError('Incomplete node references')

    blocked = set()
    for rel in osmium.FileProcessor(str(path), osmium.osm.RELATION):
        if not rel.tags.get('type', '').startswith('restriction'):
            continue
        members = [(m.type, m.ref, m.role) for m in rel.members]
        blocked.update(restricted_nodes(members, connected, main))
    return connected, nodes, blocked


def restricted_nodes(members, connected, main):
    """Conservatively skip restricted junctions, including only_* and via ways."""
    blocked = {ref for kind, ref, role in members if kind == 'n' and role == 'via'}
    for kind, via, role in members:
        if kind == 'w' and role == 'via' and via in connected:
            for _, way, part in members:
                if part == 'from' and way in main:
                    blocked.update(set(connected[way][0]).intersection(connected[via][0]))
            if via in main:
                blocked.update(connected[via][0])
    return blocked


def directions(tags):
    """Same exclusions as escale_ways, with stricter patrol access checks."""
    if (any(tags.get(k, 'no') != 'no' for k in ('bridge', 'tunnel', 'ford'))
            or tags.get('junction') in ('roundabout', 'circular')
            or any(tags.get(k, 'yes') not in ('yes', 'permissive', 'designated')
                   for k in ('motor_vehicle', 'motorcar', 'vehicle', 'access', 'foot', 'motorcycle'))
            or any(k.startswith(('access:', 'motor_vehicle:', 'motorcar:', 'vehicle:', 'oneway:motor',
                                  'oneway:conditional')) for k in tags)):
        return ()
    flag = tags.get('oneway', 'no')
    if flag in ('yes', 'true', '1'):
        return (1,)
    if flag in ('no', 'false', '0'):
        return (1, -1)
    return (-1,) if flag == '-1' else ()


def hazard(tags):
    return ('barrier' in tags or tags.get('ford', 'no') != 'no'
            or tags.get('railway') in ('crossing', 'level_crossing')
            or tags.get('highway') in ('mini_roundabout', 'traffic_signals', 'stop', 'give_way')
            or tags.get('crossing') == 'traffic_signals' or not directions(tags))


def project(point, line):
    """Closest point, segment number and chainage along a modeled polyline."""
    x, z = point
    length = 0.
    best = None
    for i, ((a, b), (u, v)) in enumerate(zip(line, line[1:])):
        dx, dz = u - a, v - b
        size = math.hypot(dx, dz)
        if not size:
            continue
        t = min(1., max(0., ((x - a) * dx + (z - b) * dz) / (size * size)))
        p = a + t * dx, b + t * dz
        distance = math.dist(p, point)
        if best is None or distance < best[0]:
            best = distance, p, i, length + size * t
        length += size
    if best is None:
        raise ValueError('Empty road geometry')
    return best


def quantize(point):
    return tuple(round(v / 2) * 2 for v in point)


def follow(start, line, index, direction, budget):
    """Stay on one simplified side street and stop before its first hazard."""
    points = [start]
    tail = line[index + 1:] if direction == 1 else line[index::-1]
    for end in tail:
        a = points[-1]
        distance = math.dist(a, end)
        if distance <= 1e-7:
            continue
        if distance >= budget:
            ratio = budget / distance
            points.append(tuple(u + ratio * (v - u) for u, v in zip(a, end)))
            break
        points.append(end)
        budget -= distance
    return points


def turns(route, roads, ways, nodes, blocked):
    incoming = route['way']
    main, tags = ways[incoming]
    path = route['points']
    if not directions(tags):
        raise ValueError(f'Route permissions changed on {incoming}')
    for way, (refs, tags) in ways.items():
        if way == incoming or not directions(tags) or len(roads[way]) != 1:
            continue
        line = roads[way][0]
        # Clipped or reversed fragments do not guarantee the OSM orientation.
        if (line[0] != quantize(nodes[refs[0]][0]) or line[-1] != quantize(nodes[refs[-1]][0])
                or line[0] == line[-1]):
            continue
        for node in sorted(set(main).intersection(refs)):
            location, flags = nodes[node]
            if node in blocked or hazard(flags) or refs.count(node) != 1:
                continue
            # Preserve the built vertex where simplification retained it.
            # Otherwise locate the actual shared reference on each axis.
            fixed = quantize(location)
            _, start, edge, chain = project(fixed if fixed in line else location, line)
            gap, _, segment, at = project(start, path)
            if (at <= 0 or gap > TOLERANCE or math.dist(location, start) > TOLERANCE
                    or project(location, path)[0] > TOLERANCE):
                continue
            j = refs.index(node)
            for sign in directions(tags):
                if not 0 <= j + sign < len(refs):
                    continue
                budget = LIMIT
                for other in refs[j + sign:] if sign > 0 else refs[:j][::-1]:
                    p, attrs = nodes[other]
                    if hazard(attrs) or other in blocked:
                        # Keep a buffer before the mapped control or barrier.
                        budget = min(budget, sign * (project(p, line)[3] - chain) - 5)
                        break
                if budget <= 0:
                    continue
                points = follow(start, line, edge, sign, budget)
                if len(points) < 2:
                    continue
                a, b = path[segment:segment + 2]
                u, v = points[:2]
                angle = math.atan2(v[1] - u[1], v[0] - u[0]) - math.atan2(b[1] - a[1], b[0] - a[0])
                if not 25 <= abs(math.degrees(math.remainder(angle, 2 * math.pi))) <= 150:
                    continue
                yield dict(at=round(at, 6), node=node, way=way,
                           name=tags.get('name', tags.get('ref', '')),
                           points=[[round(x, 6), round(z, 6)] for x, z in points])


def build(pbf):
    region = json.loads((DATA / 'rade-region.json').read_bytes())
    original = next(name for name in region['sources'] if name.endswith('.osm.pbf'))
    with pbf.open('rb') as src:
        pbf_sha = hashlib.file_digest(src, 'sha256').hexdigest()
    if pbf_sha != region['sources'][original]:
        raise ValueError('The PBF is not the original Rade extract')
    raw = (DATA / 'escale-routes.json').read_bytes()
    routes = json.loads(raw)
    packed = (DATA / 'rade-roads.bin').read_bytes()
    roads_sha = hashlib.sha256(packed).hexdigest()
    if roads_sha != region['roads']['sha256']:
        raise ValueError('Rade road geometry has changed')
    modeled = {way for way, _ in sections(packed)}
    main = {routes[code]['way'] for code in PATROLS}
    ways, nodes, blocked = extract(pbf, main, modeled)
    roads = defaultdict(list)
    for way, line in sections(packed):
        if way in ways:
            roads[way].append(line)
    towns = {code: list(turns(routes[code], roads, ways, nodes, blocked)) for code in PATROLS}
    for branches in towns.values():
        branches.sort(key=lambda t: (t['at'], t['way'], t['points']))
    source = {'routesSha256': hashlib.sha256(raw).hexdigest(), 'roadsSha256': roads_sha,
              'pbf': original, 'pbfSha256': pbf_sha, 'attribution': '© OpenStreetMap contributors',
              'license': 'ODbL 1.0', 'crs': 'EPSG:2154', 'maxOffsetM': TOLERANCE,
              'maxLengthM': LIMIT, 'angleDeg': [25, 150],
              'method': 'Shared OSM node only. at is forward contract chainage in metres. Side geometry follows the modeled axis in the permitted direction.',
              'limits': 'Candidates only. Excludes signed hazards and mapped turn restrictions at shared nodes. No guarantee of physical clearance or complete traffic rules.'}
    return {'source': source, 'towns': towns}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pbf', type=Path)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--output', type=Path, default=DATA / 'escale-turns.json')
    args = parser.parse_args()
    product = build(args.pbf)
    raw = (json.dumps(product, ensure_ascii=False, allow_nan=False, separators=(',', ':')) + '\n').encode()
    if args.check:
        if raw != args.output.read_bytes():
            parser.error('Different source or branches')
    else:
        args.output.write_bytes(raw)
    print({code: len(items) for code, items in product['towns'].items()})


if __name__ == '__main__':
    main()
