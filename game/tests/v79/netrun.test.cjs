'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const N=require('../../src/v79/netrun-runtime.js');

const ready={paused:false,health:100,driving:false,onFoot:true,channeling:false,blocksHacking:false,tension:10,energy:100,cooldown:0,
  target:{distance:8,los:true,hackable:true,hacked:false}};
const with_=(patch,target)=>({...ready,...patch,target:target===null?null:{...ready.target,...(target||{})}});

test('Contre-pub is a v42-style program priced on the same deck',()=>{
  assert.equal(N.PROGRAM.cost,10);assert.equal(N.PROGRAM.cooldown,20);assert.equal(N.PROGRAM.range,18);
  assert.equal(N.PROGRAM.key,'Digit8');
  assert.equal(N.refusal(ready),'');
  assert.equal(N.refusal(with_({energy:10})),'');
  assert.equal(N.refusal(with_({energy:9.99})),'insufficient-energy');
  assert.equal(N.refusal(with_({energy:NaN})),'deck-unavailable');
});

test('refusals: out of range, no line of sight, not an ad, already hacked, cooldown',()=>{
  assert.equal(N.refusal(with_({},null)),'no-target');
  assert.equal(N.refusal(with_({},{distance:18.01})),'out-of-range');
  assert.equal(N.refusal(with_({},{los:false})),'no-line-of-sight');
  assert.equal(N.refusal(with_({},{hackable:false})),'not-hackable');
  assert.equal(N.refusal(with_({},{hacked:true})),'already-hacked');
  assert.equal(N.refusal(with_({cooldown:.5})),'cooldown');
});

test('refusals: pause, death, driving, foot, overlapping channel, blocking implant, tension',()=>{
  assert.equal(N.refusal(with_({paused:true})),'paused');
  assert.equal(N.refusal(with_({health:0})),'dead');
  assert.equal(N.refusal(with_({driving:true})),'driving');
  assert.equal(N.refusal(with_({onFoot:false})),'not-on-foot');
  assert.equal(N.refusal(with_({channeling:true})),'channeling');
  assert.equal(N.refusal(with_({blocksHacking:true})),'implant-active');
  assert.equal(N.refusal(with_({tension:98})),'neural-instability');
  for(const r of ['paused','dead','driving','no-line-of-sight','insufficient-energy','cooldown'])assert.ok(N.REASONS[r]);
});

test('target choice honours range, aim cone and line of sight (no vision through walls)',()=>{
  const cam={x:0,z:0,yaw:0};// facing +z
  const items=[{id:'far',x:0,z:30},{id:'side',x:10,z:1},{id:'wall',x:0,z:9},{id:'ok',x:.5,z:12}];
  const los=i=>i.id!=='wall';
  assert.equal(N.pickTarget(items,cam,los)?.id,'ok');
  assert.equal(N.pickTarget(items,cam,()=>true)?.id,'wall');
  assert.equal(N.pickTarget(items,{...cam,yaw:Math.PI},los),null);
  assert.equal(N.pickTarget([{id:'nan',x:NaN,z:3}],cam,()=>true),null);
});

test('sight point stops in front of the panel, toward the player',()=>{
  const p=N.sightPoint({x:0,z:0},{x:0,z:10});
  assert.ok(Math.abs(p.z-9.3)<1e-9&&p.x===0);
  const close=N.sightPoint({x:0,z:0},{x:0,z:1});assert.ok(close.z>=.5);
});

test('channel completes after the v42-like duration and aborts on every interruption',()=>{
  const ch={elapsed:0,health:100};
  const ok={paused:false,health:100,driving:false,zoneChanged:false,stateChanged:false,moved:0,channeling:false,blocksHacking:false,targetValid:true};
  let r=N.stepChannel(ch,1,ok);assert.equal(r.state,'running');
  // A long frame is clamped: no instant completion after a stall.
  r=N.stepChannel({...ch,elapsed:1.6},5,ok);assert.equal(r.state,'done');
  assert.equal(N.stepChannel(ch,5,ok).state,'running');
  for(const [k,v,reason] of [['paused',true,'paused'],['health',0,'dead'],['driving',true,'driving'],['zoneChanged',true,'zone-changed'],
    ['stateChanged',true,'continuity-changed'],['health',90,'hit'],['moved',.5,'moved'],['channeling',true,'channeling'],
    ['blocksHacking',true,'implant-active'],['targetValid',false,'target-lost']]){
    const out=N.stepChannel(ch,.1,{...ok,[k]:v});assert.equal(out.state,'aborted');assert.equal(out.reason,reason);
  }
});

test('program delay runs on unpaused time only and never goes negative',()=>{
  assert.equal(N.tickCooldown(20,1,false),19);
  assert.equal(N.tickCooldown(20,1,true),20);
  assert.equal(N.tickCooldown(.5,1,false),0);
  assert.equal(N.tickCooldown(3,NaN,false),3);
});

test('reputation: NULL or Phocée Libre gain, SÔMA loses',()=>{
  assert.deepEqual(N.reputationDeltas('port'),[{district:'port',delta:1},{district:'couronne',delta:-1}]);
  assert.deepEqual(N.reputationDeltas('couronne'),[{district:'station',delta:1},{district:'couronne',delta:-1}]);
  assert.deepEqual(N.reputationDeltas(undefined)[0],{district:'station',delta:1});
});

test('fallback posters: only advertising categories are hackable',()=>{
  assert.equal(N.adCategory('corporate'),true);assert.equal(N.adCategory('service'),true);
  for(const c of ['community','resistance','memorial','police','warning',undefined])assert.equal(N.adCategory(c),false);
});

test('a panel with a known face is never targeted from behind',()=>{
  const item={x:0,z:10,normal:{x:0,z:-1}};// faces the origin
  assert.deepEqual(N.sightPoint({x:0,z:0},item),{x:0,z:9.3});
  assert.equal(N.sightPoint({x:0,z:20},item),null);
});

test('a refusal from any registered resolver wins over an earlier effect (v79 arsenal outage)',()=>{
  let outage=false;
  N.registerEffects(t=>t?.baseImage==='pub-test-a'?{deltas:[{district:'station',delta:1}],label:'A'}:null);
  N.registerEffects(()=>outage?{refusal:'Rupture réseau'}:null);
  assert.equal(N.resolveEffects({baseImage:'pub-test-a'}).label,'A');
  assert.equal(N.resolveEffects({baseImage:'pub-other'}),null);
  outage=true;
  assert.equal(N.resolveEffects({baseImage:'pub-test-a'}).refusal,'Rupture réseau');
});

test('one reward per ad per game day, kept in state.flags and bounded',()=>{
  const flags={};
  assert.equal(N.claimReward(flags,3,'z:a'),true);
  assert.equal(N.claimReward(flags,3,'z:a'),false);
  assert.equal(N.claimReward(flags,3.9,'z:a'),false);
  assert.equal(N.claimReward(JSON.parse(JSON.stringify(flags)),3,'z:a'),false,'survives a save round trip');
  assert.equal(N.claimReward(flags,4,'z:a'),true,'pays again the next day');
  assert.deepEqual(flags.netrun79,{day:4,ads:['z:a']});
  for(let i=0;i<200;i++)N.claimReward(flags,4,'z:'+i);
  assert.equal(flags.netrun79.ads.length,96);
  flags.netrun79='corrupt';assert.equal(N.claimReward(flags,NaN,'k'),true);assert.equal(flags.netrun79.day,1);
});
