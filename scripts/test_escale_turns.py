"""Offline checks for Cap. Run python3 -m unittest scripts.test_escale_turns."""
import hashlib
import json
import math
import unittest

if __package__:
    from . import escale_turns as layer
else:
    import escale_turns as layer


class TurnsTests(unittest.TestCase):
    def setUp(self):
        # The true connector at (40,0) was omitted during simplification.
        self.route = dict(way=1, points=[(0, 0), (20, 0), (60, 0)])
        self.roads = {2: [[(40, -80), (40, 100)]]}
        self.ways = {1: ([10, 11, 12], {}), 2: ([20, 11, 22], {})}
        self.nodes = {11: ((40, 0), {}), 20: ((40, -80), {}), 22: ((40, 100), {})}

    def branches(self, blocked=()):
        return list(layer.turns(self.route, self.roads, self.ways, self.nodes, blocked))

    def test_real_node_and_oneway(self):
        self.assertEqual(len(self.branches()), 2)
        for flag, end in [('yes', 60), ('-1', -60)]:
            self.ways[2][1]['oneway'] = flag
            item, = self.branches()
            self.assertEqual(item['at'], 40)
            self.assertEqual(item['node'], 11)
            self.assertEqual(item['points'], [[40, 0], [40, end]])

    def test_geometric_crossing_alone_never_connects(self):
        self.ways[2][0][1] = 100
        self.nodes[100] = self.nodes[11]
        self.assertEqual(self.branches(), [])

    def test_far_projection_and_dangerous_roads(self):
        self.nodes[11] = ((40, 4), {})
        self.assertEqual(self.branches(), [])
        self.nodes[11] = ((40, 0), {'highway': 'mini_roundabout'})
        self.assertEqual(self.branches(), [])
        self.nodes[11] = ((40, 0), {})
        for key, value in (('bridge', 'yes'), ('access', 'private'), ('oneway', 'reversible'),
                           ('junction', 'roundabout'), ('tunnel', 'yes'), ('ford', 'yes')):
            self.ways[2] = ([20, 11, 22], {key: value})
            self.assertEqual(self.branches(), [])

    def test_restrictions_and_barriers(self):
        for via in [('n', 11, 'via'), ('w', 2, 'via')]:
            blocked = layer.restricted_nodes([('w', 1, 'from'), via], self.ways, {1})
            self.assertEqual(self.branches(blocked), [])
        self.ways[2][0].insert(2, 21)
        self.nodes[21] = ((40, 30), {'barrier': 'gate'})
        self.assertEqual(self.branches()[0]['points'][-1], [40, 25])

    def test_shipped_candidates(self):
        payload = json.loads((layer.DATA / 'escale-turns.json').read_bytes())
        raw = (layer.DATA / 'escale-routes.json').read_bytes()
        routes = json.loads(raw)
        self.assertEqual(payload['source']['routesSha256'], hashlib.sha256(raw).hexdigest())
        self.assertEqual(set(payload['towns']), set(layer.PATROLS))
        for code, candidates in payload['towns'].items():
            self.assertTrue(candidates)
            self.assertEqual(candidates, sorted(candidates, key=lambda x: x['at']))
            for turn in candidates:
                with self.subTest(code=code, way=turn['way']):
                    self.assertNotEqual(turn['way'], routes[code]['way'])
                    points = turn['points']
                    gap, _, _, at = layer.project(points[0], routes[code]['points'])
                    self.assertAlmostEqual(at, turn['at'], places=5)
                    self.assertLessEqual(gap, 3.00001)
                    length = sum(map(math.dist, points, points[1:]))
                    self.assertGreater(length, 0)
                    self.assertLessEqual(length, 60.00001)


if __name__ == '__main__':
    unittest.main()
