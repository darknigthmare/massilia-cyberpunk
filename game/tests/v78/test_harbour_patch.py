"""Offline title dependencies and the renderer draw-order contract."""
from pathlib import Path
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
import build_v78
from tools import v78_terminal as terminal, v78_sky as sky


def scripts(module):
    return {name: (GAME / 'src/v78' / (name + '.js')).read_text(encoding='utf-8')
            for name in module.MODULES}


class HarbourTests(unittest.TestCase):
    def test_art_and_styles_in_cache_and_build_inventory(self):
        from tools.launch_cache_v78 import source_inputs
        inventory = source_inputs()
        for path in ('data/v78/harbour.webp', 'data/v78/terminal.css'):
            self.assertIn(path, build_v78.SOURCE_DATA)
            self.assertEqual(inventory[path], build_v78.fingerprint(GAME / path))

    def test_campaign_title_inlines_one_cover_and_preserves_live_values(self):
        parent = (GAME / 'SOMA_MASSILIA_URBAIN_v0_77.html').read_text(encoding='utf-8')
        module = scripts(terminal)
        output = terminal.patch_html(parent, module)
        self.assertIn("Centre de Marseille · ${String(proof.areaKm2)", output)
        self.assertIn('Faction · ${d.faction}', output)
        self.assertNotIn('@HARBOUR@', output)
        self.assertEqual(output.count('id="soma-v78-terminal"'), 1)
        self.assertEqual(output.count('data:image/webp;base64,'), parent.count('data:image/webp;base64,') + 1)
        with self.assertRaises(ValueError):
            terminal.patch_html(output, module)

    def test_sky_installed_once_after_the_dynamic_objects(self):
        parent = ('g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);g.cullFace(g.BACK)}'
                  'window.__SOMA_PERF65__.uploadDynamic(this,dynamicGeo.v)}')
        output = sky.patch_html(parent, scripts(sky))
        self.assertEqual(output.count(sky.MARKER), 1)
        self.assertTrue(output.endswith('if(zone&&!zone.indoor)this.sky78(view,proj,weather,state.time);'))
        self.assertNotIn('createTexture', output)
        with self.assertRaises(ValueError):
            sky.patch_html(output, scripts(sky))

    def test_reject_duplicate_missing_or_unsafe_scripts(self):
        for module in (sky, terminal):
            for source in ('', ' ', '</SCRIPT>'):
                with self.subTest(module=module, source=source), self.assertRaises(ValueError):
                    module.patch_html('', {module.MODULES[0]: source})
            with self.assertRaises(ValueError):
                module.patch_html('', scripts(module))
