'use strict';
// Pure logic of the v79 world runtime (decisions 13, 14, 16, 17, 21): sectors, faction influence, price cap,
// sector banner, squad plans and hostility rules, guard trespass, beacons and their geometry.
const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../../src/v79/world-runtime.js');
const A=require('../../src/v79/arsenal-runtime.js');
const O=require('../../src/v79/operations-runtime.js');
const WS=require('../../src/v79/workshop-runtime.js');
const B=require('../../src/v79/billboards-runtime.js');

const ALL=[];for(let x=-6;x<=6;x++)for(let y=-6;y<=6;y++)ALL.push(Math.abs(x)<=2&&Math.abs(y)<=2?`V52-MC-${y+3}${x+3}`:
  `V52-MC-${x<0?'W':'E'}${String(Math.abs(x)).padStart(2,'0')}-${y<0?'N':'S'}${String(Math.abs(y)).padStart(2,'0')}`);
const ctx=(idx={},rep={})=>({idx:(s,k)=>idx[s]?.[k]??50,rep:f=>rep[f]??0});

test('cells map to the nearest documented sector of the bible',()=>{
  assert.deepEqual(W.parseCell('V52-MC-33'),{gx:0,gy:0});assert.deepEqual(W.parseCell('V52-MC-14'),{gx:1,gy:-2});
  assert.deepEqual(W.parseCell('V52-MC-W03-N06'),{gx:-3,gy:-6});assert.deepEqual(W.parseCell('V52-MC-E06-S01'),{gx:6,gy:1});
  assert.equal(W.parseCell('geo:x'),null);assert.equal(W.sectorOfCell('nope'),null);
  for(const a of W.ANCHORS)assert.equal(W.sectorOfCell(a.cell),a.sector,a.cell);
  // Same sectors, names and vendors as the operations runtime; anchors are operation places or bible landmarks.
  assert.deepEqual(Object.keys(W.SECTORS),Object.keys(O.SECTORS));
  for(const [id,s] of Object.entries(W.SECTORS)){assert.equal(s.name,O.SECTORS[id].name);assert.equal(s.vendors,O.SECTORS[id].vendors);
    assert.equal(W.FACTIONS[s.home].name,O.SECTORS[id].faction);}
  const count={};for(const c of ALL){const s=W.sectorOfCell(c);assert(W.SECTORS[s],c);count[s]=(count[s]||0)+1;}
  assert.equal(Object.keys(count).length,9,'every sector owns at least one cell');
  assert.equal(W.sectorOfCell('V52-MC-W03-N06'),'couronne');assert.equal(W.sectorOfCell('V52-MC-W01-S03'),'if');assert.equal(W.sectorOfCell('V52-MC-42'),'port');
  assert.equal(W.cellsOfSector('port',ALL).length,count.port);
});

test('record is normalised and bounded',()=>{
  assert.deepEqual(W.normalize(null),W.fresh());
  const r=W.normalize({inf:{port:{port:999,station:-5,nope:3,couronne:25},x:{}},dom:{port:'station',corniche:'corniche',if:'zzz'},day:3.5,
    closed:['O01','O01','bad',...Array.from({length:60},(_,i)=>'O'+String(i%99).padStart(2,'0'))],pass:7,svc:{patrouille:2,nope:1,amphibie:-1}});
  assert.deepEqual(r.inf,{port:{port:100,station:0}},'base values are not stored, bounds 0..100');
  assert.deepEqual(r.dom,{port:'station'},'home dominance is the default, unknown factions dropped');
  assert.equal(r.day,0);assert(r.closed.length<=W.CONFIG.influence.maxClosed);assert.equal(r.pass,7);assert.deepEqual(r.svc,{patrouille:2});
  assert.deepEqual(W.normalize(r),r,'idempotent');
});

