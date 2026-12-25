'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const O=require('../../src/v79/operations-runtime.js');
const BI=require('../../src/v79/bible-runtime.js');

// Cell ids of the 168-cell campaign (catalogue V52-MC): numbered centre cells and E/W–N/S grid cells.
const CELL_RE=/^V52-MC-(?:[1-5][1-5]|[EW]0[0-6]-[NS]0[0-6])$/;
const BIBLE_IDS=Array.from({length:24},(_,i)=>'O'+String(i+1).padStart(2,'0'));
const SLUGS=['proprietaires-du-soleil','un-visage-pour-mille','la-clause-fantome','ouvriers-sans-sommeil','la-nef-des-machines','les-morts-de-demain',
  'la-maree-des-corps','un-ciel-sous-licence','le-dernier-ferry','la-cite-sans-courant','le-soldat-proprietaire','la-peau-du-marche','la-conscience-temoin',
  'les-enfants-du-signal','le-port-des-exiles','les-machines-en-greve','le-silence-de-venus','l-ombre-de-la-couronne','les-plongeurs-de-neree',
  'le-chantier-des-libres','la-memoire-des-rues','l-agent-sans-visage','le-marche-des-reves','le-pacte-du-mistral'];
const ctx=(over={})=>({rec:O.fresh(),energy:0,credits:0,time:12,rep:()=>0,...over});

test('24 operations O01–O24 with the bible titles, stable ids and illustration slugs',()=>{
  assert.deepEqual(O.OPS.map(o=>o.id),BIBLE_IDS);
  assert.deepEqual(O.OPS.map(o=>o.slug),SLUGS);
  for(const o of O.OPS){
    assert.equal(o.key,'ops79-'+o.id.toLowerCase());
    assert.equal(o.art,`operation-${o.id.toLowerCase()}-${o.slug}`);
    assert(o.objective&&o.alternative&&o.consequence&&o.lieu,o.id);
    assert(O.SECTORS[o.sector],o.id);
    assert([1,2,3].includes(o.tier),o.id);
    assert(o.reward>=150&&o.reward<=400,o.id);
  }
  assert.equal(O.OPS.filter(o=>o.tier===1).length,8);
  assert.deepEqual(O.OPS.filter(o=>o.detailed).map(o=>o.id),['O01','O05','O11']);
  for(const id of ['O01','O05','O11'])assert.equal(O.OPS.find(o=>o.id===id).tier,1,id+' playable from the start');
});

test('every place is a real campaign cell; substitutes are labelled',()=>{
  for(const p of Object.values(O.PLACES)){assert.match(p.cell,CELL_RE,p.id);assert(p.name&&p.bible,p.id);}
  // Places outside the 168 cells or fictional must say so.
  for(const id of ['pharo-catalans','endoume','camas','rotonde','arenc','j4','ferry-if','chambre-recours','terrasses-port','fort-saint-jean','noyau-venus'])
    assert(O.PLACES[id].sub.length>20,id+' substitute explained');
  for(const o of O.OPS){
    const ids=[o.brief,o.ext.place,...['a','b'].flatMap(k=>[o.paths[k].ins.place,o.paths[k].exp.place])];
    for(const id of ids)assert(O.PLACES[id],o.id+' '+id);
    if(o.cons.place)assert(O.PLACES[o.cons.place],o.id);
  }
});

test('mandatory structure: two really distinct paths, complication with clean and partial outcomes, choice, extraction',()=>{
  for(const o of O.OPS){
    const a=o.paths.a,b=o.paths.b;
    assert.notEqual(a.label,b.label,o.id);
    assert.notEqual(JSON.stringify(a.need),JSON.stringify(b.need),o.id+' distinct requirements');
    assert(a.ins.place!==b.ins.place||a.exp.place!==b.exp.place,o.id+' distinct places');
    assert(o.comp.label&&o.comp.clean[0]&&o.comp.force[0]&&o.comp.force[1],o.id);
    assert.equal(o.choice[1].length,2,o.id);
    assert.notEqual(o.choice[1][0].id,o.choice[1][1].id);
    assert.deepEqual(O.stepsOf(o,'a').length,4);
    const labels=O.stepLabelsOf(o,'b');assert.equal(labels.length,4);assert.match(labels[2],/^Complication — /);
    // Never lock every route: one path's requirement does not depend on the indices.
    const idxOnly=n=>!!n&&(n.any?n.any.every(idxOnly):!!(n.acces||n.confiance));
    assert(!(idxOnly(a.need)&&idxOnly(b.need)),o.id+' one path outside the indices');
  }
});

