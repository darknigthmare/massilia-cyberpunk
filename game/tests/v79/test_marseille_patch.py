import gzip
import json
import unittest
from pathlib import Path
import sys

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_marseille as marseille  # noqa: E402


class MarseillePatchTests(unittest.TestCase):
    def setUp(self):
        owners = ''.join(f'<script id="{o}"></script>' for o in marseille.OWNERS)
        self.anchors = [marseille.ROWS] + [before for before, _ in marseille.WINDOWS]
        self.html = '<body>' + '\n'.join(self.anchors) + owners + '</body>'
        self.scripts = {n: '/* ' + n + ' */' for n in marseille.MODULES}

    def test_inserts_modules_in_order_once(self):
        out = marseille.patch_html(self.html, self.scripts)
        at = [out.index(f'id="{sid}"') for sid in marseille.SCRIPT_IDS]
        self.assertEqual(at, sorted(at))
        self.assertLess(out.index('soma-v79-marseille-heights'), at[0])
        for _, after in marseille.WINDOWS:
            self.assertEqual(out.count(after), 1)
        with self.assertRaises(ValueError):
            marseille.patch_html(out, self.scripts)

    def test_refuses_missing_parts(self):
        for a in self.anchors:
            with self.assertRaises(ValueError):
                marseille.patch_html(self.html.replace(a, ''), self.scripts)
        for o in marseille.OWNERS:
            with self.assertRaises(ValueError):
                marseille.patch_html(self.html.replace(o, 'x'), self.scripts)
        for bad in ('', '</SCRIPT>', None):
            with self.assertRaises(ValueError):
                marseille.patch_html(self.html, {**self.scripts, 'marseille-core': bad})

    def test_around_cells_match_their_index(self):
        folder = GAME / 'art/marseille/autour'
        index = json.loads((folder / 'index.json').read_text(encoding='utf-8'))
        self.assertGreater(len(index['cells']), 300)
        self.assertEqual({c['id'] for c in index['cells']}, {p.name[:-8] for p in folder.glob('V52-*.json.gz')})
        for c in index['cells'][::60]:
            data = json.loads(gzip.decompress((folder / (c['id'] + '.json.gz')).read_bytes()))
            self.assertLessEqual({'vector', 'terrain'}, set(data))
            self.assertEqual(c['boundsL93'][2] - c['boundsL93'][0], 250)


if __name__ == '__main__':
    unittest.main()
