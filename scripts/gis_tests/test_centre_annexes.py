"""Synthetic, offline checks for the small-roof point index and acceptance rules."""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

import numpy as np
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import centre_lidar as lidar


# A 2 m square centred on the intersection of four kilometre tiles.
E, N = 894000, 6247000
WAYS = {'annex': box(E - 1, N - 1, E + 1, N + 1)}


def cloud():
    """One LAS-like chunk in integer centimetres, spanning two flight strips."""
    q = np.arange(-70, 71, 35, dtype=np.int32)
    dx, dy = np.meshgrid(q, q)
    p = np.recarray(q.size ** 2, dtype=[
        ('X', 'i4'), ('Y', 'i4'), ('Z', 'i4'), ('classification', 'u1'),
        ('point_source_id', 'u2'), ('synthetic', 'u1'), ('withheld', 'u1'),
    ])
    p.X = E * 100 + dx.ravel()
    p.Y = N * 100 + dy.ravel()
    p.Z = 3300
    p.classification = 6
    p.point_source_id = np.where(np.arange(len(p)) % 2, 42, 60)
    p.synthetic = p.withheld = 0
    return p


class AnnexTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.multiple(lidar, ORIGIN=(E - 5, N + 5), SIDE=20))
        self.ground = np.full((20, 20), 30, dtype=np.float32)
        self.points = cloud()

    def measure(self, *chunks, ways=WAYS):
        index = lidar.AnnexPoints(ways)
        for p in chunks:
            index.add(p)
        return index.measure(ways, self.ground)

    def test_four_tiles_and_two_strips_produce_one_order_independent_measurement(self):
        p = self.points
        chunks = [p[((p.X < E * 100) == west) & ((p.Y < N * 100) == south)]
                  for west in (True, False) for south in (True, False)]
        # 1.4 m square hull over a 1.6 m square inset. Z values are decimetres.
        expected = {'annex': [330, 300, 25, 77, 2, 0]}
        self.assertEqual(self.measure(*chunks), expected)
        self.assertEqual(self.measure(*reversed(chunks)), expected)
        self.assertEqual(self.measure(p[::-1]), expected)
        self.assertEqual(self.measure(chunks[0]), {})

    def test_nearest_dtm_node_must_be_finite_on_both_sides_of_seam(self):
        p = self.points
        index = lidar.AnnexPoints(WAYS)
        index.add(p)
        for i, j in [(9, 9), (11, 11), (10, 10)]:
            with self.subTest(node=(i, j)):
                self.ground[i, j] = np.nan
                self.assertEqual(index.measure(WAYS, self.ground), {})
                self.ground[i, j] = 30
        self.assertIn('annex', index.measure(WAYS, self.ground))

    def test_withheld_and_synthetic_returns_never_supply_support(self):
        p = self.points
        for flag in ('synthetic', 'withheld'):
            with self.subTest(flag=flag):
                marked = p.copy()
                marked[flag][:6] = 1
                self.assertEqual(self.measure(marked), {})
                self.assertEqual(self.measure(p, marked[:6]), self.measure(p))
        self.assertEqual(self.measure(), {})

    def test_raw_positions_reject_nearby_echoes_even_in_same_mask_cell(self):
        p = self.points
        fringe = p.copy()
        fringe.X = E * 100 + 81  # within footprint, but outside 20 cm inset
        fringe.Z = 4900
        neighbour = p.copy()
        neighbour.X += 250
        neighbour.Z += 100
        ways = {**WAYS, 'other': box(E + 1.5, N - 1, E + 3.5, N + 1)}
        self.assertEqual(self.measure(neighbour, fringe, p, ways=ways),
                         {'annex': [330, 300, 25, 77, 2, 0],
                          'other': [340, 300, 25, 77, 2, 0]})

    def test_no_wraparound_beyond_outer_grid(self):
        p = self.points
        for dx, dy in [(-600, 0), (0, 600), (600, 0), (0, -600)]:
            with self.subTest(dx=dx, dy=dy):
                shifted = p.copy()
                shifted.X += dx
                shifted.Y += dy
                self.assertEqual(self.measure(shifted), {})

    def test_two_independent_strips_each_need_five_echoes(self):
        p = self.points
        p.point_source_id[:] = 42
        self.assertEqual(self.measure(p), {})
        p.point_source_id[:4] = 60
        self.assertEqual(self.measure(p), {})
        p.point_source_id[4] = 60
        self.assertEqual(self.measure(p)['annex'][4], 2)

    def test_strip_medians_disagree_despite_small_overall_spread(self):
        p = self.points
        p.Z[p.point_source_id == 60] += 31
        self.assertEqual(self.measure(p), {})
        p.Z[p.point_source_id == 60] -= 2
        self.assertIn('annex', self.measure(p))

    def test_dispersion_vetoes_a_split_roof_even_if_strip_medians_agree(self):
        p = self.points
        p.Z[:5] -= 45
        p.Z[-5:] += 45
        self.assertEqual(self.measure(p), {})

    def test_roof_fraction_includes_other_classes_but_not_withheld_points(self):
        p = self.points
        others = p[:11].copy()
        others.classification = 5
        self.assertEqual(self.measure(p, others), {})  # 25/36 below 70 %
        others.withheld[0] = 1
        self.assertEqual(self.measure(p, others)['annex'][2], 25)

    def test_concentrated_echoes_and_too_narrow_buildings_are_rejected(self):
        p = self.points
        p.X = E * 100 + (p.X - E * 100) // 2
        self.assertEqual(self.measure(p), {})
        narrow = {'annex': box(E - .1, N - 1, E + .1, N + 1)}
        self.assertEqual(self.measure(p, ways=narrow), {})

    def test_hole_does_not_contribute_even_inside_the_convex_hull(self):
        p = self.points
        courtyard = box(E - .08, N - .08, E + .08, N + .08)
        ways = {'annex': WAYS['annex'].difference(courtyard)}
        result = self.measure(p, ways=ways)['annex']
        self.assertEqual(result[2], 24)
        # The expanded hole is omitted from both the hull and the inset area.
        self.assertEqual(result[3], 74)
        p.Z[12] = 5000
        self.assertEqual(self.measure(p, ways=ways)['annex'], result)

    def test_relative_height_limits_exclude_ground_and_tall_neighbours(self):
        for z in [3100, 3900]:
            with self.subTest(z=z):
                self.points.Z[:] = z
                self.assertEqual(self.measure(self.points), {})
