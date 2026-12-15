"""Geometric and measurement checks on the two Camas roof medians."""
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock

from shapely import Polygon

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from camas_wings import GEOMETRY, derive_wings

# Rounded Lambert-93 corners from the OSM parcel, before cutting the outline.
CORNERS = [(108.957, 84.772), (106.041, 84.483), (105.728, 88.389),
           (105.634, 89.342), (108.541, 89.631), (108.468, 90.440),
           (119.243, 91.690), (118.755, 97.058), (114.376, 96.280),
           (109.894, 95.655), (107.404, 95.279), (98.658, 93.847),
           (99.737, 83.681), (100.613, 75.411), (109.679, 76.219)]
PARENT = Polygon([(894000+x, 6247000+y) for x, y in CORNERS])
TAGS = {'soma:geometry_sha256': GEOMETRY, 'building': 'apartments',
        'building:levels': '3', 'roof:levels': '1'}
MAIN = [456, 338, 3296, 396, 418, 14]
LOW = [395, 331, 948, 162, 178, 12]


class CamasWingsTests(unittest.TestCase):
    def test_partition_has_one_reversed_joint_and_two_independent_measurements(self):
        for parent in (PARENT, PARENT.normalize()):
            grid = Mock()
            grid.measure.side_effect = [MAIN, LOW]
            body, wing = derive_wings(grid, parent, TAGS)['parts']
            self.assertEqual(body['sample'], MAIN)
            self.assertEqual(wing['sample'], LOW)
            a, b = [call.args[0] for call in grid.measure.call_args_list]
            self.assertAlmostEqual(a.union(b).symmetric_difference(parent).area, 0)
            self.assertEqual(a.intersection(b).area, 0)
            self.assertAlmostEqual(a.area, 144.84, delta=.02)
            self.assertAlmostEqual(b.area, 72.12, delta=.02)
            edge, = body['mesh']['interiorWallsL93']
            self.assertEqual(wing['mesh']['interiorWallsL93'], [edge[::-1]])

    def test_never_extend_one_median_to_a_missing_or_unreliable_wing(self):
        for low in (None, LOW[:3]+[159, 178, 12], LOW[:5]+[21],
                    [420, *LOW[1:]], [395, 324, *LOW[2:]]):
            grid = Mock()
            grid.measure.side_effect = [MAIN, low]
            with self.subTest(sample=low), self.assertRaises(ValueError):
                derive_wings(grid, PARENT, TAGS)

    def test_geometry_binding_and_declared_levels(self):
        grid = Mock()
        for change in ({'soma:geometry_sha256': 'other'}, {'building:levels': '4'}):
            with self.assertRaises(ValueError):
                derive_wings(grid, PARENT, TAGS | change)
        grid.measure.assert_not_called()
