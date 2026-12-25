'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../../src/v79/workshop-runtime.js');

test('bible data is complete: 24 recipes R01–R24, 4 components, 6 installations, 20 entities B01–B20',()=>{
  assert.deepEqual(W.RECIPES.map(r=>r.id),Array.from({length:24},(_,i)=>'R'+String(i+1).padStart(2,'0')));
  assert.deepEqual(W.KEYS,['M','E','B','C']);
  assert.deepEqual(Object.keys(W.INSTALLATIONS).sort(),['armurerie','atelier','drones','garage','laboratoire','soins']);
  assert.deepEqual(W.BEASTS.map(b=>b.id),Array.from({length:20},(_,i)=>'B'+String(i+1).padStart(2,'0')));
  // Spot checks against PRODUCTION_DATA_SPEC.md.
  const r=id=>W.RECIPES.find(x=>x.id===id);
  assert.deepEqual(r('R06').cost,{E:1,B:2,C:1});assert.equal(r('R06').inst,'laboratoire');
  assert.deepEqual(r('R19').cost,{M:4,B:1});assert.equal(r('R19').inst,'garage');
  assert.deepEqual(r('R14').cost,{M:3});assert.equal(r('R14').inst,'armurerie');
  const b=id=>W.BEASTS.find(x=>x.id===id);
  assert.deepEqual([b('B10').integrity,b('B10').energy,b('B10').speed,b('B10').damage,b('B10').fallback],[220,150,1,0,'verrouillage charge']);
  assert.equal(b('B13').damage,18);assert.equal(b('B13').nature,'cyberorganique');
});

test('every recipe maps to an existing native owner, and R01/R03/R05 reuse earlier concepts',()=>{
  const kinds=new Set(['consumable','item','equipment','mod','chip','weaponRepair','vehicle']);
  for(const r of W.RECIPES){assert(kinds.has(r.out.kind),r.id);assert(r.as.length>8,r.id);assert(r.units>=2&&r.units<=6,r.id);}
  const by=id=>W.RECIPES.find(x=>x.id===id).out;
  assert.deepEqual(by('R01'),{kind:'consumable',id:'armorPatch',qty:1});
  assert.deepEqual(by('R03'),{kind:'item',id:'filtre-salin',qty:1});
  assert.deepEqual(by('R05'),{kind:'item',id:'lentille-optronique',qty:1});
  assert.equal(by('R24').id,'util-pockets');assert.equal(by('R23').id,'mod-core-cooling');
  const v28=new Set(['medgel','armorPatch','neuralCell','memoryBuffer','empCharge','smokeCapsule']);
  for(const r of W.RECIPES)if(r.out.kind==='consumable')assert(v28.has(r.out.id),r.id);
});

test('crafting time stays within the bible target of 10–60 s',()=>{
  for(const r of W.RECIPES){const d=W.duration(r);assert(d>=10&&d<=60,r.id);}
  assert.equal(W.duration(W.RECIPES[0]),13);
});

test('atomic reservation: all or nothing',()=>{
  assert.deepEqual(W.reserve({M:3,E:0,B:0,C:0},{M:2}),{M:1,E:0,B:0,C:0});
  assert.equal(W.reserve({M:3,E:0,B:0,C:0},{M:3,E:1}),null);
  assert.equal(W.canAfford({M:1},{M:2}),false);assert.equal(W.costText({M:2,E:1}),'2 M + 1 E');
});

test('dismantle yields an announced half of the native yield, never from narrative items',()=>{
  assert.deepEqual(W.dismantleYield({category:'mécanique',yield:{components:2}}),{type:'M',qty:1});
  assert.deepEqual(W.dismantleYield({category:'industriel',yield:{components:4,rare:1}}),{type:'M',qty:3});
  assert.deepEqual(W.dismantleYield({category:'neural',yield:{data:1,components:1}}),{type:'E',qty:1});
  assert.deepEqual(W.dismantleYield({category:'énergie',yield:{components:2}}),{type:'C',qty:1});
  assert.deepEqual(W.dismantleYield({category:'médical',yield:{components:1}}),{type:'B',qty:1});
  for(const c of ['valeur','données','composant'])assert.equal(W.dismantleYield({category:c,yield:{data:3}}),null,c);
  assert.equal(W.dismantleYield(null),null);
});

