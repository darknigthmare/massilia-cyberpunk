"""Read the packaged regional survey independently of the optional GIS stack."""
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
import struct
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
DATA = GAME / 'data/v78'
sys.path.insert(0, str(GAME))
from tools import rade_region as producer


class RegionalSurveyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.info = json.loads((DATA / 'rade-region.json').read_bytes())
        cls.width, cls.height = cls.info['width'], cls.info['height']
        cls.step = cls.info['step']
        cls.max_x = (cls.width - 1) * cls.step
        cls.max_z = (cls.height - 1) * cls.step

    def unpack(self, layer):
        entry = self.info[layer]
        self.assertEqual(entry['file'], f'rade-{layer}.bin')
        packed = (DATA / entry['file']).read_bytes()
        self.assertEqual(len(packed), entry['bytes'])
        self.assertEqual(hashlib.sha256(packed).hexdigest(), entry['sha256'])
        raw = gzip.decompress(packed)
        self.assertEqual(len(raw), entry['rawBytes'])
        self.assertTrue(raw)
        return raw

    def test_reference_frame_and_commune_order(self):
        info = self.info
        self.assertEqual(info['schema'], 1)
        self.assertEqual((info['crs'], info['datum']), ('EPSG:2154', 'EGM2008'))
        self.assertEqual(info['sources'], producer.SOURCES)
        self.assertEqual((info['west'], info['north'], self.step, self.width, self.height),
                         (producer.WEST, producer.NORTH, producer.STEP, producer.WIDTH, producer.HEIGHT))
        official = json.loads((GAME / 'data/v69/territory.json').read_bytes())['communes']
        places = json.loads((GAME / 'data/v69/settlement-anchors.json').read_bytes())['anchors']
        codes = sorted({row['code'] for row in official})
        self.assertEqual(len(codes), 92)
        # Byte zero is outside AMP. Byte i indexes anchor i-1 in this exact order.
        self.assertEqual([a['code'] for a in info['anchors']], codes)
        for anchor in info['anchors']:
            with self.subTest(code=anchor['code']):
                place = places[anchor['code']]
                self.assertEqual(anchor['name'], place['name'])
                point = place.get('pointL93')
                self.assertIs(anchor['fallback'], point is None)
                self.assertTrue(0 <= anchor['x'] <= self.max_x and 0 <= anchor['z'] <= self.max_z)
                if point is not None:
                    self.assertEqual(anchor['x'], round(point[0] - info['west']))
                    self.assertEqual(anchor['z'], round(info['north'] - point[1]))

    def test_surface_mask_and_density(self):
        raw = self.unpack('grid')
        size = self.width * self.height
        self.assertEqual(len(raw), size * 4)
        # Signed little-endian metres, then two unsigned byte planes.
        heights = struct.unpack_from(f'<{size}h', raw)
        self.assertNotIn(-32768, heights)
        self.assertTrue(-500 < min(heights) <= 0 < max(heights) < 3000)
        mask, density = raw[2 * size:3 * size], raw[3 * size:]
        counts = Counter(mask)
        self.assertEqual(set(counts), set(range(len(self.info['anchors']) + 1)))
        totals = [0] * len(counts)
        for label, amount in zip(mask, density):
            totals[label] += amount
        for label, anchor in enumerate(self.info['anchors'], 1):
            self.assertEqual(counts[label], anchor['samples'], anchor['code'])
            self.assertEqual(totals[label], anchor['footprintsNearGridPoints'], anchor['code'])
        # Nearest samples can lie outside AMP. The byte counter saturates at 255.
        self.assertGreater(sum(totals), 0)
        self.assertLessEqual(sum(totals), self.info['stats']['buildings'])
        if 255 not in density:
            self.assertEqual(sum(totals), self.info['stats']['buildings'])

    def test_road_records(self):
        raw = self.unpack('roads')
        header, pair = struct.Struct('<IBH'), struct.Struct('<HH')
        offset = nodes = sections = 0
        while offset < len(raw):
            way, kind, count = header.unpack_from(raw, offset)
            offset += header.size
            end = offset + count * pair.size
            if not (way and 1 <= kind <= 5 and count >= 2 and end <= len(raw)):
                self.fail(f'Invalid road header for way {way} at {offset - header.size}')
            first = pair.unpack_from(raw, offset)
            distinct = False
            for x, z in pair.iter_unpack(raw[offset:end]):
                if 2 * x > self.max_x or 2 * z > self.max_z:
                    self.fail(f'Road {way} outside the regional grid')
                distinct |= (x, z) != first
            if not distinct:
                self.fail(f'Collapsed road {way}')
            offset = end
            sections += 1
            nodes += count
        self.assertEqual(offset, len(raw))
        self.assertEqual(sections, self.info['stats']['roadSections'])
        self.assertEqual(nodes, self.info['stats']['roadNodes'])

    def test_building_blocks_and_height_tags(self):
        raw = self.unpack('buildings')
        layer = json.loads((DATA / 'escale-heights.json').read_bytes())
        self.assertEqual(layer['sourceBuildingsSha256'], self.info['buildings']['sha256'])
        packed = (DATA / 'escale-heights.bin').read_bytes()
        self.assertEqual(hashlib.sha256(packed).hexdigest(), layer['sha256'])
        heights = gzip.decompress(packed)
        self.assertEqual(len(heights), layer['rawBytes'])
        self.assertEqual(len(heights), self.info['stats']['buildings'] * 2)
        supplemental = struct.iter_unpack('<H', heights)
        matched = Counter()
        tile, header, pair = struct.Struct('<BBI'), struct.Struct('<IhBB'), struct.Struct('<hh')
        offset = 0
        tiles = set()
        tags = Counter()
        while offset < len(raw):
            bx, bz, size = tile.unpack_from(raw, offset)
            offset += tile.size
            stop = offset + size
            self.assertTrue(size and stop <= len(raw))
            self.assertNotIn((bx, bz), tiles)
            tiles.add((bx, bz))
            self.assertTrue(2000 * bx <= self.max_x and 2000 * bz <= self.max_z)
            while offset < stop:
                way, code, count, triangles = header.unpack_from(raw, offset)
                offset += header.size
                indices = offset + pair.size * count
                end = indices + 3 * triangles
                if not (way and -150 <= code <= 4500 and 0 < triangles <= count - 2 and end <= stop):
                    self.fail(f'Invalid building header for way {way} in block {(bx, bz)}')
                if max(raw[indices:end]) >= count:
                    self.fail(f'Roof index outside footprint {way}')
                # Signed decimetres can cross a block edge. The bounding-box
                # centre, rounded at the ends, must still belong to this block.
                xs, zs = zip(*pair.iter_unpack(raw[offset:indices]))
                if not (0 <= min(xs) + max(xs) <= 40000 and 0 <= min(zs) + max(zs) <= 40000):
                    self.fail(f'Misplaced footprint {way} in block {(bx, bz)}')
                category = 'height' if code > 0 else 'levels' if code < 0 else 'estimated'
                tags[category] += 1
                value, = next(supplemental)
                if value:
                    if value > 32767 or code > 0:
                        self.fail(f'Invalid height override for way {way}')
                    matched[category] += 1
                offset = end
            self.assertEqual(offset, stop)
        self.assertEqual(offset, len(raw))
        self.assertEqual(len(tiles), self.info['blocks'])
        self.assertEqual(sum(matched.values()), layer['matched'])
        self.assertEqual(matched['levels'], layer['matchedLevels'])
        self.assertEqual(matched['estimated'], layer['matchedEstimated'])
        self.assertGreaterEqual(layer['matched'], 465653)
        self.assertEqual(sum(tags.values()), self.info['stats']['buildings'])
        for key in ('height', 'levels', 'estimated'):
            self.assertEqual(tags[key], self.info['stats'].get(key, 0), key)


class HeightTagTests(unittest.TestCase):
    def test_metric_tag_parsing(self):
        for text, value in [('12', 12), ('12.35 m', 12.35), ('3,5m', 3.5), (None, 0),
                            ('unknown', 0), ('6;8', 0), ('14 ft', 0), ('-2', 0)]:
            with self.subTest(tag=text):
                self.assertEqual(producer.measure(text), value)


if __name__ == '__main__':
    unittest.main()
