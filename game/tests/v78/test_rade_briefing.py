"""Access to the field files preserves the native career controls."""
from pathlib import Path
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v78_rade_briefing as briefing


class BriefingPatchTests(unittest.TestCase):
    nav = '</nav><label class="v34-filter">'
    render = 'root.innerHTML=nav+body;'
    controls = "root.querySelectorAll('[data-v77-trace]');root.querySelectorAll('[data-v43-track]');"
    campaign = ('<script id="soma-v77-edition"></script><script id="soma-v34-ui">' + nav +
                'game.appendChild(modal);</script><script id="soma-v43-production">'
                "function v43RenderCareer(tab='story'){const body='ACTE POST-0.42</small><h3>Les Mains libres';" +
                "const title='SOMA//MASSILIA 0.43</small><h2>Dossier de terrain';" +
                render + controls + '}</script>')
    modules = {name: (GAME / 'src/v78' / (name + '.js')).read_text(encoding='utf-8')
               for name in briefing.MODULES}

    def test_existing_owner_and_controls(self):
        result = briefing.patch_html(self.campaign, self.modules)
        self.assertEqual(result.count(briefing.MARKER), 1)
        self.assertEqual(result.count('id="v78-rade-entry"'), 1)
        self.assertIn(self.render + 'v78Briefings43(root,tab);' + self.controls, result)
        self.assertEqual(briefing.patch_viewer(self.campaign, self.modules), self.campaign)
        for token in ('localStorage', 'sessionStorage', 'v43Save(', 'v43Reward(', 'keydown'):
            self.assertNotIn(token, result)
        with self.assertRaises(ValueError):
            briefing.patch_html(result, self.modules)

    def test_invalid_module_and_hooks(self):
        for anchor in (self.nav, 'game.appendChild(modal);', self.render, 'id="soma-v77-edition"'):
            for replacement in ('', anchor + anchor):
                with self.subTest(anchor=anchor, replacement=replacement), self.assertRaises(ValueError):
                    briefing.patch_html(self.campaign.replace(anchor, replacement), self.modules)
        for module in ({}, {'rade-briefing': ' '}, {'rade-briefing': '</ScRiPt>'}):
            with self.assertRaises(ValueError):
                briefing.patch_html(self.campaign, module)


if __name__ == '__main__':
    unittest.main()
