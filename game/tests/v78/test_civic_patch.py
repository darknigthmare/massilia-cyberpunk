"""Civic assembly and the inherited city / field-guide hooks."""
from pathlib import Path
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v78_civic as civic


class CivicPatchTests(unittest.TestCase):
    guide = 'renderRouteSummary();window.__SOMA_UI36__?.addGuideAccess?.();'
    hud = 'const guidance=v78Guidance45(info);'
    install = 'v45InstallHooks();for(const z'
    setup = 'function v45Setup(){'
    parent = ('<script id="soma-v77-edition"></script><script id="soma-v34-ui">' + guide +
              '</script><script id="soma-v45-city">' + hud + setup + install + '</script>')
    scripts = {name: (GAME / 'src/v78' / (name + '.js')).read_text(encoding='utf-8')
               for name in civic.MODULES}

    def test_native_guidance_first_and_no_new_save_or_shortcut(self):
        output = civic.patch_html(self.parent, self.scripts)
        self.assertEqual(output.count(civic.MARKER), 1)
        self.assertIn('v78Guidance45(info)||v78Civic.hint()', output)
        self.assertIn('window.V78Civic?.guide(root)', output)
        self.assertIn('v45InstallHooks();v78Civic.install();', output)
        self.assertEqual(civic.patch_viewer(self.parent, self.scripts), self.parent)
        for token in ('localStorage', 'sessionStorage', 'keydown', 'v45SetDestination', 'v45Save'):
            self.assertNotIn(token, output)
        with self.assertRaises(ValueError):
            civic.patch_html(output, self.scripts)

    def test_missing_or_duplicate_hooks_and_unsafe_input_rejected(self):
        for anchor in (self.guide, self.hud, self.install, self.setup, 'id="soma-v77-edition"'):
            for replacement in ('', anchor + anchor):
                with self.subTest(anchor=anchor, replacement=replacement), self.assertRaises(ValueError):
                    civic.patch_html(self.parent.replace(anchor, replacement), self.scripts)
        for module in ({}, {'civic-runtime': ' '}, {'civic-runtime': '</SCRIPT>'}):
            with self.assertRaises(ValueError):
                civic.patch_html(self.parent, module)


if __name__ == '__main__':
    unittest.main()
