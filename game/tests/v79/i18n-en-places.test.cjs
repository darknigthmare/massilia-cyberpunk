'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const SRC=path.join(__dirname,'../../src/v79');
const TOOLS=path.join(__dirname,'../../tools');
const FILE=path.join(SRC,'i18n-en-places.js');
const SOURCE=fs.readFileSync(FILE,'utf8');
const I=require(path.join(SRC,'i18n-runtime.js'));
const O=require(path.join(SRC,'operations-runtime.js'));
const P=require(path.join(SRC,'people-runtime.js'));
const A=require(path.join(SRC,'arsenal-runtime.js'));
const W=require(path.join(SRC,'workshop-runtime.js'));
const PL=require(path.join(SRC,'places-runtime.js'));
const A4=require(path.join(SRC,'act4-runtime.js'));
const AR=require(path.join(SRC,'arcade-runtime.js'));
const LM=require(path.join(SRC,'landmarks-runtime.js'));

/* The dictionaries are browser scripts: they run here in the order of the build, this one last, against a root
 * that holds the socle and, as in the game, the runtimes whose tables the composed lines are built from. */
const OTHERS=['core','hikari','catalogue','world','wave','scenes'],ORDER=[...OTHERS,'places'];
const reg={};let current='';
const spy={...I,register:(lang,dict,rules)=>{const r=reg[current]??={lang,dict:{},rules:[],calls:0};r.calls++;
  Object.assign(r.dict,dict);r.rules.push(...(rules||[]));return I.register(lang,dict,rules);}};
Object.assign(globalThis,{__SOMA_I18N79__:spy,__SOMA_OPERATIONS79__:O,__SOMA_PEOPLE79__:P,__SOMA_ARSENAL79__:A,__SOMA_WORKSHOP79__:W,
  __SOMA_ACT4_79__:{definition:A4.OPERATION},
  // world table of the game, reduced to what the dictionary reads: cyberspace zones (dive targets), one real cell, one interior
  WORLD:{zones:{'station-exterior':{title:'Station Zéro'},'port-exterior':{title:'Vieux-Port Vertical'},'geo:V52-MC-14':{title:'Cellule 14',v52District:'station'},
    'places79:bar':{title:'Le Zinc du Lacydon',places79:'bar'}}}});
const counts={},before={};
const T=PL.T,ROMAN=['','I','II','III','IV','V','VI'];
for(const d of ORDER){current=d;const b=I.status();
  if(d==='places')for(const s of ['Sortir','Bureau','Comptoir','terminée','passée','Intérieurs','Acte IV','ACTE I',T.acts[1].title,T.guideButton])before[s]=I.translate(s,'en');
  require(path.join(SRC,`i18n-en-${d}.js`));const a=I.status();
  counts[d]={entries:a.entries-b.entries,patterns:a.patterns-b.patterns};}
const en=s=>I.translate(s,'en');

/* Names of the fiction and real places of Marseille keep their French form inside the English text: they are
 * removed before looking for leftover French function words. */
const STAFF=Object.values(T.staff).map(s=>s[0]);
const KEPT=[...new Set([
  ...P.CHARS.flatMap(c=>[c.name,c.where,en(c.where)]),...Object.values(O.PLACES).flatMap(p=>[p.name,en(p.name)]),
  ...PL.ACTS.map(a=>a.place),...LM.LANDMARKS.flatMap(l=>[l.name,l.realName]),...STAFF,
  'Le Zinc du Lacydon','Clinique des Craies','Vieux-Port Vertical','Chirurgiens de Craie','Chambre Civique','Passage Hikari','Cellule NULL','Néo-Massilia','Station Zéro',
  'Tambours du Mistral','Pub du Lacydon','Cœur du Protocole','Passerelles du Directoire','Rue de la République'])].filter(Boolean).sort((a,b)=>b.length-a.length);
const FRENCH=/[«»]| [:;!?](?= |$)|(?:^|[\s(“‘])(?:le|la|les|des|du|une|est|et|au|aux|pour|avec|sur|dans|ou|vous|votre|qui|que|je|tu|il|elle|ne|pas)(?=[\s,.)]|$)/i;
function leftover(text){let t=text;for(const k of KEPT)t=t.split(k).join('§');const m=FRENCH.exec(t);return m?m[0]:'';}
const ALL=[]; // every French sample of this file, for the « French stays French » test
/* [where, French text] pairs: each must change and leave no French function word behind. */
function covered(samples,where){
  const same=[],french=[];
  for(const [at,fr] of samples){ALL.push(fr);const out=en(fr);if(out===fr)same.push(`${at}: ${fr}`);else{const w=leftover(out);if(w)french.push(`${at}: ${fr} => ${out} [${w.trim()}]`);}}
  assert.deepEqual(same,[],`${where} : chaînes sans traduction`);
  assert.deepEqual(french,[],`${where} : français restant`);
  if(process.env.I18N_DUMP)for(const [at,fr] of samples)console.log(`${where} ${at}\n   FR ${fr}\n   EN ${en(fr)}`);
}
/* Walks the T table. Strings are samples as they are; a function needs an explicit list of real calls in `calls`
 * (so a new template cannot be added to the runtime without a translation); `skip` lists the leaves that are only
 * shown inside a composed line (covered by that line), are names, or are spelled the same in English. */
