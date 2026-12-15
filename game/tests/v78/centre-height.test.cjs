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

const ign = env.c.__SOMA_CENTRE_EAVES_DATA__;
const lidar = env.c.__SOMA_CENTRE_LIDAR_DATA__;
const hints = env.c.__SOMA_ROME_PARTIAL_DATA__;
const roofs = {...lidar.roofs, ...lidar.annexes};

test('new tables bind to the same cells and have disjoint sources', () => {
  assert.equal(lidar.pbf, data.pbf);
  assert.equal(ign.pbf, data.pbf);
  assert.deepEqual(ign.cells, data.cells);
  assert.equal(lidar.eavesProof, ign.proofSHA256);
  assert.equal(lidar.sourcesSHA256, H.sha(fs.readFileSync(path.join(H.root, 'scripts/centre_lidar_sources.json'))));
  const ids = new Set();
  for (const [key, [height, base, id, overlap, margin, reciprocal]] of Object.entries(ign.eaves)) {
    assert.ok(!roofs[key] && !lidar.shelters[key] && key !== lidar.volumes.id && !ids.has(id));
    ids.add(id);
    assert.ok(height > .05 && Number.isFinite(base) && overlap >= .9 && margin >= .15 && reciprocal >= .15);
  }
  assert.equal(ids.size, 3640);
  for (const part of lidar.volumes.parts) assert.ok(!ids.has(part.ignId));
  assert.equal(Object.keys(roofs).length, 8241);
  assert.equal(Object.keys(ign.registration).length, 13);
  assert.equal(Object.keys(lidar.annexes).length, 299);
  assert.equal(Object.keys(lidar.profiles).length, 363);
  assert.equal(Object.keys(lidar.gables).length, 942);
  for (const [id, gable] of Object.entries(lidar.gables)) {
    const [, base, , used, total] = lidar.roofs[id];
    const slope = Math.hypot(gable.dx, gable.dy);
    assert.ok(!lidar.profiles[id] && !lidar.annexes[id]);
    assert.ok(used >= 72 && used >= .9 * total && gable.heldP95 <= .18);
    assert.ok(slope >= .1 && slope <= .6 && gable.low >= base / 10 + 1.7 - .005);
    assert.ok(Math.abs(gable.high - gable.altitude) < .0051);
    assert.ok(gable.low < gable.high && gable.high <= base / 10 + 150);
  }
  for (const [id, profile] of Object.entries(lidar.profiles)) {
    assert.ok(lidar.roofs[id] && profile.low < profile.high && profile.heldP95 <= .18);
  }
  for (const [top, ground, points, used, total] of Object.values(lidar.roofs)) {
    assert.ok(top > ground && used >= 12 && used >= .7*total && used <= total && points >= 2*used);
  }
  for (const [, , points, coverage, strips] of Object.values(lidar.annexes))
    assert.ok(points >= 20 && coverage >= 55 && coverage <= 100 && strips >= 2);
});

