'use strict';
// Export the actual upward faces of the viewer, in Lambert-93. Open
// structures have reverse faces too. Never count them a second time.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../game/tests/v78/architecture-fixture.cjs');
const cell = process.argv[2] || 'V52-MC-E05-S01';
const world = path.join(H.game, 'data/v69/world');
const manifest = JSON.parse(fs.readFileSync(path.join(world, 'manifest.json')));
const target = manifest.tiles.find(t => t.cellId === cell);
const ids = manifest.tiles.filter(t => Math.abs(t.gridX - target.gridX) <= 1 &&
  Math.abs(t.gridY - target.gridY) <= 1).map(t => t.cellId);
const bundle = H.installed(ids, world);
const entries = new Map(bundle.entries.map(e => [e.tile.cellId, e]));
const html = fs.readFileSync(path.join(H.game, 'metropole-viewer-v78.html'), 'utf8');
const env = H.environment(true, html);
const options = env.U.geometryOptions(entries, new Set(ids), env.A, bundle.parts);
const geometry = env.V.buildTile(entries.get(cell), {
  geo: env.G, terrain: env.T, fidelity: env.F, architecture: env.A,
}, options);

const buildings = entries.get(cell).layers.vector.featureCollection.features
  .filter(f => f.properties['soma:layer'] === 'buildings')
  .map(f => f.properties.canonical_id);
const [east, north] = geometry.centerL93;
const v = geometry.vertices;
const roofs = {};
const wings = env.c.__SOMA_CENTRE_LIDAR_DATA__.wings;
for (const {start, end, facts} of geometry.architecture71.ranges) {
  const triangles = [];
  for (let i = start * 9; i < end * 9; i += 27) {
    if (v[i + 4] <= 0) continue;
    triangles.push([i, i + 9, i + 18].map(j => [east + v[j], north - v[j + 2]]));
  }
  assert.ok(triangles.length, facts.id);
  const row = roofs[facts.id] ??= {triangles: [], source: facts.heightSource,
    estimated: facts.heightQuality === 'estimated', parts: []};
  if (facts.id === wings.id) {
    assert.equal(cell, 'V52-MC-E05-S01');
    assert.equal(facts.heightSource, 'estimated-lidar-roof');
    assert.equal(facts.lidar78.wing, row.parts.length);
    const [top, ground] = wings.parts[facts.lidar78.wing].sample;
    assert.equal(facts.baseAltitudeNGFMeters, ground/10);
    assert.equal(facts.heightMeters, (top-ground)/10);
  } else if (facts.step78) {
    assert.equal(facts.id, env.c.__SOMA_ROME_PARTIAL_DATA__.step.id);
    assert.equal(row.parts.length, facts.step78.level);
    assert.ok(row.parts.length < 2);
  } else assert.ok(!row.parts.length || facts.ign78?.parts === 6, facts.id);
  assert.equal(row.source, facts.heightSource);
  row.parts.push({height: facts.heightMeters, base: facts.baseAltitudeNGFMeters,
    ign: facts.ign78?.id, wing: facts.lidar78?.wing});
  row.triangles.push(...triangles);
}
assert.deepEqual(Object.keys(roofs).sort(), buildings.sort());
const step = env.c.__SOMA_ROME_PARTIAL_DATA__.step;
if (step.tiles[cell]) {
  assert.equal(roofs[step.id].source, 'estimated-lidar-step');
  assert.equal(roofs[step.id].parts.length, 2);
}
if (cell === 'V52-MC-E05-S01') {
  const volumes = roofs['osm/way/68983397'].parts;
  assert.equal(volumes.length, 6);
  assert.equal(new Set(volumes.map(p => p.ign)).size, 6);
  assert.deepEqual(roofs[wings.id].parts.map(p => p.wing), [0, 1]);
}
process.stdout.write(JSON.stringify({cell, bounds: target.boundsL93, roofs, source: manifest.source.sha256}));
