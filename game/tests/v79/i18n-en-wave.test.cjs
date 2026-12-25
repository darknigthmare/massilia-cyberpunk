'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const SRC=path.join(__dirname,'../../src/v79');
const FILE=path.join(SRC,'i18n-en-wave.js');
const SOURCE=fs.readFileSync(FILE,'utf8');
const I=require(path.join(SRC,'i18n-runtime.js'));
const O=require(path.join(SRC,'operations-runtime.js'));
const P=require(path.join(SRC,'people-runtime.js'));
const A=require(path.join(SRC,'arsenal-runtime.js'));
const W=require(path.join(SRC,'workshop-runtime.js'));
const B=require(path.join(SRC,'bonds-runtime.js'));
const C=require(path.join(SRC,'combat-runtime.js'));
const G=require(path.join(SRC,'garage-runtime.js'));
const WD=require(path.join(SRC,'world-runtime.js'));

/* The dictionaries are browser scripts: they run here in the order of the build (game/tools/v79_i18n.py), against a
 * root that holds the socle and, as in the game, the runtimes whose tables the composed lines are built from. */
const ORDER=['core','hikari','catalogue','world','wave','scenes'];
const reg={};let current='';
const spy={...I,register:(lang,dict,rules)=>{const r=reg[current]??={lang,dict:{},rules:[],calls:0};r.calls++;
  Object.assign(r.dict,dict);r.rules.push(...(rules||[]));return I.register(lang,dict,rules);}};
Object.assign(globalThis,{__SOMA_I18N79__:spy,__SOMA_OPERATIONS79__:O,__SOMA_PEOPLE79__:P,__SOMA_ARSENAL79__:A,__SOMA_WORKSHOP79__:W});
const counts={};
for(const d of ORDER){current=d;const before=I.status();require(path.join(SRC,`i18n-en-${d}.js`));const after=I.status();
  counts[d]={entries:after.entries-before.entries,patterns:after.patterns-before.patterns};}
const en=s=>I.translate(s,'en');

/* Names of the fiction and real places of Marseille keep their French form inside the English text: they are
 * removed before looking for leftover French function words. */
const KEPT=[...new Set([
  ...P.CHARS.flatMap(c=>[c.name,c.where,en(c.where)]),...Object.values(WD.FACTIONS).map(f=>f.name),...Object.values(WD.SECTORS).map(s=>s.name),
  ...A.BIBLE_VEHICLES.flatMap(v=>[v.name,v.brand]),...WD.SQUADS.flatMap(q=>[q.chief.replace(/^Chef(fe)? /,''),q.maker]),
  'Armurerie de la Darse','Chambre Civique des Recours','Palais de justice','Tour La Marseillaise','quai des Belges','quai de l’Hôtel de Ville',
  'quai de Rive-Neuve','place aux Huiles','Vieux-Port','Passage Hikari','Tram Phocéen','Taxi Azur','Néo-Massilia','Gabian Œil','Cerbère Euromed','Sentinelle If',
  'docs/specs/v79-ville-affichee/decisions-30-questions.md'])].filter(Boolean).sort((a,b)=>b.length-a.length);
const FRENCH=/[«»]| [:;!?](?= |$)|(?:^|[\s(“‘])(?:le|la|les|des|du|une|est|et|au|aux|pour|avec|sur|dans|ou|vous|votre|qui|que|je|tu|il|elle|ne|pas)(?=[\s,.)]|$)/i;
function leftover(text){let t=text;for(const k of KEPT)t=t.split(k).join('§');const m=FRENCH.exec(t);return m?m[0]:'';}
/* [where, French text] pairs: each must change and leave no French function word behind. */
function covered(samples,where){
  const same=[],french=[];
  for(const [at,fr] of samples){const out=en(fr);if(out===fr)same.push(`${at}: ${fr}`);else{const w=leftover(out);if(w)french.push(`${at}: ${fr} => ${out} [${w.trim()}]`);}}
  assert.deepEqual(same,[],`${where} : chaînes sans traduction`);
  assert.deepEqual(french,[],`${where} : français restant`);
  if(process.env.I18N_DUMP)for(const [at,fr] of samples)console.log(`${where} ${at}\n   FR ${fr}\n   EN ${en(fr)}`);
}
/* Lines whose only words are names or words spelled the same in both languages: no French may remain. */
function clean(samples,where){
  const french=samples.map(([at,fr])=>[at,fr,en(fr)]).filter(([, ,out])=>leftover(out)).map(([at,fr,out])=>`${at}: ${fr} => ${out}`);
  assert.deepEqual(french,[],`${where} : français restant`);
}
/* Walks a T table. Strings are samples as they are; a function needs an explicit list of real calls in `calls`
 * (so a new template cannot be added to a runtime without a translation); `skip` lists the leaves that are only
 * shown inside a composed line (covered by that line) or are spelled the same in English. */
