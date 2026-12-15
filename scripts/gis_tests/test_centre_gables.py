"""Independent controls for a symmetric gable sampled on a Lambert-93 grid."""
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
