'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const I=require('../../src/v79/i18n-runtime.js');
const O=require('../../src/v79/operations-runtime.js');
const P=require('../../src/v79/people-runtime.js');

const FILE=path.join(__dirname,'../../src/v79/i18n-en-world.js');
const SOURCE=fs.readFileSync(FILE,'utf8');
// The module is a browser script: run it against a root that holds the socle and, as in the game, the two runtimes.
const calls=[];
function load(root){
  const spy={...I,register:(lang,dict,rules)=>{calls.push({lang,dict:{...dict},rules:[...(rules||[])]});return I.register(lang,dict,rules);}};
  vm.runInNewContext(SOURCE,{window:{__SOMA_I18N79__:spy,...root}},{filename:FILE});
}
const before=I.status();
load({});                                            // runtimes not loaded yet: source texts and fixed strings only
const alone=calls.length;
load({__SOMA_OPERATIONS79__:O,__SOMA_PEOPLE79__:P});  // runtimes present: composed lines as well
const en=s=>I.translate(s,'en');

// Proper nouns of the fiction and of Marseille, and words spelled the same in both languages: kept as written.
const KEPT=new Set(['Transport','Stocks','Publication','Navigation','Archives','Journal','Services','Pharo · Catalans (Hôtel du Pharo)',
  'Pharo (Brasserie Le Pharo)','Endoume (Grande Pharmacie d’Endoume)','Gare Saint-Charles (Station Zéro)','Joliette · Terrasses du Port',
  'Les Docks Village (Docks de Velours)','Digital Realty MRS1 (Noyau VÉNUS)','Palais de justice (Chambre Civique des Recours)',
  'Rotonde Pautrier, Belle de Mai (Clinique des Craies)','Friche de la Belle de Mai (Refuge des Noms)','Gare maritime de la Joliette',
  'Vieux-Port (quai des Belges)','Le Panier','Fort Saint-Jean (Tour du Roi René)','Gare maritime d’Arenc','Môle d’Arenc','docker','Phocée Libre',
  'Quai du Port','rue des carrosseries','maintenance','gare maritime de la Major','place de la Joliette','Chirurgiens de Craie','anse des Catalans',
  'reconnaissance','quai des pêcheurs','Réseau Velours','Docks de Velours','Refuge des Noms (Friche)','Chœur du Mistral',
  'rue de la République, Joliette','Directoire Euromed','Euroméditerranée','anse du Pharo','gare maritime d’Arenc','SÔMA Concessions','Maison d’If',
  'quai de la Fraternité','Archives départementales','quai de la Major','garages de la Libération','Recharge','Relais de la Libération','Docker',
  'transport','information','implants','observation','dialogue','exploration','Agent','intervention','combat','missions','garage','Guide','tickets',
  'assistance','approximation']);

test('the module registers source texts alone, then the composed lines once the runtimes exist',()=>{
  assert.equal(alone,1,'one register call when the runtimes are absent');
  assert.ok(Object.keys(calls[0].dict).length>1000,'source texts and fixed strings');
  assert.ok(calls.length>=3,'second load registers the static block and the composed block');
  assert.ok(Object.keys(calls.at(-1).dict).length>2500,'composed lines');
  const after=I.status();
  assert.ok(after.entries-before.entries>3500);assert.ok(after.patterns-before.patterns>100);
  assert.equal(I.lang(),'fr');
});

test('every pattern compiles, is anchored and was accepted by the socle',()=>{
  const rules=calls.flatMap(c=>c.rules);assert.ok(rules.length>150);
  for(const [re,out] of rules){
    assert.equal(typeof re,'string');assert.equal(typeof out,'string');
    assert.match(re,/^\^.*\$$/,re);
    assert.doesNotThrow(()=>new RegExp(re),re);
  }
  // register() counts only what it accepted: dictionary entries that differ from their key, and valid patterns.
  for(const c of calls.slice(0,1)){const n=I.register('en',c.dict,c.rules);assert.equal(n,Object.keys(c.dict).length+c.rules.length);}
});

