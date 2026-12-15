"""Optional, offline GIS boundary cases. No source cache or full-size grid."""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

import numpy as np
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import camas_canopies
import centre_eaves
import centre_lidar


class SourcePriorityTests(unittest.TestCase):
    def test_protect_explicit_or_ambiguous_osm_data(self):
        for tag, value in (
            ('building', 'roof'), ('building:part', 'yes'), ('height', '12 m'),
            ('height', 'unknown'), ('min_height', '2'), ('roof:shape', 'hipped'),
            ('roof:height', '1'), ('parking', 'underground'), ('location', 'underground'),
            ('building:levels:underground', '1'), ('layer', '-1'), ('level', '2'),
            ('min_level', '2'), ('building:min_level', '1'), ('tunnel', 'yes'),
            ('abandoned:building', 'apartments'),
        ):
            with self.subTest(tag=tag, value=value):
                self.assertTrue(centre_eaves.protected_tags({'building': 'yes', tag: value}))

    def test_storey_counts_do_not_become_explicit_heights(self):
        tags = {'building': 'apartments', 'building:levels': '4', 'roof:levels': '1'}
        self.assertFalse(centre_eaves.protected_tags(tags))


class GridTests(unittest.TestCase):
    def setUp(self):
        # A 12 m square straddling the kilometre boundaries in both axes.
        self.west, self.north = 893995, 6247005
        self.enterContext(patch.multiple(centre_lidar, SIDE=24, ORIGIN=(self.west, self.north)))
        self.grid = centre_lidar.Grid()
        self.grid.ground.fill(30)
        # After a 75 cm inset, columns 4..7 and rows 4..8 are strictly inside.
        self.footprint = box(self.west + 1, self.north - 5, self.west + 4.5, self.north - 1)

    def fill(self, rows, cols, altitude=4000):
        i, j = np.mgrid[rows, cols]
        for _ in range(2):
            self.grid.add(self.west * 100 + j.ravel() * 50,
                          self.north * 100 - i.ravel() * 50,
                          np.full(i.size, altitude, dtype=np.int32))

    def test_centimetres_from_neighbouring_tiles_share_the_nearest_node(self):
        seam_x, seam_y = 89400000, 624700000
        for dx, dy, z in [(-24, 24, 4100), (24, -24, 4200), (25, -25, 4300)]:
            self.grid.add(np.array([seam_x + dx]), np.array([seam_y + dy]), np.array([z]))
        self.assertEqual(self.grid.count[10, 10], 2)
        self.assertEqual(self.grid.total[10, 10], 8300)
        self.assertEqual(self.grid.low[10, 10], 4100)
        self.assertEqual(self.grid.high[10, 10], 4200)
        self.assertEqual(self.grid.count[11, 11], 1)
        self.assertEqual(self.grid.count.sum(), 3)

    def test_outside_nodes_do_not_wrap_and_crossing_footprints_are_rejected(self):
        self.grid.add(self.west * 100 + np.array([-26, 1175]),
                      self.north * 100 - np.array([0, 0]), np.array([4000, 4000]))
        self.assertEqual(self.grid.count.sum(), 0)
        self.fill(slice(0, 24), slice(0, 24))
        edge = box(self.west - 2, self.north - 6, self.west + 5, self.north - 1)
        self.assertIsNone(self.grid.measure(edge))

    def test_nodata_and_single_hits_count_against_the_70_percent_threshold(self):
        self.fill(slice(4, 9), slice(4, 8))
        self.grid.ground[4, 4:8] = np.nan
        self.grid.count[5, 4:6] = 1
        self.assertEqual(self.grid.measure(self.footprint), [400, 300, 28, 14, 20, 0])
        self.grid.ground[5, 6] = np.nan
        self.assertIsNone(self.grid.measure(self.footprint))

    def test_twelve_usable_nodes_required_even_at_high_coverage(self):
        tiny = box(self.west + 1, self.north - 4.5, self.west + 4, self.north - 1)
        self.fill(slice(4, 8), slice(4, 7))
        self.assertEqual(self.grid.measure(tiny), [400, 300, 24, 12, 12, 0])
        self.grid.ground[5, 5] = np.nan
        self.assertIsNone(self.grid.measure(tiny))

    def test_vertical_spread_inside_one_node_discards_only_that_node(self):
        self.fill(slice(4, 9), slice(4, 8))
        self.grid.add(self.west * 100 + np.array([200, 250]),
                      self.north * 100 - np.array([200, 200]), np.array([4150, 4151]))
        self.assertEqual(self.grid.measure(self.footprint), [400, 300, 39, 19, 20, 0])

    def test_two_disjoint_roof_altitudes_cannot_form_one_proxy(self):
        self.fill(slice(4, 9), slice(4, 6), 4000)
        self.fill(slice(4, 9), slice(6, 8), 4800)
        self.assertIsNone(self.grid.measure(self.footprint))

    def test_repeated_flight_strip_does_not_outweigh_other_nodes(self):
        self.fill(slice(4, 9), slice(4, 8))
        self.fill(slice(4, 5), slice(4, 5), 4100)
        self.grid.add(np.full(100, self.west * 100 + 200),
                      np.full(100, self.north * 100 - 200), np.full(100, 4100))
        self.assertEqual(self.grid.measure(self.footprint), [400, 300, 142, 20, 20, 0])

    def test_invalid_relative_heights_are_rejected(self):
        self.fill(slice(4, 9), slice(4, 8))
        for ground in (38.1, -111):
            with self.subTest(ground=ground):
                self.grid.ground.fill(ground)
                self.assertIsNone(self.grid.measure(self.footprint))

    def test_courtyard_returns_and_external_edges_are_excluded(self):
        outer = box(self.west, self.north - 10, self.west + 10, self.north)
        hole = box(self.west + 2, self.north - 8, self.west + 8, self.north - 2)
        building = outer.difference(hole)
        self.fill(slice(0, 24), slice(0, 24))
        baseline = self.grid.measure(building)
        self.assertIsNotNone(baseline)
        self.assertLess(baseline[4], self.grid.measure(outer)[4])
        self.grid.ground[4:17, 4:17] = np.nan
        self.grid.ground[:2] = np.nan
        self.assertEqual(self.grid.measure(building), baseline)
        self.assertIsNone(self.grid.measure(outer))


