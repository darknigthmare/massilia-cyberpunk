'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const H = require('./architecture-fixture.cjs');

const target = 'V52-MC-E05-S01';
const neighbour = 'V52-MC-E05-S00';

const source = H.installed([target, neighbour], path.join(H.game, 'data/v69/world'));
const old = H.environment(false), current = H.environment(true);
const entries = new Map(source.entries.map(entry => [entry.tile.cellId, entry]));

function render(env, entry, selected = entries) {
  const options = env.U.geometryOptions(selected, new Set(selected.keys()), env.A, source.parts);
  return env.V.buildTile(entry, {
    geo: env.G, terrain: env.T, fidelity: env.F, architecture: env.A,
  }, options);
}

function vertices(g, range) {
  return g.vertices.subarray(range.start * 9, range.end * 9);
}

test('Camas preserves all original roof tops and drops only explicit wall=no façades', () => {
  const entry = entries.get(target);
  const original = JSON.stringify(entry.layers.vector);
  const before = render(old, entry), after = render(current, entry);
  const byId = new Map(before.architecture71.ranges.map(r => [r.facts.id, r]));
  const tags = new Map(entry.layers.vector.featureCollection.features.map(f => [f.id, f.properties]));
  assert.equal(after.architecture71.ranges.length, 548);
  for (const key of ['terrainTriangles', 'missingTerrainTriangles', 'roadTriangles', 'buildings',
                     'ignHeightBuildings', 'estimatedBuildings', 'missingGroundBuildings']) {
    assert.equal(after.counts[key], before.counts[key], key);
  }
  let open = 0, estimated = 0, backfaces = 0;
  for (const range of after.architecture71.ranges) {
    const facts = range.facts, previous = byId.get(facts.id), p = tags.get(facts.id);
    const v = vertices(after, range), prior = vertices(before, previous);
    if (p.wall !== 'no') {
      assert.deepEqual(v, prior);
      assert.equal(JSON.stringify(facts), JSON.stringify(previous.facts));
      continue;
    }
    open++;
    if (facts.heightQuality === 'estimated') estimated++;
    assert.equal(facts.sourceTags.wall, 'no');
    assert.equal(facts.appearance.wallSource, 'osm-wall-no');
    assert.equal(facts.appearance.lightingSource, 'none');
    assert.equal(facts.physicalAccessVerified, false);
    for (const key of ['heightSource', 'heightMeters', 'minHeightMeters', 'baseAltitudeNGFMeters']) {
      assert.equal(facts[key], previous.facts[key], key);
    }
    // Each native roof triangle is followed by its reverse face. No walls,
    // windows or skirts may remain, and the original top face is unchanged.
    assert.equal(p['soma:mesh53'].length, 1);
    assert.equal(v.length, p['soma:mesh53'][0].trianglesL93.length * 54);
    for (let i = 0; i < v.length; i += 54) {
      assert.deepEqual(v.subarray(i, i + 27), prior.subarray(i / 2, i / 2 + 27));
      assert.equal(v[i + 4], 1);
      assert.equal(v[i + 31], -1);
      for (const [front, back] of [[0, 27], [9, 45], [18, 36]]) {
        assert.deepEqual(v.subarray(i + front, i + front + 3), v.subarray(i + back, i + back + 3));
      }
      backfaces++;
    }
  }
  assert.equal(open, 65);
  assert.equal(estimated, 18);
  assert.equal(after.counts.canopyBackfaceTriangles, backfaces);
  assert.equal(before.counts.sourceWallSegments - after.counts.sourceWallSegments, 331);
  assert.equal(before.counts.windows - after.counts.windows, 829);
  assert.equal(JSON.stringify(entry.layers.vector), original);
});

test('both fragments of the same open roof retain a shared elevation and remain inspectable', () => {
  const id = 'osm/way/68970996', elevations = [];
  for (const entry of entries.values()) {
    const geometry = render(current, entry);
    const range = geometry.architecture71.ranges.find(r => r.facts.id === id);
    const v = vertices(geometry, range);
    elevations.push(v[1]);
    const e = geometry.centerL93[0] + (v[0] + v[9] + v[18]) / 3;
    const n = geometry.centerL93[1] - (v[2] + v[11] + v[20]) / 3;
    const result = current.c.__SOMA_ARCHITECTURE71_CORE__.pickScene({
      camera: { e, n, h: v[1] + 1, yaw: 0, pitch: -Math.PI / 2 },
      meshes: [{ id: entry.tile.cellId, geometry }],
      visibleCellIds: new Set([entry.tile.cellId]),
    });
    assert.equal(result.selection?.id, id);
    assert.equal(result.selection.sourceTags.wall, 'no');
  }
  assert.equal(elevations[0], elevations[1]);
});

test('other snapshots, synthetic records, uses, parts and storeys preserve legacy geometry', () => {
  const entry = entries.get(target), vector = entry.layers.vector;
  const feature = vector.featureCollection.features.find(f => f.id === 'osm/way/68962185');
  for (const [props, record] of [
    [{wall: 'yes'}, {}], [{wall: undefined}, {}], [{building: 'apartments'}, {}],
    [{'building:part': 'yes'}, {}], [{'building:levels': '1'}, {}], [{amenity: 'shelter'}, {}],
    [{}, {sourceReceipt: {sha256: '0'.repeat(64)}}], [{}, {v53Synthetic: true}],
  ]) {
    const f = {...feature, properties: {...feature.properties, ...props}};
    const sample = {...vector, ...record, featureCollection: {...vector.featureCollection, features: [f]}};
    const one = {...entry, layers: {...entry.layers, vector: sample, surfaces: undefined}};
    const selected = new Map([[target, one]]);
    const before = render(old, one, selected), after = render(current, one, selected);
    assert.equal(after.counts.buildings, 1);
    assert.ok(after.counts.sourceWallSegments > 0);
    assert.deepEqual(after.vertices, before.vertices);
  }
});
