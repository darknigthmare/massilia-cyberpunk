'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const SRC=path.join(__dirname,'../../src/v79');
const I=require(path.join(SRC,'i18n-runtime.js'));
const before=I.status();
require(path.join(SRC,'i18n-en-core.js'));
const after=I.status();
const tr=s=>I.translate(s,'en');

// Fiction proper names, real places and words spelled the same in English: allowed to stay as they are.
const SAME=new Set(['SÔMA Concessions','Directoire Euromed','Phocée Libre','Réseau Velours','Chirurgiens de Craie','Maison d’If','Chœur du Mistral',
  'Cellule NULL','KŌSA','Couronne Phocéenne','Corniche Haute','Vieux-Port Vertical','Docks de Velours','Aubagne Forge','Prison d’If','Calanques Noires',
  'Station Zéro','Néo-Massilia','Néo-Massilia, 2197','Passage Hikari','SÔMA','CODEX','Factions','Canon','Interface','Soma','Situation','Possible',
  'Hostile','Favorable','hostile','favorable','pause','fiction','Tension +12','NULL/Phocée Libre +1','SÔMA −1','Hostile → Favorable','Favorable → Hostile',
  // ad and place names kept as brands
  'Cadastre des corps','Cantine zéro','Clinique de la Corniche','Entrepôt 7','Cyberdeck Cortex','Mobilité Belvédère','Noyau vénus','Radio canebière 88.2',
  'Résidence vallon','Siège de SÔMA Concessions','Chambre Civique des Recours','Noyau VÉNUS','Refuge des Noms','Clinique des Craies','Halle de la Criée Haute',
  'Clinique Belvédère','Éva Giraud','Mireille Cassar','Sofia Amari','Marin Rojas','Yacine Lacydon','Ariane Belvédère']);
const SEP=/( · | — | \| |\n)/;
const NEUTRAL=/^[\d\s+−\-.,%\/:→≥()*·—●◐◔○◆⚠A-Z]*$/; // numbers, symbols, bare capitals (keys, ids)
function left(text){ // French parts left untranslated in a displayed string
  const core=String(text).trim();if(!core||tr(core)!==core||SAME.has(core))return [];
  return core.split(SEP).map(p=>p.trim()).filter(p=>p&&!SEP.test(' '+p+' ')&&tr(p)===p&&!SAME.has(p)&&!SAME.has(p.replace(/^· /,''))&&!NEUTRAL.test(p));
}
function assertCovered(list,label){
  const missing=[...new Set(list.flatMap(left))];
  assert.deepEqual(missing,[],label+' — untranslated: '+missing.join(' | '));
}
const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
const textNodes=html=>html.split(/<[^>]+>/).map(decode).map(s=>s.trim()).filter(Boolean);

