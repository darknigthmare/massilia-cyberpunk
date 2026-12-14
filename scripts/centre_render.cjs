'use strict';
// Exercise the generated viewer one cell at a time without allocating a
// complete WebGL scene. A fragmented building contributes one height only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../game/tests/v78/architecture-fixture.cjs');
const world = path.join(H.game, 'data/v69/world');
const cells = JSON.parse(fs.readFileSync(path.join(world, 'manifest.json'))).tiles.map(t => t.cellId);
const html = fs.readFileSync(path.join(H.game, 'metropole-viewer-v78.html'), 'utf8');
const env = H.environment(true, html);
const deps = {geo: env.G, terrain: env.T, fidelity: env.F, architecture: env.A};
const data = env.c.__SOMA_CENTRE_HEIGHT_DATA__;
const estimates = new Map(), open = new Set(), shelters = new Set();
const counts = new Map();
let maxVertices = 0;

for (let i = 0; i < cells.length; i += 6) {
  const bundle = H.installed(cells.slice(i, i + 6), world);
  for (const entry of bundle.entries) {
    const id = entry.tile.cellId;
    assert.equal(entry.layers.vector.contentSHA256, data.cells[id], id);
    const options = env.U.geometryOptions(new Map([[id, entry]]), new Set([id]), env.A, bundle.parts);
    const geometry = env.V.buildTile(entry, deps, options);
    assert.ok(geometry.vertices.every(Number.isFinite), id);
    maxVertices = Math.max(maxVertices, geometry.vertices.length / 9);
    for (const {facts} of geometry.architecture71.ranges) {
      const key = facts.id, source = facts.heightSource;
      if (!counts.has(source)) counts.set(source, new Set());
      counts.get(source).add(key);
      if (facts.appearance.wallSource === 'osm-wall-no') open.add(key);
      if (source === 'estimated-transit-shelter') shelters.add(key);
      if (source.startsWith('estimated-local-')) {
        assert.equal(facts.heightQuality, 'estimated');
        assert.equal(facts.heightMeters, data.estimates[key], key);
        estimates.set(key, facts.heightMeters);
      }
    }
  }
  const done = Math.min(i + 6, cells.length);
  console.log(`Cellules contrôlées : ${done}/${cells.length} (${(done * 100 / cells.length).toFixed(1)} %)`);
}

assert.deepEqual(new Set(estimates.keys()), new Set(Object.keys(data.estimates)));
for (const [source, ids] of counts) console.log(source, ids.size);
console.log('Hauteurs estimées par comparaison locale', estimates.size);
console.log('Structures ouvertes wall=no', open.size);
console.log('Abris de transport simplifiés', shelters.size);
console.log('Maximum de sommets par cellule', maxVertices);
