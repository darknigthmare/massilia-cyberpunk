/* SOMA v79 workshop : atelier (fabrication, démontage) et bestiaire de la bible partagée.
 * Canon : branche docs/shared-universe-bible — PRODUCTION_DATA_SPEC.md (24 recettes R01–R24, stats B01–B20),
 * EQUIPMENT_BIBLE.md § Atelier, BESTIARY_BIBLE.md (20 entités). Valeurs de la bible = « hypothèses de jeu ».
 * Propriétaires réutilisés (aucune clé de stockage, aucun domaine de sauvegarde) :
 *  - composants M/E/B/C = 4 objets ajoutés à l'inventaire physique v29 (V29_DATA.items, state.player29.items),
 *    installés synchroniquement avant le chargement v37 (validateur knownKeys sur V29_ITEM_IDS) ;
 *  - installations = établis natifs v29 (v29BenchForZone : planques, comptoirs, districts), zones « garage » v45,
 *    deux cliniques de la bible sur Marseille réelle (soins) ;
 *  - produits = identifiants existants : consommables v28 (F1–F4), objets v29, équipement/mods/puces v27
 *    (uniques : jamais dupliqués), usure v30 (réparation), flotte v45 (moteur, coque, liseré) ;
 *  - rencontres = entrées natives zone.robots (kind « maintenance », jamais hostiles) et zone.animals (gull, rat) ;
 *  - scan = appareil Gabian Œil de l'arsenal porté, sinon énergie du cyberdeck v42 ; arrêt = énergie du cyberdeck.
 * Un seul enregistrement borné : state.flags.workshop79 (travail en cours avec composants réservés, compteurs,
 * entités observées, récompenses de réparation datées). */
