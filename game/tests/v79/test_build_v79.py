import json
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
import build_v79 as B79  # noqa: E402
from tools import v79_codex  # noqa: E402


class CodexPatchTest(unittest.TestCase):
    PARENT = ('<html><head><title>x</title></head><body><div class="modal" id="pause"></div>'
              '<script>`<div id="v62-loading" hidden></div>`</script>'
              '<script id="soma-v78-edition"></script></body></html>')

    def test_patch_appends_codex_once(self):
        html = v79_codex.patch_html(self.PARENT, {'codex-runtime': 'window.x=1;'})
        self.assertEqual(html.count('id="soma-v79-codex"'), 1)
        self.assertLess(html.index('soma-v78-edition'), html.index('soma-v79-codex'))
        with self.assertRaises(ValueError):
            v79_codex.patch_html(html, {'codex-runtime': 'window.x=1;'})

    def test_patch_requires_parent_and_safe_script(self):
        with self.assertRaises(ValueError):
            v79_codex.patch_html(self.PARENT.replace('soma-v78-edition', 'other'), {'codex-runtime': 'x'})
        with self.assertRaises(ValueError):
            v79_codex.patch_html(self.PARENT, {'codex-runtime': '</script><b>'})


class BuildInputsTest(unittest.TestCase):
    def test_v78_sources_are_frozen(self):
        for name in ('build_v78.py', 'tools/v78_world.py', 'src/v78/missions-runtime.js'):
            self.assertIn(name, B79.FROZEN_PARENT_SOURCES)
        snapshot = B79.inputs()
        self.assertEqual(snapshot['modules79'], ['codex-runtime'])
        self.assertIn('art/illustrations/manifest.json', snapshot['sources79'])

    def test_illustrations_match_manifest(self):
        report = B79.illustration_report()
        manifest = json.loads((GAME / 'art/illustrations/manifest.json').read_text(encoding='utf-8'))
        self.assertEqual(report['count'], len(manifest))
        self.assertTrue(report['interpretation'])

    def test_outputs_cannot_overwrite_sources(self):
        for target in ('build_v78.py', 'SOMA_MASSILIA_URBAIN_v0_78.html', 'src/v79/codex-runtime.js'):
            with self.assertRaises(ValueError):
                B79.atomic_write(GAME / target, b'')


if __name__ == '__main__':
    unittest.main()