test('no entry is identical to its key, and the build hook strings are absent',()=>{
  for(const c of calls)for(const [k,v] of Object.entries(c.dict)){assert.notEqual(k,v,k);assert.ok(v.trim().length>0,k);}
  for(const bad of ['</script','function interact(','function nearest(','function announce(','id="pause"','const V29_DATA='])
    assert.ok(!SOURCE.includes(bad),bad);
  // English typography in the values: no French guillemets, no space before a colon, question or exclamation mark.
  for(const c of calls)for(const [k,v] of Object.entries(c.dict)){assert.doesNotMatch(v,/[«»]/,k);assert.doesNotMatch(v,/\S [:?!](\s|$)/,k+' => '+v);}
});

test('operations: texts, contract labels and step lines',()=>{
  assert.equal(en('Les propriétaires du soleil'),'The Owners of the Sun');
  assert.equal(en('Hugo rembourse une dette dont la clause n’existe plus dans sa copie du bail. La Couronne affirme qu’elle n’a jamais existé — mais elle continue de prélever.'),
    'Hugo is repaying a debt whose clause no longer exists in his copy of the lease. The Couronne claims it never existed — yet it keeps collecting.');
  const c=O.contractDef(O.OPS[0]);
  assert.equal(en(c.title),'O01 · The Owners of the Sun');
  assert.equal(en(c.giver),'Mireille Achard (residents’ spokesperson)');
  assert.equal(en(c.brief),'Investigate solar access (Corniche). At the foot of the Belvédère-Soleil tower, the residents are waiting for you. Since the Directoire sold the “solar access” of the rooftops, their terraces have been locked and the panels they paid for power the rented floors.');
  assert.equal(en(c.completion),'Operation O01 closed. Consequence: Terrace access.');
  assert.equal(en(O.stepLabelsOf(O.OPS[0],'a')[2]),'Complication — Elevator shut down · Pharo (Brasserie Le Pharo)');
  // tracker line of the native journal: title · step label · zone title
  assert.equal(en(`${c.title} · ${O.stepLabelsOf(O.OPS[6],'b')[0]} · Rive-Neuve`),'O01 · The Owners of the Sun · Charter a rescue shuttle · Vieux-Port · Rive-Neuve (shuttles) · Rive-Neuve');
  assert.equal(en('[E] Opération O01 — Les propriétaires du soleil (Mireille Achard)'),'[E] Operation O01 — The Owners of the Sun (Mireille Achard)');
  assert.equal(en('[E] O05 · Bilan — La nef des machines'),'[E] O05 · Debrief — The Nave of Machines');
  assert.equal(en('Voie A · Enquête sur l’accès solaire (officielle) — Badge de visite du syndic (accès public du secteur requis). Prérequis : accès public Corniche Haute ≥ 35 (non rempli).'),
    'Route A · Solar access investigation (official) — Visitor badge from the building manager (sector public access required). Prerequisite: Corniche Haute public access ≥ 35 (not met).');
  assert.equal(en('En cours · voie « Navette de secours » · étape 2/4 : Accoster à la plateforme · Pharo (Brasserie Le Pharo).'),
    'In progress · route “Rescue shuttle” · step 2/4: Dock at the platform · Pharo (Brasserie Le Pharo).');
  assert.equal(en('Résolution propre : Remorquer avec les pêcheurs — réputation Phocée Libre ≥ 1 ou 15 de charge cyberdeck.'),
    'Clean resolution: Tow it with the fishermen — Phocée Libre reputation ≥ 1 or 15 cyberdeck charge.');
  assert.equal(en('Audition publique à la Chambre des Recours : réputation Directoire Euromed -1, Phocée Libre +1 · indices Accès public Corniche Haute +10, Contrôle Corniche Haute -6 (appliqués au bilan).'),
    'Public hearing at the Chambre des Recours: reputation Directoire Euromed -1, Phocée Libre +1 · indices Public access Corniche Haute +10, Control Corniche Haute -6 (applied at the debrief).');
  // « terrain » is translated as a route kind inside its line only (the bare word belongs to another dictionary).
  assert.match(en('Voie A · Secourir à pied (terrain) — Accès par la cale ; aucun prérequis. Prérequis : aucun prérequis.'),/^Route A · Rescue on foot \(field\) — Access by the slipway; no prerequisite\. Prerequisite: no prerequisite\.$/);
  assert.equal(en('en cours · voie B · étape 3/4'),'in progress · route B · step 3/4');
  assert.equal(en('Pas encore disponible : après 3 opérations secondaires closes ou 2 opérations de l’Acte III.'),
    'Not yet available: after 3 closed secondary operations or 2 Act III operations.');
});

