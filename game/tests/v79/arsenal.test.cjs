'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../../src/v79/arsenal-runtime.js');

test('the bible catalogues are complete: 24 weapons, 18 vehicles, 10 makers, 40 pieces, 8 events, 6 squads',()=>{
  assert.equal(A.BIBLE_WEAPONS.length,24);assert.equal(A.BIBLE_VEHICLES.length,18);assert.equal(A.MAKERS.length,10);
  assert.equal(A.OUTFITS.length,40);assert.equal(A.EVENTS.length,8);assert.equal(A.SQUADS.length,6);
  assert.deepEqual(A.OUTFITS.map(o=>o.code),Array.from({length:40},(_,i)=>'EQ'+String(i+1).padStart(3,'0')));
  // Every bible weapon is either a native weapon or a support device, never both, never neither.
  for(const b of A.BIBLE_WEAPONS){
    const w=A.WEAPON_DEFS.some(x=>x.id==='bx-'+b.slug),d=A.DEVICE_DEFS.some(x=>x.slug===b.slug);
    assert.equal(w!==d,true,b.slug);
  }
  assert.equal(A.WEAPON_DEFS.length,21);assert.deepEqual(A.DEVICE_DEFS.map(d=>d.slug),['gabian-oeil','silence','relais']);
});

test('stat conversion: damage, 60/cadence, capacity, 5x reserve, range x2.8, melee reach, price',()=>{
  const by=id=>A.WEAPON_DEFS.find(w=>w.id===id);
  const g=by('bx-gabian-9');
  assert.deepEqual([g.damage,g.rate,g.mag,g.reserve,g.range,g.price,g.kind],[24,.2,12,60,70,180,'semi']); // 25 m ↔ P-12 TRAME 70
  const s=by('bx-if-longue-vue');assert.deepEqual([s.damage,s.rate,s.mag,s.reserve,s.range,s.kind],[95,1.333,5,25,280,'précision']);
  const m=by('bx-mistral-k');assert.equal(m.rate,.08);assert.equal(m.kind,'auto');
  assert.equal(by('bx-mole-support').kind,'lourd');assert.equal(by('bx-forge-12').kind,'pompe');assert.equal(by('bx-orage').kind,'impulsion');
  assert.equal(by('bx-craie-p7').kind,'silencieux');
  for(const id of ['bx-fil-de-craie','bx-forge-decoupe']){const w=by(id);assert.deepEqual([w.kind,w.mag,w.reserve,w.range,w.reload],['mêlée',1,0,2.2,0]);}
  const v=by('bx-vigile');assert.deepEqual([v.kind,v.mag,v.reserve,v.range],['non-létal',10,50,2.2]);
  const a=by('bx-ancre');assert.equal(a.kind,'non-létal');assert(a.damage>0&&a.damage<40,'non-lethal gauge');
  for(const w of A.WEAPON_DEFS){
    assert.match(w.id,/^bx-[a-z0-9-]+$/);assert(w.damage>0,w.id);assert(w.rate>0&&w.mag>=1,w.id);
    assert.equal(w.name,w.name.toLocaleUpperCase('fr-FR'));assert.equal(w.shape.length,3);assert.match(w.col,/^#[0-9a-f]{6}$/);
  }
  assert.equal(new Set(A.WEAPON_DEFS.map(w=>w.name)).size,21);
  assert.equal(A.convertWeapon(A.BIBLE_WEAPONS.find(b=>b.slug==='relais')),null);
});

test('support devices and protections are v27 items with native effect keys only',()=>{
  const NATIVE=new Set(['maxHealth','maxArmor','damage','range','reload','recoil','cadence','move','sprint','damageTaken','capacity','programSlots',
    'trace','programDamage','programCooldown','discount','contractReward','xp','memoryLoss','regen','secondWind','noise','repBonus','loot','icePierce',
    'armoredDamage','swap','purge','debtGain','equipmentFlex','rareStock','nonlethal']);
  for(const d of [...A.DEVICE_DEFS,...A.PROTECTION_DEFS]){
    for(const k of Object.keys(d.effects))assert(NATIVE.has(k),d.id+' '+k);
    assert(['utility','torso'].includes(d.slot));assert(d.price>0);assert.notEqual(d.rarity,'legendary');
  }
  assert.deepEqual(A.PROTECTION_DEFS.map(p=>p.bible),['EQ027','EQ028','EQ029','EQ030','EQ031','EQ032']);
  // Common cap: below the strongest native torso item (Veste blindée NULL, maxArmor 36).
  assert(A.PROTECTION_DEFS.every(p=>p.effects.maxArmor<=34));
  assert.equal(A.protectionConflict({torso:'bx-eq027'},'bx-eq029','flex').length>0,true);
  assert.equal(A.protectionConflict({torso:'bx-eq027'},'bx-eq029','torso'),'');
  assert.equal(A.protectionConflict({torso:'torso-mesh'},'bx-eq029','flex'),'');
  assert.equal(A.protectionConflict({torso:'bx-eq027'},'optic-street','optic'),'');
});

test('vehicles: 15 pilotable models on native kinds, 3 documented as not pilotable, 10 brands',()=>{
  const models=A.vehicleModels(),count=Object.values(models).reduce((n,r)=>n+r.length,0);
  assert.equal(count,15);
  assert.deepEqual(Object.keys(A.NOT_PILOTABLE).sort(),['gabian-cargo','nautile','tram-phoceen']);
  for(const v of A.BIBLE_VEHICLES)assert.equal(!v.kind,!!A.NOT_PILOTABLE[v.slug],v.slug);
  assert.deepEqual(models.boat.map(r=>r[1]),['Darse S1','If Patrol','Calanque Sauvetage']);
  assert.equal(models.micro[0][1],'Cigale');assert.equal(models.airVan[0][1],'Euromed Halo');
  assert.equal(Object.keys(A.BRAND_DEFS).length,10);
});

test('wardrobe: normalisation, ownership, integral suits, idempotent grant',()=>{
  assert.deepEqual(A.normalize(null),A.fresh());
  assert.deepEqual(A.normalize({owned:['EQ001','EQ001','EQ027','nope',4],outfit:{torse:'EQ001',jambes:'EQ001',tete:'EQ019'},events:['x','secours@3.2.port']}),
    {v:1,owned:['EQ001'],outfit:{tete:null,torse:'EQ001',jambes:null,pieds:null,accessoire:null},events:['secours@3.2.port']});
  let r=A.grant(A.grant(A.fresh(),'EQ006'),'EQ006');assert.deepEqual(r.owned,['EQ006']);
  r=A.grant(r,'EQ012');r=A.grant(r,'EQ014');r=A.grant(r,'EQ027');assert.deepEqual(r.owned,['EQ006','EQ012','EQ014'],'protections stay v27');
  r=A.wear(r,'EQ012').rec;r=A.wear(r,'EQ006').rec;
  assert.deepEqual([r.outfit.torse,r.outfit.jambes],['EQ006',null],'combinaison Craie reserves the legs');
  r=A.wear(r,'EQ012').rec;assert.deepEqual([r.outfit.torse,r.outfit.jambes],[null,'EQ012'],'a leg piece removes the integral suit');
  r=A.wear(r,'EQ014').rec;assert.deepEqual([r.outfit.torse,r.outfit.jambes],[null,'EQ014']);
  assert.equal(A.wear(r,'EQ020').ok,false);assert.equal(A.wear(r,'EQ027').ok,false);
  assert.deepEqual(A.normalize({owned:['EQ006','EQ014'],outfit:{torse:'EQ006',jambes:'EQ014'}}).outfit.jambes,null);
  assert.equal(A.takeOff(r,'jambes').outfit.jambes,null);
});

test('licence: the outfit helps, never proves an identity nor erases evidence',()=>{
  assert.equal(A.licenceCheck(['EQ001'],0).ok,false);
  assert.equal(A.licenceCheck(['EQ033'],0).ok,true);
  assert.equal(A.licenceCheck(['EQ004','EQ012'],0).ok,true);
  const evidence=A.licenceCheck(['EQ033','EQ020'],A.CONFIG.heatEvidence);assert.equal(evidence.ok,false);assert.match(evidence.reason,/registre/);
  assert.deepEqual(A.worn(A.fresh(),{torso:'bx-eq031',flex:null}),['EQ031']);
});

test('event schedule is deterministic, single, bounded and honours district and night windows',()=>{
  const districts=['station','port','corniche','velours','forge','calanques','relais','if','couronne'],seen=new Set();
  for(let day=1;day<=60;day++)for(let slot=0;slot<6;slot++)for(const d of districts){
    const e=A.slotEvent(day,slot,d);assert.deepEqual(e,A.slotEvent(day,slot,d));if(!e)continue;seen.add(e.id);
    const def=A.EVENTS.find(x=>x.id===e.id);
    assert(e.start>=day*24+slot*4&&e.end<=day*24+slot*4+4,'event stays inside its slot');
    assert(!def.districts||def.districts.includes(d));assert(!def.slots||def.slots.includes(slot));
    assert.match(e.occ,/^[a-z-]+@\d+\.[0-5]\.[a-z]+$/);
  }
  assert.equal(seen.size,8,'every event occurs');
  // Decision 19: one or two events per game day and district, measured over many simulated days.
  let total=0;const perDay={};
  for(const d of districts)for(let day=1;day<=1000;day++){
    let n=0;for(let slot=0;slot<6;slot++)if(A.slotEvent(day,slot,d))n++;
    assert.deepEqual(A.daySlots(day,d),A.daySlots(day,d));assert.equal(n,A.daySlots(day,d).length);
    assert(n>=1&&n<=2,`day ${day} ${d}: ${n} events`);total+=n;perDay[n]=(perDay[n]||0)+1;
    const [a,b]=A.daySlots(day,d);if(b!==undefined)assert(![0,1,5].includes((b-a+6)%6),'two events of a day are not in adjacent slots');
  }
  const mean=total/(districts.length*1000);assert(mean>1.4&&mean<1.6,'mean '+mean);assert(perDay[1]>3500&&perDay[2]>3500);
  assert.deepEqual(A.CONFIG.eventsPerDay,[1,2]);assert.deepEqual(A.daySlots(NaN,'port'),[]);
  // One event at most per district at any time; warning precedes the start.
  let found=null;
  for(let day=1;day<=10&&!found;day++)for(let t=0;t<24&&!found;t+=.05){const p=A.planAt(day,t,'port');if(p?.phase==='warning')found={day,t,p};}
  assert(found,'a warning exists');assert(found.p.remaining>0&&found.p.remaining<=.3+1e-9);
  const later=A.planAt(found.day,found.t+found.p.remaining+.01,'port');assert.equal(later.phase,'active');assert.equal(later.occ,found.p.occ);
  assert.equal(A.planAt(NaN,3,'port'),null);assert.equal(A.slotEvent(1,1,''),null);
});

test('prices: strike surcharge unless solved, night market discount, nothing otherwise',()=>{
  assert.equal(A.priceFactor({id:'greve',phase:'active'},false),1.2);
  assert.equal(A.priceFactor({id:'greve',phase:'active'},true),1);
  assert.equal(A.priceFactor({id:'marche-nocturne',phase:'active'},false),.85);
  assert.equal(A.priceFactor({id:'greve',phase:'warning'},false),1);assert.equal(A.priceFactor(null,false),1);
  assert.equal(A.mmss(.012*75),'01:15');
});

test('rescue reward is paid once per occurrence and the record stays bounded',()=>{
  let r=A.fresh();const a=A.rewardOnce(r,'secours@4.1.port');assert.equal(a.ok,true);
  const b=A.rewardOnce(a.rec,'secours@4.1.port');assert.equal(b.ok,false);
  assert.equal(A.rewardOnce(a.rec,'secours@4.f.port').ok,true);assert.equal(A.rewardOnce(r,'bad id').ok,false);
  for(let i=0;i<100;i++)r=A.rewardOnce(r,`secours@${i}.1.port`).rec;
  assert.equal(r.events.length,A.CONFIG.maxEvents);assert.equal(r.events.at(-1),'secours@99.1.port');
});

test('effect texts announce only wired effects; canon section is valid',()=>{
  assert.match(A.effectText(A.OUTFITS.find(o=>o.code==='EQ023')),/panne/);
  assert.match(A.effectText(A.OUTFITS.find(o=>o.code==='EQ015')),/aucun effet de combat/);
  assert.match(A.effectText(A.OUTFITS.find(o=>o.code==='EQ029')),/blindage max \+34/);
  const c=A.canonSection();assert(c.entries.every(e=>['jeu','proposition'].includes(e.status)));
  assert(c.entries.some(e=>e.status==='jeu'&&/escouade/i.test(e.title+e.text)&&/patrouillent/.test(e.text)));
});

test('mistral grounds new take-offs only, and only while active',()=>{
  assert.match(A.airRefusal({id:'mistral',phase:'active'},true),/décollage interdit/);
  assert.equal(A.airRefusal({id:'mistral',phase:'active'},false),'');
  assert.equal(A.airRefusal({id:'mistral',phase:'warning'},true),'');
  assert.equal(A.airRefusal({id:'greve',phase:'active'},true),'');
  assert.equal(A.airRefusal(null,true),'');
});
