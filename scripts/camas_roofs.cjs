'use strict';
// Export the actual upward faces of the viewer, in Lambert-93. Open
// structures have reverse faces too. Never count them a second time.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../game/tests/v78/architecture-fixture.cjs');
const cell = 'V52-MC-E05-S01';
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
for (const {start, end, facts} of geometry.architecture71.ranges) {
  const triangles = [];
  for (let i = start * 9; i < end * 9; i += 27) {
    if (v[i + 4] <= 0) continue;
    triangles.push([i, i + 9, i + 18].map(j => [east + v[j], north - v[j + 2]]));
  }
  assert.ok(triangles.length && !roofs[facts.id], facts.id);
  roofs[facts.id] = {triangles, source: facts.heightSource, estimated: facts.heightQuality === 'estimated'};
}
assert.deepEqual(Object.keys(roofs).sort(), buildings.sort());
process.stdout.write(JSON.stringify({cell, bounds: target.boundsL93, roofs, source: manifest.source.sha256}));
