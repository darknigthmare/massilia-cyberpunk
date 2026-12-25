import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_netrun  # noqa: E402

RUNTIME = (GAME / 'src/v79/netrun-runtime.js').read_text(encoding='utf-8')


class NetrunPatchTest(unittest.TestCase):
    PARENT = ('<html><body><script id="soma-v42-recovery">window.__SOMA_V42__={debitEnergy:v42DeckDebit}</script>'
              '<script>`<div data-v70-hacks></div>`</script></body></html>')

    def test_patch_appends_netrun_once_after_parents(self):
        html = v79_netrun.patch_html(self.PARENT, {'netrun-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-netrun"'), 1)
        self.assertLess(html.index('soma-v42-recovery'), html.index('soma-v79-netrun'))
        self.assertTrue(html.rstrip().endswith('</body></html>'))
        with self.assertRaises(ValueError):
            v79_netrun.patch_html(html, {'netrun-runtime': RUNTIME})

    def test_patch_requires_v42_deck_and_cortex_panel(self):
        for missing in ('soma-v42-recovery', 'debitEnergy:v42DeckDebit', 'data-v70-hacks'):
            with self.assertRaises(ValueError):
                v79_netrun.patch_html(self.PARENT.replace(missing, 'other'), {'netrun-runtime': RUNTIME})

    def test_patch_rejects_unsafe_or_missing_runtime(self):
        for bad in ({}, {'netrun-runtime': ''}, {'netrun-runtime': 'x</script><b>'}):
            with self.assertRaises(ValueError):
                v79_netrun.patch_html(self.PARENT, bad)

    def test_runtime_adds_no_storage_and_reuses_deck(self):
        self.assertNotIn('localStorage', RUNTIME)
        self.assertIn('debitEnergy', RUNTIME)
        self.assertNotIn('core.v79', RUNTIME)


if __name__ == '__main__':
    unittest.main()
