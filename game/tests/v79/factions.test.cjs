'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const f=require('../../src/v79/factions-runtime.js');
const codex=require('../../src/v79/codex-runtime.js');
const GAME=path.resolve(__dirname,'../..');
const manifest=JSON.parse(fs.readFileSync(path.join(GAME,'art/illustrations/manifest.json'),'utf8'));

test('tiers follow the existing reputation scale and agree with the codex thresholds',()=>{
  const cases=[[-9,'hostile'],[-5,'hostile'],[-4,'mefiant'],[-2,'mefiant'],[-1,'neutre'],[0,'neutre'],[1,'neutre'],
    [2,'favorable'],[4,'favorable'],[5,'allie'],[40,'allie'],[undefined,'neutre'],[NaN,'neutre']];
  for(const [v,id] of cases)assert.equal(f.tierOf(v).id,id,String(v));
  const codexLabel={hostile:'hostile',mefiant:'méfiant',neutre:'neutre',favorable:'favorable',allie:'allié'};
  for(let v=-8;v<=8;v++)assert.equal(codex.standing(v),codexLabel[f.tierOf(v).id],String(v));
});

test('SÔMA and NULL are exclusive rivals; other factions, KŌSA included, have none',()=>{
  assert.equal(f.rivalOf('couronne'),'station');assert.equal(f.rivalOf('station'),'couronne');
  assert.deepEqual(f.rivalsOf('couronne'),['station']);
  assert.equal(f.rivalOf('port'),null);assert.equal(f.rivalOf('kosa'),null);
  assert.deepEqual(f.planAdjust({couronne:0,station:1},'couronne',3),[
    {district:'couronne',before:0,after:3},{district:'station',before:1,after:-1,rivalry:true}]);
  assert.deepEqual(f.planAdjust({station:0},'station',1).map(c=>c.after),[1,-1]);
  // A loss never helps the rival; unrelated districts stay alone.
  assert.equal(f.planAdjust({couronne:0,station:0},'couronne',-2).length,1);
  assert.equal(f.planAdjust({},'port',2).length,1);
  assert.equal(f.planAdjust({},'kosa',2).length,1);
  assert.equal(f.planAdjust({},'port',0).length,0);
  assert.equal(f.planAdjust({port:99},'port',5)[0].after,100);
});

test('KŌSA (cultural reputation) lives in one state.flags record with explicit defaults',()=>{
  assert.deepEqual(Object.keys(f.extraFactions),['kosa']);
  assert.equal(f.EXTRA_FLAG,'factions79.reputation');
  assert.deepEqual(f.readExtra(undefined),{kosa:0});
  assert.deepEqual(f.readExtra({'factions79.reputation':{kosa:400,kagami:3}}),{kosa:100});
  assert.deepEqual(f.readExtra({'factions79.reputation':{kosa:'x'}}),{kosa:0});
  assert(fs.existsSync(path.join(GAME,'art/illustrations/logo-kosa.webp')),'logo-kosa');
  assert.match(f.serviceRefusal('kosa',-6),/KŌSA refuse de vous servir/);
});

test('tier effects: prices shift and a hostile faction refuses service',()=>{
  assert.equal(f.priceShift(-3),0.10);assert.equal(f.priceShift(0),0);
  assert.equal(f.priceShift(2),-0.05);assert.equal(f.priceShift(6),-0.10);
  assert.match(f.serviceRefusal('couronne',-5),/SÔMA Concessions refuse de vous servir/);
  assert.equal(f.serviceRefusal('couronne',-4),'');
});

test('origins cover the eight codex factions plus the Passage Hikari, with existing art and a bounded debt',()=>{
  assert.deepEqual(f.origins.map(o=>o.district).sort(),[...codex.factions.map(x=>x.district),'hikari'].sort());
  const art=id=>manifest[id]||fs.existsSync(path.join(GAME,'art/illustrations',id+'.webp'));
  for(const o of f.origins){
    assert(art('logo-'+(o.faction||o.district)),o.district);
    assert(Number.isInteger(o.debt)&&o.debt>=0&&o.debt<=100);
    assert.equal(f.originPlan(o.district).token,o.thread?o.thread+':base':null);
  }
  const h=f.originPlan('hikari');assert.equal(h.faction,'kosa');assert.equal(h.token,null);
  assert(art('portrait-camille-ishikawa'),'portrait-camille-ishikawa');
  assert.equal(f.originPlan('relais'),null);
});

test('origin reads from state.flags with an explicit unknown default',()=>{
  assert.equal(f.readOrigin(undefined),'inconnue');
  assert.equal(f.readOrigin({}),'inconnue');
  assert.equal(f.readOrigin({'origin.district':'nowhere'}),'inconnue');
  assert.equal(f.readOrigin({'origin.district':'port'}),'port');
});