function table(T,calls,skip){
  const out=[],missing=[],unused=new Set([...Object.keys(calls),...skip]);
  (function walk(o,p){
    if(typeof o==='string'||typeof o==='function'){
      unused.delete(p);if(skip.includes(p))return;
      if(typeof o==='string')out.push([p,o]);
      else if(!calls[p])missing.push(p);
      else calls[p].forEach((args,i)=>out.push([`${p}#${i}`,o(...args)]));
    }else if(Array.isArray(o))o.forEach((x,i)=>walk(x,`${p}[${i}]`));
    else if(o&&typeof o==='object')for(const [k,v] of Object.entries(o))walk(v,p?`${p}.${k}`:k);
  })(T,'');
  assert.deepEqual(missing,[],'modèles de T sans exemple');
  assert.deepEqual([...unused],[],'exemples ou exclusions sans entrée dans T');
  return out;
}

test('the module registers entries and compilable, anchored patterns',()=>{
  const w=reg.wave;
  assert.equal(w.lang,'en');assert.equal(w.calls,2,'fixed strings, then composed lines');
  const keys=Object.keys(w.dict);
  assert.ok(keys.length>450,`entries: ${keys.length}`);
  assert.ok(w.rules.length>250,`patterns: ${w.rules.length}`);
  for(const [k,v] of Object.entries(w.dict)){assert.equal(typeof v,'string');assert.ok(v,'empty value for '+k);assert.notEqual(k,v,'key equals value: '+k);}
  for(const [re,out] of w.rules){
    assert.equal(typeof re,'string');assert.equal(typeof out,'string');
    assert.ok(re.startsWith('^')&&re.endsWith('$'),'unanchored pattern '+re);
    assert.doesNotThrow(()=>new RegExp(re),re);
    assert.ok(!/\(\.\+\)|\(\.\*\)/.test(re),'greedy catch-all in '+re);
  }
  assert.equal(counts.wave.entries,keys.length,'every entry is new in the shared runtime');
  assert.equal(counts.wave.patterns,w.rules.length);
});

test('build anchors and the script terminator never appear in the dictionary',()=>{
  for(const bad of ['</script','function interact(','function nearest(','function announce(','function integrateVehicle(','id="pause"',
    'global.__SOMA_V53_CORE__=api','const V29_DATA='])assert.ok(!SOURCE.toLowerCase().includes(bad.toLowerCase()),bad);
  assert.ok(SOURCE.startsWith('/* SOMA v79 i18n — English dictionary:'));
});

test('no key of this dictionary is registered by another dictionary',()=>{
  const clash=[];
  for(const d of ORDER)if(d!=='wave')for(const k of Object.keys(reg.wave.dict))if(k in reg[d].dict)
    clash.push(`${d}: ${k} => ${reg[d].dict[k]} / ${reg.wave.dict[k]}`);
  assert.deepEqual(clash,[]);
});

test('real strings of the bonds runtime',()=>{
  const T=B.T,rachid=B.bonusFor('P02',false),samir=B.bonusFor('P06',true);
  assert.equal(en(T.moodGone),'GONE FOR GOOD');
  assert.equal(en(T.friendMeta('Rachid Sorel',T.tiers.amitie,2)),'Rachid Sorel · friendship · scene 2/5');
  assert.equal(en(T.friendGain(4,2)),'Trust +4 · respect +2.');
  assert.equal(en(T.friendLoyalAlly('pilotage')),'Loyalty sealed: their companion bonus (piloting) is increased by half.');
  assert.equal(en(T.friendLoyalFaction('Phocée Libre')),'Phocée Libre reputation +1 (once only).');
  assert.equal(en(T.need.trust(15)),'Trust 15 required.');
  assert.equal(en(T.romAskAgain('Lina Azur')),'Go back on your answer — tell Lina Azur your feelings have changed');
  assert.equal(en(T.romMeta('Lina Azur',3)),'Lina Azur · romance · step 3/4');
  assert.equal(en(T.romWithdraw),'Withdraw your consent — stay friends');
  assert.equal(en(T.romAdultOff),'“Adult content” option off: the scene stops at the threshold.');
  assert.equal(en(T.compCome('maintenance','Lina Azur')),'Come with me (companion: maintenance) — replaces Lina Azur');
  assert.equal(en(T.compJoin('Rachid Sorel','maintenance',rachid.text)),'Rachid Sorel is coming with you. Maintenance: max armor +20.');
  assert.equal(en(T.compBonus(samir.role,samir.text,samir.loyal)),
    `Active bonus (network, loyalty): cyberdeck energy +${samir.energy} per second, trace −15%.`);
  assert.equal(en(T.compDismissed('Rachid Sorel','rue des carrosseries')),'Rachid Sorel heads home (rue des carrosseries). You can ask them to come along again.');
  assert.equal(en(T.gone.trahison('Maëlle Darse')),'Maëlle Darse leaves Marseille for good: their limit was crossed twice.');
  assert.equal(en(T.codexGone(4,T.goneReason.menaces)),'Has left Marseille for good (day 4 · repeated threats).');
  // Codex row, as the text nodes of the page hold it
  assert.equal(en(` — ${T.tiers.loyaute} · ${T.codexScenes(4)} · ${T.codexThreats(1)}\n`),' — loyalty · scenes 4/5 · threats: 1/3\n');
  assert.equal(en(`${T.codexNext} : ${T.need.respect(10)}`),'Next scene: Respect 10 required.');
  assert.equal(en(`${T.codexRomance} : ${T.romStatus.open} (2/4)`),'Romance: in progress (2/4)');
  assert.equal(en(`${T.codexCompanion('Rachid Sorel',T.compStates.attend)} ${T.compBonus(rachid.role,rachid.text,false)}`),
    'Rachid Sorel — is waiting for you. Active bonus (maintenance): max armor +20.');
  // the option stays accurate: text only, off by default
  assert.equal(en(T.optLabel),'Romance and intimate scenes in text (adult characters and protagonist)');
  assert.match(en(T.optNote),/^Off by default\./);assert.match(en(T.optNote),/No images\.$/);
  // scene links belong to i18n-en-scenes: same wording, not registered twice
  const first=B.SCENES.P01.f[0].t;
  assert.equal(en(T.friendChoice(1,first)),`Spend some time — ${en('« '+first+' »')!=='« '+first+' »'?en('« '+first+' »'):'“'+en(first)+'”'} (scene 1/5)`);
  assert.ok(!(T.friendChoice(1,first) in reg.wave.dict));
});

