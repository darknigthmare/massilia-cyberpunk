/* SOMA v79 arsenal : les catalogues de la bible partagée dans le jeu.
 * Canon : branche docs/shared-universe-bible — DESIGN_CATALOGS.md (24 armes, 18 véhicules),
 * EQUIPMENT_BIBLE.md (10 fabricants, EQ001–EQ040, règles d'équipement), WORLD_MISSIONS_BIBLE.md
 * (8 événements dynamiques), CORPORATE_OPERATIONS_BIBLE.md (6 escouades). Synthèse : docs/BIBLE_JEU.md §12.
 * Toutes les valeurs de la bible sont des « hypothèses de jeu » ; ce fichier les convertit ainsi :
 *  - Armes → entrées natives de WEAPONS (poussées, jamais réordonnées ; ids « bx-<slug> ») :
 *    damage = dégâts bible ; rate (secondes entre deux tirs) = 60 / cadence par minute ;
 *    mag = capacité ; reserve = 5 × capacité ; range = portée bible × 2,8 (étalon : P-12 TRAME,
 *    portée native 70, ↔ pistolet bible 25 m) ; lames, matraque et outil gardent l'allonge native
 *    de mêlée (2,2) ; price = prix bible ; reload et kind d'après la famille ; shape d'une arme
 *    native de même famille. Les armes de mêlée gardent mag 1 / réserve 0 comme l'ÉCLAT MONOFIL.
 *    Écarts : la matraque Vigile (capacité 0) devient une arme non létale native, qui exige des
 *    charges (10 + 50) ; le filet Ancre (0 dégât) inflige 30 points de jauge de neutralisation
 *    non létale (le natif n'a pas de jauge séparée : une cible non létale n'est pas rendue hostile).
 *  - Gabian Œil, Silence et Relais (sans dégâts) ne sont pas des armes : ce sont des objets v27
 *    d'emplacement « utility » avec des clés d'effet natives (portée, trace, régénération).
 *  - Protections EQ027–EQ032 : objets v27 « torso » natifs (blindage, dégâts reçus, mobilité) ;
 *    une seule protection spécialisée portée à la fois (plafond commun : refus du cumul en « flex »).
 *  - Véhicules : 10 fabricants dans VEHICLE_BRANDS, chaque modèle pilotable dans VEHICLE_MODELS du type
 *    natif le plus proche (noms en ville) ; places : information ; achat, appel et autonomie : extension garage.
 *  - Tenues : aucun rendu d'apparence (vue subjective). Garde-robe dans state.flags["arsenal79"].
 *  - Événements : moteur éphémère déterministe (jour, heure de jeu, district), un seul à la fois.
 * Propriétaires réutilisés : WEAPONS / state.unlocked / state.ammo, v27 (V27_DATA, inventaire,
 * v27Buy/v27BuyWeapon/v27Price), v30 (__SOMA_V30__.weapons : usure par nom d'arme), météo native,
 * billboards/arcade/netrun/factions/codex/bible v79. Aucune clé de stockage, aucun domaine de sauvegarde. */