test('O01, O05 and O11 follow the written sequences of the bible',()=>{
  const o1=O.OPS[0],o5=O.OPS[4],o11=O.OPS[10];
  assert.match(o1.intro[0],/pied de la tour/);assert.match(o1.paths.a.exp.label,/contrat et l’accès/);assert.match(o1.paths.b.exp.label,/contrat et l’accès/);
  assert.equal(o1.comp.label,'Ascenseur fermé');assert.match(o1.comp.clean[0],/service autorisé/);
  assert.deepEqual(o1.choice[1].map(c=>c.label),['Audition publique à la Chambre des Recours','Accord collectif avec le syndic']);
  assert.equal(o1.ext.place,'station-zero');
  assert.equal(o5.listen.length,2);assert.match(o5.paths.a.label,/Relais physique/);assert.match(o5.paths.b.label,/Spectre/);
  assert.match(o5.comp.line,/personne n’impose de communion/);assert.doesNotMatch(JSON.stringify(o5),/imposer la communion|forcer.*communion/i);
  assert.deepEqual(o5.choice[1].map(c=>c.id),['publication','recherche']);
  assert.match(o11.paths.a.exp.label,/Vérifier sa volonté/);assert.match(o11.paths.b.exp.label,/Vérifier sa volonté/);
  assert.match(o11.paths.a.label,/recours/i);assert.match(o11.paths.b.label,/départ autorisé/);
  assert.deepEqual(o11.choice[1].map(c=>c.id),['protection','mediation']);
  assert.equal(o11.consent.step,1);assert.match(o11.consent.refuse,/sans recrutement/);
  const r=O.fresh();assert.equal(O.consentRefused(o11,r),false);
  r.idx.corniche={controle:60};assert.equal(O.consentRefused(o11,r),true);
});

test('requirements: indices, energy, credits, reputation, consequence flags, night',()=>{
  const s='corniche';
  assert.equal(O.needOk(null,ctx(),s),true);
  assert.equal(O.needOk({acces:1},ctx(),s),true);
  const low=O.fresh();low.idx.corniche={acces:30,confiance:20};
  assert.equal(O.needOk({acces:1},ctx({rec:low}),s),false);
  assert.equal(O.needOk({any:[{confiance:1},{credits:20}]},ctx({rec:low,credits:25}),s),true);
  assert.deepEqual(O.needPick({any:[{confiance:1},{credits:20}]},ctx({rec:low,credits:25}),s),{credits:20});
  assert.equal(O.needPick({energy:20},ctx({energy:5}),s),null);
  assert.equal(O.needOk({rep:['port',1]},ctx({rep:d=>d==='port'?2:0}),s),true);
  const f=O.fresh();f.cons['acces-maritime']={op:'O09',variant:'success'};
  assert.equal(O.needOk({flag:'acces-maritime'},ctx({rec:f}),s),true);
  assert.equal(O.needOk({flag:'acces-maritime'},ctx(),s),false);
  assert.equal(O.needOk({night:1},ctx({time:22}),s),true);assert.equal(O.needOk({night:1},ctx({time:14}),s),false);
  assert.match(O.needText({any:[{acces:1},{credits:40}]},'port'),/accès public Vieux-Port Vertical ≥ 35 ou 40 crédits/);
  // Cross-operation flags are produced by an operation's consequence.
  for(const o of O.OPS)for(const k of ['a','b']){const flags=[];const walk=n=>{if(!n)return;if(n.any)n.any.forEach(walk);if(n.flag)flags.push(n.flag);};walk(o.paths[k].need);
    for(const fl of flags)assert(O.OPS.some(x=>x.cons.key===fl),o.id+' '+fl);}
});

test('economic indices: bounded transactions applied once, price factor capped',()=>{
  let r=O.fresh();
  assert.equal(O.idxValue(r,'forge','disponibilite'),50);
  const t=O.applyTx(r,'O10:success',[['forge','disponibilite',40],['forge','tension',-6],['nowhere','tension',5],['forge','bogus',3]]);
  assert.deepEqual(t.applied,[{sector:'forge',key:'disponibilite',before:50,after:62},{sector:'forge',key:'tension',before:50,after:44}]);
  const again=O.applyTx(t.rec,'O10:success',[['forge','disponibilite',10]]);
  assert.equal(again.skipped,true);assert.equal(O.idxValue(again.rec,'forge','disponibilite'),62);
  let x=O.fresh();for(let i=0;i<10;i++)x=O.applyTx(x,`${O.OPS[i].id}:success`,[['port','acces',-12]]).rec;
  assert.equal(O.idxValue(x,'port','acces'),10,'floor 10: never fully closed');
  assert(Math.abs(O.priceFactor(t.rec,'forge')-(1+(-6*.002)-(12*.002)))<1e-9);
  const hot=O.fresh();hot.idx.velours={tension:90,disponibilite:10};
  assert.equal(O.priceFactor(hot,'velours'),1.1);
  assert.equal(O.priceFactor(O.fresh(),'station'),1);
  assert.equal(O.priceFactor(O.fresh(),'nowhere'),1);
});

