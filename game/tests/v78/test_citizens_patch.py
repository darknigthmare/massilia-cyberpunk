"""Verify the civilian extension can only attach at the intended boundaries."""
from pathlib import Path
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v78_citizens as C


class CitizensPatchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.parent = (GAME / 'SOMA_MASSILIA_URBAIN_v0_77.html').read_text(encoding='utf-8')
        cls.scripts = {k: (GAME / 'src/v78' / (k + '.js')).read_text(encoding='utf-8')
                       for k in C.MODULES}

    def test_single_install_and_no_flyover_or_persistence_changes(self):
        out = C.patch_html(self.parent, self.scripts)
        self.assertEqual(out.count(C.MARKER), 1)
        for method in ('tick(dt)', 'hold(n,dt)', 'arm(g,n,side,coat,skin)',
                       'conversation(n,paras,choices)'):
            self.assertEqual(out.count(C.API + ('.' if method.startswith(('tick', 'conversation'))
                                                else '?.') + method), 1)
        self.assertIs(C.patch_viewer(self.parent, self.scripts), self.parent)
        for item in ('localStorage', 'sessionStorage', 'state.v78', 'save(', 'Math.random('):
            self.assertNotIn(item, self.scripts[C.MODULES[0]])
        with self.assertRaises(ValueError):
            C.patch_html(out, self.scripts)

    def test_changed_anchors_or_missing_runtime_fail_closed(self):
        for scripts in ({}, {C.MODULES[0]: '   '}, {C.MODULES[0]: '</SCRIPT>'}):
            with self.assertRaises(ValueError):
                C.patch_html(self.parent, scripts)
        for anchor in ('function localDialogue(n){', 'const nx=n.x+n.vx*dt,nz=n.z+n.vz*dt;',
                       'arm=(side,phase)=>{const shoulder='):
            with self.subTest(anchor=anchor), self.assertRaises(ValueError):
                C.patch_html(self.parent.replace(anchor, ''), self.scripts)
