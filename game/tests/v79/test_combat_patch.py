import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_combat  # noqa: E402

RUNTIME = (GAME / 'src/v79/combat-runtime.js').read_text(encoding='utf-8')
# Anchor strings of every v79 extension: a runtime is injected into the HTML, so it must not repeat one.
FOREIGN_ANCHORS = ('function interact(', 'function nearest(', 'function announce(', 'id="pause"', 'const V29_DATA=')


class CombatPatchTest(unittest.TestCase):
    PARENT = ('<html><body><div id="options"><div class="panel"></div></div><script>const WEAPONS=[];function weaponGeo(){}'
              'function v34ResolveHit(){}function v34ShootResolved(){}function shoot(){}function raisePoliceHeat(){}'
              'function policeStunPlayer(){}function v26DamagePlayer(){}window.__SOMA_V32_COMBAT_HOOKS__={};'
              'function v27Stats(){}function v27RenderShop(){}function renderArsenal(){}function applySettings(){}</script>'
              + ''.join(f'<script id="{o}"></script>' for o in v79_combat.OWNERS) + '</body></html>')

    def test_patch_appends_once_after_every_owner(self):
        html = v79_combat.patch_html(self.PARENT, {'combat-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-combat"'), 1)
        for owner in v79_combat.OWNERS:
            self.assertLess(html.index(f'id="{owner}"'), html.index('id="soma-v79-combat"'))
        with self.assertRaises(ValueError):
            v79_combat.patch_html(html, {'combat-runtime': RUNTIME})
        self.assertEqual(v79_combat.patch_viewer('<x>', {}), '<x>')

    def test_patch_refuses_missing_anchor_owner_or_unsafe_script(self):
        for anchor in v79_combat.ANCHORS:
            with self.assertRaises(ValueError, msg=anchor):
                v79_combat.patch_html(self.PARENT.replace(anchor, 'x'), {'combat-runtime': RUNTIME})
        for owner in v79_combat.OWNERS:
            with self.assertRaises(ValueError):
                v79_combat.patch_html(self.PARENT.replace(f'id="{owner}"', 'id="x"'), {'combat-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_combat.patch_html(self.PARENT, {'combat-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_combat.patch_html(self.PARENT, {})

    def test_runtime_repeats_no_anchor(self):
        for anchor in v79_combat.ANCHORS + FOREIGN_ANCHORS:
            self.assertNotIn(anchor, RUNTIME, anchor)

    def test_runtime_keeps_native_owners(self):
        self.assertNotRegex(RUNTIME, r'localStorage|sessionStorage|setItem\(')
        self.assertNotRegex(RUNTIME, r'Math\.random')
        self.assertNotRegex(RUNTIME, r'WEAPONS\.(push|splice|unshift|sort)')
        self.assertIn("const FLAG='combat79'", RUNTIME)
        self.assertIn('newPersistenceDomain:false', RUNTIME)
        # Written state: the flags record and the difficulty key of the native settings owner only.
        self.assertIsNone(re.search(r'\bs\.(?!flags|settings\.difficulty)\w+(\.\w+)*\s*=[^=]', RUNTIME))
        self.assertIsNone(re.search(r'state\.\w+\s*=[^=]', RUNTIME))


if __name__ == '__main__':
    unittest.main()