test('influence: home faction dominates by default and moves by bounded steps',()=>{
  const r0=W.fresh();
  for(const s of Object.keys(W.SECTORS)){assert.equal(W.dominantOf(r0,s),W.SECTORS[s].home);
    assert.equal(W.targetInfluence(s,W.SECTORS[s].home,ctx()),55);}
  const neutral=W.stepInfluence(r0,ctx());assert.deepEqual(neutral.changes,[]);assert.deepEqual(neutral.rec.inf,{},'nothing moves at neutral indices');
  // Corniche: control collapses and NULL is trusted -> NULL takes over, a few bounded steps later.
  const c=ctx({corniche:{controle:10}},{station:10});
  assert.equal(W.targetInfluence('corniche','corniche',c),35);assert.equal(W.targetInfluence('corniche','station',c),66);
  let r=r0,flips=[];
  for(let i=1;i<=6;i++){const before=r,x=W.stepInfluence(r,c);r=x.rec;
    for(const f of Object.keys(W.FACTIONS))assert(Math.abs(W.influenceOf(r,'corniche',f)-W.influenceOf(before,'corniche',f))<=W.CONFIG.influence.step,'bounded step');
    if(x.changes.length)flips.push([i,x.changes]);}
  assert.equal(flips.length,1);assert.equal(flips[0][0],3,'flip at the third step, not before');
  assert.deepEqual(flips[0][1],[{sector:'corniche',from:'corniche',to:'station'}]);
  assert.equal(W.dominantOf(r,'corniche'),'station');assert.equal(W.dominantOf(r,'port'),'port','other sectors keep their home faction');
  // Hysteresis: a challenger within the margin does not flip back.
  const tie=W.normalize({inf:{corniche:{corniche:50,station:52}},dom:{corniche:'station'}});
  const back=W.stepInfluence(tie,ctx({corniche:{controle:46}},{station:10}));assert.equal(W.dominantOf(back.rec,'corniche'),'station');
  assert(W.influenceOf(back.rec,'corniche','corniche')>W.influenceOf(back.rec,'corniche','station'),'ahead, but inside the margin');
  // Reputation is clamped; KŌSA (factions79 extra reputation) is read like the others.
  assert.equal(W.targetInfluence('port','kosa',ctx({}, {kosa:99})),4+3*10);
  assert.equal(W.targetInfluence('nope','port',ctx()),0);
});

test('influence advances at day change and operation closure only, once each',()=>{
  const c=ctx({corniche:{controle:10}},{station:10});
  const first=W.advance(W.fresh(),{day:4,closed:[]},c);assert.equal(first.steps,0,'first sight of a day only records it');assert.equal(first.rec.day,4);
  const same=W.advance(first.rec,{day:4,closed:[]},c);assert.equal(same.steps,0);assert.deepEqual(same.rec,first.rec);
  const next=W.advance(first.rec,{day:5,closed:[]},c);assert.equal(next.steps,1);assert.equal(W.influenceOf(next.rec,'corniche','station'),28);
  const jump=W.advance(first.rec,{day:40,closed:[]},c);assert.equal(jump.steps,W.CONFIG.influence.maxDaySteps,'catch-up is capped');
  const op=W.advance(next.rec,{day:5,closed:['O01']},c);assert.equal(op.steps,1);assert.deepEqual(op.closed,['O01']);
  const again=W.advance(op.rec,{day:5,closed:['O01']},c);assert.equal(again.steps,0,'a closed operation counts once');
  const many=W.advance(op.rec,{day:5,closed:['O01','O02','O03','O04','O05','bad']},c);assert.equal(many.steps,3);assert.equal(many.rec.closed.length,5);
  assert.equal(W.advance(op.rec,{day:2,closed:[]},c).steps,0,'an older day (other continuity) never steps');
});

test('territory price shift is small and shares the ±10 % cap with the economic indices',()=>{
  assert.equal(W.influenceShift('port','port',9),0,'home dominance: the faction tier of factions79 already applies');
  assert.equal(W.influenceShift('port','couronne',0),.01);assert.equal(W.influenceShift('port','couronne',3),-.03);assert.equal(W.influenceShift('port','couronne',-2),.03);
  assert.equal(W.influenceShift('nope','couronne',0),0);
  for(const ops of [.9,.95,1,1.05,1.1])for(const sh of [-.03,0,.01,.03]){const k=W.combinedFactor(ops,sh),total=ops*k;
    assert(total>=.9-1e-9&&total<=1.1+1e-9,`${ops} ${sh}`);if(Math.abs(ops*(1+sh)-1)<=.1)assert(Math.abs(k-(1+sh))<1e-9);}
  assert.equal(W.combinedFactor(1.1,.03),1,'already at the cap: no further rise');assert.equal(W.combinedFactor(NaN,0),1);
  assert.equal(W.shiftText(1),W.T.priceNormal);assert.equal(W.shiftText(1.03),'+3 %');assert.equal(W.shiftText(.97),'−3 %');
  // Same economic cap as the operations runtime.
  assert.equal(W.CONFIG.influence.cap,O.CONFIG.priceCap);
});