test('real strings of the combat runtime',()=>{
  const T=C.T;
  assert.equal(en(T.typeLine(T.types.electrique)),'Damage type: electric');
  assert.equal(en(T.typeLine(T.types.thermique)),'Damage type: thermal');
  assert.equal(en(T.resistLine([T.resistItem(T.types.balistique,18),T.resistItem(T.types.thermique,5)].join(', '))),'Resistance: ballistic −18%, thermal −5%');
  assert.equal(en(T.resistItem(T.types.electrique,25)+', '+T.resistItem(T.types.emp,12)),'electric −25%, EMP −12%');
  assert.equal(en(`${T.pProtections} ${T.capNote(30)}`),
    'A protection mostly reduces one type of damage taken. The reductions you wear add up to the shared cap, then the total stays bounded by the game (0.35 to 1.75). Shared resistance cap: −30%.');
  assert.equal(en(T.levelSet(T.levels.recit)),'Difficulty: Story');
  assert.equal(en(T.current(T.levels.revenant)),'Current level: Revenant.');
  assert.equal(en(T.neutralisedRep('Phocée Libre')),'Neutralized without a kill · reputation +1 (Phocée Libre)');
  assert.equal(en(T.pSilhouettes(C.SIL_IDS.length)),'Each of the 21 bible weapons has its own silhouette in first-person view. No eight-direction sprite.');
  assert.match(en(T.pNonLethal(50,'Vigile, Ancre')),/triggers 50% of the police alert .* Weapons: Vigile, Ancre\. The pacifier converter/);
  assert.match(en(T.pPrices(C.INCOME.job,C.INCOME.start)),/^Income measured in the game: 240 CR at the start, .* one median operation = 235 CR\./);
  assert.equal(en('−30 %'),'−30%');
});

test('real strings of the garage runtime',()=>{
  const T=G.T,v=A.BIBLE_VEHICLES.find(x=>x.slug==='mistral-r');
  assert.equal(en('[E] '+T.garageLabel),'[E] Azur Garage-Dealership (fiction) — purchase, recharging');
  assert.equal(en(T.garageMeta),'Dealership · recharging');
  assert.equal(en(T.recharge(v.name,34)),'Recharge Mistral R · 34 CR');
  assert.equal(en(T.rescueDone(v.name,102)),'Roadside assistance done: Mistral R recharged to 100% · −102 CR');
  assert.equal(en(T.saleLine(v,1400)+' · '+T.owned),'Mistral R · motorbike · 1400 CR · owned');
  assert.equal(en(T.modelStats(v)),'Bible: 220 km/h · 2 seat(s) · integrity 70 · range 40 min · fast.'.replace('220',v.speed).replace('2 seat',v.seats+' seat').replace('70',v.integrity));
  assert.equal(en(T.modelNative('moto urbaine')),'In game: street motorbike, native physics of that type. Simulated range: the battery only drains while driving.');
  assert.equal(en(T.bought(v.name,1400)),'Mistral R purchased · −1400 CR · added to the fleet');
  assert.equal(en(T.noCredits(1400)),'Not enough credits (1400 CR).');
  assert.equal(en(T.hudBattery(v.name,14)),'BATTERY 14% · Mistral R');
  assert.equal(en(T.limp(v.name)),'Mistral R: battery empty. Limp mode — reduced speed until the end of the mission.');
  assert.equal(en(`${v.name} · ${T.panelWhere.coming(12)}`),'Mistral R · on its way · 12 s');
  assert.equal(en(`${T.panelBattery(80)} · ${T.panelWhere.away(T.cellLabel('V52-MC-W03-S00'))}`),'battery 80% · parked: Cellule W03-S00');
  assert.equal(en(T.cellLabel('V52-MC-42')),'Cell 42');
  assert.equal(en(T.summonStart(v.name,15)),'Mistral R summoned · arriving in 15 s');
  assert.equal(en(T.summonWaiting(v.name,T.refuse.combat)),'Mistral R is waiting: Refused: combat in progress.');
  assert.equal(en(T.summonDropped(v.name,T.refuse.noSpot.water)),'Summon of Mistral R dropped: No navigable water here.');
  assert.equal(en('[E] '+T.tramLabel('Joliette')),'[E] Tram Phocéen — Joliette stop');
  assert.equal(en(T.tramDone('Joliette',12)),'Tram Phocéen · Joliette stop · −12 CR');
  assert.equal(en(T.taxiDone('Cellule 42',41)),'Taxi Azur · Cell 42 · −41 CR');
  assert.equal(en(T.garageRow('Cellule 42',3)+' '),'Cell 42 · 3 cell(s) ');
  assert.equal(en(`${T.next} (2/3)`),'Next (2/3)');
  assert.equal(en(`${T.panelTram} : Joliette · Arenc`),'Tram Phocéen: Joliette · Arenc');
  assert.equal(en(T.fiction),'Fiction 2197: a game service, unrelated to the real business recorded at this spot.');
});

