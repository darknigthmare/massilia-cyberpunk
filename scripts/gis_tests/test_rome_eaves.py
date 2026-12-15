"""Offline checks of held-out registration on a synthetic cadastral block."""
from pathlib import Path
import sys
import unittest

from shapely.affinity import translate
from shapely.geometry import box, mapping

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import rome_eaves as rome


class RegistrationTests(unittest.TestCase):
    def setUp(self):
        self.keys = list(rome.PAIRS)
        self.targets = sorted(rome.TARGETS)
        self.controls = sorted(set(self.keys) - rome.TARGETS)
        self.rnb = {key: f'RNB-{i}' for i, key in enumerate(self.keys)}
        self.rnb[self.targets[1]] = self.rnb[self.targets[0]]

    def test_four_targets_cannot_pull_the_control_median_towards_themselves(self):
        offsets = {key: (.98 + i * .005, -.01) for i, key in enumerate(self.controls)}
        offsets.update({key: (1.04, 0) for key in self.targets})
        for key in self.targets:
            dx, dy, votes = rome._registration(key, offsets, self.rnb)
            self.assertEqual((dx, dy), (1, -.01))
            self.assertCountEqual(votes, self.controls)
        for key in self.controls:
            _, _, votes = rome._registration(key, offsets, self.rnb)
            self.assertNotIn(key, votes)
            self.assertEqual(len(votes), 11)
            self.assertEqual(len({self.rnb[k] for k in votes}), 11)

    def test_duplicate_rnb_does_not_make_nine_independent_controls(self):
        self.rnb[self.controls[0]] = self.rnb[self.controls[1]]
        with self.assertRaisesRegex(ValueError, 'Too few'):
            rome._registration(self.targets[0], dict.fromkeys(self.keys, (1, 0)), self.rnb)

    def test_inconsistent_or_excessive_shift_is_rejected(self):
        offsets = dict.fromkeys(self.keys, (1, 0))
        offsets[self.targets[0]] = (1, .07)
        for values in (offsets, dict.fromkeys(self.keys, (1.11, 0))):
            with self.assertRaisesRegex(ValueError, 'Inconsistent'):
                rome._registration(self.targets[0], values, self.rnb)

    def block(self):
        # Two rows of nine and four rectangles have exactly 15 shared edges.
        # Every synthetic IGN polygon is one metre west of its OSM counterpart.
        features, fragments, native = [], {}, {}
        for i, key in enumerate(self.keys):
            x, y = 893530 + 5 * (i % 9), 6245920 + 8 * (i // 9)
            native[key] = box(x, y, x + 5, y + 8)
            fragments[key] = [{'building': 'yes'}]
            fields = dict(cleabs=rome.PAIRS[key], etat_de_l_objet='En service',
                          identifiants_rnb=self.rnb[key], hauteur=12 + i, altitude_minimale_sol=20,
                          precision_altimetrique=1, methode_d_acquisition_altimetrique='Corrélation')
            features.append(dict(properties=fields, geometry=mapping(translate(native[key], -1, 0))))
        return dict(dataset={'features': features}, fragments=fragments, native=native,
                    protected=set(), occupied=set())

    def test_registration_preserves_coordinates_and_accounts_for_unshifted_neighbours(self):
        args = self.block()
        before = args['native'].copy()
        rows, proof = rome.registered_eaves(**args)
        self.assertEqual(args['native'], before)
        self.assertEqual(set(rows), set(self.keys))
        for i, key in enumerate(self.keys):
            self.assertEqual(rows[key][:4], [12 + i, 20, rome.PAIRS[key], 1])
            self.assertAlmostEqual(proof[key]['originalIoU'], 4 / 6)
            self.assertEqual((proof[key]['precision'], proof[key]['method']), (1, 'Corrélation'))
        # The middle rectangle has a 1 m wide overlap on each side in the
        # original coordinates. Counting only aligned rivals would give 1.
        self.assertAlmostEqual(rows[self.keys[1]][4], 1 - 1 / 9)
        self.assertAlmostEqual(rows[self.keys[1]][5], 1 - 1 / 9)

    def test_lost_party_wall_or_unresolved_fragment_blocks_assignment(self):
        args = self.block()
        key = self.keys[0]
        building = args['native'][key]
        args['native'][key] = translate(building, -.01, 0)
        with self.assertRaisesRegex(ValueError, 'shared boundary'):
            rome.registered_eaves(**args)
        args['native'][key] = building
        # The fragment intersects the unshifted IGN polygon only.
        fragment = box(893529.1, 6245921, 893529.9, 6245923)
        args['fragments']['partial'] = [{'soma:metricGeometry': mapping(fragment)}]
        with self.assertRaisesRegex(ValueError, 'Unresolved'):
            rome.registered_eaves(**args)

    def test_both_directions_reject_competing_claims(self):
        args = self.block()
        building = args['native'][self.keys[0]]
        args['native']['osm-rival'] = building
        with self.assertRaisesRegex(ValueError, 'Insufficient'):
            rome.registered_eaves(**args)
        del args['native']['osm-rival']
        args['dataset']['features'].append(dict(properties={'cleabs': 'ign-rival'},
                                                geometry=mapping(building)))
        with self.assertRaisesRegex(ValueError, 'Insufficient'):
            rome.registered_eaves(**args)

    def test_protected_sources_and_missing_heights_are_never_replaced(self):
        key = self.keys[0]
        for conflict in ('protected', 'occupied', 'declared', 'missing'):
            with self.subTest(conflict=conflict), self.assertRaises(ValueError):
                args = self.block()
                if conflict == 'protected':
                    args['protected'].add(key)
                elif conflict == 'occupied':
                    args['occupied'].add(rome.PAIRS[key])
                elif conflict == 'declared':
                    args['fragments'][key][0]['height'] = '14'
                else:
                    args['dataset']['features'][0]['properties']['hauteur'] = None
                rome.registered_eaves(**args)
