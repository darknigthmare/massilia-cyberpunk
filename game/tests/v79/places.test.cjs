'use strict';
// Pure logic of the places79 runtime: record, hours and access, room layouts, services, act status and
// targets, guided first hour, tracked objective text. The browser side is covered by browser_places.cjs.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const P=require('../../src/v79/places-runtime.js');
const L=require('../../src/v79/landmarks-runtime.js');
const H=require('../../src/v79/hikari-runtime.js'),AR=require('../../src/v79/arcade-runtime.js'),GA=require('../../src/v79/arcade-gacha.js');
const SRC=fs.readFileSync(path.resolve(__dirname,'../../src/v79/places-runtime.js'),'utf8');
const plain=v=>JSON.parse(JSON.stringify(v));

test('seven fictional interiors on real cells; landmark doors use canon places of their own cell',()=>{
  assert.equal(P.INTERIORS.length,7);
  assert.deepEqual(P.INTERIORS.map(d=>d.kind).sort(),['appartement','arcade','atelier','bar','bureau','capture','clinique']);
  assert.equal(new Set(P.INTERIORS.map(d=>d.id)).size,7);
  for(const d of P.INTERIORS){
    assert.match(d.cell,/^V52-MC-/);assert(d.name&&d.desc);assert(P.T.kinds[d.kind]);
    assert(['geo-interior','v28-hideout'].includes(d.type));
    if(d.landmark?.startsWith('hikari-')){const s=H.SIGN_BY_ID?.[d.landmark.slice(7)]||H.SIGNS.find(x=>x.id===d.landmark.slice(7));assert(s,d.landmark);assert.equal(s.cell,d.cell);}
    else if(d.landmark){const lm=L.LANDMARKS.find(l=>l.id===d.landmark);assert(lm,d.landmark);assert.equal(lm.cell,d.cell);}
    assert.equal(P.zoneIdOf(d.id),'places79:'+d.id);
  }
  // The Revenant's room is the only one on the native hideout type (bed, chest, general bench).
  assert.deepEqual(P.INTERIORS.filter(d=>d.type==='v28-hideout').map(d=>d.id),['appartement']);
  assert.equal(P.INTERIORS.find(d=>d.id==='appartement').cell,'V52-MC-14');
  assert.match(P.T.enter('X'),/intérieur fictif/);assert.match(P.T.fictionNote,/ne décrit pas l’intérieur du bâtiment réel/);
});

test('record: bounded, normalized, unknown content dropped',()=>{
  assert.deepEqual(P.normalize(null),P.fresh());assert.deepEqual(P.normalize({v:2,guide:{status:'done'}}),P.fresh());
  const r=P.normalize({v:1,inside:{id:'bar',x:3,z:-4,yaw:1},dive:{act:2,cell:'V52-MC-E04-N05',x:1,z:2,yaw:0},visits:{bar:5000,ghost:3,clinique:-1,atelier:2.9},
    bar:{day:7},guide:{status:'active',step:99},seen:[4,4,1,9,'x'],extra:{a:1}});
  assert.deepEqual(r,{v:1,inside:{id:'bar',x:3,z:-4,yaw:1},dive:{act:2,cell:'V52-MC-E04-N05',x:1,z:2,yaw:0},visits:{bar:P.CONFIG.visitsMax,atelier:2},
    bar:{day:7},guide:{status:'active',step:P.GUIDE_STEPS.length-1},seen:[1,4]});
  assert.equal(P.normalize({v:1,inside:{id:'nowhere',x:0,z:0}}).inside,null);
  assert.equal(P.normalize({v:1,inside:{id:'bar',x:NaN,z:0}}).inside,null);
  assert.equal(P.normalize({v:1,dive:{act:9,cell:'V52-MC-33',x:0,z:0}}).dive,null);
  assert.equal(P.normalize({v:1,dive:{act:1,cell:'station-exterior',x:0,z:0}}).dive,null);
  assert.deepEqual(P.normalize({v:1,guide:{status:'done',step:3}}).guide,{status:'done',step:0});
  assert.deepEqual(P.normalize({v:1,guide:{status:'weird'}}).guide,{status:'none',step:0});
  assert.deepEqual(P.normalize(plain(r)),r,'idempotent');
});

