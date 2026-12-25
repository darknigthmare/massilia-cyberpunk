'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const P=require('../../src/v79/people-runtime.js');
const GAME=path.resolve(__dirname,'../..');
const prompts=JSON.parse(fs.readFileSync(path.join(GAME,'art/prompts.json'),'utf8')).items.map(i=>i.id);
const ctx=(o={})=>({credits:0,energy:0,day:1,mediator:{stage:'unmet',trust:0,fear:0,left:null},...o});

test('twenty bible characters with portrait, real cell, mission, limit and service',()=>{
  assert.equal(P.CHARS.length,20);
  assert.deepEqual(P.CHARS.map(c=>c.id),Array.from({length:20},(_,i)=>'P'+String(i+1).padStart(2,'0')));
  assert.equal(new Set(P.CHARS.map(c=>c.slug)).size,20);
  for(const c of P.CHARS){
    assert(prompts.includes(c.portrait),c.portrait+' in art/prompts.json');
    assert.match(c.cell,/^V52-MC-/);assert.match(c.mission.cell,/^V52-MC-/);
    assert(P.SECTORS[c.sector],c.id+' sector');
    assert(c.age>=18,c.id+' adult');
    assert(P.CHARS.some(x=>x.id===c.mission.mediator)&&c.mission.mediator!==c.id,c.id+' mediator');
    assert(c.mission.direct&&c.mission.exchange.cost>0&&['credits','energy'].includes(c.mission.exchange.kind),c.id);
    assert(c.mission.limitOption&&c.limit&&c.motivation,c.id);
    assert(['consumable','vehicle','travel','police','route','heal','armor','energy','tension','memory','debt'].includes(c.service.kind),c.id);
    assert.match(c.meeting,/^« Je travaille ici\. Si tu veux m’aider, il faut .+\. »$/);
  }
  // Bible examples kept verbatim.
  const k=P.CHARS.find(c=>c.id==='P10');assert.equal(k.name,'Karim Veyre');assert.equal(k.limit,'refuse la coercition');assert.equal(k.sector,'Station Zéro');
  // Approximate sectors are declared.
  for(const s of ['Aubagne','La Ciotat','Cassis','Garlaban','Estaque','If','Calanques','Corniche'])assert.equal(P.SECTORS[s].exact,false,s);
  for(const s of Object.values(P.SECTORS))assert(s.note.length>20);
});

test('companion candidates are the six of the bible and never the historical squad',()=>{
  assert.deepEqual(P.COMPANION_IDS.map(id=>P.CHARS.find(c=>c.id===id).name.split(' ')[0]).sort(),['Karim','Lina','Mina','Nadia','Rachid','Samir']);
  assert.deepEqual([...P.HISTORICAL_COMPANIONS],['nara','idris','salome']);
  assert(!P.CHARS.some(c=>/Nara|Idris|Salomé/.test(c.name)));
});

test('36 NPC roles with a native reaction group and no hostile behaviour',()=>{
  assert.equal(P.ROLES.length,36);
  assert.deepEqual(P.ROLES.map(r=>r.id),Array.from({length:36},(_,i)=>String(i+1).padStart(2,'0')));
  for(const r of P.ROLES){assert(['flee','shelter','hold'].includes(r.group),r.id);assert(P.SECTORS[r.sector],r.id);
    if(r.link)assert(P.CHARS.some(c=>c.id===r.link),r.id);}
  assert.equal(P.ROLES.find(r=>r.role==='Mercenaire').group,'hold');
  assert.equal(P.ROLES.find(r=>r.role==='Pêcheur').group,'flee');
  assert.equal(P.ROLES.find(r=>r.role==='Docker').group,'shelter');
  for(const r of P.ROLES)assert(P.rolesIn(P.SECTORS[r.sector].cell).includes(r));
});

