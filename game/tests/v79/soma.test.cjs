'use strict';
// Pure lease and tract rules of the v79 soma runtime (no DOM).
const test=require('node:test');
const assert=require('node:assert/strict');
const L=require('../../src/v79/soma-runtime.js');
const C=L.CONFIG;
const item={id:'chip-mole-load',name:'Ossature MÔLE',price:430};

test('fresh and malformed records normalize to an explicit default',()=>{
  assert.deepEqual(L.normalize(undefined),L.fresh());
  assert.deepEqual(L.normalize({v:2,status:'active'}),L.fresh());
  assert.equal(L.normalize({v:1,status:'active',due:null}).status,'none');
  const n=L.normalize({v:1,status:'active',due:40,items:[{id:'x',debt:12},{bad:1}],principal:'?'});
  assert.deepEqual(n.items,[{id:'x',debt:12}]);assert.equal(n.principal,0);
});

test('hourNow uses city day and game time',()=>{
  assert.equal(L.hourNow({city:{day:2},time:3.5}),51.5);
  assert.equal(L.hourNow({time:1}),25);
});

test('financing adds debt, opens a term and refuses over capacity or when fled',()=>{
  const r=L.finance(L.fresh(),item,30,100);
  assert.equal(r.ok,true);assert.equal(r.debtDelta,L.itemDebt(430));assert.equal(r.lease.due,100+C.termHours);
  assert.equal(L.finance(r.lease,item,30,100).ok,false,'same item twice');
  assert.equal(L.finance(L.fresh(),item,90,100).ok,false,'capacity');
  assert.equal(L.finance({...r.lease,status:'fled'},{id:'b',price:200},10,100).ok,false);
});

test('stages follow the échéance and the collection threshold',()=>{
  const l=L.finance(L.fresh(),item,30,100).lease,due=l.due;
  assert.equal(L.stage(l,50,due-C.warnHours-1),'current');
  assert.equal(L.stage(l,50,due-1),'warning');
  assert.equal(L.stage(l,C.collectorDebt-1,due),'overdue');
  assert.equal(L.stage(l,C.collectorDebt,due),'default');
  assert.equal(L.shouldDispatch('default','port'),true);
  assert.equal(L.shouldDispatch('default','station'),false,'Station Zéro is a refuge');
  assert.equal(L.shouldDispatch('warning','port'),false);
  assert.equal(L.collectorCount(C.highDebt),C.collectorsHigh);
});

test('overdue under the threshold renews instead of collecting',()=>{
  const l=L.finance(L.fresh(),item,10,0).lease;
  const t=L.tick(l,20,l.due+1);
  assert.deepEqual(t.events,[{type:'renewed'}]);assert.equal(t.lease.due,l.due+1+C.termHours);
});

test('no repossession without a displayed warning, then only after the grace period',()=>{
  let l=L.finance(L.fresh(),item,40,0).lease;const due=l.due;
  // Never warned: default for a long time, nothing is taken.
  let t=L.tick(l,70,due+50);assert.equal(t.events.length,0);assert.equal(t.lease.items.length,1);
  // Warning displayed at due+50: still nothing before graceHours.
  l=L.markWarned(l,due+50);assert.equal(l.warnedAt,due+50);
  t=L.tick(l,70,due+50+C.graceHours-0.1);assert.equal(t.events.length,0);
  t=L.tick(l,70,due+50+C.graceHours);
  assert.equal(t.events[0].type,'repossess');assert.equal(t.events[0].item,item.id);
  assert.equal(t.lease.repossessed[0],item.id);assert.equal(t.lease.status,'closed');
  assert(t.events[0].debtDelta<0);
});

test('a warning shown before the échéance still needs the échéance plus grace',()=>{
  let l=L.finance(L.fresh(),item,40,0).lease;const due=l.due;
  l=L.markWarned(l,due-2);
  assert.equal(L.tick(l,70,due+C.graceHours-0.5).events.length,0);
  assert.equal(L.tick(l,70,due+C.graceHours).events[0].type,'repossess');
  assert.equal(L.markWarned(L.finance(L.fresh(),item,40,0).lease,0).warnedAt,null,'no warning while current');
});

test('paying uses the native rate, honours the échéance and closes at zero principal',()=>{
  const l=L.finance(L.fresh(),item,50,0).lease;
  assert.equal(L.pay(l,72,10,l.due).ok,false,'credits');
  const r=L.pay(l,72,1000,l.due+1);
  assert.equal(r.ok,true);assert.equal(r.debtDelta,-C.installment);assert.equal(r.creditCost,C.installment*C.creditPerPoint);
  assert.equal(r.lease.due,l.due+1+C.termHours,'debt under threshold after payment renews');
  const s=L.settle(l,72,1e4,5);assert.equal(s.ok,true);assert.equal(s.lease.status,'closed');
  assert.equal(s.debtDelta,-l.principal);
  assert.equal(L.settle(s.lease,72,1e4,5).ok,false,'cannot settle twice');
});

test('renegotiation has consequences and a limit; leverage needs the published clauses',()=>{
  let l=L.finance(L.fresh(),item,20,0).lease;
  let r=L.renegotiate(l,'avenant',l.due);assert.equal(r.ok,true);assert.deepEqual(r.effect,{debt:6});assert.equal(r.lease.due,l.due+12);
  r=L.renegotiate(r.lease,'donnees',l.due);assert.deepEqual(r.effect,{tension:8,memory:-5});
  assert.equal(L.renegotiate(r.lease,'avenant',l.due).ok,false,'limit reached');
  assert.equal(L.renegotiate(l,'clauses',0,false).ok,false);
  const lev=L.renegotiate(r.lease,'clauses',l.due,true);assert.equal(lev.ok,true,'leverage grants one more');assert.deepEqual(lev.effect,{});
});

test('fleeing is only possible at Station Zéro and stops financing',()=>{
  const l=L.finance(L.fresh(),item,20,0).lease;
  assert.equal(L.flee(l,'port').ok,false);
  const f=L.flee(l,'station');assert.equal(f.ok,true);assert.equal(L.stage(f.lease,90,999),'fled');
  assert.equal(L.tick(f.lease,90,999).events.length,0,'no remote repossession once the beacon is cut');
});

test('tracts and the single new contract follow the mission sheet',()=>{
  assert.equal(L.isNullTract({faction:'Cellule NULL'}),true);
  assert.equal(L.isNullTract({baseImage:'affiche-cellule-null'}),true);
  assert.equal(L.isNullTract({faction:'SÔMA Concessions'}),false);
  assert.equal(L.isTractPoster({category:'resistance'}),true);
  assert.equal(L.isTractPoster({category:'corporate'}),false);
  assert.equal(L.CONTRACT.steps.length,L.CONTRACT.stepLabels.length);
  for(const k of ['situation','lieu','objectifs','preuve','approches','reactions','etatApresRetour','recompense','reprise'])assert(L.MISSION_SHEET[k],k);
  assert(L.ADS.length>=4);
});
