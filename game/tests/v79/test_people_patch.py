import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_people  # noqa: E402

RUNTIME = (GAME / 'src/v79/people-runtime.js').read_text(encoding='utf-8')


class PeoplePatchTest(unittest.TestCase):
    PARENT = ('<html><body><script>function npcDialogue(n){}function objectDialogue(){}function showDialogue(){}'
              'function clearPoliceHeat(){}function safePosition(){}function v27Stats(){}function v28State(){}'
              'const V26_DATA={};window.__SOMA_V45__={};window.__SOMA_V54__={};let v42LastShot=null;</script>'
              + ''.join(f'<script id="{o}"></script>' for o in v79_people.OWNERS) + '</body></html>')

    def test_patch_appends_once_after_every_owner(self):
        html = v79_people.patch_html(self.PARENT, {'people-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-people"'), 1)
        for owner in v79_people.OWNERS:
            self.assertLess(html.index(f'id="{owner}"'), html.index('id="soma-v79-people"'))
        with self.assertRaises(ValueError):
            v79_people.patch_html(html, {'people-runtime': RUNTIME})
        self.assertEqual(v79_people.patch_viewer('<x>', {}), '<x>')

    def test_patch_refuses_missing_anchor_owner_or_unsafe_script(self):
        for anchor in v79_people.ANCHORS:
            with self.assertRaises(ValueError):
                v79_people.patch_html(self.PARENT.replace(anchor, 'x'), {'people-runtime': RUNTIME})
        for owner in v79_people.OWNERS:
            with self.assertRaises(ValueError):
                v79_people.patch_html(self.PARENT.replace(f'id="{owner}"', 'id="x"'), {'people-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_people.patch_html(self.PARENT, {'people-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_people.patch_html(self.PARENT, {})

    def test_runtime_keeps_native_owners(self):
        self.assertNotRegex(RUNTIME, r'localStorage|sessionStorage|setItem\(')
        self.assertNotRegex(RUNTIME, r'Math\.random')
        self.assertNotRegex(RUNTIME, r'colliders\.push|V26_DATA\.companions\[[^\]]+\]\s*=')
        self.assertIn("const FLAG='people79'", RUNTIME)
        # The only record is state.flags.people79; other writes go to existing native fields.
        self.assertIsNone(re.search(r'\b(?:st|s|S\(\))\.(?!flags|credits|health|armor|tension|memory|debt)\w+\s*[-+]?=[^=]', RUNTIME))


if __name__ == '__main__':
    unittest.main()
