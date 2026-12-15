"""Small independent examples for the annex next to a taller roof."""
from pathlib import Path
import sys
import unittest

import numpy as np
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import rome_edge


class EdgeTests(unittest.TestCase):
    def setUp(self):
        self.target = box(0, 0, 26, 6)
        self.neighbour = box(0, -6, 26, 0)
        # Uniform lower samples plus an overhanging high plane. The flight
        # strips have deliberately different offsets and sampling densities.
        u, v = np.meshgrid(np.arange(1, 25.1, .50), np.arange(1.1, 5.2, .50))
        x, y = np.meshgrid(np.arange(1, 25.1, .25), [-.9, -.6, .3, .6, .8])
        self.x = np.tile(np.r_[u.ravel(), x.ravel()], 3)
        self.y = np.tile(np.r_[v.ravel(), y.ravel()], 3)
        self.band = np.repeat([10, 20, 30], u.size+x.size)
        self.z = np.where(self.y > 1, 28., 36. - .25*self.y) + (self.band-20)*.003
        self.ground = np.full_like(self.z, 23.)
        self.classes = np.full_like(self.band, 6)

    def estimate(self, order=slice(None)):
        arrays = (self.x, self.y, self.z, self.classes, self.band, self.ground)
        return rome_edge.estimate(self.target, self.neighbour, [a[order] for a in arrays], .75)

    def test_partial_even_with_consistent_strips_and_no_other_returns(self):
        estimate = self.estimate()
        self.assertFalse(estimate['coverageEligible'])
        self.assertEqual(estimate['height'], 5.)
        self.assertEqual(estimate['points'], 3*49*9)
        self.assertEqual(estimate['rejected'], 3*97)
        self.assertEqual(estimate, self.estimate(slice(None, None, -1)))
        self.assertTrue(all(b['adjoiningPlane']['slope'] == -.25 for b in estimate['strips']))

    def test_no_adjoining_or_uncorroborated_plane(self):
        self.classes[self.y < 0] = 1
        with self.assertRaises(ValueError):
            self.estimate()
        self.classes[:] = 6
        self.z[self.y < 0] -= .85
        with self.assertRaises(ValueError):
            self.estimate()

    def test_interior_tower_not_a_shared_edge(self):
        self.z[(self.y > 2) & (self.x < 1.5)] = 36
        with self.assertRaises(ValueError):
            self.estimate()

    def test_sparse_or_disagreeing_strips(self):
        self.z[(self.band == 30) & (self.y > 1)] += .8
        with self.assertRaises(ValueError):
            self.estimate()
        self.band[self.band == 30] = 20
        with self.assertRaises(ValueError):
            self.estimate()

    def test_ground_and_unrelated_footprints_fail(self):
        self.classes[0] = 2
        with self.assertRaises(ValueError):
            self.estimate()
        self.classes[0] = 6
        self.neighbour = box(0, -6, 26, -.05)
        with self.assertRaises(ValueError):
            self.estimate()

    def test_dense_patch_does_not_outvote_the_grid(self):
        xy = np.array([[0, 0]]*20 + [[.5, 0], [1., 0]])
        elevations = np.array([3.]*20 + [8., 8.])
        self.assertEqual(np.median(rome_edge._grid(xy, elevations)), 8.)