(function(root){
  'use strict';
  const VERSION='0.79.0';
  const ART='art/illustrations/';
  const FLAG='arsenal79';
  const RANGE_K=2.8,MELEE_REACH=2.2,SLOT_H=4,WARN_H=.3,GAME_H_PER_S=.012;

  /* ---------------- Fabricants (EQUIPMENT_BIBLE) ---------------- */
  const MAKERS=Object.freeze([
    ['gabian-mobilite','Gabian Mobilité','transport populaire','scooters, microcars, drones','#59d9d2',null],
    ['forge-phoceenne','Forge Phocéenne','industrie','outils, blindages, moteurs','#ff8b43',null],
    ['azur-transit','Azur Transit','transport collectif','tram, taxi, ferry','#5faec0',null],
    ['darse-marine','Darse Marine','navigation','skiffs, vedettes','#4cb7d2',null],
    ['craie-atelier','Craie Atelier','médecine indépendante','implants, soins','#d8f1ee','Chirurgiens de Craie'],
    ['soma-morphologie','SÔMA Morphologie','division proposée de SÔMA','corps, peau, licences','#f06f60','SÔMA Concessions'],
    ['euromed-defense','Euromed Défense','division proposée du Directoire','sécurité, véhicules','#e7ba74','Directoire Euromed'],
    ['velours-libre','Velours Libre','coopérative proposée','vêtements, accessoires','#df5ca4','Réseau Velours'],
    ['sodium-energie','Sodium Énergie','énergie','cellules, dissipateurs','#ffd36b',null],
    ['nautile-systems','Nautile Systems','submersion','respiration, submersibles','#7fd6ff',null]
  ].map(([slug,name,role,products,accent,parent])=>Object.freeze({slug,name,role,products,accent,parent,logo:'logo-'+slug})));
  const MAKER=Object.freeze(Object.fromEntries(MAKERS.map(m=>[m.slug,m])));

  /* ---------------- Armes (DESIGN_CATALOGS, 24) ----------------
   * [code, slug, nom, famille, dégâts, cadence/min, capacité, portée m, prix, spécificité, fabricant (attribution par le nom)] */
  const BIBLE_WEAPONS=Object.freeze([
    ['01','gabian-9','Gabian-9','pistolet',24,300,12,25,180,'fiable',null],
    ['02','craie-p7','Craie P7','pistolet',18,360,16,20,240,'signature réduite','craie-atelier'],
    ['03','silex','Silex','revolver',65,90,6,35,480,'impact',null],
    ['04','mistral-k','Mistral K','mitraillette',15,750,30,20,420,'mobilité',null],
    ['05','velours-compact','Velours Compact','mitraillette',13,900,24,15,520,'discrétion','velours-libre'],
    ['06','euromed-f4','Euromed F4','assaut',30,540,30,50,700,'standard','euromed-defense'],
    ['07','phocee-libre-f2','Phocée Libre F2','assaut',28,480,25,45,560,'réparable',null],
    ['08','forge-12','Forge 12','pompe',80,65,6,12,450,'dispersion','forge-phoceenne'],
    ['09','calanque-c8','Calanque C8','carabine',48,180,10,65,620,'précision',null],
    ['10','if-longue-vue','If Longue Vue','précision',95,45,5,100,1100,'lent',null],
    ['11','mole-support','Môle Support','mitrailleuse',22,650,60,45,950,'chaleur',null],
    ['12','orage','Orage','EMP',35,60,4,18,800,'disruption',null],
    ['13','sodium','Sodium','impulsion',70,90,8,30,1050,'thermique','sodium-energie'],
    ['14','fil-de-craie','Fil de Craie','lame',45,80,0,2,380,'silencieux','craie-atelier'],
    ['15','vigile','Vigile','matraque',20,100,0,2,150,'non létal',null],
    ['16','ancre','Ancre','filet',0,30,3,10,350,'contention',null],
    ['17','forge-decoupe','Forge Découpe','outil',55,60,0,2,300,'industriel','forge-phoceenne'],
    ['18','gabian-oeil','Gabian Oeil','drone',0,0,0,40,600,'scan','gabian-mobilite'],
    ['19','silence','Silence','brouilleur',0,0,0,12,420,'réseau',null],
    ['20','corniche-s','Corniche S','carabine',42,240,12,55,900,'optique',null],
    ['21','darse','Darse','pompe',60,120,8,10,720,'rapide',null],
    ['22','mistral-l','Mistral L','impulsion',40,240,16,25,840,'chaleur',null],
    ['23','veilleur','Veilleur','pistolet',12,240,10,15,210,'disruption',null],
    ['24','relais','Relais','drone',0,0,0,30,750,'réparation','gabian-mobilite']
  ].map(([code,slug,name,family,damage,cadence,capacity,range,price,spec,maker])=>
    Object.freeze({code,slug,name,family,damage,cadence,capacity,range,price,spec,maker,art:'arme-'+slug})));
  // Native shapes of the same family (WEAPONS entries of the frozen core).
  const SHAPES=Object.freeze({pistol:[.34,.18,.62],silent:[.34,.17,.72],smg:[.5,.22,.7],rifle:[.58,.24,.92],shotgun:[.62,.26,1.02],
    sniper:[.55,.24,1.25],heavy:[.76,.36,1.05],pulse:[.5,.32,.82],blade:[.12,.08,.9],pacifier:[.4,.2,.55]});
  const FAMILY=Object.freeze({
    pistolet:{kind:'semi',reload:1.2,shape:'pistol'},revolver:{kind:'semi',reload:1.8,shape:'pistol'},
    mitraillette:{kind:'auto',reload:1.4,shape:'smg'},assaut:{kind:'auto',reload:1.6,shape:'rifle'},
    pompe:{kind:'pompe',reload:1.9,shape:'shotgun'},carabine:{kind:'précision',reload:1.7,shape:'rifle'},
    'précision':{kind:'précision',reload:2.2,shape:'sniper'},mitrailleuse:{kind:'lourd',reload:2.4,shape:'heavy'},
    EMP:{kind:'impulsion',reload:2,shape:'pulse'},impulsion:{kind:'impulsion',reload:1.8,shape:'pulse'},
    lame:{kind:'mêlée',reload:0,shape:'blade',melee:true},outil:{kind:'mêlée',reload:0,shape:'blade',melee:true},
    matraque:{kind:'non-létal',reload:1,shape:'blade',melee:true,charges:10},filet:{kind:'non-létal',reload:2.2,shape:'pacifier'},
    drone:null,brouilleur:null});
  const KIND_OVERRIDE=Object.freeze({'craie-p7':['silencieux','silent'],veilleur:['impulsion','pistol']});
  const GAUGE_DAMAGE=Object.freeze({ancre:30}); // jauge non létale (hypothèse du jeu, 0 dans la bible)
  const PALETTE=Object.freeze(['#59d9d2','#df5ca4','#e7ba74','#46d6c7','#ff7a59','#8ed0ff','#c98bff','#9fd88a']);
  const round=(v,d=3)=>Math.round(v*10**d)/10**d;
  /* Pure conversion of one bible row to a native WEAPONS entry (without c), or null for equipment. */
  function convertWeapon(b){
    const fam=FAMILY[b.family];if(!fam)return null;
    const [kind,shape]=KIND_OVERRIDE[b.slug]||[fam.kind,fam.shape];
    const melee=!!fam.melee,charges=fam.charges||0;
    const mag=charges||(melee?1:b.capacity),reserve=charges?charges*5:melee?0:b.capacity*5;
    const i=BIBLE_WEAPONS.indexOf(b);
    return {id:'bx-'+b.slug,name:b.name.toLocaleUpperCase('fr-FR'),kind,damage:GAUGE_DAMAGE[b.slug]??b.damage,mag,reserve,
      rate:round(60/b.cadence),reload:fam.reload,range:melee?MELEE_REACH:round(b.range*RANGE_K,1),
      col:PALETTE[(i<0?0:i)%PALETTE.length],price:b.price,shape:SHAPES[shape].slice(),bible:b.code};
  }
  const WEAPON_DEFS=Object.freeze(BIBLE_WEAPONS.map(convertWeapon).filter(Boolean).map(w=>Object.freeze(w)));
  const WEAPON_IDS=Object.freeze(WEAPON_DEFS.map(w=>w.id));
  /* Armes alternatives (ajout du jeu, hors bible) : une autre façon de tenir un rôle connu, avec un défaut assumé. `sil` : silhouette
   * de secours du rendu d'origine. Le procédé (guidage, charge, rebond) vient de tech-runtime.
   * [code, nom, genre, dégâts, chargeur, réserve, cadence s, recharge s, portée m, prix, forme, sil, couleur] */
  const ALT_DEFS=Object.freeze([
    ['goeland','GOÉLAND','semi',21,15,75,.17,1.35,78,620,'pistol','bx-gabian-9','#8ed0ff'],
    ['burin','BURIN','semi',82,5,25,.8,2,52,760,'pistol','bx-silex','#ff7a59'],
    ['oursin','OURSIN','non-létal',26,8,40,.42,1.5,34,540,'pistol','bx-veilleur','#c98bff'],
    ['sirocco','SIROCCO','auto',11,64,256,.062,2.5,44,780,'smg','bx-mistral-k','#e7ba74'],
    ['tramontane','TRAMONTANE','auto',17,24,120,.095,1.5,64,730,'smg','bx-velours-compact','#59d9d2'],
    ['frioul','FRIOUL','auto',25,32,160,.125,2,130,1180,'rifle','bx-euromed-f4','#46d6c7'],
    ['vallon','VALLON','précision',62,8,40,.5,1.9,190,820,'rifle','bx-corniche-s','#e7ba74'],
    ['etoile','ÉTOILE','impulsion',84,3,15,1.5,2.8,280,1650,'sniper','bx-sodium','#59d9d2'],
    ['rascasse','RASCASSE','pompe',46,12,48,.34,2.6,28,980,'shotgun','bx-forge-12','#ff7a59'],
    ['planier','PLANIER','pompe',128,2,20,.45,1.7,42,690,'shotgun','bx-darse','#9fd88a'],
    ['cade','CADE','mêlée',62,1,0,.92,0,2.7,640,'blade','bx-fil-de-craie','#df5ca4'],
    ['rame','RAME','non-létal',30,10,50,.8,1.2,2.9,320,'blade','bx-vigile','#8ed0ff']
  ].map(([k,name,kind,damage,mag,reserve,rate,reload,range,price,shape,sil,col])=>Object.freeze({id:'alt-'+k,name,kind,damage,mag,reserve,rate,reload,range,col,price,shape:SHAPES[shape].slice(),sil,alt79:true})));
  const ALL_DEFS=Object.freeze([...WEAPON_DEFS,...ALT_DEFS]),ALL_IDS=Object.freeze(ALL_DEFS.map(w=>w.id));
  // Support devices of the bible: native v27 equipment, slot utility, native effect keys only.
  const DEVICE_DEFS=Object.freeze([
    {id:'bx-gabian-oeil',slug:'gabian-oeil',name:'Gabian Œil (drone d’observation)',slot:'utility',price:600,rarity:'rare',effects:{range:.08},
     text:'Le drone désigne la cible : +8 % de portée effective des armes (clé native « range »).'},
    {id:'bx-silence',slug:'silence',name:'Silence (brouilleur réseau)',slot:'utility',price:420,rarity:'rare',effects:{trace:-.12,programCooldown:-.05},
     text:'Brouillage local : −12 % de trace réseau et −5 % de délai des programmes (clés natives « trace », « programCooldown »).'},
    {id:'bx-relais',slug:'relais',name:'Relais (drone de réparation)',slot:'utility',price:750,rarity:'rare',effects:{regen:.3},
     text:'Réparation de terrain : régénération lente sous 45 % d’intégrité (clé native « regen »).'}
  ].map(d=>Object.freeze({...d,effects:Object.freeze(d.effects),art:'arme-'+d.slug,v27:true})));

  /* ---------------- Véhicules (18) ----------------
   * [code, slug, nom, type, vitesse km/h, places, intégrité, autonomie min, prix, particularité, type natif|null, marque] */
  const BIBLE_VEHICLES=Object.freeze([
    ['01','gabian','Gabian','scooter',65,1,80,35,600,'ruelles','courierBike','Gabian Mobilité'],
    ['02','mistral-r','Mistral R','moto',125,2,110,40,1400,'rapide','streetBike','Mistral Motors'],
    ['03','cigale','Cigale','microcar',80,2,150,55,1800,'compact','micro','Gabian Mobilité'],
    ['04','corniche-lx','Corniche LX','berline',115,4,220,60,4200,'prestige','sedan','Euromed Mobility'],
    ['05','craie-mobile','Craie Mobile','fourgon',75,4,260,55,3500,'soins','medevac','Craie Atelier'],
    ['06','euromed-bastion','Euromed Bastion','blindé',65,6,500,40,9000,'protection','security','Euromed Défense'],
    ['07','forge-atlas','Forge Atlas','camion',55,2,420,70,6500,'fret','cargoTruck','Forge Phocéenne'],
    ['08','taxi-azur','Taxi Azur','taxi',80,4,180,60,0,'service','taxi','Azur Transit'],
    ['09','tram-phoceen','Tram Phocéen','tram',70,40,600,0,0,'ligne fixe',null,'Azur Transit'],
    ['10','darse-s1','Darse S1','skiff',55,2,130,45,1600,'faible tirant','boat','Darse Marine'],
    ['11','if-patrol','If Patrol','vedette',75,4,250,55,4500,'escorte','boat','Darse Marine'],
    ['12','nautile','Nautile','submersible',25,2,300,35,7000,'profondeur',null,'Nautile Systems'],
    ['13','gabian-cargo','Gabian Cargo','drone',45,0,90,25,1200,'livraison',null,'Gabian Mobilité'],
    ['14','euromed-halo','Euromed Halo','navette',140,6,320,35,12000,'couloir aérien','airVan','Euromed Défense'],
    ['15','velours-nuit','Velours Nuit','moto',95,2,100,45,2100,'discrétion','cruiserBike','Velours Executive'],
    ['16','forge-mule','Forge Mule','fourgon',60,3,300,65,2800,'atelier','service','Forge Phocéenne'],
    ['17','calanque-sauvetage','Calanque Sauvetage','vedette',50,5,280,60,3800,'secours','boat','Darse Marine'],
    ['18','garlaban-rover','Garlaban Rover','microcar',45,2,240,70,2900,'terrain','rover','Gabian Mobilité']
  ].map(([code,slug,name,type,speed,seats,integrity,autonomy,price,special,kind,brand])=>
    Object.freeze({code,slug,name,type,speed,seats,integrity,autonomy,price,special,kind,brand,art:'vehicule-'+slug})));
  const NOT_PILOTABLE=Object.freeze({'tram-phoceen':'se prend comme passager aux arrêts (trajet rapide payant)',
    nautile:'aucune navigation sous-marine simulée','gabian-cargo':'aucun drone pilotable dans cette édition'});
  // Native brand records {accent,badge} for the 10 manufacturers.
  const BRAND_DEFS=Object.freeze(Object.fromEntries(MAKERS.map(m=>[m.name,Object.freeze({accent:m.accent,badge:'#f4fbff'})])));
  function vehicleModels(){const out={};for(const v of BIBLE_VEHICLES)if(v.kind)(out[v.kind]??=[]).push([v.brand,v.name]);return out;}

  /* ---------------- Tenues (EQ001–EQ040) ----------------
   * [code, emplacement bible, modèle, fabricant (attribution du jeu), prix (hypothèse), score de licence, contextes] */
  const SLOT_OF=Object.freeze({'Torse':'torse','Jambes':'jambes','Tête':'tete','Pieds':'pieds','Protection':'protection','Accessoire':'accessoire'});
  const SLOTS=Object.freeze(['tete','torse','jambes','pieds','protection','accessoire']);
  const SLOT_LABEL=Object.freeze({tete:'Tête',torse:'Torse',jambes:'Jambes',pieds:'Pieds',protection:'Protection',accessoire:'Accessoire'});
  const OUTFITS=Object.freeze([
    ['EQ001','Torse','veste docker','velours-libre',70,0,['ouvrier']],['EQ002','Torse','blouson Mistral','velours-libre',95,0,[]],
    ['EQ003','Torse','gilet Forge','forge-phoceenne',80,0,['ouvrier']],['EQ004','Torse','chemise Corniche','velours-libre',120,1,[]],
    ['EQ005','Torse','manteau Velours','velours-libre',140,0,[]],['EQ006','Torse','combinaison Craie','craie-atelier',130,0,['integral','medical']],
    ['EQ007','Torse','poncho marin','darse-marine',60,0,['amphibie']],['EQ008','Torse','veste de réfugié','velours-libre',30,0,[]],
    ['EQ009','Jambes','pantalon cargo','velours-libre',55,0,[]],['EQ010','Jambes','jean renforcé','velours-libre',65,0,[]],
    ['EQ011','Jambes','pantalon clinique','craie-atelier',60,0,['medical']],['EQ012','Jambes','pantalon habillé','velours-libre',110,1,[]],
    ['EQ013','Jambes','cuissard technique','forge-phoceenne',90,0,[]],['EQ014','Jambes','combinaison étanche','nautile-systems',160,0,['integral','amphibie']],
    ['EQ015','Tête','casquette portuaire','velours-libre',30,0,[]],['EQ016','Tête','capuche','velours-libre',35,0,[]],
    ['EQ017','Tête','casque moto','gabian-mobilite',90,0,[]],['EQ018','Tête','visière industrielle','forge-phoceenne',85,0,[]],
    ['EQ019','Tête','masque filtrant','nautile-systems',70,0,['filtre']],['EQ020','Tête','casque Euromed','euromed-defense',160,2,[]],
    ['EQ021','Pieds','bottes de quai','darse-marine',60,0,[]],['EQ022','Pieds','chaussures urbaines','velours-libre',55,0,[]],
    ['EQ023','Pieds','bottes isolantes','sodium-energie',110,0,['isolant']],['EQ024','Pieds','chaussures de gala','velours-libre',150,1,[]],
    ['EQ025','Pieds','palmes','nautile-systems',45,0,['amphibie']],['EQ026','Pieds','chaussures médicales','craie-atelier',65,0,['medical']],
    ['EQ027','Protection','gilet souple','forge-phoceenne',220,0,[]],['EQ028','Protection','plaque thoracique','forge-phoceenne',340,0,[]],
    ['EQ029','Protection','armure lourde','euromed-defense',480,0,[]],['EQ030','Protection','protection thermique','sodium-energie',300,0,[]],
    ['EQ031','Protection','protection électrique','sodium-energie',300,0,['isolant']],['EQ032','Protection','harnais amphibie','nautile-systems',260,0,['amphibie']],
    ['EQ033','Accessoire','badge de licence','soma-morphologie',140,2,[]],['EQ034','Accessoire','écharpe','velours-libre',25,0,[]],
    ['EQ035','Accessoire','lunettes','velours-libre',40,0,[]],['EQ036','Accessoire','bracelet réseau','sodium-energie',90,0,[]],
    ['EQ037','Accessoire','sacoche','velours-libre',45,0,[]],['EQ038','Accessoire','ceinture outil','forge-phoceenne',60,0,['ouvrier']],
    ['EQ039','Accessoire','pendentif relais','sodium-energie',75,0,[]],['EQ040','Accessoire','écusson faction','velours-libre',20,0,[]]
  ].map(([code,slotName,model,maker,price,social,tags])=>{
    const slot=SLOT_OF[slotName],n=code.slice(2);
    return Object.freeze({code,slot,model,name:model.charAt(0).toLocaleUpperCase('fr-FR')+model.slice(1),maker,price,social,tags:Object.freeze(tags),
      art:'tenue-eq'+n,v27:slot==='protection'?'bx-eq'+n:null});
  }));
  const OUTFIT=Object.freeze(Object.fromEntries(OUTFITS.map(o=>[o.code,o])));
  // Protections = native v27 torso items (bounded values below the existing NULL armoured vest, maxArmor 36).
  const PROTECTION_EFFECTS=Object.freeze({EQ027:{maxArmor:14},EQ028:{maxArmor:24,move:-.02},EQ029:{maxArmor:34,damageTaken:-.04,move:-.06,noise:.1},
    EQ030:{maxArmor:10,damageTaken:-.04},EQ031:{maxArmor:10,damageTaken:-.03},EQ032:{maxArmor:8,sprint:.03}});
  const PROTECTION_DEFS=Object.freeze(OUTFITS.filter(o=>o.v27).map(o=>Object.freeze({id:o.v27,name:o.name+' ('+MAKER[o.maker].name+')',slot:'torso',
    price:o.price,rarity:o.price>=400?'epic':o.price>=300?'rare':'uncommon',effects:Object.freeze({...PROTECTION_EFFECTS[o.code]}),bible:o.code})));
  const PROTECTION_IDS=Object.freeze(PROTECTION_DEFS.map(p=>p.id));
  const V27_DEFS=Object.freeze([...PROTECTION_DEFS,...DEVICE_DEFS]);
  const OUTFIT_VENDORS=Object.freeze(['bodies','black']); // Atelier des Corps Libres, Marché noir des Identités (Velours)
  const STALL_SLOTS=Object.freeze(['accessoire','tete']);
  const CONFIG=Object.freeze({licenceScore:2,heatEvidence:40,generator:25,strikeFund:20,strikeRate:.2,marketRate:-.15,
    licenceFee:30,bypassHeat:6,rescueReward:60,rescueMedicalBonus:20,rescueShelterMin:24,tideMove:.05,tideGear:.04,mistralSprint:.05,maxEvents:64,eventsPerDay:Object.freeze([1,2])});
  function effectText(o){
    if(o.v27){const e=PROTECTION_EFFECTS[o.code];return `Objet d’équipement v27 (torse) : blindage max +${e.maxArmor}`+(e.damageTaken?`, dégâts reçus ${Math.round(e.damageTaken*100)} %`:'')+
      (e.move?`, marche ${Math.round(e.move*100)} %`:'')+(e.sprint?`, sprint +${Math.round(e.sprint*100)} %`:'')+(e.noise?', plus bruyante':'')+
      (o.tags.includes('isolant')?' · rétablit les terminaux pendant une panne':'')+(o.tags.includes('amphibie')?' · marche facilitée pendant la marée':'')+'.';}
    const out=[];if(o.social)out.push(`licence +${o.social} au contrôle (sans garantir d’identité)`);
    if(o.tags.includes('integral'))out.push('combinaison intégrale : réserve torse et jambes');
    if(o.tags.includes('isolant'))out.push('panne électrique : vous rebranchez les terminaux');
    if(o.tags.includes('amphibie'))out.push(`marée : marche +${CONFIG.tideGear*100} % au lieu de −${CONFIG.tideMove*100} %`);
    if(o.tags.includes('filtre'))out.push(`mistral : sprint +${CONFIG.mistralSprint*100} %`);
    if(o.tags.includes('ouvrier'))out.push('grève : solidarité, négociation ouverte');
    if(o.tags.includes('medical'))out.push(`secours : +${CONFIG.rescueMedicalBonus} CR à l’évacuation`);
    return out.length?out.join(' · ')+'.':'Apparence et contexte social ; aucun effet de combat.';
  }

  /* ---------------- Événements dynamiques (8) ---------------- */
  const EVENTS=Object.freeze([
    {id:'panne-electrique',name:'Panne électrique',duration:1,districts:null,slots:null,blocking:true,
     warn:'Délestage annoncé sur le réseau du district.',effect:'Bornes d’arcade et panneaux éteints ; terminaux des comptoirs indisponibles.',
     solution:`Bottes isolantes (EQ023) ou protection électrique (EQ031) portées, ou relancer le générateur de secours (${CONFIG.generator} CR).`,
     back:'Courant rétabli : bornes, panneaux et terminaux reviennent.'},
    {id:'mistral',name:'Mistral',duration:1.5,districts:null,slots:null,blocking:false,
     warn:'Coup de mistral annoncé : rafales sur les toits et la rade.',effect:'La météo native passe au mistral pendant toute la durée.',
     solution:`Masque filtrant (EQ019) : sprint +${CONFIG.mistralSprint*100} %. Décollages refusés pendant la durée : itinéraires terrestres ou maritimes.`,back:'Le vent tombe ; la météo reprend son cours.'},
    {id:'maree',name:'Marée',duration:1.4,districts:['port','calanques','corniche','if'],slots:null,blocking:false,
     warn:'Coefficient de marée exceptionnel : quais bas bientôt immergés.',effect:`Eau aux chevilles : marche −${CONFIG.tideMove*100} % dans le district.`,
     solution:`Tenue amphibie (poncho, combinaison étanche, palmes ou harnais) : marche +${CONFIG.tideGear*100} % au lieu du malus. Aucune géométrie de quai n’est modifiée.`,back:'La mer se retire des quais.'},
    {id:'greve',name:'Grève',duration:1.5,districts:['port','forge','station','relais'],slots:null,blocking:false,
     warn:'Préavis de grève des dockers et des livreurs.',effect:`Stock réduit : prix +${CONFIG.strikeRate*100} % dans les comptoirs du district.`,
     solution:`Négocier (réputation Favorable du district, ou tenue de travail) ou soutenir la caisse de grève (${CONFIG.strikeFund} CR).`,back:'Accord signé : les prix reviennent.'},
    {id:'controle-licence',name:'Contrôle de licence',duration:1,districts:['corniche','couronne','port','velours'],slots:null,blocking:true,
     warn:'Point de contrôle Euromed en cours d’installation.',effect:'Un point de contrôle s’installe près de vous : inspection des licences.',
     solution:`Montrer une licence (tenue : badge, casque Euromed, tenue habillée ; score ${CONFIG.licenceScore}), payer le recours (${CONFIG.licenceFee} CR) ou contourner (chaleur police).`,
     back:'Le point de contrôle est levé.'},
    {id:'secours',name:'Secours',duration:1.2,districts:null,slots:null,blocking:false,
     warn:'Alerte de secours civil diffusée sur les fréquences du district.',effect:'Des civils attendent une évacuation vers un abri.',
     solution:`Rejoindre les civils puis les conduire à l’abri : ${CONFIG.rescueReward} CR, une seule fois par alerte.`,back:'L’alerte est levée.'},
    {id:'marche-nocturne',name:'Marché nocturne',duration:2,districts:['port','velours','station','relais'],slots:[5,0],blocking:false,
     warn:'Les étals du marché nocturne s’installent.',effect:`Remise de ${-CONFIG.marketRate*100} % dans les comptoirs du district et étal temporaire (accessoires, couvre-chefs).`,
     solution:'Profiter de l’étal tant qu’il est ouvert.',back:'Les étals ferment.'},
    {id:'rupture-reseau',name:'Rupture réseau',duration:1,districts:null,slots:null,blocking:false,
     warn:'Saturation de l’épine réseau du district.',effect:'Spectre local seulement : la Contre-pub, qui passe par le réseau public, est refusée.',
     solution:'Attendre le retour du réseau ; les programmes locaux du cyberdeck restent utilisables.',back:'Le réseau public revient.'}
  ].map(e=>Object.freeze({...e,art:'evenement-'+e.id})));
  const EVENT=Object.freeze(Object.fromEntries(EVENTS.map(e=>[e.id,e])));
  const OCC_RE=/^[a-z-]{3,30}@\d{1,6}\.[0-5f]\.[a-z0-9-]{1,24}$/;

  /* ---------------- Escouades corporatistes (6) ---------------- */
  const SQUADS=Object.freeze([
    ['patrouille','contrôle','Euromed Défense','Présence visible, vérification des licences.'],
    ['intervention','protection','Euromed Défense','Protéger un site ou une personne désignée.'],
    ['reseau','diagnostic','Sodium Énergie','Diagnostiquer une panne ou une intrusion.'],
    ['medicale','secours','Craie Atelier','Stabiliser et évacuer des blessés.'],
    ['amphibie','sauvetage','Nautile Systems','Sauvetage en mer et sur les quais immergés.'],
    ['escorte','transport','Azur Transit','Escorter un convoi ou une navette.']
  ].map(([id,role,maker,goal])=>Object.freeze({id,name:id==='reseau'?'Réseau':id==='medicale'?'Médicale':id.charAt(0).toUpperCase()+id.slice(1),role,maker,goal})));

  /* ---------------- Styles, corps augmentés, builds (bible partagée : lot 04, direction cyberpunk, builds) ----------------
   * Catalogues illustrés du Codex : aucun rendu d'apparence, aucun implant ni build jouable ajouté. */
  const FUTURE_STYLES=Object.freeze([["rue","Cyberpunk de rue","veste courte, cargo","patchs, LED réparées","port"],["techwear","Techwear","couches asymétriques","membranes, sangles","mobilité"],["goth-cybernetique","Goth cybernétique","manteau long","noir, métal, verre fumé","Velours"],["industrial-punk","Industrial punk","combinaison modifiée","pièces Forge, rivets","ateliers"],["militarisme-sf","Militarisme SF","armure segmentée","composite, visière","Euromed"],["agent-corporatiste","Agent corporatiste","costume ajusté","tissu actif, badge","Couronne"],["haute-couture-somatique","Haute couture somatique","silhouette sculptée","peau synthétique, fibres optiques","Corniche"],["cybermancien","Cybermancien","robe technique","motifs originaux, relais","Notre-Dame"],["marin-futuriste","Marin futuriste","manteau étanche","flotteurs, capteurs","littoral"],["plongeur-cyberorganique","Plongeur cyberorganique","combinaison intégrale","membranes, joints","Calanques"],["nomade-mistral","Nomade du Mistral","capuche, protections","textile solaire, poussière","Garlaban"],["medecin-clandestin","Médecin clandestin","veste modulaire","poches, diagnostic","Craie"]].map(([id,name,silhouette,matter,context])=>Object.freeze({id,name,silhouette,matter,context,art:'style-'+id})));
  const BODY_STATES=Object.freeze([["biologique","Biologique","Aucun implant ; lunettes AR amovibles et vêtements techniques."],["medicalement-augmente","Médicalement augmenté","Implants médicaux discrets : régulateur, prothèse articulaire, diagnostic."],["modulaire","Modulaire","Membres et plaques interchangeables sur des ports standardisés."],["hybride","Hybride","Corps en partie biologique, en partie prothétique."],["synthetique-integral","Synthétique intégral","Corps entièrement synthétique, visage expressif."],["presence-distribuee","Présence distribuée temporaire","Une conscience projetée dans plusieurs relais, pour un temps ; elle ne contourne pas les fins terminales."]].map(([id,name,text])=>Object.freeze({id,name,text,art:'corps-'+id})));
  const AUGMENTS=Object.freeze([["Cybercerveau","cache-sensoriel","Cache sensoriel"],["Cybercerveau","cloison-memorielle","Cloison mémorielle"],["Cybercerveau","interface-cortex","Interface Cortex"],["Cybercerveau","filtre-affectif","Filtre affectif volontaire"],["Optiques","multispectral","Optique multispectrale"],["Optiques","telemetrie","Télémétrie"],["Optiques","lecture-signatures","Lecture de signatures"],["Optiques","projection-ar","Projection AR"],["Membres","bras-industriel","Bras industriel"],["Membres","main-precision","Main de précision"],["Membres","jambes-franchissement","Jambes de franchissement"],["Membres","articulation-amphibie","Articulation amphibie"],["Peau","derme-adaptatif","Derme adaptatif"],["Peau","isolation-thermique","Isolation thermique"],["Peau","composite","Peau composite"],["Peau","peau-personnalisable","Peau personnalisable"],["Réseau","relais-personnel","Relais personnel"],["Réseau","antenne-fictive","Antenne fictive"],["Réseau","coprocesseur-spectre","Coprocesseur Spectre"],["Réseau","pare-feu-somatique","Pare-feu somatique"],["Organes","coeur-auxiliaire","Cœur auxiliaire"],["Organes","filtre-pulmonaire","Filtre pulmonaire"],["Organes","reserve-oxygene","Réserve d'oxygène"],["Organes","stabilisateur-metabolique","Stabilisateur métabolique"]].map(([family,id,name])=>Object.freeze({family,id,name,art:'augment-'+id})));
  const BUILDS=Object.freeze([["agent-corporatiste","Agent corporatiste",""],["fantome-urbain","Fantôme urbain",""],["cybermancien","Cybermancien",""],["netrunner","Netrunner","Exemple de la bible : Spectre et Corps, faible en combat direct."],["cyborg-lourd","Cyborg lourd",""],["medecin-de-terrain","Médecin de terrain",""],["pilote","Pilote",""],["plongeur","Plongeur","Exemple de la bible : Corps et Spectre, limité hors milieu adapté."],["technicien-forge","Technicien Forge",""],["enqueteur","Enquêteur",""],["negociateur","Négociateur",""],["chef-escouade","Chef d’escouade","Exemple de la bible : Cortex et Influence, dépend de l’équipe."]].map(([id,name,note])=>Object.freeze({id,name,note,art:'build-'+id})));

  /* ---------------- Pure helpers (exported for tests) ---------------- */
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  function fresh(){return {v:1,owned:[],outfit:{tete:null,torse:null,jambes:null,pieds:null,accessoire:null},events:[]};}
  function integral(id){return !!OUTFIT[id]?.tags.includes('integral');}
  function normalize(raw){
    const r=fresh(),q=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
    r.owned=Array.isArray(q.owned)?[...new Set(q.owned.filter(id=>typeof id==='string'&&OUTFIT[id]&&!OUTFIT[id].v27))].slice(0,OUTFITS.length):[];
    for(const slot of Object.keys(r.outfit)){const id=q.outfit?.[slot];r.outfit[slot]=typeof id==='string'&&OUTFIT[id]?.slot===slot&&r.owned.includes(id)?id:null;}
    if(integral(r.outfit.torse))r.outfit.jambes=null;else if(integral(r.outfit.jambes))r.outfit.torse=null;
    r.events=Array.isArray(q.events)?[...new Set(q.events.filter(x=>typeof x==='string'&&OCC_RE.test(x)))].slice(-CONFIG.maxEvents):[];
    return r;
  }
  function copy(v){return JSON.parse(JSON.stringify(v));}
  function wear(rec,id){
    const r=normalize(rec),o=OUTFIT[id];
    if(!o||o.v27)return {ok:false,rec:r,reason:o?'Les protections se portent dans l’équipement corporel (torse).':'Pièce inconnue.'};
    if(!r.owned.includes(id))return {ok:false,rec:r,reason:'Pièce non possédée.'};
    r.outfit[o.slot]=id;
    if(integral(id))r.outfit[o.slot==='torse'?'jambes':'torse']=null;
    else if(o.slot==='jambes'&&integral(r.outfit.torse))r.outfit.torse=null;
    else if(o.slot==='torse'&&integral(r.outfit.jambes))r.outfit.jambes=null;
    return {ok:true,rec:r,reason:`${o.name} portée`};
  }
  function takeOff(rec,slot){const r=normalize(rec);if(slot in r.outfit)r.outfit[slot]=null;return r;}
  function grant(rec,id){const r=normalize(rec);if(OUTFIT[id]&&!OUTFIT[id].v27&&!r.owned.includes(id))r.owned.push(id);return r;}
  // Worn pieces: wardrobe slots + the v27 torso/flex protections (single owner: player27.equipment).
  function worn(rec,equipment){
    const r=normalize(rec),list=Object.values(r.outfit).filter(Boolean);
    for(const id of Object.values(equipment||{})){const p=PROTECTION_DEFS.find(x=>x.id===id);if(p)list.push(p.bible);}
    return [...new Set(list)];
  }
  function hasTag(list,tag){return list.some(id=>OUTFIT[id]?.tags.includes(tag));}
  function licenceScore(list){return list.reduce((n,id)=>n+(OUTFIT[id]?.social||0),0);}
  /* Licence check: the outfit helps, never proves an identity nor erases recorded evidence (police heat). */
  function licenceCheck(list,heat){
    const score=licenceScore(list);
    if(finite(heat)&&heat>=CONFIG.heatEvidence)return {ok:false,score,reason:'Votre signalement est au registre : aucune tenue ne l’efface.'};
    if(score<CONFIG.licenceScore)return {ok:false,score,reason:`Licence insuffisante (score ${score}/${CONFIG.licenceScore}) : la tenue ne convainc pas.`};
    return {ok:true,score,reason:'L’agent lit la licence et vous laisse passer. Rien ne garantit qu’il vous ait reconnu.'};
  }
  function protectionConflict(equipment,id,slot){
    if(!PROTECTION_IDS.includes(id))return '';
    for(const [s,other] of Object.entries(equipment||{}))if(s!==slot&&PROTECTION_IDS.includes(other))
      return 'Les protections spécialisées ne se cumulent pas : une seule à la fois (plafond commun).';
    return '';
  }
  /* Deterministic schedule: one or two events per game day and district (decision 19), each inside
   * its own 4 h slot; two slots of the same day are never adjacent. Measured before: 2.4 per day (0 to 6). */
  function daySlots(day,district){
    if(!finite(day)||typeof district!=='string'||!district)return [];
    const h=hash(`arsenal79:day:${day}:${district}`),[lo,hi]=CONFIG.eventsPerDay,first=h%6,n=lo+((h>>>8)%(hi-lo+1));
    return n>1?[first,(first+2+((h>>>12)%3))%6]:[first];
  }
  function slotEvent(day,slot,district){
    if(!finite(day)||!finite(slot)||typeof district!=='string'||!district)return null;
    if(!daySlots(day,district).includes(slot))return null;
    const h=hash(`arsenal79:${day}:${slot}:${district}`);
    const cands=EVENTS.filter(e=>(!e.districts||e.districts.includes(district))&&(!e.slots||e.slots.includes(slot)));if(!cands.length)return null;
    const e=cands[(h>>>4)%cands.length],offset=.4+((h>>>12)%1000)/1000*(SLOT_H-e.duration-.8),start=day*24+slot*SLOT_H+offset;
    return {id:e.id,occ:`${e.id}@${day}.${slot}.${district}`,district,start,end:start+e.duration,warnAt:start-WARN_H,blocking:e.blocking};
  }
  function planAt(day,time,district){
    if(!finite(day)||!finite(time))return null;
    const abs=day*24+time,slot=Math.floor(((time%24)+24)%24/SLOT_H);
    const next=slot===5?[day+1,0]:[day,slot+1];
    for(const [d,s] of [[day,slot],next]){const e=slotEvent(d,s,district);if(e&&abs>=e.warnAt&&abs<e.end)
      return {...e,phase:abs<e.start?'warning':'active',remaining:abs<e.start?e.start-abs:e.end-abs};}
    return null;
  }
  /* Pure: the mistral grounds new take-offs (the bible's "navigation aérienne limitée"); ground and water stay open. */
  function airRefusal(ev,flying){return !!(ev&&ev.phase==='active'&&ev.id==='mistral'&&flying)?'Mistral : décollage interdit, navigation aérienne limitée. Itinéraires terrestres ou maritimes.':'';}
  function priceFactor(ev,solved){if(!ev||ev.phase!=='active')return 1;if(ev.id==='greve'&&!solved)return 1+CONFIG.strikeRate;if(ev.id==='marche-nocturne')return 1+CONFIG.marketRate;return 1;}
  function mmss(gameHours){const s=Math.max(0,Math.round(gameHours/GAME_H_PER_S));return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
  function rewardOnce(rec,occ){
    const r=normalize(rec);if(!OCC_RE.test(occ||''))return {ok:false,rec:r,reason:'Occurrence invalide.'};
    if(r.events.includes(occ))return {ok:false,rec:r,reason:'Récompense déjà versée pour cette alerte.'};
    r.events=[...r.events,occ].slice(-CONFIG.maxEvents);return {ok:true,rec:r};
  }
  function canonSection(){
    return {id:'arsenal',title:'Catalogues de la bible : armes, véhicules, fabricants, tenues, événements',
      lead:'Les catalogues de production des lots 02–03 de la bible partagée, convertis en valeurs du jeu (hypothèses à équilibrer).',
      source:'Source : DESIGN_CATALOGS.md, EQUIPMENT_BIBLE.md, WORLD_MISSIONS_BIBLE.md, CORPORATE_OPERATIONS_BIBLE.md ; synthèse docs/BIBLE_JEU.md §12.',
      entries:[
        {title:'Vingt et une armes',status:'jeu',text:'Vendues à l’Armurerie de la Darse avec les armes natives : dégâts = bible, délai entre tirs = 60 / cadence, chargeur = capacité, portée × 2,8. Usure, chargement, recharge et sauvegarde natifs.'},
        {title:'Trois appareils de soutien',status:'jeu',text:'Gabian Œil, Silence et Relais ne tirent pas : ce sont des équipements utilitaires (portée, trace, régénération).'},
        {title:'Dix-huit véhicules',status:'jeu',text:'Quinze modèles prennent place parmi les véhicules natifs du type le plus proche ; tram, submersible et drone cargo ne sont pas pilotables. Places et autonomie ne sont pas simulées.'},
        {title:'Dix fabricants',status:'jeu',text:'Fiches du Codex et marques des véhicules. Ce ne sont pas de nouvelles factions : aucune réputation propre.'},
        {title:'Quarante pièces de tenue',status:'jeu',text:'Garde-robe sans rendu d’apparence (vue subjective) : effets sociaux et contextuels réels et modestes ; six protections sont des équipements natifs.'},
        {title:'Huit événements dynamiques',status:'jeu',text:'Annonce, durée, zone, solution et retour à la normale ; jamais deux à la fois ; aucun ne bloque une sortie ni une fin.'},
        {title:'Six escouades corporatistes',status:'jeu',text:'Compositions décrites dans le Codex ; elles patrouillent dans Marseille réelle (extension monde, Codex › Territoires), non hostiles par défaut.'},
        {title:'Rendu des armes et des tenues',status:'proposition',text:root.__SOMA_COMBAT79__?'Chaque arme de la bible a sa silhouette en vue subjective (Codex › Combat) ; aucun sprite huit directions ni calque de vêtement.':'Les nouvelles armes utilisent une silhouette générique en vue subjective ; aucun sprite huit directions ni calque de vêtement.'}
      ]};
  }

  /* ---------------- browser runtime ---------------- */
  const g=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  const soma=()=>root.__SOMA__;
  const S=()=>soma()?.state;
  const R={installed:{},errors:[],forced:null,active:null,warned:null,solved:new Set(),escort:null,points:[],stateRef:null,toastTimer:0};
  function err(e){if(R.errors.length<12)R.errors.push(String(e?.message||e));}
  function rec(){return normalize(S()?.flags?.[FLAG]);}
  function write(r){const s=S();if(!s)return;s.flags??={};s.flags[FLAG]=copy(normalize(r));}
  function persist(){try{g('save')?.();}catch(e){err(e);}}
  function say(t,sec=3){try{(root.announce||g('announce'))?.(t,sec);}catch{}}
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function img(name,alt=''){return `<img alt="${esc(alt)}" src="${ART}${esc(name)}.webp" onerror="this.classList.add('v79-ax-missing')">`;}
  function player27(){try{return g('v27Player')?.()||null;}catch{return null;}}
  function equipment(){return player27()?.equipment||{};}
  function wornNow(){return worn(rec(),equipment());}
  function isPaused(){try{return !!g('paused');}catch{return false;}}
  function dayOf(s){return finite(s?.city?.day)&&s.city.day>=1?Math.floor(s.city.day):1;}
  function hourNow(s=S()){return dayOf(s)*24+(finite(s?.time)?s.time:0);}
  function district(){const z=soma()?.zone;return z&&z.type!=='v27-cyber'?z.district||null:null;}

  // ---- synchronous installation into the native owners (before the v37 load) ----
  function installWeapons(){
    const W=g('WEAPONS'),C=g('C');if(!Array.isArray(W)||typeof C?.hex!=='function')return false;
    for(const w of ALL_DEFS)if(!W.some(x=>x.id===w.id))W.push({...w,shape:w.shape.slice(),c:C.hex(w.col)});
    return ALL_IDS.every(id=>W.some(x=>x.id===id));
  }
  function installEquipment(){
    const D=g('V27_DATA'),E=g('V27_EQUIPMENT'),IDS=g('V27_EQUIPMENT_IDS');if(!D?.equipment||!E||!(IDS instanceof Set))return false;
    for(const def of V27_DEFS){if(!E[def.id]){const item={id:def.id,name:def.name,slot:def.slot,price:def.price,rarity:def.rarity,effects:{...def.effects},v79Arsenal:true};
      D.equipment.push(item);E[def.id]=item;}IDS.add(def.id);}
    const armory=D.vendors?.find(v=>v.id==='armory');
    if(armory)for(const def of V27_DEFS)if(!armory.inventory.includes(def.id))armory.inventory.push(def.id);
    return !!armory;
  }
  function installVehicles(){
    const B=g('VEHICLE_BRANDS'),M=g('VEHICLE_MODELS');if(!B||!M)return false;
    for(const [name,data] of Object.entries(BRAND_DEFS))if(!B[name])B[name]={...data};
    for(const [kind,rows] of Object.entries(vehicleModels())){if(!Array.isArray(M[kind]))continue;
      for(const row of rows)if(!M[kind].some(x=>x[0]===row[0]&&x[1]===row[1]))M[kind].push(row.slice());}
    return true;
  }
  /* v30 durability is keyed by weapon NAME (MATERIAL_WEAPON_NAMES, exposed as __SOMA_V30__.weapons
   * when the v30 layer sets up on DOMContentLoaded, before the v37 load). The names are added at that
   * assignment, so saved wear of a bible weapon validates and an unknown name never wears another weapon. */
  function addMaterialNames(api){
    if(!api||!Array.isArray(api.weapons))return;
    for(const w of ALL_DEFS)if(!api.weapons.includes(w.name))api.weapons.push(w.name);
    seedDurability(api);
  }
  function seedDurability(api=root.__SOMA_V30__){
    const st=api?.getState?.();if(!st?.durability)return;
    for(const w of ALL_DEFS)if(!st.durability[w.name])st.durability[w.name]={condition:100,jammed:false,shots:0,quality:'standard'};
  }
  function installMaterialHook(){
    const d=Object.getOwnPropertyDescriptor(root,'__SOMA_V30__');
    if(d&&!d.configurable)return false;
    if(d&&'value'in d){addMaterialNames(d.value);return true;}
    if(d?.set)return true;
    Object.defineProperty(root,'__SOMA_V30__',{configurable:true,enumerable:true,get(){return undefined;},
      set(v){Object.defineProperty(root,'__SOMA_V30__',{value:v,writable:true,configurable:true,enumerable:true});try{addMaterialNames(v);}catch(e){err(e);}}});
    return true;
  }
  // Records the native normalisers would have created had the entries existed when state was built.
  function ensureNativeRecords(){
    const s=S(),W=g('WEAPONS');if(!s||!Array.isArray(W))return;
    const p=player27();
    if(p){p.weaponMods??={};p.weaponTiers??={};p.mastery??={};
      for(const id of ALL_IDS){p.weaponMods[id]??={optic:null,barrel:null,core:null};p.weaponTiers[id]??=1;p.mastery[id]??={xp:0,level:1};}}
    if(s.ammo&&Array.isArray(s.unlocked))for(const id of s.unlocked){if(!ALL_IDS.includes(id)||s.ammo[id])continue;
      const w=W.find(x=>x.id===id);if(w)s.ammo[id]={mag:w.mag,reserve:w.reserve};}
    seedDurability();
  }
  function installGlobal(name,make){
    const base=g(name);if(typeof base!=='function')return false;
    root.__arsenal79wrap=make(base);try{(0,eval)(`${name}=globalThis.__arsenal79wrap`);}finally{delete root.__arsenal79wrap;}
    return g(name)!==base;
  }

  // ---- events ----
  function currentEvent(){
    const s=S();if(!s)return null;
    const f=R.forced;
    if(f){if(!f.id)return null;const now=hourNow(s);
      if(now>=f.end){R.forced=null;}else return {id:f.id,occ:f.occ,district:f.district,start:f.start,end:f.end,warnAt:f.start,phase:'active',remaining:f.end-now,blocking:EVENT[f.id].blocking,forced:true};}
    return planAt(dayOf(s),finite(s.time)?s.time:0,district());
  }
  function activeHere(id){const a=R.active;return !!a&&(!id||a.id===id)&&a.district===district();}
  function solved(){return !!R.active&&R.solved.has(R.active.occ);}
  function solve(why){if(!R.active)return false;R.solved.add(R.active.occ);if(why)say(why,4);refreshShop();return true;}
  function startEvent(ev){
    const s=S(),z=soma()?.zone;
    R.active={id:ev.id,occ:ev.occ,district:ev.district,end:ev.end,zoneId:z?.id||null,stateRef:s};
    const def=EVENT[ev.id];
    if(ev.id==='mistral'){const W=g('WEATHER'),i=Array.isArray(W)?W.findIndex(w=>w.id==='mistral'):-1;
      if(i>=0&&s){R.active.prevWeather=s.weather;s.weather=i;}}
    if(ev.id==='panne-electrique'){const B=root.__SOMA_BILLBOARDS79__;if(B?.setEnabled){R.active.prevBillboards=B.snapshot?.().enabled!==false;B.setEnabled(false);}}
    if(!isPaused())toast(def,`${def.name} · ${def.effect}`);
    say(`ÉVÉNEMENT · ${def.name} — ${def.effect}`,5);
    refreshShop();
  }
  function endEvent(silent){
    const a=R.active;if(!a)return;R.active=null;R.escort=null;
    const s=S(),def=EVENT[a.id];
    if(a.id==='mistral'&&s&&s===a.stateRef&&finite(a.prevWeather))s.weather=a.prevWeather;
    if(a.id==='panne-electrique')try{root.__SOMA_BILLBOARDS79__?.setEnabled?.(a.prevBillboards!==false);}catch(e){err(e);}
    clearPoints();
    if(!silent&&!isPaused())say(`${def.name} terminé · ${def.back}`,4);
    refreshShop();
  }
  function tickEvents(){
    const s=S();if(!s)return;
    if(R.active&&R.active.stateRef!==s)endEvent(true); // load / new continuity: no restoration into the other state
    const ev=currentEvent(),activeOcc=ev?.phase==='active'?ev.occ:null;
    if(R.active&&(R.active.occ!==activeOcc||R.active.district!==district()))endEvent(false);
    if(activeOcc&&!R.active&&ev.district===district())startEvent(ev);
    if(ev?.phase==='warning'&&R.warned!==ev.occ&&!isPaused()){R.warned=ev.occ;say(`Annonce · ${EVENT[ev.id].name} dans ${mmss(ev.remaining)} — ${EVENT[ev.id].warn}`,5);}
    if(R.active?.id==='mistral'){const W=g('WEATHER'),i=Array.isArray(W)?W.findIndex(w=>w.id==='mistral'):-1;if(i>=0&&s.weather!==i)s.weather=i;}
    R.lastPlan=ev;
  }
  function forceEvent(id){
    if(id===null){endEvent(true);R.forced={id:null};return {ok:true,suppressed:true};}
    if(!EVENT[id])return {ok:false,reason:'Événement inconnu.'};
    const s=S(),d=district();if(!s||!d)return {ok:false,reason:'Aucun district courant.'};
    const now=hourNow(s);endEvent(true);
    R.forced={id,start:now,end:now+EVENT[id].duration,district:d,occ:`${id}@${dayOf(s)}.f.${d}`};
    tickEvents();return {ok:true,occ:R.forced.occ};
  }
  function releaseEvent(){R.forced=null;endEvent(false);tickEvents();return true;}

  // ---- interactables (checkpoint, rescue, stall) in the zone where the event runs ----
  function free(z,x,zz){const b=soma()?.blockedIn;if(typeof b==='function')return !b(z.id,x,zz,.6);const f=g('blocked');return typeof f==='function'?!f(z,x,zz,.6):true;}
  function spot(z,from,minR,maxR,seed){
    for(let r=minR;r<=maxR;r+=2)for(let k=0;k<16;k++){const a=(k+(seed%16))/16*Math.PI*2,x=from.x+Math.sin(a)*r,zz=from.z+Math.cos(a)*r;if(free(z,x,zz))return {x,z:zz};}
    return null;
  }
  function clearPoints(){const z=soma()?.zone;if(z?.interactables)z.interactables=z.interactables.filter(o=>!/^arsenal79/.test(o.type||''));R.points=[];}
  function syncPoints(){
    const z=soma()?.zone,a=R.active,cam=soma()?.camera;if(!z?.interactables)return;
    if(!a||a.zoneId!==z.id){if(R.points.length)clearPoints();return;}
    if(!a.points){a.points=[];const seed=hash(a.occ);
      if(a.id==='controle-licence'){const p=spot(z,cam,5,14,seed);if(p)a.points.push({id:'arsenal79-checkpoint',type:'arsenal79Checkpoint',...p,label:'Point de contrôle de licence'});}
      if(a.id==='secours'){const p=spot(z,cam,5,12,seed);const q=p&&(spot(z,p,CONFIG.rescueShelterMin,60,seed>>>4)||spot(z,p,12,22,seed>>>4));
        if(p)a.points.push({id:'arsenal79-civils',type:'arsenal79Civils',...p,label:'Civils à évacuer'});
        if(q)a.points.push({id:'arsenal79-abri',type:'arsenal79Abri',...q,label:'Abri de secours'});}
      if(a.id==='marche-nocturne'){const p=spot(z,cam,4,12,seed);if(p)a.points.push({id:'arsenal79-stall',type:'arsenal79Stall',...p,label:'Étal du marché nocturne'});}
    }
    const want=a.points.filter(p=>p.type!=='arsenal79Abri'||R.escort===a.occ),ids=new Set(want.map(p=>p.id));
    z.interactables=z.interactables.filter(o=>!/^arsenal79/.test(o.type||'')||ids.has(o.id));
    for(const o of want)if(!z.interactables.some(x=>x.id===o.id))z.interactables.push({...o});
    R.points=want;
  }
  function pointOf(type){return R.active?.points?.find(p=>p.type===type)||null;}
  function distTo(p){const c=soma()?.camera;return p&&c?Math.hypot(p.x-c.x,p.z-c.z):Infinity;}

  // ---- dialogues ----
  function show(title,lines,choices,card){const f=root.showDialogue||g('showDialogue');if(typeof f!=='function')return false;
    setTimeout(()=>{try{f(title,lines,choices,null,'arsenal');decorate(card);}catch(e){err(e);}},0);return true;}
  function decorate(card){
    document.getElementById('v79-arsenal-card')?.remove();if(!card)return;
    const host=document.getElementById('dialogueChoices');if(!host)return;
    const el=document.createElement('div');el.id='v79-arsenal-card';
    el.innerHTML=`${img(card.img)}<div><b>${esc(card.name)}</b><br><small>${esc(card.sub||'')}</small></div>`;host.before(el);
  }
  function pay(n){const s=S();if(!s||!finite(s.credits)||s.credits<n)return false;s.credits-=n;return true;}
  function eventDialogue(){
    const a=R.active,ev=a?EVENT[a.id]:null;
    if(!ev){const p=R.lastPlan;return show('Événements',[p?`Annonce : ${EVENT[p.id].name} dans ${mmss(p.remaining)}.`:'Aucun événement en cours dans ce district.'],[{label:'Fermer'}],null);}
    const lines=[ev.effect,'Solution : '+ev.solution,`Reste ${mmss(a.end-hourNow())} (heure de jeu).`],choices=[],list=wornNow();
    if(a.id==='panne-electrique'){
      if(hasTag(list,'isolant'))lines.push('Votre tenue isolante vous permet de rebrancher les terminaux à la main.');
      else if(!solved())choices.push({label:`Relancer le générateur de secours (${CONFIG.generator} CR)`,tone:'technique',action:()=>{
        if(!pay(CONFIG.generator)){say('Crédits insuffisants.',3);return;}persist();solve('Générateur relancé : les terminaux du district répondent.');}});
      else lines.push('Générateur relancé : terminaux disponibles.');
    }
    if(a.id==='greve'&&!solved()){
      const st=root.__SOMA_FACTIONS79__?.standing?.(a.district),ok=(st?.value||0)>=2||hasTag(list,'ouvrier');
      choices.push({label:ok?'Négocier avec le piquet de grève':'Négocier (réputation Favorable ou tenue de travail requise)',tone:'social',action:()=>{
        if(!ok){say('Le piquet ne vous connaît pas assez pour négocier.',3);return;}solve('Accord local : les comptoirs du district reprennent leurs prix.');}});
      choices.push({label:`Soutenir la caisse de grève (${CONFIG.strikeFund} CR)`,tone:'social',action:()=>{
        if(!pay(CONFIG.strikeFund)){say('Crédits insuffisants.',3);return;}persist();solve('Caisse de grève soutenue : prix normaux pour vous.');}});
    }
    if(a.id==='controle-licence'){const p=pointOf('arsenal79Checkpoint');lines.push(p?`Point de contrôle à ${Math.round(distTo(p))} m.`:'Point de contrôle : aucun emplacement libre près de vous.');}
    if(a.id==='secours'){const p=pointOf(R.escort===a.occ?'arsenal79Abri':'arsenal79Civils');
      lines.push(rec().events.includes(a.occ)?'Évacuation déjà effectuée pour cette alerte.':p?`${R.escort===a.occ?'Abri':'Civils'} à ${Math.round(distTo(p))} m.`:'Aucun emplacement libre trouvé.');}
    if(a.id==='marche-nocturne'){const p=pointOf('arsenal79Stall');if(p)lines.push(`Étal à ${Math.round(distTo(p))} m.`);}
    choices.push({label:'Fermer'});
    return show(`Événement · ${ev.name}`,lines,choices,{img:ev.art,name:ev.name,sub:ev.warn});
  }
  function checkpointDialogue(){
    const a=R.active;if(a?.id!=='controle-licence')return;
    const done=solved(),s=S(),list=wornNow(),choices=[];
    if(!done){
      choices.push({label:`Montrer sa licence (tenue : score ${licenceScore(list)}/${CONFIG.licenceScore})`,tone:'social',action:()=>{
        const r=licenceCheck(list,s?.police?.heat);if(r.ok)solve(r.reason);else say(r.reason,4);}});
      choices.push({label:`Payer le recours (${CONFIG.licenceFee} CR)`,tone:'légal',action:()=>{if(!pay(CONFIG.licenceFee)){say('Crédits insuffisants.',3);return;}persist();solve('Recours enregistré : l’agent vous laisse passer.');}});
      choices.push({label:'Contourner le point de contrôle',tone:'risque',action:()=>{try{g('raisePoliceHeat')?.(CONFIG.bypassHeat,'contournement d’un contrôle de licence');}catch(e){err(e);}
        solve('Vous contournez le contrôle. Il en reste une trace dans le registre de police.');}});
    }
    choices.push({label:'Fermer'});
    show('Contrôle de licence',[done?'Contrôle franchi.':'Un agent Euromed demande votre licence. La tenue aide ; elle ne prouve rien et n’efface aucun signalement.'],choices,{img:EVENT['controle-licence'].art,name:'Contrôle de licence',sub:'Euromed Défense · patrouille'});
  }
  function rescueDialogue(kind){
    const a=R.active;if(a?.id!=='secours')return;
    const r=rec();if(r.events.includes(a.occ)){show('Secours',['Les civils de cette alerte sont déjà à l’abri.'],[{label:'Fermer'}],null);return;}
    if(kind==='civils'){show('Civils à évacuer',['Une famille et deux livreurs attendent. L’abri est indiqué sur la fréquence de secours.'],
      [{label:'Les conduire à l’abri',tone:'secours',action:()=>{R.escort=a.occ;const q=pointOf('arsenal79Abri');say(q?`Escorte en cours · abri à ${Math.round(distTo(q))} m.`:'Escorte en cours.',4);}},{label:'Fermer'}],
      {img:EVENT.secours.art,name:'Secours',sub:'objectif court · une récompense par alerte'});return;}
    if(R.escort!==a.occ){say('Rejoignez d’abord les civils.',3);return;}
    const out=rewardOnce(r,a.occ);if(!out.ok){say(out.reason,3);return;}
    const bonus=hasTag(wornNow(),'medical')?CONFIG.rescueMedicalBonus:0,s=S();
    write(out.rec);if(s)s.credits=(finite(s.credits)?s.credits:0)+CONFIG.rescueReward+bonus;R.escort=null;persist();
    say(`Civils à l’abri · +${CONFIG.rescueReward+bonus} CR${bonus?' (tenue médicale)':''}`,4);
    show('Abri de secours',['Les civils sont à l’abri. La récompense est versée une seule fois pour cette alerte.'],[{label:'Fermer'}],null);
  }
  function stallDialogue(){
    if(R.active?.id!=='marche-nocturne')return;
    const r=rec(),choices=OUTFITS.filter(o=>STALL_SLOTS.includes(o.slot)&&!r.owned.includes(o.code)).slice(0,8)
      .map(o=>({label:`${o.name} · ${quote(o)} CR`,tone:'marché',close:false,action:()=>{const x=buyOutfit(o.code,{stall:true});say(x.reason,3);if(x.ok)stallDialogue();}}));
    choices.push({label:'Fermer'});
    show('Étal du marché nocturne',['Accessoires et couvre-chefs Velours Libre, prix affichés avant achat, remise du marché comprise.'],choices,{img:EVENT['marche-nocturne'].art,name:'Marché nocturne',sub:'vendeur temporaire'});
  }

  // ---- purchases and wardrobe ----
  // Decision 4: in-game outfit prices may be rebalanced by the v79 combat extension; the bible price stays o.price.
  const OUTFIT_PRICES={};
  function setOutfitPrices(map){for(const [code,p] of Object.entries(map||{}))if(OUTFIT[code]&&!OUTFIT[code].v27&&finite(p)&&p>=1&&p<=1e5)OUTFIT_PRICES[code]=Math.round(p);return {...OUTFIT_PRICES};}
  function outfitPrice(o){return OUTFIT_PRICES[o.code]??o.price;}
  function quote(o){const f=g('v27Price'),own=outfitPrice(o);let p=own;try{if(typeof f==='function')p=f(own);}catch(e){err(e);}
    if(!soma()?.zone||soma().zone.type!=='v27-shop')p=Math.max(1,Math.round(p*priceFactor(R.active&&activeHere()?{id:R.active.id,phase:'active'}:null,solved())));
    return p;}
  function buyOutfit(code,opt={}){
    const o=OUTFIT[code],s=S();if(!o||!s)return {ok:false,reason:'Pièce inconnue.'};
    if(o.v27)return {ok:false,reason:'Les protections sont vendues à l’Armurerie de la Darse (équipement corporel).'};
    if(opt.stall){if(R.active?.id!=='marche-nocturne'||!activeHere()||!STALL_SLOTS.includes(o.slot))return {ok:false,reason:'Étal fermé ou pièce absente de l’étal.'};
      if(distTo(pointOf('arsenal79Stall'))>6)return {ok:false,reason:'Approchez-vous de l’étal.'};}
    else{const loc=g('v27RequireShop')?.(['equipment','blackmarket']);if(!loc?.ok)return {ok:false,reason:loc?.reason||'Comptoir indisponible.'};
      if(!OUTFIT_VENDORS.includes(loc.vendor?.id))return {ok:false,reason:'La garde-robe Velours Libre est vendue à l’Atelier des Corps Libres et au Marché noir des Identités.'};}
    const r=rec();if(r.owned.includes(code))return {ok:false,reason:'Pièce déjà possédée.'};
    const price=quote(o);if(!finite(s.credits)||s.credits<price)return {ok:false,reason:`Crédits insuffisants (${price})`};
    s.credits-=price;write(grant(r,code));persist();refreshShop();renderWardrobe();
    return {ok:true,price,reason:`${o.name} acquise · ${price} CR`};
  }
  function wearOutfit(code){const x=wear(rec(),code);if(x.ok){write(x.rec);persist();renderWardrobe();}return {ok:x.ok,reason:x.reason};}
  function removeOutfit(slot){write(takeOff(rec(),slot));persist();renderWardrobe();return true;}
  function outfitCard(o,owned,mode){
    const maker=MAKER[o.maker];
    return `<article class="v79-ax-item ${owned?'owned':''}" data-code="${o.code}">${img(o.art)}<div><b>${esc(o.name)}</b> <small>${o.code} · ${SLOT_LABEL[o.slot]} · ${esc(maker.name)}</small>
<p>${esc(effectText(o))}</p></div><footer>${mode==='shop'?(owned?'<span>Possédée</span>':`<span>${quote(o)} CR</span><button type="button" data-ax-buy="${o.code}">Acheter</button>`):''}</footer></article>`;
  }
  function refreshShop(){try{if(document.getElementById('shop27')?.classList.contains('open'))g('v27RenderShop')?.();}catch(e){err(e);}}
  function shopSection(){
    const v=g('v27ShopContext')?.(),host=document.getElementById('shop27Body');if(!v||!host||host.querySelector('.v79-ax-shop'))return;
    const sec=document.createElement('section');sec.className='v79-ax-shop';
    const a=R.active&&activeHere()?EVENT[R.active.id]:null;
    let html=a?`<p class="v79-ax-ev">Événement en cours : ${esc(a.name)} — ${esc(a.effect)}${solved()?' (résolu)':''}</p>`:'';
    if(v.id==='armory')html+=`<p class="v79-ax-note">Catalogue de la bible : ${WEAPON_DEFS.length} armes (préfixe « bx- » dans la sauvegarde), ${DEVICE_DEFS.length} appareils de soutien et ${PROTECTION_DEFS.length} protections, valeurs converties (Codex › Arsenal).</p>`;
    if(OUTFIT_VENDORS.includes(v.id)){const r=rec();
      html+=`<h3>Garde-robe · Velours Libre et fabricants</h3><p class="v79-ax-note">Aperçu avant achat : prix, emplacement, effet. Pas de rendu d’apparence (vue subjective).</p><div class="v79-ax-grid">${OUTFITS.filter(o=>!o.v27).map(o=>outfitCard(o,r.owned.includes(o.code),'shop')).join('')}</div>`;}
    if(!html)return;
    sec.innerHTML=html;host.appendChild(sec);
    for(const b of sec.querySelectorAll('[data-ax-buy]'))b.onclick=()=>{const x=buyOutfit(b.dataset.axBuy);say(x.reason,3);};
  }
  let wardrobe=null;
  function renderWardrobe(){
    if(!wardrobe||wardrobe.hidden)return;
    const r=rec(),eq=equipment(),prot=PROTECTION_DEFS.find(p=>p.id===eq.torso)||PROTECTION_DEFS.find(p=>p.id===eq.flex)||null;
    const slotHTML=SLOTS.map(slot=>{
      if(slot==='protection'){const o=prot?OUTFIT[prot.bible]:null;return `<div class="v79-ax-slot"><b>Protection</b>${o?img(o.art):''}<span>${o?esc(o.name):'—'}</span><small>Équipement corporel v27 (torse) · Arsenal › Équipement</small></div>`;}
      const id=r.outfit[slot],o=id?OUTFIT[id]:null,reserved=!o&&((slot==='jambes'&&integral(r.outfit.torse))||(slot==='torse'&&integral(r.outfit.jambes)));
      return `<div class="v79-ax-slot"><b>${SLOT_LABEL[slot]}</b>${o?img(o.art):''}<span>${o?esc(o.name):reserved?'réservé (combinaison intégrale)':'—'}</span>${o?`<button type="button" data-ax-off="${slot}">Retirer</button>`:''}</div>`;}).join('');
    const owned=OUTFITS.filter(o=>!o.v27&&r.owned.includes(o.code));
    const list=wornNow();
    wardrobe.querySelector('.v79-ax-body').innerHTML=`<h2>Garde-robe</h2><p class="v79-ax-note">Aucun rendu d’apparence en vue subjective : la tenue agit sur les contrôles sociaux et pendant certains événements. Licence : ${licenceScore(list)}/${CONFIG.licenceScore}.</p>
<div class="v79-ax-slots">${slotHTML}</div><h3>Pièces possédées (${owned.length}/${OUTFITS.length-PROTECTION_DEFS.length})</h3>
<div class="v79-ax-grid">${owned.map(o=>`<article class="v79-ax-item ${Object.values(r.outfit).includes(o.code)?'worn':''}">${img(o.art)}<div><b>${esc(o.name)}</b> <small>${o.code} · ${SLOT_LABEL[o.slot]}</small><p>${esc(effectText(o))}</p></div><footer><button type="button" data-ax-wear="${o.code}">${Object.values(r.outfit).includes(o.code)?'Portée':'Porter'}</button></footer></article>`).join('')||'<p>Aucune pièce. Comptoirs : Atelier des Corps Libres, Marché noir des Identités, étal du marché nocturne.</p>'}</div>`;
    for(const b of wardrobe.querySelectorAll('[data-ax-wear]'))b.onclick=()=>{const x=wearOutfit(b.dataset.axWear);say(x.reason,2);};
    for(const b of wardrobe.querySelectorAll('[data-ax-off]'))b.onclick=()=>removeOutfit(b.dataset.axOff);
  }
  function openWardrobe(){
    if(!wardrobe){wardrobe=document.createElement('div');wardrobe.id='v79-wardrobe';wardrobe.hidden=true;wardrobe.setAttribute('role','dialog');wardrobe.setAttribute('aria-label','Garde-robe');
      wardrobe.innerHTML='<div class="v79-ax-body"></div><button class="close" type="button">Fermer</button>';
      wardrobe.querySelector('.close').onclick=closeWardrobe;document.body.appendChild(wardrobe);}
    wardrobe.hidden=false;renderWardrobe();return true;
  }
  function closeWardrobe(){if(wardrobe)wardrobe.hidden=true;}

  // ---- hooks over native global owners (depth-guarded, re-checked; the factions marker is carried) ----
  const depth={};
  function hook(name,after){
    const base=root[name];if(typeof base!=='function'||base.arsenal79)return false;
    depth[name]??=0;
    const wrapped=function(){
      if(depth[name])return base.apply(this,arguments);
      depth[name]++;try{return after.call(this,base,arguments);}finally{depth[name]--;}
    };
    wrapped.arsenal79=true;if(base.v79Factions)wrapped.v79Factions=true;root[name]=wrapped;return true;
  }
  function vendorDistrict(){try{return g('v27ShopContext')?.()?.district||null;}catch{return null;}}
  function wrapOwners(){
    hook('v27Price',(base,args)=>{const price=base.apply(null,args),d=vendorDistrict();
      if(!d||!finite(price)||!R.active||R.active.district!==d)return price;
      const k=priceFactor({id:R.active.id,phase:'active'},solved());return k===1?price:Math.max(1,Math.round(price*k));});
    hook('v27RequireShop',(base,args)=>{const r=base.apply(null,args);
      if(!r?.ok||!activeHere('panne-electrique')||solved()||hasTag(wornNow(),'isolant'))return r;
      return {ok:false,reason:`Panne électrique : terminal indisponible. ${EVENT['panne-electrique'].solution}`};});
    hook('v27Equip',(base,args)=>{const [id,target]=args,item=g('V27_EQUIPMENT')?.[id];
      const why=item?protectionConflict(equipment(),id,target==='flex'?'flex':item.slot):'';
      return why?{ok:false,reason:why}:base.apply(null,args);});
    hook('enterVehicle',(base,args)=>{const v=args[0];let flying=false;try{flying=!!g('isFlyingVehicleKind')?.(v?.kind);}catch{}
      const why=airRefusal(R.active&&activeHere()?{id:R.active.id,phase:'active'}:null,flying);
      if(why){try{g('announce')?.(why,3);}catch{}return false;}return base.apply(this,args);});
    hook('v27RenderShop',(base,args)=>{const r=base.apply(null,args);try{shopSection();}catch(e){err(e);}return r;});
    hook('v27Stats',(base,args)=>{const s=base.apply(null,args);if(!s||typeof s!=='object'||!R.active||!activeHere())return s;
      const list=wornNow();
      if(R.active.id==='maree')s.moveMult+=hasTag(list,'amphibie')?CONFIG.tideGear:-CONFIG.tideMove;
      if(R.active.id==='mistral'&&hasTag(list,'filtre'))s.sprintMult+=CONFIG.mistralSprint;
      return s;});
    const A=root.__SOMA_ARCADE79__;
    if(A&&typeof A.open==='function'&&!A.open.arsenal79&&!Object.isFrozen(A)){const base=A.open;
      A.open=function(...args){if(activeHere('panne-electrique'))return {refusal:'Panne électrique : la borne est éteinte jusqu’au retour du courant.'};return base.apply(this,args);};
      A.open.arsenal79=true;R.installed.arcade=true;}
  }

  // ---- HUD, toast, pause buttons ----
  let hudEl=null,toastEl=null;
  function hud(){
    const title=document.getElementById('zoneTitle');
    if(!hudEl&&title){hudEl=document.createElement('div');hudEl.id='v79-arsenal-event';hudEl.setAttribute('role','status');hudEl.hidden=true;title.before(hudEl);}
    if(!hudEl)return;
    const a=R.active,p=R.lastPlan;let text='';
    if(a){const def=EVENT[a.id];text=`Événement : ${def.name} (reste ${mmss(a.end-hourNow())})`;
      if(a.id==='secours'&&!rec().events.includes(a.occ)){const q=pointOf(R.escort===a.occ?'arsenal79Abri':'arsenal79Civils');if(q)text+=` · ${R.escort===a.occ?'abri':'civils'} à ${Math.round(distTo(q))} m`;}
      if(a.id==='controle-licence'&&!solved()){const q=pointOf('arsenal79Checkpoint');if(q)text+=` · contrôle à ${Math.round(distTo(q))} m`;}
      if(solved())text+=' · résolu';}
    else if(p?.phase==='warning')text=`Annonce : ${EVENT[p.id].name} dans ${mmss(p.remaining)}`;
    hudEl.hidden=!text;if(hudEl.textContent!==text)hudEl.textContent=text;
    const b=document.getElementById('arsenal79EventButton');if(b)b.hidden=!a;
    if(document.getElementById('dialogueTitle')?.offsetParent===null)document.getElementById('v79-arsenal-card')?.remove();
  }
  function toast(def,text){
    if(!document.body)return;
    if(!toastEl){toastEl=document.createElement('div');toastEl.id='v79-arsenal-toast';toastEl.setAttribute('role','status');document.body.appendChild(toastEl);}
    toastEl.innerHTML=`${img(def.art)}<div><b>${esc(def.name)}</b><small>${esc(text)}</small><small>Menu Pause › Événement en cours</small></div>`;
    toastEl.hidden=false;clearTimeout(R.toastTimer);R.toastTimer=setTimeout(()=>{toastEl.hidden=true;},6500);
  }
  function pauseButtons(){
    const actions=document.querySelector('#pause .actions');if(!actions)return;
    if(!document.getElementById('arsenal79WardrobeButton')){const b=document.createElement('button');b.id='arsenal79WardrobeButton';b.type='button';b.textContent='Garde-robe';
      b.dataset.v66Category='body';b.onclick=()=>openWardrobe();actions.appendChild(b);}
    if(!document.getElementById('arsenal79EventButton')){const b=document.createElement('button');b.id='arsenal79EventButton';b.type='button';b.textContent='Événement en cours';
      b.dataset.v66Category='city';b.hidden=true;b.onclick=()=>{try{g('closeModals')?.();}catch{}eventDialogue();};actions.appendChild(b);}
    const pause=document.getElementById('pause');
    if(pause&&!R.installed.pauseObserver){R.installed.pauseObserver=true;
      new MutationObserver(()=>{if(!pause.classList.contains('open'))closeWardrobe();}).observe(pause,{attributes:true,attributeFilter:['class']});}
  }

  // ---- Codex ----
  function makerName(slug){return slug?MAKER[slug].name:'—';}
  function codexMaker(m){
    const weapons=BIBLE_WEAPONS.filter(w=>w.maker===m.slug),vehicles=BIBLE_VEHICLES.filter(v=>v.brand===m.name),outfits=OUTFITS.filter(o=>o.maker===m.slug);
    return `<h4>Catalogue</h4><ul><li>Armes et appareils : ${weapons.map(w=>esc(w.name)).join(', ')||'—'}</li><li>Véhicules : ${vehicles.map(v=>esc(v.name)).join(', ')||'—'}</li>
<li>Tenues : ${outfits.map(o=>esc(o.code+' '+o.model)).join(', ')||'—'}</li></ul><p class="note">Attribution des produits par leur nom ou leur fonction : proposition du jeu, la bible ne relie pas chaque produit à un fabricant.</p>`;
  }
  function codexWeapons(){
    const W=g('WEAPONS')||[];
    const rows=BIBLE_WEAPONS.map(b=>{const w=WEAPON_DEFS.find(x=>x.id==='bx-'+b.slug),d=DEVICE_DEFS.find(x=>x.slug===b.slug),live=w&&W.find(x=>x.id===w.id);
      return `<li id="ax-${b.slug}">${img(b.art,b.name)}<div><b>${b.code} · ${esc(b.name)}</b> <small>${esc(b.family)} · ${esc(b.spec)} · ${esc(makerName(b.maker))}</small><br>
<small>Bible : dégâts ${b.damage} · ${b.cadence}/min · capacité ${b.capacity} · ${b.range} m · ${b.price} cr</small><br>
${w?`<small>En jeu : ${esc(w.name)} · ${esc(w.kind)} · dégâts ${w.damage}${GAUGE_DAMAGE[b.slug]?' (jauge non létale)':''} · ${w.rate} s entre tirs · chargeur ${w.mag}/${w.reserve} · portée ${w.range} · recharge ${w.reload} s · ${live?.price??w.price} CR${live?'':' · non installée'}</small>`:
  `<small>En jeu : équipement utilitaire « ${esc(d.name)} » (${g('V27_EQUIPMENT')?.[d.id]?.price??d.price} CR, Armurerie de la Darse) — ${esc(d.text)}</small>`}</div></li>`;}).join('');
    return `<h3>Arsenal de la bible</h3><p>Vingt-quatre armes du catalogue de production (lot 02). Valeurs de la bible = hypothèses de jeu, converties : dégâts identiques ; délai entre tirs = 60 / cadence ; chargeur = capacité, réserve = 5 × capacité ; portée × ${RANGE_K} (P-12 TRAME, portée 70, ↔ pistolet de 25 m) ; mêlée : allonge native ${MELEE_REACH}. Vente à l’Armurerie de la Darse, prix ajustés par vos réductions et la réputation du district.</p>
<ul class="ax-list">${rows}</ul><p class="note">Écarts : Vigile (matraque, capacité 0) utilise des charges non létales ; Ancre (0 dégât) inflige ${GAUGE_DAMAGE.ancre} points de jauge non létale ; Gabian Œil, Silence et Relais ne tirent pas.${root.__SOMA_COMBAT79__?'':' Les nouvelles armes ont une silhouette générique en vue subjective.'}</p>`;
  }
  function codexVehicles(){
    const L=g('VEHICLE_TYPE_LABELS')||{};
    const rows=BIBLE_VEHICLES.map(v=>`<li id="ax-${v.slug}">${img(v.art,v.name)}<div><b>${v.code} · ${esc(v.name)}</b> <small>${esc(v.type)} · ${esc(v.special)} · ${esc(v.brand)}</small><br>
<small>Bible : ${v.speed} km/h · ${v.seats} place(s) · intégrité ${v.integrity} · autonomie ${v.autonomy?v.autonomy+' min':'—'} · ${v.price?v.price+' cr':'service'}</small><br>
<small>${v.kind?`Représenté en jeu par : ${esc(L[v.kind]||v.kind)} (« ${esc(v.brand)} ${esc(v.name)} » parmi les modèles natifs de ce type ; physique native)`:`Non pilotable dans cette édition : ${esc(NOT_PILOTABLE[v.slug])}`}</small></div></li>`).join('');
    return `<h3>Véhicules de la bible</h3><p>Dix-huit véhicules (lot 02). Les modèles pilotables rejoignent les véhicules garés et la circulation du type natif le plus proche, avec la physique de ce type. L’achat, l’appel et l’autonomie sont tenus par « Garage et transports » ; le nombre de places reste une information.</p><ul class="ax-list">${rows}</ul>`;
  }
  function codexOutfits(){
    const r=rec();
    return `<h3>Garde-robe de la bible</h3><p>Quarante pièces (EQ001–EQ040, lot 03). Emplacements : tête, torse, jambes, pieds, protection, accessoire ; les combinaisons intégrales réservent torse et jambes. Pas de rendu d’apparence (vue subjective). Prix : hypothèses du jeu. Protections : objets d’équipement natifs à l’Armurerie de la Darse, une seule à la fois.</p>
<ul class="ax-list">${OUTFITS.map(o=>`<li>${img(o.art,o.name)}<div><b>${o.code} · ${esc(o.name)}</b> <small>${SLOT_LABEL[o.slot]} · ${esc(MAKER[o.maker].name)} · ${outfitPrice(o)} CR${outfitPrice(o)!==o.price?` · prix bible ${o.price} cr`:''}${r.owned.includes(o.code)?' · possédée':''}</small><br><small>${esc(effectText(o))}</small></div></li>`).join('')}</ul>
<p class="note">Règles appliquées : aperçu avant achat, achat idempotent, aucun achat aléatoire ; la tenue influence le contrôle de licence sans garantir d’identité ni effacer un signalement. Non construits : rareté, volume d’inventaire, atelier (démontage, fabrication), sprites et calques de vêtements.</p>`;
  }
  function codexEvents(){
    const p=R.lastPlan,a=R.active;
    return `<h3>Événements dynamiques</h3><p>Huit événements (bible : monde et missions). Planification déterministe par jour de jeu, tranche de 4 h et district courant ; annonce environ ${mmss(WARN_H)} avant, un seul à la fois, rien ne bloque une sortie ni une fin. ${a?`<b>En cours : ${esc(EVENT[a.id].name)}.</b>`:p?`Prochain : ${esc(EVENT[p.id].name)}.`:''}</p>
<ul class="ax-list">${EVENTS.map(e=>`<li>${img(e.art,e.name)}<div><b>${esc(e.name)}</b> <small>durée ${mmss(e.duration)} · ${e.districts?e.districts.join(', '):'tous districts'}${e.slots?' · nuit (20 h – 4 h)':''}${e.blocking?' · bloquant partiel':''}</small><br>
<small>Annonce : ${esc(e.warn)}</small><br><small>Effet : ${esc(e.effect)}</small><br><small>Solution : ${esc(e.solution)}</small><br><small>Retour : ${esc(e.back)}</small></div></li>`).join('')}</ul>`;
  }
  function codexSquads(){
    return `<h3>Escouades corporatistes</h3><p><b>Proposition.</b> Six compositions cibles de la bible. En jeu : chaque escouade patrouille dans Marseille réelle avec un chef, une liaison et un moral, selon le contrôle du secteur (Codex › Territoires). Règles : les agents ne sont pas hostiles par défaut ; les ordres Cortex respectent la file existante, la formation et la priorité de sécurité ; aucune procédure militaire réelle.</p>
<table class="ax-table"><tr><th>Escouade</th><th>Rôle</th><th>Rattachement proposé</th><th>Objectif</th></tr>${SQUADS.map(q=>`<tr><td>${esc(q.name)}</td><td>${esc(q.role)}</td><td>${esc(q.maker)}</td><td>${esc(q.goal)}</td></tr>`).join('')}</table>
<p class="note">Lien en jeu : le contrôle de licence (patrouille) et l’alerte de secours (médicale) sont des événements dynamiques.</p>`;
  }
  const imgTop=(n,a)=>img(n,a).replace('<img ','<img style="object-position:50% 12%" ');
  function codexStyles(){
    return `<h3>Styles futuristes</h3><p><b>Proposition.</b> Douze styles vestimentaires de la bible (lot 04), chacun en quatre tenues : quotidien, professionnel, protection, cérémonie ou sortie. Le jeu n’a pas de rendu d’apparence : ces planches illustrent le monde, elles ne donnent aucune tenue portable.</p>
<ul class="ax-list">${FUTURE_STYLES.map(s=>`<li>${img(s.art,s.name)}<div><b>${esc(s.name)}</b><br><small>${esc(s.silhouette)} · ${esc(s.matter)} · ${esc(s.context)}</small></div></li>`).join('')}</ul>
<h4>Coiffures et accessoires</h4><ul class="ax-list"><li>${img('style-coiffures','Coiffures')}<div><b>Coiffures</b><br><small>crâne rasé, crête, undercut, tresses, fibres optiques, coupe classique, cheveux longs, implants crâniens</small></div></li>
<li>${img('style-accessoires','Accessoires')}<div><b>Accessoires</b><br><small>lunettes AR, piercings, masque filtrant, col neural, bijoux de données, prothèses apparentes</small></div></li></ul>
<p class="note">Une couleur seule est une variante, pas un nouveau modèle. Les modes japonaises et locales sont au Codex › Passage Hikari.</p>`;
  }
  function codexBodies(){
    const fams=[...new Set(AUGMENTS.map(a=>a.family))];
    return `<h3>Corps augmentés</h3><p><b>Proposition.</b> Six états corporels et vingt-quatre concepts d’augmentation de la bible. Aucun rang moral ni obligation de progression ; aucun implant ne fait perdre son humanité. En jeu, les augmentations restent les puces et l’équipement natifs (cyberdeck, bail SÔMA) : ces concepts ne sont pas des implants jouables.</p>
<h4>États corporels</h4><ul class="ax-list">${BODY_STATES.map(b=>`<li>${imgTop(b.art,b.name)}<div><b>${esc(b.name)}</b><br><small>${esc(b.text)}</small></div></li>`).join('')}</ul>
${fams.map(f=>`<h4>${esc(f)}</h4><ul class="ax-list">${AUGMENTS.filter(a=>a.family===f).map(a=>`<li>${img(a.art,a.name)}<div><b>${esc(a.name)}</b></div></li>`).join('')}</ul>`).join('')}
<p class="note">Tension, énergie, maintenance, intimité et licence sont des contraintes distinctes. Illustrations interprétées, sans plaie ni violence.</p>`;
  }
  function codexBuilds(){
    return `<h3>Profils de référence</h3><p><b>Proposition.</b> Douze builds de la bible. Chacun combine deux axes dominants, un corps compatible, une arme ou un outil, un implant et une faiblesse ; aucun choix de classe n’est irréversible. Ils ne sont pas sélectionnables en jeu.</p>
<ul class="ax-list">${BUILDS.map(b=>`<li>${imgTop(b.art,b.name)}<div><b>${esc(b.name)}</b>${b.note?`<br><small>${esc(b.note)}</small>`:''}</div></li>`).join('')}</ul>`;
  }
  function registerAll(){
    const C=root.__SOMA_CODEX79__,BI=root.__SOMA_BIBLE79__,N=root.__SOMA_NETRUN79__,I=R.installed;
    if(C?.registerFactions&&!I.codex)try{
      C.registerFactions({id:'fabricants',label:'Fabricants',factions:MAKERS.map(m=>({key:m.slug,faction:m.name,place:m.role,accent:m.accent,
        contact:'Catalogue',role:m.products,poster:m.logo,portrait:m.logo,logo:m.logo,
        affiliation:m.parent?`Fabricant rattaché à : ${m.parent} · pas de réputation propre`:'Fabricant indépendant · pas de réputation propre',
        lore:`${m.name} — ${m.role}. Produits : ${m.products}. Proposition de la bible partagée (lot 03) : un fabricant n’est pas une nouvelle faction majeure.`,
        extraHTML:()=>codexMaker(m)}))});
      C.registerPage({id:'arsenal-armes',label:'Arsenal',small:'24 armes de la bible',render:codexWeapons});
      C.registerPage({id:'arsenal-vehicules',label:'Véhicules',small:'18 modèles de la bible',render:codexVehicles});
      C.registerPage({id:'arsenal-garde-robe',label:'Garde-robe',small:'40 pièces EQ001–EQ040',render:codexOutfits});
      C.registerPage({id:'arsenal-evenements',label:'Événements',small:'8 événements dynamiques',render:codexEvents});
      C.registerPage({id:'arsenal-escouades',label:'Escouades corporatistes',small:'6 compositions (proposition)',render:codexSquads});
      C.registerPage({id:'arsenal-styles',label:'Styles futuristes',small:'12 styles de la bible',render:codexStyles});
      C.registerPage({id:'arsenal-corps',label:'Corps augmentés',small:'6 états, 24 augmentations',render:codexBodies});
      C.registerPage({id:'arsenal-builds',label:'Profils de référence',small:'12 builds de la bible',render:codexBuilds});
      I.codex=true;}catch(e){err(e);}
    if(BI?.addCanonSection&&!I.canon)try{BI.addCanonSection(canonSection());I.canon=true;}catch(e){err(e);}
    if(N?.registerEffects&&!I.netrun)try{N.registerEffects(()=>activeHere('rupture-reseau')?{refusal:'Rupture réseau : Spectre local seulement, la Contre-pub passe par le réseau public.'}:null);I.netrun=true;}catch(e){err(e);}
  }
  function install(){
    const I=R.installed;
    I.weapons=installWeapons();I.equipment=installEquipment();I.vehicles=installVehicles();I.material=installMaterialHook();
    I.object=installGlobal('objectDialogue',base=>function(o,...rest){
      try{
        if(o?.type==='arsenal79Checkpoint'){checkpointDialogue();return;}
        if(o?.type==='arsenal79Civils'){rescueDialogue('civils');return;}
        if(o?.type==='arsenal79Abri'){rescueDialogue('abri');return;}
        if(o?.type==='arsenal79Stall'){stallDialogue();return;}
      }catch(e){err(e);return;}
      return base.call(this,o,...rest);});
  }
  const CSS=`#v79-arsenal-event{font:600 12px/1.35 system-ui,sans-serif;letter-spacing:.06em;margin-bottom:3px;padding:2px 8px;border-left:3px solid #e7ba74;background:linear-gradient(90deg,#1f160acc,#06121a99);color:#fff2dc}
#v79-arsenal-event[hidden],#v79-arsenal-toast[hidden],#v79-wardrobe[hidden]{display:none}
#v79-arsenal-toast{position:fixed;right:12px;top:150px;z-index:8000;display:flex;gap:10px;align-items:center;max-width:380px;padding:8px 12px 8px 8px;background:#0a1418ee;border-left:3px solid #e7ba74;color:#d8e4e6;font:13px/1.35 system-ui,sans-serif;pointer-events:none}
#v79-arsenal-toast img{width:96px;height:64px;object-fit:cover}#v79-arsenal-toast small{display:block;color:#b9cfd2}
#v79-arsenal-card{display:flex;gap:12px;align-items:center;margin:6px 0 10px;padding:8px;border-left:3px solid #e7ba74;background:#06121acc}
#v79-arsenal-card img{width:120px;height:80px;object-fit:cover;border:1px solid #e7ba74}
.v79-ax-missing{visibility:hidden}
#v79-wardrobe{position:fixed;inset:0;z-index:9000;background:#060d12f2;color:#d8e4e6;overflow:auto;font:14px/1.45 system-ui,sans-serif}
#v79-wardrobe .v79-ax-body{max-width:1100px;margin:0 auto;padding:24px 32px}#v79-wardrobe h2{color:#df5ca4;letter-spacing:.1em}
#v79-wardrobe .close{position:fixed;top:14px;right:18px;background:#12232b;color:inherit;border:1px solid #2a4a52;padding:6px 14px;cursor:pointer}
.v79-ax-slots{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}.v79-ax-slot{border:1px solid #2a4a52;padding:8px;display:flex;flex-direction:column;gap:4px;min-height:120px}
.v79-ax-slot b{color:#59d9d2}.v79-ax-slot img{width:100%;height:70px;object-fit:cover}.v79-ax-slot small{color:#8aa3a8}
.v79-ax-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
.v79-ax-item{display:grid;grid-template-columns:72px 1fr;gap:4px 10px;border:1px solid #2a4a52;padding:8px;background:#0b1c24}
.v79-ax-item img{width:72px;height:72px;object-fit:cover}.v79-ax-item p{margin:2px 0;font-size:12px;color:#b9cfd2}.v79-ax-item small{color:#8aa3a8}
.v79-ax-item footer{grid-column:1/3;display:flex;justify-content:space-between;align-items:center}.v79-ax-item.owned,.v79-ax-item.worn{border-color:#df5ca4}
.v79-ax-item button,.v79-ax-slot button{background:#12232b;color:#d8e4e6;border:1px solid #59d9d2;padding:3px 10px;cursor:pointer}
.v79-ax-shop{margin-top:14px}.v79-ax-shop h3{color:#df5ca4}.v79-ax-note{color:#8aa3a8;font-size:12px}.v79-ax-ev{color:#e7ba74}
#v79-codex .ax-list{list-style:none;padding-left:0}#v79-codex .ax-list li{display:flex;gap:12px;align-items:flex-start;margin:10px 0}
#v79-codex .ax-list img{width:120px;height:80px;object-fit:cover;flex:none}#v79-codex .ax-list small{color:#9fb6ba}
#v79-codex .ax-table{border-collapse:collapse;font-size:13px}#v79-codex .ax-table td,#v79-codex .ax-table th{border:1px solid #2a4a52;padding:3px 8px}`;
  function setup(){
    if(!soma()?.state||!document.body){setTimeout(setup,150);return;}
    const style=document.createElement('style');style.id='soma-v79-arsenal-style';style.textContent=CSS;document.head.appendChild(style);
    registerAll();wrapOwners();pauseButtons();
    setInterval(()=>{try{ensureNativeRecords();registerAll();wrapOwners();pauseButtons();tickEvents();syncPoints();hud();}catch(e){err(e);}},400);
  }
  const API={version:VERSION,FLAG,CONFIG,MAKERS,BIBLE_WEAPONS,WEAPON_DEFS,WEAPON_IDS,ALT_DEFS,DEVICE_DEFS,BIBLE_VEHICLES,NOT_PILOTABLE,BRAND_DEFS,
    OUTFITS,SLOTS,PROTECTION_DEFS,PROTECTION_IDS,OUTFIT_VENDORS,EVENTS,SQUADS,
    convertWeapon,vehicleModels,effectText,fresh,normalize,wear,takeOff,grant,worn,licenceScore,licenceCheck,protectionConflict,
    daySlots,slotEvent,planAt,priceFactor,airRefusal,mmss,rewardOnce,canonSection,hash,
    record:()=>rec(),setOutfitPrices,outfitPrice,buyOutfit,wearOutfit,removeOutfit,openWardrobe,closeWardrobe,event:eventDialogue,checkpoint:checkpointDialogue,
    rescue:rescueDialogue,stall:stallDialogue,forceEvent,releaseEvent,current:()=>R.active?{...R.active,stateRef:undefined,points:undefined,solved:solved()}:null,
    plan:()=>R.lastPlan||null,points:()=>R.points.map(o=>({id:o.id,type:o.type,x:o.x,z:o.z,label:o.label})),
    snapshot:()=>({owner:'soma-v79-arsenal',version:VERSION,newPersistenceDomain:false,recordOwner:`state.flags["${FLAG}"]`,
      weaponOwner:'WEAPONS / state.unlocked / state.ammo (+ v27, v29, v30 natifs)',equipmentOwner:'V27_DATA.equipment / player27.inventory.equipment',
      vehicleOwner:'VEHICLE_BRANDS / VEHICLE_MODELS',eventsPersisted:'récompenses seulement (state.flags.arsenal79.events)',
      installed:{...R.installed},active:R.active?R.active.occ:null,forced:R.forced?.id??(R.forced?null:undefined),record:rec(),errors:R.errors.slice()})};
  if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
  root.__SOMA_ARSENAL79__=API;
  // Synchronous: the v37 saver validates weapons, ammo, equipment and v30 wear on DOMContentLoaded.
  try{install();}catch(e){err(e);}
  setup();
})(typeof window!=='undefined'?window:globalThis);