function table(TT,calls,skip){
  const out=[],missing=[],unused=new Set([...Object.keys(calls),...skip]);
  (function walk(o,p){
    if(typeof o==='string'||typeof o==='function'){
      unused.delete(p);if(skip.includes(p))return;
      if(typeof o==='string')out.push([p,o]);
      else if(!calls[p])missing.push(p);
      else calls[p].forEach((args,i)=>out.push([`${p}#${i}`,o(...args)]));
    }else if(Array.isArray(o))o.forEach((x,i)=>walk(x,`${p}[${i}]`));
    else if(o&&typeof o==='object')for(const [k,v] of Object.entries(o))walk(v,p?`${p}.${k}`:k);
  })(TT,'');
  assert.deepEqual(missing,[],'modèles de T sans exemple');
  assert.deepEqual([...unused],[],'exemples ou exclusions sans entrée dans T');
  return out;
}
const BAR=PL.INTERIORS.find(d=>d.id==='bar'),CLINIC=PL.INTERIORS.find(d=>d.id==='clinique');
const timed=PL.INTERIORS.filter(d=>d.hours);

test('the module registers entries and compilable, anchored patterns',()=>{
  const w=reg.places;
  assert.equal(w.lang,'en');assert.equal(w.calls,2,'fixed strings, then composed lines');
  const keys=Object.keys(w.dict);
  assert.ok(keys.length>250,`entries: ${keys.length}`);
  assert.ok(w.rules.length>100,`patterns: ${w.rules.length}`);
  for(const [k,v] of Object.entries(w.dict)){assert.equal(typeof v,'string');assert.ok(v,'empty value for '+k);assert.notEqual(k,v,'key equals value: '+k);}
  for(const [re,out] of w.rules){
    assert.equal(typeof re,'string');assert.equal(typeof out,'string');
    assert.ok(re.startsWith('^')&&re.endsWith('$'),'unanchored pattern '+re);
    assert.doesNotThrow(()=>new RegExp(re),re);
    assert.ok(!/\(\.\+\)|\(\.\*\)|\(\.\*\?\)|\(\.\+\?\)/.test(re),'catch-all in '+re);
  }
  assert.equal(counts.places.entries,keys.length,'every entry is new in the shared runtime');
  assert.equal(counts.places.patterns,w.rules.length);
  if(process.env.I18N_DUMP)console.log('counts',JSON.stringify(counts),I.status());
});

