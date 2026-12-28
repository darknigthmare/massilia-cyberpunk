import unittest
from pathlib import Path
import sys

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_city as city  # noqa: E402


class CityPatchTests(unittest.TestCase):
    def setUp(self):
        owners = ''.join(f'<script id="{o}"></script>' for o in city.OWNERS)
        self.html = '<body>' + ' '.join(city.ANCHORS) + owners + city.SPREAD[0] + city.CAMERA[0] + '</body>'
        self.scripts = {n: '/* ' + n + ' */' for n in city.MODULES}

    def test_inserts_modules_in_order_once(self):
        out = city.patch_html(self.html, self.scripts)
        at = [out.index(f'id="{sid}"') for sid in city.SCRIPT_IDS]
        self.assertEqual(at, sorted(at))
        self.assertTrue(out.startswith(self.html[:-len('</body>')].replace(*city.SPREAD).replace(*city.CAMERA)))
        with self.assertRaises(ValueError):
            city.patch_html(out, self.scripts)

    def test_refuses_missing_parts(self):
        for a in city.ANCHORS:
            with self.assertRaises(ValueError):
                city.patch_html(self.html.replace(a, ''), self.scripts)
        with self.assertRaises(ValueError):
            city.patch_html(self.html.replace(city.OWNERS[1], 'x'), self.scripts)
        for bad in ('', '</SCRIPT>', None):
            with self.assertRaises(ValueError):
                city.patch_html(self.html, {**self.scripts, 'city-sky': bad})


if __name__ == '__main__':
    unittest.main()