test('sector banner summarises indices, dominance and price effect',()=>{
  const rec=O.applyTx(O.fresh(),'O10:success',[['forge','disponibilite',10],['forge','tension',-6]]).rec;
  const m=W.bannerModel('forge',O.sectorIndices(rec,'forge'),O.priceFactor(rec,'forge'),W.fresh(),0);
  assert.equal(m.title,'SECTEUR · Aubagne Forge');assert.match(m.dominant,/Chirurgiens de Craie domine/);
  assert.match(m.indices,/Tension 44 · Confiance 50 · Contrôle 50 · Accès 50 · Disponibilité 60/);assert.match(m.price,/−3 %/);
  const contested=W.bannerModel('forge',null,1,W.normalize({dom:{forge:'couronne'}}),-5);
  assert.match(contested.dominant,/SÔMA Concessions domine \(secteur disputé à Chirurgiens de Craie\)/);assert.match(contested.price,/\+3 %/);
  assert.equal(W.bannerModel('port',null,1,W.fresh(),0).price,W.T.bannerNoShop);assert.equal(W.bannerModel('nope'),null);
});

test('squads: six bible squads, presence and strength follow the control index, never hostile by default',()=>{
  assert.deepEqual(W.SQUADS.map(q=>[q.id,q.name,q.role,q.maker,q.goal]),A.SQUADS.map(q=>[q.id,q.name,q.role,q.maker,q.goal]));
  for(const q of W.SQUADS)assert(q.chief&&q.service&&q.roe,q.id);
  assert.equal(W.squadStrength(30),1);assert.equal(W.squadStrength(50),2);assert.equal(W.squadStrength(70),3);
  assert.equal(W.squadPresence(10),0);assert.equal(W.squadPresence(50),50);assert.equal(W.squadPresence(99),90);
  const rate=control=>{let n=0,units=0,two=0;for(const cell of ALL)for(let day=1;day<=20;day++){const p=W.squadPlan({cell,day,control,water:false,site:false});
    assert.deepEqual(p,W.squadPlan({cell,day,control,water:false,site:false}),'deterministic');
    const total=p.reduce((a,q)=>a+q.members,0);assert(total<=W.CONFIG.squads.maxUnits);if(p.length){n++;units+=total;}if(p.length>1){two++;assert.notEqual(p[0].type,p[1].type);}
    for(const q of p){assert(W.SQUADS.some(s=>s.id===q.type));assert.notEqual(q.type,'amphibie','no water, no amphibious squad');if(control<65)assert.notEqual(q.type,'intervention');}}
    return {p:n/(ALL.length*20),units:units/Math.max(1,n),two};};
  const low=rate(10),mid=rate(50),high=rate(80);
  assert.equal(low.p,0);assert(mid.p>.44&&mid.p<.56,'about one cell in two at control 50: '+mid.p);assert(high.p>.74&&high.p<.86,String(high.p));
  assert.equal(mid.units,2);assert.equal(mid.two,0);assert(high.units>=3&&high.two>0,'three units, sometimes two squads, at high control');
  const types=new Set();for(const cell of ALL)for(let day=1;day<=30;day++)for(const q of W.squadPlan({cell,day,control:80,water:true,site:true}))types.add(q.type);
  assert.equal(types.size,6,'every squad type patrols somewhere');
  assert.deepEqual(W.squadPlan({cell:'x',day:1,control:90}),[]);
  assert.equal(W.squadHostile(false,0),false);assert.equal(W.squadHostile(false,1),false,'a simple check level is not "wanted"');
  assert.equal(W.squadHostile(false,2),true);assert.equal(W.squadHostile(true,0),true);
  assert.equal(W.maySpawn(0),true);assert.equal(W.maySpawn(1),false,'no new unit while the native heat response is deployed');
});

test('guards: own sight is required, summons first, engagement only after the delay',()=>{
  const q={x:0,z:0,heading:0};
  assert.equal(W.seesPoint(q,0,5,25),true);assert.equal(W.seesPoint(q,0,-5,25),false,'behind the guard');assert.equal(W.seesPoint(q,0,30,25),false,'out of range');
  assert.equal(W.seesPoint(q,0,5,25,()=>true),false,'line of sight blocked');
  const S=W.CONFIG.guards.summons;
  assert.deepEqual(W.trespassStep({deadline:null},{inside:false,seen:true,cleared:false,now:0}),{deadline:null,summons:false,trespass:false});
  assert.deepEqual(W.trespassStep({deadline:null},{inside:true,seen:false,cleared:false,now:0}),{deadline:null,summons:false,trespass:false},'unseen: nothing');
  const s1=W.trespassStep({deadline:null},{inside:true,seen:true,cleared:false,now:100});assert.deepEqual(s1,{deadline:100+S,summons:true,trespass:false});
  assert.equal(W.trespassStep(s1,{inside:true,seen:true,cleared:false,now:100+S-1}).trespass,false);
  assert.equal(W.trespassStep(s1,{inside:true,seen:true,cleared:false,now:100+S}).trespass,true);
  assert.equal(W.trespassStep(s1,{inside:true,seen:false,cleared:false,now:100+S+5}).trespass,false,'never on a contact the guard does not hold itself');
  assert.equal(W.trespassStep(s1,{inside:true,seen:true,cleared:true,now:999}).deadline,null,'identified: no summons');
  assert.equal(W.trespassStep(s1,{inside:false,seen:true,cleared:false,now:999}).deadline,null,'stepping back cancels the summons');
});