test('hours: wrap past midnight, permanent places, door refusals in order',()=>{
  const by=Object.fromEntries(P.INTERIORS.map(d=>[d.id,d]));
  assert.equal(P.openAt(by.clinique,3),true);assert.equal(P.openAt(by.appartement,13),true);
  for(const [h,ok] of [[10.9,false],[11,true],[23.5,true],[0.5,true],[1.99,true],[2,false],[6,false]])assert.equal(P.openAt(by.bar,h),ok,'bar '+h);
  for(const [h,ok] of [[7.9,false],[8,true],[18.9,true],[19,false]])assert.equal(P.openAt(by.bureau,h),ok,'bureau '+h);
  assert.equal(P.openAt(by.arcade,23.9),true);assert.equal(P.openAt(by.arcade,0),false);assert.equal(P.openAt(by.arcade,34),true,'hour is taken modulo 24');
  assert.equal(P.openAt(null,12),false);
  assert.equal(P.hoursText(by.bar),'11 h – 02 h');assert.equal(P.hoursText(by.clinique),P.T.always);
  const ok={busy:false,alive:true,driving:false,hour:12};
  assert.equal(P.doorRefusal(by.bar,ok),'');
  assert.equal(P.doorRefusal(by.bar,{...ok,busy:true}),P.T.refusalBusy);
  assert.equal(P.doorRefusal(by.bar,{...ok,alive:false,driving:true}),P.T.refusalAlive);
  assert.equal(P.doorRefusal(by.bar,{...ok,driving:true}),P.T.refusalDriving);
  assert.match(P.doorRefusal(by.bar,{...ok,hour:5}),/fermé à cette heure \(11 h – 02 h\)/);
});

test('entering stores the door pose and counts the visit; leaving clears only the pose',()=>{
  let r=P.enterRecord(P.fresh(),'bar',{x:12.5,z:-3,yaw:.7});
  assert.deepEqual(r.inside,{id:'bar',x:12.5,z:-3,yaw:.7});assert.equal(r.visits.bar,1);
  r=P.enterRecord(P.leaveRecord(r),'bar',{x:1,z:1,yaw:0});assert.equal(r.visits.bar,2);
  assert.equal(P.leaveRecord(r).inside,null);assert.equal(P.leaveRecord(r).visits.bar,2);
  assert.deepEqual(P.enterRecord(P.fresh(),'ghost',{x:0,z:0}),P.fresh());
  assert.deepEqual(P.enterRecord(P.fresh(),'bar',{x:Infinity,z:0}),P.fresh());
});

test('room layouts: exit and spawn in bounds, every point reachable, services declared per kind',()=>{
  const want={clinique:['clinic','bench'],bar:['bar','rumours'],atelier:['bench'],appartement:['wardrobe','acts','shelf'],arcade:[],bureau:['office'],capture:['prizes']};
  for(const d of P.INTERIORS){
    const l=P.layout(d),inside=(x,z,m)=>Math.abs(x)<=d.w/2-m&&Math.abs(z)<=d.h/2-m;
    assert(inside(l.spawn.x,l.spawn.z,1.3),d.id+' spawn');
    const exit=l.points.filter(p=>p.type==='places79Exit');assert.equal(exit.length,1,d.id+' one exit');
    for(const p of l.points){assert(inside(p.x,p.z,1.3),`${d.id} point ${p.key} within the walkable area`);assert(p.label);
      // Not inside a solid (0.45 m body radius), so the native interaction range (3.2 m) is reachable.
      for(const s of l.solids)assert(!(Math.abs(p.x-s.x)<s.w/2+.4&&Math.abs(p.z-s.z)<s.d/2+.4),`${d.id} point ${p.key} inside ${s.tag}`);}
    for(const s of l.solids)assert(inside(s.x,s.z,0)&&Math.abs(s.x)+s.w/2<=d.w/2&&Math.abs(s.z)+s.d/2<=d.h/2,`${d.id} solid ${s.tag}`);
    for(const s of [l.spawn,exit[0]])for(const q of l.solids)assert(!(Math.abs(s.x-q.x)<q.w/2+.5&&Math.abs(s.z-q.z)<q.d/2+.5),d.id+' spawn/exit free');
    assert.deepEqual(l.points.filter(p=>p.service).map(p=>p.service),want[d.kind],d.id+' services');
    assert.equal(l.staff.length,d.kind==='appartement'?0:1);
  }
  const home=P.layout(P.INTERIORS.find(d=>d.id==='appartement'));
  assert.deepEqual(home.points.filter(p=>p.type.startsWith('v28')).map(p=>p.type),['v28Bed','v28Stash'],'native bed and chest');
  const hall=P.layout(P.INTERIORS.find(d=>d.id==='arcade')).points.filter(p=>p.type==='places79Cabinet');assert.equal(hall.length,28);assert.equal(new Set(hall.map(p=>p.arcadeId)).size,28);
  for(const [i,a] of hall.entries()){assert(AR.get(a.arcadeId)?.playable,a.arcadeId);for(const b of hall.slice(i+1))assert(Math.hypot(a.x-b.x,a.z-b.z)>=1.8,`${a.key} / ${b.key}`);}
});

