import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v79_places  # noqa: E402

RUNTIME = (GAME / 'src/v79/places-runtime.js').read_text(encoding='utf-8')
SRC = GAME / 'src/v79'


class PlacesPatchTest(unittest.TestCase):
    PARENT = ('<html><body><div id="trackedObjective" hidden></div><script>'
              'function buildZone(zone){}function enterZone(id,viaCode=null,restoredPose=null){}function objectDialogue(){}'
              'function npcDialogue(n){}function showDialogue(){}function safePosition(){}function addSolid(){}function buildFloor(){}'
              'function v28Rest(){}function v29AtStash(){return zone?.type===\'v28-hideout\'}function updateHUD(){}function v20UpdateTrackedObjective(){}'
              'const z={v51Interior:true,v51ParentCellId:1};const V25_DATA={};window.__SOMA_V45__={};window.__SOMA_V54__={};</script>'
              + ''.join(f'<script id="{o}"></script>' for o in v79_places.OWNERS) + '</body></html>')

    def test_patch_appends_once_after_every_owner(self):
        html = v79_places.patch_html(self.PARENT, {'places-runtime': RUNTIME})
        self.assertEqual(html.count('id="soma-v79-places"'), 1)
        for owner in v79_places.OWNERS:
            self.assertLess(html.index(f'id="{owner}"'), html.index('id="soma-v79-places"'))
        with self.assertRaises(ValueError):
            v79_places.patch_html(html, {'places-runtime': RUNTIME})
        self.assertEqual(v79_places.patch_viewer('<x>', {}), '<x>')

    def test_patch_refuses_missing_anchor_owner_or_unsafe_script(self):
        for anchor in v79_places.ANCHORS:
            with self.assertRaises(ValueError, msg=anchor):
                v79_places.patch_html(self.PARENT.replace(anchor, 'x'), {'places-runtime': RUNTIME})
        for anchor in v79_places.UNIQUE_ANCHORS:
            with self.assertRaises(ValueError, msg=anchor):
                v79_places.patch_html(self.PARENT.replace('</script>', anchor + '</script>', 1), {'places-runtime': RUNTIME})
        for owner in v79_places.OWNERS:
            with self.assertRaises(ValueError):
                v79_places.patch_html(self.PARENT.replace(f'id="{owner}"', 'id="x"'), {'places-runtime': RUNTIME})
        with self.assertRaises(ValueError):
            v79_places.patch_html(self.PARENT, {'places-runtime': '</script><b>'})
        with self.assertRaises(ValueError):
            v79_places.patch_html(self.PARENT, {})
        with self.assertRaises(ValueError):
            v79_places.patch_html(self.PARENT, {'places-runtime': 'function buildZone(zone){}'})

    def test_runtime_does_not_repeat_unique_anchors_of_any_extension(self):
        # A runtime is injected as text: it must not contain an anchor another patch counts in the page.
        for anchor in v79_places.UNIQUE_ANCHORS + ('function interact(', 'function nearest(', 'function clearPoliceHeat(',
                                                   'function v27Stats(', 'function v28State(', 'const V26_DATA=', 'v42LastShot='):
            self.assertNotIn(anchor, RUNTIME, anchor)

    def test_runtime_keeps_native_owners(self):
        self.assertNotRegex(RUNTIME, r'localStorage|sessionStorage|setItem\(')
        self.assertNotRegex(RUNTIME, r'Math\.random')
        self.assertIn("const FLAG='places79'", RUNTIME)
        self.assertIn('v51Interior:true,v51ParentCellId:def.cell', RUNTIME)
        self.assertIn("type:'v28-hideout'", RUNTIME)

    def test_shared_runtimes_accept_real_cell_interiors(self):
        # Minimal additive hooks in three shared runtimes (see DOC_places.md).
        self.assertIn('v51Interior&&/^V52-/.test(String(zone.v51ParentCellId', (SRC / 'cyberspace-runtime.js').read_text(encoding='utf-8'))
        self.assertIn('z.v51Interior&&/^V52-/.test(String(z.v51ParentCellId', (SRC / 'arcade-runtime.js').read_text(encoding='utf-8'))
        self.assertIn("typeof z.w79Bench==='string'&&BENCH_INSTALLATIONS[z.w79Bench]", (SRC / 'workshop-runtime.js').read_text(encoding='utf-8'))


if __name__ == '__main__':
    unittest.main()
