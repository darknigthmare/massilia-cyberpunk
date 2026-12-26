/* SOMA v79 combat : décisions 1, 2, 3, 4 et 22 (docs/specs/v79-ville-affichee/decisions-30-questions.md).
 *  1. Une silhouette en vue subjective par arme de la bible (21 armes « bx-* » de l'arsenal v79), dessinée avec
 *     les primitives natives (obox / cylAxis) dans l'enveloppe du modèle natif ; les armes natives ne changent pas.
 *  2. Types de dégâts simples : balistique, thermique, électrique, EMP. Chaque arme a un type ; les protections
 *     EQ027–EQ032 et les torses natifs réduisent surtout un type (plafond commun) ; machines et drones encaissent
 *     davantage l'EMP et l'électrique. Le multiplicateur est borné et passe par les chemins natifs :
 *     v34ResolveHit (dégâts infligés, lus après la résolution du tir) et v27Stats().damageTakenMult (dégâts reçus,
 *     déjà bornés 0,35–1,75 par le natif).
 *  3. Armes non létales (kind natif « non-létal », puce pacificatrice comprise) : la cible abattue est neutralisée ;
 *     l'alerte de police du tir est réduite et le district gagne +1 de réputation, une fois par jour de jeu.
 *  4. Prix des armes, appareils, protections et tenues de la bible ajustés aux revenus réels ; le prix de la
 *     bible reste lisible au Codex (« prix bible »).
 * 22. Trois niveaux de difficulté (Récit, Standard, Revenant) dans les Options, stockés dans le propriétaire natif
 *     state.settings (clé « difficulty »). Standard = facteurs neutres (1, 1, 0).
 * Propriétaires réutilisés : WEAPONS (prix), V27_EQUIPMENT (prix), __SOMA_ARSENAL79__ (prix des tenues),
 * state.settings, state.reputation via __SOMA_FACTIONS79__.adjust, raisePoliceHeat, __SOMA_V32_COMBAT_HOOKS__.damage.
 * Un seul enregistrement borné : state.flags["combat79"]. Aucune clé de stockage, aucun domaine de sauvegarde. */
