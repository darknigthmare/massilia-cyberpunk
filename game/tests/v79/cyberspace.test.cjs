'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const cyber=require('../../src/v79/cyberspace-runtime.js');

test('real target prefers the selected cell, then the last visited, then the centre',()=>{
  const cells=new Map([['V52-MC-10',{}],['V52-MC-20',{}]]);
  assert.equal(cyber.realTarget({selected:'V52-MC-10'},cells),'V52-MC-10');
  assert.equal(cyber.realTarget({selected:'V52-MC-99',surveys:{visited:['V52-MC-20','V52-MC-99']}},cells),'V52-MC-20');
  assert.equal(cyber.realTarget({},cells),cyber.DEFAULT_CELL);
  assert.equal(cyber.realTarget(null),cyber.DEFAULT_CELL);
});

test('cyberspace target is the recorded historical zone when it exists',()=>{
  const zones={'port-exterior':{},'station-exterior':{}};
  assert.equal(cyber.historicalTarget({lastHistorical:'port-exterior'},zones),'port-exterior');
  assert.equal(cyber.historicalTarget({lastHistorical:'gone'},zones),'station-exterior');
  assert.equal(cyber.historicalTarget(undefined,zones),'station-exterior');
});

test('transitions are refused while busy, dead or driving',()=>{
  assert.equal(cyber.refusal({busy:false,alive:true,driving:false}),'');
  assert.match(cyber.refusal({busy:true,alive:true,driving:false}),/cours/);
  assert.match(cyber.refusal({busy:false,alive:false,driving:false}),/impossible/);
  assert.match(cyber.refusal({busy:false,alive:true,driving:true}),/véhicule/);
});

test('real zones are the v52 districts only',()=>{
  assert.equal(cyber.isReal({v52District:true}),true);
  assert.equal(cyber.isReal({id:'station-exterior'}),false);
  // An interior opened from a real cell (v51Interior contract) stays part of real Marseille.
  assert.equal(cyber.isReal({v51Interior:true,v51ParentCellId:'V52-MC-33'}),true);
  assert.equal(cyber.isReal({v51Interior:true,v51ParentCellId:'V51-A1'}),false);
  assert.equal(cyber.snapshot().newPersistenceDomain,false);
});
