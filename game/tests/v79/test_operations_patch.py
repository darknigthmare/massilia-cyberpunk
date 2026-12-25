import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_operations  # noqa: E402

RUNTIME = (GAME / 'src/v79/operations-runtime.js').read_text(encoding='utf-8')


class OperationsPatchTest(unittest.TestCase):
    PARENT = ('<html><body><script>const CONTRACTS=[];function contractDeskDialogue(){}function populate(){}'
              'function objectDialogue(){}advanceContract=function(){};renderContracts=function(){};'
              'function v20ContractReceipt(c){}function v20UpdateTrackedObjective(){}function v20FindFreeInteractionPoint(z,s){}'
              'function showDialogue(){}function v27Price(p){return p}function v27ShopContext(){return null}</script>'
              + ''.join(f'<script id="{o}"></script>' for o in v79_operations.OWNERS) + '</body></html>')

    def test_patch_appends_once_after_every_owner(self):
        html = v79_operations.patch_html(self.PARENT, {'operations-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-operations"'), 1)
        for owner in v79_operations.OWNERS:
            self.assertLess(html.index(f'id="{owner}"'), html.index('id="soma-v79-operations"'))
        with self.assertRaises(ValueError):
            v79_operations.patch_html(html, {'operations-runtime': RUNTIME})
        self.assertEqual(v79_operations.patch_viewer('<x>', {}), '<x>')

    def test_patch_refuses_missing_anchor_owner_or_unsafe_script(self):
        for anchor in v79_operations.ANCHORS:
            with self.assertRaises(ValueError):
                v79_operations.patch_html(self.PARENT.replace(anchor, 'x'), {'operations-runtime': RUNTIME})
        for owner in v79_operations.OWNERS:
            with self.assertRaises(ValueError):
                v79_operations.patch_html(self.PARENT.replace(f'id="{owner}"', 'id="x"'), {'operations-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_operations.patch_html(self.PARENT, {'operations-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_operations.patch_html(self.PARENT, {})

    def test_runtime_keeps_native_owners(self):
        self.assertNotRegex(RUNTIME, r'localStorage|sessionStorage|setItem\(')
        self.assertNotRegex(RUNTIME, r'colliders\.push|v50Footprints\.push|featureCollection\.features\.push')
        self.assertNotRegex(RUNTIME, r'Math\.random')
        self.assertIn("const FLAG='operations79'", RUNTIME)
        # No new top-level save field: only native owners are written.
        self.assertIsNone(re.search(r'\bs\.(?!flags|contracts|credits|tension|health|memory|debt|reputation|trackedContract)\w+\s*=[^=]', RUNTIME))


if __name__ == '__main__':
    unittest.main()
