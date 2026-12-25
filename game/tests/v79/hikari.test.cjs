'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const H=require('../../src/v79/hikari-runtime.js');
const L=require('../../src/v79/landmarks-runtime.js');
const B=require('../../src/v79/billboards-runtime.js');
const BI=require('../../src/v79/bible-runtime.js');
const F=require('../../src/v79/factions-runtime.js');
const GAME=path.resolve(__dirname,'../..');
const ART=path.join(GAME,'art/illustrations');
const manifest=JSON.parse(fs.readFileSync(path.join(ART,'manifest.json'),'utf8'));
const hasArt=id=>!!(manifest[id]&&fs.existsSync(path.join(ART,manifest[id].file)));

test('16 bible places H01–H16 on distinct real buildings of the four Cours Julien cells',()=>{
  assert.equal(H.PLACES.length,16);
  assert.deepEqual(H.PLACES.map(p=>p.code),Array.from({length:16},(_,i)=>'H'+String(i+1).padStart(2,'0')));
  assert.equal(H.SIGNS.length,24);
  assert.equal(new Set(H.SIGNS.map(p=>p.target)).size,24);
  assert.equal(new Set(H.SIGNS.map(p=>p.id)).size,24);
  for(const p of H.SIGNS){
    assert.match(p.target,/^osm\/(way|relation)\/\d+$/,p.id);
    assert(H.CELLS.includes(p.cell),p.id);
    assert(p.name&&p.jp&&/[぀-ヿ一-鿿]/.test(p.jp),p.id+' bilingual sign');
    assert.match(p.realName,/OSM/,p.id);
    assert(p.lore.length>60,p.id);
  }
});

test('cafés: the 28 bible codes (CF01–16, MF01–12) are deduplicated into 16 venues',()=>{
  const codes=H.CAFES.flatMap(c=>c.codes.filter(x=>/^(CF|MF)\d\d$/.test(x)));
  const want=[...Array.from({length:16},(_,i)=>'CF'+String(i+1).padStart(2,'0')),...Array.from({length:12},(_,i)=>'MF'+String(i+1).padStart(2,'0'))];
  assert.equal(new Set(codes).size,codes.length,'each code in one venue');
  assert.deepEqual([...codes].sort(),want.sort());
  assert.equal(H.CAFES.length,16);
  for(const c of H.CAFES){
    assert(c.staff.length===2&&c.menu.length>=2&&c.activity,c.id);
    assert(c.sign||H.placeOfCafe(c.id),c.id+' has its own sign or a host place');
  }
});

test('quests: the 32 bible ids map to 20 deduplicated v20 contracts with one giver and real steps',()=>{
  const ids=H.QUESTS.flatMap(q=>q.codes);
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual([...ids].sort(),[...H.BIBLE_QUEST_IDS].sort());
  assert.equal(H.BIBLE_QUEST_IDS.length,32);
  const places=new Set(H.SIGNS.map(p=>p.id));
  for(const q of H.QUESTS){
    const c=H.contractDef(q);
    assert.match(c.id,/^hikari-/);
    assert.equal(c.district,'station');
    assert.equal(c.steps.length,q.steps.length);
    for(const s of c.steps)assert.match(s,/^geo:V52-MC-/);
    assert(c.reward>0&&c.deskZone.startsWith('geo:'),q.id);
    for(const s of q.steps){
      assert(places.has(s.place),q.id+' '+s.place);
      // A step never depends on money alone: a free option or a duplicate (free daily capsules).
      assert(s.options.some(o=>o.kind==='ok'||o.kind==='dupe'),q.id+' step without a free path');
      assert.equal(new Set(s.options.map(o=>o.id)).size,s.options.length);
    }
    assert(q.steps.some(s=>s.options.length>=2),q.id+' offers an alternative');
  }
});

test('mission sheets are valid for the bible validator',()=>{
  for(const q of H.QUESTS){const r=BI.missionSheet(H.sheetSpec(q));assert.equal(r.ok,true,q.id+': '+(r.errors||[]).join(' | '));}
});

test('canon section is accepted by addCanonSection and states the place gap',()=>{
  const sec=H.canonSection();
  assert.equal(BI.addCanonSection(sec),'hikari');
  assert(sec.entries.some(e=>e.status==='jeu')&&sec.entries.some(e=>e.status==='proposition'));
  assert.match(JSON.stringify(sec),/Joliette/);
  assert.match(JSON.stringify(sec),/Cours Julien/);
});

test('landmarks owner accepts the 24 signs (landmarks and sign-only)',()=>{
  const fac=Object.fromEntries(H.BRANCHES.map(b=>[b.key,{faction:'KŌSA · '+b.name,accent:b.accent,contact:b.contact,portrait:'portrait-camille-ishikawa'}]));
  const added=L.register(H.SIGNS.map(p=>({id:'hikari-'+p.id,district:p.branch,name:p.name,jp:p.jp,style:p.style||'civic',art:p.art,
    target:p.target,realName:p.realName,cell:p.cell,zone:'station-exterior',dive:false,signOnly:p.kind!=='landmark',lore:p.lore})),fac);
  assert.equal(added.length,24);
});

