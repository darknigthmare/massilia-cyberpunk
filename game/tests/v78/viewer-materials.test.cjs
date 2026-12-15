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

// The four-metre CANAL repeat has 16 rolls across and 12 overlaps uphill.
// Positions below are (east,north) offsets in metres. The viewer's Z is south.
function sampleRoof78(facts, offsets, shift = [0,0], colour = [.7,.4,.3]) {
  const plane = facts.lidar78?.plane || facts.step78;
  const [e,n] = plane.centre || [plane.east,plane.north];
  const vertices = new Float32Array(offsets.flatMap(([x,y]) => {
    const rise = plane.dx*x+plane.dy*y;
    const dz = facts.lidar78?.gabled ?
      (plane.tiltX || 0)*x+(plane.tiltY || 0)*y-Math.abs(rise) : rise;
    return [x-shift[0],30+dz,shift[1]-y,0,1,0,...colour];
  }));
  const packed = M.pack(vertices, {centerL93:[e+shift[0],n+shift[1]],
    architecture71:{ranges:[{start:0,end:offsets.length,facts}]}});
  const bytes = new Uint8Array(packed.buffer);
  return offsets.map((_,i)=>({tag:bytes[i*36+15],u:packed[i*9+4],v:packed[i*9+5]}));
}

function nearUV78(actual, expected) {
  assert.ok(Math.abs(actual-expected)<.00001, `${actual} differs from ${expected}`);
}

test('both slopes start on the same ridge and preserve the 3D spacing of the tile courses', () => {
  // Normal (.6,.8), ridge tangent (.8,-.6). Vertical change per horizontal
  // metre is .03 along the crest and .07 across it, added to the ±.40 pitch.
  const plane = {east:894081.818,north:6247648.961,dx:.24,dy:.32,tiltX:.066,tiltY:.038};
  const facts = {lidar78:{plane,gabled:true}};
  const offsets = [[0,0],[4,-3],[3,4],[-3,-4],[7,1],[1,-7]];
  const a = sampleRoof78(facts,offsets);
  assert.deepEqual(a.map(p=>p.tag),[8,8,8,8,8,8]);
  const [crest,along,positive,negative,farPositive,farNegative] = a;
  nearUV78(crest.v,0);
  nearUV78(along.v,0);
  // The 5 m runs change elevation by +.15, -1.65 and -2.35 m respectively.
  nearUV78(Math.abs(along.u-crest.u),Math.hypot(5,.15)/4);
  nearUV78(positive.v,-Math.hypot(5,1.65)/4);
  nearUV78(negative.v,-Math.hypot(5,2.35)/4);
  for (const [near,far] of [[positive,farPositive],[negative,farNegative]]) {
    nearUV78(near.u,crest.u);
    nearUV78(far.u,along.u);
    nearUV78(far.v,near.v);
  }
  // Re-express identical Lambert-93 points relative to another tile origin.
  for (const shift of [[125,0],[-125,0],[0,125],[0,-125]]) {
    const b = sampleRoof78(facts,offsets,shift);
    for (let i=0; i<a.length; i++) {
      nearUV78(b[i].u-a[i].u,Math.round(b[i].u-a[i].u));
      nearUV78(b[i].v,a[i].v);
    }
  }
});

test('level ridges mirror the tile laps, explicit non-clay roofing overrides a warm colour', () => {
  const lidar78 = {plane:{east:893500,north:6246000,dx:0,dy:-.3},gabled:true};
  const offsets = [[0,0],[0,2],[0,-2]];
  const cool = [.33,.39,.44];
  const clay = sampleRoof78({lidar78,sourceTags:{'roof:material':'roof_tiles'}},offsets,[0,0],cool);
  assert.deepEqual(clay.map(p=>p.tag),[8,8,8]);
  nearUV78(clay[0].v,0);
  nearUV78(clay[1].v,-Math.hypot(2,.6)/4);
  nearUV78(clay[2].v,clay[1].v);
  const metal = sampleRoof78({lidar78,sourceTags:{'roof:material':'metal'}},offsets);
  const neutral = sampleRoof78({lidar78},offsets,[0,0],cool);
  for (const roof of [metal,neutral]) assert.deepEqual(roof.map(p=>p.tag),[7,7,7]);
});

test('LiDAR single planes and the upper step measure V along the slope, with unchanged ridge spacing', () => {
  const plane = {east:893538.942,north:6246148.953,dx:-.3,dy:.4};
  const step78 = {level:1,centre:[plane.east,plane.north],dx:plane.dx,dy:plane.dy};
  for (const facts of [{lidar78:{plane,gabled:false}},{step78}]) {
    // Five horizontal metres uphill gain 2.5 m. The perpendicular run is level.
    const offsets = [[0,0],[-3,4],[4,3]];
    const [base,up,across] = sampleRoof78(facts,offsets);
    assert.deepEqual([base.tag,up.tag,across.tag],[2,2,2]);
    nearUV78(up.u,base.u);
    nearUV78(up.v-base.v,Math.hypot(5,2.5)/4);
    nearUV78(across.v,base.v);
    nearUV78(Math.abs(across.u-base.u),5/4);
    const [adjacent] = sampleRoof78(facts,offsets,[125,-125]);
    for (const k of ['u','v']) nearUV78(adjacent[k]-base[k],Math.round(adjacent[k]-base[k]));
  }
  const level = sampleRoof78({step78:{...step78,level:0,dx:0,dy:0}},[[0,0],[1,0],[0,1]]);
  for (const {u,v} of level) assert.ok(Number.isFinite(u)&&Number.isFinite(v));
});