test('services: heal, drink once per game day, debt instalment — refusals keep everything unchanged',()=>{
  const C=P.CONFIG;
  assert.deepEqual(P.healPlan(40,100,C.healPrice),{ok:true,price:C.healPrice,health:100});
  assert.equal(P.healPlan(100,100,999).ok,false);assert.equal(P.healPlan(99.8,100,999).reason,P.T.healFull);
  assert.match(P.healPlan(40,100,C.healPrice-1).reason,/Crédits insuffisants/);
  const d=P.drinkPlan(P.fresh(),3,50,10);assert.equal(d.ok,true);assert.equal(d.price,C.drinkPrice);assert.equal(d.tension,10-C.drinkTension);assert.equal(d.rec.bar.day,3);
  assert.equal(P.drinkPlan(d.rec,3,50,10).reason,P.T.drinkAgain);assert.equal(P.drinkPlan(d.rec,4,50,2).tension,0,'tension floor');
  assert.equal(P.drinkPlan(P.fresh(),3,C.drinkPrice-1,10).ok,false);
  assert.deepEqual(P.debtPlan(28,C.debtPrice),{ok:true,price:C.debtPrice,debt:28-C.debtCut});
  assert.equal(P.debtPlan(2,500).debt,0);assert.equal(P.debtPlan(0,500).reason,P.T.debtNone);assert.equal(P.debtPlan(28,C.debtPrice-1).ok,false);
});

test('rumours: deterministic per day, bounded, drawn only from what is still open',()=>{
  const pool=[{id:'op:O01'},{id:'op:O02'},{id:'char:P01'},{id:'char:P02'},{id:'char:P03'}];
  const a=P.rumoursFor(4,pool),b=P.rumoursFor(4,pool.slice().reverse());
  assert.equal(a.length,P.CONFIG.rumoursPerDay);assert.deepEqual(a,b);
  assert.notDeepEqual(new Set([1,2,3,4,5,6,7,8].map(d=>P.rumoursFor(d,pool).map(x=>x.id).join())).size,1,'changes with the day');
  assert.deepEqual(P.rumoursFor(4,[]),[]);assert.equal(P.rumoursFor(4,pool.slice(0,1)).length,1);
});

const FACTS=()=>({1:{done:8,total:8,locked:false,desk:'station-exterior'},
  2:{done:3,total:9,locked:false,desk:'station-exterior',active:{title:'Le prix du désir',step:'Tour des Courtiers Gris',zone:'v32-red-velours'}},
  3:{done:0,total:5,locked:false,desk:'station-exterior',next:{title:'L’asphalte fantôme'}},
  4:{done:0,total:1,locked:true,desk:'station-exterior'},5:{done:0,total:8},6:{done:10,total:10}});

