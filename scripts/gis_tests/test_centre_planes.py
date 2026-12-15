"""Synthetic roof planes in Lambert-93 metres. No LiDAR cache required."""
from pathlib import Path
import sys
import unittest

import numpy as np
from shapely.geometry import box

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from centre_planes import fit_plane


E, N = 894000, 6247000
ROOF = box(E - 4, N - 4, E + 4, N + 4)


class PlaneTests(unittest.TestCase):
    def setUp(self):
        # One sample per square metre, sixteen in each spatial holdout.
        east, north = np.meshgrid(np.arange(-3.5, 4), np.arange(-3.5, 4))
        self.x = E + east.ravel()
        self.y = N + north.ravel()
        self.z = 40 + .2 * east.ravel() - .1 * north.ravel()

    def test_recovers_local_slope_and_boundary_extrema_independent_of_order(self):
        expected = dict(east=E, north=N, altitude=40, dx=.2, dy=-.1,
                        low=38.8, high=41.2, heldP95=0)
        for order in (slice(None), slice(None, None, -1)):
            self.assertEqual(fit_plane(ROOF, self.x[order], self.y[order], self.z[order], 20),
                             expected)

    def test_exactly_48_distributed_returns_are_sufficient(self):
        keep = np.flatnonzero(np.arange(64) % 4)
        for size in (48, 47):
            ids = keep[:size]
            result = fit_plane(ROOF, self.x[ids], self.y[ids], self.z[ids], 20)
            self.assertEqual(result is not None, size == 48)

    def test_returns_on_a_line_or_at_constant_altitude_have_no_slope_evidence(self):
        self.assertIsNone(fit_plane(ROOF, self.x, np.full(64, N), self.z, 20))
        self.assertIsNone(fit_plane(ROOF, self.x, self.y, np.full(64, 40.), 20))

    def test_missing_or_sparse_spatial_holdout_is_rejected(self):
        # Remove all but 0, 3 or 4 of the samples from the same group.
        # The smaller outline keeps every corner within 2 m of the hull.
        outline = box(E - 3.5, N - 3.5, E + 3.5, N + 3.5)
        group = ((self.x % 4) < 2) & ((self.y % 4) < 2)
        for count in (0, 3, 4):
            keep = ~group
            keep[np.flatnonzero(group)[:count]] = True
            result = fit_plane(outline, self.x[keep], self.y[keep], self.z[keep], 20)
            self.assertEqual(result is not None, count == 4)

    def test_block_bias_can_pass_full_fit_but_fail_spatial_prediction(self):
        # Orthogonal checkerboard errors leave the full fit unchanged.
        # Holding out each group amplifies the residual past 18 cm at 14 cm bias.
        signs = np.where((self.x % 4 < 2) == (self.y % 4 < 2), 1., -1.)
        small = fit_plane(ROOF, self.x, self.y, self.z + signs * .05, 20)
        self.assertGreater(small['heldP95'], .05)
        self.assertIsNone(fit_plane(ROOF, self.x, self.y, self.z + signs * .14, 20))

    def test_single_spike_and_widespread_noise_both_veto_the_fit(self):
        spike = self.z.copy()
        spike[27] += .6
        noise = .2 * np.where(np.arange(64) % 2, 1., -1.)
        for z in (spike, self.z + noise):
            self.assertIsNone(fit_plane(ROOF, self.x, self.y, z, 20))

    def test_refinement_keeps_edge_samples_and_unweighted_error_limits(self):
        z = self.z.copy()
        z[:6] += .23
        coords = np.column_stack((self.x-E, self.y-N, np.ones(len(z))))
        ordinary = np.linalg.lstsq(coords, z, rcond=None)[0]
        self.assertGreater(np.percentile(abs(coords @ ordinary - z), 95), .15)
        profile = fit_plane(ROOF, self.x, self.y, z, 20)
        self.assertEqual(profile, fit_plane(ROOF, self.x[::-1], self.y[::-1], z[::-1], 20))
        error = abs(coords @ [profile['dx'], profile['dy'], profile['altitude']] - z)
        self.assertLessEqual(np.percentile(error, 95), .15)
        self.assertLessEqual(error.max(), .45)
        self.assertEqual(profile['heldP95'], .153)
        z[0] += .6
        self.assertIsNone(fit_plane(ROOF, self.x, self.y, z, 20))

    def test_no_extrapolation_to_an_unobserved_wing(self):
        wing = box(E - 4, N - 4, E + 6, N + 4)
        self.assertIsNone(fit_plane(wing, self.x, self.y, self.z, 20))

    def test_clearance_and_height_limits_apply_at_edges_not_only_at_samples(self):
        # The lowest sample is 38.95 m but the lowest edge is 38.80 m.
        self.assertIsNone(fit_plane(ROOF, self.x, self.y, self.z, 37.15))
        # Highest sample at 169.95 m, highest edge at 170.10 m.
        self.assertIsNone(fit_plane(ROOF, self.x, self.y, self.z + 128.9, 20))

    def test_slope_and_total_rise_must_both_be_plausible(self):
        for scale, slope in ((1, .09), (.75, .65), (.5, .135), (1, .5)):
            with self.subTest(scale=scale, slope=slope):
                x = E + scale * (self.x - E)
                outline = box(E - 4 * scale, N - 4, E + 4 * scale, N + 4)
                z = 40 + slope * (x - E)
                if slope == .5:
                    z += .16 * (self.y - N)  # 5.28 m across opposite corners.
                self.assertIsNone(fit_plane(outline, x, self.y, z, 20))
