'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const SRC=path.join(__dirname,'../../src/v79');
const FILE=path.join(SRC,'i18n-en-catalogue.js');
const I=require(path.join(SRC,'i18n-runtime.js'));
const A=require(path.join(SRC,'arsenal-runtime.js'));
const W=require(path.join(SRC,'workshop-runtime.js'));

// Capture what the module registers, then register it for real in the shared runtime.
const captured={dict:null,rules:null};
const source=fs.readFileSync(FILE,'utf8');
new Function('window','globalThis',source)(
  {__SOMA_I18N79__:{register:(lang,dict,rules)=>{captured.lang=lang;captured.dict=dict;captured.rules=rules;}}},undefined);
const before=I.status();
globalThis.__SOMA_I18N79__=I;
require(FILE);
const en=s=>I.translate(s,'en');
const translated=s=>en(s)!==s;

// Names of the fiction (makers, models, places) and words spelled the same in English: kept as they are.
const PROPER=new Set([
  ...A.MAKERS.map(m=>m.name),...A.BIBLE_WEAPONS.map(w=>w.name),...A.WEAPON_DEFS.map(w=>w.name),
  ...A.BIBLE_VEHICLES.flatMap(v=>[v.name,v.brand]),'Mistral','Fanal','Suture',
  'port','Aubagne','Couronne','If','Calanques','Vieux-Port','Notre-Dame','Garlaban','Estaque','Corniche','La Ciotat','Cassis',
  'scooters, microcars, drones','tram, taxi, ferry','revolver','EMP','drone','robot','impact','standard','disruption','scan','semi','auto',
  'scooter','microcar','taxi','tram','skiff','submersible','compact','prestige','protection','service','transport','inspection','signal','maintenance',
  'Protection','Drones','Garage','Intervention','Atelier NULL des configurations (Station), Bourse de données VÉNUS','PRODUCTION_DATA_SPEC.md, EQUIPMENT_BIBLE.md § Atelier, BESTIARY_BIBLE.md']);
function covered(labels,where){
  const missing=[...new Set(labels)].filter(s=>typeof s==='string'&&s&&!PROPER.has(s)&&!translated(s));
  assert.deepEqual(missing,[],`${where} : libellés sans traduction`);
}

test('the module registers entries and compilable, anchored patterns',()=>{
  assert.equal(captured.lang,'en');
  const keys=Object.keys(captured.dict);
  assert.ok(keys.length>1000,`entries: ${keys.length}`);
  assert.ok(captured.rules.length>100,`patterns: ${captured.rules.length}`);
  for(const [k,v] of Object.entries(captured.dict)){assert.equal(typeof v,'string');assert.ok(v,'empty value for '+k);assert.notEqual(k,v,'key equals value: '+k);}
  for(const [re,out] of captured.rules){
    assert.equal(typeof re,'string');assert.equal(typeof out,'string');
    assert.ok(re.startsWith('^')&&re.endsWith('$'),'unanchored pattern '+re);
    assert.doesNotThrow(()=>new RegExp(re),re);
  }
  const after=I.status();
  assert.equal(after.entries-before.entries,keys.length);
  assert.equal(after.patterns-before.patterns,captured.rules.length);
});

test('build anchors and the script terminator never appear in the dictionary',()=>{
  for(const bad of ['</script','function interact(','function nearest(','function announce(','id="pause"','const V29_DATA='])
    assert.ok(!source.toLowerCase().includes(bad.toLowerCase()),bad);
  assert.ok(source.startsWith('/* SOMA v79 i18n — English dictionary:'));
});