(function(root){
  'use strict';
  const VERSION='0.79.0';
  const FLAG='combat79';

  /* ---------------- Textes visibles (table unique, pour la traduction) ---------------- */
  const T=Object.freeze({
    types:Object.freeze({balistique:'balistique',thermique:'thermique',electrique:'électrique',emp:'EMP'}),
    typeLine:t=>`Type de dégâts : ${t}`,
    resistLine:list=>`Résistance : ${list}`,
    resistItem:(t,pct)=>`${t} −${pct} %`,
    capNote:pct=>`Plafond commun des résistances : −${pct} %.`,
    levels:Object.freeze({recit:'Récit',standard:'Standard',revenant:'Revenant'}),
    levelText:Object.freeze({
      recit:'Dégâts reçus −30 %, adversaires qui voient et entendent 15 % moins loin, dette contractée −25 %.',
      standard:'Réglage d’origine du jeu : aucun facteur appliqué.',
      revenant:'Dégâts reçus +30 %, adversaires qui voient et entendent 15 % plus loin, dette contractée +25 %.'}),
    optLegend:'Difficulté',
    optLabel:'Niveau de difficulté',
    optNote:'Modifiable à tout moment ; enregistré avec la partie. Le niveau ne change ni les récompenses ni les fins.',
    levelSet:l=>`Difficulté : ${l}`,
    neutralised:'Cible neutralisée sans la tuer.',
    neutralisedRep:f=>`Neutralisation sans mort · réputation +1 (${f})`,
    weak:'Type efficace contre cette cible',
    resisted:'Type peu efficace contre cette cible',
    shopNote:'Prix ajustés aux revenus du jeu ; prix de la bible au Codex › Combat.',
    codexLabel:'Combat',codexSmall:'Types, non létal, prix, difficulté',
    codexTitle:'Combat : types de dégâts, non létal, prix et difficulté',
    codexLead:'Règles de jeu ajoutées par l’édition 0.79 sur les systèmes de combat existants. Fiction ; valeurs = hypothèses de jeu.',
    hTypes:'Types de dégâts',
    pTypes:'Chaque arme inflige un seul type. Les armes à projectiles et les lames sont balistiques ; les autres sont indiquées ci-dessous et dans l’armurerie.',
    thWeapon:'Arme',thType:'Type',thTarget:'Cible',thProtection:'Protection',thResist:'Réduit',
    hTargets:'Cibles',
    pTargets:'Multiplicateur appliqué aux dégâts de l’arme, borné entre 0,8 et 1,35. Le balistique vaut toujours 1.',
    classes:Object.freeze({machine:'Machine (drone, tourelle, sentinelle, caméra)',blinde:'Cible blindée (blindage 25 % ou plus)',organique:'Cible organique'}),
    hProtections:'Protections',
    pProtections:'Une protection réduit surtout un type de dégâts reçus. Les réductions portées s’additionnent jusqu’au plafond commun, puis le total reste borné par le jeu (0,35 à 1,75).',
    hSources:'Dégâts reçus selon l’adversaire',
    pSources:'Lanciers, tireurs, tourelles et lames : balistique. Mouches de combat et drones de police : électrique. Tisseurs de trace et impulsions : EMP. Faisceaux : thermique.',
    hNonLethal:'Armes non létales',
    pNonLethal:(heat,list)=>`Une cible abattue par une arme non létale est neutralisée, pas tuée. Le tir déclenche ${heat} % de l’alerte de police d’un tir létal, et la première neutralisation du jour dans un district lui apporte +1 de réputation. Armes : ${list}. Le convertisseur pacificateur rend non létale l’arme qui le porte.`,
    hPrices:'Prix ajustés aux revenus',
    pPrices:(job,start)=>`Revenus relevés dans le jeu : ${start} CR au départ, contrats de quartier 120 à 145 CR, opérations 190 à 270 CR (moitié en échec partiel), caches 55 CR, finale 1 350 CR. Étalon : une opération médiane = ${job} CR. Une arme de poing coûte moins d’une opération, une arme principale deux à trois, la meilleure un peu plus de trois, comme les armes d’origine (110 à 760 CR).`,
    thItem:'Objet',thBible:'Prix bible',thGame:'Prix en jeu',
    cr:n=>`${n} CR`,crBible:n=>`${n} cr`,
    outfitsRule:'Tenues : 60 % du prix de la bible, 80 % pour les pièces qui ont un effet, arrondi à 5 CR.',
    hDifficulty:'Difficulté',
    pDifficulty:'Trois niveaux, dans Options › Difficulté. Le niveau Standard est le jeu d’origine.',
    thLevel:'Niveau',thDamage:'Dégâts reçus',thDetect:'Portée de détection',thDebt:'Dette contractée',
    current:l=>`Niveau actuel : ${l}.`,
    hSilhouettes:'Silhouettes',
    pSilhouettes:n=>`Les ${n} armes de la bible ont chacune leur silhouette en vue subjective. Pas de sprite à huit directions.`,
    limitDetect:'La vitesse de la jauge de détection appartient au noyau d’infiltration et ne change pas : le niveau règle la distance à laquelle on vous voit et vous entend.',
    canonTitle:'Combat : types de dégâts, non létal, prix et difficulté',
    canonLead:'Quatre types de dégâts, des armes non létales qui épargnent, des prix alignés sur les revenus et trois niveaux de difficulté.',
    canonSource:'Source : décisions 1, 2, 3, 4 et 22 du 19 décembre 2026 ; DESIGN_CATALOGS.md et EQUIPMENT_BIBLE.md pour les valeurs de départ.',
    canon:Object.freeze([
      ['Une silhouette par arme','jeu','Les vingt et une armes de la bible ont chacune leur forme en vue subjective.'],
      ['Quatre types de dégâts','jeu','Balistique, thermique, électrique, EMP : l’arme a un type, la protection réduit surtout un type, les machines craignent l’EMP.'],
      ['Neutraliser sans tuer','jeu','Une arme non létale neutralise : moins d’alerte de police, +1 de réputation du district une fois par jour.'],
      ['Prix ajustés aux revenus','jeu','Les prix de la bible sont ramenés à l’échelle des revenus du jeu ; le prix de la bible reste lisible au Codex.'],
      ['Trois niveaux de difficulté','jeu','Récit, Standard, Revenant : dégâts reçus, portée de détection et dette contractée.']])
  });

  /* ---------------- 2. Types de dégâts (pur) ---------------- */
  const TYPES=Object.freeze(['balistique','thermique','electrique','emp']);
  // Par identifiant ; sinon par kind natif ; sinon balistique.
  const TYPE_BY_ID=Object.freeze({arc:'electrique',choeur:'emp',pacifier:'electrique',brasier:'thermique',
    'bx-orage':'emp','bx-sodium':'thermique','bx-mistral-l':'thermique','bx-veilleur':'emp','bx-vigile':'electrique','bx-forge-decoupe':'thermique','alt-etoile':'electrique','alt-oursin':'electrique','alt-rame':'electrique'});
  const TYPE_BY_KIND=Object.freeze({charge:'electrique',impulsion:'emp'});
  function weaponType(w){return w?TYPE_BY_ID[w.id]||TYPE_BY_KIND[w.kind]||'balistique':'balistique';}
  // Dégâts infligés : classe de cible × type. Le balistique reste à 1 (les armes d'origine ne changent pas).
  const TARGET_MULT=Object.freeze({
    machine:Object.freeze({balistique:1,thermique:1,electrique:1.2,emp:1.35}),
    blinde:Object.freeze({balistique:1,thermique:1.2,electrique:1,emp:.8}),
    organique:Object.freeze({balistique:1,thermique:1.1,electrique:1,emp:.8})});
  const OUT_MIN=.8,OUT_MAX=1.35,ARMOURED=.25;
  function targetClass(q,machine){
    if(!q||q.v26BossId)return 'boss';
    if(machine)return 'machine';
    return (Number(q.armor)||0)>=ARMOURED?'blinde':'organique';
  }
  function outgoingMult(type,cls){const m=TARGET_MULT[cls]?.[type];return typeof m==='number'?Math.max(OUT_MIN,Math.min(OUT_MAX,m)):1;}
  // Dégâts reçus : type d'après la source réelle du coup (rôle v32, drone de police, comportement de boss v26).
  const SOURCE_BY_ROLE=Object.freeze({drone:'electrique',netrunner:'emp'});
  const SOURCE_BY_BOSS=Object.freeze({beam:'thermique',pulse:'emp',swarm:'emp'});
  function incomingType(source){
    if(!source||typeof source!=='object')return 'balistique';
    if(source.kind==='policeDrone')return 'electrique';
    if(source.v26BossId)return SOURCE_BY_BOSS[source.v26BossBehavior]||'balistique';
    return SOURCE_BY_ROLE[source.v32Role]||'balistique';
  }
  // Résistances par objet d'équipement porté (identifiants v27). Bible EQ027–EQ032 + torses natifs.
  const RESIST=Object.freeze({
    'bx-eq027':Object.freeze({balistique:.08}),'bx-eq028':Object.freeze({balistique:.15}),
    'bx-eq029':Object.freeze({balistique:.18,thermique:.05}),'bx-eq030':Object.freeze({thermique:.25}),
    'bx-eq031':Object.freeze({electrique:.25,emp:.12}),'bx-eq032':Object.freeze({electrique:.1}),
    'torso-mesh':Object.freeze({balistique:.06}),'torso-chalk':Object.freeze({thermique:.08}),'torso-null':Object.freeze({balistique:.1})});
  const RESIST_CAP=.3;
  function resistance(ids,type){
    let r=0;for(const id of new Set(ids||[])){const v=RESIST[id]?.[type];if(v)r+=v;}
    return Math.min(RESIST_CAP,r);
  }

  /* ---------------- 22. Difficulté (pur) ---------------- */
  const LEVELS=Object.freeze({
    recit:Object.freeze({damage:.7,detect:.85,debt:-.25}),
    standard:Object.freeze({damage:1,detect:1,debt:0}),
    revenant:Object.freeze({damage:1.3,detect:1.15,debt:.25})});
  const LEVEL_IDS=Object.freeze(Object.keys(LEVELS));
  function normalizeDifficulty(v){return LEVEL_IDS.includes(v)?v:'standard';}
  // Facteur appliqué à damageTakenMult (le natif borne ensuite le total entre 0,35 et 1,75).
  function incomingFactor(difficulty,ids,type){
    return LEVELS[normalizeDifficulty(difficulty)].damage*(1-resistance(ids,TYPES.includes(type)?type:'balistique'));
  }
  function scaleArchetypes(arch,k){
    return Object.freeze(Object.fromEntries(Object.entries(arch).map(([id,a])=>
      [id,Object.freeze({...a,vision:a.vision*k,hearing:a.hearing*k})])));
  }

  /* ---------------- 3. Non létal (pur) ---------------- */
  const CONFIG=Object.freeze({nonLethalHeat:.5,nonLethalRep:1,maxDistricts:16,maxCount:99999});
  function isNonLethal(w,chip){return !!w&&(w.kind==='non-létal'||!!chip);}
  function heatFactor(nonLethal){return nonLethal?CONFIG.nonLethalHeat:1;}
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  function fresh(){return {v:1,rep:{},neutralised:0,killed:0};}
  function normalize(raw){
    const r=fresh(),q=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
    if(q.rep&&typeof q.rep==='object'&&!Array.isArray(q.rep))for(const [d,day] of Object.entries(q.rep).slice(0,CONFIG.maxDistricts))
      if(/^[a-z]{2,16}$/.test(d)&&finite(day)&&day>=0)r.rep[d]=Math.min(1e6,Math.floor(day));
    for(const k of ['neutralised','killed'])if(finite(q[k])&&q[k]>0)r[k]=Math.min(CONFIG.maxCount,Math.floor(q[k]));
    return r;
  }
  // Une cible tombe : compteur, et réputation une seule fois par district et par jour de jeu.
  function recordDown(raw,nonLethal,district,day){
    const r=normalize(raw);let reward=false;
    if(nonLethal){r.neutralised=Math.min(CONFIG.maxCount,r.neutralised+1);
      if(typeof district==='string'&&/^[a-z]{2,16}$/.test(district)&&finite(day)&&day>=0&&r.rep[district]!==Math.floor(day)&&
        (district in r.rep||Object.keys(r.rep).length<CONFIG.maxDistricts)){r.rep[district]=Math.floor(day);reward=true;}
    }else r.killed=Math.min(CONFIG.maxCount,r.killed+1);
    return {rec:r,reward};
  }

  /* ---------------- 4. Prix (pur) ----------------
   * Revenus relevés dans le code : 240 CR au départ (defaultState) ; contrats natifs 120 / 145 CR ; opérations de
   * la bible 190–270 CR (médiane 235, ×0,5 en échec partiel) ; caches 55 CR ; missions de l'acte II 260–285 CR ;
   * finale 1 350 CR. Armes natives : 110–760 CR. Étalon : JOB = une opération médiane. */
  const INCOME=Object.freeze({start:240,contract:[120,145],operation:[190,270],job:235,cache:55,finale:1350,nativeWeapons:[110,760]});
  // [prix bible, prix en jeu] — armes puis appareils puis protections (identifiants natifs).
  const PRICES=Object.freeze({
    'bx-gabian-9':[180,90],'bx-craie-p7':[240,160],'bx-silex':[480,340],'bx-mistral-k':[420,260],'bx-velours-compact':[520,280],
    'bx-euromed-f4':[700,420],'bx-phocee-libre-f2':[560,380],'bx-forge-12':[450,430],'bx-calanque-c8':[620,400],
    'bx-if-longue-vue':[1100,620],'bx-mole-support':[950,720],'bx-orage':[800,480],'bx-sodium':[1050,680],
    'bx-fil-de-craie':[380,100],'bx-vigile':[150,90],'bx-ancre':[350,180],'bx-forge-decoupe':[300,130],
    'bx-corniche-s':[900,520],'bx-darse':[720,500],'bx-mistral-l':[840,600],'bx-veilleur':[210,150],
    'bx-gabian-oeil':[600,260],'bx-silence':[420,380],'bx-relais':[750,520],
    'bx-eq027':[220,180],'bx-eq028':[340,300],'bx-eq029':[480,520],'bx-eq030':[300,260],'bx-eq031':[300,260],'bx-eq032':[260,220]});
  const WEAPON_PRICE_IDS=Object.freeze(Object.keys(PRICES).filter(id=>!/^bx-(eq\d|gabian-oeil|silence|relais)/.test(id)));
  const EQUIPMENT_PRICE_IDS=Object.freeze(Object.keys(PRICES).filter(id=>!WEAPON_PRICE_IDS.includes(id)));
  function gamePrice(id,fallback){const p=PRICES[id];return p?p[1]:fallback;}
  // Tenue hors protections : 60 % du prix bible, 80 % si la pièce a un effet (licence ou contexte), arrondi à 5.
  function outfitPrice(o){
    if(!o||!finite(o.price))return 0;
    const effect=(o.social||0)>0||(o.tags&&o.tags.length>0);
    return Math.max(10,Math.round(o.price*(effect?.8:.6)/5)*5);
  }

  /* ---------------- 1. Silhouettes (pur) ----------------
   * Repère local : x droite, y haut, z avant, en mètres, origine = point d'ancrage natif du modèle.
   * ['b',x,y,z,l,h,p,teinte] boîte ; ['c',x,y,z,rayon,longueur,teinte] cylindre vers l'avant ;
   * ['r',…] cylindre d'axe droite. Teinte : nombre (× couleur de l'arme) ou clé de PAINT. tip = bouche (z). */
  const PAINT=Object.freeze({k:[.07,.08,.09],w:[.36,.22,.12],l:[.82,.86,.88],c:[.3,.9,1],m:[.87,.36,.64],h:[1,.52,.16]});
  const SCALE=.8;
  const SIL=Object.freeze({
    'bx-gabian-9':{tip:.12,p:[['b',0,0,.03,.045,.05,.17,.62],['b',0,-.03,.03,.04,.02,.13,.45],['b',0,-.085,-.03,.04,.1,.05,.36],
      ['b',0,-.05,.035,.012,.03,.05,'k'],['b',0,.03,.105,.01,.012,.012,'g']]},
    'bx-craie-p7':{tip:.225,p:[['b',0,0,.01,.038,.042,.14,.7],['c',0,.002,.15,.02,.15,'k'],['b',0,-.075,-.035,.036,.1,.045,.36],
      ['b',0,.024,0,.04,.006,.1,'l'],['b',0,-.03,.01,.034,.02,.1,.45]]},
    'bx-silex':{tip:.21,p:[['b',0,0,-.02,.04,.05,.08,.6],['c',0,-.005,.03,.036,.055,.5],['c',0,.012,.13,.014,.16,'k'],
      ['b',0,-.012,.12,.012,.016,.13,.45],['b',0,.045,-.055,.012,.03,.02,'k'],['b',0,-.085,-.06,.04,.11,.05,'w'],['b',0,.03,.2,.008,.014,.01,'g']]},
    'bx-mistral-k':{tip:.195,p:[['b',0,0,.02,.055,.06,.2,.62],['b',0,-.1,.06,.03,.14,.035,.4],['b',0,-.07,-.05,.04,.08,.045,.36],
      ['c',0,.005,.155,.013,.08,'k'],['b',0,.005,-.11,.03,.03,.05,.45],['b',0,.04,.02,.02,.012,.14,'k']]},
    'bx-velours-compact':{tip:.175,p:[['b',0,0,.02,.075,.045,.15,.6],['b',0,-.085,0,.04,.14,.04,.4],['c',0,0,.13,.028,.09,'k'],
      ['b',.042,0,.02,.006,.03,.1,'m'],['b',0,.03,0,.03,.012,.06,'k']]},
    'bx-euromed-f4':{tip:.275,p:[['b',0,0,0,.05,.06,.2,.62],['b',0,.05,0,.03,.014,.12,.5],['b',0,.035,-.045,.012,.03,.012,.5],
      ['b',0,.035,.045,.012,.03,.012,.5],['b',0,-.07,.03,.03,.09,.04,.42],['b',0,-.125,.045,.03,.05,.04,.42],['b',0,-.005,.15,.045,.045,.1,.5],
      ['c',0,0,.235,.011,.08,'k'],['b',0,.04,.2,.008,.035,.008,'k'],['b',0,-.07,-.06,.035,.08,.04,.36]]},
    'bx-phocee-libre-f2':{tip:.28,p:[['b',0,0,0,.05,.055,.19,.62],['b',0,-.01,.14,.05,.05,.1,'w'],['c',0,.005,.23,.012,.1,'k'],
      ['b',0,-.08,.03,.028,.11,.045,.4],['b',.03,0,-.02,.008,.04,.05,'l'],['b',0,.02,-.13,.012,.012,.08,'k'],['b',0,-.03,-.13,.012,.012,.08,'k'],
      ['b',0,-.005,-.17,.03,.07,.012,'k'],['b',0,-.07,-.05,.035,.08,.04,'w']]},
    'bx-forge-12':{tip:.25,p:[['b',0,0,-.02,.055,.065,.14,.62],['c',0,.012,.14,.024,.22,'k'],['c',0,-.03,.12,.02,.17,.45],
      ['b',0,-.03,.11,.06,.05,.07,'h'],['b',0,-.07,-.07,.035,.08,.04,.36],['b',0,-.005,-.12,.045,.06,.06,.4]]},
    'bx-calanque-c8':{tip:.29,p:[['b',0,0,0,.04,.05,.2,.62],['c',0,.003,.19,.009,.2,'k'],['c',0,.045,.01,.016,.09,'k'],
      ['b',0,.03,.01,.012,.012,.03,.5],['b',0,-.02,-.13,.035,.07,.08,'w'],['b',0,.02,-.12,.03,.015,.05,'w'],['b',0,-.065,.02,.025,.05,.035,.42]]},
    'bx-if-longue-vue':{tip:.31,p:[['b',0,0,-.02,.045,.05,.16,.62],['c',0,.003,.17,.012,.26,'k'],['c',0,.003,.295,.02,.03,.45],
      ['c',0,.055,-.01,.024,.15,'k'],['c',0,.055,.07,.03,.02,'c'],['b',0,.03,-.01,.014,.02,.05,.5],['b',-.03,-.07,.2,.008,.1,.008,'k'],
      ['b',.03,-.07,.2,.008,.1,.008,'k'],['b',0,-.01,-.13,.04,.065,.07,.4]]},
    'bx-mole-support':{tip:.285,p:[['b',0,0,0,.07,.075,.2,.62],['b',-.07,-.02,.02,.06,.07,.08,.42],['c',0,.005,.17,.026,.14,.5],
      ['c',0,.005,.26,.012,.05,'k'],['b',0,.06,0,.014,.014,.1,'k'],['b',0,.048,-.04,.01,.02,.01,'k'],['b',0,.048,.04,.01,.02,.01,'k'],
      ['b',-.035,-.08,.2,.008,.09,.008,'k'],['b',.035,-.08,.2,.008,.09,.008,'k'],['b',0,-.075,-.06,.04,.08,.04,.36],['b',0,.034,.17,.03,.006,.1,'h']]},
    'bx-orage':{tip:.23,p:[['b',0,0,-.02,.06,.07,.14,.6],['c',0,0,.13,.012,.2,'k'],['c',0,0,.07,.034,.022,'c'],['c',0,0,.13,.034,.022,'c'],
      ['c',0,0,.19,.034,.022,'c'],['b',0,.055,-.03,.008,.05,.06,.5],['b',0,-.07,-.05,.038,.08,.04,.36],['b',0,-.045,.03,.03,.03,.05,'g']]},
    'bx-sodium':{tip:.22,p:[['b',0,-.01,0,.055,.05,.18,.6],['c',0,.045,0,.038,.13,'h'],['c',0,-.01,.15,.03,.1,.45],['c',0,-.01,.21,.04,.02,'k'],
      ['b',.032,-.01,.02,.006,.02,.03,'h'],['b',.032,-.01,.07,.006,.02,.03,'h'],['b',.032,-.01,-.03,.006,.02,.03,'h'],['b',0,-.075,-.05,.038,.08,.04,.36]]},
    'bx-fil-de-craie':{tip:0,p:[['b',0,-.02,-.05,.026,.03,.09,'k'],['b',0,-.02,0,.07,.012,.012,.6],['b',0,-.02,.14,.006,.04,.27,'l'],
      ['b',0,.002,.14,.008,.004,.27,'c']]},
    'bx-vigile':{tip:0,p:[['c',0,-.01,.1,.014,.28,'k'],['c',0,-.01,-.02,.019,.09,.5],['b',.04,-.01,.02,.07,.02,.02,.5],
      ['b',0,.005,.245,.006,.02,.03,'c'],['b',0,-.025,.245,.006,.02,.03,'c'],['c',0,-.01,.2,.02,.02,'g']]},
    'bx-ancre':{tip:.2,p:[['b',0,-.01,-.02,.05,.06,.12,.6],['c',0,0,.1,.04,.14,.5],['c',0,0,.18,.052,.025,'k'],['c',0,-.07,.06,.03,.07,'g'],
      ['b',.045,.045,.19,.01,.01,.03,'l'],['b',-.045,.045,.19,.01,.01,.03,'l'],['b',.045,-.045,.19,.01,.01,.03,'l'],
      ['b',-.045,-.045,.19,.01,.01,.03,'l'],['b',0,-.08,-.05,.036,.08,.04,.36]]},
    'bx-forge-decoupe':{tip:0,p:[['b',0,-.01,-.03,.05,.055,.13,.6],['b',0,.02,.07,.02,.03,.1,'k'],['r',0,.02,.14,.06,.012,'l'],
      ['b',0,.06,.13,.03,.02,.1,'h'],['b',0,-.075,-.05,.036,.08,.04,.36],['b',0,.045,-.05,.06,.02,.03,'k']]},
    'bx-corniche-s':{tip:.28,p:[['b',0,0,0,.038,.045,.22,'l'],['c',0,.002,.2,.009,.16,'k'],['b',0,.042,.01,.03,.03,.15,.5],
      ['b',0,.042,.088,.024,.024,.006,'c'],['b',0,-.03,-.14,.03,.08,.06,.42],['b',0,-.02,-.11,.014,.03,.03,'k'],['b',0,-.06,.03,.024,.045,.04,.42]]},
    'bx-darse':{tip:.225,p:[['b',0,0,-.02,.07,.06,.13,.62],['c',-.018,.008,.13,.018,.19,'k'],['c',.018,.008,.13,.018,.19,'k'],
      ['r',0,-.06,.04,.045,.05,.45],['b',0,-.07,-.07,.036,.08,.04,.36],['b',0,-.005,-.11,.04,.05,.05,.4]]},
    'bx-mistral-l':{tip:.25,p:[['b',0,0,-.02,.05,.055,.14,.6],['c',0,0,.15,.014,.2,'k'],['b',0,0,.08,.07,.07,.006,.8],['b',0,0,.11,.07,.07,.006,.8],
      ['b',0,0,.14,.07,.07,.006,.8],['b',0,0,.17,.07,.07,.006,.8],['b',0,0,.2,.07,.07,.006,.8],['b',0,0,-.095,.03,.03,.012,'h'],
      ['b',0,-.07,-.05,.036,.08,.04,.36]]},
    'bx-veilleur':{tip:.2,p:[['b',0,0,0,.045,.05,.12,.6],['b',.016,0,.13,.008,.014,.14,'k'],['b',-.016,0,.13,.008,.014,.14,'k'],
      ['b',0,0,.1,.014,.014,.014,'c'],['c',0,0,-.07,.03,.012,'g'],['b',0,-.075,-.03,.036,.09,.045,.36]]}
  });
  const SIL_IDS=Object.freeze(Object.keys(SIL));
  function silhouette(id){return SIL[id]||null;}
  // Enveloppe locale (après échelle) d'une silhouette : sert aux tests et au contrôle de l'encombrement.
  function silhouetteBounds(id){
    const s=SIL[id];if(!s)return null;
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const q of s.p){
      const c=[q[1],q[2],q[3]],half=q[0]==='b'?[q[4]/2,q[5]/2,q[6]/2]:q[0]==='c'?[q[4],q[4],q[5]/2]:[q[5]/2,q[4],q[4]];
      for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],(c[i]-half[i])*SCALE);hi[i]=Math.max(hi[i],(c[i]+half[i])*SCALE);}
    }
    return {min:lo,max:hi};
  }
  function tint(key,col,mul,mix){
    if(typeof key==='number')return mul(col,key);
    if(key==='g')return mix(col,PAINT.c,.5);
    return PAINT[key]||col;
  }
  /* Dessin : mêmes axes, même ancrage et même recul que le modèle natif (v42, verrouillé à la caméra). */
  function drawSilhouette(geo,w,cam,recoil,muzzle,Cx){
    const s=SIL[w.id]||SIL[w.sil];if(!s)return false;
    const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch),sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw);
    const f=[sy*cp,sp,cy*cp],r=[cy,0,-sy],u=[-sy*sp,cp,-cy*sp],re=(Number(recoil)||0)*.035;
    const at=(x,y,z)=>[cam.x+f[0]*(.19-re+z)+r[0]*(.12+x)+u[0]*(y-.11),cam.y+f[1]*(.19-re+z)+r[1]*(.12+x)+u[1]*(y-.11),
      cam.z+f[2]*(.19-re+z)+r[2]*(.12+x)+u[2]*(y-.11)];
    for(const q of s.p){
      const c=at(q[1]*SCALE,q[2]*SCALE,q[3]*SCALE);
      if(q[0]==='b')geo.obox(c,r,u,f,q[4]*SCALE,q[5]*SCALE,q[6]*SCALE,tint(q[7],w.c,Cx.mul,Cx.mix));
      else geo.cylAxis(c,q[0]==='c'?f:r,q[4]*SCALE,q[5]*SCALE,tint(q[6],w.c,Cx.mul,Cx.mix),10);
    }
    if(muzzle>0&&s.tip>0){const m=at(0,.004*SCALE,s.tip*SCALE+.02);geo.box(m[0]-.02,m[1]-.02,m[2]-.02,.08,.08,.08,[1,.65,.2]);}
    return true;
  }

  /* Tenue en main du rendu de secours. Le modèle natif est dessiné à 19 cm de l'œil, du côté gauche, et bouche l'écran : mêmes pièces,
   * ramenées à droite, plus petites, toujours dans le rayon de collision : un mur ne les coupe pas. L'image seule change ; la visée et le tir partent toujours de la caméra. */
  function held(geo,cam,k,thin=1){const cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch),sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),f=[sy*cp,sp,cy*cp],l=[cy,0,-sy],u=[-sy*sp,cp,-cy*sp],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const at=c=>{const d=[c[0]-cam.x,c[1]-cam.y,c[2]-cam.z],a=-(.13+(dot(d,l)-.12)*k),b=-.115+(dot(d,u)+.11)*k,q=.30+(dot(d,f)-.19)*k;return [0,1,2].map(i=>[cam.x,cam.y,cam.z][i]+l[i]*a+u[i]*b+f[i]*q);};
    return {obox:(c,r,v,w,x,y,z,col)=>geo.obox(at(c),r,v,w,x*k*thin,y*k,z*k,col),cylAxis:(c,d,r,h,col,n)=>geo.cylAxis(at(c),d,r*k,h*k,col,n),box:(x,y,z,w,h,d,col)=>{/* x et z au centre, y à la base */const p=at([x,y+h/2,z]);geo.box(p[0],p[1]-h*k/2,p[2],w*k,h*k,d*k,col);}};}

  function priceRows(arsenal){
    const rows=[],A=arsenal||{};
    for(const w of A.WEAPON_DEFS||[])if(PRICES[w.id])rows.push({id:w.id,name:w.name,group:'arme',bible:PRICES[w.id][0],game:PRICES[w.id][1]});
    for(const d of A.DEVICE_DEFS||[])if(PRICES[d.id])rows.push({id:d.id,name:d.name,group:'appareil',bible:PRICES[d.id][0],game:PRICES[d.id][1]});
    for(const p of A.PROTECTION_DEFS||[])if(PRICES[p.id])rows.push({id:p.id,name:p.name,group:'protection',bible:PRICES[p.id][0],game:PRICES[p.id][1]});
    for(const o of A.OUTFITS||[])if(!o.v27)rows.push({id:o.code,name:o.name,group:'tenue',bible:o.price,game:outfitPrice(o)});
    return rows;
  }
  function canonSection(){
    return {id:'combat',title:T.canonTitle,lead:T.canonLead,source:T.canonSource,
      entries:T.canon.map(([title,status,text])=>({title,status,text}))};
  }

  /* ---------------- navigateur ---------------- */
  const g=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  // Native const tables never change identity: resolved once (these wrappers run every frame).
  const consts={};
  const K=name=>consts[name]??(consts[name]=g(name));
  const soma=()=>root.__SOMA__;
  const S=()=>soma()?.state;
  const R={installed:{},errors:[],shot:null,incoming:null,arch:null,archK:1,archScaled:null,last:null,peek:null};
  function err(e){if(R.errors.length<12)R.errors.push(String(e?.message||e));}
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function say(t,sec=3){try{(root.announce||g('announce'))?.(t,sec);}catch{}}
  function rec(){return normalize(S()?.flags?.[FLAG]);}
  function write(r){const s=S();if(!s)return;s.flags??={};s.flags[FLAG]=JSON.parse(JSON.stringify(normalize(r)));}
  function persist(){try{g('save')?.();}catch(e){err(e);}}
  function difficulty(){return normalizeDifficulty(S()?.settings?.difficulty);}
  function level(){return LEVELS[difficulty()];}
  function wornIds(){try{const p=root.v27Player?.();return p?.equipment?Object.values(p.equipment).filter(Boolean):[];}catch{return [];}}
  function dayNow(){const d=S()?.city?.day;return finite(d)&&d>=1?Math.floor(d):1;}
  function districtNow(){const z=soma()?.zone;return z&&typeof z.district==='string'?z.district:null;}
  function isMachine(q){
    try{if(root.__SOMA_V42__?.isMachine)return !!root.__SOMA_V42__.isMachine(q);}catch{}
    return !!(q&&(q.v42Camera||q.kind==='policeDrone'||q.kind==='security'||['drone','turret'].includes(q.v32Role)));
  }

  // 4 — prix : installation synchrone, après l'arsenal et avant le chargement v37.
  function installPrices(){
    const W=g('WEAPONS'),E=g('V27_EQUIPMENT');let n=0;
    if(Array.isArray(W))for(const id of WEAPON_PRICE_IDS){const w=W.find(x=>x.id===id);
      if(w){if(!finite(w.biblePrice))w.biblePrice=PRICES[id][0];w.price=PRICES[id][1];n++;}}
    if(E)for(const id of EQUIPMENT_PRICE_IDS){const it=E[id];if(it){if(!finite(it.biblePrice))it.biblePrice=PRICES[id][0];it.price=PRICES[id][1];n++;}}
    const A=root.__SOMA_ARSENAL79__;let outfits=false;
    if(A?.setOutfitPrices&&Array.isArray(A.OUTFITS)){A.setOutfitPrices(Object.fromEntries(A.OUTFITS.filter(o=>!o.v27).map(o=>[o.code,outfitPrice(o)])));outfits=true;}
    return n===Object.keys(PRICES).length&&outfits;
  }

  // Enveloppe d'un propriétaire global : garde de profondeur (une seule application même si une autre extension
  // ré-enveloppe ensuite) et report des marqueurs déjà posés par les autres extensions.
  const depth={};
  function hook(name,impl){
    const base=root[name];if(typeof base!=='function'||base.combat79)return false;
    depth[name]??=0;
    const wrapped=function(){
      if(depth[name])return base.apply(this,arguments);
      depth[name]++;try{return impl.call(this,base,arguments);}finally{depth[name]--;}
    };
    for(const k of Object.keys(base))wrapped[k]=base[k];
    wrapped.combat79=true;root[name]=wrapped;return true;
  }
  function withIncoming(type,fn){const prev=R.incoming;R.incoming=type;try{return fn();}finally{R.incoming=prev;}}

  function afterShot(c){
    const q=c.hit;if(!q||!(c.before>0))return;
    if(c.mult&&c.mult!==1&&!q.combat79Told){q.combat79Told=true;say(c.mult>1?T.weak:T.resisted,1.2);}
    R.last={target:q.id??null,type:c.type,cls:c.cls,mult:c.mult||1,nonLethal:c.nonLethal,down:false,reward:false};
    if(q.health>0)return;
    R.last.down=true;q.combat79Down=c.nonLethal?'neutralised':'killed';
    const out=recordDown(rec(),c.nonLethal,districtNow(),dayNow());write(out.rec);
    if(c.nonLethal){
      let label='';
      if(out.reward)try{const F=root.__SOMA_FACTIONS79__,d=districtNow();F?.adjust?.(d,CONFIG.nonLethalRep,'neutralisation sans mort');
        label=F?.factions?.[d]||d;R.last.reward=true;}catch(e){err(e);}
      say(out.reward?T.neutralisedRep(label):T.neutralised,3);
    }
    persist();
  }
  function wrapOwners(){
    const I=R.installed;
    // 2 + 22 — dégâts reçus et dette : une seule statistique native, bornée par ses appelants.
    hook('v27Stats',(base,args)=>{const s=base.apply(null,args);if(!s||typeof s!=='object')return s;
      const lv=level();
      if(finite(s.damageTakenMult))s.damageTakenMult*=incomingFactor(difficulty(),wornIds(),R.incoming||'balistique');
      if(finite(s.debtGain))s.debtGain+=lv.debt;
      return s;});
    // Source réelle du coup → type (crochet officiel v32, boss v26, impulsion de police).
    const H=root.__SOMA_V32_COMBAT_HOOKS__;
    if(H&&typeof H.damage==='function'&&!H.damage.combat79)try{
      const base=H.damage,wrapped=function(amount,label,source){return withIncoming(incomingType(source),()=>base.call(this,amount,label,source));};
      for(const k of Object.keys(base))wrapped[k]=base[k];wrapped.combat79=true;H.damage=wrapped;I.damageHook=true;}catch(e){err(e);}
    hook('v26DamagePlayer',(base,args)=>withIncoming(incomingType(args[2]),()=>base.apply(null,args)));
    hook('policeStunPlayer',(base,args)=>{const amount=args[1]===undefined?6:args[1];
      return base.call(null,args[0],finite(amount)?amount*Math.max(.35,Math.min(1.75,incomingFactor(difficulty(),wornIds(),'electrique'))):amount);});
    // 2 + 3 — dégâts infligés : la cible est connue à la résolution native du tir, avant la lecture des dégâts.
    hook('shoot',function(base,args){
      const s=S(),W=K('WEAPONS'),w=Array.isArray(W)&&s?W[s.weapon]:null;
      if(!w)return base.apply(this,args);
      let chip=false;try{chip=!!root.v27Stats?.().nonlethal;}catch{}
      const c=R.shot={w,damage:w.damage,nonLethal:isNonLethal(w,chip),type:weaponType(w),hit:null,before:0,mult:1,cls:null};
      try{return base.apply(this,args);}
      finally{R.shot=null;w.damage=c.damage;try{afterShot(c);}catch(e){err(e);}}
    });
    hook('v34ResolveHit',(base,args)=>{const hit=base.apply(null,args),c=R.shot;
      if(c&&!c.hit&&hit?.enemy){c.hit=hit.enemy;c.before=Number(hit.enemy.health)||0;c.cls=targetClass(hit.enemy,isMachine(hit.enemy));
        const m=outgoingMult(c.type,c.cls);c.mult=m;if(m!==1)c.w.damage*=m;}
      return hit;});
    hook('raisePoliceHeat',function(base,args){const k=heatFactor(!!R.shot?.nonLethal);
      if(k===1||!finite(args[0]))return base.apply(this,args);
      return base.call(this,args[0]*k,...Array.prototype.slice.call(args,1));});
    // 1 — silhouettes : seules les armes « bx-* » sont redessinées.
    if(!R.peek)try{R.peek=(0,eval)('(function(){return [state.weapon,camera,recoil,muzzle];})');}catch(e){err(e);}
    hook('weaponGeo',function(base,args){
      try{const p=R.peek?.(),W=K('WEAPONS'),w=p&&Array.isArray(W)?W[p[0]]:null,Cx=K('C');
        /* le moteur de ville a un modèle sculpté pour chaque arme : la silhouette ne sert qu'au rendu d'origine */
        if(w&&root.__SOMA_CITY79__?.drawsWeapons?.()){R.drawn=w.id;return base.apply(this,args);}
        if(w&&(SIL[w.id]||SIL[w.sil])&&Cx&&args[0]&&drawSilhouette(held(args[0],p[1],.6),w,p[1],p[2],p[3],Cx)){R.drawn=w.id;return;}
        R.drawn=null;if(p&&args[0]?.obox)return base.call(this,held(args[0],p[1],.42,.42));}catch(e){err(e);}
      R.drawn=null;return base.apply(this,args);});
    // UI : type et résistance dans l'armurerie et l'arsenal.
    hook('v27RenderShop',(base,args)=>{const r=base.apply(null,args);try{decorateShop();}catch(e){err(e);}return r;});
    hook('renderArsenal',(base,args)=>{const r=base.apply(null,args);try{decorateArsenal();}catch(e){err(e);}return r;});
    hook('applySettings',function(base,args){const r=base.apply(this,args);try{syncOptions();}catch(e){err(e);}return r;});
  }

  // 22 — portée de détection : copie dérivée des archétypes natifs lue par la perception v70 ; Standard = l'objet natif.
  function syncDetection(){
    const V=root.__SOMA_V32__;if(!V?.archetypes)return;
    if(!R.arch)R.arch=V.archetypes;
    const k=level().detect;
    if(k===1){if(V.archetypes!==R.arch)V.archetypes=R.arch;return;}
    if(R.archK!==k||!R.archScaled){R.archScaled=scaleArchetypes(R.arch,k);R.archK=k;}
    if(V.archetypes!==R.archScaled)V.archetypes=R.archScaled;
  }
  function setDifficulty(id){
    const s=S();if(!s?.settings)return {ok:false,reason:'no-state'};
    if(!LEVEL_IDS.includes(id))return {ok:false,reason:'unknown-level'};
    s.settings.difficulty=id;syncDetection();
    try{if(typeof root.applySettings==='function')root.applySettings();else syncOptions();}catch(e){err(e);}
    persist();say(T.levelSet(T.levels[id]),2.5);
    return {ok:true,difficulty:id};
  }
  let form=null;
  function buildOptions(){
    const grid=document.querySelector('#options .panel .grid')||document.querySelector('#options .panel');
    if(!grid||document.getElementById('v79-difficulty'))return;
    form=document.createElement('fieldset');form.id='v79-difficulty';form.className='v79-difficulty';
    form.innerHTML=`<legend>${esc(T.optLegend)}</legend><label>${esc(T.optLabel)} <select data-v79-difficulty>${LEVEL_IDS.map(id=>
      `<option value="${id}">${esc(T.levels[id])}</option>`).join('')}</select></label><p data-v79-difficulty-text></p><p>${esc(T.optNote)}</p>`;
    grid.appendChild(form);
    form.querySelector('select').onchange=e=>setDifficulty(e.target.value);
    syncOptions();
  }
  function syncOptions(){
    if(!form)return;const d=difficulty(),sel=form.querySelector('select'),p=form.querySelector('[data-v79-difficulty-text]');
    if(sel.value!==d)sel.value=d;if(p.textContent!==T.levelText[d])p.textContent=T.levelText[d];
  }

  function typeLabel(t){return T.types[t]||t;}
  function resistText(id){const r=RESIST[id];return r?T.resistLine(Object.entries(r).map(([t,v])=>T.resistItem(typeLabel(t),Math.round(v*100))).join(', ')):'';}
  function addLine(host,cls,text){if(!host||host.querySelector('.'+cls))return;const el=document.createElement('small');el.className='v79-cb-line '+cls;el.textContent=text;host.appendChild(el);}
  function decorateShop(){
    const body=document.getElementById('shop27Body'),W=g('WEAPONS');if(!body)return;
    for(const b of body.querySelectorAll('[data-v27-buy-weapon]')){const w=Array.isArray(W)?W.find(x=>x.id===b.dataset.v27BuyWeapon):null;
      if(w)addLine(b.closest('article')?.querySelector('p'),'v79-cb-type',T.typeLine(typeLabel(weaponType(w))));}
    for(const b of body.querySelectorAll('[data-v27-buy]')){const t=resistText(b.dataset.v27Buy);
      if(t)addLine(b.closest('article')?.querySelector('p'),'v79-cb-resist',t);}
    if(body.querySelector('[data-v27-buy-weapon^="bx-"],[data-v27-buy^="bx-"]')&&!body.querySelector('.v79-cb-note')){
      const p=document.createElement('p');p.className='v79-cb-note';p.textContent=T.shopNote;body.appendChild(p);}
  }
  function decorateArsenal(){
    const grid=document.getElementById('arsenalGrid'),W=g('WEAPONS');if(!grid||!Array.isArray(W))return;
    for(const card of grid.querySelectorAll('.card')){const name=card.querySelector('h3')?.textContent,w=W.find(x=>x.name===name);
      if(w)addLine(card.querySelector('p'),'v79-cb-type',T.typeLine(typeLabel(weaponType(w))));}
  }

  // ---- Codex ----
  function codexHTML(){
    const W=g('WEAPONS')||[],A=root.__SOMA_ARSENAL79__,d=difficulty();
    const typed=W.filter(w=>weaponType(w)!=='balistique').map(w=>`<tr><td>${esc(w.name)}</td><td>${esc(typeLabel(weaponType(w)))}</td></tr>`).join('');
    const targets=Object.entries(TARGET_MULT).map(([cls,row])=>`<tr><td>${esc(T.classes[cls])}</td>${TYPES.map(t=>`<td>× ${row[t]}</td>`).join('')}</tr>`).join('');
    const E=g('V27_EQUIPMENT')||{};
    const prot=Object.keys(RESIST).map(id=>`<tr><td>${esc(E[id]?.name||id)}</td><td>${esc(resistText(id).replace(/^[^:]*:\s*/,''))}</td></tr>`).join('');
    const nl=W.filter(w=>w.kind==='non-létal').map(w=>esc(w.name)).join(', ');
    const rows=priceRows(A),weap=rows.filter(r=>r.group!=='tenue'),out=rows.filter(r=>r.group==='tenue');
    const table=list=>`<table class="cb-table"><tr><th>${esc(T.thItem)}</th><th>${esc(T.thBible)}</th><th>${esc(T.thGame)}</th></tr>${list.map(r=>
      `<tr><td>${esc(r.name)}</td><td>${esc(T.crBible(r.bible))}</td><td>${esc(T.cr(r.game))}</td></tr>`).join('')}</table>`;
    const pct=v=>(v>=0?'+':'−')+Math.abs(Math.round(v*100))+' %';
    return `<h3>${esc(T.codexTitle)}</h3><p>${esc(T.codexLead)}</p>
<h4>${esc(T.hTypes)}</h4><p>${esc(T.pTypes)}</p><table class="cb-table"><tr><th>${esc(T.thWeapon)}</th><th>${esc(T.thType)}</th></tr>${typed}</table>
<h4>${esc(T.hTargets)}</h4><p>${esc(T.pTargets)}</p><table class="cb-table"><tr><th>${esc(T.thTarget)}</th>${TYPES.map(t=>`<th>${esc(typeLabel(t))}</th>`).join('')}</tr>${targets}</table>
<h4>${esc(T.hProtections)}</h4><p>${esc(T.pProtections)} ${esc(T.capNote(Math.round(RESIST_CAP*100)))}</p><table class="cb-table"><tr><th>${esc(T.thProtection)}</th><th>${esc(T.thResist)}</th></tr>${prot}</table>
<h4>${esc(T.hSources)}</h4><p>${esc(T.pSources)}</p>
<h4>${esc(T.hNonLethal)}</h4><p>${esc(T.pNonLethal(Math.round(CONFIG.nonLethalHeat*100),'@@'))
      .replace('@@',nl)}</p>
<h4>${esc(T.hDifficulty)}</h4><p>${esc(T.pDifficulty)} <b>${esc(T.current(T.levels[d]))}</b></p>
<table class="cb-table"><tr><th>${esc(T.thLevel)}</th><th>${esc(T.thDamage)}</th><th>${esc(T.thDetect)}</th><th>${esc(T.thDebt)}</th></tr>${LEVEL_IDS.map(id=>
      `<tr><td>${esc(T.levels[id])}</td><td>${pct(LEVELS[id].damage-1)}</td><td>${pct(LEVELS[id].detect-1)}</td><td>${pct(LEVELS[id].debt)}</td></tr>`).join('')}</table>
<p class="note">${esc(T.limitDetect)}</p>
<h4>${esc(T.hPrices)}</h4><p>${esc(T.pPrices(INCOME.job,INCOME.start))}</p>${table(weap)}<p>${esc(T.outfitsRule)}</p>${table(out)}
<h4>${esc(T.hSilhouettes)}</h4><p>${esc(T.pSilhouettes(SIL_IDS.length))}</p>`;
  }
  function registerAll(){
    const C=root.__SOMA_CODEX79__,BI=root.__SOMA_BIBLE79__,I=R.installed;
    if(C?.registerPage&&!I.codex)try{C.registerPage({id:'combat',label:T.codexLabel,small:T.codexSmall,render:codexHTML});I.codex=true;}catch(e){err(e);}
    if(BI?.addCanonSection&&!I.canon)try{BI.addCanonSection(canonSection());I.canon=true;}catch(e){err(e);}
  }
  const CSS=`.v79-cb-line{display:block;color:#e7ba74;font-size:12px}.v79-cb-resist{color:#59d9d2}.v79-cb-note{color:#8aa3a8;font-size:12px;margin-top:10px}
.v79-difficulty{border:1px solid #2a4a52;padding:10px 14px;margin-top:10px}.v79-difficulty legend{color:#e7ba74;letter-spacing:.08em}
.v79-difficulty select{background:#12232b;color:#d8e4e6;border:1px solid #59d9d2;padding:3px 8px}.v79-difficulty p{font-size:12px;color:#b9cfd2;margin:6px 0 0}
#v79-codex .cb-table{border-collapse:collapse;font-size:13px;margin:6px 0 12px}#v79-codex .cb-table td,#v79-codex .cb-table th{border:1px solid #2a4a52;padding:3px 8px;text-align:left}`;
  function setup(){
    if(!soma()?.state||!document.body){setTimeout(setup,150);return;}
    const style=document.createElement('style');style.id='soma-v79-combat-style';style.textContent=CSS;document.head.appendChild(style);
    const tick=()=>{try{R.installed.prices=installPrices();registerAll();wrapOwners();buildOptions();syncOptions();syncDetection();}catch(e){err(e);}};
    tick();setInterval(tick,400);
  }
  const API={version:VERSION,FLAG,T,TYPES,TYPE_BY_ID,TARGET_MULT,RESIST,RESIST_CAP,LEVELS,LEVEL_IDS,CONFIG,INCOME,PRICES,SIL_IDS,SCALE,
    weaponType,targetClass,outgoingMult,incomingType,resistance,normalizeDifficulty,incomingFactor,scaleArchetypes,isNonLethal,heatFactor,
    fresh,normalize,recordDown,gamePrice,outfitPrice,silhouette,silhouetteBounds,drawSilhouette,held,priceRows,canonSection,
    difficulty:()=>difficulty(),setDifficulty,record:()=>rec(),last:()=>R.last?{...R.last}:null,drawn:()=>R.drawn||null,
    typeOf:id=>{const W=g('WEAPONS');return weaponType(Array.isArray(W)?W.find(w=>w.id===id):null);},
    snapshot:()=>({owner:'soma-v79-combat',version:VERSION,newPersistenceDomain:false,recordOwner:`state.flags["${FLAG}"]`,
      settingsOwner:'state.settings.difficulty',priceOwner:'WEAPONS / V27_EQUIPMENT / __SOMA_ARSENAL79__ (tenues)',
      reputationOwner:'state.reputation (__SOMA_FACTIONS79__.adjust)',installed:{...R.installed},difficulty:difficulty(),
      detectionScale:R.archK,record:rec(),errors:R.errors.slice()})};
  if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
  root.__SOMA_COMBAT79__=API;
  // Synchrone : les prix sont posés avant le chargement v37 (DOMContentLoaded), après l'installation de l'arsenal.
  try{R.installed.prices=installPrices();}catch(e){err(e);}
  setup();
})(typeof window!=='undefined'?window:globalThis);
