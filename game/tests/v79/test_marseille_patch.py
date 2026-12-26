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
        art = GAME / 'art/marseille'
        regions = json.loads((art / 'regions.json').read_text(encoding='utf-8'))['regions']
        seen = set()
        for name in regions:
            with self.subTest(region=name):
                self.check_region(art / name)
                ids = {c['id'] for c in json.loads((art / name / 'index.json').read_text(encoding='utf-8'))['cells']}
                self.assertFalse(seen & ids, 'une cellule est livrée deux fois')
                seen |= ids
        self.assertEqual(len(seen), 478)

    def test_commune_tool_keeps_only_cells_the_source_covers(self):
        from tools import v79_marseille_commune as tool
        w, s, e, n = tool.bounds(3, 5)
        self.assertEqual((e - w, n - s), (250, 250))
        cells = {(3, 5), (4, 5), (40, 5)}
        self.assertEqual(tool.inside(cells, None), cells)
        self.assertEqual(tool.inside(cells, (w, s, e + 250, n)), {(3, 5), (4, 5)})
        self.assertEqual(tool.inside(cells, (w + 1, s, e + 250, n)), {(4, 5)})

    def test_local_regions_are_not_shipped(self):
        import subprocess
        out = subprocess.run(['git', 'ls-files', 'art/marseille/local'], cwd=GAME, capture_output=True, text=True).stdout.split()
        self.assertEqual(out, ['art/marseille/local/regions.json'])
        shown = subprocess.run(['git', 'show', ':./art/marseille/local/regions.json'], cwd=GAME, capture_output=True, text=True).stdout
        self.assertEqual(json.loads(shown)['regions'], [])

    def check_region(self, folder):
        index = json.loads((folder / 'index.json').read_text(encoding='utf-8'))
        for extra in ('relief.json.gz', 'ensemble.webp'):
            self.assertTrue((folder / extra).exists(), extra)
        self.assertEqual(index['relief']['step'], 5)
        self.assertEqual({c['id'] for c in index['cells']}, {p.name[:-8] for p in folder.glob('V52-*.json.gz')})
        for c in index['cells'][::60]:
            data = json.loads(gzip.decompress((folder / (c['id'] + '.json.gz')).read_bytes()))
            self.assertLessEqual({'vector', 'terrain'}, set(data))
            self.assertEqual(c['boundsL93'][2] - c['boundsL93'][0], 250)


if __name__ == '__main__':
    unittest.main()
