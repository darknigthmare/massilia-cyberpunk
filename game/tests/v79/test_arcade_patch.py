import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_arcade  # noqa: E402

SCRIPTS = {name: (GAME / f'src/v79/{name}.js').read_text(encoding='utf-8') for name in v79_arcade.MODULES}


class ArcadePatchTest(unittest.TestCase):
    PARENT = ('<html><body><div class="modal" id="pause"></div><script id="soma-v54-runtime">x</script>'
              '<script>function openModal(id){}function closeModals(){}function restoreContinuity(raw){}</script>'
              '<script id="soma-v79-landmarks">y</script></body></html>')

    def test_patch_appends_three_scripts_once_in_order_after_parents(self):
        html = v79_arcade.patch_html(self.PARENT, SCRIPTS)
        positions = [html.index(f'id="{sid}"') for sid in v79_arcade.SCRIPT_IDS]
        self.assertEqual(positions, sorted(positions))
        for sid in v79_arcade.SCRIPT_IDS:
            self.assertEqual(html.count(f'id="{sid}"'), 1)
        self.assertLess(html.index('soma-v79-landmarks'), positions[0])
        self.assertTrue(html.rstrip().endswith('</script>\n</body></html>'))
        with self.assertRaises(ValueError):
            v79_arcade.patch_html(html, SCRIPTS)

    def test_patch_refuses_missing_anchor_unsafe_script_or_late_order(self):
        for anchor in v79_arcade.ANCHORS:
            with self.assertRaises(ValueError):
                v79_arcade.patch_html(self.PARENT.replace(anchor, 'x'), SCRIPTS)
        for name in v79_arcade.MODULES:
            with self.assertRaises(ValueError):
                v79_arcade.patch_html(self.PARENT, {**SCRIPTS, name: '</script><b>'})
            with self.assertRaises(ValueError):
                v79_arcade.patch_html(self.PARENT, {k: v for k, v in SCRIPTS.items() if k != name})
        hikari = self.PARENT.replace('</body>', '<script id="soma-v79-hikari"></script></body>')
        with self.assertRaises(ValueError):
            v79_arcade.patch_html(hikari, SCRIPTS)

    def test_modules_follow_the_build_contract(self):
        for name in v79_arcade.MODULES:
            self.assertRegex(name, r'^[a-z][a-z0-9-]*$')
            self.assertTrue((GAME / f'src/v79/{name}.js').is_file())
            self.assertLess(len(SCRIPTS[name].encode()), 2 * 1024 * 1024)

    def test_runtime_adds_no_storage_and_one_flag_owner(self):
        source = '\n'.join(SCRIPTS.values())
        self.assertNotRegex(source, r'\b(localStorage|sessionStorage)\s*[.\[]|indexedDB\.|setItem\(')
        self.assertIsNone(re.search(r'state\.(?!flags\b|settings\b|health\b|driving\b|recovery\b)\w+\s*=[^=]', source))
        self.assertIn("RECORD_KEY='arcade79.records'", source)
        self.assertNotIn('Math.random', source)


if __name__ == '__main__':
    unittest.main()
