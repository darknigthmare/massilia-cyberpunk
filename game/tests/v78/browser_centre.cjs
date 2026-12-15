'use strict';
// Run with the same Playwright harness as browser_viewer.cjs, including on a
// checkout without the optional AMP cache. All coordinates are Lambert-93.
const assert = require('node:assert/strict');
const {run} = require('./browser_harness.cjs');

const witnesses = [
  ['68978421', 894316.868, 6246994.237, 54.500, 'ign-bdtopo-height', 'Référence IGN'],
  ['68971757', 894324.421, 6247133.029, 54.000, 'ign-bdtopo-height', 'BATIMENT'],
  ['68964348', 894185.349, 6247143.032, 35.900, 'ign-bdtopo-height', 'Structure ouverte'],
  ['68983397', 894136.705, 6246970.052, 62.300, 'ign-bdtopo-height', 'BATIMENT0000000266957745'],
  ['68983397', 894133.743, 6246994.162, 53.400, 'ign-bdtopo-height', 'BATIMENT0000000266957751'],
  ['68984342', 894105.326, 6247121.411, 56.100, 'estimated-lidar-roof', 'Surface LiDAR'],
  ['68963766', 894123.215, 6247124.055, 34.900, 'estimated-lidar-roof', 'Enveloppe des points'],
  ['68991485', 894105.444, 6247078.704, 47.658, 'estimated-local-levels', 'Estimation selon les niveaux'],
  ['68989052', 894134.768, 6247134.185, 41.445, 'estimated-local-area', 'Estimation selon la surface'],
  ['605285332', 894279.044, 6246959.636, 34.470, 'estimated-lidar-shelter', 'classe 5'],
];

run({
  scope: 'centre', script: __filename,
  instrumentation: [
    'Request the bundled centre with the native world parameter. Position the camera over prepared triangles via teleportMetric and synthetic mouse drag.',
    'Use normal picking and the visible inspection dialog. No geometry, height, response or selection is injected.',
  ],
  scenario: async t => {
    const {page, step} = t;
    await step('open-bundled-centre', async () => {
      const url = new URL('metropole-viewer-v78.html?world=data/v69/world/manifest.json', t.opts.url);
      assert.equal((await page.goto(url.href)).status(), 200);
      await page.evaluate(() => window.__SOMA_METRO_VIEWER__.ready());
      return page.evaluate(() => window.__SOMA_METRO_VIEWER__.snapshot().mode);
    });
    for (const [id, east, north, top, source, label] of witnesses) {
      const suffix = id === '68983397' ? '-' + label : '';
      await step('inspect-osm-way-' + id + suffix, async () => {
        const pose = [east, north - 40 / Math.tan(1.5), top + 40];
        assert(await page.evaluate(p => window.__SOMA_METRO_VIEWER__.teleportMetric(...p), pose));
        await page.evaluate(() => window.__SOMA_METRO_VIEWER__.ready());
        await page.waitForFunction(() => {
          const s = window.__SOMA_METRO_VIEWER__.snapshot();
          return s.targetIds.includes('V52-MC-E05-S01') && !s.pendingGeometry &&
            s.geometry.meshes && !s.cache.running && !s.cache.queued;
        });
        await page.locator('#scene').dispatchEvent('mousedown');
        await page.evaluate(() => {
          const yaw = window.__SOMA_METRO_VIEWER__.snapshot().camera.yaw;
          window.dispatchEvent(new MouseEvent('mousemove', {movementX: -yaw / .002, movementY: 475}));
          window.dispatchEvent(new MouseEvent('mouseup'));
        });
        await page.locator('#architecture71-open').click();
        await page.waitForFunction(() => window.__SOMA_ARCHITECTURE71_VIEWER__.snapshot().phase === 'ready');
        const result = await page.evaluate(() => window.__SOMA_ARCHITECTURE71_VIEWER__.snapshot().result);
        assert.equal(result.selection?.id, 'osm/way/' + id);
        assert.equal(result.selection.heightSource, source);
        assert.ok((await page.locator('#architecture71-dialog').innerText()).includes(label));
        assert.ok(Math.abs(result.selection.baseAltitudeNGFMeters + result.selection.heightMeters - top) < .002);
        await t.shot('centre-' + id + suffix);
        await page.keyboard.press('i');
        await page.locator('#architecture71-dialog').waitFor({state: 'hidden'});
        const scene = await page.evaluate(() => window.__SOMA_METRO_VIEWER__.snapshot());
        assert.equal(scene.buildFailures, 0);
        assert.deepEqual(scene.errors, []);
        assert.deepEqual(scene.webglErrors, []);
        return {pose, selection: result.selection};
      });
    }
  },
});
