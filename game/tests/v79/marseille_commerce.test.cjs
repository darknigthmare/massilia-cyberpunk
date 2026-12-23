'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../../src/v79/marseille-commerce.js'),R=require('../../src/v79/marseille-rue.js');
test('horaires OpenStreetMap : jours, coupures, nuit, fermeture, grammaire inconnue',()=>{
  const w=M.parse('Tu-Fr 09:00-12:30,14:00-19:00; Sa 09:00-13:00; Su,Mo off');
  assert.deepEqual(w[0],[]);assert.deepEqual(w[1],[[9,12.5],[14,19]]);assert.deepEqual(w[5],[[9,13]]);assert.deepEqual(w[6],[]);
  assert.deepEqual(M.parse('24/7')[3],[[0,24]]);assert.deepEqual(M.parse('18:00-02:00')[0],[[18,26]]);assert.deepEqual(M.parse('Sa-Mo 10:00-12:00').map(l=>l.length),[1,0,0,0,0,1,1]);
  assert.deepEqual(M.parse('Mo-Su 08:00-20:00; PH off')[6],[[8,20]]);
  for(const bad of ['','sunrise-sunset','Mo-Fr 08:00+','May-Sep: Mo 08:00-10:00',null])assert.equal(M.parse(bad),null);
});
test('ouvert, fermé, prochaine ouverture, passage de minuit et de semaine',()=>{
  const w=M.parse('Tu-Sa 18:00-02:00');
  assert.equal(M.state(w,2,19).open,true);assert.equal(M.state(w,3,1).open,true);assert.equal(M.state(w,7,1).open,true,'samedi soir déborde sur dimanche');
  assert.deepEqual(M.state(w,7,3),{open:false,in:2,day:1,at:18});assert.deepEqual(M.state(w,2,9),{open:false,in:0,day:1,at:18});
  assert.deepEqual(M.state(M.parse('off'),1,12),{open:false,in:null});assert.equal(M.state(M.parse('24/7'),9,3).open,true);
});
test('chaque métier a des horaires habituels et au plus une famille',()=>{
  const all=Object.values(M.F).flatMap(f=>f.of);assert.equal(new Set(all).size,all.length);
  for(const k of all)if(k!=='seafood')assert.ok(R.TRADES[k],k);
  for(const k of Object.keys(R.TRADES)){const u=M.usual(k);assert.equal(u.length,7);assert.ok(u.every(d=>d[0][1]>d[0][0]));}
  for(const f of Object.values(M.F))for(const i of f.items)assert.ok(i.cost>0&&i.health>0&&i.health<=60);
});
