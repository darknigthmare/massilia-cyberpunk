import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_arsenal  # noqa: E402

RUNTIME = (GAME / 'src/v79/arsenal-runtime.js').read_text(encoding='utf-8')


class ArsenalPatchTest(unittest.TestCase):
    PARENT = ('<html><body><h1 id="zoneTitle"></h1><script>const WEAPONS=[];const WEATHER=[];const VEHICLE_BRANDS={};'
              'const VEHICLE_MODELS={};const V27_DATA={};V27_EQUIPMENT_IDS=new Set([]);function v27Price(){}function v27RequireShop(){}'
              'function v27Equip(){}function v27RenderShop(){}function v27Stats(){}function objectDialogue(){}'
              'window.__SOMA_V30__={};</script>'
              + ''.join(f'<script id="{o}"></script>' for o in v79_arsenal.OWNERS) + '</body></html>')

    def test_patch_appends_once_after_every_owner(self):
        html = v79_arsenal.patch_html(self.PARENT, {'arsenal-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-arsenal"'), 1)
        for owner in v79_arsenal.OWNERS:
            self.assertLess(html.index(f'id="{owner}"'), html.index('id="soma-v79-arsenal"'))
        with self.assertRaises(ValueError):
            v79_arsenal.patch_html(html, {'arsenal-runtime': RUNTIME})
        self.assertEqual(v79_arsenal.patch_viewer('<x>', {}), '<x>')

    def test_patch_refuses_missing_anchor_owner_or_unsafe_script(self):
        for anchor in v79_arsenal.ANCHORS:
            with self.assertRaises(ValueError):
                v79_arsenal.patch_html(self.PARENT.replace(anchor, 'x'), {'arsenal-runtime': RUNTIME})
        for owner in v79_arsenal.OWNERS:
            with self.assertRaises(ValueError):
                v79_arsenal.patch_html(self.PARENT.replace(f'id="{owner}"', 'id="x"'), {'arsenal-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_arsenal.patch_html(self.PARENT, {'arsenal-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_arsenal.patch_html(self.PARENT, {})

    def test_runtime_keeps_native_owners(self):
        self.assertNotRegex(RUNTIME, r'localStorage|sessionStorage|setItem\(')
        self.assertNotRegex(RUNTIME, r'Math\.random')
        self.assertNotRegex(RUNTIME, r'colliders\.push|WEAPONS\.(splice|unshift|sort)')
        self.assertIn("const FLAG='arsenal79'", RUNTIME)
        self.assertIn('newPersistenceDomain:false', RUNTIME)
        # Only native owners are written: flags record, credits, weather (restored), ammo of owned weapons.
        self.assertIsNone(re.search(r'state\.(?!flags|credits|weather|ammo|police)\w+\s*=[^=]', RUNTIME))
        self.assertIsNone(re.search(r'\bs\.(?!flags|credits|weather|ammo)\w+\s*=[^=]', RUNTIME))


if __name__ == '__main__':
    unittest.main()