test('real strings of the world runtime',()=>{
  const T=WD.T,f=WD.fmt,m=WD.bannerModel('port',{disponibilite:50,tension:40,acces:55,confiance:60,controle:45},1,{v:1,dom:{port:'couronne'}},0);
  assert.equal(en(m.title),'SECTOR · Vieux-Port Vertical');
  assert.equal(en(m.dominant),'SÔMA Concessions dominates (sector contested with Phocée Libre)');
  assert.equal(en(m.indices),'Tension 40 · Trust 60 · Control 45 · Access 55 · Availability 50');
  assert.equal(en(m.price),'No vendor in this sector');
  assert.equal(en(WD.bannerModel('forge',null,1.03,null,0).price),'Vendor prices: +3%');
  assert.equal(en(f(T.hudBeacon,{label:f(T.beaconOps,{id:'O03'}),dist:42})),'Beacon · O03 · intervention point · 42 m');
  assert.equal(en(f(T.shopLine,{name:'Aubagne Forge',faction:'SÔMA Concessions',shift:WD.shiftText(1.01)})),'Aubagne Forge territory (SÔMA Concessions): prices +1%');
  assert.equal(en(f(T.domChange,{name:'Corniche Haute',faction:'Cellule NULL'})),'Territory · Corniche Haute: Cellule NULL gains the upper hand');
  assert.equal(en('[E] '+f(T.squadLabel,{name:'Patrouille'})),'[E] Talk — Patrol squad');
  const q=WD.SQUADS[0];
  assert.equal(en(f(T.squadLine,{chief:q.chief,role:q.role,maker:q.maker})),'Chief Inès Barral · role: checks · liaison: Euromed Défense.');
  assert.equal(en(f(T.squadGoal,{goal:q.goal,roe:q.roe})),'Objective: Visible presence, license checks. Rule of engagement: check, record, never pursue.');
  assert.equal(en(f(T.squadMorale,{morale:T.morale[1],control:52,alive:2,total:2})),'Morale: steady (sector control 52). Units: 2/2.');
  assert.equal(en(f(T.healAsk,{fee:25,n:30})),'Get treated (25 CR · integrity +30)');
  assert.equal(en(f(T.licOk,{relief:f(T.licRelief,{n:6})})),'License in order · report eased (heat −6).');
  assert.equal(en(f(T.licFail,{reason:A.licenceCheck([],0).reason,n:3})),'Insufficient license (score 0/2): the outfit is not convincing. Check failed: heat +3.');
  assert.equal(en(f(T.diagOk,{n:15,fee:10,event:f(T.diagEvent,{name:'Marée'})})),'Diagnostic: cyberdeck charge +15 (−10 CR). Event under way or announced: High tide.');
  const b3=W.BEASTS.find(b=>b.id==='B03'),name=en(b3.name);
  assert.equal(en(f(T.guardSummons,{name:b3.name,s:10})),`${name}: guarded perimeter. Identify yourself or step back (10 s).`);
  assert.equal(en(f(T.guardLine,{nature:b3.nature,behaviour:b3.behaviour,post:WD.GUARDS[0].post})),'robot · mobile guard · post: SÔMA Concessions headquarters (fiction).');
  assert.equal(en(f(T.guardSeen,b3)),'Entry completed: integrity 120 · energy 90 · damage 24.');
  const b14=W.BEASTS.find(b=>b.id==='B14');
  assert.equal(en('[E] '+f(T.aquaLabel,{name:b14.name})),`[E] Scan — ${en(b14.name)} (in the water)`);
  assert.equal(en(f(T.aquaLine,{nature:b14.nature,behaviour:b14.behaviour,dist:6})),'cyber-organic · network disruption. In the water, 6 m from the quay: out of reach, no collision.');
  assert.equal(en(f(T.aquaRule,{rule:f(T.ruleB14,{r:13})})),'Defensive: disrupts the network within 13 m only (cyberdeck charge), never beyond.');
  assert.equal(en(f(T.presence,{p:45,n:2})),'45% of cells · 2 unit(s)');
  // where a bestiary entity is met: Codex › Territoires and the bestiary sheet of the workshop
  assert.equal(en(` — ${WD.GUARDS[0].where} ✓`),' — SÔMA Concessions headquarters (fiction · Tour La Marseillaise): defensive guard ✓');
  assert.equal(en(`Rencontre en jeu : ${WD.AQUATICS[0].where} · scanner`),'In-game encounter: Vieux-Port, quai des Belges: in the water, scanned from the quay · scan');
});