test('Camas preserves matched eaves, detects the new sources and uses the actual NGF bases', () => {
  const source = H.installed([target, 'V52-MC-E06-S01'], world);
  const before = render(source.entries[0], source, H.environment(false));
  const current = render(source.entries[0], source);
  const previous = new Map(before.architecture71.ranges.map(r => [r.facts.id, r.facts]));
  const bySource = {}, observed = new Map(), volumes = new Set();
  for (const {facts, start, end} of current.architecture71.ranges) {
    const key = facts.id, prior = previous.get(key);
    assert.equal(facts.footprint.geometrySHA256, prior.footprint.geometrySHA256);
    assert.equal(facts.architecturalOneToOneCertified, false);
    assert.equal(facts.roof.surveyed, false);
    if (!observed.has(key)) bySource[facts.heightSource] = (bySource[facts.heightSource] || 0) + 1;
    else assert.equal(key, lidar.volumes.id);
    observed.set(key, facts);
    if (facts.ign78) {
      assert.equal(prior.heightQuality, 'estimated');
      const part = lidar.volumes.parts.find(p => p.ignId === facts.ign78.id);
      if (part) {
        assert.equal(key, lidar.volumes.id);
        assert.equal(facts.ign78.parts, 6);
        volumes.add(part.ignId);
      }
      const [height, base, id] = part ? [part.height, part.groundAltitude, part.ignId] : ign.eaves[key];
      assert.equal(facts.ign78.id, id);
      assert.equal(facts.heightMeters, height);
      assert.equal(facts.baseAltitudeNGFMeters, base);
      assert.equal(facts.heightQuality, 'matched-reference');
      assert.equal(facts.heightKind, 'eaves');
      assert.equal(facts.roof.quality, 'unsurveyed-eaves-approximation');
    } else if (facts.lidar78) {
      const [top, ground, points] = roofs[key];
      assert.equal(facts.lidar78.points, points);
      assert.equal(facts.heightQuality, 'estimated');
      assert.equal(facts.baseQuality, 'derived-lidar-dtm');
      assert.equal(facts.baseAltitudeNGFMeters, ground/10);
      assert.equal(facts.heightMeters, (top-ground)/10);
      assert.equal(facts.lidar78.topNGF, top/10);
    } else {
      assert.equal(facts.baseAltitudeNGFMeters, prior.baseAltitudeNGFMeters);
      assert.equal(facts.heightQuality, prior.heightQuality);
      if (facts.heightSource.startsWith('estimated-local-')) {
        assert.equal(facts.heightMeters, data.estimates[key]);
      } else if (facts.canopy78) {
        assert.equal(facts.sourceTags.shelter_type, 'public_transport');
        assert.equal(facts.appearance.lightingSource, 'none');
        assert.equal(facts.heightMeters, 2.5);
        assert.equal(facts.canopy78.classification, 5);
        assert.equal(facts.canopy78.strips, 2);
        assert.ok(facts.canopy78.planeP95 < .1 && facts.canopy78.coverage < 1);
      } else {
        assert.equal(facts.heightSource, prior.heightSource);
        assert.equal(facts.heightMeters, prior.heightMeters);
      }
    }
    // Check every upward triangle, including each separately picked section.
    const plane = facts.lidar78?.plane;
    const [east, north] = current.centerL93;
    let top = 0;
    for (let i = start*9; i < end*9; i += 9) {
      if (current.vertices[i+4] < .8) continue;
      let expected = facts.heightMeters + facts.baseAltitudeNGFMeters;
      if (plane) {
        const projection = plane.dx * (east + current.vertices[i] - plane.east)
          + plane.dy * (north - current.vertices[i+2] - plane.north);
        expected = plane.altitude + (facts.lidar78.gabled ? -Math.abs(projection) : projection);
      }
      assert.ok(Math.abs(current.vertices[i+1] - expected) < .00001, key);
      top++;
    }
    assert.ok(top >= 3);
  }
  assert.equal(volumes.size, 6);
  assert.deepEqual(bySource, {
    'ign-bdtopo-height': 465, 'estimated-local-levels': 1, 'estimated-local-area': 30,
    'estimated-lidar-roof': 48, 'estimated-lidar-shelter': 4,
  });
  assert.equal(current.counts.buildings, 548);
  assert.equal(current.counts.ignHeightBuildings, 465);
  assert.equal(current.counts.estimatedBuildings, 83);
  assert.equal(current.counts.terrainTriangles, before.counts.terrainTriangles);
  assert.equal(current.counts.roadTriangles, before.counts.roadTriangles);
  const east = render(source.entries[1], source);
  const shared = east.architecture71.ranges.filter(r => observed.has(r.facts.id));
  assert.ok(shared.some(r => r.facts.ign78));
  for (const {facts} of shared) {
    const left = observed.get(facts.id);
    assert.equal(facts.baseAltitudeNGFMeters, left.baseAltitudeNGFMeters);
    assert.equal(facts.heightMeters, left.heightMeters);
    assert.equal(facts.heightSource, left.heightSource);
  }
});

