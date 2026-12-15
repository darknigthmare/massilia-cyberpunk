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
  ['68970423', 894138.483, 6247135.002, 51.300, 'estimated-lidar-roof', 'Pan estimé par LiDAR'],
  ['68984342', 894105.326, 6247121.411, 56.100, 'estimated-lidar-roof', 'Surface LiDAR'],
  ['68963766', 894123.215, 6247124.055, 34.900, 'estimated-lidar-roof', 'Enveloppe des points'],
  ['68991485', 894105.444, 6247078.704, 45.600, 'estimated-lidar-roof', 'Corps principal'],
  ['68991485', 894114, 6247093.6, 39.500, 'estimated-lidar-roof', 'Aile basse'],
  ['68989052', 894134.768, 6247134.185, 41.445, 'estimated-local-area', 'Estimation selon la surface'],
  ['605285332', 894279.044, 6246959.636, 34.470, 'estimated-lidar-shelter', 'classe 5'],
  ['69127801', 893556.617, 6245968.635, 42.100, 'ign-bdtopo-height', 'Recalage local', 'V52-MC-E02-S05'],
  ['69138504', 893383.2, 6245994.5, 29.0, 'estimated-partial-lidar', 'Toit mitoyen', 'V52-MC-E02-S05'],
  ['69141985', 893551.3, 6246155, 24.03, 'estimated-partial-lidar', 'Pan partiel', 'V52-MC-E02-S04'],
  ['69140638', 893371.508, 6245991.364, 29.900, 'estimated-lidar-roof', 'Surface LiDAR', 'V52-MC-E02-S05'],
  ['69140344', 893534.459, 6246139.856, 33.600, 'estimated-lidar-roof', 'Deux pans estimés par LiDAR', 'V52-MC-E02-S05'],
  ['69137191', 893562.293, 6246147.320, 36.200, 'estimated-lidar-roof', 'Deux pans estimés par LiDAR', 'V52-MC-E02-S05'],
  ['69141487', 893537.400, 6246147.750, 21.745, 'estimated-lidar-step', 'Partie basse', 'V52-MC-E02-S05'],
  ['69141487', 893540.250, 6246147.900, 24.280, 'estimated-lidar-step', 'Pan haut', 'V52-MC-E02-S05'],
  ['69130309', 893544.731, 6246148.658, 28.230, 'estimated-partial-lidar', 'Indice LiDAR partiel', 'V52-MC-E02-S05'],
  ['1323220765', 893525.085, 6245927.182, 24.891, 'estimated-nearby-kiosk', 'kiosque voisin', 'V52-MC-E02-S05'],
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
    for (const [id, east, north, top, source, label, cell = 'V52-MC-E05-S01'] of witnesses) {
      const suffix = id === '68983397' ? '-' + label : id === '68991485' ? (top > 42 ? '-haut' : '-bas') : id === '69141487' ? '-' + (top < 22 ? 'bas' : 'haut') : '';
      await step('inspect-osm-way-' + id + suffix, async () => {
        const pose = [east, north - 40 / Math.tan(1.5), top + 40];
        assert(await page.evaluate(p => window.__SOMA_METRO_VIEWER__.teleportMetric(...p), pose));
        await page.evaluate(() => window.__SOMA_METRO_VIEWER__.ready());
        await page.waitForFunction(cellId => {
          const s = window.__SOMA_METRO_VIEWER__.snapshot();
          return s.targetIds.includes(cellId) && !s.pendingGeometry &&
            s.geometry.meshes && !s.cache.running && !s.cache.queued;
        }, cell);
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
        const description = await page.locator('#architecture71-dialog').innerText();
        assert.ok(description.includes(label));
        if (id === '69141985') {
          assert.ok(description.includes('Hauteur médiane du groupe dominant'));
          assert.ok(description.includes('625 retours sur 957 retenus pour la médiane'));
          assert.ok(description.includes('626 points de classe bâtiment sur 631'));
          assert.ok(description.includes('31,58 m²'));
          assert.ok(!description.includes('skillion'));
        }
        assert.ok(Math.abs(result.selection.baseAltitudeNGFMeters + result.selection.heightMeters - top) < .002);
        await t.shot('centre-' + id + suffix);
        await page.keyboard.press('i');
        await page.locator('#architecture71-dialog').waitFor({state: 'hidden'});
        const scene = await page.evaluate(() => window.__SOMA_METRO_VIEWER__.snapshot());
        assert.equal(scene.buildFailures, 0);
        assert.equal(scene.materials.textureBytes, 1398096);
        assert.equal(scene.materials.vertexStride, 36);
        assert.equal(scene.materials.disposed, false);
        assert.deepEqual(scene.errors, []);
        assert.deepEqual(scene.webglErrors, []);
        return {pose, selection: result.selection};
      });
    }
  },
});