test('billboards pool: valid, at most 5 images per cell, satirical ads carry their counter-ad',()=>{
  assert.deepEqual(B.registerPool('hikari',H.POOL.slice()),H.POOL.map(p=>p.image));
  for(const c of H.CELLS){
    assert(H.CELL_IMAGES[c].length<=B.POOL_IMAGES,c);
    for(const img of H.CELL_IMAGES[c])assert(H.POOL.some(p=>p.image===img),img);
  }
  const sat=H.POOL.filter(p=>p.counter);
  assert.deepEqual(sat.map(p=>p.image).sort(),['pub-convention-securisee','pub-licence-avatar']);
  assert.deepEqual(sat.map(p=>p.counter).sort(),['contrepub-convention-securisee','contrepub-licence-avatar']);
});

test('counter-ads: KŌSA +1 and SÔMA or Directoire −1, nothing for other ads',()=>{
  assert.deepEqual(H.counterEffects('pub-licence-avatar').deltas,[{district:'kosa',delta:1},{district:'couronne',delta:-1}]);
  assert.deepEqual(H.counterEffects('pub-convention-securisee').deltas,[{district:'kosa',delta:1},{district:'corniche',delta:-1}]);
  assert.equal(H.counterEffects('pub-circuit-16'),null);
  assert.equal(F.allFactions.kosa,'KŌSA');
});

test('normalize: old saves and garbage give the explicit default record',()=>{
  const d=H.fresh();
  for(const raw of [undefined,null,42,[],{},{v:2},{v:1,quests:'x'}])assert.deepEqual(H.normalize(raw),{...d,...(raw&&raw.v===1?{}:{})});
  const r=H.normalize({v:1,quests:{'hikari-derniere-borne':{choices:{0:'artisan',1:'nope'}},'zzz':{}},items:{'nope':3},
    arcade:{rewarded:['x','x']},cosmetics:['nope']});
  assert.deepEqual(Object.keys(r.quests),['hikari-derniere-borne']);
  assert.deepEqual(r.quests['hikari-derniere-borne'].choices,{0:'artisan'});
  assert.deepEqual(r.items,{});
  assert.deepEqual(r.cosmetics,[]);
});

test('capsules: one free capsule per game day, content shown before taking it, no sale',()=>{
  let r=H.fresh();
  const s=H.SERIES.find(x=>x.capsule);
  const o=H.capsuleOffer(r,3,s.id);assert.equal(o.ok,true);
  assert.deepEqual(H.capsuleOffer(r,3,s.id),o,'deterministic');
  const t=H.takeCapsule(r,3,o.item);assert.equal(t.ok,true);r=t.rec;
  assert.equal(r.items[o.item],1);
  assert.equal(H.takeCapsule(r,3,s.items[0].id).ok,false);
  assert.equal(H.capsuleOffer(r,3,s.id).ok,false);
  assert.equal(H.takeCapsule(r,4,s.items[1].id).ok,true,'direct choice the next day');
  assert.equal(H.capsuleOffer(r,4,H.SERIES.find(x=>!x.capsule).id).ok,false,'cards are not in capsules');
  assert.doesNotMatch(fs.readFileSync(path.join(GAME,'src/v79/hikari-runtime.js'),'utf8'),/Math\.random/);
});

test('swap: two duplicates of a series for one chosen missing item of the same series',()=>{
  const s=H.SERIES.find(x=>x.capsule),[a,b]=s.items;
  let r=H.grantItem(H.fresh(),a.id,2);
  assert.equal(H.swap(r,a.id,b.id).ok,false,'only one duplicate');
  r=H.grantItem(r,a.id,1);
  const other=H.SERIES.find(x=>x.id!==s.id).items[0];
  assert.equal(H.swap(r,a.id,other.id).ok,false,'same series only');
  const x=H.swap(r,a.id,b.id);assert.equal(x.ok,true);
  assert.equal(x.rec.items[a.id],1);assert.equal(x.rec.items[b.id],1);
  assert.equal(H.swap(x.rec,a.id,b.id).ok,false);
  assert.equal(H.seriesProgress(x.rec,s.id).owned,2);
});

test('rest is capped per café and per day',()=>{
  let r=H.fresh();const ids=H.CAFES.map(c=>c.id);
  const a=H.restPlan(r,1,ids[0]);assert.equal(a.ok,true);r=a.rec;
  assert.equal(H.restPlan(r,1,ids[0]).ok,false);
  for(let i=1;i<H.CONFIG.restPerDay;i++){const x=H.restPlan(r,1,ids[i]);assert.equal(x.ok,true);r=x.rec;}
  assert.equal(H.restPlan(r,1,ids[9]).ok,false);
  assert.equal(H.restPlan(r,2,ids[0]).ok,true);
});