test('bestiary entries put in the world are the Codex-only ones of the workshop',()=>{
  const ids=[...W.GUARDS,...W.AQUATICS].map(e=>e.beast);assert.deepEqual(ids,['B03','B04','B06','B13','B14','B18','B15']);
  for(const id of ids){assert(WS.BEASTS.some(b=>b.id===id),id);assert(WS.CODEX_ONLY[id],id);assert(!WS.ENCOUNTERS.some(e=>e.id===id),id);}
  assert.equal(W.GUARDS[0].cell,O.PLACES['tour-marseillaise'].cell);assert.equal(W.GUARDS[1].cell,O.PLACES['chambre-recours'].cell);
  assert(W.CONFIG.aqua.medusaRange>W.CONFIG.aqua.landMax,'the quay observation point is inside the Méduse range');
  for(const a of W.AQUATICS){assert(a.cells.every(c=>W.sectorOfCell(c)==='port'));assert(W.T['rule'+a.beast],a.beast);}
  assert.match(W.fmt(W.T.ruleB14,{r:W.CONFIG.aqua.medusaRange}),/moins de 13 m seulement/);
  const ring=[[0,0],[10,0],[10,10],[0,10],[0,0]];assert.equal(W.insideRing(ring,5,5),true);assert.equal(W.insideRing(ring,15,5),false);
});

test('billboards follow the dominant faction with district pictures only',()=>{
  const table=Object.fromEntries(B.PUBS.map(p=>[p.image,B.FACTION[p.image]]));
  for(const f of Object.keys(W.FACTIONS)){
    const pool=W.factionPool(f,table),imgs=W.factionImages(f,'V52-MC-42',table);
    if(f==='kosa'){assert.deepEqual(pool,[]);assert.deepEqual(imgs,[]);continue;}
    assert.equal(pool[0],W.FACTIONS[f].affiche);assert.equal(imgs[0],W.FACTIONS[f].affiche);assert(imgs.length>=2&&imgs.length<=B.POOL_IMAGES,f);
    for(const im of imgs){assert(pool.includes(im));assert.equal(B.FACTION[im],W.FACTIONS[f].name);}
    assert.equal(Object.values(B.AFFICHES).includes(W.FACTIONS[f].affiche),true);
    assert.deepEqual(B.registerBasePool('world79-'+f,pool),pool);
    B.registerCells(['V52-MC-42'],'world79-'+f,B.MAX_OVERLAYS,{images:imgs});
  }
  assert.deepEqual(W.factionImages('port','V52-MC-42',table),W.factionImages('port','V52-MC-42',table));
});