test('acts: six entry points on canon landmarks; the current act is the first unfinished one; targets follow the owners',()=>{
  assert.deepEqual(P.ACTS.map(a=>a.n),[1,2,3,4,5,6]);
  for(const a of P.ACTS){const lm=L.LANDMARKS.find(l=>l.id===a.landmark);assert(lm,a.landmark);assert.equal(lm.cell,a.cell);assert.equal(lm.name,a.place);assert(P.T.acts[a.n].title&&P.T.acts[a.n].step);}
  assert.equal(new Set(P.ACTS.map(a=>a.landmark)).size,6);
  assert.deepEqual(P.ACTS.filter(a=>a.mode==='dive').map(a=>a.n),[1,2,3,4],'acts whose sequence lives in the cyberspace');
  const f=FACTS();
  assert.equal(P.currentAct(f),2);assert.equal(P.currentAct({}),null);
  assert.equal(P.currentAct({...f,2:{done:9,total:9}}),3);
  assert.equal(P.currentAct(Object.fromEntries([1,2,3,4,5,6].map(n=>[n,{done:1,total:1}]))),null);
  assert.equal(P.currentAct({1:{done:0,total:0},2:{done:0,total:9}}),2,'an act without data is skipped, not blocking');
  assert.deepEqual(plain(P.actStatus(2,f)),{n:2,done:3,total:9,complete:false,locked:false,active:f[2].active,next:null,desk:'station-exterior'});
  assert.equal(P.actStatus(1,{1:{done:12,total:8}}).done,8);
  assert.equal(P.actTarget(2,f),'v32-red-velours','active step first');assert.equal(P.actTarget(3,f),'station-exterior','else the act desk');
  assert.equal(P.actTarget(5,f),null);assert.equal(P.actTarget(6,f),null);assert.equal(P.actTarget(9,f),null);
  const l2=P.actLines(2,f,'Zone rouge de Velours');
  assert.equal(l2[0],P.T.acts[2].step);assert.match(l2[1],/Refuge des Noms \(cellule V52-MC-E04-N05\)/);assert.match(l2.join('|'),/Avancement : 3\/9/);
  assert.match(l2.join('|'),/En cours : Le prix du désir — Tour des Courtiers Gris/);assert.match(l2.at(-1),/cyberespace de Néo-Massilia : Zone rouge de Velours/);
  assert.match(P.actLines(4,f).join('|'),/Pas encore ouvert : les opérations de l’Acte III/);
  assert.match(P.actLines(3,f).join('|'),/Prochaine séquence : L’asphalte fantôme/);
  assert(P.actLines(1,f).includes(P.T.actDone));assert.equal(P.actLines(6,f).at(-1),P.T.actReal);
});

test('guided hour: six steps in order, each on its own observed action, one step per tick, never restarted',()=>{
  assert.deepEqual(plain(P.GUIDE_STEPS),['move','buy','deck','hack','talk','codex']);
  let r=P.guideStart(P.fresh());assert.deepEqual(r.guide,{status:'active',step:0});
  const all={moved:999,bought:true,deck:true,hacked:true,talked:true,codex:true};
  // Wrong or insufficient facts never advance.
  assert.equal(P.guideAdvance(r,{moved:P.CONFIG.moveMeters-.1,bought:true,deck:true,hacked:true,talked:true,codex:true}).advanced,null);
  const order=[];
  for(let i=0;i<6;i++){
    const key=P.GUIDE_STEPS[i],only={moved:0,bought:false,deck:false,hacked:false,talked:false,codex:false};
    for(const other of P.GUIDE_STEPS)if(other!==key){const f={...only};if(other==='move')f.moved=999;else f[{buy:'bought',deck:'deck',hack:'hacked',talk:'talked',codex:'codex'}[other]]=true;
      assert.equal(P.guideAdvance(r,f).advanced,null,`${key} is not validated by ${other}`);}
    const out=P.guideAdvance(r,all);assert.equal(out.advanced,key);assert.equal(out.done,i===5);order.push(out.advanced);r=out.rec;
  }
  assert.deepEqual(order,plain(P.GUIDE_STEPS));assert.deepEqual(r.guide,{status:'done',step:0});
  assert.equal(P.guideAdvance(r,all).advanced,null);assert.deepEqual(P.guideStart(r).guide,{status:'done',step:0},'finished: never shown again');
  const skipped=P.guideSkip(P.guideStart(P.fresh()));assert.deepEqual(skipped.guide,{status:'skipped',step:0});
  assert.deepEqual(P.guideStart(skipped).guide,{status:'skipped',step:0},'skipped: never shown again');assert.equal(P.guideAdvance(skipped,all).advanced,null);
  assert.deepEqual(P.guideSkip(r).guide,{status:'done',step:0});
  assert.deepEqual(P.normalize(plain(skipped)).guide,{status:'skipped',step:0},'survives the save');
});