test('build anchors and the script terminator never appear in the dictionary',()=>{
  const anchors=[];
  for(const tool of ['v79_places','v79_world','v79_combat','v79_garage','v79_bonds','v79_i18n']){
    const py=fs.readFileSync(path.join(TOOLS,tool+'.py'),'utf8');let found=0;
    for(const block of py.matchAll(/^(?:[A-Z_]*ANCHORS|PRESENT) = (?:[A-Z_]+ \+ )?\(([\s\S]*?)^\)/gm))
      for(const lit of block[1].matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g)){anchors.push((lit[1]??lit[2]).replace(/\\(['"\\])/g,'$1'));found++;}
    if(tool!=='v79_i18n')assert.ok(found>=5,`${tool}: ${found} anchors read`);
  }
  assert.ok(anchors.includes('function buildZone(zone){')&&anchors.includes('v51ParentCellId')&&anchors.includes('function integrateVehicle('));
  for(const bad of [...anchors,'</script','function interact(','function nearest(','function announce(','function integrateVehicle(','id="pause"',
    'global.__SOMA_V53_CORE__=api','const V29_DATA='])assert.ok(!SOURCE.toLowerCase().includes(bad.toLowerCase()),bad);
  assert.ok(SOURCE.startsWith('/* SOMA v79 i18n — English dictionary:'));
});

test('no key or pattern of this dictionary is registered by another dictionary',()=>{
  const clash=[];
  for(const d of OTHERS){
    for(const k of Object.keys(reg.places.dict))if(k in reg[d].dict)clash.push(`${d}: ${k} => ${reg[d].dict[k]} / ${reg.places.dict[k]}`);
    const theirs=new Set(reg[d].rules.map(r=>String(r[0] instanceof RegExp?r[0].source:r[0])));
    for(const [re] of reg.places.rules)if(theirs.has(re))clash.push(`${d}: pattern ${re}`);
  }
  assert.deepEqual(clash,[]);
  // the short words this dictionary adds were shown in French before it, and names owned elsewhere keep their English
  for(const [fr,was] of Object.entries(before))assert.equal(was,fr,`already translated before this dictionary: ${fr}`);
  assert.equal(en('ACTE IV'),'ACT IV');assert.ok(!('ACTE IV' in reg.places.dict));
  assert.equal(en('Le bail du réel'),'The Lease on the Real');assert.ok(!('Le bail du réel' in reg.places.dict));
  assert.equal(en('Fermer'),'Close');assert.ok(!('Fermer' in reg.places.dict));
  assert.ok(!('Entrer' in reg.places.dict)&&!('Clinique' in reg.places.dict)&&!('Atelier' in reg.places.dict)&&!('en cours' in reg.places.dict));
  for(const k of [T.refusalBusy,T.refusalAlive,T.refusalPaused,T.diveFail,T.arcadeNone])assert.ok(!(k in reg.places.dict)&&en(k)!==k,k);
});

test('every string and template of the places T table has an English text',()=>{
  const names=PL.INTERIORS.map(d=>[d.name]),ops=O.OPS.map(op=>[op.title,O.PLACES[op.brief].name,O.PLACES[op.brief].cell]);
  const samples=table(T,{
    enter:names,exitLine:[[BAR.cell],[CLINIC.cell]],
    doorLine:[[T.fictionNote,'Gare de Marseille-Saint-Charles, osm/way/67708158'],[T.fictionNote,''],[T.fictionNote,'12 Rue de la République, osm/way/1']],
    hoursLine:PL.INTERIORS.map(d=>[PL.hoursText(d)]),closed:timed.map(d=>[d.name,PL.hoursText(d)]),
    entered:names,left:[[BAR.cell]],zoneSub:PL.INTERIORS.map(d=>[T.kinds[d.kind],d.cell]),
    cabinet:AR.PLAYABLE.slice(0,4).map(id=>[AR.get(id).title]),
    gacha:Object.values(PL.GACHA_NAMES).map(n=>[n]),prizeCount:[[0,120],[7,120]],
    healOffer:[[45,62,100]],healDo:[[45]],healDone:[[100]],poor:[[45],[8]],
    benchLine:[['Soins'],['Atelier, Armurerie'],['Atelier, Laboratoire, Soins, Armurerie'],['—']],
    drinkOffer:[[8,6]],drinkDo:[[8]],drinkDone:[[6]],
    rumourOp:ops,rumourChar:P.CHARS.map(c=>[c.name,c.job,c.where,c.cell]),
    rumourRoute:[...ops.map(o=>[o[1]]),[P.CHARS[0].name]],routed:[...ops.map(o=>[o[1]]),[P.CHARS[0].name]],
    debtOffer:[[40,4,120]],debtDo:[[40]],debtDone:[[116],[0]],
    shelfLine:[['Le Zinc du Lacydon (2), Salle des Bornes du Quai (1)','Acte I, Acte III'],['—','Acte II'],
      [PL.INTERIORS.map((d,i)=>`${d.name} (${i+1})`).join(', '),'—'],[`${CLINIC.name} (999)`,'Acte I, Acte II, Acte III, Acte IV, Acte V, Acte VI']],
    actKicker:[[1],[2],[3],[4],[5],[6]],actPoint:PL.ACTS.map(a=>[a.n,T.acts[a.n].title]),actWhere:PL.ACTS.map(a=>[a.place,a.cell]),
    actProgress:[[3,8]],actLocked:[[T.acts[2].locked],[T.acts[4].locked],['—']],
    actActive:[[A4.OPERATION.title,A4.OPERATION.steps[0].label],[A4.OPERATION.title,''],...A4.OPERATION.steps.map(s=>[A4.OPERATION.title,s.label])],
    actNext:[[A4.OPERATION.title]],actCyber:[['Station Zéro'],['—']],actDive:[['Station Zéro'],['Vieux-Port Vertical']],dived:[[1,'Station Zéro']],
    returned:PL.ACTS.map(a=>[a.n,a.place]),
    objAct:PL.ACTS.map(a=>[a.n,T.acts[a.n].title,a.place,a.cell]),objActHere:PL.ACTS.map(a=>[a.n,T.acts[a.n].title,12]),objDive:[[1],[2],[3],[4]],
    guideTag:[[2,6]],guideStep:Object.values(T.guideNames).map(n=>[n]),codexVisited:[[0],[1],[3]],
  },['talk','prizeRow', /* machine and prize names, French on purpose like the machine screens */
    'counterHere','kinds.bar','guideState.active','close','enterGo','benchOpen',
    ...Object.keys(T.staff).map(k=>`staff.${k}[0]`),...[1,2,3,4,5,6].map(n=>`acts.${n}.locked`),
    ...Object.keys(T.guide).map(k=>'guide.'+k),...Object.keys(T.guideNames).map(k=>'guideNames.'+k)]);
  assert.ok(samples.length>220,`samples: ${samples.length}`);
  covered(samples,'places T');
  // leaves left out of the walk: shown as they are (names, « Bar »), owned by another dictionary, or inside a line
  assert.equal(en(T.close),'Close');assert.equal(en(T.enterGo),'Enter');assert.equal(en(T.benchOpen),'Open the workshop');
  assert.equal(en(T.kinds.bar),'Bar');
  for(const n of STAFF)assert.equal(en(n),n,'staff names are kept');
});

test('doors, hours and refusals as the runtime builds them',()=>{
  assert.equal(en(T.fiction),'Fictional interior');assert.equal(en(T.fiction.toUpperCase()),'FICTIONAL INTERIOR');
  assert.equal(en(T.fictionNote),'A game set: it does not depict the inside of the real building.');
  assert.equal(en('[E] '+T.enter(BAR.name)),'[E] Enter — Le Zinc du Lacydon (fictional interior)');
  assert.equal(en('[E] '+T.enter(CLINIC.name)),'[E] Enter — Clinique des Craies — treatment room (fictional interior)');
  assert.equal(en(T.entered(CLINIC.name)),'Clinique des Craies — treatment room · fictional interior');
  assert.equal(en(T.hoursLine(PL.hoursText(BAR))),'Opening hours: 11:00 – 02:00.');
  assert.equal(en(T.hoursLine(PL.hoursText(CLINIC))),'Opening hours: always open.');
  assert.equal(en(PL.doorRefusal(BAR,{alive:true,hour:5})),'Le Zinc du Lacydon is closed at this hour (11:00 – 02:00).');
  assert.equal(en(PL.doorRefusal(BAR,{alive:true,hour:12,driving:true})),'Get out of the vehicle before going in.');
  assert.equal(en(PL.doorRefusal(BAR,{busy:true})),'A transition is already under way.');
  assert.equal(en(PL.doorRefusal(null,{})),'Impossible in this state.'); // owned by i18n-en-wave
  assert.equal(en(T.doorLine(T.fictionNote,'Palais de justice, osm/way/69136185')),
    'Door set on a real building (Palais de justice, osm/way/69136185). A game set: it does not depict the inside of the real building.');
  assert.equal(en(T.left('V52-MC-33')),'Back in the street · V52-MC-33');
  assert.equal(en(T.zoneSub(T.kinds.arcade,'V52-MC-42')),'Arcade · fictional interior · cell V52-MC-42');
  assert.equal(en(T.exitLine('V52-MC-14')),'The door opens onto real cell V52-MC-14, at the exact spot where you came in.');
  const refusals=timed.flatMap(d=>[['closed '+d.id,PL.doorRefusal(d,{alive:true,hour:(d.hours[1]%24)+1})]]);
  assert.equal(refusals.length,5);covered(refusals,'refusals');
  // every label of an interior stays labelled as fiction
  for(const d of PL.INTERIORS)for(const s of [T.enter(d.name),T.entered(d.name),T.zoneSub(T.kinds[d.kind],d.cell)])assert.match(en(s),/fictional interior/,s);
  // prompts of every room, as the native prompt shows them
  const prompts=PL.INTERIORS.flatMap(d=>PL.layout(d).points.filter(p=>p.type!=='places79Cabinet').map(p=>[`${d.id}.${p.key}`,'[E] '+p.label]));
  assert.ok(prompts.length>=14);covered(prompts,'prompts');
  for(const [,fr] of prompts)assert.ok(en(fr).startsWith('[E] '),fr);
  // dialogue mood and meta
  covered(PL.INTERIORS.filter(d=>d.kind!=='bar').map(d=>['mood '+d.id,T.kinds[d.kind].toUpperCase()]),'moods');
  assert.equal(en('BAR'),'BAR');
  assert.equal(en(`${T.staff.bureau[0]} · ${T.staff.bureau[1]}`),'Greffière Lenoir · appeals duty desk');
  covered(Object.entries(T.staff).map(([k,s])=>['meta '+k,`${s[0]} · ${s[1]}`]),'staff meta');
  covered(['intérieur','soins','atelier','comptoir','rumeurs','dossiers','recours','borne','cyberespace','registre','itinéraire','dossier'].map(t=>['tone',t]),'tones');
});

test('services, rumors and keepsake shelf',()=>{
  assert.equal(en(PL.healPlan(100,100,500).reason),'Your integrity is already at its maximum.');
  assert.equal(en(PL.healPlan(40,100,10).reason),'Not enough credits · 45 CR required.');
  assert.equal(en(T.healOffer(45,62,100)),'Full treatment: 45 CR. Integrity 62/100.');
  assert.equal(en(T.healDo(45)),'Get treated · 45 CR');assert.equal(en(T.healDone(100)),'Treatment complete · integrity 100');
  assert.equal(en(T.drinkOffer(PL.CONFIG.drinkPrice,PL.CONFIG.drinkTension)),'An alcohol-free drink at the counter: 8 CR, tension −6 (once per game day).');
  assert.equal(en(PL.drinkPlan({v:1,bar:{day:3}},3,50,10).reason),'Already served today: the counter will serve you again tomorrow.');
  assert.equal(en(T.drinkDo(8)),'Order · 8 CR');assert.equal(en(T.drinkDone(6)),'Served · tension −6');
  assert.equal(en(PL.debtPlan(0,100).reason),'No debt to pay.');
  assert.equal(en(T.debtOffer(40,4,120)),'Pay an installment: 40 CR to reduce the debt by 4. Current debt: 120.');
  assert.equal(en(T.debtDone(PL.debtPlan(120,100).debt)),'Installment paid · debt 116');
  const here=bench=>W.installationsAt({real:false,cell:null,zoneId:'places79:x',zoneType:'geo-interior',shopId:null,bench,driving:false}).map(k=>W.INSTALLATIONS[k].label).join(', ')||'—';
  assert.equal(en(T.benchLine(here('medical'))),'Facilities available here: Medical.');
  assert.equal(en(T.benchLine(here('armory'))),'Facilities available here: Workshop, Armory.');
  assert.equal(en(T.benchLine(here(null))),'Facilities available here: —.');
  covered(Object.keys(W.BENCH_INSTALLATIONS).map(b=>['bench '+b,T.benchLine(here(b))]),'bench lines');
  const op=O.OPS[2],pl=O.PLACES[op.brief],c=P.CHARS[5];
  assert.equal(en(T.rumourOp(op.title,pl.name,pl.cell)),`A crew is wanted for “The Phantom Clause.” Briefing: Euroméditerranée (rue de la République, north end) (cell ${pl.cell}).`);
  assert.equal(en(T.rumourChar(c.name,c.job,c.where,c.cell)),`${c.name}, technician, can be found here: heights of La Libération (cell ${c.cell}). Word is you should talk to them.`);
  assert.equal(en(T.rumourRoute(pl.name)),'Plot the route — Euroméditerranée (rue de la République, north end)');
  assert.equal(en(T.routed(pl.name)),'Route plotted · Euroméditerranée (rue de la République, north end)');
  assert.equal(en(T.rumourRoute(c.name)),'Plot the route — '+c.name);assert.equal(en(T.routed(c.name)),'Route plotted · '+c.name);
  // a rumor the tables do not hold still gets an English frame
  assert.equal(en(T.rumourOp('Titre neuf','Le Panier','V52-MC-31')),'A crew is wanted for “Titre neuf.” Briefing: Le Panier (cell V52-MC-31).');
  assert.equal(en(T.shelfLine('Le Zinc du Lacydon (2), Salle des Bornes du Quai (1)','Acte I, Acte III')),
    'Places visited: Le Zinc du Lacydon (2), Quayside Cabinet Hall (1). Acts closed: I, III.');
  assert.equal(en(T.shelfLine('—','Acte VI')),'Places visited: —. Acts closed: VI.');
  assert.equal(en(T.shelfLine(PL.INTERIORS.map((d,i)=>`${d.name} (${i+1})`).join(', '),'—')),
    'Places visited: Clinique des Craies — treatment room (1), Le Zinc du Lacydon (2), Carrosseries Open Workshop (3), The Revenant’s Refuge Room (4), Quayside Cabinet Hall (5), Chambre Civique Duty Office (6), Circuit 16 — Capture Floor (7). Acts closed: —.');
  // every subset of visited interiors, in the order of the runtime
  const subsets=[];for(let m=1;m<128;m++)subsets.push(['shelf '+m,T.shelfLine(PL.INTERIORS.filter((d,i)=>m>>i&1).map(d=>`${d.name} (3)`).join(', '),'Acte II, Acte V')]);
  covered(subsets,'shelf subsets');
  // arcade room: cabinet prompts and list lines (titles are names; the genre belongs to the catalogue dictionary)
  const cab=AR.get(AR.PLAYABLE[0]);
  assert.equal(en('[E] '+T.cabinet(cab.title)),`[E] Cabinet — ${cab.title}`);assert.equal(en(T.cabinet(cab.title)),`Cabinet — ${cab.title}`);
  covered(AR.PLAYABLE.slice(0,4).map(id=>['arcade '+id,`${AR.get(id).title} — ${AR.get(id).genre}`]),'arcade lines');
});

test('entry points of the six acts',()=>{
  assert.equal(en('[E] '+T.actPoint(1,T.acts[1].title)),'[E] Entry point — Act I · The Towers of the Incarnation');
  assert.equal(en(T.actPoint(4,T.acts[4].title)),'Entry point — Act IV · The Lease on the Real');
  assert.equal(en(`${T.actKicker(2)} · 3/9`),'ACT II · 3/9');assert.equal(en(`${T.actKicker(4)} · 0/1`),'ACT IV · 0/1');
  assert.equal(en(T.actMood),'ENTRY POINT');
  const op=A4.OPERATION;
  const facts={1:{done:8,total:8},2:{done:2,total:9,next:{title:op.title}},3:{done:5,total:5},
    4:{done:0,total:1,active:{title:op.title,step:op.steps[2].label,zone:'couronne-exterior'},desk:'station-exterior'},5:{done:0,total:8},6:{done:0,total:10}};
  const lines=[];
  for(const a of PL.ACTS)for(const f of [facts,{...facts,[a.n]:{done:0,total:4,locked:true}},{}])
    PL.actLines(a.n,f,a.mode==='dive'?'Station Zéro':'').forEach((l,i)=>lines.push([`act ${a.n} line ${i}`,l]));
  assert.ok(lines.length>60);covered(lines,'act lines');
  assert.equal(en(PL.actLines(4,facts,'Cœur du Protocole')[3]),'In progress: The Lease on the Real — Interrupt the lease synchronization at the Cœur du Protocole.');
  assert.equal(en(PL.actLines(2,facts,'')[3]),'Next sequence: The Lease on the Real.');
  assert.equal(en(PL.actLines(1,facts,'')[2]),'This act is closed. Its consequences remain in the city.');
  assert.equal(en(PL.actLines(2,{2:{total:9,locked:true}},'')[3]),'Not open yet: the eight towers of Act I must be closed.');
  assert.equal(en(PL.actLines(5,facts,'')[3]),'This sequence plays out in real Marseille: its register opens here.');
  assert.equal(en(T.actDive('Station Zéro')),'Dive to Station Zéro (cyberspace)');
  // a zone the world table does not hold falls to the « … (cyberespace) » pattern of i18n-en-core: known limit
  assert.equal(en(T.actDive('Zone inconnue')),'Plonger vers Zone inconnue (cyberspace)');
  assert.ok(!('Plonger vers Cellule 14 (cyberespace)' in reg.places.dict)&&!('Plonger vers Le Zinc du Lacydon (cyberespace)' in reg.places.dict));
  assert.equal(en(T.dived(3,'Station Zéro')),'Act III · diving to Station Zéro');
  assert.equal(en(T.returned(4,'Cadastre des corps')),'Act IV · back at the entry point — Cadastre des corps');
  // a native title of a parent edition is French data: the frame is English, the title is carried over
  assert.equal(en(T.actActive('Les étages de la dette','Tour des Douanes Somatiques')),'In progress: Les étages de la dette — Tour des Douanes Somatiques.');
  assert.equal(en(T.actNext('L’asphalte fantôme')),'Next sequence: L’asphalte fantôme.');
  // terminal of the acts (lines and choices), as actsDialogue builds them
  const term=[];
  for(const a of PL.ACTS)for(const mark of ['','▶ '])for(const st of ['clos','fermé','3/8']){
    term.push([`terminal ${a.n}`,`${mark}Acte ${ROMAN[a.n]} · ${T.acts[a.n].title} — ${st} · ${a.place} (${a.cell})`]);}
  for(const a of PL.ACTS)term.push([`choice ${a.n}`,`Acte ${ROMAN[a.n]} · ${T.acts[a.n].title}`]);
  covered(term,'acts terminal');
  assert.equal(en('▶ Acte II · Les zones rouges — fermé · Refuge des Noms (V52-MC-E04-N05)'),'▶ Act II · The Red Zones — locked · Refuge des Noms (V52-MC-E04-N05)');
  assert.equal(en('Acte V · La ville en continu — 3/8 · Noyau VÉNUS (V52-MC-W01-N06)'),'Act V · The Continuous City — 3/8 · Noyau VÉNUS (V52-MC-W01-N06)');
  assert.equal(en('Acte VI · Trame de vérité'),'Act VI · Weave of Truth');
});

test('tracked objective and guided first hour, through the real runtime',()=>{
  const rec=step=>({v:1,guide:{status:'active',step}});
  const person={name:P.CHARS[0].name,cell:P.CHARS[0].cell};
  const lines=[
    ['move',PL.objectiveText(rec(0),{real:true,moved:13})],
    ['buy near',PL.objectiveText(rec(1),{real:true,counter:{name:BAR.name,cell:BAR.cell,d:14}})],
    ['buy far',PL.objectiveText(rec(1),{real:true,counter:{name:BAR.name,cell:BAR.cell,d:null}})],
    ['buy inside',PL.objectiveText(rec(1),{real:true,counter:{name:T.counterHere,cell:BAR.cell,d:null}})],
    ['buy default',PL.objectiveText(rec(1),{real:true})],
    ['deck',PL.objectiveText(rec(2),{real:true})],
    ['hack named',PL.objectiveText(rec(3),{real:true,ad:{d:12,name:'Pub du Lacydon'}})],
    ['hack unnamed',PL.objectiveText(rec(3),{real:true,ad:{d:9,name:''}})],
    ['hack none',PL.objectiveText(rec(3),{real:true,ad:null})],
    ['talk near',PL.objectiveText(rec(4),{real:true,person:{...person,d:7}})],
    ['talk far',PL.objectiveText(rec(4),{real:true,person:{...person,d:null}})],
    ['talk nobody',PL.objectiveText(rec(4),{real:true})],
    ['codex',PL.objectiveText(rec(5),{real:true})]];
  for(const [at,l] of lines)assert.ok(l.startsWith('PRISE EN MAIN '),at);
  covered(lines,'guide objective');
  assert.equal(en(lines[0][1]),'GETTING STARTED 1/6 · Walk down the street (Z Q S D or arrow keys) — 12 m to go · pause menu: skip');
  assert.equal(en(lines[1][1]),'GETTING STARTED 2/6 · Buy something at a counter — Le Zinc du Lacydon, door 14 m away (E key) · pause menu: skip');
  assert.equal(en(lines[3][1]),'GETTING STARTED 2/6 · Buy something at a counter — for example the counter of this bar (cell V52-MC-33) · pause menu: skip');
  assert.equal(en(lines[6][1]),'GETTING STARTED 4/6 · Hack your first ad — Pub du Lacydon, 12 m away: aim at it from less than 18 m and hold the 8 key · pause menu: skip');
  assert.equal(en(lines[7][1]),'GETTING STARTED 4/6 · Hack your first ad — hackable billboard 9 m away: aim at it from less than 18 m and hold the 8 key · pause menu: skip');
  assert.match(en(lines[8][1]),/no hackable billboard in this cell: there are some at the Passage Hikari \(cell V52-MC-55\); aim at one and hold the 8 key/);
  assert.equal(en(lines[9][1]),`GETTING STARTED 5/6 · Talk to ${person.name} — 7 m away (E key) · pause menu: skip`);
  assert.equal(en(lines[11][1]),'GETTING STARTED 5/6 · Talk to a character of the city · pause menu: skip');
  assert.equal(en(lines[12][1]),'GETTING STARTED 6/6 · Open the Codex from the pause menu (Esc › “Codex · canon and factions”) · pause menu: skip');
  // act objective: entry point of the current act, near it, and during a dive
  const facts={1:{done:8,total:8},2:{done:9,total:9},3:{done:5,total:5},4:{done:0,total:1}};
  const far=PL.objectiveText({v:1},{real:true,cell:'V52-MC-14',facts}),near=PL.objectiveText({v:1},{real:true,cell:PL.ACTS[3].cell,facts,entry:{d:11.6}});
  const dive=PL.objectiveText({v:1,dive:{act:4,cell:PL.ACTS[3].cell,x:1,z:2,yaw:0}},{real:false});
  assert.equal(en(far),'ACT IV · The Lease on the Real — entry point: Cadastre des corps (V52-MC-W03-N06)');
  assert.equal(en(near),'ACT IV · The Lease on the Real — entry point 12 m away (E key)');
  assert.equal(en(dive),'ACT IV · sequence in cyberspace — way back: pause menu › “Return to real Marseille”');
  const acts=[];
  for(const a of PL.ACTS){const f=Object.fromEntries(PL.ACTS.map(x=>[x.n,{done:x.n<a.n?1:0,total:1}]));
    acts.push([`far ${a.n}`,PL.objectiveText({v:1},{real:true,cell:'V52-MC-00',facts:f})],[`near ${a.n}`,PL.objectiveText({v:1},{real:true,cell:a.cell,facts:f,entry:{d:4}})]);
    if(a.mode==='dive')acts.push([`dive ${a.n}`,PL.objectiveText({v:1,dive:{act:a.n,cell:a.cell,x:0,z:0,yaw:0}},{real:false})]);}
  assert.equal(acts.length,16);covered(acts,'act objective');
  // notices and the pause-menu button
  assert.equal(en(T.guideButton),'Skip getting started');
  assert.equal(en(T.guideStep(T.guideNames.hack)),'Objective complete · hacking an ad');
  assert.equal(en(T.guideDone),'Getting started complete. It will not be offered again.');
  assert.match(en(T.guideStart),/^Getting started: six short objectives .* Pause menu › “Skip getting started” at any time\.$/);
});

test('Codex page « Intérieurs » and canon section, as their text nodes hold them',()=>{
  assert.equal(en(T.codexLabel),'Interiors');assert.equal(en(T.codexSmall),'7 visitable places · acts');
  const nodes=[['h3',T.codexTitle],['lead',T.codexLead],['h3 acts',T.codexActs],['h3 guide',T.codexGuide]];
  for(const d of PL.INTERIORS){
    const lm=d.landmark&&(LM.LANDMARKS.find(l=>l.id===d.landmark)||require('../../src/v79/hikari-runtime.js').SIGNS.find(s=>'hikari-'+s.id===d.landmark));
    if(d.landmark)assert.ok(lm,'landmark '+d.landmark);
    if(en(d.name)!==d.name)nodes.push(['name '+d.id,d.name]);
    if(d.kind!=='bar')nodes.push(['kind '+d.id,` · ${T.kinds[d.kind]} `]);
    nodes.push(['tag '+d.id,T.fiction],['desc '+d.id,d.desc]);
    for(const n of [0,1,7])nodes.push([`small ${d.id} ${n}`,
      `Cellule réelle ${d.cell}${d.landmark?` · façade : ${lm.name}`:' · façade d’une empreinte de la cellule'} · ${PL.hoursText(d)} · ${T.codexVisited(n)}`]);
  }
  for(const a of PL.ACTS){
    nodes.push(['act '+a.n,`Acte ${ROMAN[a.n]} · ${T.acts[a.n].title}`],['act cur '+a.n,`▶ Acte ${ROMAN[a.n]} · ${T.acts[a.n].title}`],['step '+a.n,T.acts[a.n].step],
      ['where '+a.n,`${a.place} · cellule ${a.cell} · ${a.mode==='dive'?'mène au cyberespace et ramène au point d’entrée':'se joue dans Marseille réelle'}`]);
  }
  nodes.push(['closed',' — clos'],['locked',' — fermé'],['state none',T.guideState.none],['state done',T.guideState.done],['state skipped',T.guideState.skipped]);
  PL.GUIDE_STEPS.forEach((k,i)=>nodes.push(['state active '+k,`${T.guideState.active} · ${T.guideTag(i+1,PL.GUIDE_STEPS.length)} : ${T.guideNames[k]}`]));
  covered(nodes,'codex page');
  assert.equal(en(`Cellule réelle ${CLINIC.cell} · façade : Clinique des Craies · ${PL.hoursText(CLINIC)} · ${T.codexVisited(0)}`),
    `Real cell ${CLINIC.cell} · façade: Clinique des Craies · always open · never visited`);
  assert.equal(en(`Cellule réelle ${BAR.cell} · façade d’une empreinte de la cellule · ${PL.hoursText(BAR)} · ${T.codexVisited(3)}`),
    `Real cell ${BAR.cell} · façade of a building footprint in the cell · 11:00 – 02:00 · visited 3 times`);
  assert.equal(en(' — clos'),' — closed');assert.equal(en(' — 3/8'),' — 3/8');
  assert.equal(en(`${T.guideState.active} · ${T.guideTag(2,6)} : ${T.guideNames.buy}`),'in progress · GETTING STARTED 2/6: buying at a counter');
  assert.equal(en(' · Bar '),' · Bar ');assert.equal(en(' · Bureau '),' · Office ');
  // canon section handed to the bible runtime
  const sec=PL.canonSection(),canon=[['title',sec.title],['lead',sec.lead],['source',sec.source],...sec.entries.flatMap((e,i)=>[[`entry ${i} title`,e.title],[`entry ${i} text`,e.text]])];
  assert.equal(canon.length,13);covered(canon,'canon section');
  assert.match(en(sec.entries[0].text),/^7 fictional interiors \(clinic, bar, workshop, the Revenant’s home, arcade, office, capture floor\)/);
});

test('KŌSA support of Act IV is translated by the dictionaries that own Act IV, not by this one',()=>{
  const K=A4.KOSA;
  const lines=[['line',K.line],['epilogue',K.epilogue],['dialogue line',`${K.line} Réputation KŌSA 2 (seuil ${K.min}).`],
    ['choice',`Soutien KŌSA · pirater avec le relais du Passage Hikari · ${K.hackCost} charge · ${String(K.hackSeconds).replace('.',',')} s`],
    ['refusal','Le relais KŌSA n’est pas ouvert : votre réputation auprès du Passage Hikari est insuffisante.'],
    ['notice','Relais piraté avec l’appui de KŌSA · la synchronisation des baux est suspendue'],
    ['charge',A4.approachVerdict('hack',{energy:0,guards:[],support:'kosa'}).reason]];
  covered(lines,'act IV KŌSA');
  for(const [,fr] of lines)assert.ok(!(fr in reg.places.dict),fr);
  assert.equal(en(lines[3][1]),'KŌSA support · hack through the Passage Hikari relay · 15 charge · 3 s');
  assert.equal(en(lines[6][1]),'Not enough cyberdeck charge · 15 required.');
  for(const l of A4.epilogueLines(A4.CHOICES[0].id,'kosa'))assert.notEqual(en(l),l);
});

test('French stays French: nothing is translated when the language is French',()=>{
  assert.ok(ALL.length>500,`samples: ${ALL.length}`);
  for(const fr of ALL)assert.equal(I.translate(fr,'fr'),fr);
  assert.equal(I.lang(),'fr');assert.equal(I.t(T.fiction),T.fiction);
});
