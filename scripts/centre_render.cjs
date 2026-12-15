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
const eaves = env.c.__SOMA_CENTRE_EAVES_DATA__.eaves;
const lidar = env.c.__SOMA_CENTRE_LIDAR_DATA__;
const roofs = {...lidar.roofs, ...lidar.annexes};
const {partial, step} = env.c.__SOMA_ROME_PARTIAL_DATA__;
const steps = new Set(), wings = new Set();
const gables = new Map(), observedPartial = new Map();
const additions = new Set(), profiles = new Map();
const slopes = new Map(), registered = new Set(), kiosks = new Set();
const estimates = new Map(), open = new Set(), shelters = new Set();
const counts = new Map();
const exportFaces = process.argv.includes('--footprints');
const log = exportFaces ? console.error : console.log;
let checkedTops = 0;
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
    for (const {facts, start, end} of geometry.architecture71.ranges) {
      const key = facts.id, source = facts.heightSource;
      if (!counts.has(source)) counts.set(source, new Set());
      counts.get(source).add(key);
      if (facts.appearance.wallSource === 'osm-wall-no') open.add(key);
      if (facts.appearance.wallSource === 'modelled-shelter') shelters.add(key);
      if (facts.ign78?.parts === 1) {
        const [height, base, id] = eaves[key];
        assert.equal(facts.heightMeters, height, key);
        assert.equal(facts.baseAltitudeNGFMeters, base, key);
        assert.equal(facts.ign78.id, id);
        additions.add(key);
      }
      const wing = facts.lidar78?.wing;
      if (key === lidar.wings.id) {
        assert.equal(id, 'V52-MC-E05-S01');
        assert.equal(source, 'estimated-lidar-roof');
        assert.ok(!facts.ign78 && !facts.lidar78?.plane);
        assert.equal(facts.footprint.geometrySHA256, lidar.wings.geometrySHA256);
        assert.ok((wing === 0 || wing === 1) && !wings.has(wing));
        wings.add(wing);
      } else assert.equal(wing, undefined);
      if (source === 'estimated-lidar-roof') {
        const [top, ground, points] = wing == null ? roofs[key] : lidar.wings.parts[wing].sample;
        assert.equal(facts.lidar78.points, points, key);
        assert.equal(facts.baseAltitudeNGFMeters, ground/10, key);
        assert.equal(facts.heightMeters, (top-ground)/10, key);
        assert.equal(facts.heightQuality, 'estimated');
      }
      if (key === step.id) {
        assert.equal(source, 'estimated-lidar-step');
        assert.equal(facts.heightQuality, 'estimated');
        const level = facts.step78.level, surface = step.surfaces[level];
        assert.ok(step.tiles[id][level] && !facts.ign78 && !facts.partial78);
        assert.equal(facts.heightMeters, surface.height);
        assert.equal(facts.baseAltitudeNGFMeters, surface.groundNGF);
        assert.ok(!steps.has(id + '/' + level));
        steps.add(id + '/' + level);
      }
      if (key in partial) {
        const hint = partial[key];
        assert.equal(source, 'estimated-partial-lidar', key);
        assert.equal(facts.heightQuality, 'estimated');
        assert.equal(hint.coverageEligible, false);
        assert.ok(!facts.ign78 && !facts.lidar78);
        assert.deepEqual(facts.partial78, hint);
        assert.equal(facts.baseAltitudeNGFMeters, hint.groundNGF);
        assert.equal(facts.heightMeters, hint.height);
        assert.ok(Math.abs(hint.topNGF - hint.groundNGF - hint.height) < .001);
        if (!observedPartial.has(key)) observedPartial.set(key, new Set());
        observedPartial.get(key).add(id);
      }
      if (facts.ign78?.registration) registered.add(key);
      if (facts.kiosk78) kiosks.add(key);
      if (facts.ign78 || facts.lidar78 || facts.canopy78 || facts.kiosk78 || facts.partial78 || facts.step78) {
        const [east, north] = geometry.centerL93, vertices = geometry.vertices;
        const median = facts.heightMeters + facts.baseAltitudeNGFMeters;
        const plane = facts.lidar78?.plane;
        let ridge;
        if (plane) {
          assert.equal(facts.heightKind, 'lidar-median');
          assert.equal(facts.roof.surveyed, false);
          assert.ok(plane.heldP95 <= .18);
          if (facts.lidar78.gabled) {
            assert.equal(facts.roof.quality, 'inferred-lidar-gable');
            assert.deepEqual(plane, lidar.gables[key]);
            assert.ok(!(key in lidar.profiles));
            if (!gables.has(key)) gables.set(key, {cells: new Set(), sides: new Set(), crest: new Set()});
            ridge = gables.get(key);
            ridge.cells.add(id);
          } else {
            assert.equal(facts.roof.quality, 'inferred-lidar-plane');
            assert.deepEqual(plane, lidar.profiles[key]);
            slopes.set(key, (slopes.get(key) || 0) + 1);
          }
        }
        let upward = 0;
        const triangles = [];
        for (let j = start*9; j < end*9; j += 27) {
          // A gradient up to 0.60 gives an upward normal above 0.85.
          if (vertices[j+4] < .8) continue;
          const triangle = [];
          let side = 0;
          for (const v of [j, j+9, j+18]) {
            const e = east + vertices[v], n = north - vertices[v+2];
            let top = median;
            if (facts.step78) {
              const surface = step.surfaces[facts.step78.level];
              top = surface.altitude + surface.dx*(e-step.centre[0]) + surface.dy*(n-step.centre[1]);
              const distance = (e-step.centre[0])*step.normal[0] + (n-step.centre[1])*step.normal[1] - step.offset;
              assert.ok(facts.step78.level ? distance >= -.00002 : distance <= .00002);
            }
            const patch = facts.partial78?.patch;
            if (patch) {
              const d = patch.dx*(e-patch.centre[0]) + patch.dy*(n-patch.centre[1]);
              const cut = Math.hypot(patch.dx, patch.dy)*patch.offset;
              top = patch.altitude + Math.max(cut, d);
              if (Math.abs(d-cut) > .00002) {
                assert.ok(!side || side === Math.sign(d-cut), key);
                side = Math.sign(d-cut);
              }
            }
            if (plane) {
              const signed = plane.dx*(e-plane.east) + plane.dy*(n-plane.north);
              top = plane.altitude + (plane.tiltX ?? 0)*(e-plane.east) + (plane.tiltY ?? 0)*(n-plane.north)
                + (ridge ? -Math.abs(signed) : signed);
              // Correct vertex heights alone would miss a triangle bridging
              // both slopes. Each face must stay on one side of the ridge.
              if (ridge && Math.abs(signed) > .00002) {
                assert.ok(side === 0 || side === Math.sign(signed), key);
                side = Math.sign(signed);
                ridge.sides.add(side);
              } else if (ridge) {
                ridge.crest.add(e.toFixed(3) + ',' + n.toFixed(3));
              }
            }
            assert.ok(Math.abs(vertices[v+1] - top) < .00002, key);
            if (exportFaces) triangle.push([e, n]);
          }
          if (exportFaces) triangles.push(triangle);
          upward++;
        }
        assert.ok(upward > 0, key);
        checkedTops += upward;
        if (exportFaces) process.stdout.write(JSON.stringify([key, triangles]) + '\n');
      }
      if (facts.ign78 || facts.lidar78) {
        const part = wing == null ? facts.ign78?.id || key : key + '/' + wing;
        const signature = [key, source, facts.heightMeters, facts.baseAltitudeNGFMeters];
        if (profiles.has(part)) assert.deepEqual(profiles.get(part), signature);
        profiles.set(part, signature);
      }
      if (source.startsWith('estimated-local-')) {
        assert.equal(facts.heightQuality, 'estimated');
        assert.equal(facts.heightMeters, data.estimates[key], key);
        estimates.set(key, facts.heightMeters);
      }
    }
  }
  const done = Math.min(i + 6, cells.length);
  log(`Cellules contrôlées : ${done}/${cells.length} (${(done * 100 / cells.length).toFixed(1)} %)`);
}