test('coverage: every string and template of the bonds table',()=>{
  const T=B.T,chars=P.CHARS,allies=P.COMPANION_IDS.map(id=>chars.find(c=>c.id===id)),roles=allies.map(c=>c.companion);
  const bonus=allies.flatMap(c=>[false,true].map(l=>[c,B.bonusFor(c.id,l)]));
  const titles=k=>chars.map(c=>[B.SCENES[c.id].r[k].t]);
  const samples=table(T,{
    friendChoice:chars.flatMap(c=>B.SCENES[c.id].f.map((s,i)=>[i+1,s.t])),
    friendMeta:[['Rachid Sorel',T.tiers.amitie,1],['Maëlle Darse',T.tiers.loyaute,4],['Lina Azur',T.tiers.scellee,5]],
    friendGain:B.CONFIG.gain.map(g=>[g.trust,g.respect]),
    friendLoyalAlly:roles.map(r=>[r]),friendLoyalFaction:Object.values(WD.FACTIONS).map(f=>[f.name]),
    'need.trust':[[5],[34]],'need.respect':[[10]],'need.romFriend':[[3],[4]],
    romAsk:[['Lina Azur']],romAskAgain:[['Lina Azur']],romDate:titles('rdv'),romNight:titles('nuit'),romMorning:titles('matin'),
    romEnd:[['Lina Azur']],romMeta:[['Lina Azur',1],['Lina Azur',4]],romAccepted:[['Lina Azur']],romTogether:[['Lina Azur']],
    romClosedByLimit:[['Lina Azur']],romClosedByFear:[['Lina Azur']],
    compCome:roles.flatMap(r=>[[r,''],[r,'Rachid Sorel']]),compJoin:bonus.map(([c,b])=>[c.name,c.companion,b.text]),compLine:roles.map(r=>[r]),
    compBonus:bonus.map(([,b])=>[b.role,b.text,b.loyal]),compService:allies.map(c=>[c.service.label]),
    compStays:[['Mina Sable']],compFollows:[['Mina Sable']],compDismissed:allies.map(c=>[c.name,c.where]),compCover:[['Mina Sable']],compBack:[['Mina Sable']],
    compLeft:[['Mina Sable']],compUnavailable:[['Mina Sable']],
    'bonus.maintenance':[[20],[30]],'bonus.pilotage':[[10],[15]],'bonus.reconnaissance':[[20],[30]],'bonus.soins':[[.5],[.75]],
    'bonus.réseau':[[.4,10],[.4*1.5,15]],'bonus.médiation':[[8],[12]],
    warn:[['Mina Sable']],'gone.trahison':[['Mina Sable']],'gone.menaces':[['Mina Sable']],
    codexScenes:[[0],[5]],codexGone:[[3,T.goneReason.trahison],[12,T.goneReason.menaces]],
    codexCompanion:Object.values(T.compStates).map(s=>['Rachid Sorel',s+'. '+T.compBonus('maintenance',T.bonus.maintenance(20),false).slice(0,-1)]),
    codexThreats:[[1],[2]]
  },['tiers.contact','codexRomance','romStatus.declined','romStatus.open','romStatus.together','romStatus.ended','romStatus.closed','romAvailable',
    'compStates.suit','compStates.attend','compStates.abri','compStates.dehors','compStates.rejoint','goneReason.trahison','goneReason.menaces']);
  covered(samples,'bonds T');
  // the composed text nodes of the Codex page and of the dialogue card
  const reasons=[T.need.gone,T.need.unmet,T.need.absent,T.need.fear,T.need.mission,T.need.trust(22),T.need.respect(10),T.need.gap,T.need.done,
    T.need.romFriend(3),T.need.romLimit,T.need.romClosed,T.need.romOff];
  covered([
    ...Object.values(T.tiers).filter(t=>t!=='contact').map(t=>['row',` — ${t} · ${T.codexScenes(2)} · ${T.codexThreats(2)}\n`]),
    ['row',` — ${T.tiers.contact} · ${T.codexScenes(0)}\n`],
    ...reasons.flatMap(r=>[['next',`${T.codexNext} : ${r}`],['romance',`${T.codexRomance} : ${r}`]]),
    ...Object.values(T.romStatus).map(s=>['romance',`${T.codexRomance} : ${s}${s===T.romStatus.open?' (3/4)':''}`]),
    ['romance',`${T.codexRomance} : ${T.romAvailable}`],['romance',`${T.codexRomance} : —`],
    ...bonus.flatMap(([c,b])=>Object.values(T.compStates).map(s=>['companion',`${T.codexCompanion(c.name,s)} ${T.compBonus(b.role,b.text,b.loyal)}`])),
    ...bonus.map(([,b])=>['roles',` (${b.role}) : ${b.text}`]),['table',T.codexBonusTable+' :'],
    ['card',`${T.tiers.amitie} · ${T.codexScenes(3)}`],['label',' '+T.optLabel],['meta',`Rachid Sorel · ${T.tiers.scellee}`]
  ],'bonds, nœuds composés');
  const c=B.canonSection();
  covered([c.title,c.lead,c.source,...c.entries.flatMap(e=>[e.title,e.text])].map(s=>['canon',s]),'bonds canon');
});

