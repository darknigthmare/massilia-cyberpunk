import unittest

from centre_fidelity import coverage, priorities


class CentreTest(unittest.TestCase):
    def test_duplicates_and_estimates(self):
        props = {"soma:layer": "buildings", "canonical_id": "a", "roof:shape": "flat",
                 "building:levels": "3"}
        vector = {"cellId": "A", "featureCollection": {"features": [{"properties": props}]}}
        surfaces = {
            "buildings": {"a": {"heightSource": "ign-bdtopo-height",
                                "decision": "accepted-conservative-match",
                                "heightKind": "eaves"}},
            "roadMetadata": {
                "x": {"widthSource": "estimated-from-class"},
                "y": {"widthSource": "osm-width", "invalidWidth": False},
                "z": {"widthSource": "osm-width", "invalidWidth": True},
            },
        }
        rows, cells, ign, heights, levels = coverage([(vector, surfaces),
                                     (dict(vector, cellId="B"), surfaces)])
        self.assertEqual(list(rows.values()), [(1, 1), (1, 1), (1, 3)])
        self.assertEqual(cells, {"A": {"a"}, "B": {"a"}})
        self.assertEqual(ign, {"a"})
        self.assertEqual(heights, set())
        self.assertEqual(levels, {"a"})

    def test_areas_are_summed_across_clipped_fragments(self):
        def tile(cell, size):
            p = {"soma:layer": "buildings", "canonical_id": "shared", "soma:mesh53": [{"areaM2": size}]}
            return ({"cellId": cell, "featureCollection": {"features": [{"properties": p}]}},
                    {"buildings": {}, "roadMetadata": {}})

        areas, cell_areas = {}, {}
        rows, *_ = coverage([tile("west", 18), tile("east", 31)], areas, cell_areas)
        self.assertEqual(areas, {"shared": 49})
        self.assertEqual(cell_areas, {"west": {"shared": 18}, "east": {"shared": 31}})
        self.assertEqual(next(iter(rows.values())), (0, 1))

    def test_exclude_complete_and_empty_then_rank_by_ratio(self):
        cells = {"empty": set(), "full": {1}, "b": {1, 3},
                 "a": {2, 4}, "c": {1, 2, 3}}
        ranked = priorities(cells, {1, 2})
        self.assertEqual([row[1] for row in ranked], ["c", "a", "b"])
        self.assertEqual(ranked[0][-1], {3})

    def test_orphan_reference_rejected(self):
        vector = {"cellId": "A", "featureCollection": {"features": []}}
        surfaces = {"roadMetadata": {}, "buildings": {"unknown": {
            "heightSource": "ign-bdtopo-height", "decision": "accepted-conservative-match",
            "heightKind": "eaves"}}}
        with self.assertRaisesRegex(ValueError, "hors inventaire"):
            coverage([(vector, surfaces)])
