"""Independent controls for straight ridges sampled on a Lambert-93 grid."""
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
import sys
import tempfile
import unittest

import numpy as np
import shapely

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from centre_gables import fit_gable
from centre_lidar import export_gable_errors


EAST, NORTH = 893568, 6246150
FOOTPRINT = shapely.box(EAST - 6, NORTH - 5, EAST + 6, NORTH + 5)
u, v = np.meshgrid(np.arange(-10, 11)/2, np.arange(-8, 9)/2)
X, Y = EAST + u.ravel(), NORTH + v.ravel()
DROP = np.abs(.28*(X - EAST - .25) + .084*(Y - NORTH))
ROOF = 39 - DROP
TILTED = 39 - .30*np.abs(X - EAST) + .092*(X - EAST) + .032*(Y - NORTH)


class GableTests(unittest.TestCase):
    def test_off_centre_rotated_gable_and_sample_order(self):
        profile = fit_gable(FOOTPRINT, X, Y, ROOF, 22)
        self.assertEqual(profile, dict(east=893568.229, north=6246150.069, altitude=39.,
                                       dx=.28, dy=.084, low=36.83, high=39., heldP95=0.))
        self.assertEqual(fit_gable(FOOTPRINT, X[::-1], Y[::-1], ROOF[::-1], 22), profile)
        recovered = profile['altitude'] - np.abs(profile['dx']*(X - profile['east']) +
                                                  profile['dy']*(Y - profile['north']))
        np.testing.assert_allclose(recovered, ROOF, atol=.0002, rtol=0)

    def test_ridge_on_sample_centres(self):
        profile = fit_gable(FOOTPRINT, X, Y, 39 - .30*np.abs(X - EAST), 22)
        self.assertEqual(profile['east'], EAST)
        self.assertEqual(profile['low'], 37.2)
        self.assertEqual(profile['heldP95'], 0.)

    def test_prefer_valid_symmetric_fit_even_if_independent_planes_fit_better(self):
        z = 39 - .30*np.abs(X - EAST) + .055*(X - EAST)
        profile = fit_gable(FOOTPRINT, X, Y, z, 22)
        self.assertNotIn('tiltX', profile)
        self.assertNotIn('tiltY', profile)
        self.assertEqual(profile['heldP95'], .166)

    def test_asymmetric_pitches_and_ridge_endpoint_extrema(self):
        profile = fit_gable(FOOTPRINT, X, Y, TILTED, 22)
        # The highest point is on the north wall midway between vertices.
        self.assertEqual(profile, dict(east=EAST, north=NORTH, altitude=39.,
                                       dx=.30, dy=0., tiltX=.092, tiltY=.032,
                                       low=36.49, high=39.16, heldP95=0.))
        self.assertIsNone(fit_gable(FOOTPRINT, X, Y, TILTED, 34.8))

    def test_tilted_off_centre_rotated_ridge_and_sample_order(self):
        z = ROOF + .08*(X - EAST) + .04*(Y - NORTH)
        profile = fit_gable(FOOTPRINT, X, Y, z, 22)
        self.assertEqual(profile, fit_gable(FOOTPRINT, X[::-1], Y[::-1], z[::-1], 22))
        self.assertEqual(profile['altitude'], 39.021)
        self.assertEqual(profile['high'], 39.10)
        x, y = X - profile['east'], Y - profile['north']
        recovered = (profile['altitude'] + profile['tiltX']*x + profile['tiltY']*y -
                     np.abs(profile['dx']*x + profile['dy']*y))
        np.testing.assert_allclose(recovered, z, atol=.001, rtol=0)

    def test_reject_excessive_pitch_imbalance_or_crest_grade(self):
        for tx, ty in ((.11, .01), (.08, .049)):
            z = 39 - .30*np.abs(X - EAST) + tx*(X - EAST) + ty*(Y - NORTH)
            self.assertIsNone(fit_gable(FOOTPRINT, X, Y, z, 22))

    def test_tilted_model_checked_on_held_cells_and_exported_only_once(self):
        errors = []
        profile = fit_gable(FOOTPRINT, X, Y, TILTED, 22, errors=errors)
        self.assertIn('tiltX', profile)
        self.assertEqual(len(errors), 5)
        self.assertEqual(errors[0], len(X))
        self.assertAlmostEqual(errors[2], 0.)
        held = (X // 2) % 2 + 2*((Y // 2) % 2) == 0
        self.assertEqual(fit_gable(FOOTPRINT, X, Y, TILTED + .17*held, 22)['heldP95'], .17)
        errors = []
        self.assertIsNone(fit_gable(FOOTPRINT, X, Y, TILTED + .19*held, 22, errors=errors))
        self.assertEqual(errors, [])

    def test_weighted_retry_refits_each_group_and_keeps_all_cells(self):
        for roof in (ROOF, TILTED):
            z = roof.copy()
            z[0] += .47
            errors = []
            profile = fit_gable(FOOTPRINT, X, Y, z, 22, errors=errors)
            self.assertEqual(profile, fit_gable(FOOTPRINT, X[::-1], Y[::-1], z[::-1], 22))
            u, v = X - profile['east'], Y - profile['north']
            predicted = (profile['altitude'] + profile.get('tiltX', 0)*u + profile.get('tiltY', 0)*v
                         - np.abs(profile['dx']*u + profile['dy']*v))
            self.assertLessEqual(np.abs(predicted - z).max(), .45)
            self.assertLessEqual(np.percentile(np.abs(predicted - z), 95), .15)
            self.assertLessEqual(profile['heldP95'], .18)
            self.assertEqual(errors[0], len(z))
            # When the first pixel is withheld the remaining points reconstruct
            # its unperturbed height. Its full discrepancy counts in the sum.
            self.assertGreaterEqual(errors[2], .47 - 1.e-8)
            z[0] += .10
            self.assertIsNone(fit_gable(FOOTPRINT, X, Y, z, 22))

    def test_block_error_fails_when_pooled_residual_looks_acceptable(self):
        held = np.floor(X/2) % 2 + 2*(np.floor(Y/2) % 2) == 0
        profile = fit_gable(FOOTPRINT, X, Y, ROOF + .16*held, 22)
        self.assertEqual(profile['heldP95'], .16)
        # The withheld group is 19 cm too high. Absorbing its mean offset
        # in a pooled fit could hide that error under the 15 cm cutoff.
        self.assertLess(np.percentile(np.abs(.19*(held - held.mean())), 95), .15)
        self.assertIsNone(fit_gable(FOOTPRINT, X, Y, ROOF + .19*held, 22))

    def test_held_errors_use_training_only_and_preserve_profile(self):
        errors = []
        profile = fit_gable(FOOTPRINT, X, Y, ROOF, 22, errors=errors)
        self.assertEqual(profile, fit_gable(FOOTPRINT, X, Y, ROOF, 22))
        folds = (X // 2) % 2 + 2*((Y // 2) % 2)
        flat = np.concatenate([np.abs(ROOF[folds == i] - np.median(ROOF[folds != i]))
                               for i in range(4)])
        self.assertNotAlmostEqual(flat.mean(), np.abs(ROOF - np.median(ROOF)).mean())
        np.testing.assert_allclose(errors, [len(X), flat.sum(), 0, flat.mean(), 0], atol=1e-9)
        # A failed hold-out must not contribute any observations to the export.
        errors = []
        self.assertIsNone(fit_gable(FOOTPRINT, X, Y, ROOF + .19*(folds == 0), 22, errors=errors))
        self.assertEqual(errors, [])

    def test_export_weights_by_cell_and_excludes_filtered_roofs(self):
        rows = {'a': [100, 40, 3, .4, .03], 'b': [300, 60, 15, .2, .05]}
        output = StringIO()
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'errors.json'
            with redirect_stdout(output):
                export_gable_errors(path, rows, {**rows, 'excluded': [50, 50, 5, 1, .1]})
            self.assertEqual(json.loads(path.read_text(encoding='utf-8')), rows)
            with self.assertRaises(FileExistsError):
                export_gable_errors(path, rows, rows)
        self.assertIn('400 mailles', output.getvalue())
        self.assertIn('0.250000 m', output.getvalue())
        self.assertIn('0.045000 m', output.getvalue())

    def test_reject_missing_wing_and_unobserved_ridge(self):
        for mask in (X >= EAST + 2, DROP > .20):
            self.assertIsNone(fit_gable(FOOTPRINT, X[mask], Y[mask], ROOF[mask], 22))

    def test_reject_sparse_and_rank_deficient_clouds(self):
        self.assertIsNone(fit_gable(FOOTPRINT, X[:71], Y[:71], ROOF[:71], 22))
        self.assertIsNone(fit_gable(FOOTPRINT, X, X, ROOF, 22))

    def test_reject_valley_plane_flat_and_too_steep(self):
        for z in (39 + DROP, 39 + .32*(X - EAST), np.full(len(X), 39.), 39 - 2.2*DROP):
            self.assertIsNone(fit_gable(FOOTPRINT, X, Y, z, 22))

    def test_reject_height_outliers_and_invalid_clearance(self):
        spike = ROOF.copy()
        spike[23] += .60
        self.assertIsNone(fit_gable(FOOTPRINT, X, Y, spike, 22))
        self.assertIsNone(fit_gable(FOOTPRINT, X, Y, ROOF, 36))
        self.assertIsNone(fit_gable(FOOTPRINT, X, Y, ROOF + 140, 22))

    def test_reject_unsupported_extensions_courtyard_and_notched_crest(self):
        hole = shapely.box(EAST - .5, NORTH - .5, EAST + .5, NORTH + .5)
        notch = shapely.box(EAST - 1, NORTH - .5, EAST + 7, NORTH + .5)
        for polygon in (FOOTPRINT.buffer(3), FOOTPRINT - hole, FOOTPRINT - notch):
            mask = shapely.contains_xy(polygon, X, Y)
            self.assertIsNone(fit_gable(polygon, X[mask], Y[mask], ROOF[mask], 22))