test('register added entries and every pattern compiles',()=>{
  assert.ok(after.entries-before.entries>400,'entries: '+(after.entries-before.entries));
  assert.ok(after.patterns-before.patterns>60,'patterns: '+(after.patterns-before.patterns));
  const src=fs.readFileSync(path.join(SRC,'i18n-en-core.js'),'utf8');
  const start=src.indexOf('},[\n');assert.ok(start>0);
  const rules=[...src.slice(start).matchAll(/^    \[("(?:[^"\\]|\\.)*"|'[^']*'),/gm)].map(m=>m[1][0]==='"'?JSON.parse(m[1]):m[1].slice(1,-1));
  assert.equal(rules.length,after.patterns-before.patterns,'a pattern failed to compile or to register');
  for(const r of rules){assert.doesNotThrow(()=>new RegExp(r));assert.match(r,/^\^.*\$$/,'anchored: '+r);}
});

test('the file keeps the build hooks out and has no useless or duplicate key',()=>{
  const src=fs.readFileSync(path.join(SRC,'i18n-en-core.js'),'utf8');
  for(const bad of ['</script','function interact(','function nearest(','function announce(','id="pause"','const V29_DATA='])
    assert.ok(!src.toLowerCase().includes(bad.toLowerCase()),bad);
  const body=src.slice(src.indexOf("I.register('en',{"),src.indexOf('},[\n'));
  const keys=[];
  for(const line of body.split('\n').slice(1)){
    const m=/^    ("(?:[^"\\]|\\.)*"|'[^']*'):("(?:[^"\\]|\\.)*"|'[^']*'),$/.exec(line);if(!m){assert.equal(line.trim(),'',line);continue;}
    const un=x=>x[0]==='"'?JSON.parse(x):x.slice(1,-1),k=un(m[1]),v=un(m[2]);
    assert.notEqual(k,v,'identity entry: '+k);assert.ok(v.length>0);keys.push(k);
  }
  assert.equal(new Set(keys).size,keys.length,'duplicate key');
  assert.equal(keys.length,after.entries-before.entries);
});

test('real strings: interface, notices, interpolations and segmented lines',()=>{
  const cases=[
    ['Fermer','Close'],
    ['Codex · canon et factions','Codex · canon and factions'],
    ['Astuce · Accroupi, vos pas portent moins loin.','Tip · Crouched, your footsteps carry less far.'],
    ['Réputation du district : +3 · allié','District reputation: +3 · allied'],
    ['Réputation : -6 · hostile','Reputation: -6 · hostile'],
    ['Marseille réelle · connexion physique rétablie','Real Marseille · physical connection restored'],
    ['CYBERESPACE · NÉO-MASSILIA SIMULÉE','CYBERSPACE · SIMULATED NÉO-MASSILIA'],
    ['Neutre → Méfiant','Neutral → Wary'],
    ['Phocée Libre · Allié · prix −10 %','Phocée Libre · Allied · prices −10%'],
    ['SÔMA Concessions refuse de vous servir (réputation Hostile).','SÔMA Concessions refuses to serve you (Hostile reputation).'],
    ['Contact : Dr Maëlle Vernier','Contact: Dr Maëlle Vernier'],
    ['Réputation +3 · Cellule NULL −2 · dette 14','Reputation +3 · Cellule NULL −2 · debt 14'],
    ['Origine inconnue · valeurs par défaut','Unknown origin · default values'],
    ['8 · Contre-pub · Publicité — Bail d\'éveil · 10 énergie · PRÊT','8 · Counter-ad · Ad — Wake lease · 10 energy · READY'],
    ['CONTRE-PUB · liaison 45 %','COUNTER-AD · link 45%'],
    ['CONTRE-PUB · liaison avec Publicité — Tampon mnésique','COUNTER-AD · linking to Ad — Mnemonic buffer'],
    ['CONTRE-PUB · Publicité — Bail somatique détournée · NULL/Phocée Libre +1 · SÔMA −1','COUNTER-AD · Ad — Somatic lease hijacked · NULL/Phocée Libre +1 · SÔMA −1'],
    ['CONTRE-PUB · Affiche — SÔMA Concessions détournée · aucun panneau illustré ici · déjà comptée aujourd’hui','COUNTER-AD · Poster — SÔMA Concessions hijacked · no illustrated panel here · already counted today'],
    ['Contre-pub interrompue · touche relâchée','Counter-ad interrupted · key released'],
    ['Contre-pub · 10 énergie · touche 8','Counter-ad · 10 energy · key 8'],
    ['Charge cyberdeck insuffisante · 35 requise.','Not enough cyberdeck charge · 35 required.'],
    ['ALERTE 2/5 · piratage d’un affichage public','ALERTE 2/5 · hacking a public display'],
    ['BAIL SÔMA · ÉCHÉANCE PROCHE · 4 h · seuil 60','SÔMA LEASE · PAYMENT DUE SOON · 4 h · threshold 60'],
    ['BAIL SÔMA · DÉFAUT · recouvreurs · reprise possible dans 3 h','SÔMA LEASE · DEFAULT · collectors · repossession possible in 3 h'],
    ['Dette corporelle : 42 / 100 · seuil de recouvrement : 60.','Bodily debt: 42 / 100 · collection threshold: 60.'],
    ['Augmentations sous bail : Bras Kestrel, Puce Atlas · capital restant 27.','Leased augmentations: Bras Kestrel, Puce Atlas · principal remaining 27.'],
    ['Payer 15 points — 90 crédits','Pay 15 points — 90 credits'],
    ['Financer — Bras Kestrel (dette +12)','Finance — Bras Kestrel (debt +12)'],
    ['Bras Kestrel sous bail SÔMA · dette +12 · échéance dans 18 h · Pourquoi posséder un bras quand vous pouvez en louer l’usage ?',
     'Bras Kestrel on SÔMA lease · debt +12 · due in 18 h · Why own an arm when you can rent the use of one?'],
    ['Échéance reportée de 12 h. SÔMA Pay : payez partout. Nous savons déjà où vous êtes.','Due date pushed back 12 h. SÔMA Pay: pay anywhere. We already know where you are.'],
    ['Échéance reportée de 12 h. SÔMA Concessions — Votre corps, notre savoir-faire. Le vôtre, notre garantie.',
     'Due date pushed back 12 h. SÔMA Concessions — Your body, our expertise. Yours, our collateral.'],
    ['Tension +12 · mémoire −4 · dette -6.','Tension +12 · memory −4 · debt -6.'],
    ['Balise du bail lue à l’entrée du secteur · 3 recouvreurs SÔMA en route vers votre dernière position connue.',
     'Lease beacon read at the sector entrance · 3 SÔMA collectors on their way to your last known position.'],
    ['Jardin des Lanternes · les recouvreurs SÔMA restent dehors.','Jardin des Lanternes · the SÔMA collectors stay outside.'],
    ['Le bail en clair · GPS NULL','The Lease in Plain Text · GPS NULL'],
    ['Scanner le QR — tract de la Cellule NULL','Scan the QR code — Cellule NULL leaflet'],
    ['ACTE IV · ÉPILOGUE','ACT IV · EPILOGUE'],
    ['Approche discrète · accroupi · 3,5 s','Stealth approach · crouched · 3.5 s'],
    ['4 garde(s) debout · la garde vous cherche. Charge cyberdeck : 62.','4 guard(s) standing · the guards are searching for you. Cyberdeck charge: 62.'],
    ['Fermé · Imposer le rachat des baux par leurs locataires — Phocée Libre (Vieux-Port) ≥ 2 (actuel 0) ou Réseau Velours ≥ 2 (actuel -1).',
     'Closed · Force the buy-back of the leases by their tenants — Phocée Libre (Vieux-Port) ≥ 2 (currently 0) or Réseau Velours ≥ 2 (currently -1).'],
    ['Le Passage Hikari propose son relais : les développeurs de KŌSA partagent la charge de l’intrusion. Réputation KŌSA 3 (seuil 2).',
     'The Passage Hikari offers its relay: KŌSA’s developers share the load of the intrusion. KŌSA reputation 3 (threshold 2).'],
    ['Soutien KŌSA · pirater avec le relais du Passage Hikari · 15 charge · 3 s','KŌSA support · hack through the Passage Hikari relay · 15 charge · 3 s'],
    ['Relais piraté avec l’appui de KŌSA · la synchronisation des baux est suspendue','Relay hacked with KŌSA’s support · the lease synchronization is suspended'],
    ['Réputation : station +3, couronne -3, port +1. Le dossier est clos ; il ne sera pas payé une seconde fois.',
     'Reputation: station +3, couronne -3, port +1. The file is closed; it will not be paid a second time.'],
    ['Détection · ◐ CONTACT ROMPU · recherche probable','Detection · ◐ CONTACT BROKEN · search likely'],
    ['· prise en charge — la neutralisation fait partie des étapes','· supported — neutralization is part of the steps'],
    ['115 %','115%'],
    ['Lieu découvert — Station Zéro · Cellule NULL','Place discovered — Station Zéro · Cellule NULL'],
    ['Examiner — Cadastre des corps','Examine — Cadastre des corps'],
    ['Plongée · Station Zéro — extérieur (cyberespace)','Dive · Station Zéro — extérieur (cyberspace)'],
    ['Plonger dans Chambre Civique des Recours','Dive into Chambre Civique des Recours'],
    ['fiction · recouvre Gare de Marseille-Saint-Charles','fiction · overlays Gare de Marseille-Saint-Charles'],
    ['Cellule réelle V52-MC-14 · Recouvre : Gare de Marseille-Saint-Charles (osm/way/67708158) · Cyberespace : Station Zéro',
     'Real cell V52-MC-14 · Overlays: Gare de Marseille-Saint-Charles (osm/way/67708158) · Cyberspace: Station Zéro'],
    ['Opération « Le bail du réel » — étape 1 : Copier le registre des baux d’éveil au Cadastre des corps',
     'Operation “The Lease on the Real” — step 1: Copy the wake-lease register at the Cadastre des corps'],
    ['Faction : Cellule NULL · contact : Mireille Cassar, coordination tactique NULL.','Faction: Cellule NULL · contact: Mireille Cassar, NULL tactical coordination.'],
    ['Recouvre : La Criée (osm/way/70058140, cellule V52-MC-W03-S03). Lieu de fiction posé sur un bâtiment réel ; « Afficher les lieux réels » (Options) retire la surcouche.',
     'Overlays: La Criée (osm/way/70058140, cell V52-MC-W03-S03). A fictional place laid over a real building; “Show the real places” (Options) removes the overlay.'],
  ];
  for(const [fr,en] of cases)assert.equal(tr(fr),en,fr);
  assert.equal(I.translate(cases[1][0],'fr'),cases[1][0]);
  assert.equal(tr('  Fermer\n'),'  Close\n');
});

test('codex, cyberspace and factions tables are covered',()=>{
  const C=require(path.join(SRC,'codex-runtime.js')),Y=require(path.join(SRC,'cyberspace-runtime.js')),F=require(path.join(SRC,'factions-runtime.js'));
  assertCovered(C.factions.flatMap(f=>[f.lore,f.role,f.faction,f.place]),'codex factions');
  const tips=new Set();for(let i=0;i<400;i++)tips.add(C.loadingFor(null,'seed'+i).tip);
  assert.equal(tips.size,6);assertCovered([...tips],'loading tips');
  assertCovered([-6,-3,0,3,6].map(C.standing),'codex standing');
  assertCovered([{busy:true},{alive:false},{alive:true,driving:true}].map(Y.refusal),'cyberspace refusals');
  assertCovered(F.tiers.map(t=>t.label),'tiers');
  assertCovered(F.tiers.flatMap(a=>F.tiers.filter(b=>b!==a).map(b=>`${a.label} → ${b.label}`)),'tier changes');
  assertCovered(F.origins.map(o=>o.text),'origins');
  assertCovered([F.serviceRefusal('port',-9),F.serviceRefusal('ailleurs',-9)],'service refusal');
});

test('netrun reasons and billboard titles are covered',()=>{
  const N=require(path.join(SRC,'netrun-runtime.js')),B=require(path.join(SRC,'billboards-runtime.js'));
  assertCovered([...Object.values(N.REASONS),N.PROGRAM.name,N.EFFECTS.heatReason],'netrun');
  // Pictures of the December 2026 art wave (new ads and counter-ads) are translated by i18n-en-wave.js (tested there).
  const WAVE_ADS=new Set(['pub-garage-azur','pub-tram-phoceen','pub-taxi-azur','pub-zinc-lacydon','pub-salle-des-bornes','pub-euromed-recrutement',
    'pub-neutralisation','pub-sodium-recharge','pub-permanence-recours']);
  const WAVE_COUNTERS=new Set(['pub-recouvrement-amiable','pub-noyau-venus','pub-cadastre-des-corps','pub-cellule-neurale','pub-emploi-corps',
    'pub-assurance-continuite','pub-citoyennete-premium','pub-securite-trame','pub-voisins-vigilants','pub-location-emotions','affiche-directoire-euromed',
    'affiche-maison-dif','pub-euromed-recrutement','pub-neutralisation']);
  const images=[...B.PUBS.map(p=>p.image).filter(i=>!WAVE_ADS.has(i)),...Object.values(B.AFFICHES)];
  assert.equal(images.length,40);
  assertCovered(images.map(B.titleOf),'billboard titles');
  // every picture with a counter-ad has its « … détournée » notice in English
  for(const image of Object.keys(B.COUNTER).filter(i=>!WAVE_COUNTERS.has(i))){
    const t=tr('CONTRE-PUB · '+B.titleOf(image)+' détournée · déjà comptée aujourd’hui');
    assert.match(t,/ hijacked · already counted today$/,image);assert.ok(!/détournée|Publicité|Affiche/.test(t),t);
  }
});

test('SÔMA lease, contract and Act IV texts are covered',()=>{
  const S=require(path.join(SRC,'soma-runtime.js')),A=require(path.join(SRC,'act4-runtime.js'));
  assertCovered([S.CONTRACT.title,S.CONTRACT.brief,S.CONTRACT.completion,...S.CONTRACT.stepLabels,...S.ADS,...S.ADS.map(a=>`« ${a} »`),
    ...Object.values(S.RENEGOTIATIONS).map(r=>r.label)],'soma tables');
  const active=S.finance(S.fresh(),{id:'x',name:'Bras Kestrel',price:400},10,30).lease;
  const fled=S.flee(active,'station').lease;
  assertCovered([
    S.finance(S.fresh(),{id:'x',name:'Bras Kestrel',price:400},10,30).reason,S.finance(fled,{id:'y'},10,30).reason,S.finance(active,null,10,30).reason,
    S.finance(active,{id:'x'},10,30).reason,S.finance(active,{id:'z',price:600},90,30).reason,
    S.pay(active,0,500,31).reason,S.pay(active,40,1,31).reason,S.pay(active,40,500,31).reason,S.settle(active,40,5000,31).reason,S.settle(S.fresh(),0,0,31).reason,
    S.renegotiate(S.fresh(),'avenant',31).reason,S.renegotiate(active,'x',31).reason,S.renegotiate(active,'clauses',31).reason,S.renegotiate(active,'avenant',31).reason,
    S.renegotiate({...active,renegotiations:5},'avenant',31).reason,S.flee(S.fresh(),'station').reason,S.flee(active,'port').reason,S.flee(active,'station').reason,
  ],'soma rule messages');
  for(const ad of S.ADS)assert.notEqual(tr('Échéance reportée de 12 h. '+ad),'Échéance reportée de 12 h. '+ad,ad);
  const op=A.OPERATION;
  assertCovered([op.title,...op.intro,...op.steps.map(s=>s.label),...A.CHOICES.flatMap(c=>[c.label,...c.lines])],'act4 operation');
  assertCovered([A.KOSA.line,A.KOSA.epilogue,...A.CHOICES.flatMap(c=>A.epilogueLines(c.id,'kosa'))],'act4 KŌSA support');
  assertCovered([A.approachVerdict('combat',{guards:[{health:1}]}).reason,A.approachVerdict('stealth',{guards:[]}).reason,
    A.approachVerdict('stealth',{crouched:true,guards:[{health:1,state:'combat'}]}).reason,A.approachVerdict('hack',{guards:[],energy:1}).reason,
    A.approachVerdict('hack',{guards:[{health:1,state:'combat'}],energy:99}).reason,A.approachVerdict('x',{}).reason],'act4 verdicts');
  for(const c of A.CHOICES){
    const line=`Possible · ${c.label} — ${A.requirementText(c,()=>-3)}.`,en=tr(line);
    assert.ok(!/actuel| ou |toujours/.test(en),en);assertCovered([line],'act4 choice line');
  }
});

test('bible pages, detection line and the Act IV mission sheet are covered',()=>{
  const B=require(path.join(SRC,'bible-runtime.js')),A=require(path.join(SRC,'act4-runtime.js'));
  assertCovered(textNodes(B.canonHTML()),'canon page');
  assertCovered(textNodes(B.guideHTML()),'guide page');
  assertCovered(Object.values(B.DETECTION).map(d=>'Détection · '+d.mark+' '+d.label),'detection');
  assertCovered(Object.values(B.LABELS),'sheet labels');
  const zones={'couronne-low':'Couronne — Cadastre','couronne-annex':'Chambre Civique des Recours','couronne-interiorC':'Cœur du Protocole','couronne-high':'Passerelles du Directoire'};
  const sheet=B.missionSheet(B.operationSpec(A.OPERATION,{zones,district:'Couronne Phocéenne'}));
  assert.equal(sheet.ok,true);
  const nodes=textNodes(sheet.html),out=nodes.map(tr);
  assertCovered(nodes,'act4 sheet');
  assert.ok(out.includes('hold the extraction on site (3.2 s); hold the extraction on site (2.8 s); neutralize 4 units on site; settle the decision at the operations center; then hand-in of the proofs at the Station Zéro operations center.'));
  assert.ok(out.includes('1350 CR and 240 street cred, paid only once at the hand-in.'));
  assert.ok(out.some(t=>t.startsWith('Operation closed after the hand-in; one decision among: Make the simulation’s register public · ')));
  // Act III sequences (parent data): the proof and reaction lines are patterns
  const act3={id:'x',reward:760,cred:120,intro:['a'],steps:[{zone:'a',kind:'channel',duration:3.0,label:'l'},{zone:'b',kind:'drive',label:'l'},
    {zone:'b',kind:'combat',count:5,label:'l'},{zone:'c',kind:'choice',label:'l',choices:[['u','U']]}]};
  const spec=B.operationSpec(act3,{});
  assert.equal(tr(spec.preuve),'hold the extraction on site (3 s); enter the sector by vehicle through a road seam; neutralize 5 units on site; settle the decision at the operations center; then hand-in of the proofs at the Station Zéro operations center.');
  assert.equal(tr(spec.reactions),'escort of 5 units (b); perception by sight, noise and local radio.');
});

test('landmark texts and the Codex page « Lieux » are covered',()=>{
  const L=require(path.join(SRC,'landmarks-runtime.js')),S=require(path.join(SRC,'soma-runtime.js')),A=require(path.join(SRC,'act4-runtime.js'));
  assertCovered(L.LANDMARKS.map(l=>l.lore),'landmark lore');
  assertCovered(Object.values(L.FACTIONS).map(f=>f.role),'landmark roles');
  assertCovered([{busy:true},{alive:false},{alive:true,driving:true}].map(L.diveRefusal),'dive refusals');
  const rows=L.LANDMARKS.map(lm=>({name:lm.name,faction:L.FACTIONS[lm.district].faction,accent:'#59d9d2',cell:lm.cell,realName:lm.realName,target:lm.target,
    signOnly:false,zoneTitle:'Station Zéro',ops:L.operationsFor(lm.zone,[A.OPERATION],[S.CONTRACT])}));
  assert.ok(rows.some(r=>r.ops.length));
  for(const real of [false,true])assertCovered(textNodes(L.codexHTML(rows,real)),'codex lieux real='+real);
  assertCovered(rows.flatMap(r=>r.ops.map(L.operationLine)),'operation lines');
  for(const lm of L.LANDMARKS){const f=L.FACTIONS[lm.district],line=`Faction : ${f.faction} · contact : ${f.contact}, ${f.role}.`;
    assert.ok(tr(line).endsWith(', '+tr(f.role)+'.'),tr(line));}
});
