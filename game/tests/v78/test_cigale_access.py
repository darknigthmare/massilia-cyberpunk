"""Campaign-only garage and unchanged real-world discovery requirements."""
from pathlib import Path
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v78_cigale_access as access


class GarageTests(unittest.TestCase):
    prefix = 'function conditions(p,includeBusy=true){const v45=window.__SOMA_V45__?.state?.();return K.refusal({'
    gate = ' discovered:!!p&&Object.hasOwn(S.discovered,p.id)'
    api = 'fixture,conditions,summary,catalog:'
    parent = ('<script id="soma-v77-edition"></script><script id="soma-v62-runtime">' + prefix +
              'busy:includeBusy&&busy,real:real(zone),mission:!!v45?.raceActive,' + gate +
              ',sourceValid:!!p&&sourceValid(p)});}const API={' + api + '()=>D};</script></body>')
    scripts = {name: (GAME / 'src/v78' / (name + '.js')).read_text(encoding='utf-8')
               for name in access.MODULES}

    def test_shared_departure_preserves_discovery(self):
        output = access.patch_html(self.parent, self.scripts)
        self.assertEqual(output.count(access.SCRIPT), 1)
        self.assertIn('return K.refusal({...departure78(includeBusy),discovered:!!p&&Object.hasOwn(S.discovered,p.id),'
                      'sourceValid:!!p&&sourceValid(p)});', output)
        self.assertIn('fixture,conditions,departure78,summary,catalog:', output)
        self.assertEqual(output.count('mission:!!v45?.raceActive'), 1)
        for token in ('localStorage', 'sessionStorage', 'state.driving=', 'save()', 'keydown'):
            self.assertNotIn(token, output)
        with self.assertRaises(ValueError):
            access.patch_html(output, self.scripts)

    def test_invalid_module_or_hooks(self):
        for anchor in (self.prefix, self.gate, self.api, 'id="soma-v77-edition"', '</body>'):
            for replacement in ('', anchor + anchor):
                with self.subTest(anchor=anchor, replacement=replacement), self.assertRaises(ValueError):
                    access.patch_html(self.parent.replace(anchor, replacement), self.scripts)
        for module in ({}, {'cigale-access': ' '}, {'cigale-access': '</SCRIPT>'}):
            with self.assertRaises(ValueError):
                access.patch_html(self.parent, module)


if __name__ == '__main__':
    unittest.main()