test('operations: interpolated notices, indices and HUD',()=>{
  assert.equal(en('Opération O07 préparée · Navette de secours · −40 crédits · Affréter une navette de secours · Vieux-Port · Rive-Neuve (navettes)'),
    'Operation O07 prepared · Rescue shuttle · −40 credits · Charter a rescue shuttle · Vieux-Port · Rive-Neuve (shuttles)');
  assert.equal(en('Opération O03 abandonnée · aucune récompense · tension Couronne Phocéenne +3'),'Operation O03 abandoned · no reward · Couronne Phocéenne tension +3');
  assert.equal(en('Opération O11 close sans recrutement · refus respecté · aucune récompense'),'Operation O11 closed without recruitment · refusal respected · no reward');
  assert.equal(en('Opération O01 close · 220 crédits · Accès terrasses'),'Operation O01 closed · 220 credits · Terrace access');
  assert.equal(en('Opération close (échec partiel) · 110 crédits.'),'Operation closed (partial failure) · 110 credits.');
  assert.equal(en('Versement : 115 crédits (une seule fois). Conséquence : Dette — Dette réduite une seule fois (state.debt −8 ; −3 après un échec partiel).'),
    'Payout: 115 credits (once only). Consequence: Debt — Debt reduced once only (state.debt −8; −3 after a partial failure).');
  assert.equal(en('Conséquence : Dette (dette −8). Fiche : Codex › Opérations.'),'Consequence: Debt (debt −8). Entry: Codex › Operations.');
  assert.equal(en('Réputation : Directoire Euromed +2, Directoire Euromed -1, Phocée Libre +1.'),'Reputation: Directoire Euromed +2, Directoire Euromed -1, Phocée Libre +1.');
  assert.equal(en('Opération O05 · point d’intervention à 37 m (touche E)'),'Operation O05 · intervention point 37 m away (E key)');
  assert.equal(en('Opération O01 · rejoindre Endoume (Grande Pharmacie d’Endoume) (V52-MC-W05-S06)'),'Operation O01 · head to Endoume (Grande Pharmacie d’Endoume) (V52-MC-W05-S06)');
  assert.equal(en('Indices économiques Aubagne Forge : prix −3 %'),'Aubagne Forge economic indices: prices −3%');
  assert.equal(en('Disponible aujourd’hui : intégrité +25.'),'Available today: integrity +25.');
});

test('operations: the debrief line of every outcome translates with live index values',()=>{
  const IDX={disponibilite:'Disponibilité',tension:'Tension',acces:'Accès public',confiance:'Confiance',controle:'Contrôle'};
  for(const op of O.OPS)for(const c of op.choice[1])for(const partial of [false,true]){
    const tx=O.applyTx(O.fresh(),op.id+':test',O.planBilan(op,{partial,choice:c.id}).idx);
    const line=`Indices : ${tx.applied.map(a=>`${IDX[a.key]} ${O.SECTORS[a.sector].name} ${a.before}→${a.after}`).join(', ')}.`;
    const out=en(line);
    assert.match(out,/^Indices: /,line);assert.doesNotMatch(out,/Disponibilité|Accès public|Confiance|Contrôle/,line);
    for(const a of tx.applied)assert.ok(out.includes(`${a.before}→${a.after}`),line);
  }
});