test('coverage: every string and template of the combat table',()=>{
  const T=C.T,types=Object.values(T.types),levels=Object.values(T.levels);
  const resist=Object.values(C.RESIST).map(r=>Object.entries(r).map(([t,v])=>T.resistItem(T.types[t],Math.round(v*100))).join(', '));
  const samples=table(T,{
    typeLine:types.map(t=>[t]),resistLine:resist.map(r=>[r]),resistItem:C.TYPES.map(t=>[T.types[t],12]),capNote:[[Math.round(C.RESIST_CAP*100)]],
    levelSet:levels.map(l=>[l]),neutralisedRep:[['Phocée Libre'],['']],pNonLethal:[[50,'Vigile, Ancre']],pPrices:[[C.INCOME.job,C.INCOME.start]],
    current:levels.map(l=>[l]),pSilhouettes:[[C.SIL_IDS.length]]
  },['types.emp','levels.standard','levels.revenant','codexLabel','thType','thProtection','hProtections','hSilhouettes','cr','crBible',
    ...T.canon.map((row,i)=>`canon[${i}][1]`)]);
  covered(samples,'combat T');
  covered([...resist.map(r=>['cellule',r]),['protections',`${T.pProtections} ${T.capNote(30)}`],['difficulté',T.pDifficulty+' '],
    ...Object.values(C.LEVELS).flatMap(l=>[l.damage-1,l.detect-1,l.debt]).filter(v=>v).map(v=>['pct',(v>=0?'+':'−')+Math.abs(Math.round(v*100))+' %']),
    ['raison','neutralisation sans mort'],['label',T.optLabel+' ']],'combat, nœuds composés');
  clean([['cr',T.cr(90)],['cr bible',T.crBible(180)],...['types.emp','levels.standard','levels.revenant','codexLabel','thType','thProtection','hProtections','hSilhouettes']
    .map(p=>[p,p.split('.').reduce((o,k)=>o[k],T)])],'combat, mots identiques');
  const c=C.canonSection();
  covered([c.title,c.lead,c.source,...c.entries.flatMap(e=>[e.title,e.text])].map(s=>['canon',s]),'combat canon');
});

test('coverage: every string and template of the garage table',()=>{
  const T=G.T,sold=G.saleList(A.BIBLE_VEHICLES),v=sold[0];
  assert.ok(sold.length>=13);
  const NATIVE={courierBike:'moto de coursier',streetBike:'moto urbaine',micro:'micro-citadine',sedan:'berline',medevac:'navette médicale',
    security:'intercepteur de sécurité',cargoTruck:'camion cargo',taxi:'taxi autonome',boat:'vedette',airVan:'aéro-fourgon',cruiserBike:'moto grand tourisme',
    service:'véhicule de service',rover:'rover technique'}; // VEHICLE_TYPE_LABELS of the native game, for the kinds of the bible models
  for(const x of sold)assert.ok(NATIVE[x.kind],'type natif sans libellé : '+x.kind);
  const refusals=[T.refuse.notOwned,T.refuse.busy,T.refuse.dead,T.refuse.driving,T.refuse.alert,T.refuse.combat,T.refuse.pending,T.refuse.interior,T.refuse.near,
    T.refuse.emptyBattery,...Object.values(T.refuse.noSpot)];
  const samples=table(T,{
    garageIntro:[[sold.length]],garageReal:[['osm/node/4242']],recharge:sold.map(x=>[x.name,34]),rechargeDone:[[v.name,34]],rescue:sold.map(x=>[x.name,102]),
    rescueDone:[[v.name,102]],modelStats:sold.map(x=>[x]),modelNative:sold.map(x=>[NATIVE[x.kind]]),buy:[[600]],
    bought:[[v.name,600]],boughtDepot:[[v.name,600]],noCredits:[[600]],hudBattery:[[v.name,14]],lowBattery:[[v.name,15]],limp:[[v.name]],empty:[[v.name]],
    panelBattery:[[80]],'panelWhere.away':[[T.cellLabel('V52-MC-42')]],'panelWhere.coming':[[12]],summonStart:[[v.name,15]],summonArrived:[[v.name,9]],
    summonCancelled:[[v.name]],summonWaiting:refusals.map(r=>[v.name,r]),summonDropped:refusals.map(r=>[v.name,r]),
    taxiIntro:[[G.CONFIG.taxiBase,G.CONFIG.taxiPerCell]],taxiGo:[[T.cellLabel('V52-MC-42'),41]],taxiDone:[[T.cellLabel('V52-MC-W03-S00'),41]],
    tramLabel:[['Joliette']],tramIntro:[['Joliette',G.CONFIG.tramTicket]],tramSource:[['osm/way/77']],tramDone:[['Joliette',12]],tramPanel:[[2,7]],
    traced:[[T.cellLabel('V52-MC-42')]],garageRow:[[T.cellLabel('V52-MC-42'),3]],cellLabel:[['V52-MC-42'],['V52-MC-E06-N05']],codexCounts:[[9,7]]
  },['tone.tram','panelTaxi','panelTram','saleLine','modelMeta','tramGo']);
  covered(samples,'garage T');
  covered([...sold.map(x=>['saleLine',T.saleLine(x,x.price)+' · '+T.owned]),['prompt','[E] '+T.garageLabel],['prompt','[E] '+T.tramLabel('Joliette')],['page',`${T.next} (1/3)`],
    ['hud',`${v.name} · ${T.panelWhere.coming(7)}`],['flotte',`${T.panelBattery(80)} · ${T.panelWhere.here}`],['codex',`${T.owned} · 80 %`],
    ['codex',`${T.panelTram} : Joliette · Arenc`],['codex',`${T.panelTram} : —`],
    ...['Modèle','Type natif','Autonomie','Prix','Livraison','Flotte'].map(h=>['th',h]),...Object.values(NATIVE).map(l=>['type natif',l])],'garage, nœuds composés');
  clean([...sold.flatMap(x=>[['saleLine',T.saleLine(x,x.price)],['modelMeta',T.modelMeta(x)]]),['tramGo',T.tramGo('Joliette',12)],['tone',T.tone.tram],['panel',T.panelTaxi],['panel',T.panelTram]],'garage, noms propres');
});