test('beacons: validated, ordered, capped; light column geometry without any collider',()=>{
  assert.equal(W.normBeacon('bad id',{x:0,z:0}),null);assert.equal(W.normBeacon('a',{x:NaN,z:0}),null);assert.equal(W.normBeacon('a',null),null);
  const b=W.normBeacon('quest:1',{x:3,z:-4,cell:'V52-MC-33',color:'#59d9d2',label:'x'.repeat(200)});
  assert.equal(b.label.length,90);assert.deepEqual(b.color.map(v=>+v.toFixed(2)),[.35,.85,.82]);
  assert.deepEqual(W.colorOf('cyan'),W.COLORS.cyan);assert.deepEqual(W.colorOf('zzz'),W.COLORS.amber);assert.deepEqual(W.colorOf([2,.5,-1]),[1,.5,0]);
  const src={tracked:'O05',available:['O09'],ops:[{id:'ops79-step-O01-0',kind:'step',op:'O01',x:1,z:1},{id:'ops79-step-O05-1',kind:'step',op:'O05',x:2,z:2},
      {id:'ops79-brief-O05',kind:'brief',op:'O05',x:3,z:3},{id:'ops79-brief-O09',kind:'brief',op:'O09',x:4,z:4},{id:'ops79-svc-x',kind:'service',op:'O07',x:5,z:5}],
    proofs:[{id:'people79-proof-P01',x:6,z:6,label:'Preuve'}],hikari:[{id:'hikari79-proof-q',type:'hikari79Proof',x:7,z:7,label:'Quête'},{id:'hikari79-npc-a',type:'hikari79Npc',x:8,z:8}],
    arsenal:[{id:'arsenal79-checkpoint',type:'arsenal79Checkpoint',x:9,z:9,label:'Point de contrôle'}]};
  const list=W.collectBeacons(src,'V52-MC-33');
  assert.deepEqual(list.map(x=>x.id),['ops:ops79-step-O05-1','ops:ops79-step-O01-0','people:people79-proof-P01','hikari:hikari79-proof-q','arsenal:arsenal79-checkpoint','ops:ops79-brief-O09']);
  assert(list.every(x=>x.cell==='V52-MC-33'));
  src.arsenal=Array.from({length:9},(_,i)=>({id:'arsenal79-'+i,x:i,z:i}));assert.equal(W.collectBeacons(src,'c').length,W.CONFIG.beacon.max);
  assert.deepEqual(W.collectBeacons(null,'c'),[]);
  assert.deepEqual(W.collectBeacons({available:['O09'],ops:[{id:'ops79-brief-O05',kind:'brief',op:'O05',x:1,z:1},{id:'ops79-brief-O09',kind:'brief',op:'O09',x:4,z:4},{id:'ops79-svc-x',kind:'service',op:'O07',x:5,z:5}]},'c').map(x=>[x.id,x.label]),
    [['ops:ops79-brief-O09','O09 · briefing']],'a briefing still on offer is marked; the briefing of an open operation and a service point are not');
  const out=new Float32Array(7*200),n=W.beaconVerts(out,0,b,12,1.5);assert.equal(n,30,'two crossed planes, two halo planes, one ground diamond');
  let top=-Infinity,low=Infinity;for(let i=0;i<n;i++){for(let k=0;k<7;k++)assert(Number.isFinite(out[i*7+k]));top=Math.max(top,out[i*7+1]);low=Math.min(low,out[i*7+1]);assert(out[i*7+6]>=0&&out[i*7+6]<=1);}
  assert(Math.abs(top-(12+W.CONFIG.beacon.height))<1e-3,'tall column from the ground');assert(Math.abs(low-12.05)<1e-3);
  const tiny=new Float32Array(7*10);assert.equal(W.beaconVerts(tiny,0,b,0,0),10,'a full buffer is never overrun');
  for(const kind of ['ray','eel','jelly','octopus']){const buf=new Float32Array(7*2000),m=W.creatureVerts(buf,0,{kind,x:1,z:2,heading:.7,phase:1},0,3);
    assert(m>0&&m%6===0,kind);for(let i=0;i<m*7;i++)assert(Number.isFinite(buf[i]));
    let hi=0;for(let i=0;i<m;i++)hi=Math.max(hi,buf[i*7+1]);assert(hi<1.2,'stays at the water surface: '+kind);}
});

test('strings table and canon section',()=>{
  for(const [k,v] of Object.entries(W.T))assert(Array.isArray(v)?v.every(x=>typeof x==='string'&&x):typeof v==='string'&&v.length>0,k);
  assert.equal(W.fmt('a {x} {y}',{x:1}),'a 1 ');
  const c=W.canonSection();assert.equal(c.id,'monde-vivant');assert(c.entries.every(e=>['jeu','proposition'].includes(e.status)&&e.title&&e.text));
  assert(c.entries.some(e=>e.status==='proposition'&&/168 cellules/.test(e.text)));
});

test('squad illustrations: escouade-<id> and the leader portrait',()=>{
  assert.deepEqual(W.SQUADS.map(q=>q.art),W.SQUADS.map(q=>'escouade-'+q.id));
  assert.deepEqual(W.SQUADS.map(q=>q.portrait),['portrait-ines-barral','portrait-octave-lemaire','portrait-noor-ait-salem','portrait-basile-ferrero','portrait-maia-gontard','portrait-lucien-varese']);
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z]+/g,'-');
  for(const q of W.SQUADS)assert(norm(q.chief).endsWith(q.portrait.slice('portrait-'.length)),q.chief+' / '+q.portrait);
});