test('real strings of the arsenal runtime',()=>{
  assert.equal(en('Garde-robe'),'Wardrobe');
  assert.equal(en('Événement en cours'),'Current event');
  assert.equal(en('Veste docker'),'Docker jacket');
  assert.equal(en('Gilet souple (Forge Phocéenne)'),'Soft vest (Forge Phocéenne)');
  assert.equal(en('Gabian Œil (drone d’observation)'),'Gabian Œil (observation drone)');
  assert.equal(en('Les protections spécialisées ne se cumulent pas : une seule à la fois (plafond commun).'),
    'Specialized protections do not stack: only one at a time (shared cap).');
  assert.equal(en(A.licenceCheck([],0).reason),'Insufficient license (score 0/2): the outfit is not convincing.');
  assert.equal(en(A.airRefusal({id:'mistral',phase:'active'},true)),'Mistral: take-off forbidden, air navigation restricted. Use land or sea routes.');
  assert.equal(en(A.wear({owned:['EQ001']},'EQ001').reason),'Docker jacket equipped');
  // interpolated numbers
  assert.equal(en('Crédits insuffisants (140)'),'Not enough credits (140)');
  assert.equal(en('Pièces possédées (3/34)'),'Pieces owned (3/34)');
  assert.equal(en('Montrer sa licence (tenue : score 1/2)'),'Show your license (outfit: score 1/2)');
  assert.equal(en('Reste 01:23 (heure de jeu).'),'01:23 left (game time).');
  // lines made of segments
  assert.equal(en('Veste docker acquise · 70 CR'),'Docker jacket acquired · 70 CR');
  assert.equal(en('GABIAN-9 acquise · 180 CR'),'GABIAN-9 acquired · 180 CR');
  assert.equal(en('EQ001 · Torse · Velours Libre'),'EQ001 · Torso · Velours Libre');
  assert.equal(en('ÉVÉNEMENT · Grève — '+A.EVENTS.find(e=>e.id==='greve').effect),
    'EVENT · Strike — Reduced stock: prices +20% at the district’s vendors.');
  assert.equal(en('Annonce · Marée dans 00:25 — '+A.EVENTS.find(e=>e.id==='maree').warn),
    'Announcement · High tide in 00:25 — Exceptional tidal coefficient: the low quays will soon be under water.');
  assert.equal(en('Événement : Secours (reste 00:40) · abri à 31 m'),'Event: Rescue (00:40 left) · shelter 31 m away');
  assert.equal(en('Événement : Contrôle de licence (reste 01:05) · contrôle à 9 m · résolu'),'Event: License check (01:05 left) · checkpoint 9 m away · resolved');
  assert.equal(en('Civils à l’abri · +80 CR (tenue médicale)'),'Civilians sheltered · +80 CR (medical outfit)');
  assert.equal(en('En jeu : GABIAN-9 · semi · dégâts 24 · 0.2 s entre tirs · chargeur 12/60 · portée 70 · recharge 1.2 s · 180 CR · non installée'),
    'In game: GABIAN-9 · semi · damage 24 · 0.2 s between shots · magazine 12/60 · range 70 · reload 1.2 s · 180 CR · not installed');
  assert.equal(en('Bible : 65 km/h · 1 place(s) · intégrité 80 · autonomie 35 min · 600 cr'),'Bible: 65 km/h · 1 seat(s) · integrity 80 · range 35 min · 600 cr');
  assert.equal(en('pistolet · fiable · —'),'pistol · reliable · —');
  assert.equal(en('Fabricant rattaché à : Chirurgiens de Craie · pas de réputation propre'),'Manufacturer attached to: Chirurgiens de Craie · no reputation of its own');
  assert.equal(en('  Garde-robe\n'),'  Wardrobe\n');
});

test('real strings of the workshop runtime',()=>{
  assert.equal(en('Atelier'),'Workshop');
  assert.equal(en('Pièce mécanique'),'Mechanical part');
  assert.equal(en('Pièce mécanique ×12'),'Mechanical part ×12');
  assert.equal(en('Hostiles à proximité : fabrication impossible pendant un engagement.'),'Hostiles nearby: crafting impossible during a fight.');
  assert.equal(en('Kit réparation légère'),'Light repair kit');
  assert.equal(en('Patch de blindage (consommable v28)'),'Armor patch (v28 consumable)');
  assert.equal(en('R01 · Kit réparation légère'),'R01 · Light repair kit');
  assert.equal(en('Atelier · 2 M · 13 s · fabriqué ×3'),'Workshop · 2 M · 13 s · crafted ×3');
  assert.equal(en('Atelier · Kit moteur : 19 s (composants réservés : 3 M + 1 E). Restez sur place.'),
    'Workshop · Engine kit: 19 s (components reserved: 3 M + 1 E). Stay where you are.');
  assert.equal(en('Atelier : Kit coque 4/22 s · restez sur place'),'Workshop: Hull kit 4/22 s · stay where you are');
  assert.equal(en('Fabrication annulée : vous avez quitté l’installation · composants rendus : 2 M'),
    'Crafting cancelled: you left the facility · components returned: 2 M');
  assert.equal(en('Coût : 2 M (vous avez 3 M + 1 E) · durée 13 s · installation : Atelier'),'Cost: 2 M (you have 3 M + 1 E) · duration 13 s · facility: Workshop');
  assert.equal(en('Composants insuffisants : 3 M + 1 E requis.'),'Not enough components: 3 M + 1 E required.');
  assert.equal(en('Observer — Goéland augmenté'),'Observe — Augmented Gull');
  assert.equal(en('drone · habitat : port · scan et alerte.'),'drone · habitat: port · scan and alert.');
  assert.equal(en('Intégrité 45 · énergie 60 · vitesse 3.2 · dégâts 0 · secours : retour station'),
    'Integrity 45 · energy 60 · speed 3.2 · damage 0 · fallback: return to station');
  assert.equal(en('Arrêt sécurisé (contre-jeu : liaison · 8 énergie)'),'Safe stop (counterplay: link · 8 energy)');
  assert.equal(en('Gabian vigie réparé (−1 M) · l’opérateur vous laisse 1 Composant électronique (E).'),
    'Gabian Lookout repaired (−1 M) · the operator leaves you 1 Electronic component (E).');
  assert.equal(en('Intégrité actuelle 45/45.'),'Current integrity 45/45.');
  assert.equal(en('Établi de garage — Atelier de la bible'),'Garage workbench — Bible workshop');
});

