import unittest

from centre_heights import Building, NEIGHBOURS, estimate


class LocalHeightsTest(unittest.TestCase):
    def test_fragment_area_and_centroid_use_every_triangle(self):
        item = Building('osm/way/1', {'building': 'yes'}, 'geom')
        item.add_mesh({'trianglesL93': [[[0, 0], [8, 0], [0, 4]]]})
        item.add_mesh({'trianglesL93': [[[8, 4], [8, 0], [0, 4]]]})
        item.finish_centroid()
        self.assertEqual(item.area, 32)
        self.assertEqual((item.east, item.north), (4, 2))
        self.assertEqual(item.group(), 'yes/area/1')

    def test_holdout_excludes_all_overlapping_cells_and_requires_support(self):
        item = Building('target', {}, 'geom', cells={'A', 'B'})
        neighbours = [Building(str(i), {}, 'geom', height=10+i, cells={'C'}, east=i+1)
                      for i in range(NEIGHBOURS)]
        overlap = Building('other', {}, 'geom', height=1, cells={'B', 'D'})
        far = Building('far', {}, 'geom', height=2, cells={'E'}, east=500)
        self.assertEqual(estimate(item, [overlap, far, *neighbours], exclude_cells=True), 20)
        self.assertIsNone(estimate(item, [overlap, *neighbours[:-1]], exclude_cells=True))

    def test_no_inference_over_dimensions_parts_or_shelters(self):
        tags = {'building': 'apartments', 'building:levels': '4'}
        self.assertEqual(Building('a', tags, 'g', area=80).group(), 'apartments/levels/4')
        for key in ('height', 'building:part', 'min_height', 'roof:height', 'amenity', 'wall'):
            with self.subTest(key=key):
                self.assertIsNone(Building('a', {**tags, key: 'yes'}, 'g', area=80).group())