assert.deepEqual(additions, new Set(Object.keys(eaves)));
assert.deepEqual(registered, new Set(Object.keys(env.c.__SOMA_CENTRE_EAVES_DATA__.registration)));
assert.deepEqual(new Set(slopes.keys()), new Set(Object.keys(lidar.profiles)));
assert.equal(slopes.size, 371);
assert.deepEqual(new Set(gables.keys()), new Set(Object.keys(lidar.gables)));
assert.equal(gables.size, 1136);
const tilted = Object.values(lidar.gables).filter(p => p.tiltX || p.tiltY);
assert.equal(tilted.length, 108);
const sharedGables = [...gables.values()].filter(r => r.cells.size > 1).length;
assert.equal(sharedGables, 88);
for (const [key, ridge] of gables) {
  assert.equal(ridge.sides.size, 2, key);
  assert.ok(ridge.crest.size >= 2, key);
}
assert.deepEqual(counts.get('estimated-partial-lidar'), new Set(Object.keys(partial)));
assert.equal(observedPartial.size, 3);
assert.deepEqual(counts.get('estimated-lidar-step'), new Set([step.id]));
assert.equal(steps.size, 4);
for (const [key, cells] of observedPartial) {
  assert.deepEqual(cells, new Set(key === 'osm/way/69138504'
    ? ['V52-MC-E02-S05'] : ['V52-MC-E02-S04', 'V52-MC-E02-S05']));
}
assert.deepEqual(kiosks, new Set(['osm/way/1323220765']));
assert.equal(wings.size, 2);
assert.deepEqual(counts.get('estimated-lidar-roof'), new Set([...Object.keys(roofs), lidar.wings.id]));
assert.deepEqual(counts.get('estimated-lidar-shelter'), new Set(Object.keys(lidar.shelters)));
assert.deepEqual(new Set(estimates.keys()), new Set(Object.keys(data.estimates)
  .filter(key => !(key in eaves) && !(key in roofs) && !(key in partial) &&
    key !== step.id && key !== lidar.volumes.id && key !== lidar.wings.id)));
for (const part of lidar.volumes.parts) assert.ok(profiles.has(part.ignId));
log('Triangles supérieurs contrôlés en altitude', checkedTops);
log('Appariements supplémentaires un pour un', additions.size, 'dont recalés', registered.size);
log('Plans inclinés LiDAR', slopes.size, 'dont sur plusieurs cellules', [...slopes.values()].filter(n => n > 1).length);
log('Toits à deux pans LiDAR', gables.size, 'dont sur plusieurs cellules', sharedGables);
log('Dont deux pentes libres', tilted.length);
log('Toiture du Camas', lidar.wings.id, 'volumes LiDAR', wings.size);
log('Toiture à deux niveaux', step.id, 'surfaces rendues', steps.size);
log('Hauteurs partielles hors couverture', observedPartial.size, 'sur',
  [...observedPartial.values()].reduce((n, cells) => n + cells.size, 0), 'fragments');
for (const [source, ids] of counts) log(source, ids.size);
log('Hauteurs estimées par comparaison locale', estimates.size);
log('Structures ouvertes wall=no', open.size);
log('Abris de transport simplifiés', shelters.size);
log('Maximum de sommets par cellule', maxVertices);