test('coverage: every string and template of the world table',()=>{
  const T=WD.T,f=WD.fmt,K=WD.CONFIG,S=K.squads;
  const beast=id=>W.BEASTS.find(b=>b.id===id),guards=WD.GUARDS.map(gd=>beast(gd.beast)),aqua=WD.AQUATICS.map(a=>beast(a.beast));
  const sectors=Object.values(WD.SECTORS).map(s=>s.name),factions=Object.values(WD.FACTIONS).map(x=>x.name),events=A.EVENTS.map(e=>e.name);
  const shifts=[1.03,.97,1.1,.9].map(WD.shiftText),diag=[T.diagNoEvent,...events.map(name=>f(T.diagEvent,{name}))];
  const V={ // values of each template, as the runtime fills them
    hudBeacon:[{label:f(T.beaconOps,{id:'O03'}),dist:42},{label:f(T.beaconBrief,{id:'O12'}),dist:7},{label:T.beaconProof,dist:120},{label:T.beaconEvent,dist:3}],
    bannerTitle:sectors.map(name=>({name})),bannerDominant:factions.map(faction=>({faction})),bannerContested:[{faction:'SÔMA Concessions',home:'Phocée Libre'}],
    bannerIdx:[{tension:40,confiance:60,controle:45,acces:55,disponibilite:50}],bannerPrice:[T.priceNormal,...shifts].map(shift=>({shift})),
    shopLine:[T.priceNormal,...shifts].map(shift=>({name:'Aubagne Forge',faction:'SÔMA Concessions',shift})),domChange:[{name:'Corniche Haute',faction:'Cellule NULL'}],
    beaconOps:[{id:'O03'}],squadLabel:WD.SQUADS.map(q=>({name:q.name})),guardLabel:guards.map(b=>({name:b.name})),aquaLabel:aqua.map(b=>({name:b.name})),
    squadTitle:WD.SQUADS.map(q=>({name:q.name})),squadLine:WD.SQUADS.map(q=>({chief:q.chief,role:q.role,maker:q.maker})),
    squadGoal:WD.SQUADS.map(q=>({goal:q.goal,roe:q.roe})),squadMorale:T.morale.map(morale=>({morale,control:52,alive:2,total:3})),
    squadHostileWanted:[{level:2}],squadSurrender:[{fee:S.fine}],squadProvoked:WD.SQUADS.map(q=>({name:q.name})),
    licOk:[{relief:''},{relief:f(T.licRelief,{n:S.licenceRelief})}],licFail:[{reason:A.licenceCheck([],0).reason,n:S.licenceHeat},{reason:'',n:S.licenceHeat}],
    healAsk:[{fee:S.healFee,n:S.heal}],healOk:[{n:30,fee:S.healFee}],diagAsk:[{fee:S.diagFee,n:S.diagEnergy}],
    diagOk:diag.map(event=>({n:15,fee:S.diagFee,event})),diagFull:diag.map(event=>({event})),diagEvent:events.map(name=>({name})),
    restAsk:[{n:S.rest}],restOk:[{n:6}],passAsk:[{fee:S.passFee}],regAsk:[{fee:S.regulFee}],
    guardLine:WD.GUARDS.map(gd=>({...beast(gd.beast),post:gd.post})),guardRule:guards,guardSeen:guards,
    guardSummons:guards.map(b=>({name:b.name,s:K.guards.summons})),guardTrespass:guards.map(b=>({name:b.name})),guardAttacked:guards.map(b=>({name:b.name})),
    guardCalm:guards.map(b=>({name:b.name})),aquaLine:aqua.map(b=>({...b,dist:6})),
    aquaRule:WD.AQUATICS.map(a=>({rule:f(T['rule'+a.beast],{r:K.aqua.medusaRange})})),aquaSeen:aqua,medusa:[{n:K.aqua.medusaDrain}],
    codexLead:[{step:K.influence.step}],codexHome:factions.map(home=>({home})),codexPrice:[{p:3,cap:10}],codexSquadsLead:[{high:S.high,wanted:S.wantedLevel}],
    presence:[{p:45,n:2}]};
  const skip=['priceNormal','beaconBrief','beaconQuest','licRelief','guardTitle','aquaTitle','ruleB06','ruleB13','ruleB14','ruleB18','morale[0]','morale[1]','morale[2]',
    'codexCols[2]'];
  const samples=[],missing=[],unused=new Set([...Object.keys(V),...skip]);
  (function walk(o,p){
    if(typeof o==='string'){unused.delete(p);if(skip.includes(p))return;
      if(V[p])V[p].forEach((v,i)=>samples.push([`${p}#${i}`,f(o,v)]));else if(/\{\w+\}/.test(o))missing.push(p);else samples.push([p,o]);}
    else if(Array.isArray(o))o.forEach((x,i)=>walk(x,`${p}[${i}]`));
    else for(const [k,v] of Object.entries(o))walk(v,p?`${p}.${k}`:k);
  })(T,'');
  assert.deepEqual(missing,[],'modèles de T sans exemple');assert.deepEqual([...unused],[],'exemples ou exclusions sans entrée dans T');
  covered(samples,'world T');
  covered([
    ...WD.SQUADS.flatMap(q=>[['prompt','[E] '+f(T.squadLabel,{name:q.name})],['service',q.service],['roe',q.roe],...(/^Chef/.test(q.chief)?[['chef',q.chief]]:[]),['rôle',`rôle : ${q.role}`]]),
    ...aqua.map(b=>['prompt','[E] '+f(T.aquaLabel,{name:b.name})]),...guards.map(b=>['prompt','[E] '+f(T.guardLabel,{name:b.name})]),
    ...[...WD.GUARDS,...WD.AQUATICS].flatMap(e=>[['où',` — ${e.where}`],['où',` — ${e.where} ✓`],['bestiaire',`Rencontre en jeu : ${e.where} · scanner`]]),
    ['humeur',`${T.squadMoodHostile}`],['humeur',T.guardMoodHostile],['ton','reddition'],['ton','identité'],['raison','contrôle de licence défavorable'],
    ['poste',WD.GUARDS[0].post],['codex',`${T.codexTitle}`]],'world, nœuds composés');
  clean([...WD.SQUADS.map(q=>['chef',q.chief]),...sectors.map(s=>['secteur',s]),...factions.map(x=>['faction',x]),['méta',`B06 · Vieux-Port`],['beacon',T.beaconBrief],['beacon',T.beaconQuest],
    ['col',T.codexCols[2]],['poste',WD.GUARDS[1].post]],'world, noms propres');
  const c=WD.canonSection();
  covered([c.title,c.lead,c.source,...c.entries.flatMap(e=>[e.title,e.text])].map(s=>['canon',s]),'world canon');
});

