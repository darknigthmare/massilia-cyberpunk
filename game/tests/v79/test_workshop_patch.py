import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_workshop  # noqa: E402

RUNTIME = (GAME / 'src/v79/workshop-runtime.js').read_text(encoding='utf-8')


class WorkshopPatchTest(unittest.TestCase):
    PARENT = ('<html><body><h1 id="zoneTitle"></h1><script>const V29_DATA={};const V29_ITEM_IDS=new Set([]);'
              'function v29AddItem(){}function v29RemoveItem(){}function v29BenchForZone(){}function v29RenderWorkbench(){}'
              'function robotDialogue(){}function interact(){}function nearest(){}function objectDialogue(){}'
              'function pedestrianPoint(){}const V45_UPGRADES={};</script>'
              + ''.join(f'<script id="{o}"></script>' for o in v79_workshop.OWNERS) + '</body></html>')

    def test_patch_appends_once_after_every_owner(self):
        html = v79_workshop.patch_html(self.PARENT, {'workshop-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-workshop"'), 1)
        for owner in v79_workshop.OWNERS:
            self.assertLess(html.index(f'id="{owner}"'), html.index('id="soma-v79-workshop"'))
        with self.assertRaises(ValueError):
            v79_workshop.patch_html(html, {'workshop-runtime': RUNTIME})
        self.assertEqual(v79_workshop.patch_viewer('<x>', {}), '<x>')

    def test_patch_refuses_missing_anchor_owner_or_unsafe_script(self):
        for anchor in v79_workshop.ANCHORS + ('function nearest(',):
            with self.assertRaises(ValueError):
                v79_workshop.patch_html(self.PARENT.replace(anchor, 'x'), {'workshop-runtime': RUNTIME})
        for owner in v79_workshop.OWNERS:
            with self.assertRaises(ValueError):
                v79_workshop.patch_html(self.PARENT.replace(f'id="{owner}"', 'id="x"'), {'workshop-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_workshop.patch_html(self.PARENT, {'workshop-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_workshop.patch_html(self.PARENT, {})

    def test_runtime_keeps_native_owners(self):
        self.assertNotRegex(RUNTIME, r'localStorage|sessionStorage|setItem\(')
        self.assertNotRegex(RUNTIME, r'Math\.random')
        self.assertNotRegex(RUNTIME, r'colliders\.push')
        self.assertIn("const FLAG='workshop79'", RUNTIME)
        self.assertIn('newPersistenceDomain:false', RUNTIME)
        # Only the flags record is written on the core state; products go through their native owners.
        self.assertIsNone(re.search(r'\bstate\.\w+\s*=[^=]', RUNTIME))
        self.assertIsNone(re.search(r'\bs\.(?!flags)\w+\s*=[^=]', RUNTIME))
        # Civil machines are forced non-hostile, never set hostile.
        self.assertNotRegex(RUNTIME, r'hostile\s*=\s*true')


if __name__ == '__main__':
    unittest.main()
