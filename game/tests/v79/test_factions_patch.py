import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_factions  # noqa: E402

RUNTIME = (GAME / 'src/v79/factions-runtime.js').read_text(encoding='utf-8')


class FactionsPatchTest(unittest.TestCase):
    PARENT = ('<html><body><button id="newGame"></button><button id="resetGame"></button>'
              '<div class="modal" id="pause"></div><script>function v27Price(){} function v27RequireShop(){}'
              ' function v27RenderShop(){} function addMessageToken(){} window.__SOMA_V34_SAVE__=publicAPI;'
              '</script></body></html>')

    def test_patch_appends_once_after_parents(self):
        html = v79_factions.patch_html(self.PARENT, {'factions-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-factions"'), 1)
        self.assertLess(html.index('__SOMA_V34_SAVE__'), html.index('soma-v79-factions'))
        with self.assertRaises(ValueError):
            v79_factions.patch_html(html, {'factions-runtime': RUNTIME})

    def test_patch_refuses_missing_owner_or_unsafe_script(self):
        for owner in v79_factions.OWNERS:
            with self.assertRaises(ValueError):
                v79_factions.patch_html(self.PARENT.replace(owner, 'x'), {'factions-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_factions.patch_html(self.PARENT.replace('id="resetGame"', ''), {'factions-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_factions.patch_html(self.PARENT, {'factions-runtime': '</script><b>'})

    def test_runtime_adds_no_storage_key(self):
        self.assertNotRegex(RUNTIME, r'localStorage\.|sessionStorage\.|setItem\(')
        self.assertIsNone(re.search(r"state\(\)\.\w+\s*=\s*\{", RUNTIME))


if __name__ == '__main__':
    unittest.main()