test('tracked objective: guide first, then a running act dive, then the current act entry point',()=>{
  const f=FACTS(),real={real:true,cell:'V52-MC-33',facts:f,entry:null};
  let r=P.guideStart(P.fresh());
  assert.match(P.objectiveText(r,{...real,moved:5}),/^PRISE EN MAIN 1\/6 · Marchez dans la rue .* encore 20 m · menu pause : passer$/);
  r.guide.step=1;assert.match(P.objectiveText(r,{...real,counter:{name:'Le Zinc du Lacydon',cell:'V52-MC-33',d:14}}),/PRISE EN MAIN 2\/6 · Achetez .* Le Zinc du Lacydon, porte à 14 m/);
  assert.match(P.objectiveText(r,real),/par exemple Le Zinc du Lacydon \(cellule V52-MC-33\)/);
  r.guide.step=4;assert.match(P.objectiveText(r,{...real,person:{name:'Maëlle Darse',cell:'V52-MC-42',d:null}}),/Parlez à un personnage de la ville — par exemple Maëlle Darse \(cellule V52-MC-42\)/);
  r.guide.step=5;assert.match(P.objectiveText(r,real),/6\/6 · Ouvrez le Codex/);
  r=P.guideSkip(r);
  assert.equal(P.objectiveText(r,real),'ACTE II · Les zones rouges — point d’entrée : Refuge des Noms (V52-MC-E04-N05)');
  assert.equal(P.objectiveText(r,{...real,cell:'V52-MC-E04-N05',entry:{d:17.6}}),'ACTE II · Les zones rouges — point d’entrée à 18 m (touche E)');
  assert.equal(P.objectiveText(r,{real:false,facts:f}),'','nothing in the cyberspace without a dive');
  r.dive={act:2,cell:'V52-MC-E04-N05',x:0,z:0,yaw:0};
  assert.match(P.objectiveText(r,{real:false,facts:f}),/^ACTE II · séquence dans le cyberespace — retour : menu pause › « Revenir à Marseille réelle »$/);
  assert.equal(P.objectiveText(P.fresh(),{...real,facts:{}}),'','no act data, no objective');
});