test('events: announced windows, midnight crossing, options refused outside with the timetable',()=>{
  const nuit=H.EVENTS.find(e=>e.id==='nuit-des-bornes');
  assert.equal(H.inWindow(nuit,23),true);assert.equal(H.inWindow(nuit,1),true);assert.equal(H.inWindow(nuit,12),false);
  for(const e of H.EVENTS)assert(e.alt,e.id+' has an alternative when missed');
  assert.equal(H.optionRefusal({kind:'event',event:'nuit-des-bornes'},{time:12}).startsWith('Hors horaire'),true);
  assert.equal(H.optionRefusal({kind:'pay',cost:50},{credits:10}).length>0,true);
  assert.equal(H.optionRefusal({kind:'pay',cost:50},{credits:60}),'');
  assert.equal(H.optionRefusal({kind:'dupe'},{dupes:0}).length>0,true);
  assert.equal(H.optionRefusal({kind:'energy',cost:20},{energy:30}),'');
  assert.equal(H.optionRefusal({kind:'ok'},{}),'');
});

test('final quest gate counts other finished Hikari contracts',()=>{
  const q=H.QUESTS.find(x=>x.gate);assert(q);
  assert.notEqual(H.questGate(null,{},q),'');
  const done=Object.fromEntries(H.QUESTS.filter(x=>x.id!==q.id).slice(0,q.gate).map(x=>[x.id,{status:'done'}]));
  assert.equal(H.questGate(null,done,q),'');
});

test('photo consent can be refused; staff changes between day and evening',()=>{
  const c=H.CAFES[0];
  const answers=Array.from({length:12},(_,i)=>H.photoConsent(c.id,i));
  assert(answers.includes(false)&&answers.includes(true));
  assert.notEqual(H.staffOnDuty(c,10),H.staffOnDuty(c,20));
});

test('8 adult NPCs with portraits and three arc lines',()=>{
  assert.equal(H.NPCS.length,8);
  for(const n of H.NPCS){assert(n.age>=18,n.id);assert.equal(n.lines.length,3);assert(hasArt(n.portrait),n.portrait);}
});

test('art: every image referenced by the runtime exists (missing ones are listed)',()=>{
  const ids=new Set([H.KOSA.logo,H.KOSA.poster,...H.BRANCHES.map(b=>b.logo),...H.SIGNS.map(p=>p.art),
    ...H.POOL.flatMap(p=>[p.image,p.counter]),...H.EVENTS.map(e=>e.art),...H.LOOKS.map(l=>l.art),...H.LOCAL_LOOKS.map(l=>l.art),
    'chargement-hikari'].filter(Boolean));
  const missing=[...ids].filter(id=>!hasArt(id));
  assert.deepEqual(missing,[]);
});

test('overlay declaration: one entry per sign, source data untouched',()=>{
  const o=H.overlayEntries();assert.equal(o.length,24);
  for(const e of o){assert.match(e.anchor,/^osm\//);assert.match(e.collision,/inchangée/);assert.match(e.navigation,/inchangée/);}
  const src=fs.readFileSync(path.join(GAME,'src/v79/hikari-runtime.js'),'utf8');
  assert.doesNotMatch(src,/localStorage|sessionStorage|colliders\.push|featureCollection\.features\.push/);
});

test('every cabinet of the catalog can be chosen in the dialogue of a sign of the quarter, aisles included',async()=>{
  const A=require('../../src/v79/arcade-runtime.js'),shown=[];
  const saved={d:globalThis.showDialogue,a:globalThis.__SOMA_ARCADE79__,doc:globalThis.document};
  globalThis.document??={getElementById:()=>null};
  globalThis.showDialogue=(title,lines,choices)=>shown.push(choices);
  globalThis.__SOMA_ARCADE79__={catalog:()=>A.CATALOG.slice(),open:()=>true,PLAYABLE:A.PLAYABLE,get:A.get};
  const tick=()=>new Promise(r=>setTimeout(r,10)),reached=new Set();
  try{
    for(const p of H.SIGNS){
      shown.length=0;H.bornes(p.id);await tick();
      const first=shown[0].slice(),queue=first.filter(c=>/ · \d+ bornes$/.test(c.label));let pages=[first];
      for(const c of queue){shown.length=0;c.action();await tick();pages.push(shown[0].slice());assert(shown[0].some(x=>x.label==='Retour aux rayons'));}
      for(const page of pages){assert(page.length<=16,p.id+' '+page.length);
        for(const c of page){const e=A.CATALOG.find(e=>c.tone==='borne'&&c.label.startsWith(`${e.title}${e.jp?' · '+e.jp:''} — `));if(e)reached.add(e.code);}}
    }
  }finally{globalThis.showDialogue=saved.d;globalThis.__SOMA_ARCADE79__=saved.a;if(!saved.doc)delete globalThis.document;}
  assert.deepEqual(A.CATALOG.map(e=>e.code).filter(c=>!reached.has(c)),[]);
});