test('people: texts, mission approaches, relations and services',()=>{
  const c=P.CHARS[0];
  assert.equal(en(c.meeting),'“I work here. If you want to help me, we have to recover the ownership register of my body.”');
  assert.equal(en('Docker · Phocée Libre · Quai du Port.'),'Docker · Phocée Libre · Quai du Port.');
  assert.equal(en('Plongeuse · Chirurgiens de Craie · anse des Catalans.'),'Diver · Chirurgiens de Craie · anse des Catalans.');
  assert.equal(en('Le registre du corps · Cadastre des corps (archives, Joliette nord) (cellule réelle V52-MC-W03-N06).'),
    'The Register of the Body · Cadastre des corps (archives, north Joliette) (real cell V52-MC-W03-N06).');
  assert.equal(en('Échange de service — Payer un greffier pour une copie certifiée (80 cr) (indisponible)'),'Service exchange — Pay a clerk for a certified copy (80 cr) (unavailable)');
  assert.equal(en('Médiation — Bastien Roux dépose une demande d’accès (par Bastien Roux)'),'Mediation — Bastien Roux files an access request (through Bastien Roux)');
  assert.equal(en('Médiation : Rencontrez d’abord Bastien Roux (avocat, If).'),'Mediation: Meet Bastien Roux first (lawyer, If).');
  assert.equal(en('Échange de service : Crédits insuffisants (80 cr).'),'Service exchange: Not enough credits (80 cr).');
  assert.equal(en(P.crossLimit(P.fresh(),'P01').reason),'Maëlle Darse refuses to give up her colleagues. That choice is refused.');
  assert.equal(en(P.relationLine({trust:-15,respect:5,debt:20,fear:40})),'Trust -15 · respect +5 · moral debt +20 · fear 40');
  assert.equal(en('Confiance +25 · respect +15 · dette morale +20 (dette envers vous).'),'Trust +25 · respect +15 · moral debt +20 (owed to you).');
  assert.equal(en('Service débloqué : Panier de la criée — un repas de la criée : intégrité +30.'),'Service unlocked: Fish-market basket — a meal from the fish market: integrity +30.');
  assert.equal(en('« Je peux venir avec toi, pour la réseau. C’est mon choix, pas une dette. »'),'“I can come with you, for network work. It’s my choice, not a debt.”');
  assert.equal(en('Joël Mistral · Panier de la criée · intégrité 80/100 · −15 cr'),'Joël Mistral · Fish-market basket · integrity 80/100 · −15 cr');
  assert.equal(en('Itinéraire : Maëlle Darse — docker, Quai du Port'),'Route: Maëlle Darse — docker, Quai du Port');
  assert.equal(en('Itinéraire : Karim Veyre — médecin, hall de la gare Saint-Charles'),'Route: Karim Veyre — doctor, concourse of Gare Saint-Charles');
  assert.equal(en('Ici : Éva Sormiou (artiste)'),'Here: Éva Sormiou (artist)');
  assert.equal(en('Rachid Sorel n’est plus là aujourd’hui.'),'Rachid Sorel is no longer here today.');
  assert.equal(en('46 ans · mécanicien · indépendant · Aubagne (approché) · rue des carrosseries'),'age 46 · mechanic · independent · Aubagne (approximate) · rue des carrosseries');
});

