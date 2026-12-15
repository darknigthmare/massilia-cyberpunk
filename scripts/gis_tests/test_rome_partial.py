"""Offline, synthetic tests for partial indicators. No full-cloud reads."""
from pathlib import Path
import sys
import unittest

import numpy as np
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import rome_partial as partial


class PartialPlaneTests(unittest.TestCase):
    def setUp(self):
        self.poly = box(-4, -4, 4, 4)
        grid = np.linspace(-3, 3, 12)
        east, north = np.meshgrid(grid, grid)
        self.x = np.tile(east.ravel(), 3)
        self.y = np.tile(north.ravel(), 3)
        self.strips = np.repeat([43, 60, 102], east.size)
        self.z = 24 + .1 * self.x
        self.classes = np.full(len(self.x), 6)
        self.ground = np.full(len(self.x), 20.)

    def result(self, order=slice(None)):
        return partial.measure(self.poly, self.x[order], self.y[order], self.z[order],
                               self.classes[order], self.strips[order], self.ground[order])

    def test_dominant_patch_is_order_independent_and_always_partial(self):
        self.z[self.x < -2] += 6
        row = self.result()
        self.assertEqual(row, self.result(slice(None, None, -1)))
        self.assertFalse(row['coverageEligible'])
        self.assertEqual((row['totalPoints'], row['buildingPoints'], row['points']), (432, 432, 360))
        self.assertEqual(row['stripCount'], 3)
        self.assertEqual(row['stripRange'], 0)
        self.assertAlmostEqual(row['height'], 4.055, places=3)
        self.assertLess(row['p10NGF'], row['topNGF'])
        self.assertLess(row['topNGF'], row['p90NGF'])
        self.assertLess(row['coverage'], 100)

    def test_no_single_strip_or_weak_third_strip(self):
        self.strips[:70] = 102
        self.assertIsNone(self.result())
        self.strips[:] = 43
        self.assertIsNone(self.result())

    def test_distinct_half_roofs_have_no_dominant_patch(self):
        self.z[self.x < 0] += 3
        self.assertIsNone(self.result())

    def test_ground_and_missing_terrain_are_rejected(self):
        self.classes[0] = 2
        self.assertIsNone(self.result())
        self.classes[0] = 6
        self.ground[0] = np.nan
        self.assertIsNone(self.result())

    def test_unclassified_returns_do_not_inflate_support(self):
        self.classes[:140] = 1
        self.assertIsNone(self.result())

    def test_concentrated_or_collinear_returns_are_rejected(self):
        self.y *= .3
        self.assertIsNone(self.result())
        self.y[:] = 0
        self.assertIsNone(self.result())

    def test_inconsistent_bands_and_implausible_base(self):
        self.z[self.strips == 43] += .5
        self.assertIsNone(self.result())
        self.z[:] = 21
        self.assertIsNone(self.result())


class ReviewTests(unittest.TestCase):
    def setUp(self):
        self.manifest = {'source': {'sha256': partial.PBF},
                         'tiles': [{'cellId': partial.CELL, 'boundsL93': [0, 0, 10, 10]}]}
        self.fragments = {k: [{'canonical_id': k, 'building': 'yes',
                               'soma:layer': 'buildings', 'soma:geometry_sha256': h}]
                          for k, h in partial.WAYS.items()}
        self.native = {k: box(1, 1, 8, 8) for k in partial.WAYS}
        self.key = next(iter(self.native))

    def review(self, protected=()):
        return partial.reviewed_ways(self.manifest, self.fragments, self.native, protected)

    def test_protected_source_and_geometry(self):
        self.assertEqual(self.review(), self.native)
        with self.assertRaises(ValueError):
            self.review({self.key})
        self.fragments[self.key][0]['soma:geometry_sha256'] = '0' * 64
        with self.assertRaises(ValueError):
            self.review()

    def test_different_source(self):
        self.manifest['source']['sha256'] = '0' * 64
        with self.assertRaises(ValueError):
            self.review()

    def test_ineligible_tag_on_any_fragment_blocks_the_estimate(self):
        for tag in ({'building': 'roof'}, {'height': '3'}, {'wall': 'no'},
                    {'layer': '1'}, {'building:levels': '1'}, {'roof:shape': 'flat'}):
            with self.subTest(tag=tag):
                self.fragments[self.key][1:] = [dict(self.fragments[self.key][0], **tag)]
                with self.assertRaises(ValueError):
                    self.review()