(function(root){
  'use strict';
  const VERSION='0.79.0';
  const ART='art/illustrations/';
  const FLAG='workshop79';

  /* ---------------- Composants (PRODUCTION_DATA_SPEC : M, E, B, C) ---------------- */
  const COMPONENTS=Object.freeze([
    ['M','w79-meca','Pièce mécanique','Visserie, axes, ressorts et servos remis en état (atelier de la bible).',{components:1}],
    ['E','w79-elec','Composant électronique','Cartes, capteurs et relais récupérés (atelier de la bible).',{data:1}],
    ['B','w79-bio','Biomatériau','Gels, fibres et tissus biocompatibles stabilisés (atelier de la bible).',{components:1}],
    ['C','w79-cell','Cellule énergétique','Petite cellule rechargeable standardisée (atelier de la bible).',{components:1}]
  ].map(([key,id,name,description,yieldTo])=>Object.freeze({key,id,name,description,art:'composant-'+key.toLowerCase(),
    v29:Object.freeze({id,name,category:'composant',weight:.2,volume:.15,value:9,stack:40,description,yield:Object.freeze({...yieldTo})})})));
  const COMP=Object.freeze(Object.fromEntries(COMPONENTS.map(c=>[c.key,c])));
  const KEYS=Object.freeze(COMPONENTS.map(c=>c.key));

  /* ---------------- Démontage (EQUIPMENT_BIBLE § Atelier) ----------------
   * Fraction annoncée : la moitié du rendement natif v29 de l'objet, arrondie au supérieur (minimum 1),
   * en composants du type de sa catégorie. Objets narratifs, mémoriels ou de données exclus. */
  const CATEGORY_TYPE=Object.freeze({'mécanique':'M','métal':'M','blindage':'M','arme':'M','maritime':'M','industriel':'M',
    neural:'E',optique:'E',cyber:'E',corporatif:'E','médical':'B',textile:'B',science:'B',survie:'B','énergie':'C'});
  const NARRATIVE_CATEGORIES=Object.freeze(['valeur','données','composant']);
  function dismantleYield(item){
    if(!item||NARRATIVE_CATEGORIES.includes(item.category))return null;
    const type=CATEGORY_TYPE[item.category];if(!type)return null;
    const total=Object.values(item.yield||{}).reduce((n,v)=>n+(Number(v)||0),0);
    return {type,qty:Math.max(1,Math.ceil(total/2))};
  }

  /* ---------------- Installations ---------------- */
  const INSTALLATIONS=Object.freeze({
    atelier:{label:'Atelier',places:'établi polyvalent des planques NULL, Atelier NULL des configurations (Station), établis industriels (district Forge, comptoirs d’équipement), banc d’armurerie'},
    laboratoire:{label:'Laboratoire',places:'Bourse de données VÉNUS (Couronne), paillasse du Marché noir des Identités (Velours), établi polyvalent des planques'},
    soins:{label:'Soins',places:'Clinique neurotech des Craies, Optiques du Belvédère, Atelier des Corps Libres, établi polyvalent des planques ; sur Marseille réelle : Clinique des Craies (Rotonde Pautrier) et Clinique Belvédère (Hôpital Européen)'},
    drones:{label:'Drones',places:'Atelier NULL des configurations (Station), Bourse de données VÉNUS'},
    garage:{label:'Garage',places:'garages collectifs des districts (zones « garage » v45), hors conduite'},
    armurerie:{label:'Armurerie',places:'Armurerie de la Darse, établi polyvalent des planques'}
  });
  const BENCH_INSTALLATIONS=Object.freeze({general:['atelier','laboratoire','soins','armurerie'],industrial:['atelier'],armory:['armurerie','atelier'],
    medical:['soins'],chemistry:['laboratoire'],neural:['laboratoire'],data:['laboratoire','drones']});
  const REAL_CLINICS=Object.freeze({'V52-MC-E06-N05':'Clinique des Craies (fiction · Rotonde Pautrier)','V52-MC-W02-N05':'Clinique Belvédère (fiction · Hôpital Européen)'});
  function installationsAt(ctx){
    const out=new Set();if(!ctx)return [];
    if(ctx.real){if(REAL_CLINICS[ctx.cell])out.add('soins');return [...out];}
    for(const k of BENCH_INSTALLATIONS[ctx.bench]||[])out.add(k);
    if(ctx.shopId==='workbench')out.add('drones');
    if(ctx.zoneType==='garage'&&!ctx.driving)out.add('garage');
    return Object.keys(INSTALLATIONS).filter(k=>out.has(k));
  }

  /* ---------------- Recettes (24) ----------------
   * [id, produit bible, M, E, B, C, installation, sortie native, « représenté par »] */
  const RECIPES=Object.freeze([
    ['R01','Kit réparation légère',2,0,0,0,'atelier',{kind:'consumable',id:'armorPatch',qty:1},'Patch de blindage (consommable v28)'],
    ['R02','Kit réparation avancée',3,1,0,0,'atelier',{kind:'weaponRepair'},'remise à 100 % de l’usure v30 de l’arme en main, enrayage dégagé'],
    ['R03','Filtre respiratoire',1,0,1,0,'laboratoire',{kind:'item',id:'filtre-salin',qty:1},'Filtre salin (objet v29)'],
    ['R04','Cellule auxiliaire',0,1,0,1,'atelier',{kind:'consumable',id:'neuralCell',qty:1},'Cellule neurale (consommable v28)'],
    ['R05','Module optique',1,2,0,0,'laboratoire',{kind:'item',id:'lentille-optronique',qty:1},'Lentille optronique (objet v29)'],
    ['R06','Stabilisateur somatique',0,1,2,1,'laboratoire',{kind:'consumable',id:'medgel',qty:1},'Gel de réparation somatique (consommable v28)'],
    ['R07','Pansement synthétique',0,0,2,0,'soins',{kind:'item',id:'gel-bio',qty:1},'Gel biocompatible (objet v29, ingrédient du gel somatique)'],
    ['R08','Gel thermique',0,0,1,1,'atelier',{kind:'consumable',id:'smokeCapsule',qty:1},'Capsule de brume (consommable v28 : masque la présence visuelle)'],
    ['R09','Relais personnel',1,2,0,1,'drones',{kind:'equipment',id:'bx-relais'},'Relais, drone de réparation (équipement v27 de l’arsenal, unique)'],
    ['R10','Batterie drone',1,1,0,1,'drones',{kind:'item',id:'cellule-lithium',qty:1},'Cellule lithium-sel (objet v29)'],
    ['R11','Capteur météo',1,2,0,0,'atelier',{kind:'equipment',id:'optic-street'},'Optiques de rue (équipement v27, unique ; aucune météo simulée par un capteur)'],
    ['R12','Joint amphibie',2,0,1,0,'garage',{kind:'item',id:'joint-pression',qty:1},'Joint de pression (objet v29)'],
    ['R13','Réserve oxygène',2,0,1,1,'laboratoire',{kind:'item',id:'filtre-salin',qty:2},'2 × Filtre salin (objet v29 ; pas de plongée simulée)'],
    ['R14','Plaque protection',3,0,0,0,'armurerie',{kind:'item',id:'plaque-ceramique',qty:1},'Plaque céramique (objet v29, ingrédient du patch de blindage)'],
    ['R15','Isolant électrique',1,0,2,0,'atelier',{kind:'equipment',id:'bx-eq031'},'Protection électrique EQ031 (équipement v27 de l’arsenal, unique)'],
    ['R16','Module mémoire',0,3,0,1,'laboratoire',{kind:'consumable',id:'memoryBuffer',qty:1},'Tampon mnésique (consommable v28)'],
    ['R17','Balise secours',1,1,0,1,'drones',{kind:'equipment',id:'bx-gabian-oeil'},'Gabian Œil, drone d’observation (équipement v27 de l’arsenal, unique)'],
    ['R18','Kit moteur',3,1,0,0,'garage',{kind:'vehicle',part:'engine'},'moteur du véhicule actif de la flotte v45 remis à 100 %'],
    ['R19','Kit coque',4,0,1,0,'garage',{kind:'vehicle',part:'body'},'carrosserie du véhicule actif de la flotte v45 remise à 100 %'],
    ['R20','Éclairage véhicule',1,1,0,0,'garage',{kind:'vehicle',part:'trim'},'liseré lumineux du véhicule actif (cyan, magenta, ambre ; apparence seule)'],
    ['R21','Textile adaptatif',1,0,2,0,'atelier',{kind:'item',id:'tissu-intelligent',qty:1},'Tissu intelligent (objet v29)'],
    ['R22','Interface diagnostic',1,2,0,0,'laboratoire',{kind:'chip',id:'chip-craie-repair'},'Nœud Craie (puce v27, unique)'],
    ['R23','Dissipateur',2,1,0,0,'atelier',{kind:'mod',id:'mod-core-cooling'},'Refroidissement Forge (module d’arme v27, unique)'],
    ['R24','Module rangement',2,0,0,0,'garage',{kind:'equipment',id:'util-pockets'},'Harnais de récupération (équipement v27, unique)']
  ].map(([id,name,M,E,B,C,inst,out,as])=>{
    const cost=Object.freeze(Object.fromEntries([['M',M],['E',E],['B',B],['C',C]].filter(([,n])=>n>0)));
    return Object.freeze({id,name,cost,inst,out:Object.freeze(out),as,units:M+E+B+C,art:'recette-'+id.toLowerCase()});
  }));
  const RECIPE=Object.freeze(Object.fromEntries(RECIPES.map(r=>[r.id,r])));
  const LIGHTS=Object.freeze([[.35,.85,.82],[.87,.36,.64],[.91,.73,.45]]);
  /* Temps : 10 s + 3 s par unité au-delà de la première, borné à 10–60 s (cible bible 10–60 s). */
  function duration(r){return Math.max(10,Math.min(60,10+3*Math.max(0,(r?.units||1)-1)));}
  function costText(cost){return KEYS.filter(k=>cost[k]).map(k=>`${cost[k]} ${k}`).join(' + ')||'—';}
  function canAfford(counts,cost){return KEYS.every(k=>(Number(counts?.[k])||0)>=(cost[k]||0));}

  /* ---------------- Bestiaire (BESTIARY_BIBLE + stats PRODUCTION_DATA_SPEC) ----------------
   * [id, slug, nom, nature, habitat, comportement, contre-jeu, intégrité, énergie, vitesse, dégâts, secours] */
  const BEASTS=Object.freeze([
    ['B01','gabian-vigie','Gabian vigie','drone','port','scan et alerte','liaison',45,60,3.2,0,'retour station'],
    ['B02','mule-forge','Mule Forge','robot','Aubagne','transport et blocage','moteur',130,100,1.5,0,'arrêt sécurisé'],
    ['B03','cerbere-euromed','Cerbère Euromed','robot','Couronne','garde mobile','optique',120,90,2.4,24,'repli'],
    ['B04','sentinelle-if','Sentinelle If','drone','If','contrôle accès','relais',65,80,2.8,12,'retour relais'],
    ['B05','araignee-craie','Araignée Craie','robot','Calanques','maintenance détournée','alimentation',55,60,2,0,'maintenance'],
    ['B06','raie-reseau','Raie réseau','drone','Calanques','observation immergée','liaison',50,70,3,0,'remontée'],
    ['B07','crabe-de-darse','Crabe de Darse','robot','Vieux-Port','manutention','articulation',100,90,1.6,0,'arrêt'],
    ['B08','fanal','Fanal','drone','Notre-Dame','relais mobile','énergie',40,100,1.8,0,'balise'],
    ['B09','mistral-eclaireur','Mistral éclaireur','drone','Garlaban','reconnaissance','météo',45,75,3.8,0,'abri météo'],
    ['B10','atlas-autonome','Atlas autonome','robot','Estaque','levage et protection','moteur',220,150,1,0,'verrouillage charge'],
    ['B11','veilleur-halo','Veilleur Halo','drone','Corniche','inspection','optique',55,80,3,0,'retour base'],
    ['B12','suture','Suture','robot','clinique','soins et réparation','programme',70,90,1.8,0,'secours'],
    ['B13','anguille-synaptique','Anguille synaptique','cyberorganique','Calanques','territorialité','signal',85,70,3.5,18,'fuite territoriale'],
    ['B14','meduse-relais','Méduse relais','cyberorganique','Calanques','perturbation réseau','isolement',60,80,1.4,10,'isolement'],
    ['B15','moule-memoire','Moule mémoire','cyberorganique','quais','filtration de données','environnement',30,40,0,0,'fermeture'],
    ['B16','goeland-augmente','Goéland augmenté','faune','port','vol et collecte','effarouchement',20,40,4,0,'envol'],
    ['B17','rat-de-cable','Rat de câble','faune','égouts','fuite et collecte','abri',15,30,2.8,0,'abri'],
    ['B18','poulpe-interface','Poulpe interface','cyberorganique','laboratoire','curiosité et défense','désengagement',90,80,2.2,15,'désengagement'],
    ['B19','gardien-de-coque','Gardien de coque','robot','La Ciotat','inspection navale','liaison',110,100,1.8,0,'arrêt'],
    ['B20','balise-errante','Balise errante','drone','Cassis','secours et signal','batterie',35,50,2,0,'signal secours']
  ].map(([id,slug,name,nature,habitat,behaviour,counter,integrity,energy,speed,damage,fallback])=>
    Object.freeze({id,slug,name,nature,habitat,behaviour,counter,integrity,energy,speed,damage,fallback,art:'bestiaire-'+slug})));
  const BEAST=Object.freeze(Object.fromEntries(BEASTS.map(b=>[b.id,b])));
  /* Rencontres réelles : cellules de Marseille réelle et zones du cyberespace (habitat le plus proche).
   * comp = composant laissé une fois par jour de jeu après une réparation ; animal = espèce native rendue. */
  const ENCOUNTERS=Object.freeze([
    {id:'B01',cells:['V52-MC-31'],zones:['port-exterior'],comp:'E',where:'Vieux-Port Nord ; Vieux-Port du cyberespace'},
    {id:'B02',cells:[],zones:['forge-exterior'],comp:'M',where:'Forge du cyberespace (rencontre composée Forge : Atlas + Mule)'},
    {id:'B05',cells:[],zones:['calanques-exterior'],comp:'C',where:'Calanques du cyberespace'},
    {id:'B07',cells:['V52-MC-32'],zones:['port-exterior'],comp:'M',where:'Vieux-Port Centre ; Vieux-Port du cyberespace'},
    {id:'B08',cells:[],zones:['relais-exterior'],comp:'C',where:'Notre-Dame Relais du cyberespace'},
    {id:'B09',cells:['V52-MC-E06-N02'],zones:[],comp:'E',where:'Cinq-Avenues, au plus près du Garlaban (hors carte)'},
    {id:'B10',cells:[],zones:['forge-exterior'],comp:'M',where:'Forge du cyberespace (Estaque absent de la carte)'},
    {id:'B11',cells:['V52-MC-W03-N06'],zones:['corniche-exterior'],comp:'E',where:'Euroméditerranée (tours de la Couronne, fiction) ; Corniche du cyberespace'},
    {id:'B12',cells:['V52-MC-E06-N05'],zones:[],comp:'B',where:'Clinique des Craies (fiction · Rotonde Pautrier)'},
    {id:'B16',cells:['V52-MC-41'],zones:['port-exterior'],animal:'gull',where:'Rive-Neuve ; Vieux-Port du cyberespace'},
    {id:'B17',cells:['V52-MC-33'],zones:[],animal:'rat',where:'Canebière (bouches d’égout)'},
    {id:'B19',cells:['V52-MC-W05-N01'],zones:[],comp:'M',where:'Bassin de la Grande Joliette, au plus près de La Ciotat (hors carte)'},
    {id:'B20',cells:[],zones:['calanques-exterior'],comp:'C',where:'Calanques du cyberespace (Cassis absent de la carte)'}
  ].map(e=>Object.freeze({...e,cells:Object.freeze(e.cells),zones:Object.freeze(e.zones)})));
  const ENCOUNTER=Object.freeze(Object.fromEntries(ENCOUNTERS.map(e=>[e.id,e])));
  const CODEX_ONLY=Object.freeze({
    B03:'garde armé corporatiste : relève des sentinelles de sécurité natives, aucune unité dédiée (un garde « non hostile par défaut » armé n’est pas simulé)',
    B04:'contrôle d’accès armé à If : relève des sentinelles et caméras natives (v42), aucune unité dédiée',
    B06:'volume de déplacement aquatique non simulé',
    B13:'cyberorganique aquatique : territoire sous-marin et défense non simulés',B14:'cyberorganique aquatique : perturbation réseau non simulée',
    B15:'colonie fixée sous le quai : filtration de données non simulée', B18:'laboratoire immergé absent ; défense et désengagement non simulés'});
  const CONFIG=Object.freeze({scanEnergy:4,stopEnergy:8,stopSeconds:60,fleeSeconds:8,assistHeat:3,damagedEvery:3,maxRewards:60,maxObserved:20});
  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  function rngFrom(seed){let a=seed>>>0||1;return ()=>{a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return ((a^a>>>14)>>>0)/4294967296;};}
  /* Entités à placer dans une zone : cellules réelles par identifiant, zones du cyberespace par identifiant. */
  function encountersFor(ctx){
    if(!ctx)return [];
    return ENCOUNTERS.filter(e=>ctx.real?e.cells.includes(ctx.cell):e.zones.includes(ctx.zoneId));
  }
  /* État du jour (cycle de maintenance) : une machine sur trois est en panne un jour donné, jamais la faune. */
  function dailyState(id,day){const e=ENCOUNTER[id];if(!e||e.animal)return 'actif';return hash(id+'@'+day)%CONFIG.damagedEvery===0?'panne':'actif';}

  /* ---------------- Enregistrement state.flags.workshop79 ---------------- */
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  function fresh(){return {v:1,job:null,crafted:{},dismantled:0,observed:[],rewards:[]};}
  function cleanCost(raw,recipe){
    const out={};for(const k of KEYS){const n=Math.min(Math.floor(Number(raw?.[k]))||0,recipe.cost[k]||0);if(n>0)out[k]=n;}return out;
  }
  function normalize(raw){
    const r=fresh(),q=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
    const j=q.job;
    if(j&&typeof j==='object'&&RECIPE[j.recipe]){
      const rc=RECIPE[j.recipe];
      r.job={recipe:rc.id,reserved:cleanCost(j.reserved,rc),need:duration(rc),done:Math.max(0,Math.min(duration(rc),finite(j.done)?j.done:0)),
        zone:typeof j.zone==='string'?j.zone.slice(0,80):'',inst:INSTALLATIONS[j.inst]?j.inst:rc.inst};
    }
    if(q.crafted&&typeof q.crafted==='object')for(const id of Object.keys(q.crafted))if(RECIPE[id]){const n=Math.floor(Number(q.crafted[id]));if(n>0)r.crafted[id]=Math.min(n,9999);}
    r.dismantled=Math.max(0,Math.min(99999,Math.floor(Number(q.dismantled))||0));
    if(Array.isArray(q.observed))r.observed=[...new Set(q.observed.filter(id=>BEAST[id]))].slice(0,CONFIG.maxObserved);
    if(Array.isArray(q.rewards))r.rewards=[...new Set(q.rewards.filter(k=>typeof k==='string'&&/^B\d\d@\d{1,6}$/.test(k)&&BEAST[k.slice(0,3)]))].slice(-CONFIG.maxRewards);
    return r;
  }
  function copy(v){return JSON.parse(JSON.stringify(v));}
  /* Réservation atomique : tout ou rien. counts = composants disponibles. */
  function reserve(counts,cost){if(!canAfford(counts,cost))return null;const left={...counts};for(const k of KEYS)if(cost[k])left[k]-=cost[k];return left;}
  function observe(rec,id){const r=normalize(rec);if(BEAST[id]&&!r.observed.includes(id))r.observed.push(id);return r;}
  function rewardOnce(rec,id,day){const r=normalize(rec),key=`${id}@${day}`;if(r.rewards.includes(key))return {rec:r,granted:false};r.rewards.push(key);r.rewards=r.rewards.slice(-CONFIG.maxRewards);return {rec:r,granted:true};}

  /* ---------------- Exécution dans le jeu ---------------- */
  const g=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  const soma=()=>root.__SOMA__;
  const S=()=>soma()?.state;
  const R={installed:{},errors:[],stateRef:null,last:0,lastHealth:new Map(),down:new Map(),stop:new Map(),flee:new Map(),assisted:new Set(),preview:null,points:[]};
  function err(e){if(R.errors.length<12)R.errors.push(String(e?.message||e));}
  function rec(){return normalize(S()?.flags?.[FLAG]);}
  function write(r){const s=S();if(!s)return;s.flags??={};s.flags[FLAG]=copy(normalize(r));}
  function persist(){try{g('save')?.();}catch(e){err(e);}}
  function say(t,sec=3){try{(root.announce||g('announce'))?.(t,sec);}catch{}}
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function img(name,alt=''){return `<img alt="${esc(alt)}" src="${ART}${esc(name)}.webp" onerror="this.classList.add('v79-ws-missing')">`;}
  function isPaused(){try{return !!g('paused');}catch{return false;}}
  function dayOf(s=S()){return finite(s?.city?.day)&&s.city.day>=1?Math.floor(s.city.day):1;}
  function player27(){try{return g('v27Player')?.()||null;}catch{return null;}}
  function counts(){const f=g('v29ItemQty');const out={};for(const c of COMPONENTS)out[c.key]=typeof f==='function'?f(c.id):0;return out;}
  function context(){
    const z=soma()?.zone,s=S();if(!z)return null;
    let bench=null;if(!z.v52District)try{bench=g('v29BenchForZone')?.()||null;}catch(e){err(e);}
    // Une zone intérieure d'une autre extension v79 peut déclarer son établi (places79) ; il prime sur le quartier.
    if(!z.v52District&&typeof z.w79Bench==='string'&&BENCH_INSTALLATIONS[z.w79Bench])bench=z.w79Bench;
    return {real:!!z.v52District,cell:z.v52CellId||null,zoneId:z.id,zoneType:z.type,shopId:z.v27ShopId||null,bench,driving:!!s?.driving};
  }
  function here(){return installationsAt(context());}
  function placeName(){
    const c=context();if(!c)return '—';if(c.real)return REAL_CLINICS[c.cell]||soma()?.zone?.title||c.cell;
    const B=g('V29_BENCHES'),z=soma()?.zone;return [c.bench&&B?.[c.bench]?.name,z?.title].filter(Boolean).join(' · ')||c.zoneId;
  }
  /* Hors mission : ni conduite, ni alerte de police, ni hostile proche, ni run v45, ni récupération. */
  function busy(){
    const s=S(),z=soma()?.zone,cam=soma()?.camera;if(!s||!z)return 'Partie indisponible.';
    if(s.driving)return 'Descendez du véhicule.';
    if((s.police?.level||0)>0)return 'Alerte de police en cours : fabrication impossible.';
    if(s.recovery?.pending||(s.health??1)<=0)return 'Récupération en cours.';
    if(cam&&(z.robots||[]).some(q=>q.health>0&&q.hostile&&Math.hypot(q.x-cam.x,q.z-cam.z)<35))return 'Hostiles à proximité : fabrication impossible pendant un engagement.';
    try{if(g('V45')?.raceActive)return 'Run urbain en cours.';}catch{}
    return '';
  }

  // ---- produits : vérification sans effet, puis attribution ----
  function owns27(kind,id){
    const p=player27();if(!p)return false;
    if(kind==='equipment')return (p.inventory?.equipment||[]).includes(id)||Object.values(p.equipment||{}).includes(id);
    if(kind==='mod')return (p.inventory?.mods||[]).includes(id)||Object.values(p.weaponMods||{}).some(m=>m&&Object.values(m).includes(id));
    if(kind==='chip')return (p.inventory?.chips||[]).includes(id)||(p.installedChips||[]).includes(id);
    return false;
  }
  function v27Def(kind,id){
    const D=g('V27_DATA');if(kind==='equipment')return g('V27_EQUIPMENT')?.[id]||null;
    if(kind==='mod')return D?.weaponMods?.find(m=>m.id===id)||null;if(kind==='chip')return D?.cyberware?.find(c=>c.id===id)||null;return null;
  }
  function v45Active(){const V=g('V45');const vin=V?.fleet?.activeVin;return vin&&V.fleet.vehicles?.[vin]?{V,rec:V.fleet.vehicles[vin]}:null;}
  function v30Held(){const A=root.__SOMA_V30__;try{const name=A?.activeWeapon?.(),d=name&&A.getState().durability[name];return d?{A,name,d}:null;}catch{return null;}}
  function productCheck(r){
    const o=r.out;
    if(o.kind==='consumable'){const def=g('V28_DATA')?.consumables?.find(c=>c.id===o.id),n=g('v28State')?.()?.consumables?.[o.id]||0;
      if(!def)return {ok:false,reason:'Consommable inconnu.'};if(n+o.qty>def.max)return {ok:false,reason:`Réserve pleine : ${def.name} ${n}/${def.max}.`};return {ok:true,label:`${def.name} (${n}/${def.max})`};}
    if(o.kind==='item'){const it=g('V29_ITEMS')?.[o.id];if(!it)return {ok:false,reason:'Objet inconnu.'};
      const c=g('v29CanCarry')?.(o.id,o.qty);if(c&&!c.ok)return {ok:false,reason:c.reason};return {ok:true,label:`${it.name} ×${o.qty}`};}
    if(['equipment','mod','chip'].includes(o.kind)){const def=v27Def(o.kind,o.id);if(!def)return {ok:false,reason:'Produit indisponible dans cette édition (extension absente).'};
      if(owns27(o.kind,o.id))return {ok:false,reason:`${def.name} : objet unique déjà possédé (aucune duplication).`};return {ok:true,label:def.name};}
    if(o.kind==='weaponRepair'){const h=v30Held();if(!h)return {ok:false,reason:'Aucune arme en main suivie par l’usure v30.'};
      if(h.d.condition>=99.5&&!h.d.jammed)return {ok:false,reason:`${h.name} est déjà entretenue (${Math.round(h.d.condition)} %).`};return {ok:true,label:`${h.name} · ${Math.round(h.d.condition)} % → 100 %`};}
    if(o.kind==='vehicle'){const a=v45Active();if(!a)return {ok:false,reason:'Aucun véhicule actif dans la flotte v45 : conduisez un véhicule avant de passer au garage.'};
      const c=a.rec.components||{},name=a.rec.displayName||a.rec.model||a.rec.vin;
      if(o.part==='engine'&&(c.engine??100)>=99.5)return {ok:false,reason:`${name} : moteur déjà à 100 %.`};
      if(o.part==='body'&&(c.body??100)>=99.5)return {ok:false,reason:`${name} : carrosserie déjà à 100 %.`};
      return {ok:true,label:`${name} (${a.rec.vin})`};}
    return {ok:false,reason:'Produit inconnu.'};
  }
  function productGrant(r){
    const chk=productCheck(r);if(!chk.ok)return chk;const o=r.out,p=player27();
    if(o.kind==='consumable'){const st=g('v28State')();st.consumables[o.id]=(st.consumables[o.id]||0)+o.qty;}
    else if(o.kind==='item'){if(!g('v29AddItem')(o.id,o.qty))return {ok:false,reason:'Inventaire refusé.'};}
    else if(o.kind==='equipment')p.inventory.equipment.push(o.id);
    else if(o.kind==='mod')p.inventory.mods.push(o.id);
    else if(o.kind==='chip')p.inventory.chips.push(o.id);
    else if(o.kind==='weaponRepair'){const h=v30Held();h.d.condition=100;h.d.jammed=false;try{h.A.save?.();}catch{}}
    else if(o.kind==='vehicle'){const {rec:v}=v45Active(),z=soma()?.zone;
      if(o.part==='engine')v.components.engine=100;
      if(o.part==='body'){v.components.body=100;v.condition=Math.min(100,Math.max(v.condition||0,100));}
      if(o.part==='trim'){const i=(LIGHTS.findIndex(c=>JSON.stringify(c)===JSON.stringify(v.trim))+1)%LIGHTS.length;v.trim=LIGHTS[i].slice();}
      for(const q of z?.vehicles||[])if(q.v45Vin===v.vin){try{g('v45ApplyVehicleRecord')?.(q,v);}catch(e){err(e);}if(o.part==='body'){q.condition=100;q.disabled=false;}}
      try{g('v45Save')?.(true);}catch(e){err(e);}}
    return {ok:true,label:chk.label};
  }

  // ---- fabrication ----
  function preview(id){
    const r=RECIPE[id];if(!r)return {ok:false,reason:'Recette inconnue.'};
    const have=counts(),inst=here(),job=rec().job,prod=productCheck(r),b=busy();
    const lines={recipe:r,have,cost:r.cost,time:duration(r),installation:INSTALLATIONS[r.inst].label,here:inst.map(k=>INSTALLATIONS[k].label),place:placeName(),product:prod};
    let reason='';
    if(job)reason=`Fabrication en cours : ${RECIPE[job.recipe].name}.`;
    else if(!inst.includes(r.inst))reason=`Installation requise : ${INSTALLATIONS[r.inst].label} (${INSTALLATIONS[r.inst].places}).`;
    else if(!prod.ok)reason=prod.reason;
    else if(!canAfford(have,r.cost))reason=`Composants insuffisants : ${costText(r.cost)} requis.`;
    else if(b)reason=b;
    return {...lines,ok:!reason,reason};
  }
  function start(id){
    const p=preview(id);if(!p.ok)return {ok:false,reason:p.reason};
    const r=p.recipe,z=soma().zone,left=reserve(p.have,r.cost);if(!left)return {ok:false,reason:'Composants insuffisants.'};
    const remove=g('v29RemoveItem'),taken={};
    for(const k of KEYS){if(!r.cost[k])continue;const n=remove(COMP[k].id,r.cost[k]);if(n!==r.cost[k]){ // never partial: give back what was taken
        if(n)taken[k]=n;refund(taken);return {ok:false,reason:'Composants indisponibles.'};}taken[k]=n;}
    const x=rec();x.job={recipe:r.id,reserved:taken,need:duration(r),done:0,zone:z.id,inst:r.inst};write(x);persist();
    R.last=nowMs();say(`Atelier · ${r.name} : ${duration(r)} s (composants réservés : ${costText(taken)}). Restez sur place.`,4);
    render();return {ok:true,reason:`Fabrication lancée : ${r.name}`};
  }
  function refund(reserved){const add=g('v29AddItem');for(const k of KEYS)if(reserved?.[k]>0)add(COMP[k].id,reserved[k]);}
  function cancel(why='Fabrication annulée'){
    const x=rec();if(!x.job)return {ok:false,reason:'Aucune fabrication en cours.'};
    const job=x.job;x.job=null;refund(job.reserved);write(x);persist();
    say(`${why} · composants rendus : ${costText(job.reserved)}`,4);render();return {ok:true,reason:why,refunded:job.reserved};
  }
  function finish(){
    const x=rec(),job=x.job;if(!job)return;const r=RECIPE[job.recipe];
    const out=productGrant(r);
    if(!out.ok){x.job=null;refund(job.reserved);write(x);persist();say(`Fabrication interrompue : ${out.reason} · composants rendus.`,5);render();return;}
    x.job=null;x.crafted[r.id]=(x.crafted[r.id]||0)+1;write(x);persist();
    say(`Atelier · fabriqué : ${r.name} → ${out.label}`,5);render();
  }
  function nowMs(){return typeof performance!=='undefined'?performance.now():Date.now();}
  function tickJob(){
    const s=S();if(!s)return;
    const x=rec(),job=x.job,t=nowMs(),dt=Math.min(1,Math.max(0,(t-(R.last||t))/1000));R.last=t;
    if(!job)return;
    const z=soma()?.zone;
    if(!z||z.id!==job.zone){cancel('Fabrication annulée : vous avez quitté l’installation');return;}
    if(isPaused())return;
    const b=busy();if(b){cancel('Fabrication annulée : '+b.replace(/\.$/,''));return;}
    job.done=Math.min(job.need,job.done+dt);write(x);
    if(job.done>=job.need)finish();
  }
  function advance(sec){const x=rec();if(!x.job)return false;x.job.done=Math.min(x.job.need,x.job.done+Math.max(0,sec));write(x);if(x.job.done>=x.job.need)finish();return true;}

  // ---- démontage ----
  function dismantlePreview(id){
    const it=g('V29_ITEMS')?.[id],y=dismantleYield(it),n=g('v29ItemQty')?.(id)||0;
    if(!it)return {ok:false,reason:'Objet inconnu.'};
    if(!y)return {ok:false,item:it,reason:`${it.name} : objet narratif, mémoriel ou composant — non démontable à l’atelier de la bible.`};
    if(n<1)return {ok:false,item:it,reason:'Objet absent du sac.'};
    if(rec().job)return {ok:false,item:it,reason:'Fabrication en cours.'};
    return {ok:true,item:it,yield:y,text:`${it.name} → ${y.qty} × ${COMP[y.type].name} (${y.type}) : moitié du rendement natif, arrondie au supérieur. L’objet est détruit.`};
  }
  function dismantle(id){
    const p=dismantlePreview(id);if(!p.ok)return {ok:false,reason:p.reason};
    if(g('v29RemoveItem')(id,1)!==1)return {ok:false,reason:'Objet indisponible.'};
    g('v29AddItem')(COMP[p.yield.type].id,p.yield.qty);
    const x=rec();x.dismantled++;write(x);persist();render();
    return {ok:true,reason:`Démonté : ${p.item.name} → ${p.yield.qty} ${p.yield.type}`,yield:p.yield};
  }

  // ---- bestiaire dans le monde ----
  function free(z,x,zz){const b=soma()?.blockedIn;if(typeof b==='function')return !b(z.id,x,zz,.6);const f=g('blocked');return typeof f==='function'?!f(z,x,zz,.6):true;}
  function placeFor(z,id){
    const seed=hash(z.id+':'+id),r=rngFrom(seed),pp=g('pedestrianPoint');
    try{if(typeof pp==='function'&&(z.sidewalks||[]).length){const p=pp(z,r,seed%997);if(p&&free(z,p.x,p.z))return p;}}catch(e){err(e);}
    const o=z.spawn||{x:0,z:0};
    for(let d=4;d<=24;d+=2)for(let k=0;k<12;k++){const a=(k+seed%12)/12*Math.PI*2,x=o.x+Math.sin(a)*d,zz=o.z+Math.cos(a)*d;if(free(z,x,zz))return {x,z:zz};}
    return null;
  }
  function entId(z,id){return `workshop79-${id}-${z.id}`;}
  function syncBeasts(){
    const z=soma()?.zone,c=context();if(!z||!c||!Array.isArray(z.robots)||!Array.isArray(z.animals))return;
    const day=dayOf(),want=encountersFor(c);
    for(const e of want){
      const b=BEAST[e.id],uid=entId(z,e.id),list=e.animal?z.animals:z.robots;
      if(list.some(q=>q.id===uid))continue;
      const down=R.down.get(uid);if(down&&down>=day)continue; // no respawn in front of the player: next maintenance cycle (game day)
      const p=placeFor(z,e.id);if(!p)continue;
      const st=dailyState(e.id,day),hp=st==='panne'?Math.round(b.integrity*.55):b.integrity;
      const q={id:uid,x:p.x,z:p.z,homeX:p.x,homeZ:p.z,targetX:p.x,targetZ:p.z,vx:0,vz:0,heading:(hash(uid)%628)/100,phase:0,
        health:hp,maxHealth:b.integrity,hostile:false,w79Beast:e.id,w79State:st};
      if(e.animal)Object.assign(q,{kind:e.animal,trust:0});else Object.assign(q,{kind:'maintenance',police:false});
      list.push(q);R.lastHealth.set(uid,hp);
    }
  }
  function beastsHere(){const z=soma()?.zone;if(!z)return [];return [...(z.robots||[]),...(z.animals||[])].filter(q=>q.w79Beast);}
  function tickBeasts(){
    const z=soma()?.zone,cam=soma()?.camera,t=nowMs()/1000,day=dayOf();if(!z||!cam)return;
    for(const q of beastsHere()){
      const b=BEAST[q.w79Beast],enc=ENCOUNTER[q.w79Beast];
      if(!enc.animal)q.hostile=false; // civil machines are never hostile by default
      if(q.health<=0){if(!R.down.has(q.id))R.down.set(q.id,day);continue;}
      const before=R.lastHealth.get(q.id)??q.health;
      if(q.health<before){ // hit: civil drones and robots flee and call for assistance; fauna flies off
        const a=Math.atan2(q.x-cam.x,q.z-cam.z);q.targetX=q.x+Math.sin(a)*14;q.targetZ=q.z+Math.cos(a)*14;R.flee.set(q.id,t+CONFIG.fleeSeconds);R.stop.delete(q.id);
        const key=q.id+'@'+day;
        if(!enc.animal&&!R.assisted.has(key)){R.assisted.add(key);say(`${b.name} endommagé : fuite et demande d’assistance (${b.fallback}).`,4);try{g('raisePoliceHeat')?.(CONFIG.assistHeat,`${b.name} endommagé`);}catch(e){err(e);}}
        else if(enc.animal)say(`${b.name} s’enfuit (${b.fallback}).`,3);
      }
      R.lastHealth.set(q.id,q.health);
      const stopUntil=R.stop.get(q.id);
      if(q.w79State==='panne'||(stopUntil&&t<stopUntil)){q.targetX=q.x;q.targetZ=q.z;q.vx=0;q.vz=0;}
      else if(stopUntil&&t>=stopUntil){R.stop.delete(q.id);q.targetX=q.homeX;q.targetZ=q.homeZ;say(`${b.name} reprend son service (${b.fallback}).`,3);}
      if((R.flee.get(q.id)||0)<t)R.flee.delete(q.id);
    }
  }
  function equipped(id){const e=player27()?.equipment||{};return e.utility===id||e.flex===id;}
  function energy(){return player27()?.cyberdeck?.energy??0;}
  function spend(n){const p=player27();if(!p?.cyberdeck||p.cyberdeck.energy<n)return false;p.cyberdeck.energy-=n;return true;}
  function scan(q){
    const b=BEAST[q?.w79Beast];if(!b)return {ok:false,reason:'Aucune entité.'};
    const oeil=equipped('bx-gabian-oeil');
    if(!oeil&&ENCOUNTER[b.id].animal==null&&!spend(CONFIG.scanEnergy))return {ok:false,reason:`Scan impossible : Gabian Œil non porté et énergie du cyberdeck < ${CONFIG.scanEnergy}.`};
    write(observe(rec(),b.id));persist();
    return {ok:true,via:oeil?'Gabian Œil':ENCOUNTER[b.id].animal?'observation':'cyberdeck',reason:`${b.name} observé${oeil?' (Gabian Œil)':''} · fiche du bestiaire mise à jour.`};
  }
  /* Entités du bestiaire mises en monde par une autre extension (gardes, aquatiques : world79). Même coût de scan
   * et même enregistrement que scan() ; `where` remplace la mention « fiche seule » au Codex. */
  const WORLD=new Map();
  function registerWorldEncounter(id,where){if(!BEAST[id]||ENCOUNTER[id]||typeof where!=='string'||!where.trim())return false;WORLD.set(id,where.trim().slice(0,160));return true;}
  function observeWorld(id){
    const b=BEAST[id];if(!b||!WORLD.has(id))return {ok:false,reason:'Aucune entité.'};
    const oeil=equipped('bx-gabian-oeil');
    if(!oeil&&!spend(CONFIG.scanEnergy))return {ok:false,reason:`Scan impossible : Gabian Œil non porté et énergie du cyberdeck < ${CONFIG.scanEnergy}.`};
    write(observe(rec(),b.id));persist();
    return {ok:true,via:oeil?'Gabian Œil':'cyberdeck',reason:`${b.name} observé${oeil?' (Gabian Œil)':''} · fiche du bestiaire mise à jour.`};
  }
  function repair(q){
    const b=BEAST[q?.w79Beast];if(!b||ENCOUNTER[b.id].animal)return {ok:false,reason:'Rien à réparer.'};
    if(q.health>=q.maxHealth&&q.w79State!=='panne')return {ok:false,reason:`${b.name} est en état.`};
    if((g('v29ItemQty')?.(COMP.M.id)||0)<1)return {ok:false,reason:'1 pièce mécanique (M) requise.'};
    g('v29RemoveItem')(COMP.M.id,1);q.health=q.maxHealth;q.w79State='actif';R.lastHealth.set(q.id,q.health);q.targetX=q.homeX;q.targetZ=q.homeZ;
    const day=dayOf(),x=rewardOnce(observe(rec(),b.id),b.id,day),comp=ENCOUNTER[b.id].comp;
    if(x.granted&&comp)g('v29AddItem')(COMP[comp].id,1);
    write(x.rec);persist();
    return {ok:true,reward:x.granted?comp:null,reason:`${b.name} réparé (−1 M)${x.granted&&comp?` · l’opérateur vous laisse 1 ${COMP[comp].name} (${comp})`:' · aucune récompense de plus aujourd’hui'}.`};
  }
  function safeStop(q){
    const b=BEAST[q?.w79Beast];if(!b||ENCOUNTER[b.id].animal)return {ok:false,reason:'Action indisponible.'};
    if(!spend(CONFIG.stopEnergy))return {ok:false,reason:`Énergie du cyberdeck insuffisante (${CONFIG.stopEnergy} requis).`};
    R.stop.set(q.id,nowMs()/1000+CONFIG.stopSeconds);q.targetX=q.x;q.targetZ=q.z;persist();
    return {ok:true,reason:`${b.name} en arrêt sécurisé ${CONFIG.stopSeconds} s (contre-jeu : ${b.counter}), puis ${b.fallback}.`};
  }
  function scare(q){const b=BEAST[q?.w79Beast];if(!b)return {ok:false};const cam=soma().camera,a=Math.atan2(q.x-cam.x,q.z-cam.z);
    q.targetX=q.x+Math.sin(a)*10;q.targetZ=q.z+Math.cos(a)*10;q.homeX=q.targetX;q.homeZ=q.targetZ;return {ok:true,reason:`${b.name} s’éloigne (${b.fallback}). La faune n’est pas un butin.`};}
  function show(title,lines,choices,card,speaker,tag){const f=root.showDialogue||g('showDialogue');if(typeof f!=='function')return false;
    setTimeout(()=>{try{f(title,lines,choices,speaker||null,tag||'bestiaire');decorate(card);}catch(e){err(e);}},0);return true;}
  function decorate(card){
    document.getElementById('v79-workshop-card')?.remove();if(!card)return;
    const host=document.getElementById('dialogueChoices');if(!host)return;
    const el=document.createElement('div');el.id='v79-workshop-card';
    el.innerHTML=`${img(card.img,card.name)}<div><b>${esc(card.name)}</b><br><small>${esc(card.sub||'')}</small></div>`;host.before(el);
  }
  function statLine(b){return `Intégrité ${b.integrity} · énergie ${b.energy} · vitesse ${b.speed} · dégâts ${b.damage} · secours : ${b.fallback}`;}
  function beastDialogue(q){
    const b=BEAST[q?.w79Beast];if(!b)return false;const enc=ENCOUNTER[b.id],seen=rec().observed.includes(b.id),fauna=!!enc.animal;
    const st=q.w79State==='panne'?'En panne (cycle de maintenance du jour) : immobile.':R.stop.has(q.id)?'Arrêt sécurisé en cours.':fauna?'Vaque à ses occupations.':'En service : ne vous considère pas comme une cible.';
    const lines=[`${b.nature} · habitat : ${b.habitat} · ${b.behaviour}.`,st,
      fauna?'Faune : jamais hostile ici, et pas un butin obligatoire.':'Machine civile : jamais hostile par défaut. Endommagée, elle fuit et demande assistance.',
      seen?statLine(b):'Non observé : scannez pour compléter la fiche du bestiaire.',`Intégrité actuelle ${Math.round(q.health)}/${q.maxHealth}.`];
    const again=()=>setTimeout(()=>beastDialogue(q),40);
    const choices=[];
    if(fauna)choices.push({label:'Observer',tone:'observation',close:false,action:()=>{const x=scan(q);say(x.reason,3);again();}},
      {label:`Effaroucher (contre-jeu : ${b.counter})`,tone:'faune',action:()=>{say(scare(q).reason,3);}});
    else{
      const oeil=equipped('bx-gabian-oeil');
      choices.push({label:oeil?'Scanner (Gabian Œil porté)':`Scanner (${CONFIG.scanEnergy} énergie cyberdeck)`,tone:'scan',close:false,action:()=>{const x=scan(q);say(x.reason,3);again();}});
      if(q.health<q.maxHealth||q.w79State==='panne')choices.push({label:'Réparer (1 pièce mécanique M)',tone:'technique',close:false,action:()=>{const x=repair(q);say(x.reason,4);again();}});
      choices.push({label:`Arrêt sécurisé (contre-jeu : ${b.counter} · ${CONFIG.stopEnergy} énergie)`,tone:'réseau',action:()=>{const x=safeStop(q);say(x.reason,4);}});
    }
    choices.push({label:'Laisser'});
    return show(b.name,lines,choices,{img:b.art,name:`${b.id} · ${b.name}`,sub:`${b.nature} · contre-jeu : ${b.counter}`},`${b.id} · ${b.habitat}`,fauna?'FAUNE':'MACHINE CIVILE');
  }

  // ---- garage interactable ----
  function syncGarage(){
    const z=soma()?.zone;if(!z?.interactables)return;
    const want=z.type==='garage';const id='workshop79-garage-'+z.id;
    if(!want){if(R.points.length){z.interactables=z.interactables.filter(o=>o.type!=='workshop79Bench');R.points=[];}return;}
    if(z.interactables.some(o=>o.id===id))return;
    const t=z.interactables.find(o=>o.type==='v45FleetTerminal')||z.spawn||{x:0,z:0};
    let p=null;for(let d=2;d<=10&&!p;d+=1)for(let k=0;k<12;k++){const a=k/12*Math.PI*2,x=t.x+Math.sin(a)*d,zz=t.z+Math.cos(a)*d;if(free(z,x,zz)){p={x,z:zz};break;}}
    if(!p)return;const o={id,type:'workshop79Bench',x:p.x,z:p.z,label:'Établi de garage — Atelier de la bible'};z.interactables.push(o);R.points=[o];
  }

  // ---- panneau Atelier ----
  let panel=null;
  function compBar(){const c=counts();return COMPONENTS.map(k=>`<span class="ws-comp" title="${esc(k.name)}"><b>${k.key}</b> ${c[k.key]}</span>`).join('');}
  function render(){
    if(!panel||panel.hidden)return;
    const x=rec(),inst=here(),job=x.job;
    const pv=R.preview?.kind==='recipe'?preview(R.preview.id):R.preview?.kind==='dismantle'?dismantlePreview(R.preview.id):null;
    const items=Object.entries(g('v29State')?.()?.items||{}).filter(([id])=>!COMPONENTS.some(c=>c.id===id));
    let html=`<h2>Atelier</h2><p class="v79-ws-note">Recettes déterministes de la bible (R01–R24) : aperçu, confirmation, temps de fabrication hors mission, annulation atomique (composants rendus). Composants : ${COMPONENTS.map(c=>`${c.key} = ${esc(c.name)}`).join(' · ')} (inventaire physique v29).</p>
<div class="ws-bar">${compBar()}<span class="ws-here">Ici : ${esc(placeName())} · installations : ${inst.length?inst.map(k=>esc(INSTALLATIONS[k].label)).join(', '):'aucune'}</span></div>`;
    if(job){const r=RECIPE[job.recipe];html+=`<section class="ws-job"><b>En cours : ${esc(r.name)}</b> — ${Math.floor(job.done)}/${job.need} s · réservé : ${esc(costText(job.reserved))}. Le temps avance en jeu, sur place ; quitter la zone ou un engagement annule et rend les composants.
<button type="button" data-ws-cancel>Annuler la fabrication</button></section>`;}
    if(pv){
      if(R.preview.kind==='recipe'){const r=pv.recipe;html+=`<section class="ws-preview" data-preview="${r.id}"><h3>Aperçu · ${r.id} ${esc(r.name)}</h3>
<p>Produit : <b>${esc(r.as)}</b>${pv.product.ok?` → ${esc(pv.product.label)}`:''}</p><p>Coût : ${esc(costText(r.cost))} (vous avez ${esc(costText(pv.have))}) · durée ${pv.time} s · installation : ${esc(pv.installation)}</p>
<p class="${pv.ok?'ok':'no'}">${pv.ok?'Prêt : la confirmation réserve les composants.':esc(pv.reason)}</p>
<button type="button" data-ws-confirm="${r.id}" ${pv.ok?'':'disabled'}>Confirmer la fabrication</button> <button type="button" data-ws-back>Retour</button></section>`;}
      else{html+=`<section class="ws-preview" data-preview="${esc(R.preview.id)}"><h3>Aperçu · démontage</h3><p class="${pv.ok?'ok':'no'}">${esc(pv.ok?pv.text:pv.reason)}</p>
<button type="button" data-ws-dismantle-confirm="${esc(R.preview.id)}" ${pv.ok?'':'disabled'}>Confirmer le démontage</button> <button type="button" data-ws-back>Retour</button></section>`;}
    }
    html+=`<h3>Recettes</h3><div class="ws-grid">${RECIPES.map(r=>{const okHere=inst.includes(r.inst);return `<article class="${okHere?'here':''}"><div><b>${r.id} · ${esc(r.name)}</b><small>${esc(INSTALLATIONS[r.inst].label)} · ${esc(costText(r.cost))} · ${duration(r)} s${x.crafted[r.id]?` · fabriqué ×${x.crafted[r.id]}`:''}</small><p>${esc(r.as)}</p></div><button type="button" data-ws-preview="${r.id}">Aperçu</button></article>`;}).join('')}</div>
<h3>Démontage</h3><p class="v79-ws-note">Un objet non narratif rend la moitié de son rendement natif (arrondie au supérieur) en composants de sa catégorie. Objets de valeur, mémoriels et données exclus. Le démontage natif de l’établi v29 reste disponible.</p>
<div class="ws-grid">${items.map(([id,n])=>{const it=g('V29_ITEMS')[id],y=dismantleYield(it);return `<article><div><b>${esc(it?.name||id)} ×${n}</b><small>${y?`→ ${y.qty} ${y.type}`:'non démontable ici'}</small></div><button type="button" data-ws-dismantle="${esc(id)}" ${y?'':'disabled'}>Aperçu</button></article>`;}).join('')||'<p>Sac vide.</p>'}</div>`;
    panel.querySelector('.ws-body').innerHTML=html;
    for(const b of panel.querySelectorAll('[data-ws-preview]'))b.onclick=()=>{R.preview={kind:'recipe',id:b.dataset.wsPreview};render();panel.querySelector('.ws-body').scrollTop=0;panel.scrollTop=0;};
    for(const b of panel.querySelectorAll('[data-ws-dismantle]'))b.onclick=()=>{R.preview={kind:'dismantle',id:b.dataset.wsDismantle};render();panel.scrollTop=0;};
    for(const b of panel.querySelectorAll('[data-ws-back]'))b.onclick=()=>{R.preview=null;render();};
    for(const b of panel.querySelectorAll('[data-ws-confirm]'))b.onclick=()=>{const q=start(b.dataset.wsConfirm);say(q.reason,3);if(q.ok)R.preview=null;render();};
    for(const b of panel.querySelectorAll('[data-ws-dismantle-confirm]'))b.onclick=()=>{const q=dismantle(b.dataset.wsDismantleConfirm);say(q.reason,3);R.preview=null;render();};
    panel.querySelector('[data-ws-cancel]')?.addEventListener('click',()=>cancel());
  }
  function open(){
    if(!document.body)return false;
    if(!panel){panel=document.createElement('div');panel.id='v79-workshop';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Atelier');
      panel.innerHTML='<div class="ws-body"></div><button class="close" type="button">Fermer</button>';panel.querySelector('.close').onclick=close;document.body.appendChild(panel);}
    panel.hidden=false;render();return true;
  }
  function close(){if(panel)panel.hidden=true;R.preview=null;}
  function openFromWorld(){try{g('closeModals')?.();g('openModal')?.('pause');}catch(e){err(e);}open();}

  // ---- HUD, pause, établi natif ----
  let hudEl=null;
  function hud(){
    const title=document.getElementById('zoneTitle');
    if(!hudEl&&title){hudEl=document.createElement('div');hudEl.id='v79-workshop-job';hudEl.setAttribute('role','status');hudEl.hidden=true;title.before(hudEl);}
    if(!hudEl)return;const job=rec().job;
    const text=job?`Atelier : ${RECIPE[job.recipe].name} ${Math.floor(job.done)}/${job.need} s · restez sur place`:'';
    hudEl.hidden=!text;if(hudEl.textContent!==text)hudEl.textContent=text;
    if(document.getElementById('dialogueTitle')?.offsetParent===null)document.getElementById('v79-workshop-card')?.remove();
  }
  function pauseButton(){
    const actions=document.querySelector('#pause .actions');if(!actions)return;
    if(!document.getElementById('workshop79Button')){const b=document.createElement('button');b.id='workshop79Button';b.type='button';b.textContent='Atelier';
      b.dataset.v66Category='body';b.onclick=()=>open();actions.appendChild(b);}
    const pause=document.getElementById('pause');
    if(pause&&!R.installed.pauseObserver){R.installed.pauseObserver=true;
      new MutationObserver(()=>{if(!pause.classList.contains('open'))close();}).observe(pause,{attributes:true,attributeFilter:['class']});}
  }
  function installGlobal(name,make){
    const base=g(name);if(typeof base!=='function'||base.workshop79)return false;
    const w=make(base);w.workshop79=true;root.__workshop79wrap=w;try{(0,eval)(`${name}=globalThis.__workshop79wrap`);}finally{delete root.__workshop79wrap;}
    return g(name)!==base;
  }
  function wrapRender(){
    if(R.installed.workbench)return;
    R.installed.workbench=installGlobal('v29RenderWorkbench',base=>function(...a){const r=base.apply(this,a);
      try{const host=document.getElementById('workbench29Body');if(host&&!host.querySelector('.v79-ws-link')){const d=document.createElement('section');d.className='v79-ws-link';
        d.innerHTML=`<h3>Atelier de la bible</h3><p>24 recettes R01–R24 (composants M/E/B/C), démontage annoncé. Installations ici : ${esc(here().map(k=>INSTALLATIONS[k].label).join(', ')||'aucune')}.</p><button type="button">Ouvrir l’atelier</button>`;
        d.querySelector('button').onclick=openFromWorld;host.appendChild(d);}}catch(e){err(e);}return r;});
  }

  // ---- Codex ----
  function codexWorkshop(){
    const x=rec();
    return `<h3>Atelier</h3><p>Fabrication de la bible (lot 07) branchée sur les systèmes du jeu : recettes déterministes, aperçu puis confirmation, composants réservés pendant ${duration(RECIPES[0])}–${Math.max(...RECIPES.map(duration))} s de fabrication hors mission (pas de conduite, d’alerte ni d’hostile proche), annulation atomique. Aucun objet narratif n’est consommé ; un objet unique (équipement, module, puce) déjà possédé n’est jamais refabriqué. Menu Pause › Atelier, ou l’établi natif.</p>
<h4>Composants</h4><ul class="ws-list">${COMPONENTS.map(c=>`<li><img class="ws-ico" alt="" src="${ART}${c.art}.webp" onerror="this.remove()"><b>${c.key} · ${esc(c.name)}</b> — ${esc(c.description)} Objet v29 « ${c.id} ».</li>`).join('')}</ul>
<p>Sources : démontage annoncé (moitié du rendement natif, arrondie au supérieur, selon la catégorie : mécanique/métal/blindage/arme/maritime/industriel → M ; neural/optique/cyber/corporatif → E ; médical/textile/science/survie → B ; énergie → C) ; réparation d’une machine du bestiaire en panne (1 composant par machine et par jour de jeu).</p>
<h4>Installations</h4><ul>${Object.entries(INSTALLATIONS).map(([k,v])=>`<li><b>${esc(v.label)}</b> — ${esc(v.places)}</li>`).join('')}</ul>
<h4>Recettes</h4><table class="ws-table"><tr><th>ID</th><th>Produit</th><th>Coût</th><th>Installation</th><th>Durée</th><th>Représenté en jeu par</th><th>Fabriqué</th></tr>${RECIPES.map(r=>`<tr><td><img class="ws-ico" alt="" src="${ART}${r.art}.webp" onerror="this.remove()">${r.id}</td><td>${esc(r.name)}</td><td>${esc(costText(r.cost))}</td><td>${esc(INSTALLATIONS[r.inst].label)}</td><td>${duration(r)} s</td><td>${esc(r.as)}</td><td>${x.crafted[r.id]||0}</td></tr>`).join('')}</table>
<p class="note">Hypothèses du jeu : durée = 10 s + 3 s par unité au-delà de la première ; coûts de la bible inchangés, non calibrés sur les revenus. Non construits : modifier/personnaliser un module hors liseré de véhicule, stocks versionnés par recette, coffre de véhicule.</p>`;
  }
  function codexBestiary(){
    const seen=new Set(rec().observed);
    return `<h3>Bestiaire</h3><p>Vingt entités de la bible (lot 03, stats du lot 07). Les machines civiles ne sont jamais hostiles par défaut : endommagées, elles fuient et demandent assistance ; la faune n’est pas un butin. ${ENCOUNTERS.length} entités sont rencontrées dans le monde (silhouette native de robot de maintenance, goéland ou rat : aucun nouveau modèle) ; les autres sont des fiches. Observées : ${seen.size}/${BEASTS.length}.</p>
<ul class="ws-list">${BEASTS.map(b=>{const e=ENCOUNTER[b.id];return `<li id="ws-${b.slug}">${img(b.art,b.name)}<div><b>${b.id} · ${esc(b.name)}</b> <small>${esc(b.nature)} · ${esc(b.habitat)} · ${esc(b.behaviour)} · contre-jeu : ${esc(b.counter)}</small> ${seen.has(b.id)?'<span class="ws-seen">observé</span>':'<span class="ws-unseen">non observé</span>'}<br>
<small>Bible : ${esc(statLine(b))}</small><br><small>${e?`Rencontre en jeu : ${esc(e.where)}${e.animal?' · faune : observer, effaroucher':' · scanner, réparer (si en panne), arrêt sécurisé'}`:WORLD.has(b.id)?`Rencontre en jeu : ${esc(WORLD.get(b.id))} · scanner`:`Fiche seule : ${esc(CODEX_ONLY[b.id])}`}</small></div></li>`;}).join('')}</ul>
<p class="note">Conversions : intégrité = points de vie de l’entité ; dégâts, énergie et vitesse de la bible restent des informations (vitesse et déplacement natifs des robots de maintenance et des animaux). Une machine sur trois est en panne chaque jour de jeu (cycle de maintenance) ; une entité neutralisée ne réapparaît pas avant le jour suivant. Scan : Gabian Œil porté (arsenal) ou ${CONFIG.scanEnergy} d’énergie du cyberdeck.</p>`;
  }
  function canonSection(){
    return {id:'atelier-bestiaire',title:'Atelier et bestiaire',source:'PRODUCTION_DATA_SPEC.md, EQUIPMENT_BIBLE.md § Atelier, BESTIARY_BIBLE.md',
      lead:'Fabrication et entités de la bible partagée, sur les propriétaires natifs (v29, v28, v27, v30, v45).',
      entries:[
        {title:'Atelier',status:'jeu',text:'24 recettes, 4 composants dans l’inventaire v29, 6 installations sur les établis, garages et cliniques existants ; aperçu, confirmation, temps, annulation atomique, démontage annoncé.'},
        {title:'Bestiaire en monde',status:'jeu',text:`${ENCOUNTERS.length} entités rencontrées (Vieux-Port, Canebière, Euroméditerranée, Clinique des Craies, cyberespace) : jamais hostiles par défaut, scan, réparation, arrêt sécurisé.`},
        {title:'Bestiaire aquatique et armé',status:'jeu',text:'Cerbère et Sentinelle gardent un siège et le palais de justice ; raie, anguille, méduse et poulpe se scannent depuis les quais (extension monde). Moule, gardien de coque et éclaireur restent des fiches du Codex.'}]};
  }
  function registerAll(){
    const C=root.__SOMA_CODEX79__,BI=root.__SOMA_BIBLE79__,I=R.installed;
    if(C?.registerPage&&!I.codex)try{
      C.registerPage({id:'bestiaire',label:'Bestiaire',small:'20 entités de la bible',render:codexBestiary});
      C.registerPage({id:'atelier',label:'Atelier',small:'24 recettes R01–R24',render:codexWorkshop});I.codex=true;}catch(e){err(e);}
    if(BI?.addCanonSection&&!I.canon)try{BI.addCanonSection(canonSection());I.canon=true;}catch(e){err(e);}
  }

  /* Synchronous: components join the v29 inventory owner before the v37 load validates player29.items. */
  function installItems(){
    const D=g('V29_DATA'),I=g('V29_ITEMS'),IDS=g('V29_ITEM_IDS');if(!D?.items||!I||!(IDS instanceof Set))return false;
    for(const c of COMPONENTS){if(!I[c.id]){const it={...c.v29,yield:{...c.v29.yield},v79Workshop:true};D.items.push(it);I[c.id]=it;}IDS.add(c.id);}
    return COMPONENTS.every(c=>I[c.id]&&IDS.has(c.id));
  }
  function install(){
    const I=R.installed;I.items=installItems();
    I.robot=installGlobal('robotDialogue',base=>function(r,...rest){if(r?.w79Beast){try{beastDialogue(r);}catch(e){err(e);}return;}return base.call(this,r,...rest);});
    I.interact=installGlobal('interact',base=>function(...a){try{const s=S();const n=!s?.driving&&g('nearest')?.();
      if(n?.ref?.w79Beast){beastDialogue(n.ref);return;}if(n?.ref?.type==='workshop79Bench'){openFromWorld();return;}}catch(e){err(e);}return base.apply(this,a);});
    I.nearest=installGlobal('nearest',base=>function(...a){const n=base.apply(this,a);try{if(n?.ref?.w79Beast){const b=BEAST[n.ref.w79Beast];n.label=`${ENCOUNTER[b.id].animal?'Observer':'Examiner'} — ${b.name}`;}}catch(e){err(e);}return n;});
    I.object=installGlobal('objectDialogue',base=>function(o,...rest){if(o?.type==='workshop79Bench'){openFromWorld();return;}return base.call(this,o,...rest);});
  }
  const CSS=`#v79-workshop-job{font:600 12px/1.35 system-ui,sans-serif;letter-spacing:.06em;margin-bottom:3px;padding:2px 8px;border-left:3px solid #59d9d2;background:linear-gradient(90deg,#0a1f22cc,#06121a99);color:#dffaf6}
#v79-workshop-job[hidden],#v79-workshop[hidden]{display:none}.v79-ws-missing{visibility:hidden}
#v79-workshop{position:fixed;inset:0;z-index:9000;background:#060d12f2;color:#d8e4e6;overflow:auto;font:14px/1.45 system-ui,sans-serif}
#v79-workshop .ws-body{max-width:1120px;margin:0 auto;padding:24px 32px}#v79-workshop h2{color:#59d9d2;letter-spacing:.1em}#v79-workshop h3{color:#e7ba74}
#v79-workshop .close{position:fixed;top:14px;right:18px;background:#12232b;color:inherit;border:1px solid #2a4a52;padding:6px 14px;cursor:pointer}
.ws-bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0}.ws-comp{border:1px solid #59d9d2;padding:2px 10px;background:#0b1c24}.ws-comp b{color:#59d9d2}.ws-here{color:#b9cfd2;font-size:12px}
.ws-job,.ws-preview{border-left:3px solid #df5ca4;background:#0b1c24;padding:8px 12px;margin:10px 0}.ws-preview .ok{color:#9fd88a}.ws-preview .no{color:#ff8b6b}
.ws-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
.ws-grid article{display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center;border:1px solid #2a4a52;padding:8px;background:#0b1c24}
.ws-grid article.here{border-color:#59d9d2}.ws-grid img{width:56px;height:56px;object-fit:cover}.ws-grid small{display:block;color:#8aa3a8}.ws-grid p{margin:2px 0;font-size:12px;color:#b9cfd2}
#v79-workshop button{background:#12232b;color:#d8e4e6;border:1px solid #59d9d2;padding:3px 10px;cursor:pointer}#v79-workshop button[disabled]{opacity:.45;cursor:default}
.v79-ws-note{color:#8aa3a8;font-size:12px}
#v79-workshop-card{display:flex;gap:12px;align-items:center;margin:6px 0 10px;padding:8px;border-left:3px solid #59d9d2;background:#06121acc}
#v79-workshop-card img{width:120px;height:80px;object-fit:cover;border:1px solid #59d9d2}
#v79-codex .ws-list{list-style:none;padding-left:0}#v79-codex .ws-list li{display:flex;gap:12px;align-items:flex-start;margin:10px 0}
#v79-codex .ws-list img{width:120px;height:80px;object-fit:cover;flex:none}#v79-codex .ws-list small{color:#9fb6ba}
#v79-codex .ws-seen{color:#9fd88a;font-size:12px}#v79-codex .ws-unseen{color:#8aa3a8;font-size:12px}
#v79-codex .ws-table{border-collapse:collapse;font-size:12px}#v79-codex .ws-ico{width:40px;height:40px;object-fit:cover;vertical-align:middle;margin-right:6px;border-radius:4px}#v79-codex .ws-list{list-style:none;padding-left:0}#v79-codex .ws-list .ws-ico{width:56px;height:56px}#v79-codex .ws-table td,#v79-codex .ws-table th{border:1px solid #2a4a52;padding:2px 6px}`;
  function tick(){
    const s=S();if(!s)return;
    if(R.stateRef!==s){R.stateRef=s;R.last=nowMs();R.down.clear();R.stop.clear();R.flee.clear();R.lastHealth.clear();R.preview=null;}
    tickJob();syncBeasts();tickBeasts();syncGarage();
  }
  function setup(){
    if(!soma()?.state||!document.body){setTimeout(setup,150);return;}
    const style=document.createElement('style');style.id='soma-v79-workshop-style';style.textContent=CSS;document.head.appendChild(style);
    registerAll();pauseButton();wrapRender();R.last=nowMs();
    setInterval(()=>{try{tick();registerAll();pauseButton();wrapRender();hud();if(panel&&!panel.hidden&&rec().job)render();}catch(e){err(e);}},250);
  }
  const API={version:VERSION,FLAG,CONFIG,COMPONENTS,KEYS,RECIPES,INSTALLATIONS,BENCH_INSTALLATIONS,REAL_CLINICS,BEASTS,ENCOUNTERS,CODEX_ONLY,CATEGORY_TYPE,
    dismantleYield,installationsAt,duration,costText,canAfford,reserve,encountersFor,dailyState,fresh,normalize,observe,rewardOnce,hash,canonSection,
    record:()=>rec(),counts,here,preview,start,cancel,advance,dismantlePreview,dismantle,open,close,beastsHere,
    beast:(id)=>beastsHere().find(q=>q.w79Beast===id)||null,dialogue:beastDialogue,scan,repair,safeStop,registerWorldEncounter,observeWorld,worldEncounters:()=>Object.fromEntries(WORLD),
    snapshot:()=>({owner:'soma-v79-workshop',version:VERSION,newPersistenceDomain:false,recordOwner:`state.flags["${FLAG}"]`,
      componentOwner:'V29_DATA.items / state.player29.items',productOwners:'v28 consommables, v29 objets, v27 équipement/mods/puces, v30 usure, v45 flotte',
      installed:{...R.installed},job:rec().job,here:here(),beasts:beastsHere().map(q=>({id:q.w79Beast,uid:q.id,kind:q.kind,hostile:!!q.hostile,health:q.health,state:q.w79State})),errors:R.errors.slice()})};
  if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
  root.__SOMA_WORKSHOP79__=API;
  try{install();}catch(e){err(e);}
  setup();
})(typeof window!=='undefined'?window:globalThis);
