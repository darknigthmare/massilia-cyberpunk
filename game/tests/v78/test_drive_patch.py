"""Guard the v78 road controls, native fallback and assembly scope."""
from pathlib import Path
import re
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v78_drive as drive


class DrivePatchTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        parent = (GAME / 'SOMA_MASSILIA_URBAIN_v0_77.html').read_text(encoding='utf-8')
        start = parent.index('<script id="soma-v44-world"')
        cls.world = parent[start:parent.index('</script>', start)+9]
        cls.base = '<script id="soma-v77-edition"></script>' + cls.world
        cls.runtime = (GAME / 'src/v78/drive-runtime.js').read_text(encoding='utf-8')
        cls.scripts = {'drive-runtime': cls.runtime}

    def test_keeps_native_camera_transitions_and_existing_instruments(self):
        built = drive.patch_html(self.base, self.scripts)
        self.assertEqual(built.count(drive.MARKER), 1)
        self.assertEqual(built.count(self.runtime), 1)
        for name in ('v44InstallVehicleRendering', 'v44TryVehicleSeam', 'v44Gear'):
            self.assertIn(re.search(r'function ' + name + r'\(.*', self.world)[0], built)
        self.assertIn('if(playerControlled&&v78Cruise44)', built)
        self.assertIn('v78Road44(v)?v78Dashboard44(v,kmh,grip,limit,over):`<div class="v44-speed"', built)
        self.assertNotIn('localStorage', self.runtime)
        self.assertEqual(drive.patch_viewer(self.base, self.scripts), self.base)

    def test_invalid_modules_duplicate_patch_or_drifting_anchors_fail(self):
        for scripts in ({}, {'drive-runtime': ''}, {'drive-runtime': '</script>'}):
            with self.assertRaises(ValueError):
                drive.patch_html(self.base, scripts)
        for bad in (self.world, drive.patch_html(self.base, self.scripts)):
            with self.assertRaises(ValueError):
                drive.patch_html(bad, self.scripts)
        for token in ('v44ApplyTopology();v44InstallVehiclePhysics();', 'function v44RefreshHUD(){',
                      'const grip=playerControlled?v44GripAt(v):1,', 'if(ok){V44.vehicle.owned='):
            for replacement in ('', token + token):
                with self.assertRaises(ValueError):
                    drive.patch_html(self.base.replace(token, replacement), self.scripts)


if __name__ == '__main__':
    unittest.main()