test('reject other data, test fixtures and priority dimensions', () => {
  const {adjust, references} = env.c.__SOMA_CENTRE_HEIGHTS__;
  const {layers} = H.installed([target], world).entries[0];
  const p = layers.vector.featureCollection.features.find(f => f.id === 'osm/way/68971757').properties;
  const d = Object.freeze(env.F.dimension(p, 8));
  assert.equal(references(layers.vector, p)[0].height, ign.eaves[p.canonical_id][0]);
  const multi = layers.vector.featureCollection.features.find(f => f.id === lidar.volumes.id).properties;
  assert.equal(references(layers.vector, multi).length, 6);
  assert.equal(references(layers.vector, {...multi, 'soma:geometry_sha256': 'different'}), null);
  const laser = layers.vector.featureCollection.features.find(f => f.id === 'osm/way/68984342').properties;
  assert.equal(adjust(layers.vector, laser, d).heightSource, 'estimated-lidar-roof');
  for (const delta of [{sourceReceipt: {sha256: 'wrong'}}, {contentSHA256: 'stale'},
                       {testOnly: true}, {v53Synthetic: true}]) {
    assert.equal(references({...layers.vector, ...delta}, p), null);
    assert.equal(adjust({...layers.vector, ...delta}, laser, d), d);
  }
  for (const delta of [{height: 12}, {'building:part': 'yes'}, {min_height: 1}, {'roof:height': 1}]) {
    assert.equal(adjust(layers.vector, {...laser, ...delta}, d), d);
    if (!delta.min_height) assert.equal(references(layers.vector, {...p, ...delta}), null);
  }
  for (const heightSource of ['osm-height', 'ign-bdtopo-height']) {
    const priority = {...d, heightSource};
    assert.equal(adjust(layers.vector, p, priority), priority);
  }
});

test('Rue de Rome preserves footprints and distinguishes registered eaves, convents and the recent kiosk', () => {
  const source = H.installed(['V52-MC-E02-S05', 'V52-MC-E03-S05', 'V52-MC-E03-S06'], world);
  const before = render(source.entries[0], source, H.environment(false));
  const prior = new Map(before.architecture71.ranges.map(r => [r.facts.id, r.facts]));
  const current = render(source.entries[0], source);
  const objects = new Map(current.architecture71.ranges.map(r => [r.facts.id, r.facts]));
  assert.equal(objects.size, 378);
  assert.equal(current.counts.ignHeightBuildings, 345);
  assert.equal(current.counts.estimatedBuildings, 33);
  const counts = {};
  let registered = 0;
  for (const [key, facts] of objects) {
    assert.equal(facts.footprint.geometrySHA256, prior.get(key).footprint.geometrySHA256);
    counts[facts.heightSource] = (counts[facts.heightSource] || 0) + 1;
    const shift = facts.ign78?.registration;
    if (!shift) continue;
    registered++;
    assert.deepEqual(shift, ign.registration[key]);
    assert.ok(!shift.controls.includes(key));
    assert.ok(new Set(shift.controls).size >= 9);
    assert.ok(shift.originalIoU < facts.ign78.iou && facts.ign78.iou > .97);
    assert.ok(shift.boundaryError < .07);
    assert.equal(facts.heightKind, 'eaves');
    assert.equal(facts.architecturalOneToOneCertified, false);
  }
  assert.equal(registered, 11);
  assert.deepEqual(counts, {
    'ign-bdtopo-height': 345, 'estimated-lidar-roof': 17,
    'estimated-local-area': 12, 'estimated-partial-lidar': 3, 'estimated-nearby-kiosk': 1,
  });
  for (const [id, height, altitude] of [['69135280', 14.7, 41], ['69140638', 6, 29.9]]) {
    const facts = objects.get('osm/way/' + id);
    assert.equal(facts.sourceTags.building, 'convent');
    assert.equal(facts.heightQuality, 'estimated');
    assert.equal(facts.heightMeters, height);
    assert.equal(facts.lidar78.topNGF, altitude);
  }
  const kiosk = objects.get('osm/way/1323220765');
  const neighbour = source.entries[2].layers.surfaces.buildings[kiosk.kiosk78.comparisonId];
  assert.equal(neighbour.ignId, 'BATIMENT0000000266947066');
  assert.equal(kiosk.heightMeters, neighbour.height);
  assert.equal(kiosk.heightQuality, 'estimated');
  assert.equal(kiosk.baseAltitudeNGFMeters, prior.get(kiosk.id).baseAltitudeNGFMeters);
  assert.ok(!kiosk.ign78 && !kiosk.lidar78);
  const next = render(source.entries[1], source);
  const others = new Set(next.architecture71.ranges
    .filter(r => r.facts.ign78?.registration).map(r => r.facts.id));
  for (const [id, facts] of objects) if (facts.ign78?.registration) others.add(id);
  assert.deepEqual(others, new Set(Object.keys(ign.registration)));
});

