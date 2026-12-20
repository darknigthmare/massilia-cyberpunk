"""Generate Escale's advisory bare-earth profiles, never its physics terrain.

From the repository root, with Python 3.11+:
  python3 scripts/escale_altitude.py /tmp/rge-escale --download
  python3 scripts/escale_altitude.py /tmp/rge-escale --check

The first command fills a request-addressed cache of original IGN responses.
Keep that directory to reproduce a snapshot if the service changes.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
from http.client import IncompleteRead
import json
import math
from pathlib import Path
import struct
import sys
import time
from urllib.parse import urlencode
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from game.tools.v69 import acquire_terrain as ign

DATA = ROOT / 'game' / 'data' / 'v78'
WEST, NORTH = 840000, 6300000
INTERVAL = 5


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def window(points):
    """Integer pixel centres in the game frame, x east and z south."""
    xx, zz = zip(*points)
    x0, z0 = math.floor(min(xx)) - 1, math.floor(min(zz)) - 1
    x1, z1 = math.ceil(max(xx)) + 1, math.ceil(max(zz)) + 1
    bbox = [WEST + x0 - .5, NORTH - z1 - .5, WEST + x1 + .5, NORTH - z0 + .5]
    width, height = x1 - x0 + 1, z1 - z0 + 1
    params = {'SERVICE': 'WMS', 'VERSION': '1.3.0', 'REQUEST': 'GetMap',
              'LAYERS': ign.LAYER, 'STYLES': 'normal', 'FORMAT': 'image/x-bil;bits=32',
              'CRS': 'EPSG:2154', 'BBOX': ','.join(map(str, bbox)),
              'WIDTH': width, 'HEIGHT': height, 'EXCEPTIONS': 'XML'}
    return x0, z0, width, height, ign.WMS + '?' + urlencode(params)


def response(folder, url, download, size=None):
    path = folder / (digest(url.encode()) + ('.xml' if size is None else '.bil'))
    if path.exists():
        raw = path.read_bytes()
    elif download:
        for attempt in range(4):
            try:
                with urlopen(url, timeout=40) as data:
                    raw = data.read((size or ign.METADATA_LIMIT) + 1)
                    if size is not None and data.headers.get_content_type() != 'image/x-bil':
                        raise ValueError(f'Unexpected WMS reply for {url}')
                    if size is not None and len(raw) != size:
                        raise ValueError(f'Wrong BIL length for {url}')
                break
            except (OSError, IncompleteRead, ValueError):
                if attempt == 3:
                    raise
                time.sleep(2 ** attempt)
    else:
        raise FileNotFoundError(f'Missing {path}. Run with --download to retrieve {url}')
    if size is not None and len(raw) != size:
        raise ValueError(f'Wrong BIL length for {url}')
    if not raw or len(raw) > (size or ign.METADATA_LIMIT):
        raise ValueError(f'Invalid response size for {url}')
    if not path.exists():
        path.write_bytes(raw)
    return raw


def positions(points):
    """Include every vertex exactly once and keep each subsegment <= 5 m."""
    distance = 0.
    yield distance, *points[0]
    for (x, z), (x2, z2) in zip(points, points[1:]):
        length = math.hypot(x2 - x, z2 - z)
        if length == 0:
            raise ValueError('Duplicate route vertex')
        steps = math.ceil(length / INTERVAL)
        for i in range(1, steps):
            t = i / steps
            yield distance + length * t, x + (x2 - x) * t, z + (z2 - z) * t
        distance += length
        yield distance, x2, z2


def weights(t):
    if abs(t - round(t)) < 1e-8:
        return [(round(t), 1.)]
    i = math.floor(t)
    return [(i, i + 1 - t), (i + 1, t - i)]


def altitude(raw, width, x, z):
    """Sample nonzero contributors only. Never interpolate through a void."""
    across, down = weights(x), weights(z)
    total = 0.
    for i, wi in across:
        for j, wj in down:
            if not (0 <= i < width and 0 <= j < len(raw) // (4 * width)):
                raise ValueError('Outside the WMS raster')
            value, = struct.unpack_from('<f', raw, 4 * (j * width + i))
            if not -40 <= value <= 1500:  # Includes NaN, infinities and -99999.
                return None, 'noData'
            total += wi * wj * value
    return round(total, 2), 'pixelCentres' if len(across) == len(down) == 1 else 'interpolated'


def build(folder, download):
    raw = (DATA / 'escale-routes.json').read_bytes()
    routes = json.loads(raw)
    region = json.loads((DATA / 'rade-region.json').read_bytes())
    if (region['west'], region['north'], region['crs']) != (WEST, NORTH, 'EPSG:2154'):
        raise ValueError('The regional coordinate system has changed')
    if set(routes) != {a['code'] for a in region['anchors']}:
        raise ValueError('Inconsistent coverage')
    caps = ign.validate_capabilities(response(folder, ign.CAPABILITIES, download))
    meta = ign.validate_catalogue(response(folder, ign.CATALOGUE, download))
    receipt = {}
    source = {'routesSha256': digest(raw), 'layer': ign.LAYER,
              'catalogue': ign.CATALOGUE, 'catalogueSha256': meta.pop('sha256'),
              'capabilities': ign.CAPABILITIES, 'capabilitiesSha256': caps['sha256'],
              **meta, 'west': WEST, 'north': NORTH, 'pixelStepM': 1, 'maxSpacingM': INTERVAL,
              'sampling': 'Bare earth. Each segment split equally, vertices retained. Bilinear on WMS BIL float32 LE pixel centres, east=west+x, northing=north-z.',
              'noData': 'Null if a contributing pixel is nonfinite or outside [-40,1500] m, including -99999.',
              'limits': 'WMS may resample the source. Pixel step and rounding do not imply survey accuracy. No deck, tunnel or carriageway heights.',
              'requests': receipt}

    def profile(code):
        points = routes[code]['points']
        xmax = (region['width'] - 1) * region['step']
        zmax = (region['height'] - 1) * region['step']
        if len(points) < 2 or not all(0 <= x <= xmax and 0 <= z <= zmax for x, z in points):
            raise ValueError(f'Invalid regional route for {code}')
        x0, z0, width, height, url = window(points)
        size = width * height * 4
        if width > caps['maxWidth'] or height > caps['maxHeight'] or size > ign.MAX_RESPONSE:
            raise ValueError(f'Invalid raster dimensions for {code}')
        bil = response(folder, url, download, size)
        info = {'url': url, 'sha256': digest(bil), 'width': width, 'height': height,
                'bytes': size, 'pixelCentres': 0, 'interpolated': 0, 'noData': 0}
        samples = []
        for distance, x, z in positions(points):
            y, kind = altitude(bil, width, x - x0, z - z0)
            samples.append([round(distance, 3), y])
            info[kind] += 1
        return code, samples, info

    towns = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        for code, samples, info in pool.map(profile, sorted(routes)):
            towns[code] = samples
            receipt[code] = info
    return {'source': source, 'towns': towns}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--download', action='store_true', help='Fetch missing responses from IGN')
    parser.add_argument('--check', action='store_true', help='Verify the output byte for byte without replacing it')
    parser.add_argument('--output', type=Path, default=DATA / 'escale-altitude.json')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    data = build(args.cache, args.download)
    encoded = (json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(',', ':')) + '\n').encode()
    if args.check:
        if args.output.read_bytes() != encoded:
            parser.error(f'Replayed source receipts or profiles differ from {args.output}')
    else:
        args.output.write_bytes(encoded)
    counts = data['source']['requests'].values()
    print(len(data['towns']), 'routes', {k: sum(c[k] for c in counts)
                                        for k in ('pixelCentres', 'interpolated', 'noData')})


if __name__ == '__main__':
    main()
