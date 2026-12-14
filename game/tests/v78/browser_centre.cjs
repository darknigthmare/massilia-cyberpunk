'use strict';
// Run with the same Playwright harness as browser_viewer.cjs, including on a
// checkout without the optional AMP cache. All coordinates are Lambert-93.
const assert = require('node:assert/strict');
const {run} = require('./browser_harness.cjs');

const witnesses = [
  ['68978421', 894316.868, 6246994.237, 54.500, 'ign-bdtopo-height', 'Référence IGN'],
  ['68971757', 894324.421, 6247133.029, 53.239, 'estimated-local-levels', 'Estimation selon les niveaux'],
  ['68988105', 894083.082, 6246967.000, 53.336, 'estimated-local-area', 'Estimation selon la surface'],
  ['68964348', 894185.349, 6247143.032, 40.168, 'estimated-local-area', 'Structure ouverte'],
  ['605285332', 894279.044, 6246959.636, 34.670, 'estimated-transit-shelter', 'Couverture simplifiée'],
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
      await step('inspect-osm-way-' + id, async () => {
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
        await t.shot('centre-' + id);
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
