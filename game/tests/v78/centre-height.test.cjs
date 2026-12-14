'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./architecture-fixture.cjs');
const world = path.join(H.game, 'data/v69/world');
const target = 'V52-MC-E05-S01';
const viewer = fs.readFileSync(path.join(H.game, 'metropole-viewer-v78.html'), 'utf8');
const env = H.environment(true, viewer);
const data = env.c.__SOMA_CENTRE_HEIGHT_DATA__;

function render(entry, source, deps = env) {
  const entries = new Map(source.entries.map(e => [e.tile.cellId, e]));
  const options = deps.U.geometryOptions(entries, new Set(entries.keys()), deps.A, source.parts);
  return deps.V.buildTile(entry, {
    geo: deps.G, terrain: deps.T, fidelity: deps.F, architecture: deps.A,
  }, options);
}

test('Camas keeps matched heights and NGF bases, including fragments in adjacent cells', () => {
  const source = H.installed([target, 'V52-MC-E06-S01'], world);
  const old = H.environment(false);
  const before = render(source.entries[0], source, old);
  const current = render(source.entries[0], source);
  const previous = new Map(before.architecture71.ranges.map(r => [r.facts.id, r.facts]));
  const bySource = {};
  const calibrated = new Map();
  for (const {facts} of current.architecture71.ranges) {
    const prior = previous.get(facts.id);
    assert.equal(facts.baseAltitudeNGFMeters, prior.baseAltitudeNGFMeters);
    assert.equal(facts.footprint.geometrySHA256, prior.footprint.geometrySHA256);
    assert.equal(facts.heightQuality, prior.heightQuality);
    bySource[facts.heightSource] = (bySource[facts.heightSource] || 0) + 1;
    if (facts.heightSource.startsWith('estimated-local-')) {
      assert.equal(facts.heightMeters, data.estimates[facts.id]);
      assert.equal(facts.heightQuality, 'estimated');
      calibrated.set(facts.id, facts);
    } else if (facts.heightSource === 'estimated-transit-shelter') {
      assert.equal(facts.sourceTags.shelter_type, 'public_transport');
      assert.equal(facts.appearance.lightingSource, 'none');
      assert.equal(facts.heightMeters, 2.7);
    } else {
      assert.equal(facts.heightSource, prior.heightSource);
      assert.equal(facts.heightMeters, prior.heightMeters);
    }
  }
  assert.deepEqual(bySource, {
    'ign-bdtopo-height': 411, 'estimated-local-levels': 59,
    'estimated-local-area': 73, 'estimated-transit-shelter': 4, 'estimated-from-levels': 1,
  });
  assert.equal(current.counts.estimatedBuildings, 137);
  assert.equal(current.counts.terrainTriangles, before.counts.terrainTriangles);
  assert.equal(current.counts.roadTriangles, before.counts.roadTriangles);
  const east = render(source.entries[1], source);
  const shared = east.architecture71.ranges.filter(r => calibrated.has(r.facts.id));
  assert.ok(shared.length);
  for (const {facts} of shared) {
    const left = calibrated.get(facts.id);
    assert.equal(facts.baseAltitudeNGFMeters, left.baseAltitudeNGFMeters);
    assert.equal(facts.heightMeters, left.heightMeters);
  }
});

test('reject other data, test fixtures and priority dimensions', () => {
  const adjust = env.c.__SOMA_CENTRE_HEIGHTS__.adjust;
  const {layers} = H.installed([target], world).entries[0];
  const p = layers.vector.featureCollection.features.find(f => f.id === 'osm/way/68971757').properties;
  const d = Object.freeze(env.F.dimension(p, 8));
  assert.notEqual(adjust(layers.vector, p, d), d);
  for (const delta of [{sourceReceipt: {sha256: 'wrong'}}, {contentSHA256: 'stale'},
                       {testOnly: true}, {v53Synthetic: true}]) {
    assert.equal(adjust({...layers.vector, ...delta}, p, d), d);
  }
  for (const delta of [{height: 12}, {'building:part': 'yes'}, {min_height: 1}, {'roof:height': 1}]) {
    assert.equal(adjust(layers.vector, {...p, ...delta}, d), d);
  }
  for (const heightSource of ['osm-height', 'ign-bdtopo-height']) {
    const priority = {...d, heightSource};
    assert.equal(adjust(layers.vector, p, priority), priority);
  }
});
