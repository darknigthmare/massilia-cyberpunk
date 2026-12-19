import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_garage  # noqa: E402

RUNTIME = (GAME / 'src/v79/garage-runtime.js').read_text(encoding='utf-8')


class GaragePatchTest(unittest.TestCase):
    PARENT = ('<html><body><script>function objectDialogue(){}function createVehicle(){}function integrateVehicle(){}function vehicleBlockedAt(){}'
              'function segmentPoint(){}function routeHeading(){}function roadAllowsKind(){}const VEHICLE_SPECS={};'
              'const VEHICLE_TYPE_LABELS={};function showDialogue(){}window.__SOMA_V45__={};window.__SOMA_V54__={};'
              "x={type:'v45FleetTerminal'};</script>"
              + ''.join(f'<script id="{o}"></script>' for o in v79_garage.OWNERS) + '</body></html>')

    def test_patch_appends_once_after_every_owner(self):
        html = v79_garage.patch_html(self.PARENT, {'garage-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-garage"'), 1)
        for owner in v79_garage.OWNERS:
            self.assertLess(html.index(f'id="{owner}"'), html.index('id="soma-v79-garage"'))
        with self.assertRaises(ValueError):
            v79_garage.patch_html(html, {'garage-runtime': RUNTIME})
        self.assertEqual(v79_garage.patch_viewer('<x>', {}), '<x>')

    def test_patch_refuses_missing_anchor_owner_or_unsafe_script(self):
        for anchor in v79_garage.ANCHORS:
            with self.assertRaises(ValueError):
                v79_garage.patch_html(self.PARENT.replace(anchor, 'x'), {'garage-runtime': RUNTIME})
        for owner in v79_garage.OWNERS:
            with self.assertRaises(ValueError):
                v79_garage.patch_html(self.PARENT.replace(f'id="{owner}"', 'id="x"'), {'garage-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_garage.patch_html(self.PARENT, {'garage-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_garage.patch_html(self.PARENT, {})

    def test_runtime_keeps_the_existing_owners(self):
        # One record of the native save, no storage key, no save domain.
        self.assertNotIn('localStorage', RUNTIME)
        self.assertNotIn('sessionStorage', RUNTIME)
        self.assertNotIn('indexedDB', RUNTIME)
        self.assertIn("FLAG='garage79'", RUNTIME)
        self.assertIn('registerVehicle', RUNTIME)
        self.assertIn('__SOMA_V54__', RUNTIME)
        self.assertIn('newPersistenceDomain:false', RUNTIME)
        # The injected text must not duplicate a parent anchor used by this or another extension.
        for anchor in v79_garage.ANCHORS:
            self.assertNotIn(anchor, RUNTIME)
        for native in ('function update(', 'function interact(', 'function nearest(', 'function enterVehicle(', 'function integrateVehicle('):
            self.assertNotIn(native, RUNTIME)

    def test_player_strings_live_in_the_table(self):
        # Player-visible text goes through T (an English table follows): no announce with a literal.
        body = RUNTIME.split('/* ---------------- Pure helpers', 1)[1]
        self.assertNotRegex(body, r"say\(\s*['`\"]")
        self.assertNotRegex(body, r"reason:\s*['`\"]")


if __name__ == '__main__':
    unittest.main()
