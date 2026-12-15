"""Exercise campaign surface integration on the real frozen WebGL2 program."""
from pathlib import Path
import sys
import unittest

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
from tools import v78_campaign_materials as M


def script(html, name):
    start = html.index('id="' + name + '"')
    return html[html.index('>', start)+1:html.index('</script>', start)]


def renderer(html):
    start = html.index('class GLRenderer{')
    return html[start:html.index('</script>', start)]


class CampaignMaterialPatchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        parent = GAME / 'SOMA_MASSILIA_URBAIN_v0_77.html'
        if not parent.exists():
            raise unittest.SkipTest('Prepare the frozen v77 campaign first.')
        cls.parent = parent.read_text(encoding='utf-8')
        source = GAME / 'src/v78/campaign-materials.js'
        cls.modules = {M.MODULES[0]: source.read_text()}
        cls.html = M.patch_html(cls.parent, cls.modules)

    def test_local_shader_module_loads_before_renderer_and_is_campaign_only(self):
        self.assertEqual(script(self.html, M.SCRIPT).strip(), self.modules[M.MODULES[0]].strip())
        self.assertLess(self.html.index(M.SCRIPT), self.html.index('class GLRenderer{'))
        self.assertEqual(M.patch_viewer('viewer', self.modules), 'viewer')
        self.assertNotIn('localStorage', self.modules[M.MODULES[0]])
        self.assertNotIn('fetch(', self.modules[M.MODULES[0]])

    def test_v69_depth_and_sign_program_are_intact(self):
        before, after = renderer(self.parent), renderer(self.html)
        for start, end in [('gl_Position=uVP*', 'vPos=aPos;'),
                           ('GLRenderer.prototype.prepareSigns=', '/* 0.20')]:
            original = before[before.index(start):before.index(end)]
            self.assertIn(original, after)
        self.assertIn('layout(location=3) in float aFinish78;', after)
        self.assertIn('out vec4 outColor;${' + M.API + '.fragment}', after)
        self.assertIn('if(vFinish78!=0.0)col=finish78(col,wet,nearby);outColor=vec4(mix(col,uFogColor,', after)
        self.assertIn('.drawStatic(this);if(dynamicGeo.v.length){window.__SOMA_PERF65__.uploadDynamic(', after)
        self.assertEqual(before[before.index(' resize(){'):before.index('this.bind(this.sb);g.drawArrays(')],
                         after[after.index(' resize(){'):after.index('this.bind(this.sb);'+M.API+'.drawStatic(')])

    def test_legacy_light_and_rain_are_skipped_only_at_zero_weight(self):
        before, after = renderer(self.parent), renderer(self.html)
        grain = before[before.index('float grain='):before.index('float edge=abs(vNormal.y);')]
        rain = before[before.index('float edge=abs(vNormal.y);'):before.index('col+=wet*')]
        band = before[before.index('col+=wet*'):before.index('outColor=vec4(mix(col,uFogColor,')]
        self.assertIn('float wet=0.0;if(uWet!=0.0){' + rain.replace('float wet=', 'wet=') + '}', after)
        self.assertIn('float nearby=1.0-smoothstep(15.0,70.0,distance(vPos,uCam));', after)
        self.assertIn('if(vFinish78==0.0||nearby<1.0){' + grain.replace('vec3 col=', 'col=') + band + '}', after)
        self.assertIn('flat out float vFinish78;', after)
        with self.assertRaises(ValueError):
            M.renderer(before.replace('float grain=', 'float unexpected='))

    def test_only_actual_emissions_are_annotated_after_terrain_and_before_survey_markers(self):
        wall = script(self.html, 'soma-v68-building-renderer')
        self.assertLess(wall.index('g.quad(...face,'), wall.index('.wall(z,g.v,start78,p);'))
        self.assertLess(wall.index('.wall(z,g.v,start78,p);'), wall.index('const clearHeight ='))
        road = script(self.html, 'soma-v59-fidelity-runtime')
        self.assertLess(road.index('g.tri([a[0],levels[layer]'), road.index('.ground(z,g.v,start78,layer)'))
        terrain = script(self.html, 'soma-v50-playable-truth-cells')
        self.assertLess(terrain.index('?.buildTerrain(z,g,'), terrain.index(".ground(z,g.v,terrainStart78,'base')"))
        self.assertIn(".ground(z,g.v,start78,green?'green':'base')", terrain)
        self.assertIn('asFloat32(result.static);' + M.API + '.finish(result);', script(self.html, 'soma-v55-runtime'))
        self.assertIn('.compose(list,out);return{vertices:out,', script(self.html, 'soma-v54-runtime'))
        for name in ['soma-v56-terrain-runtime', 'soma-v65-performance-core', 'soma-v52-runtime']:
            self.assertEqual(script(self.html, name), script(self.parent, name))

    def test_duplicate_or_missing_anchors_and_invalid_modules_are_rejected(self):
        with self.assertRaises(ValueError):
            M.patch_html(self.html, self.modules)
        for value in [None, ' ', '</ScRiPt>']:
            with self.subTest(value=value), self.assertRaises(ValueError):
                M.patch_html(self.parent, {M.MODULES[0]: value})
        body = renderer(self.parent)
        for broken in [body + body, body.replace('vPos=aPos;', '')]:
            with self.subTest(size=len(broken)), self.assertRaises(ValueError):
                M.renderer(broken)


if __name__ == '__main__':
    unittest.main()
