"""Read label and accessibility of candidate OSM ways from the original Rade PBF."""
import gzip
import json
from pathlib import Path
import struct
import sys

import osmium


def road_ids():
    blob = gzip.decompress((Path(__file__).resolve().parents[1] / 'game/data/v78/rade-roads.bin').read_bytes())
    pos = 0
    while pos < len(blob):
        way, _, n = struct.unpack_from('<IBH', blob, pos)
        pos += 7 + 4 * n
        yield way


def main(pbf):
    wanted = set(road_ids())
    result = {}
    for way in osmium.FileProcessor(pbf, osmium.osm.WAY):
        if way.id not in wanted:
            continue
        tags = way.tags
        direction = tags.get('oneway', 'yes' if tags.get('junction') == 'roundabout' else 'no')
        avoid = (any(tags.get(k, 'no') != 'no' for k in ('bridge', 'tunnel', 'ford'))
                 or any(tags.get(k) in ('no', 'private', 'agricultural', 'forestry', 'customers')
                        for k in ('motor_vehicle', 'vehicle', 'access', 'foot', 'motorcycle'))
                 or tags.get('junction') in ('roundabout', 'circular'))
        result[way.id] = dict(name=tags.get('name', tags.get('ref', '')), avoid=avoid,
                              direction=-1 if direction == '-1' else int(direction not in ('no', '0', 'false')))
    if result.keys() != wanted:
        raise ValueError(f'{len(wanted - result.keys())} ways absent from this extract')
    json.dump(result, sys.stdout, ensure_ascii=False, sort_keys=True)


if __name__ == '__main__':
    main(sys.argv[1])