test('installations follow the native v29 benches, garages and the two real clinics',()=>{
  assert.deepEqual(W.installationsAt({bench:'general'}),['atelier','laboratoire','soins','armurerie']);
  assert.deepEqual(W.installationsAt({bench:'armory'}),['atelier','armurerie']);
  assert.deepEqual(W.installationsAt({bench:'general',shopId:'workbench'}),['atelier','laboratoire','soins','drones','armurerie']);
  assert.deepEqual(W.installationsAt({bench:'medical'}),['soins']);
  assert.deepEqual(W.installationsAt({zoneType:'garage'}),['garage']);
  assert.deepEqual(W.installationsAt({zoneType:'garage',driving:true}),[]);
  assert.deepEqual(W.installationsAt({real:true,cell:'V52-MC-E06-N05',bench:'general'}),['soins']);
  assert.deepEqual(W.installationsAt({real:true,cell:'V52-MC-33'}),[]);
});

test('bestiary: encounters in habitat cells, the rest are Codex entries with a reason',()=>{
  const ids=W.ENCOUNTERS.map(e=>e.id);
  for(const b of W.BEASTS)assert.equal(ids.includes(b.id)!==!!W.CODEX_ONLY[b.id],true,b.id);
  // Armed or aquatic profiles are never placed by the workshop itself; another runtime (world79) may declare them.
  assert.equal(W.registerWorldEncounter('B01','x'),false,'already a workshop encounter');assert.equal(W.registerWorldEncounter('B99','x'),false);
  assert.equal(W.registerWorldEncounter('B06',' '),false);assert.equal(W.registerWorldEncounter('B06','Vieux-Port, depuis le quai'),true);
  assert.deepEqual(W.worldEncounters(),{B06:'Vieux-Port, depuis le quai'});assert.equal(W.observeWorld('B13').ok,false,'not declared');
  for(const id of ['B03','B04','B06','B13','B14','B18'])assert(!ids.includes(id),id);
  for(const e of W.ENCOUNTERS){const b=W.BEASTS.find(x=>x.id===e.id);assert.equal(b.damage,0,e.id);
    assert.equal(!!e.animal,b.nature==='faune',e.id);if(!e.animal)assert(W.KEYS.includes(e.comp),e.id);}
  assert.deepEqual(W.encountersFor({real:true,cell:'V52-MC-32'}).map(e=>e.id),['B07']);
  assert.deepEqual(W.encountersFor({real:true,cell:'V52-MC-33'}).map(e=>e.id),['B17']);
  assert.deepEqual(W.encountersFor({real:false,zoneId:'forge-exterior'}).map(e=>e.id),['B02','B10']);
  assert.deepEqual(W.encountersFor({real:false,zoneId:'V52-MC-32'}),[]);
});

test('daily maintenance cycle is deterministic and never affects fauna',()=>{
  for(let d=1;d<30;d++){assert.equal(W.dailyState('B07',d),W.dailyState('B07',d));assert.equal(W.dailyState('B17',d),'actif');}
  const states=new Set(Array.from({length:30},(_,i)=>W.dailyState('B07',i+1)));assert.deepEqual([...states].sort(),['actif','panne']);
});

test('record is normalised and bounded; old saves get a fresh record',()=>{
  assert.deepEqual(W.normalize(undefined),W.fresh());assert.deepEqual(W.normalize([1]),W.fresh());
  const r=W.normalize({job:{recipe:'R01',reserved:{M:99,E:4,X:1},done:999,zone:'v28-hideout-station',inst:'nope'},crafted:{R01:2,R99:1},
    dismantled:-3,observed:['B07','B07','Z1'],rewards:['B07@3','B07@3','bad','B99@1']});
  assert.deepEqual(r.job,{recipe:'R01',reserved:{M:2},need:13,done:13,zone:'v28-hideout-station',inst:'atelier'});
  assert.deepEqual(r.crafted,{R01:2});assert.equal(r.dismantled,0);assert.deepEqual(r.observed,['B07']);assert.deepEqual(r.rewards,['B07@3']);
  assert.equal(W.normalize({job:{recipe:'R77'}}).job,null);
  const many=W.normalize({rewards:Array.from({length:200},(_,i)=>'B07@'+i)});assert.equal(many.rewards.length,W.CONFIG.maxRewards);
});

test('observation and repair rewards are idempotent',()=>{
  let r=W.observe(W.fresh(),'B07');r=W.observe(r,'B07');assert.deepEqual(r.observed,['B07']);
  const a=W.rewardOnce(r,'B07',4);assert.equal(a.granted,true);const b=W.rewardOnce(a.rec,'B07',4);assert.equal(b.granted,false);
  assert.equal(W.rewardOnce(b.rec,'B07',5).granted,true);
});

test('canon section is valid for the bible runtime',()=>{
  const s=W.canonSection();assert.equal(s.id,'atelier-bestiaire');
  assert(s.entries.every(e=>typeof e.title==='string'&&['jeu','proposition'].includes(e.status)));
});
