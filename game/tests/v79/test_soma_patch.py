import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
sys.path.insert(0, str(GAME / 'tools'))

import v79_soma as M  # noqa: E402

RUNTIME = (GAME / 'src/v79/soma-runtime.js').read_text(encoding='utf-8')
PARENT = ('<html><body><script id="soma-v78-edition"></script>' + ''.join(
    f'<!-- {a} -->' for a in M.REQUIRED) + '</body></html>')


class SomaPatchTest(unittest.TestCase):
    def test_adds_one_script_before_body(self):
        out = M.patch_html(PARENT, {'soma-runtime': RUNTIME})
        self.assertEqual(out.count('id="soma-v79-soma"'), 1)
        self.assertLess(out.index('id="soma-v79-soma"'), out.index('</body>'))

    def test_refuses_twice(self):
        out = M.patch_html(PARENT, {'soma-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            M.patch_html(out, {'soma-runtime': RUNTIME})

    def test_refuses_missing_owner(self):
        for anchor in M.REQUIRED:
            with self.subTest(anchor=anchor), self.assertRaises(ValueError):
                M.patch_html(PARENT.replace(f'<!-- {anchor} -->', ''), {'soma-runtime': RUNTIME})

    def test_refuses_invalid_module(self):
        for bad in (None, '', 'x</script>'):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                M.patch_html(PARENT, {'soma-runtime': bad})

    def test_runtime_adds_no_storage_key(self):
        self.assertNotIn('localStorage', RUNTIME)
        self.assertIn("module.exports=API", RUNTIME)


if __name__ == '__main__':
    unittest.main()
