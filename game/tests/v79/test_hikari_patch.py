import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_hikari  # noqa: E402

RUNTIME = (GAME / 'src/v79/hikari-runtime.js').read_text(encoding='utf-8')


class HikariPatchTest(unittest.TestCase):
    PARENT = ('<html><body><h1 id="zoneTitle"></h1><script>const CONTRACTS={};function contractDeskDialogue(){}'
              'function populate(){}function objectDialogue(){}window.advanceContract=function(){};'
              'function v20ContractReceipt(c){}function v20UpdateTrackedObjective(){}function showDialogue(){}</script>'
              + ''.join(f'<script id="{o}"></script>' for o in v79_hikari.OWNERS) + '</body></html>')

    def test_patch_appends_once_after_every_owner(self):
        html = v79_hikari.patch_html(self.PARENT, {'hikari-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-hikari"'), 1)
        for owner in v79_hikari.OWNERS:
            self.assertLess(html.index(f'id="{owner}"'), html.index('id="soma-v79-hikari"'))
        with self.assertRaises(ValueError):
            v79_hikari.patch_html(html, {'hikari-runtime': RUNTIME})
        self.assertEqual(v79_hikari.patch_viewer('<x>', {}), '<x>')

    def test_patch_refuses_missing_anchor_owner_or_unsafe_script(self):
        for anchor in v79_hikari.ANCHORS:
            with self.assertRaises(ValueError):
                v79_hikari.patch_html(self.PARENT.replace(anchor, 'x'), {'hikari-runtime': RUNTIME})
        for owner in v79_hikari.OWNERS:
            with self.assertRaises(ValueError):
                v79_hikari.patch_html(self.PARENT.replace(f'id="{owner}"', 'id="x"'), {'hikari-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_hikari.patch_html(self.PARENT, {'hikari-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_hikari.patch_html(self.PARENT, {})

    def test_runtime_keeps_native_owners(self):
        self.assertNotRegex(RUNTIME, r'localStorage|sessionStorage|setItem\(')
        self.assertNotRegex(RUNTIME, r'colliders\.push|v50Footprints\.push|featureCollection\.features\.push')
        self.assertNotRegex(RUNTIME, r'Math\.random')
        self.assertIn("const FLAG='hikari79'", RUNTIME)
        # No new top-level save field: the record lives in the native state.flags owner.
        self.assertIsNone(re.search(r'state\.(?!flags|contracts|contractReceipts|credits|tension|armor|memory|reputation|trackedContract)\w+\s*=[^=]', RUNTIME))


if __name__ == '__main__':
    unittest.main()
