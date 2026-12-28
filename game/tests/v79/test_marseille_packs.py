import hashlib
import json
import tempfile
import unittest
import zipfile
from pathlib import Path

from tools import v79_marseille_cadastre as cadastre
from tools import v79_marseille_install as tool


def archive(path, files):
    with zipfile.ZipFile(path, 'w') as z:
        for name, value in files.items():
            z.writestr(name, value if isinstance(value, bytes) else json.dumps(value))


class Packs(unittest.TestCase):
    def test_only_region_files_leave_an_archive(self):
        for ok in ('b+0+1/index.json', '13002_b+0-1/V52-MC-E01-N03.m79', 'cadastre/V52-MC-W12-S03.json.gz', 'b-1+0/ensemble.webp'):
            self.assertTrue(tool.safe(ok), ok)
        for bad in ('../x.json', '/etc/x.json', 'a/../../x.json', 'a/b/c.json', 'a\\b.json', 'x.json', 'a/run.py', 'a/x.json\n'):
            self.assertFalse(tool.safe(bad), bad)

    def test_unpack_keeps_a_region_made_here_and_merges_the_land_registry(self):
        with tempfile.TemporaryDirectory() as t:
            t = Path(t)
            local = t / 'local'
            tool.write(local / 'b+0+0/index.json', {'cells': [{'id': 'ici'}]})
            tool.write(local / 'cadastre/index.json', {'cells': {'A': 1}})
            archive(t / 'x.zip', {'b+0+0/index.json': {'cells': []}, 'b+0+1/index.json': {'cells': [{'id': 'V52-MC-E01-S12'}]},
                                  'b+0+1/V52-MC-E01-S12.m79': b'x', 'cadastre/index.json': {'date': 'd', 'cells': {'B': 2}}, 'cadastre/B.json.gz': b'y'})
            self.assertEqual(tool.unpack(t / 'x.zip', local), ['b+0+1'])
            self.assertEqual(tool.read(local / 'b+0+0/index.json')['cells'], [{'id': 'ici'}])
            self.assertEqual(tool.read(local / 'cadastre/index.json'), {'date': 'd', 'cells': {'A': 1, 'B': 2}})
            self.assertEqual((local / 'b+0+1/V52-MC-E01-S12.m79').read_bytes(), b'x')
            tool.listing(local)
            self.assertEqual(tool.read(local / 'regions.json')['regions'], ['b+0+0', 'b+0+1'])
            archive(t / 'bad.zip', {'../dehors.json': {}})
            with self.assertRaises(SystemExit):
                tool.unpack(t / 'bad.zip', local)
            self.assertFalse((t / 'dehors.json').exists())

    def test_an_archive_must_match_its_fingerprint(self):
        with tempfile.TemporaryDirectory() as t:
            f = Path(t) / 'a'
            f.write_bytes(b'abc')
            good = {'bytes': 3, 'sha256': hashlib.sha256(b'abc').hexdigest()}
            self.assertTrue(tool.check(f, good))
            self.assertFalse(tool.check(f, {**good, 'sha256': '0' * 64}))

    def test_published_list_is_complete(self):
        packs = tool.read(tool.LIST)
        self.assertRegex(packs['url'], r'^https://github\.com/darknigthmare/massilia-cyberpunk/releases/download/[\w.-]+/$')
        for name, s in packs['sets'].items():
            self.assertTrue(s['archives'] and s['cells'] > 0, name)
            for x in s['archives']:
                self.assertRegex(x['sha256'], r'^[0-9a-f]{64}$')
                self.assertRegex(x['name'], r'^[\w.-]+\.zip$')

    def test_land_registry_cells_and_rings(self):
        self.assertEqual(cadastre.grid('V52-MC-33'), (0, 0))
        self.assertEqual(cadastre.grid('V52-MC-12'), (-1, -2))
        self.assertEqual(cadastre.grid('V52-MC-W12-S03'), (-12, 3))
        self.assertEqual(cadastre.ring([(10, 10), (12, 10), (12, 8), (10, 10)], 10, 10), [0, 0, 20, 0, 0, 20])
        self.assertIsNone(cadastre.ring([(0, 0), (.01, 0), (0, 0)], 0, 0))


if __name__ == '__main__':
    unittest.main()
