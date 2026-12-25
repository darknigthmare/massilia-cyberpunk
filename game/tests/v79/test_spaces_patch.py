import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_spaces as V  # noqa: E402

PARENT = GAME / 'SOMA_MASSILIA_URBAIN_v0_78.html'
SCRIPTS = {name: 'void 0;' for name in V.MODULES}
PAGE = (' '.join(V.ANCHORS) + ''.join(f'<script id="{o}">0</script>' for o in V.OWNERS) + '</body>')


class SpacesPatchTest(unittest.TestCase):
    @unittest.skipUnless(PARENT.exists(), 'parent v0.78 non reconstruit')
    def test_anchors_exist_in_the_real_parent(self):
        html = PARENT.read_text(encoding='utf-8')
        for anchor in V.ANCHORS:
            self.assertIn(anchor, html)

    def test_modules_follow_their_owners(self):
        out = V.patch_html(PAGE, SCRIPTS)
        at = [out.index(f'id="{sid}"') for sid in V.OWNERS + V.SCRIPT_IDS]
        self.assertLess(max(at[:3]), min(at[3:]))
        self.assertEqual(at[3:], sorted(at[3:]))
        with self.assertRaises(ValueError):
            V.patch_html(out, SCRIPTS)

    def test_missing_anchor_owner_or_module_is_refused(self):
        for broken in (PAGE.replace(V.ANCHORS[0], ''), PAGE.replace(V.OWNERS[0], 'x')):
            with self.assertRaises(ValueError):
                V.patch_html(broken, SCRIPTS)
        with self.assertRaises(ValueError):
            V.patch_html(PAGE, {})


if __name__ == '__main__':
    unittest.main()
