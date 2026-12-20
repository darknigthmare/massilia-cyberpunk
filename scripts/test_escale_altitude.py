"""Offline checks for the Escale bare-earth profiles.

Run with python3 -m unittest scripts.test_escale_altitude.
"""
import json
import math
import struct
import unittest
from urllib.parse import parse_qs, urlsplit

if __package__:
    from . import escale_altitude as layer
else:
    import escale_altitude as layer


class ProfileTests(unittest.TestCase):
    def test_pixel_centres_and_south_axis(self):
        x0, z0, width, height, url = layer.window([(20, 10), (23.5, 15)])
        self.assertEqual((x0, z0, width, height), (19, 9, 7, 8))
        query = parse_qs(urlsplit(url).query)
        self.assertEqual(query['CRS'], ['EPSG:2154'])
        self.assertEqual(query['BBOX'], ['840018.5,6299983.5,840025.5,6299991.5'])
        raw = struct.pack('<4f', 1, 3, 5, 7)
        self.assertEqual(layer.altitude(raw, 2, 1, 0), (3, 'pixelCentres'))
        self.assertEqual(layer.altitude(raw, 2, 0, 1), (5, 'pixelCentres'))
        self.assertEqual(layer.altitude(raw, 2, .5, .25), (3, 'interpolated'))
        with self.assertRaises(ValueError):
            layer.altitude(raw, 2, 1.1, 0)

    def test_void_only_matters_with_positive_weight(self):
        for invalid in (-99999, float('nan'), float('inf'), -41, 1501):
            raw = struct.pack('<4f', 0., -1., 10., invalid)
            self.assertEqual(layer.altitude(raw, 2, .5, 0), (-.5, 'interpolated'))
            self.assertEqual(layer.altitude(raw, 2, .5, .01), (None, 'noData'))
            self.assertEqual(layer.altitude(raw, 2, 1., 1.), (None, 'noData'))

    def test_subdivision_preserves_corners(self):
        self.assertEqual(list(layer.positions([(0, 0), (6, 8), (6, 11)])),
                         [(0, 0, 0), (5, 3, 4), (10, 6, 8), (13, 6, 11)])
        with self.assertRaises(ValueError):
            list(layer.positions([(0, 0), (0, 0)]))

    def test_shipped_routes(self):
        raw = (layer.DATA / 'escale-routes.json').read_bytes()
        routes = json.loads(raw)
        product = json.loads((layer.DATA / 'escale-altitude.json').read_bytes())
        meta, towns = product['source'], product['towns']
        self.assertEqual(meta['routesSha256'], layer.digest(raw))
        self.assertEqual((meta['crs'], meta['verticalDatum']), ('EPSG:2154', 'NGF-IGN69'))
        self.assertEqual(len(routes), 92)
        self.assertEqual(set(towns), set(routes))
        self.assertEqual(set(meta['requests']), set(routes))
        for code, route in routes.items():
            with self.subTest(code=code):
                profile = towns[code]
                receipt = meta['requests'][code]
                points = route['points']
                _, _, w, h, url = layer.window(points)
                self.assertEqual(receipt['url'], url)
                self.assertEqual(receipt['bytes'], 4 * w * h)
                self.assertRegex(receipt['sha256'], r'^[0-9a-f]{64}$')
                self.assertEqual(len(profile), sum(receipt[k] for k in
                                 ('pixelCentres', 'interpolated', 'noData')))
                self.assertEqual(sum(y is None for d, y in profile), receipt['noData'])
                self.assertTrue(all(y is not None and -40 <= y <= 1500 for d, y in profile))
                distances = [d for d, y in profile]
                self.assertEqual(distances[0], 0)
                self.assertTrue(all(0 < b - a <= 5.000001 for a, b in zip(distances, distances[1:])))
                length = 0
                for a, b in zip(points, points[1:]):
                    length += math.dist(a, b)
                    self.assertIn(round(length, 3), distances)
                self.assertEqual(round(length, 3), distances[-1])


if __name__ == '__main__':
    unittest.main()
