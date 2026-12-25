import importlib
import pkgutil
import re
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
import tools  # noqa: E402
from tools import v79_world  # noqa: E402

RUNTIME = (GAME / 'src/v79/world-runtime.js').read_text(encoding='utf-8')


class WorldPatchTest(unittest.TestCase):
    PARENT = ('<html><body><script>'
              + ''.join(f'{a}){{}}' for a in v79_world.ANCHORS + v79_world.PRESENT)
              + '</script>' + ''.join(f'<script id="{o}"></script>' for o in v79_world.OWNERS) + '</body></html>')

    def test_patch_appends_once_after_every_owner(self):
        html = v79_world.patch_html(self.PARENT, {'world-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-world"'), 1)
        for owner in v79_world.OWNERS:
            self.assertLess(html.index(f'id="{owner}"'), html.index('id="soma-v79-world"'))
        with self.assertRaises(ValueError):
            v79_world.patch_html(html, {'world-runtime': RUNTIME})
        self.assertEqual(v79_world.patch_viewer('<x>', {}), '<x>')

    def test_patch_refuses_missing_anchor_owner_or_unsafe_script(self):
        for anchor in v79_world.ANCHORS + v79_world.PRESENT:
            with self.assertRaises(ValueError):
                v79_world.patch_html(self.PARENT.replace(anchor, 'x'), {'world-runtime': RUNTIME})
        for anchor in v79_world.ANCHORS:
            with self.assertRaises(ValueError):
                v79_world.patch_html(self.PARENT.replace('</script>', anchor + '){}</script>', 1), {'world-runtime': RUNTIME})
        for owner in v79_world.OWNERS:
            with self.assertRaises(ValueError):
                v79_world.patch_html(self.PARENT.replace(f'id="{owner}"', 'id="x"'), {'world-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_world.patch_html(self.PARENT, {'world-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_world.patch_html(self.PARENT, {})

    def test_runtime_keeps_native_owners(self):
        self.assertNotRegex(RUNTIME, r'localStorage|sessionStorage|setItem\(')
        self.assertNotRegex(RUNTIME, r'Math\.random')
        self.assertNotRegex(RUNTIME, r'colliders\.push')
        self.assertIn("const FLAG='world79'", RUNTIME)
        self.assertIn('newPersistenceDomain:false', RUNTIME)
        # Squads and guards are sentinels of the cell: never police or dispatch units of the heat system.
        self.assertNotRegex(RUNTIME, r'police\s*:\s*true|police\s*=\s*true|dispatch\s*:\s*true|policeDrone')
        # No replacement of a core state branch: only fields of existing owners are written.
        self.assertIsNone(re.search(r'\bstate\.\w+\s*=[^=]', RUNTIME))
        # One GL buffer, allocated once and reused.
        self.assertEqual(RUNTIME.count('createBuffer('), 1)

    def test_runtime_never_breaks_the_anchor_of_another_extension(self):
        mine = set(v79_world.ANCHORS + v79_world.PRESENT)
        for info in pkgutil.iter_modules(tools.__path__):
            if not info.name.startswith('v79_') or info.name == 'v79_world':
                continue
            if 'def patch_html' not in (Path(tools.__path__[0]) / (info.name + '.py')).read_text(encoding='utf-8'):
                continue  # outil de fabrication hors du jeu (dépendances SIG)
            module = importlib.import_module(f'tools.{info.name}')
            found = []
            for value in vars(module).values():
                if isinstance(value, (tuple, list)):
                    found += [a for item in value for a in (item if isinstance(item, (tuple, list)) else (item,))
                              if isinstance(a, str) and a.startswith('function ') and a.endswith('(')]
            for anchor in found:
                self.assertNotIn(anchor, RUNTIME, f'{info.name}: {anchor}')
        for anchor in mine:
            self.assertNotIn(anchor, RUNTIME)


if __name__ == '__main__':
    unittest.main()