test('debrief plan: reward only for the variant, partial keeps consequences with half pay',()=>{
  const o=O.OPS[0];
  const ok=O.planBilan(o,{path:'a',comp:'clean',choice:'accord'});
  assert.equal(ok.variant,'success');assert.equal(ok.pay,220);
  assert(ok.rep.some(([d,n])=>d==='corniche'&&n===2));assert(ok.idx.some(([s,k,n])=>s==='corniche'&&k==='confiance'&&n===6));
  const part=O.planBilan(o,{path:'b',comp:'force',partial:true,choice:'audition'});
  assert.equal(part.variant,'partial');assert.equal(part.pay,110);
  assert(part.idx.some(([s,k,n])=>k==='tension'&&n===4));assert(part.idx.some(([s,k,n])=>k==='acces'&&n===10),'choice consequence kept');
  assert.equal(part.cons.key,'acces-terrasses');
  const o10=O.OPS[9];assert(O.planBilan(o10,{}).idx.some(([s,k,n])=>s==='forge'&&k==='disponibilite'&&n===10));
  assert(!O.planBilan(o10,{partial:true}).idx.some(([s,k,n])=>k==='disponibilite'&&n===10),'partial: no success bonus');
});

test('unlock by progression, never by grind',()=>{
  const t2=O.OPS.find(o=>o.tier===2),t3=O.OPS.find(o=>o.tier===3);
  assert.equal(O.tierOpen(O.OPS[0],0,0),true);
  assert.equal(O.tierOpen(t2,0,0),false);assert.equal(O.tierOpen(t2,1,0),true);assert.equal(O.tierOpen(t2,0,1),true);
  assert.equal(O.tierOpen(t3,2,1),false);assert.equal(O.tierOpen(t3,3,0),true);assert.equal(O.tierOpen(t3,0,2),true);
  assert.match(O.tierText(t3),/3 opérations secondaires closes ou 2 opérations de l’Acte III/);
});

test('record normalisation is bounded and drops unknown data',()=>{
  assert.deepEqual(O.normalize(null),O.fresh());
  const n=O.normalize({ops:{O01:{path:'z',comp:'force',choice:'accord',partial:true,outcome:'partial',heard:[0,0,5],paid:110,junk:1},O99:{path:'a'},O05:{path:'b',heard:[1,0]}},
    idx:{forge:{disponibilite:300,tension:50,x:4},mars:{acces:1}},applied:['O01:success','O01:success','bad','O77:success','O02:abandon'],
    cons:{'acces-terrasses':{op:'O01',variant:'partial'},'dette':{op:'O01',variant:'success'},zzz:{op:'O01',variant:'success'}},services:{'acces-terrasses':4,clinique:-1,zzz:3}});
  assert.deepEqual(n.ops,{O01:{heard:[0],comp:'force',choice:'accord',partial:true,outcome:'partial',paid:110},O05:{path:'b',heard:[1,0]}});
  assert.deepEqual(n.idx,{forge:{disponibilite:90}});
  assert.deepEqual(n.applied,['O01:success','O02:abandon']);
  assert.deepEqual(n.cons,{'acces-terrasses':{op:'O01',variant:'partial'}});
  assert.deepEqual(n.services,{'acces-terrasses':4});
  assert.deepEqual(O.normalize(JSON.parse(JSON.stringify(n))),n);
});

test('native v20 contract definitions follow the chosen path',()=>{
  for(const o of O.OPS){
    const c=O.contractDef(o);
    assert.equal(c.id,o.key);assert(O.SECTORS[c.district]);assert.equal(c.steps.length,4);
    for(const z of c.steps)assert.match(z,/^geo:V52-MC-/);
    assert.equal(c.deskZone,'geo:'+O.PLACES[o.brief].cell,'available: briefing cell');
    assert.equal(c.stepLabels.length,4);assert.equal(c.rep,0);
  }
  const o1=O.OPS[0];assert.notDeepEqual(O.stepsOf(o1,'a'),O.stepsOf(o1,'b'));
});

test('mission sheets are valid for the bible validator and the canon section is well formed',()=>{
  for(const o of O.OPS){const r=BI.missionSheet(O.sheetSpec(o));assert.equal(r.ok,true,o.id+' '+JSON.stringify(r.errors));}
  const c=O.canonSection();assert.equal(c.id,'operations');assert(c.entries.every(e=>['jeu','proposition'].includes(e.status)));
});