test('coverage: every label exported by the arsenal has a translation or is a listed proper name',()=>{
  covered(A.MAKERS.flatMap(m=>[m.name,m.role,m.products,
    `${m.name} — ${m.role}. Produits : ${m.products}. Proposition de la bible partagée (lot 03) : un fabricant n’est pas une nouvelle faction majeure.`,
    `Tenues : ${A.OUTFITS.filter(o=>o.maker===m.slug).map(o=>o.code+' '+o.model).join(', ')||'—'}`]),'fabricants');
  covered(A.BIBLE_WEAPONS.flatMap(w=>[w.name,w.family,w.spec]),'armes de la bible');
  covered(A.WEAPON_DEFS.flatMap(w=>[w.name,w.kind]),'armes natives');
  for(const w of A.WEAPON_DEFS)assert.equal(en(`${w.name} acquise · ${w.price} CR`),`${w.name} acquired · ${w.price} CR`);
  covered(A.DEVICE_DEFS.flatMap(d=>[d.name,d.text,`${d.name} acquis`,`${d.name} équipé`]),'appareils');
  covered(A.PROTECTION_DEFS.flatMap(p=>[p.name,`${p.name} acquis`,`${p.name} équipé`]),'protections');
  covered(A.BIBLE_VEHICLES.flatMap(v=>[v.name,v.type,v.special,v.brand]),'véhicules');
  covered(Object.values(A.NOT_PILOTABLE).map(s=>'Non pilotable dans cette édition : '+s),'véhicules non pilotables');
  assert.equal(A.OUTFITS.length,40);
  covered(A.OUTFITS.flatMap(o=>[o.name,A.effectText(o),`${o.name} acquise`,`${o.name} portée`]),'garde-robe');
  covered(['Tête','Torse','Jambes','Pieds','Accessoire'],'emplacements');
  assert.equal(A.EVENTS.length,8);
  covered(A.EVENTS.flatMap(e=>[e.name,e.warn,e.effect,e.solution,e.back,'Solution : '+e.solution,`${e.name} terminé`,
    `Événement : ${e.name} (reste 00:10)`,`Annonce : ${e.name} dans 00:25`,`${e.name} dans 00:25`]),'événements');
  covered(A.SQUADS.flatMap(q=>[q.name,q.role,q.maker,q.goal]),'escouades');
  const c=A.canonSection();
  covered([c.title,c.lead,c.source,...c.entries.flatMap(e=>[e.title,e.text])],'canon arsenal');
});

test('coverage: every label exported by the workshop has a translation or is a listed proper name',()=>{
  covered(W.COMPONENTS.flatMap(c=>[c.name,c.description,c.v29.category,`${c.name} démonté`,`${c.name} ×2`]),'composants');
  assert.equal(W.RECIPES.length,24);
  covered(W.RECIPES.flatMap(r=>[r.name,r.as,`Fabrication lancée : ${r.name}`,`Fabrication en cours : ${r.name}.`,`Atelier : ${r.name} 0/${W.duration(r)} s`]),'recettes');
  covered(Object.values(W.INSTALLATIONS).flatMap(v=>[v.label,v.places,`Installation requise : ${v.label} (${v.places}).`]),'installations');
  for(const bench of [null,...Object.keys(W.BENCH_INSTALLATIONS)])for(const shopId of [null,'workbench'])for(const zoneType of ['street','garage']){
    const list=W.installationsAt({bench,shopId,zoneType,driving:false}).map(k=>W.INSTALLATIONS[k].label).join(', ')||'aucune';
    assert.ok(translated('installations : '+list),'installations : '+list);
  }
  assert.equal(W.BEASTS.length,20);
  covered(W.BEASTS.flatMap(b=>[b.name,b.nature,b.habitat,b.behaviour,b.counter,b.fallback,`contre-jeu : ${b.counter}`,`secours : ${b.fallback}`,
    `${b.name} endommagé : fuite et demande d’assistance (${b.fallback}).`,`${b.name} observé`,`${b.name} réparé (−1 M)`]),'bestiaire');
  covered(W.ENCOUNTERS.map(e=>`Rencontre en jeu : ${e.where}${e.animal?' · faune : observer, effaroucher':' · scanner, réparer (si en panne), arrêt sécurisé'}`),'rencontres');
  covered(Object.values(W.CODEX_ONLY).map(s=>'Fiche seule : '+s),'fiches seules');
  const c=W.canonSection();
  covered([c.title,c.lead,c.source,...c.entries.flatMap(e=>[e.title,e.text])],'canon atelier');
});

test('French stays the source: nothing changes in French',()=>{
  assert.equal(I.translate('Garde-robe','fr'),'Garde-robe');
  assert.equal(I.translate('Atelier · 2 M · 13 s','fr'),'Atelier · 2 M · 13 s');
});