test('canon section is valid for the bible owner and the runtime keeps native owners',()=>{
  const sec=P.canonSection();assert.match(sec.id,/^[a-z-]+$/);
  assert(sec.entries.length>=4&&sec.entries.every(e=>e.title&&e.text&&['jeu','proposition'].includes(e.status)));
  assert.doesNotMatch(SRC,/localStorage|sessionStorage|setItem\(|Math\.random/);
  assert.match(SRC,/const FLAG='places79'/);
  // Visible strings live in the T table: no French sentence is announced from a literal outside it.
  const body=SRC.slice(SRC.indexOf('/* ================= navigateur ================= */'));
  assert.doesNotMatch(body,/say\('[^']/);assert.doesNotMatch(body,/say\(`/);
  // Story state is read, never written: no assignment into campaign25 or the v45 operations.
  assert.doesNotMatch(SRC,/campaign25\s*[.\[][^=;]*=[^=]|operations\[[^\]]+\]\s*=[^=]|completed\.push/);
});

test('a new continuity is one without any trace of activity; a played save is never guided',()=>{
  const fresh=()=>({statistics:{zones:['station-exterior','geo:V52-MC-33'],shots:0,activities:0},dialogueLog:[],contracts:{},contractReceipts:[],city:{day:1},campaign25:{completed:[]}});
  assert.equal(P.isNewContinuity(fresh()),true);assert.equal(P.isNewContinuity({}),true);assert.equal(P.isNewContinuity(null),false);
  for(const change of [s=>s.statistics.zones.push('a','b'),s=>s.dialogueLog.push({speaker:'x'}),s=>{s.contracts['port-care']={status:'active'};},
    s=>s.contractReceipts.push('x'),s=>{s.statistics.shots=3;},s=>{s.statistics.activities=1;},s=>{s.city.day=2;},s=>s.campaign25.completed.push('debt-tower')]){
    const s=fresh();change(s);assert.equal(P.isNewContinuity(s),false,String(change));}
});

test('guide hack step: names the nearest hackable panel, or says the cell has none', () => {
  const r=P.fresh();r.guide={status:'active',step:3};
  assert.match(P.guideText(r,{ad:{d:12,name:'Publicité — Bail d\'éveil'}}),/^PRISE EN MAIN 4\/6 · Piratez une première publicité — Publicité — Bail d'éveil à 12 m/);
  assert.match(P.guideText(r,{ad:null}),/aucun panneau piratable dans cette cellule : il y en a au Passage Hikari \(cellule V52-MC-55\)/);
  assert(require('../../src/v79/hikari-runtime.js').CELLS.includes(P.CONFIG.adHint.cell),'the hint names a cell whose ads have counter-ads');
});

test('illustrations: interior of each door, staff portraits, act entry points on lieu-<landmark>',()=>{
  assert.deepEqual(P.INTERIORS.map(P.interiorArt),['interieur-clinique','interieur-bar','interieur-atelier','interieur-appartement','interieur-arcade','interieur-bureau','interieur-capture']);
  assert.deepEqual(Object.keys(P.STAFF_ART).sort(),Object.keys(P.T.staff).sort(),'one portrait per staff member');
  assert.deepEqual(Object.values(P.STAFF_ART),['portrait-salome-craie','portrait-tonin','portrait-mado-ferrand','portrait-yuki-morel','portrait-greffiere-lenoir','portrait-emi-castellan']);
  for(const a of P.ACTS){assert.equal(P.actArt(a),'lieu-'+a.landmark);assert.equal(L.LANDMARKS.find(l=>l.id===a.landmark).art,P.actArt(a));}
  // A missing picture removes its <img> instead of breaking the dialogue or the Codex.
  assert.match(SRC,/img\.onerror=\(\)=>img\.remove\(\)/);assert.match(SRC,/interiorArt\(d\)\}\.webp" onerror="this\.remove\(\)"/);
});

test('capture floor: every prize machine stands in the hall, opens a real cabinet, gacha columns preset their series',()=>{
  const def=P.INTERIORS.find(d=>d.id==='capture'),l=P.layout(def,99),cabs=l.points.filter(p=>p.type==='places79Cabinet');
  assert.equal(cabs.length,23);
  for(const p of cabs)assert(AR.get(p.arcadeId)?.playable,p.arcadeId);
  // Toutes les machines maison, et toutes les machines à lots de la bible sauf l'atelier d'assemblage.
  const ids=new Set(cabs.map(p=>p.arcadeId));
  assert.deepEqual(AR.CATALOG.filter(e=>/^(PR|GC)/.test(e.code)&&!ids.has(e.id)).map(e=>e.code),['PR12']);
  const g=cabs.filter(p=>p.options);assert.deepEqual(g.map(p=>p.options.serie),GA.SERIES.map(s=>s.id));
  assert.deepEqual(GA.SERIES.map(s=>P.GACHA_NAMES[s.id]),GA.SERIES.map(s=>s.name),'same names on the wall and in the game');
  for(const [i,a] of cabs.entries())for(const b of cabs.slice(i+1))assert(Math.hypot(a.x-b.x,a.z-b.z)>=1.8,`${a.key} / ${b.key}`);
  assert.deepEqual(AR.presetOptions(GA.MODULES['gacha-wall'].options(),{serie:'chats'}),{serie:'chats'});
  assert.deepEqual(AR.presetOptions(GA.MODULES['gacha-wall'].options(),{serie:'inconnue'}),{serie:'santons'});
  assert.equal(l.balls.length-P.layout(def,0).balls.length,48,'the shelf shows at most 24 prizes');
});
