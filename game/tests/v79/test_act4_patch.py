"""Guard the Acte IV patch: only the v45 city owner changes, anchors are unique, refusals are clean."""
from pathlib import Path
import hashlib
import re
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from build_v68 import rewrite_script
from tools import v79_act4 as M

CITY = re.compile(r'<script\b[^>]*id="soma-v45-city"[^>]*>([\s\S]*?)</script>')


class Act4PatchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.path = GAME / 'SOMA_MASSILIA_URBAIN_v0_78.html'
        if not cls.path.exists():
            raise unittest.SkipTest('Sortie parent 0.78 absente : lancer python3 lancer.py --prepare-only.')
        cls.parent = cls.path.read_text(encoding='utf-8')
        cls.parent_sha = hashlib.sha256(cls.path.read_bytes()).hexdigest()
        cls.scripts = {name: (GAME / 'src/v79' / (name + '.js')).read_text(encoding='utf-8') for name in M.MODULES}

    def test_only_the_city_owner_changes_and_parent_file_is_untouched(self):
        output = M.patch_html(self.parent, self.scripts)
        recovered = rewrite_script(output, 'soma-v45-city', lambda _: CITY.search(self.parent)[1])
        self.assertEqual(recovered, self.parent)
        self.assertEqual(hashlib.sha256(self.path.read_bytes()).hexdigest(), self.parent_sha)
        city = CITY.search(output)[1]
        self.assertEqual(city.count(M.MARKER), 1)
        for _, new, _ in M.ANCHORS:
            self.assertEqual(city.count(new), 1)
        self.assertLess(city.index(M.MARKER), city.index(M.INSERT_BEFORE))
        self.assertLess(city.index("id:'respiration-commune'"), city.index(M.MARKER))

    def test_repeated_missing_anchor_and_unsafe_modules_refuse(self):
        output = M.patch_html(self.parent, self.scripts)
        with self.assertRaises(ValueError):
            M.patch_html(output, self.scripts)
        for scripts in ({}, {M.MODULES[0]: ''}, {M.MODULES[0]: M.MARKER + '</SCRIPT>'}, {M.MODULES[0]: 'x'}):
            with self.subTest(scripts=list(scripts.values())[:1]), self.assertRaises(ValueError):
                M.patch_html(self.parent, scripts)
        for old, _, label in M.ANCHORS + ((M.INSERT_BEFORE, '', 'index'),):
            with self.subTest(anchor=label), self.assertRaises(ValueError):
                M.patch_html(self.parent.replace(old, old + old), self.scripts)
            with self.subTest(anchor=label, missing=True), self.assertRaises(ValueError):
                M.patch_html(self.parent.replace(old, ''), self.scripts)

    def test_viewer_unchanged_and_runtime_adds_no_storage_or_domain(self):
        original = '<!doctype html><body>viewer</body>'
        self.assertEqual(M.patch_viewer(original, self.scripts), original)
        runtime = self.scripts[M.MODULES[0]]
        for forbidden in ('localStorage', 'sessionStorage', 'core.v79', 'state.v79', 'WORLD.links=', 'enterZone='):
            self.assertNotIn(forbidden, runtime)


if __name__ == '__main__':
    unittest.main()