test('a whole-string pattern never swallows a line made of segments',()=>{
  // every pattern of this dictionary that accepts a name stops at a separator
  for(const s of ['Rachid Sorel vous suit. · autre segment','Mistral R acheté · −600 CR · enregistré dans la flotte','Cellule NULL domine · Phocée Libre domine']){
    const out=en(s);assert.ok(out.includes(' · '),out);assert.equal(out.split(' · ').length,s.split(' · ').length);
  }
  assert.equal(en('Rachid Sorel vous suit. · autre segment'),'Rachid Sorel is following you. · autre segment');
});

test('French stays the source: nothing changes in French',()=>{
  assert.equal(I.translate(B.T.optNote,'fr'),B.T.optNote);
  assert.equal(I.translate(G.T.recharge('Mistral R',34),'fr'),'Recharger Mistral R · 34 CR');
  assert.equal(I.translate('SECTEUR · Vieux-Port Vertical','fr'),'SECTEUR · Vieux-Port Vertical');
});

test('art wave billboards: titles of the new ads and notices of the new counter-ads',()=>{
  const BB=require(path.join(SRC,'billboards-runtime.js'));
  const ads=['pub-garage-azur','pub-tram-phoceen','pub-taxi-azur','pub-zinc-lacydon','pub-salle-des-bornes','pub-euromed-recrutement',
    'pub-neutralisation','pub-sodium-recharge','pub-permanence-recours'];
  for(const id of ads)assert(BB.PUBS.some(p=>p.image===id),id);
  // Brand names stay French; « Salle des Bornes du Quai » is translated by i18n-en-places.js (not loaded here).
  const brands=['Tram Phocéen','Taxi Azur','Le Zinc du Lacydon','Salle des Bornes du Quai'],titles=ads.map(id=>['titre',BB.titleOf(id)]);
  covered(titles.filter(([,t])=>!brands.some(b=>t.endsWith(b))),'titres');
  for(const b of brands)assert.equal(en('Publicité — '+b),'Ad — '+b);
  const notices=Object.keys(BB.COUNTER).map(id=>['contre-pub','CONTRE-PUB · '+BB.titleOf(id)+' détournée · déjà comptée aujourd’hui']);
  // Ad names kept as brands (i18n-en-core.js) may hold French words.
  covered(notices.filter(([,t])=>!/Clinique de la Corniche|Cadastre des corps/.test(t)),'contre-pubs');
  for(const [,s] of notices)assert.match(en(s),/^COUNTER-AD · (Ad|Poster) — .+ hijacked · already counted today$/);
  assert.equal(en('CONTRE-PUB · Publicité — Euromed recrute détournée · déjà comptée aujourd’hui'),'COUNTER-AD · Ad — Euromed Is Hiring hijacked · already counted today');
});