test('clipped LiDAR slope meets wall tops and continues across the tile seam', () => {
  const source = H.installed(['V52-MC-E04-N01', 'V52-MC-E04-N02'], world);
  const id = 'osm/way/373701555';
  const [a, b] = source.entries.map(entry => {
    const tile = render(entry, source);
    const {facts, start, end} = tile.architecture71.ranges.find(r => r.facts.id === id);
    const plane = facts.lidar78.plane;
    assert.equal(facts.roof.quality, 'inferred-lidar-plane');
    assert.equal(facts.roof.surveyed, false);
    assert.deepEqual(plane, lidar.profiles[id]);
    const v = tile.vertices, tops = new Set(), walls = new Set();
    for (let i = start*9; i < end*9; i += 9) {
      const x = tile.centerL93[0] + v[i], y = tile.centerL93[1] - v[i+2];
      const z = plane.altitude + plane.dx*(x - plane.east) + plane.dy*(y - plane.north);
      const key = [x, y, v[i+1]].map(n => n.toFixed(3)).join(',');
      if (v[i+4] > .8) {
        assert.ok(Math.abs(v[i+1] - z) < .00002);
        tops.add(key);
      } else if (v[i+1] > facts.baseAltitudeNGFMeters + 1) {
        assert.ok(Math.abs(v[i+1] - z) < .00002);
        walls.add(key);
      }
    }
    assert.ok(walls.size >= 2);
    for (const point of walls) assert.ok(tops.has(point));
    return tops;
  });
  assert.ok([...a].filter(p => b.has(p)).length >= 2);
});

// Check the actual triangles, not just the inspector's description. Compare
// projected area to the clipped source mesh and collect the shared tile edge.
function romeRoof(tile, range, feature, seam) {
  const {facts, start, end} = range;
  const p = feature.properties;
  assert.equal(facts.footprint.geometrySHA256, p['soma:geometry_sha256']);
  assert.equal(facts.architecturalOneToOneCertified, false);
  assert.equal(facts.roof.surveyed, false);
  assert.equal(facts.baseQuality, 'derived-lidar-dtm');
  assert.equal(facts.heightQuality, 'estimated');
  const gable = lidar.gables[facts.id];
  const v = tile.vertices, boundary = new Set(), ridge = new Set(), slopes = new Set();
  let area = 0, peak = -Infinity;
  for (let i = start*9; i < end*9; i += 27) {
    if (v[i+4] < .8) continue;
    const side = [];
    for (let j = i; j < i+27; j += 9) {
      const x = tile.centerL93[0] + v[j], y = tile.centerL93[1] - v[j+2], z = v[j+1];
      const d = gable ? gable.dx*(x-gable.east) + gable.dy*(y-gable.north) : 0;
      const expected = gable ? gable.altitude - Math.abs(d) : hints.partial[facts.id].topNGF;
      assert.ok(Math.abs(z - expected) < .00002, facts.id);
      if (Math.abs(y-seam) < .00002) boundary.add([x,z].map(n => n.toFixed(3)).join(','));
      if (gable) {
        if (Math.abs(d) < .00002) ridge.add([x,y].map(n => n.toFixed(3)).join(','));
        else slopes.add(Math.sign(d));
      }
      peak = Math.max(peak, z);
      side.push(d);
    }
    // No face may bridge both slopes, even when the ridge hits a tile edge.
    assert.ok(Math.min(...side) >= -.00002 || Math.max(...side) <= .00002);
    area += Math.abs((v[i+9]-v[i])*(v[i+20]-v[i+2]) - (v[i+18]-v[i])*(v[i+11]-v[i+2])) / 2;
  }
  const footprint = p['soma:mesh53'].reduce((sum, mesh) => sum + mesh.areaM2, 0);
  assert.ok(Math.abs(area-footprint) < .005, facts.id);
  if (gable) {
    assert.deepEqual(facts.lidar78.plane, gable);
    assert.equal(facts.lidar78.gabled, true);
    assert.equal(facts.heightKind, 'lidar-median');
    assert.equal(facts.roof.quality, 'inferred-lidar-gable');
    assert.equal(facts.baseAltitudeNGFMeters, roofs[facts.id][1]/10);
    assert.equal(slopes.size, 2);
    assert.ok(ridge.size >= 2);
    assert.ok(Math.abs(peak-gable.altitude) < .00002);
  }
  return boundary;
}

