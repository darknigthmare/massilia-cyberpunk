import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_billboards  # noqa: E402

RUNTIME = (GAME / 'src/v79/billboards-runtime.js').read_text(encoding='utf-8')


class BillboardsPatchTest(unittest.TestCase):
    PARENT = ('<html><body><script>function narrativeKiosk(zone,geo,pos,col,kind){}'
              'GLRenderer.prototype.drawSigns=function(cam,weather){};</script></body></html>')

    def test_patch_appends_once_after_parents(self):
        html = v79_billboards.patch_html(self.PARENT, {'billboards-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-billboards"'), 1)
        self.assertLess(html.index('drawSigns=function'), html.index('soma-v79-billboards'))
        with self.assertRaises(ValueError):
            v79_billboards.patch_html(html, {'billboards-runtime': RUNTIME})

    def test_patch_refuses_missing_anchor_or_unsafe_script(self):
        for anchor in ('GLRenderer.prototype.drawSigns=function(', 'function narrativeKiosk('):
            with self.assertRaises(ValueError):
                v79_billboards.patch_html(self.PARENT.replace(anchor, 'x'), {'billboards-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_billboards.patch_html(self.PARENT, {'billboards-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_billboards.patch_html(self.PARENT, {})

    def test_runtime_adds_no_storage_collider_or_eval(self):
        self.assertNotRegex(RUNTIME, r'localStorage|sessionStorage|setItem\(')
        self.assertNotRegex(RUNTIME, r'colliders\.push|\beval\(')
        self.assertIsNone(re.search(r'state\.\w+\s*=', RUNTIME))


if __name__ == '__main__':
    unittest.main()
