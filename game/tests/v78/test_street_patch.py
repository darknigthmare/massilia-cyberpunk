"""Exercise the stock campaign anchors, including the district greeting hook."""
from pathlib import Path
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v78_street as street


class StreetPatchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (GAME / 'SOMA_MASSILIA_URBAIN_v0_77.html').read_text(encoding='utf-8')
        cls.scripts = {name: (GAME / 'src/v78' / (name + '.js')).read_text(encoding='utf-8')
                       for name in street.MODULES}

    def test_campaign_only(self):
        out = street.patch_html(self.html, self.scripts)
        self.assertEqual(out.count(street.API + '.car(g,v,vehicleSpec(v),camera,state,lodOverride)'), 1)
        self.assertEqual(out.count(street.API + '.pedestrian(g,n,camera,state)'), 1)
        self.assertIn('if(!dressed78){arm(-1,swing);arm(1,-swing);}', out)
        self.assertNotIn('g.obox(center,r,up,f,.16,.74,.18,coat);', out)
        self.assertIs(street.patch_viewer(self.html, self.scripts), self.html)
        with self.assertRaises(ValueError):
            street.patch_html(out, self.scripts)

    def test_missing_anchors_and_invalid_runtimes_fail(self):
        for scripts in ({}, {'street-render': ' '}, {'street-render': '</sCRipt>'}):
            with self.assertRaises(ValueError):
                street.patch_html(self.html, scripts)
        with self.assertRaises(ValueError):
            street.patch_html(self.html.replace('<script>const V20_DATA=', ''), self.scripts)
