"""Check partial courtyard coverage using independent synthetic flight strips."""
import json
from pathlib import Path
import sys
import unittest

import numpy as np
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from rome_partial import dominant_plane
from rome_patch import patch


class RoofPatchTests(unittest.TestCase):
    def setUp(self):
        self.poly = shapely.box(-4, -4, 4, 4)
        east, north = np.meshgrid(*[np.linspace(-3.2, 3.2, 20)]*2)
        self.x = np.tile(east.ravel(), 3)
        self.y = np.tile(north.ravel(), 3)
        self.z = np.where(self.x > 0, 24 + .25*self.x, 22 - .31*self.x)
        self.strips = np.repeat([43, 60, 102], east.size)
        self.classes = np.where(self.x > 0, 6, 1)
        self.ground = np.full(len(self.x), 20.)

    def estimate(self, order=slice(None)):
        arrays = self.x, self.y, self.z, self.classes, self.strips, self.ground
        return patch(self.poly, [a[order] for a in arrays], dominant_plane, .75)

    def test_recover_only_supported_side_regardless_of_sample_order(self):
        result = self.estimate()
        self.assertEqual(result, self.estimate(slice(None, None, -1)))
        self.assertEqual(result, json.loads(json.dumps(result, allow_nan=False)))
        self.assertFalse(result['coverageEligible'])
        self.assertEqual(result['centre'], [0., 0.])
        self.assertEqual((result['dx'], result['dy'], result['altitude']), (.25, 0., 24.))
        self.assertEqual((result['offset'], result['area']), (0., 32.))
        self.assertEqual((result['points'], result['totalPoints']), (600, 600))
        self.assertTrue(85 <= result['coverage'] < 100)
        self.assertEqual([b['within30'] for b in result['bands']], [200]*3)
        # The unknown half can change elevation without changing the estimate.
        self.z[self.classes == 1] += 1.
        self.assertEqual(self.estimate(), result)

    def test_unclassified_outlier_in_held_patch_counts_against_accuracy(self):
        self.classes[-1] = 1
        self.z[-1] = 35.
        result = self.estimate()
        self.assertEqual((result['points'], result['totalPoints']), (599, 600))
        band = result['bands'][-1]
        self.assertEqual((band['points'], band['within30']), (200, 199))

    def test_strip_bias_rejected_even_when_pooled_residual_is_small(self):
        self.z[self.strips == 43] += .20
        # Pooled least squares absorbs 1/3 of the bias, leaving 13.3 cm.
        with self.assertRaisesRegex(ValueError, 'held-out'):
            self.estimate()

    def test_reject_flat_or_unsupported_extension(self):
        saved = self.z.copy()
        self.z[:] = 24
        with self.assertRaises(ValueError):
            self.estimate()
        self.z[:] = saved
        self.y *= .5
        with self.assertRaisesRegex(ValueError, 'coverage'):
            self.estimate()

    def test_reject_missing_strip_support_ground_and_invalid_dtm(self):
        self.strips[self.strips == 43] = 60
        with self.assertRaises(ValueError):
            self.estimate()
        self.strips[:400] = 43
        self.classes[0] = 2
        with self.assertRaises(ValueError):
            self.estimate()
        self.classes[0] = 1
        self.ground[-1] = np.nan
        with self.assertRaises(ValueError):
            self.estimate()
