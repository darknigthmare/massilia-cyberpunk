'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./architecture-fixture.cjs');
const M = require('../../src/v78/viewer-materials.js');

test('finishes are deterministic and each texture layer has a distinct relief', () => {
  const maps = M.bake(), size = 256 * 256 * 2;
  assert.equal(maps.length, 8 * size);
  assert.deepEqual(maps, M.bake());
  const ids = new Set();
  for (let i = 0; i < 8; i++) {
    const layer = maps.subarray(i*size, (i+1)*size);
    ids.add(H.sha(layer));
    const luma = new Set();
    for (let j = 0; j < size; j+=2) luma.add(layer[j]);
    if (i) assert.ok(luma.size > 10);
    else assert.deepEqual([...luma], [128]);
  }
  assert.equal(ids.size, 8);
});

test('a whole bounding box must be outside a clip plane before skipping a tile', () => {
  const matrix = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  const bounds = M.bounds([-2,-.5,-1, 0,0,0,0,0,0, 2,.5,1, 0,0,0,0,0,0]);
  assert.deepEqual(bounds, [-2,-.5,-1,2,.5,1]);
  assert.equal(M.visible(matrix,bounds,0,0),true);
  assert.equal(M.visible(matrix,bounds,3,2),true);
  assert.equal(M.visible(matrix,bounds,-3.1,0),false);
  assert.equal(M.visible(matrix,bounds,0,2.1),false);
  const translated = matrix.slice();
  translated[12] = -30;
  assert.equal(M.visible(translated,bounds,30,0),true);
  assert.equal(M.visible(translated,bounds,0,0),false);
});

test('the same metric point keeps its paving, pitched tile and facade phase across a seam', () => {
  const surfaces = {roads72:{ranges:[{start:0,end:1,kind:'paved'}]},
    architecture71:{ranges:[{start:1,end:2,facts:{lidar78:{plane:{dx:.12,dy:.31}}}}]}};
  const bay = {aa:[893400,6245900],bb:[893600,6246100],id:'osm/way/78',height:14,
    start:2,windows:3,end:4,floor:19};
  const build = (east, reversed) => {
    const vertices = new Float32Array(Array(4).fill([893500-east,23,0,0,1,0,.7,.4,.3]).flat());
    return M.pack(vertices,{...surfaces,centerL93:[east,6246000]},
      [reversed?{...bay,aa:bay.bb,bb:bay.aa}:bay]);
  };
  const left = build(893375,false), right = build(893625,true);
  for (let i = 0; i < left.length; i+=9) for (const k of [4,5]) {
    const delta = left[i+k]-right[i+k];
    assert.ok(Math.abs(delta-Math.round(delta))<.00001);
  }
  assert.deepEqual([0,1,2,3].map(i=>new Uint8Array(left.buffer)[36*i+15]),[4,2,12,6]);
  assert.equal(left[32], right[32]);
});

test('native Rue de Rome keeps all picking positions and colors, including clipped glazing', () => {
  const viewer = fs.readFileSync(path.join(H.game,'metropole-viewer-v78.html'),'utf8');
  const env = H.environment(true,viewer);
  const bundle = H.installed(['V52-MC-E02-S05'],path.join(H.game,'data/v69/world'));
  const entry = bundle.entries[0], entries = new Map([[entry.tile.cellId,entry]]);
  const options = env.U.geometryOptions(entries,new Set(entries.keys()),env.A,bundle.parts);
  const bays = [];
  const mesh = env.V.buildTile(entry,{geo:env.G,terrain:env.T,fidelity:env.F,architecture:env.A},
    {...options,bays78:bays});
  const vertices = mesh.vertices;
  const before = H.sha(vertices), packed = M.pack(vertices,mesh,bays);
  assert.equal(H.sha(vertices),before);
  assert.equal(packed.byteLength,mesh.geometryBytes);
  const bytes = new Uint8Array(packed.buffer);
  const tags = new Set();
  let glazing = 0;
  for (let i=0; i<vertices.length; i+=9) {
    for(const offset of [0,1,2,6,7,8]) assert.equal(packed[i+offset],vertices[i+offset]);
    const tag = bytes[i*4+15];
    tags.add(tag);
    if (tag === 6) glazing++;
    assert.ok(Number.isFinite(packed[i+4]) && Number.isFinite(packed[i+5]));
  }
  assert.ok(bays.length>0 && tags.has(2) && tags.has(3) && tags.has(4));
  assert.equal(glazing,mesh.counts.windows*6);
  for (const bay of bays) for(let i=bay.windows; i<bay.end; i++){
    const x=packed[i*9+4], y=packed[i*9+5];
    assert.ok(Math.abs(x-Math.floor(x)-.5)<=.55/3.6+.0001);
    assert.ok(Math.abs((y-Math.floor(y))*3.05-1.85)<=.551);
  }
  // GPS geometry carries no source-material mask.
  const overlay=M.pack(vertices.subarray(0,27));
  assert.deepEqual([15,51,87].map(i=>new Uint8Array(overlay.buffer)[i]),[0,0,0]);
});
