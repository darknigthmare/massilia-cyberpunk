import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_bible  # noqa: E402


class BiblePatchTest(unittest.TestCase):
    PARENT = ('<html><head></head><body><div class="modal" id="pause"></div>'
              '<div class="modal" id="options"></div>'
              '<script id="soma-v78-edition"></script><script id="soma-v79-codex"></script></body></html>')
    SCRIPTS = {'bible-runtime': 'window.x=1;'}

    def test_appends_once_after_codex(self):
        html = v79_bible.patch_html(self.PARENT, self.SCRIPTS)
        self.assertEqual(html.count('id="soma-v79-bible"'), 1)
        self.assertLess(html.index('soma-v79-codex'), html.index('soma-v79-bible'))
        with self.assertRaises(ValueError):
            v79_bible.patch_html(html, self.SCRIPTS)

    def test_refuses_missing_anchors_or_unsafe_script(self):
        for old in ('soma-v79-codex', 'soma-v78-edition', 'id="options"'):
            with self.assertRaises(ValueError, msg=old):
                v79_bible.patch_html(self.PARENT.replace(old, 'other'), self.SCRIPTS)
        with self.assertRaises(ValueError):
            v79_bible.patch_html(self.PARENT, {'bible-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_bible.patch_html(self.PARENT, {})

    def test_runtime_source_is_embeddable(self):
        source = (GAME / 'src/v79/bible-runtime.js').read_text(encoding='utf-8')
        html = v79_bible.patch_html(self.PARENT, {'bible-runtime': source})
        self.assertIn('__SOMA_BIBLE79__', html)
        self.assertEqual(v79_bible.MODULES, ('bible-runtime',))


if __name__ == '__main__':
    unittest.main()
