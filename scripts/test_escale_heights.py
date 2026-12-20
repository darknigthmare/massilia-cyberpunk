"""Small synthetic IGN join against actual neighbouring Rade footprints.

Run from the repository root with python3 -m unittest scripts.test_escale_heights.
Requires the same GEOS C library and compiler as scripts/escale_heights.py.
"""
import gzip
import json
import os
from pathlib import Path
import struct
import subprocess
import tempfile
import unittest

if __package__:
    from . import escale_heights as layer
else:
    import escale_heights as layer


class PartitionTests(unittest.TestCase):
    def test_partition_ownership(self):
        # Union contours of adjacent OSM ways 1362888702/03, 955885892/93
        # and 955885912/13. All heights and source IDs below are fixtures.
        first = ('853580.5 6276843.1,853586.9 6276846.7,853598.8 6276825.6,'
                 '853592.4 6276822,853583.4 6276816.9,853571.5 6276838,853580.5 6276843.1')
        second = ('856398 6279563.2,856404.7 6279560.8,856401.5 6279551.4,'
                  '856393.6 6279554.4,856387.2 6279557.7,856391.6 6279566.4,856398 6279563.2')
        third = ('856484.4 6279535.7,856480.6 6279526.8,856473.8 6279529.7,'
                 '856467 6279532.6,856470.8 6279541.5,856477.6 6279538.6,856484.4 6279535.7')
        header = 'WKT;ID;HAUTEUR;ETAT;ACQU_ALTI;PREC_ALTI\n'
        candidates = [
            (first, 'A', 7.3),
            # Competing owners must invalidate both proposed partitions.
            (second, 'B', 5.2), (second, 'C', 9.5),
            # The first fragment already has a protected BDNB assignment.
            (third, 'D', 6.1),
        ]
        data = layer.DATA
        info = json.loads((data / 'rade-region.json').read_bytes())
        with tempfile.TemporaryDirectory() as work:
            folder = Path(work)
            command = [folder / x for x in ('join', 'grid', 'codes', 'raw', '13', '83', '84', 'prior')]
            exe, grid, codes, output, a, b, c, prior = command
            subprocess.run(['g++', '-std=c++17', '-fopenmp', Path(layer.__file__).with_suffix('.cpp'),
                            '-l:libgeos_c.so.1', '-o', exe], check=True)
            codes.write_text(''.join(f"{r['code']}\n" for r in info['anchors']), encoding='ascii')
            grid.write_bytes(gzip.decompress((data / 'rade-buildings.bin').read_bytes()))
            reserved = bytearray(info['stats']['buildings'] * 2)
            struct.pack_into('<H', reserved, 9175 * 2, 45)
            prior.write_bytes(reserved)
            a.write_text(header + ''.join(
                f'"POLYGON (({pts}))";{key};{height};En service;Photogrammétrie;1.5\n'
                for pts, key, height in candidates), encoding='utf-8')
            for table in (b, c):
                table.write_text(header, encoding='utf-8')
            stats = json.loads(subprocess.check_output(command, env=dict(os.environ, OMP_NUM_THREADS='1')))
            self.assertEqual(stats['ignPartitions'], 1)
            self.assertEqual(stats['ignFragments'], 2)
            expected = bytearray(len(reserved))
            struct.pack_into('<HH', expected, 4980 * 2, 73, 73)
            self.assertEqual(output.read_bytes(), expected)


if __name__ == '__main__':
    unittest.main()
