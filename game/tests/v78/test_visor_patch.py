"""Keep the capacity gauges tied to the existing inventory renderer."""
from pathlib import Path
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v78_visor as visor


class VisorPatchTests(unittest.TestCase):
    def test_campaign_and_gauges(self):
        parent = (GAME / 'SOMA_MASSILIA_URBAIN_v0_77.html').read_text(encoding='utf-8')
        runtime = (GAME / 'src/v78/visor-runtime.js').read_text(encoding='utf-8')
        scripts = {'visor-runtime': runtime}
        output = visor.patch_html(parent, scripts)
        self.assertEqual(output.count(runtime), 1)
        self.assertIs(visor.patch_viewer(parent, scripts), parent)
        for key, limit in (('weight', 'maxWeight'), ('volume', 'maxVolume')):
            self.assertEqual(output.count(f'<meter min="0" max="${{m.{limit}}}"'), 1)
            self.assertEqual(output.count(f'value="${{m.{key}}}"></meter>'), 1)
        with self.assertRaises(ValueError):
            visor.patch_html(output, scripts)

    def test_invalid_or_missing_bindings(self):
        for scripts in ({}, {'visor-runtime': ' '}, {'visor-runtime': '</SCRIPT>'},
                        {'visor-runtime': 'ok'}):
            with self.assertRaises(ValueError):
                visor.patch_html('<script id="soma-v72-hud-layout-runtime"></script></body>', scripts)
