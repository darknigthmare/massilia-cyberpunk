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
  const wings = lidar.wings;
  assert.equal(wings.id, 'osm/way/68991485');
  assert.ok(!roofs[wings.id] && !ign.eaves[wings.id] && !lidar.shelters[wings.id]);
  assert.equal(wings.parts.length, 2);
  for (const {mesh, sample: [top, ground, points, used, total, spread]} of wings.parts) {
    assert.equal(mesh.interiorWallsL93.length, 1);
    assert.ok(top > ground && used >= 100 && used >= .9*total && used <= total);
    assert.ok(points >= 2*used && spread <= 20);
  }
  assert.equal(Object.keys(ign.registration).length, 13);
  assert.equal(Object.keys(lidar.annexes).length, 299);
  assert.equal(Object.keys(lidar.profiles).length, 371);
  let horizontal = 0, tilted = 0;
  for (const [id, gable] of Object.entries(lidar.gables)) {
    const [, base, , used, total] = lidar.roofs[id];
    const {dx, dy, tiltX = 0, tiltY = 0} = gable;
    assert.ok(!lidar.profiles[id] && !lidar.annexes[id]);
    assert.ok(used >= 72 && used >= .9 * total && gable.heldP95 <= .18);
    for (const sign of [-1, 1]) {
      const slope = Math.hypot(tiltX + sign*dx, tiltY + sign*dy);
      assert.ok(slope >= .1 && slope <= .6, id);
    }
    assert.ok(gable.low >= base / 10 + 1.7 - .005);
    if (tiltX || tiltY) {
      tilted++;
      assert.ok(Number.isFinite(gable.tiltX) && Number.isFinite(gable.tiltY), id);
      // Project the tilt along the ridge tangent, perpendicular to (dx, dy).
      assert.ok(Math.abs(dx*tiltY - dy*tiltX) / Math.hypot(dx, dy) <= .04, id);
      assert.ok(gable.altitude <= gable.high + .0051, id);
    } else {
      horizontal++;
      assert.ok(Math.abs(gable.high - gable.altitude) < .0051);
    }
    assert.ok(gable.low < gable.high && gable.high <= base / 10 + 150);
  }
  assert.equal(horizontal, 1028);
  assert.equal(tilted, 108);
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
    else assert.ok(key === lidar.volumes.id || key === lidar.wings.id);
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
      const [top, ground, points] = key === lidar.wings.id
        ? lidar.wings.parts[facts.lidar78.wing].sample : roofs[key];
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
        expected = plane.altitude + (facts.lidar78.gabled ? -Math.abs(projection) : projection)
          + (plane.tiltX ?? 0)*(east + current.vertices[i] - plane.east)
          + (plane.tiltY ?? 0)*(north - current.vertices[i+2] - plane.north);
      }
      assert.ok(Math.abs(current.vertices[i+1] - expected) < .00001, key);
      top++;
    }
    assert.ok(top >= 3);
  }
  assert.equal(volumes.size, 6);
  checkCamasWings(current, source.entries[0].layers.vector);
  assert.deepEqual(bySource, {
    'ign-bdtopo-height': 465, 'estimated-local-area': 30,
    'estimated-lidar-roof': 49, 'estimated-lidar-shelter': 4,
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

// The inferred partition is internal to a single OSM apartment building.
// Each part gets its own datum and median. Only the higher roof closes the join.
function checkCamasWings(tile, record) {
  const {id, parts, geometrySHA256} = lidar.wings;
  const p = record.featureCollection.features.find(f => f.id === id).properties;
  assert.equal(geometrySHA256, p['soma:geometry_sha256']);
  const ranges = tile.architecture71.ranges.filter(r => r.facts.id === id);
  assert.equal(ranges.length, 2);
  const [join] = parts[0].mesh.interiorWallsL93;
  assert.deepEqual(parts[1].mesh.interiorWallsL93[0], join.slice().reverse());
  const roof = new Set(), riser = new Set(), v = tile.vertices;
  let faces = 0, totalArea = 0;
  for (const [wing, {facts, start, end}] of ranges.entries()) {
    const {mesh, sample: [top, base, , used, total]} = parts[wing];
    assert.equal(facts.heightSource, 'estimated-lidar-roof');
    assert.equal(facts.lidar78.wing, wing);
    assert.equal(facts.lidar78.class, 6);
    assert.equal(facts.lidar78.coverage, Math.round(100*used/total));
    assert.ok(!facts.lidar78.plane && !facts.ign78 && !facts.step78);
    assert.equal(top/10, wing ? 39.5 : 45.6);
    assert.equal(base/10, wing ? 33.1 : 33.8);
    let area = 0;
    for (let i = start*9; i < end*9; i += 27) {
      const keys = [i, i+9, i+18].map(j => {
        const e = tile.centerL93[0] + v[j], n = tile.centerL93[1] - v[j+2];
        const endpoint = join.findIndex(([x,y]) => Math.hypot(e-x, n-y) < .00002);
        return endpoint < 0 ? null : endpoint + '/' + v[j+1].toFixed(4);
      });
      if (v[i+4] > .8) {
        for (const key of keys) if (key) roof.add(key);
        area += Math.abs((v[i+9]-v[i])*(v[i+20]-v[i+2]) - (v[i+18]-v[i])*(v[i+11]-v[i+2])) / 2;
      } else if (keys.every(Boolean)) {
        assert.equal(wing, 0);
        for (const key of keys) riser.add(key);
        faces++;
      }
    }
    assert.ok(Math.abs(area-mesh.areaM2) < .005);
    totalArea += area;
  }
  assert.ok(Math.abs(totalArea-p['soma:mesh53'][0].areaM2) < .005);
  assert.equal(faces, 2);
  assert.equal(roof.size, 4);
  assert.deepEqual(riser, roof);
}

test('Camas wing medians require the original tags, cell and geometry', () => {
  const {adjust, references} = env.c.__SOMA_CENTRE_HEIGHTS__;
  const record = H.installed([target], world).entries[0].layers.vector;
  const p = record.featureCollection.features.find(f => f.id === lidar.wings.id).properties;
  const parts = references(record, p);
  assert.equal(parts.length, 2);
  for (const change of [{height: '4'}, {'roof:height': '1'}, {'roof:shape': 'flat'},
                        {'building:levels': '2'}, {'roof:levels': '2'}, {building: 'yes'},
                        {min_height: '1'}, {wall: 'no'}, {'soma:geometry_sha256': 'stale'},
                        {'building:part': 'yes'}])
    assert.equal(references(record, {...p, ...change}), null);
  assert.equal(references({...record, contentSHA256: 'stale'}, p), null);
  assert.equal(references({...record, cellId: hints.cell, contentSHA256: data.cells[hints.cell]}, p), null);
  for (const heightSource of ['osm-height', 'ign-bdtopo-height']) {
    const measured = {...env.F.dimension(p, 8), heightSource};
    for (const part of parts) assert.equal(adjust(record, p, measured, part), measured);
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
  assert.equal(current.counts.buildings, 378);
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
    'estimated-local-area': 11, 'estimated-lidar-step': 1,
    'estimated-partial-lidar': 3, 'estimated-nearby-kiosk': 1,
  });
  for (const [id, height, altitude] of [['69135280', 14.7, 41], ['69140638', 6, 29.9]]) {
    const facts = objects.get('osm/way/' + id);
    assert.equal(facts.sourceTags.building, 'convent');
    assert.equal(facts.heightQuality, 'estimated');
    assert.equal(facts.heightMeters, height);
    assert.equal(facts.lidar78.topNGF, altitude);
  }
  const annex = objects.get('osm/way/69138504');
  const hint = annex.partial78;
  assert.equal(annex.heightSource, 'estimated-partial-lidar');
  assert.equal(annex.heightMeters, 5.264);
  assert.equal(annex.baseAltitudeNGFMeters, 23.736);
  assert.equal(hint.topNGF, 29);
  assert.equal(hint.coverageEligible, false);
  assert.equal(hint.adjacent, 'osm/way/69129145');
  assert.equal(hint.rejected, 392);
  assert.equal(hint.rejected + hint.points, hint.buildingPoints);
  assert.equal(hint.strips.reduce((n, r) => n+r.within1m, 0), 1037);
  assert.equal(hint.strips.length, 3);
  assert.ok(hint.strips.every(b => b.adjoiningPlane.p95 <= .18 && b.adjoiningPlane.slope < -.10));
  assert.ok(!annex.ign78 && !annex.lidar78 && !annex.architecturalOneToOneCertified);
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

test('a sloping ridge links both gable walls through the same seam vertex on E05-N01/N02', () => {
  const source = H.installed(['V52-MC-E05-N01', 'V52-MC-E05-N02'], world);
  const seam = source.entries[0].tile.boundsL93[3];
  const id = 'osm/way/67709075', g = lidar.gables[id];
  const endpoints = [];
  const [south, north] = source.entries.map(entry => {
    const tile = render(entry, source), v = tile.vertices;
    const {facts, start, end} = tile.architecture71.ranges.find(r => r.facts.id === id);
    assert.deepEqual(facts.lidar78.plane, g);
    assert.equal(facts.roof.quality, 'inferred-lidar-gable');
    assert.equal(facts.roof.surveyed, false);
    const edge = new Set(), roof = new Set(), walls = new Set(), slopes = new Set();
    for (let i = start*9; i < end*9; i += 9) {
      const up = v[i+4] > .8, z = v[i+1];
      if (!up && z < g.low - .006) continue; // Foundations, windows and wall bases.
      const x = tile.centerL93[0] + v[i], y = tile.centerL93[1] - v[i+2];
      const u = x-g.east, w = y-g.north;
      // Intersect the two fitted planes independently of the renderer.
      const a = (g.tiltX+g.dx)*u + (g.tiltY+g.dy)*w;
      const b = (g.tiltX-g.dx)*u + (g.tiltY-g.dy)*w;
      assert.ok(Math.abs(z - (g.altitude + Math.min(a, b))) < .00002, id);
      const key = [x,y,z].map(n => n.toFixed(3)).join(',');
      if (up) {
        roof.add(key);
        if (Math.abs(y-seam) < .00002) edge.add(key);
        slopes.add(Math.round(100*Math.hypot(v[i+3], v[i+5])/v[i+4]));
      } else {
        if (Math.abs(a-b) < .00002 && !walls.has(key)) endpoints.push(z);
        walls.add(key);
      }
    }
    assert.deepEqual(slopes, new Set([24, 37]));
    assert.equal(edge.size, 3);
    assert.equal(walls.size, 6);
    for (const key of walls) assert.ok(roof.has(key), key);
    return edge;
  });
  assert.deepEqual(south, north);
  assert.equal(endpoints.length, 2);
  assert.ok(Math.abs(endpoints[1] - endpoints[0] - .203) < .001);
  assert.ok(Math.abs(endpoints[1] - g.high) <= .0051);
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
      const patch = facts.partial78?.patch;
      const cut = patch && Math.hypot(patch.dx, patch.dy)*patch.offset;
      const d = gable ? gable.dx*(x-gable.east) + gable.dy*(y-gable.north) :
        patch ? patch.dx*(x-patch.centre[0]) + patch.dy*(y-patch.centre[1])-cut : 0;
      const expected = gable ? gable.altitude - Math.abs(d) :
        patch ? patch.altitude+cut+Math.max(0,d) : hints.partial[facts.id].topNGF;
      assert.ok(Math.abs(z - expected) < .00002, facts.id);
      if (Math.abs(y-seam) < .00002) boundary.add([x,z].map(n => n.toFixed(3)).join(','));
      if (gable || patch) {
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
  if (facts.partial78?.patch) {
    const patch = facts.partial78.patch;
    assert.equal(facts.roof.quality, 'inferred-partial-lidar');
    assert.equal(patch.coverageEligible, false);
    assert.ok(patch.coverage >= 85 && patch.points >= .90*patch.totalPoints);
    assert.ok(patch.bands.every(b => b.p95 <= .18 && b.within30 >= .9*b.points));
    if (tile.centerL93[1] > seam) {
      assert.equal(slopes.size, 2);
      assert.ok(ridge.size >= 2 && peak > 24.5);
    } else assert.deepEqual(slopes,new Set([-1]));
  }
  return boundary;
}

function courtyardStep(tile, feature, seam) {
  const step = hints.step, v = tile.vertices;
  const ranges = tile.architecture71.ranges.filter(r => r.facts.id === step.id);
  assert.equal(ranges.length, 2);
  const edge = new Set(), roof = new Set(), riser = new Set();
  const near = (a, b) => Math.abs(a-b) < .00002;
  let area = 0, verticalFaces = 0;
  for (const [level, {facts, start, end}] of ranges.entries()) {
    const s = step.surfaces[level];
    assert.equal(facts.footprint.geometrySHA256, step.geometrySHA256);
    assert.equal(facts.step78.level, level);
    assert.equal(facts.step78.checked, 484);
    assert.equal(facts.step78.total, 526);
    assert.equal(facts.step78.points, s.points);
    assert.equal(facts.heightSource, 'estimated-lidar-step');
    assert.equal(facts.heightQuality, 'estimated');
    assert.equal(facts.heightKind, 'lidar-median');
    assert.equal(facts.baseQuality, 'derived-lidar-dtm');
    assert.equal(facts.baseAltitudeNGFMeters, s.groundNGF);
    assert.equal(facts.heightMeters, s.height);
    assert.equal(facts.roof.quality, 'inferred-lidar-step');
    assert.equal(facts.roof.displayedShape, level ? 'skillion' : 'flat');
    assert.equal(facts.roof.surveyed, false);
    assert.ok(!facts.ign78 && !facts.lidar78 && !facts.partial78);
    for (let i = start*9; i < end*9; i += 27) {
      const tri = [i, i+9, i+18].map(j => {
        const x = tile.centerL93[0] + v[j], y = tile.centerL93[1] - v[j+2], z = v[j+1];
        const u = x - step.centre[0], w = y - step.centre[1];
        const d = step.normal[0]*u + step.normal[1]*w - step.offset;
        const top = s.altitude + s.dx*u + s.dy*w;
        return {y, z, d, top, key: [x,y,z].map(n => n.toFixed(3)).join(',')};
      });
      if (v[i+4] > .8) {
        for (const p of tri) {
          assert.ok(near(p.z, p.top));
          assert.ok(level ? p.d >= -.00002 : p.d <= .00002);
          if (near(p.y, seam)) edge.add(p.key);
          if (near(p.d, 0)) roof.add(p.key);
        }
        area += Math.abs((v[i+9]-v[i])*(v[i+20]-v[i+2]) - (v[i+18]-v[i])*(v[i+11]-v[i+2])) / 2;
      } else {
        assert.ok(!tri.every(p => near(p.y, seam)), 'wall on a tile cut');
        if (tri.every(p => near(p.d, 0))) {
          // Only the upper part closes the step, down to the lower roof.
          assert.equal(level, 1);
          verticalFaces++;
          for (const p of tri) {
            assert.ok(near(p.z, p.top) || near(p.z, step.surfaces[0].altitude));
            riser.add(p.key);
          }
        }
      }
    }
  }
  const footprint = feature.properties['soma:mesh53'].reduce((sum, mesh) => sum + mesh.areaM2, 0);
  assert.ok(Math.abs(area-footprint) < .005);
  assert.equal(verticalFaces, 2);
  assert.equal(roof.size, 4);
  assert.deepEqual(riser, roof);
  assert.equal(edge.size, 4);
  return edge;
}

test('Rue de Rome keeps slopes, the courtyard step and two partial estimates continuous across S04/S05', () => {
  const source = H.installed(['V52-MC-E02-S04', 'V52-MC-E02-S05'], world);
  const seam = source.entries[0].tile.boundsL93[1];
  const shared = 'osm/way/69122284', whole = 'osm/way/69140344';
  const expected = {'osm/way/69130309': 7.223, 'osm/way/69141985': 2.916};
  assert.deepEqual(Object.keys(hints.partial).sort(), [...Object.keys(expected), 'osm/way/69138504'].sort());
  assert.equal(hints.pbf, data.pbf);
  assert.equal(hints.sourceSHA256, lidar.sourcesSHA256);
  assert.equal(hints.cellSHA256, data.cells[hints.cell]);
  assert.equal(hints.step.id, 'osm/way/69141487');
  const [north, south] = source.entries.map((entry, index) => {
    const tile = render(entry, source);
    const ranges = new Map(tile.architecture71.ranges.map(r => [r.facts.id, r]));
    const features = new Map(entry.layers.vector.featureCollection.features.map(f => [f.id, f]));
    const edge = new Map();
    edge.set(hints.step.id, courtyardStep(tile, features.get(hints.step.id), seam));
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
    if (id !== hints.step.id) assert.equal(points.size, id === shared ? 3 : 2);
    assert.deepEqual(points, south.get(id));
  }
});

test('the courtyard split is restricted to its original untagged footprint and both bound cells', () => {
  const {references, adjust} = env.c.__SOMA_CENTRE_HEIGHTS__;
  const record = H.installed([hints.cell], world).entries[0].layers.vector;
  const p = record.featureCollection.features.find(f => f.id === hints.step.id).properties;
  const parts = references(record, p);
  assert.equal(parts.length, 2);
  for (const change of [{height: '4'}, {'roof:height': '1'}, {'roof:shape': 'flat'},
                        {'building:levels': '2'}, {min_height: '1'}, {wall: 'no'},
                        {'soma:geometry_sha256': 'stale'}, {'building:part': 'yes'}])
    assert.equal(references(record, {...p, ...change}), null);
  assert.equal(references({...record, contentSHA256: 'stale'}, p), null);
  assert.equal(references({...record, cellId: target, contentSHA256: data.cells[target]}, p), null);
  for (const heightSource of ['osm-height', 'ign-bdtopo-height']) {
    const measured = {...env.F.dimension(p, 8), heightSource};
    for (const part of parts) assert.equal(adjust(record, p, measured, part), measured);
  }
});

test('partial observations never override explicit heights, unrelated ways or changed geometry', () => {
  const {adjust} = env.c.__SOMA_CENTRE_HEIGHTS__;
  const record = H.installed([hints.cell], world).entries[0].layers.vector;
  for (const key of Object.keys(hints.partial)) {
    const p = record.featureCollection.features.find(f => f.id === key).properties;
    const dimension = Object.freeze(env.F.dimension(p, 8));
    if (hints.partial[key].adjacent) {
      const north = 'V52-MC-E02-S04';
      const fallback = adjust({...record, cellId:north, contentSHA256:data.cells[north]}, p, dimension);
      assert.equal(fallback.heightSource, 'estimated-local-area');
      assert.equal(fallback.height, data.estimates[key]);
      assert.equal(fallback.groundAltitude, null);
    }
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