test('people: NPC roles and Codex fragments',()=>{
  assert.equal(en('« Je baisse le rideau au premier coup de feu. »'),'“I pull the shutter down at the first gunshot.”');
  assert.equal(en('Vendeur · Vieux-Port · commerce.'),'Vendor · Vieux-Port · trade.');
  assert.equal(en('Réparateur · Aubagne (approché) · maintenance.'),'Repairer · Aubagne (approximate) · maintenance.');
  assert.equal(en('Réaction dominante : fermeture — rejoint l’entrée de bâtiment la plus proche et s’y abrite.'),
    'Dominant reaction: closing up — heads for the nearest building entrance and takes shelter there.');
  assert.equal(en('PNJ 03 · Vieux-Port'),'NPC 03 · Vieux-Port');
  assert.equal(en('Pour ce service, voyez Karim Veyre (hall de la gare Saint-Charles).'),'For this service, see Karim Veyre (concourse of Gare Saint-Charles).');
  assert.equal(en(', 34 ans · docker · Phocée Libre'),', age 34 · docker · Phocée Libre');
  assert.equal(en('Aubagne → cellule réelle V52-MC-E00-N05, rue des carrosseries ·'),'Aubagne → real cell V52-MC-E00-N05, rue des carrosseries ·');
  assert.equal(en('· Confiance +5 · respect 0 · dette morale 0 · peur 0 · candidat compagnon (maintenance) : décliné'),
    '· Trust +5 · respect 0 · moral debt 0 · fear 0 · companion candidate (maintenance): declined');
  assert.match(en('Nœuds par personnage : rencontre, mission, attente, reussite, proposition, refus, service, depart — locuteur, texte, conditions, options, conséquences, suite, sortie possible. Le nœud actif est sauvé ; chaque choix est journalisé une fois (7 choix notés) ; les textes passent par l’historique natif des dialogues. Aucun score de persuasion ne modifie le consentement.'),
    /^Nodes per character: .*\(7 choices recorded\)/);
});

test('coverage: every text exported by the operations runtime is translated or a listed proper noun',()=>{
  const miss=[],check=s=>{if(typeof s==='string'&&s&&en(s)===s&&!KEPT.has(s))miss.push(s);};
  for(const o of O.OPS){
    [o.title,o.giver[1],o.objective,o.alternative,o.consequence,...o.intro,...(o.listen||[]).map(l=>l[1]),o.comp.label,o.comp.line,o.comp.clean[0],
      ...o.comp.force,o.choice[0],o.ext.label,o.cons.label,o.cons.text,o.consent?.refuse].forEach(check);
    for(const c of o.choice[1]){check(c.label);check(c.line);}
    for(const k of ['a','b']){const p=o.paths[k];[p.label,p.kind==='terrain'?null:p.kind,p.prep,p.ins.label,p.ins.line,p.exp.label,p.exp.line].forEach(check);
      O.stepLabelsOf(o,k).forEach(check);check(O.needText(p.need,o.sector));}
    check(O.needText(o.comp.clean[1],o.sector));check(O.tierText(o));
    const c=O.contractDef(o);[c.title,c.giver,c.brief,c.completion].forEach(check);
  }
  for(const p of Object.values(O.PLACES)){check(p.name);check(p.sub);}
  const canon=O.canonSection();[canon.title,canon.lead,canon.source,...canon.entries.flatMap(e=>[e.title,e.text])].forEach(check);
  assert.deepEqual(miss,[]);
});

test('coverage: every text exported by the people runtime is translated or a listed proper noun',()=>{
  const miss=[],check=s=>{if(typeof s==='string'&&s&&en(s)===s&&!KEPT.has(s))miss.push(s);};
  for(const c of P.CHARS){const m=c.mission;
    [c.job,c.aff,c.motivation,c.limit,c.where,c.meeting,c.companion,c.service.label,c.service.text,m.title,m.place,m.direct,m.exchange.label,m.mediation,m.limitOption,m.done].forEach(check);}
  for(const r of P.ROLES)[r.role,r.service,r.reaction,r.line].forEach(check);
  for(const s of Object.values(P.SECTORS))check(s.note);
  Object.values(P.APPROACHES).forEach(check);
  const canon=P.canonSection();[canon.title,canon.lead,canon.source,...canon.entries.flatMap(e=>[e.title,e.text])].forEach(check);
  assert.deepEqual(miss,[]);
});