test('Rue de Rome keeps both roof slopes and three partial estimates continuous across S04/S05', () => {
  const source = H.installed(['V52-MC-E02-S04', 'V52-MC-E02-S05'], world);
  const seam = source.entries[0].tile.boundsL93[1];
  const shared = 'osm/way/69122284', whole = 'osm/way/69140344';
  const expected = {'osm/way/69130309': 7.223, 'osm/way/69141487': 4.056, 'osm/way/69141985': 2.916};
  assert.deepEqual(Object.keys(hints.partial).sort(), Object.keys(expected).sort());
  assert.equal(hints.pbf, data.pbf);
  assert.equal(hints.sourceSHA256, lidar.sourcesSHA256);
  assert.equal(hints.cellSHA256, data.cells[hints.cell]);
  const [north, south] = source.entries.map((entry, index) => {
    const tile = render(entry, source);
    const ranges = new Map(tile.architecture71.ranges.map(r => [r.facts.id, r]));
    const features = new Map(entry.layers.vector.featureCollection.features.map(f => [f.id, f]));
    const edge = new Map();
    for (const id of [shared, ...Object.keys(expected)]) {
      const range = ranges.get(id), {facts} = range;
      edge.set(id, romeRoof(tile, range, features.get(id), seam));
      if (id === shared) continue;
      const hint = hints.partial[id];
      assert.deepEqual(facts.partial78, hint);
      assert.equal(facts.heightSource, 'estimated-partial-lidar');
      assert.equal(facts.heightMeters, expected[id]);
      assert.equal(facts.baseAltitudeNGFMeters, hint.groundNGF);
      assert.equal(hint.geometrySHA256, facts.footprint.geometrySHA256);
      assert.equal(hint.coverageEligible, false);
      assert.ok(!facts.lidar78 && !facts.ign78 && !roofs[id] && !ign.eaves[id]);
      assert.ok(hint.points < hint.buildingPoints && hint.buildingPoints <= hint.totalPoints);
      assert.equal(hint.strips.reduce((sum, band) => sum + band.points, 0), hint.points);
      assert.ok(hint.stripCount >= 3 && hint.stripRange <= .3);
      assert.ok(hint.p10NGF <= hint.topNGF && hint.topNGF <= hint.p90NGF);
    }
    if (index === 1) {
      const range = ranges.get(whole);
      assert.equal(range.facts.baseAltitudeNGFMeters, 18.1);
      assert.equal(range.facts.lidar78.topNGF, 33.6);
      assert.equal(range.facts.lidar78.plane.altitude, 34.551);
      romeRoof(tile, range, features.get(whole), seam);
    }
    return edge;
  });
  for (const [id, points] of north) {
    assert.equal(points.size, id === shared ? 3 : 2);
    assert.deepEqual(points, south.get(id));
  }
});

test('partial observations never override explicit heights, unrelated ways or changed geometry', () => {
  const {adjust} = env.c.__SOMA_CENTRE_HEIGHTS__;
  const record = H.installed([hints.cell], world).entries[0].layers.vector;
  for (const key of Object.keys(hints.partial)) {
    const p = record.featureCollection.features.find(f => f.id === key).properties;
    const dimension = Object.freeze(env.F.dimension(p, 8));
    assert.equal(adjust(record, p, dimension).heightSource, 'estimated-partial-lidar');
    for (const change of [{'soma:geometry_sha256': 'changed'}, {building: 'kiosk'},
                          {wall: 'no'}, {'building:levels': '2'}, {height: '12'}]) {
      assert.notEqual(adjust(record, {...p, ...change}, dimension).heightSource, 'estimated-partial-lidar');
    }
    for (const source of ['osm-height', 'ign-bdtopo-height']) {
      const measured = {...dimension, heightSource: source};
      assert.equal(adjust(record, p, measured), measured);
    }
    assert.equal(adjust({...record, contentSHA256: 'changed'}, p, dimension), dimension);
  }
});
