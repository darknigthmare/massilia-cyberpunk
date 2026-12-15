"""Synthetic coverage, ambiguity and cell-edge controls for the courtyard."""
from pathlib import Path
import sys
import unittest

import numpy as np
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import rome_step as step


class RoofStepTests(unittest.TestCase):
    def setUp(self):
        self.poly = shapely.box(-4, -4, 4, 4)
        grid = np.linspace(-3.2, 3.2, 14)
        east, north = np.meshgrid(grid, grid)
        self.x = np.tile(east.ravel(), 3)
        self.y = np.tile(north.ravel(), 3)
        self.z = np.where(self.x < 0, 21.6, 24+.25*self.x)
        self.strips = np.repeat([43, 60, 102], east.size)
        self.classes = np.full(len(self.x), 6)
        self.ground = np.full(len(self.x), 20.)

    def estimate(self, order=slice(None)):
        arrays = self.x, self.y, self.z, self.classes, self.strips, self.ground
        return step.estimate(self.poly, [a[order] for a in arrays], .75)

    def test_recovers_two_distinct_heights_regardless_of_source_order(self):
        result, parts = self.estimate()
        self.assertEqual(self.estimate(slice(None, None, -1))[0], result)
        self.assertEqual(result['assigned'], len(self.x))
        self.assertAlmostEqual(result['offset'], 0)
        self.assertEqual(len(result['bands']), 3)
        self.assertTrue(all(b['within30cm'] == b['points'] for b in result['bands']))
        low, high = result['surfaces']
        self.assertAlmostEqual(low['altitude'], 21.6)
        self.assertAlmostEqual(high['dx'], .25)
        self.assertAlmostEqual(high['altitude'], 24)
        self.assertAlmostEqual(parts[0].area, self.poly.area/2)

    def test_no_walls_on_artificial_tile_seam_and_only_one_shared_edge(self):
        boxes = {'a': shapely.box(-5, -5, 5, 0), 'b': shapely.box(-5, 0, 5, 5)}
        meshes = step.tiled_meshes(self.poly, self.estimate()[1], boxes)
        self.assertAlmostEqual(sum(m['areaM2'] for parts in meshes.values() for m in parts),
                               self.poly.area)
        for pair in meshes.values():
            for mesh in pair:
                self.assertEqual(len(mesh['wallsL93']), 3)
                self.assertEqual(len(mesh['interiorWallsL93']), 1)
                self.assertFalse(any(a[1] == b[1] == 0 for a, b in mesh['wallsL93']))
            self.assertEqual(pair[0]['interiorWallsL93'][0],
                             pair[1]['interiorWallsL93'][0][::-1])

    def test_an_isolated_high_return_stays_in_the_diagnostics(self):
        self.z[0] = 37.
        proof, _ = self.estimate()
        band = proof['bands'][0]
        self.assertEqual(band['supported'], band['points'] - 1)
        self.assertEqual(band['within30cm'], band['points'] - 1)
        self.assertEqual(proof['buildingPoints'], len(self.x))

    def test_reject_a_single_roof_or_a_third_level(self):
        saved = self.z.copy()
        self.z[:] = 24 + .15*self.x
        with self.assertRaises(ValueError):
            self.estimate()
        self.z[:] = np.where(self.x < -1.8, 28, saved)
        with self.assertRaises(ValueError):
            self.estimate()

    def test_reject_disagreement_between_flight_strips(self):
        shifted = (self.strips == 102) & (self.x >= 0) & (self.x < 1.6)
        self.z[shifted] = 21.6
        with self.assertRaises(ValueError):
            self.estimate()
        self.strips[self.strips == 102] = 60
        with self.assertRaises(ValueError):
            self.estimate()

    def test_reject_vegetation_ground_nodata_or_unobserved_half(self):
        for bad in [2, 5]:
            self.classes[self.x < -1] = bad
            with self.assertRaises(ValueError):
                self.estimate()
        self.classes[:] = 6
        with self.assertRaises(ValueError):
            self.estimate(self.y > -1)
        self.ground[0] = np.nan
        with self.assertRaises(ValueError):
            self.estimate()