test('meeting, limit refusal, exchange approach, success deltas and companion acceptance',()=>{
  let r=P.meet(P.fresh(),'P10',1);
  assert.equal(r.chars.P10.stage,'met');assert.equal(r.chars.P10.trust,P.CONFIG.meetTrust);
  const lim=P.crossLimit(r,'P10');assert.equal(lim.ok,false);assert.match(lim.reason,/refuse la coercition/);
  r=lim.rec;assert.equal(r.chars.P10.stage,'met');assert.equal(r.chars.P10.trust,P.CONFIG.meetTrust+P.CONFIG.limitTrust);assert.equal(r.chars.P10.limits,1);
  assert.match(P.choose(r,'P10','exchange',ctx({credits:10})).reason,/Crédits insuffisants \(70/);
  // Make trust high enough for a proposal after the success.
  r.chars.P10.trust=30;
  const x=P.choose(r,'P10','exchange',ctx({credits:100}));assert(x.ok);assert.deepEqual(x.pay,{credits:70});assert.equal(x.rec.chars.P10.proof,true);
  const done=P.conclude(x.rec,'P10');assert(done.ok&&done.first);assert.equal(done.faction,'forge');
  assert.deepEqual(done.deltas,{...P.CONFIG.success.exchange});
  r=done.rec;assert.equal(r.chars.P10.stage,'success');assert.equal(r.chars.P10.debt,0);
  assert.equal(P.conclude(r,'P10').ok,false,'reward once');
  assert.equal(P.companionOffer(r,'P10'),true);
  r=P.answerCompanion(r,'P10',true).rec;assert.equal(r.chars.P10.companion,'ally');assert.equal(P.companionOffer(r,'P10'),false);
});

test('direct approach needs the physical proof; mediation needs a met, trusting mediator',()=>{
  let r=P.meet(P.fresh(),'P06',1);
  r=P.choose(r,'P06','direct',ctx()).rec;
  assert.equal(P.conclude(r,'P06').ok,false);
  r=P.proveDirect(r,'P06').rec;const d=P.conclude(r,'P06');assert(d.ok);assert.equal(d.rec.chars.P06.debt,20);
  // P06 is not a companion candidate's mediator… P20 mediates via P06.
  let m=P.meet(P.fresh(),'P20',1);
  assert.match(P.approachRefusal('P20','mediation',ctx({mediator:m.chars.P06||{stage:'unmet',trust:0,fear:0,left:null}})),/Rencontrez d’abord Samir Estève/);
  m=P.meet(m,'P06',1);
  m=P.threaten(m,'P06',1);
  assert.match(P.approachRefusal('P20','mediation',ctx({day:1,mediator:m.chars.P06})),/quitté les lieux/);
  assert.match(P.approachRefusal('P20','mediation',ctx({day:2,mediator:m.chars.P06})),/trop peur|confiance/);
  m=P.meet(P.meet(P.fresh(),'P20',1),'P06',1);
  const c=P.choose(m,'P20','mediation',ctx({mediator:m.chars.P06}));assert(c.ok);
  assert.deepEqual(P.mediationsFor(c.rec,'P06'),['P20']);
  const i=P.intercede(c.rec,'P06','P20');assert(i.ok);assert.equal(i.rec.chars.P20.proof,true);assert.equal(i.rec.chars.P06.debt,P.CONFIG.mediatorDebt);
  assert.equal(P.intercede(i.rec,'P06','P20').ok,false);
  assert.deepEqual(P.conclude(i.rec,'P20').deltas,{...P.CONFIG.success.mediation});
});

test('threat makes the character leave until the next day; refusal keeps a neutral alternative',()=>{
  let r=P.threaten(P.meet(P.fresh(),'P01',3),'P01',3);
  assert(P.isAbsent(r.chars.P01,3));assert(!P.isAbsent(r.chars.P01,4));
  assert.equal(r.chars.P01.fear,P.CONFIG.threatFear);
  for(let i=0;i<5;i++)r=P.threaten(r,'P01',3);assert.equal(r.chars.P01.fear,100);assert.equal(r.chars.P01.trust,-100);
  r=P.decline(P.meet(P.fresh(),'P01',1),'P01');assert.equal(r.chars.P01.stage,'declined');
  const pub=P.servicePlan(r,'P01',1);assert(pub.ok&&pub.public);assert.equal(pub.price,45);
  r=P.reconsider(r,'P01');assert.equal(r.chars.P01.stage,'met');
  assert.equal(P.servicePlan(r,'P01',1).ok,false);
});

test('declined companion proposal persists unless the character reopens it',()=>{
  let r=P.meet(P.fresh(),'P06',1);r.chars.P06.trust=40;
  r=P.conclude(P.choose(r,'P06','exchange',ctx({credits:60})).rec,'P06').rec;
  assert(P.companionOffer(r,'P06'));
  r=P.answerCompanion(r,'P06',false).rec;assert.equal(r.chars.P06.companion,'declined');
  assert.equal(P.companionOffer(P.normalize(JSON.parse(JSON.stringify(r))),'P06'),false);
  r.chars.P06.trust=80;assert.equal(P.companionOffer(r,'P06'),true,'character may reopen once');
  r=P.answerCompanion(r,'P06',false).rec;assert.equal(P.companionOffer(r,'P06'),false);
  // Non-candidates never propose; fear blocks a proposal.
  let q=P.conclude(P.choose(P.meet(P.fresh(),'P01',1),'P01','exchange',ctx({credits:100})).rec,'P01').rec;q.chars.P01.trust=90;
  assert.equal(P.companionOffer(q,'P01'),false);
  let k=P.conclude(P.choose(P.meet(P.fresh(),'P10',1),'P10','exchange',ctx({credits:100})).rec,'P10').rec;k.chars.P10.trust=60;k.chars.P10.fear=40;
  assert.equal(P.companionOffer(k,'P10'),false);
});

test('service price, daily limit and ally bonus',()=>{
  let r=P.conclude(P.choose(P.meet(P.fresh(),'P10',1),'P10','exchange',ctx({credits:100})).rec,'P10').rec;
  assert.deepEqual(P.servicePlan(r,'P10',1),{ok:true,price:40,ally:false,public:false});
  r.chars.P10.trust=60;assert.equal(P.servicePlan(r,'P10',1).price,32);
  r=P.useService(r,'P10',1);assert.match(P.servicePlan(r,'P10',1).reason,/déjà rendu/);assert(P.servicePlan(r,'P10',2).ok);
  r.chars.P10.companion='ally';r.chars.P10.serviceUses=1;r.chars.P10.serviceDay=1;
  assert.deepEqual(P.servicePlan(r,'P10',1),{ok:true,price:0,ally:true,public:false});
  assert.deepEqual(P.vehicleServiceCost({body:50,engine:100,tires:90,brakes:100},.3),{damage:60,cost:50});
});

test('record is normalized and bounded',()=>{
  const raw={v:1,chars:{P01:{trust:999,respect:-999,debt:12.7,fear:-5,stage:'active',approach:'nope',proof:true,node:'x',companion:'ally'},
    P99:{trust:1},P02:{stage:'success',approach:'direct',companion:'ally',rewarded:true}},
    log:[...Array.from({length:400},(_,i)=>'P01:c'+i),'bad'],roles:['01','99','01']};
  const r=P.normalize(raw);
  assert.deepEqual(Object.keys(r.chars).sort(),['P01','P02']);
  assert.equal(r.chars.P01.trust,100);assert.equal(r.chars.P01.respect,-100);assert.equal(r.chars.P01.debt,13);assert.equal(r.chars.P01.fear,0);
  assert.equal(r.chars.P01.stage,'met');assert.equal(r.chars.P01.proof,false);assert.equal(r.chars.P01.node,'rencontre');
  assert.equal(r.chars.P01.companion,null,'non-candidate cannot be an ally');assert.equal(r.chars.P02.companion,'ally');
  assert.equal(r.log.length,P.CONFIG.logMax);assert.deepEqual(r.roles,['01']);
  assert.deepEqual(P.normalize({v:2,chars:{P01:{}}}),P.fresh());
  const l=P.logChoice(P.logChoice(P.fresh(),'P01','aide'),'P01','aide');assert.deepEqual(l.log,['P01:aide']);
});

test('dialogue contract: every node has id, speaker, text, conditions, options, consequences, next and exit',()=>{
  for(const c of P.CHARS){const nodes=P.dialogueNodes(c.id);assert.equal(nodes.length,P.NODE_IDS.length);
    for(const n of nodes){for(const k of ['id','speaker','text','conditions','options','consequences','next','exit'])assert(k in n,c.id+' '+k);assert.equal(n.exit,true);}
    assert(nodes.find(n=>n.id===c.id+':mission').options.includes(c.mission.limitOption));}
  const sec=P.canonSection();assert(sec.entries.every(e=>['jeu','proposition'].includes(e.status)));
});

test('crossing a limit costs the trust a voluntary proposal needs; a clean mission earns it',()=>{
  const run=(lim,approach)=>{let r=P.meet(P.fresh(),'P10',1);if(lim)r=P.crossLimit(r,'P10').rec;
    r=P.choose(r,'P10',approach,ctx({credits:100})).rec;if(approach==='direct')r=P.proveDirect(r,'P10').rec;return P.conclude(r,'P10').rec;};
  assert.equal(P.companionOffer(run(true,'exchange'),'P10'),false);
  assert.equal(P.companionOffer(run(false,'exchange'),'P10'),true);
  assert.equal(P.companionOffer(run(false,'direct'),'P10'),true);
  assert.equal(run(false,'direct').chars.P10.trust,30);
});

test('additive hooks (bonds79): presence and extra choices are registries, not state',()=>{
  assert.equal(P.setPresence(()=>'gone'),true);
  assert.equal(P.record().chars.P01.left,1,'a gone character is absent on the current day');
  assert.equal(P.servicePlan(P.record(),'P01',1).ok,false);
  assert.equal(P.setPresence(null),true);assert.deepEqual(P.record(),P.fresh());
  assert.equal(P.addChoices('x'),false);assert.equal(P.addChoices(()=>[]),true);
  assert.equal(P.card('P99'),null);
});

test('role portraits pnj-01…pnj-36 are keyed by the role number',()=>{
  assert.deepEqual(P.ROLES.map(r=>r.portrait),Array.from({length:36},(_,i)=>'pnj-'+String(i+1).padStart(2,'0')));
});
