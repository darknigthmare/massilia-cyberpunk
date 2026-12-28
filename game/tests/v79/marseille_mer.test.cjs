'use strict';
// Lot 27 : fonds marins, plages et mer ouverte. Fichier livré et fonctions pures.
const {test}=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const C=require('../../src/v79/marseille-core.js'),W=require('../../src/v79/city-water.js');
const raw=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'../../art/marseille/mer.json.gz')))),bay=C.bay(raw);
test('profondeurs livrées : source, licence, emprise et ordres de grandeur',()=>{
  assert.equal(raw.license,'CC-BY-4.0');assert.match(raw.source,/EMODnet/);assert.equal(bay.cols*bay.rows,bay.depth.length);
  assert.ok(C.depth(bay,-1500,4500)>10&&C.depth(bay,-1500,4500)<40,'large du Prado');assert.ok(C.depth(bay,-5000,-3000)>30,'rade nord');
  assert.equal(C.depth(bay,3000,0),0,'terre');assert.equal(C.depth(bay,99999,0),null);assert.throws(()=>C.bay({...raw,depth:raw.depth.slice(0,400)}));
});
test('mer ouverte devant une plage, pas dans le Vieux-Port ni en ville',()=>{
  assert.equal(C.openSea(bay,-7*250+20,4*250-60),true,'Catalans');assert.equal(C.openSea(bay,3000,0),false);assert.equal(C.openSea(bay,-300,250),false,'Vieux-Port');
});
test('la rade entière reste mouillée hors du relief fin',()=>{
  const w=W.wide(bay),land=W.field({x:-500,z:-500,step:25,cols:41,rows:41,heights:new Float32Array(1681).fill(8)});Object.assign(land,{wide:w});
  assert.ok(w.wet>0);assert.equal(W.hasWater(land,-100,-100,100,100),false);assert.equal(W.hasWater(land,-5200,-3200,-5000,-3000),true);
  const i=Math.round((4500-bay.z)/bay.step)*bay.cols+Math.round((-1500-bay.x)/bay.step);assert.ok(w.open[i]>=w.depth[i]&&w.dist[i]>0);
  assert.ok(W.nodes(land,[0,40,0]).length>0);
});
test('sable : seulement les plages déclarées, jamais les galets',()=>{
  const f=(natural,surface)=>({properties:{natural,surface,'soma:metricGeometry':{type:'Polygon',coordinates:[[[0,0],[125,0],[125,125],[0,0]]]}}}),r=l=>({boundsL93:[0,0,250,250],featureCollection:{features:l}});
  const b=C.beaches(r([f('beach','sand'),f('beach'),f('beach','pebblestone'),f('bare_rock')]));assert.equal(b.length,2);assert.deepEqual(b[0][0][2],[.5,.5]);assert.deepEqual(C.beaches(null),[]);
});