class CanopyTests(unittest.TestCase):
    def setUp(self):
        self.polygon = box(0, 0, 5, 2)
        points = [(x + .5, y + .5) for x in np.arange(0, 4.1, .4)
                  for y in np.arange(0, 1.1, .2)]
        control = [(x, -1.) for x in np.linspace(0, 5, 300)]
        self.xy = np.array(points + control)
        self.heights = np.r_[np.full(len(points), 2.7), np.zeros(len(control))]
        self.classes = np.where(self.heights > 0, 5, 2)
        self.strips = np.where(np.arange(len(self.xy)) % 2, 42, 60)

    def estimate(self):
        return camas_canopies._estimate('fixture', self.polygon, self.xy,
                                       32 + self.heights, self.heights, self.classes, self.strips)

    def test_planar_agreement_retains_high_vegetation_class(self):
        row = self.estimate()
        self.assertEqual(row['height'], 2.7)
        self.assertEqual(row['classification'], 5)
        self.assertEqual(row['strips'], 2)
        self.assertEqual(row['controlPoints'], 300)

    def test_neighbouring_echo_in_the_same_band_vetoes_estimate(self):
        self.heights[-1] = 2.7
        with self.assertRaisesRegex(ValueError, 'control ring'):
            self.estimate()

    def test_strip_disagreement_vetoes_estimate(self):
        self.heights[(self.heights > 0) & (self.strips == 60)] += .1
        with self.assertRaisesRegex(ValueError, 'strip heights disagree'):
            self.estimate()

    def test_spatially_concentrated_echoes_veto_estimate(self):
        self.xy[self.heights > 0, 0] *= .5
        with self.assertRaisesRegex(ValueError, 'too concentrated'):
            self.estimate()
