import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_bonds  # noqa: E402

SCRIPTS = {name: (GAME / f'src/v79/{name}.js').read_text(encoding='utf-8') for name in v79_bonds.MODULES}
RUNTIME = SCRIPTS['bonds-runtime']
SCENES = SCRIPTS['bonds-scenes']
PEOPLE = (GAME / 'src/v79/people-runtime.js').read_text(encoding='utf-8')


class BondsPatchTest(unittest.TestCase):
    PARENT = ('<html><body><div class="modal" id="options"><div class="panel"></div></div>'
              '<script>function npcDialogue(n){}function showDialogue(){}function v27Stats(){}function vehicleSpec(v){}'
              'function applySettings(){}const V26_DATA={};let v42LastShot=null;</script>'
              + ''.join(f'<script id="{o}">{PEOPLE if o == "soma-v79-people" else ""}</script>' for o in v79_bonds.OWNERS)
              + '</body></html>')

    def test_patch_appends_scenes_then_runtime_once_after_people(self):
        html = v79_bonds.patch_html(self.PARENT, SCRIPTS)
        ids = [html.index(f'id="{i}"') for i in ('soma-v79-people', *v79_bonds.SCRIPT_IDS)]
        self.assertEqual(ids, sorted(ids))
        for script_id in v79_bonds.SCRIPT_IDS:
            self.assertEqual(html.count(f'id="{script_id}"'), 1)
        with self.assertRaises(ValueError):
            v79_bonds.patch_html(html, SCRIPTS)
        self.assertEqual(v79_bonds.patch_viewer('<x>', {}), '<x>')

    def test_patch_refuses_missing_anchor_owner_api_or_unsafe_script(self):
        for anchor in v79_bonds.ANCHORS:
            with self.assertRaises(ValueError, msg=anchor):
                v79_bonds.patch_html(self.PARENT.replace(anchor, 'x'), SCRIPTS)
        for owner in v79_bonds.OWNERS:
            with self.assertRaises(ValueError):
                v79_bonds.patch_html(self.PARENT.replace(f'id="{owner}"', 'id="x"'), SCRIPTS)
        for name in v79_bonds.PEOPLE_API:
            with self.assertRaises(ValueError):
                v79_bonds.patch_html(self.PARENT.replace(name, 'gone'), SCRIPTS)
        for module in v79_bonds.MODULES:
            with self.assertRaises(ValueError):
                v79_bonds.patch_html(self.PARENT, {**SCRIPTS, module: '</script><b>'})
            with self.assertRaises(ValueError):
                v79_bonds.patch_html(self.PARENT, {k: v for k, v in SCRIPTS.items() if k != module})

    def test_runtime_keeps_native_owners(self):
        for text in (RUNTIME, SCENES):
            self.assertNotRegex(text, r'localStorage|sessionStorage|setItem\(')
            self.assertNotRegex(text, r'Math\.random')
        self.assertNotRegex(RUNTIME, r'colliders\.push|V26_DATA\.companions\[[^\]]+\]\s*=|\.health\s*=\s*0|\.dead\s*=')
        self.assertIn("const FLAG='bonds79'", RUNTIME)
        # The parent anchors of every extension must not appear literally in injected scripts.
        for anchor in ('function npcDialogue(n){', 'function objectDialogue(', 'function showDialogue(', 'function v27Stats(',
                       'function vehicleSpec(v){', 'function applySettings(){', 'function interact(', 'function nearest(',
                       'const V26_DATA=', '__SOMA_V45__={', '__SOMA_V54__={'):
            self.assertNotIn(anchor, RUNTIME)
            self.assertNotIn(anchor, SCENES)
        # Writes go to state.flags (bonds79, people79 through its normalizer), state.settings.adultContent,
        # state.health (companion healer, capped) and nothing else.
        self.assertIsNone(re.search(r'\b(?:st|S\(\))\.(?!flags|health)\w+\s*[-+]?=[^=]', RUNTIME))
        self.assertEqual(len(re.findall(r'\bs\.adultContent=[^=]', RUNTIME)), 1)
        self.assertNotRegex(RUNTIME, r'\.settings\.\w+\s*=[^=]')
        # Scenes are data and text only.
        self.assertNotRegex(SCENES, r'<img|\.webp|\.png|document\.\w|fetch\(')


if __name__ == '__main__':
    unittest.main()
