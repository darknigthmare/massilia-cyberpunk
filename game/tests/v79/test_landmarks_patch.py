import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_landmarks  # noqa: E402

RUNTIME = (GAME / 'src/v79/landmarks-runtime.js').read_text(encoding='utf-8')


class LandmarksPatchTest(unittest.TestCase):
    PARENT = ('<html><body><script>GLRenderer.prototype.drawSigns=function(cam,weather){};'
              'root.__SOMA_ARCH68__ = {render, beginCell};'
              'return T.building(z,g,mesh,p,sourceId,()=>0);'
              'return window.__SOMA_ARCH68__.render(z,g,rings,p,sourceId,index,partIndex,{});'
              'window.__SOMA_TERRAIN56__=T;</script></body></html>')

    def test_patch_appends_once_after_parents(self):
        html = v79_landmarks.patch_html(self.PARENT, {'landmarks-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-landmarks"'), 1)
        self.assertLess(html.index('window.__SOMA_TERRAIN56__=T;'), html.index('soma-v79-landmarks'))
        with self.assertRaises(ValueError):
            v79_landmarks.patch_html(html, {'landmarks-runtime': RUNTIME})

    def test_patch_refuses_missing_anchor_or_unsafe_script(self):
        for anchor in v79_landmarks.ANCHORS:
            with self.assertRaises(ValueError):
                v79_landmarks.patch_html(self.PARENT.replace(anchor, 'x'), {'landmarks-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_landmarks.patch_html(self.PARENT, {'landmarks-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_landmarks.patch_html(self.PARENT, {})

    def test_runtime_adds_no_storage_collider_or_source_write(self):
        self.assertNotRegex(RUNTIME, r'localStorage|sessionStorage|setItem\(')
        self.assertNotRegex(RUNTIME, r'colliders\.push|v50Footprints\.push|featureCollection\.features\.push')
        self.assertIsNone(re.search(r'state\.\w+\s*=', RUNTIME))
        # The only persisted value is one boolean in the native settings owner.
        self.assertIn("const SETTING='showRealPlaces'", RUNTIME)
        self.assertIn('s[SETTING]=!!on', RUNTIME)


if __name__ == '__main__':
    unittest.main()
