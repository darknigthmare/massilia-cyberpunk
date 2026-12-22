/* SOMA v79 world: Marseille réelle rendue lisible et habitée (décisions 13, 14, 16, 17, 21 des trente questions).
 * Tout ce qui suit est une proposition de jeu posée sur les cellules réelles ; rien n'est un relevé.
 *  - Balises d'objectif : colonnes lumineuses sans collision dessinées après la passe d'enseignes native (un seul
 *    tampon GL réutilisé, au plus CONFIG.beacon.max balises, cellule courante seulement). API générique
 *    __SOMA_WORLD79__.beacon.set/clear ; les points existants sont lus par les API publiques des opérations,
 *    des personnages, du Passage Hikari et des événements de l'arsenal.
 *  - Bandeau de secteur : indices économiques des opérations (lecture seule) et effet sur les prix.
 *  - Escouades corporatistes et gardes du bestiaire : entrées natives de zone.robots (sentinelle « security »),
 *    jamais « police » ni « dispatch » : elles ne comptent pas dans la réponse policière, n'arrêtent personne, et
 *    aucune n'apparaît tant que la chaleur policière native déploie ses propres unités. Hostilité = drapeau natif
 *    `hostile`, donc tir soumis à la perception v70–v72 (une réception radio seule ne tire pas).
 *  - Influence des factions par secteur : un enregistrement borné state.flags.world79, sauvé par le sérialiseur
 *    natif ; panneaux par billboards79 ; prix par le crochet v27 (plafond ±10 % partagé avec les indices).
 *  - Bestiaire aquatique : formes simples sans collision dans l'eau, scannées depuis le quai (atelier79).
 * Aucune clé de stockage, aucun domaine de sauvegarde. Parties pures exportées pour les tests. */
(function(root){
  'use strict';
  const VERSION='0.79.0';
  const FLAG='world79';
  /* Chaînes visibles du joueur (table unique : une traduction viendra ensuite). */
  const T=Object.freeze({
    hudBeacon:'Balise · {label} · {dist} m',
    bannerTitle:'SECTEUR · {name}',
    bannerDominant:'{faction} domine',
    bannerContested:'{faction} domine (secteur disputé à {home})',
    bannerIdx:'Tension {tension} · Confiance {confiance} · Contrôle {controle} · Accès {acces} · Disponibilité {disponibilite}',
    bannerPrice:'Prix des comptoirs : {shift}',
    bannerNoShop:'Pas de comptoir dans ce secteur',
    priceNormal:'normaux',
    shopLine:'Territoire {name} ({faction}) : prix {shift}',
    domChange:'Territoire · {name} : {faction} prend l’ascendant',
    beaconOps:'{id} · point d’intervention',beaconBrief:'{id} · briefing',beaconProof:'Mission personnelle',beaconQuest:'Passage Hikari',beaconEvent:'Événement',
    squadLabel:'Parler — escouade {name}',guardLabel:'Examiner — {name}',aquaLabel:'Scanner — {name} (dans l’eau)',
    squadTitle:'Escouade {name}',squadMood:'ESCOUADE',squadMoodHostile:'ESCOUADE · ENGAGEMENT',
    squadLine:'{chief} · rôle : {role} · liaison : {maker}.',
    squadGoal:'Objectif : {goal} Règle d’engagement : {roe}',
    squadMorale:'Moral : {morale} (contrôle du secteur {control}). Unités : {alive}/{total}.',
    squadFiction:'Proposition de jeu : unités de sécurité autonomes, opérateurs à distance. Non hostiles par défaut.',
    squadHostileProvoked:'L’escouade a été attaquée : elle applique ses règles d’engagement jusqu’à la fin du jour.',
    squadHostileWanted:'Vous êtes recherché (alerte {level}/5) : l’escouade ne discute pas. Régularisez votre dossier ou quittez le secteur.',
    squadSurrender:'Déposer les armes et payer l’amende ({fee} CR)',squadSurrenderOk:'Amende payée : l’escouade reprend sa patrouille.',
    squadProvoked:'Escouade {name} attaquée : elle devient hostile.',
    leave:'Laisser',noCredits:'Crédits insuffisants.',doneToday:'Déjà fait aujourd’hui (jour de jeu).',
    licAsk:'Présenter sa licence',licOk:'Licence en règle{relief}.',licRelief:' · signalement allégé (chaleur −{n})',
    licPass:'Laissez-passer d’escorte reconnu : contrôle sans suite.',licFail:'{reason} Contrôle défavorable : chaleur +{n}.',
    healAsk:'Se faire soigner ({fee} CR · intégrité +{n})',healOk:'Soins de l’escouade médicale : intégrité +{n} (−{fee} CR).',healFull:'Aucun soin nécessaire.',
    diagAsk:'Diagnostic réseau ({fee} CR · charge +{n})',diagOk:'Diagnostic : charge du cyberdeck +{n} (−{fee} CR). {event}',diagFull:'Cyberdeck déjà chargé. {event}',
    diagEvent:'Événement en cours ou annoncé : {name}.',diagNoEvent:'Aucun événement annoncé dans le secteur.',
    restAsk:'Se mettre à l’abri au poste de sauvetage (tension −{n})',restOk:'Poste de sauvetage : tension −{n}.',
    passAsk:'Demander un laissez-passer d’escorte ({fee} CR, jour de jeu)',passOk:'Laissez-passer d’escorte valable aujourd’hui : contrôles de licence et sommations des gardes sans suite.',passHave:'Laissez-passer déjà valable aujourd’hui.',
    regAsk:'Régulariser son dossier ({fee} CR)',regOk:'Dossier régularisé auprès de l’escouade d’intervention.',regNone:'Aucun dossier à régulariser.',regHigh:'Alerte trop élevée : l’escouade ne peut pas régulariser.',
    guardTitle:'{name}',guardMood:'GARDE',guardMoodHostile:'GARDE · ENGAGEMENT',
    guardLine:'{nature} · {behaviour} · poste : {post} (fiction).',
    guardRule:'Défensif : il n’engage qu’en cas d’intrusion après sommation, ou d’attaque. Contre-jeu : {counter} ; secours : {fallback}.',
    guardSeen:'Fiche complétée : intégrité {integrity} · énergie {energy} · dégâts {damage}.',guardUnseen:'Non observé : scannez pour compléter la fiche du bestiaire.',
    guardSummons:'{name} : périmètre gardé. Présentez-vous ou reculez ({s} s).',
    guardTrespass:'{name} : intrusion constatée. Le garde engage.',guardAttacked:'{name} attaqué : il engage.',guardCalm:'{name} : repli, retour au poste.',
    guardIdentify:'Présenter son identité',guardIdentOk:'Identité relevée : accès au périmètre pour la journée.',guardIdentWanted:'Signalement au registre : identité refusée. Reculez.',
    guardHostile:'Le garde est en engagement. Reculez hors de sa vue ; il se replie quand vous quittez le périmètre.',
    scan:'Scanner',scanDone:'Fiche déjà complétée.',aquaTitle:'{name}',aquaMood:'FAUNE CYBERORGANIQUE',aquaMoodDrone:'DRONE IMMERGÉ',
    aquaLine:'{nature} · {behaviour}. Dans l’eau, à {dist} m du quai : hors d’atteinte, sans collision.',
    aquaRule:'Défensif : {rule}',
    aquaSeen:'Fiche complétée : intégrité {integrity} · énergie {energy} · vitesse {speed}.',aquaUnseen:'Non observé : scannez depuis le quai pour compléter la fiche du bestiaire.',
    medusa:'Méduse relais : perturbation réseau à courte portée (charge du cyberdeck −{n}). Éloignez-vous du bord.',
    ruleB06:'observe et remonte en surface ; n’agit jamais sur le joueur.',ruleB13:'territoriale : elle s’écarte quand on approche du bord.',
    ruleB14:'perturbe le réseau à moins de {r} m seulement (charge du cyberdeck), jamais au-delà.',ruleB15:'colonie immobile : elle se referme et n’agit jamais.',ruleB18:'curieux : il s’approche du quai, puis se désengage.',
    codexLabel:'Territoires',codexSmall:'influence des factions par secteur',
    codexTitle:'Territoires · influence des factions',
    codexLead:'Proposition de jeu. Chaque cellule réelle est rattachée au secteur de la bible dont le lieu documenté est le plus proche. Dans chaque secteur, la faction dominante dépend des indices économiques des opérations, de vos réputations et de son ancrage ; elle évolue d’au plus {step} points par jour de jeu ou par opération close. Elle choisit les affiches et publicités des panneaux fictifs du secteur et modifie légèrement les prix des comptoirs.',
    codexCols:['Secteur','Faction dominante','Influences','Cellules','Prix des comptoirs','Escouades'],
    codexHome:'ancrage : {home}',codexPrice:'Prix : quand une autre faction que celle d’ancrage domine, ±{p} % selon votre réputation auprès d’elle ; le total avec les indices économiques reste dans ±{cap} %.',
    codexSquadsTitle:'Escouades corporatistes en patrouille',
    codexSquadsLead:'Présence et effectif suivent l’indice de contrôle du secteur (un jour donné, une cellule a une escouade avec une probabilité égale au contrôle ; trois unités à partir de {high}). Elles ne sont jamais des unités de police : aucune n’apparaît tant que la police native est déployée, et aucune n’arrête le joueur. Hostiles seulement si on les attaque ou si vous êtes recherché (alerte ≥ {wanted}).',
    codexSquadCols:['Escouade','Chef','Rôle','Interaction réelle','Règle d’engagement'],
    codexGuardsTitle:'Gardes et bestiaire aquatique',
    codexGuardsLead:'Cerbère Euromed garde le Siège de SÔMA Concessions ; Sentinelle If garde la Chambre Civique des Recours (palais de justice). Sommation, puis engagement en cas d’intrusion ou d’attaque seulement. Raie réseau, Anguille synaptique, Méduse relais et Poulpe interface nagent dans le Vieux-Port, une colonie de Moules mémoire tient sous le quai : on les scanne depuis un poste d’observation du quai.',
    presenceNone:'aucune (contrôle bas)',presence:'{p} % des cellules · {n} unité(s)',
    morale:['bas','ferme','élevé'],
    canonTitle:'Monde vivant : balises, territoires, escouades, gardes',
    canonLead:'Décisions 13, 14, 16, 17 et 21 : la ville réelle montre ses objectifs, ses secteurs et ses forces.'
  });
  const fmt=(s,o)=>String(s).replace(/\{(\w+)\}/g,(m,k)=>o&&o[k]!==undefined&&o[k]!==null?String(o[k]):'');
  const CONFIG=Object.freeze({
    beacon:Object.freeze({max:6,height:70,width:1.5,far:400}),
    banner:Object.freeze({seconds:8}),
    influence:Object.freeze({step:8,margin:4,maxDaySteps:3,maxClosed:40,repWeight:3,repClamp:10,price:.03,occupation:.01,cap:.10}),
    squads:Object.freeze({maxUnits:6,wantedLevel:2,speed:.9,sight:25,high:65,mid:40,fine:40,heal:30,healFee:25,diagFee:10,diagEnergy:15,
      passFee:20,licenceHeat:3,licenceRelief:6,rest:6,regulFee:30,health:90}),
    guards:Object.freeze({perimeter:7,summons:10,sight:25,calm:45}),
    aqua:Object.freeze({landMin:4,landMax:12,medusaRange:13,medusaDrain:6,medusaCooldown:60})});
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const finite=v=>typeof v==='number'&&Number.isFinite(v);
  const copy=v=>JSON.parse(JSON.stringify(v));
  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  function rngFrom(seed){let a=seed>>>0||1;return ()=>{a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);return ((a^a>>>14)>>>0)/4294967296;};}

  /* ---------------- secteurs : cellule réelle -> secteur de la bible le plus proche ---------------- */
  const FACTIONS=Object.freeze({
    station:{name:'Cellule NULL',affiche:'affiche-cellule-null'},port:{name:'Phocée Libre',affiche:'affiche-phocee-libre'},
    corniche:{name:'Directoire Euromed',affiche:'affiche-directoire-euromed'},velours:{name:'Réseau Velours',affiche:'affiche-reseau-velours'},
    forge:{name:'Chirurgiens de Craie',affiche:'affiche-chirurgiens-de-craie'},calanques:{name:'Chœur du Mistral',affiche:'affiche-choeur-du-mistral'},
    if:{name:'Maison d’If',affiche:'affiche-maison-dif'},couronne:{name:'SÔMA Concessions',affiche:'affiche-soma-concessions'},
    kosa:{name:'KŌSA',affiche:null}});
  const FACTION_IDS=Object.freeze(Object.keys(FACTIONS));
  // home : faction d'ancrage ; anchors : cellules où la bible (opérations, lieux) documente le secteur.
  const SECTORS=Object.freeze({
    station:{name:'Station Zéro',home:'station',vendors:true,anchors:['V52-MC-14','V52-MC-E04-N05']},
    port:{name:'Vieux-Port Vertical',home:'port',vendors:false,anchors:['V52-MC-42','V52-MC-52','V52-MC-41','V52-MC-W03-S00','V52-MC-W03-S03']},
    corniche:{name:'Corniche Haute',home:'corniche',vendors:true,anchors:['V52-MC-W06-S03','V52-MC-W06-S05','V52-MC-W04-S02']},
    velours:{name:'Docks de Velours',home:'velours',vendors:true,anchors:['V52-MC-W03-N04','V52-MC-W04-N04','V52-MC-W04-N03']},
    forge:{name:'Aubagne Forge',home:'forge',vendors:true,anchors:['V52-MC-E06-N05','V52-MC-E06-S01']},
    calanques:{name:'Calanques Noires',home:'calanques',vendors:false,anchors:['V52-MC-W05-S06']},
    relais:{name:'Notre-Dame Relais',home:'calanques',vendors:true,anchors:['V52-MC-W02-S06','V52-MC-W02-S05','V52-MC-W01-S05']},
    if:{name:'Prison d’If',home:'if',vendors:false,anchors:['V52-MC-W01-S03']},
    couronne:{name:'Couronne Phocéenne',home:'couronne',vendors:true,anchors:['V52-MC-W03-N05','V52-MC-W03-N06','V52-MC-W01-N06']}});
  const SECTOR_IDS=Object.freeze(Object.keys(SECTORS));
  const IDX=Object.freeze(['disponibilite','tension','acces','confiance','controle']);
  function parseCell(id){
    let m=/^V52-MC-([1-5])([1-5])$/.exec(String(id));if(m)return {gx:+m[2]-3,gy:+m[1]-3};
    m=/^V52-MC-([WE])(\d\d)-([NS])(\d\d)$/.exec(String(id));if(!m)return null;
    return {gx:(m[1]==='W'?-1:1)*+m[2],gy:(m[3]==='N'?-1:1)*+m[4]};
  }
  const ANCHORS=Object.freeze(SECTOR_IDS.flatMap(s=>SECTORS[s].anchors.map(c=>Object.freeze({sector:s,cell:c,...parseCell(c)}))));
  function sectorOfCell(id){
    const p=parseCell(id);if(!p)return null;let best=null,bd=Infinity;
    for(const a of ANCHORS){const d=Math.hypot(a.gx-p.gx,a.gy-p.gy);if(d<bd){bd=d;best=a.sector;}}
    return best;
  }
  function cellsOfSector(sector,cells){return (cells||[]).filter(c=>sectorOfCell(c)===sector);}

  /* ---------------- influence des factions (décision 17) ---------------- */
  const BASE=Object.freeze({home:55,couronne:25,station:20,port:15,kosa:4,other:8});
  function baseInfluence(sector,f){const h=SECTORS[sector]?.home;return f===h?BASE.home:BASE[f]??BASE.other;}
  function fresh(){return {v:1,inf:{},dom:{},day:0,closed:[],pass:0,svc:{}};}
  function normalize(raw){
    const out=fresh();if(!raw||typeof raw!=='object')return out;
    for(const s of SECTOR_IDS){const r=raw.inf?.[s];if(r&&typeof r==='object'){const row={};
      for(const f of FACTION_IDS){const v=r[f];if(finite(v)&&Math.round(v)!==baseInfluence(s,f))row[f]=clamp(Math.round(v),0,100);}
      if(Object.keys(row).length)out.inf[s]=row;}
      const d=raw.dom?.[s];if(FACTIONS[d]&&d!==SECTORS[s].home)out.dom[s]=d;}
    if(Number.isInteger(raw.day)&&raw.day>=0&&raw.day<1e6)out.day=raw.day;
    if(Array.isArray(raw.closed))out.closed=[...new Set(raw.closed.filter(k=>typeof k==='string'&&/^O\d\d$/.test(k)))].slice(-CONFIG.influence.maxClosed);
    if(Number.isInteger(raw.pass)&&raw.pass>=0&&raw.pass<1e6)out.pass=raw.pass;
    for(const q of SQUAD_IDS){const d=raw.svc?.[q];if(Number.isInteger(d)&&d>0&&d<1e6)out.svc[q]=d;}
    return out;
  }
  function influenceOf(rec,sector,f){const v=rec?.inf?.[sector]?.[f];return finite(v)?v:baseInfluence(sector,f);}
  function dominantOf(rec,sector){const d=rec?.dom?.[sector];return FACTIONS[d]?d:SECTORS[sector]?.home||null;}
  // ctx : {idx(sector,key)->10..90, rep(faction)->réputation}
  function targetInfluence(sector,f,ctx){
    const S=SECTORS[sector];if(!S||!FACTIONS[f])return 0;
    const i=k=>{const v=ctx?.idx?.(sector,k);return (finite(v)?v:50)-50;},c=i('controle'),t=i('tension'),a=i('acces'),k=i('confiance'),d=i('disponibilite');
    let v=f===S.home?BASE.home+.5*c+.2*k:f==='couronne'?BASE.couronne+.4*c+.3*t:f==='station'?BASE.station-.4*c+.3*a:
      f==='port'?BASE.port+.4*k+.2*d:baseInfluence(sector,f);
    const rep=Number(ctx?.rep?.(f))||0;v+=CONFIG.influence.repWeight*clamp(rep,-CONFIG.influence.repClamp,CONFIG.influence.repClamp);
    return clamp(Math.round(v),0,100);
  }
  // Un pas borné : chaque influence se rapproche de sa cible d'au plus `step` ; la dominance change avec une marge.
  function stepInfluence(rec,ctx){
    const r=normalize(rec),changes=[],K=CONFIG.influence;
    for(const s of SECTOR_IDS){
      const row={};
      for(const f of FACTION_IDS){const cur=influenceOf(r,s,f),tg=targetInfluence(s,f,ctx);row[f]=cur+clamp(tg-cur,-K.step,K.step);}
      r.inf[s]=row;
      const cur=dominantOf(r,s);let best=cur;for(const f of FACTION_IDS)if(row[f]>row[best])best=f;
      if(best!==cur&&row[best]>=row[cur]+K.margin){if(best===SECTORS[s].home)delete r.dom[s];else r.dom[s]=best;changes.push({sector:s,from:cur,to:best});}
    }
    return {rec:normalize(r),changes};
  }
  // Déclencheurs : changement de jour de jeu (au plus maxDaySteps pas rattrapés) et clôture d'opération (un pas chacune).
  function advance(rec,ev,ctx){
    let r=normalize(rec),steps=0;const changes=[],K=CONFIG.influence,day=Number.isInteger(ev?.day)&&ev.day>0?ev.day:0;
    if(day&&r.day===0)r.day=day;
    else if(day>r.day){steps+=Math.min(K.maxDaySteps,day-r.day);r.day=day;}
    else if(day&&day<r.day)r.day=day; // another continuity: no retroactive step
    const newly=[...new Set((ev?.closed||[]).filter(k=>typeof k==='string'&&/^O\d\d$/.test(k)&&!r.closed.includes(k)))];
    if(newly.length){steps+=Math.min(K.maxDaySteps,newly.length);r.closed=[...r.closed,...newly].slice(-K.maxClosed);}
    for(let i=0;i<steps;i++){const x=stepInfluence(r,ctx);r=x.rec;changes.push(...x.changes);}
    return {rec:r,steps,changes,closed:newly};
  }
  // Petit modificateur de prix quand une faction autre que celle d'ancrage domine.
  function influenceShift(sector,dominant,rep){
    const S=SECTORS[sector];if(!S||!FACTIONS[dominant]||dominant===S.home)return 0;
    const K=CONFIG.influence,v=Number(rep)||0;return v>=2?-K.price:v<=-2?K.price:K.occupation;
  }
  // Facteur réellement appliqué par ce crochet : (indices × territoire) reste dans ±cap.
  function combinedFactor(opsFactor,shift){
    const o=finite(opsFactor)&&opsFactor>0?opsFactor:1,K=CONFIG.influence;
    return clamp(o*(1+(Number(shift)||0)),1-K.cap,1+K.cap)/o;
  }
  function shiftText(k){const p=Math.round(Math.abs(k-1)*100);return p===0?T.priceNormal:`${k>1?'+':'−'}${p} %`;}
  // Images du lot d'une faction pour une cellule : l'affiche puis au plus 4 publicités (stable par cellule).
  function factionImages(faction,cell,table){
    const F=FACTIONS[faction];if(!F?.affiche||!table)return [];
    const pubs=Object.keys(table).filter(im=>/^pub-/.test(im)&&table[im]===F.name).sort((a,b)=>hash(cell+':'+a)-hash(cell+':'+b));
    return [F.affiche,...pubs.slice(0,4)];
  }
  function factionPool(faction,table){
    const F=FACTIONS[faction];if(!F?.affiche||!table)return [];
    return [F.affiche,...Object.keys(table).filter(im=>/^pub-/.test(im)&&table[im]===F.name).sort()];
  }

  /* ---------------- bandeau de secteur (décision 14) ---------------- */
  function bannerModel(sector,indices,opsFactor,rec,rep){
    const S=SECTORS[sector];if(!S)return null;
    const dom=dominantOf(rec,sector),shift=influenceShift(sector,dom,rep),k=(finite(opsFactor)?opsFactor:1)*combinedFactor(opsFactor,shift);
    const v=Object.fromEntries(IDX.map(i=>[i,finite(indices?.[i])?indices[i]:50]));
    return {sector,title:fmt(T.bannerTitle,{name:S.name}),
      dominant:fmt(dom===S.home?T.bannerDominant:T.bannerContested,{faction:FACTIONS[dom].name,home:FACTIONS[S.home].name}),
      indices:fmt(T.bannerIdx,v),price:S.vendors?fmt(T.bannerPrice,{shift:shiftText(k)}):T.bannerNoShop,factor:k,faction:dom};
  }

  /* ---------------- escouades corporatistes (décision 16) ---------------- */
  const SQUADS=Object.freeze([
    ['patrouille','Patrouille','contrôle','Euromed Défense','Présence visible, vérification des licences.','Cheffe Inès Barral','contrôle de licence','vérifier, consigner, ne jamais poursuivre.'],
    ['intervention','Intervention','protection','Euromed Défense','Protéger un site ou une personne désignée.','Chef Octave Lemaire','régularisation d’un dossier d’alerte 1','tenir le site ; riposte seulement si l’unité est attaquée.'],
    ['reseau','Réseau','diagnostic','Sodium Énergie','Diagnostiquer une panne ou une intrusion.','Cheffe Noor Aït-Salem','diagnostic du cyberdeck (charge)','diagnostiquer ; aucune saisie de matériel.'],
    ['medicale','Médicale','secours','Craie Atelier','Stabiliser et évacuer des blessés.','Dr Basile Ferrero','soins payants','soigner quiconque le demande ; ne jamais engager en premier.'],
    ['amphibie','Amphibie','sauvetage','Nautile Systems','Sauvetage en mer et sur les quais immergés.','Cheffe Maïa Gontard','mise à l’abri (tension)','porter secours ; les quais d’abord.'],
    ['escorte','Escorte','transport','Azur Transit','Escorter un convoi ou une navette.','Chef Lucien Varese','laissez-passer du jour','protéger le convoi ; s’écarter plutôt que tirer.']
  ].map(([id,name,role,maker,goal,chief,service,roe])=>Object.freeze({id,name,role,maker,goal,chief,service,roe,art:'escouade-'+id,
    portrait:{patrouille:'portrait-ines-barral',intervention:'portrait-octave-lemaire',reseau:'portrait-noor-ait-salem',medicale:'portrait-basile-ferrero',
      amphibie:'portrait-maia-gontard',escorte:'portrait-lucien-varese'}[id]})));
  // Illustrations (interpreted pictures of fictional units): squad and leader in the dialogue and the Codex.
  const ART='art/illustrations/';
  const SQUAD_IDS=Object.freeze(SQUADS.map(q=>q.id));
  const SQUAD=Object.freeze(Object.fromEntries(SQUADS.map(q=>[q.id,q])));
  function squadStrength(control){const K=CONFIG.squads;return control>=K.high?3:control>=K.mid?2:1;}
  function squadPresence(control){return control<20?0:clamp(Math.round(control),20,90);}
  function moraleOf(control){return T.morale[control>=CONFIG.squads.high?2:control>=CONFIG.squads.mid?1:0];}
  // ctx : {cell, day, control, water, site} -> [{id, type, members, static}] ; au plus maxUnits unités.
  function squadPlan(ctx){
    const control=finite(ctx?.control)?ctx.control:50,cell=String(ctx?.cell||''),day=Number.isInteger(ctx?.day)?ctx.day:1;
    if(!parseCell(cell))return [];
    const h=hash(`world79:squad:${day}:${cell}`);if(h%100>=squadPresence(control))return [];
    const types=['patrouille','reseau','medicale','escorte'];if(ctx.water)types.push('amphibie');if(ctx.site||control>=CONFIG.squads.high)types.push('intervention');
    const n=control>=CONFIG.squads.high&&(h>>>8)%100<control-40?2:1,members=squadStrength(control),out=[];
    for(let i=0;i<n;i++){const type=types.splice((h>>>(12+i*4))%types.length,1)[0];
      if(out.reduce((a,q)=>a+q.members,0)+members>CONFIG.squads.maxUnits)break;
      out.push({id:`world79-sq-${cell}-${type}`,type,members,static:type==='intervention'||type==='medicale'});}
    return out;
  }
  /* Hostilité : attaquée (provoquée) ou joueur recherché. Jamais par défaut. */
  function squadHostile(provoked,policeLevel){return !!provoked||(Number(policeLevel)||0)>=CONFIG.squads.wantedLevel;}
  /* Aucune nouvelle unité tant que la police native déploie les siennes (alerte > 0). */
  function maySpawn(policeLevel){return !((Number(policeLevel)||0)>0);}

  /* ---------------- gardes et aquatiques du bestiaire (décision 21) ---------------- */
  const GUARDS=Object.freeze([
    {beast:'B03',cell:'V52-MC-W03-N06',landmark:'lm79-siege-soma',post:'Siège de SÔMA Concessions',where:'Siège de SÔMA Concessions (fiction · tour La Marseillaise) : garde défensif'},
    {beast:'B04',cell:'V52-MC-W01-S03',landmark:'lm79-chambre-recours',post:'Chambre Civique des Recours',where:'Chambre Civique des Recours (fiction · palais de justice) : contrôle d’accès défensif'}]);
  const AQUATICS=Object.freeze([
    {beast:'B06',kind:'ray',cells:['V52-MC-42'],where:'Vieux-Port, quai des Belges : dans l’eau, scan depuis le quai'},
    {beast:'B13',kind:'eel',cells:['V52-MC-52'],where:'Vieux-Port, Rive-Neuve : dans l’eau, scan depuis le quai'},
    {beast:'B14',kind:'jelly',cells:['V52-MC-41'],where:'Vieux-Port, quai de l’Hôtel de Ville : dans l’eau, scan depuis le quai'},
    {beast:'B18',kind:'octopus',cells:['V52-MC-51'],where:'Vieux-Port, quai de Rive-Neuve (place aux Huiles) : dans l’eau, scan depuis le quai'},
    {beast:'B15',kind:'mussels',cells:['V52-MC-41'],where:'Vieux-Port, quai de l’Hôtel de Ville : colonie fixée sous le quai, scan depuis le bord'}]);
  // Fiches minimales pour les libellés quand l'atelier n'est pas chargé (tests) ; l'atelier reste la source.
  const BEAST_NAMES=Object.freeze({B03:'Cerbère Euromed',B04:'Sentinelle If',B06:'Raie réseau',B13:'Anguille synaptique',B14:'Méduse relais',B15:'Moule mémoire',B18:'Poulpe interface'});
  /* Intrusion : le garde doit voir lui-même le joueur dans le périmètre ; sommation, puis délai. */
  function trespassStep(st,ev){
    // st : {deadline|null} ; ev : {inside, seen, cleared, now} -> {deadline, summons, trespass}
    if(!ev.inside||ev.cleared)return {deadline:null,summons:false,trespass:false};
    if(st?.deadline==null)return ev.seen?{deadline:ev.now+CONFIG.guards.summons,summons:true,trespass:false}:{deadline:null,summons:false,trespass:false};
    return {deadline:st.deadline,summons:false,trespass:ev.seen&&ev.now>=st.deadline};
  }
  function seesPoint(q,px,pz,range,blockedLine){
    const dx=px-q.x,dz=pz-q.z,d=Math.hypot(dx,dz),h=finite(q.heading)?q.heading:0;
    if(d>=range)return false;const cosine=d<.05?1:(Math.sin(h)*dx+Math.cos(h)*dz)/d;if(cosine<=.35)return false;
    return !(typeof blockedLine==='function'&&blockedLine(q.x,q.z,px,pz));
  }
  function insideRing(ring,x,z){let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [xi,zi]=ring[i],[xj,zj]=ring[j];
    if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c;}return c;}

  /* ---------------- balises (décision 13) ---------------- */
  const COLORS=Object.freeze({amber:[.96,.72,.32],cyan:[.35,.86,.84],magenta:[1,.36,.66],red:[1,.42,.3]});
  function colorOf(c){
    if(Array.isArray(c)&&c.length===3&&c.every(finite))return c.map(v=>clamp(v,0,1));
    if(typeof c==='string'&&COLORS[c])return COLORS[c].slice();
    const m=/^#([0-9a-f]{6})$/i.exec(c||'');if(m){const n=parseInt(m[1],16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];}
    return COLORS.amber.slice();
  }
  function normBeacon(id,o){
    if(typeof id!=='string'||!/^[a-z0-9:._-]{1,80}$/i.test(id)||!o||!finite(o.x)||!finite(o.z))return null;
    return {id,x:o.x,z:o.z,cell:typeof o.cell==='string'?o.cell:null,color:colorOf(o.color),label:String(o.label||'').slice(0,90)};
  }
  /* Points d'objectif existants -> balises. src : {ops, tracked, proofs, hikari, arsenal} (API publiques). */
  function collectBeacons(src,cell){
    const out=[],add=(id,p,color,label,prio)=>{const b=normBeacon(id,{x:p.x,z:p.z,cell,color,label});if(b){b.prio=prio;out.push(b);}};
    for(const p of src?.ops||[]){
      if(p.kind==='step')add('ops:'+p.id,p,'amber',fmt(T.beaconOps,{id:p.op}),p.op===src.tracked?0:2);
      else if(p.kind==='brief'&&src.available?.includes(p.op))add('ops:'+p.id,p,'amber',fmt(T.beaconBrief,{id:p.op}),5);} // briefings still on offer come last
    for(const p of src?.proofs||[])add('people:'+p.id,p,'magenta',p.label||T.beaconProof,3);
    for(const p of src?.hikari||[])if(p.type==='hikari79Proof')add('hikari:'+p.id,p,'cyan',p.label||T.beaconQuest,3);
    for(const p of src?.arsenal||[])add('arsenal:'+p.id,p,'red',p.label||T.beaconEvent,4);
    return out.sort((a,b)=>a.prio-b.prio).slice(0,CONFIG.beacon.max);
  }
  /* Géométrie : 7 flottants par sommet (x,y,z,r,g,b,a). `out` est un tampon réutilisé ; renvoie le nouvel index. */
  function pushV(out,n,x,y,z,c,a){const i=n*7;if(i+7>out.length)return n;out[i]=x;out[i+1]=y;out[i+2]=z;out[i+3]=c[0];out[i+4]=c[1];out[i+5]=c[2];out[i+6]=a;return n+1;}
  function pushQuad(out,n,A,B,C,D,c,a0,a1){ // A,B bas ; C,D haut
    n=pushV(out,n,A[0],A[1],A[2],c,a0);n=pushV(out,n,B[0],B[1],B[2],c,a0);n=pushV(out,n,C[0],C[1],C[2],c,a1);
    n=pushV(out,n,A[0],A[1],A[2],c,a0);n=pushV(out,n,C[0],C[1],C[2],c,a1);return pushV(out,n,D[0],D[1],D[2],c,a1);
  }
  function beaconVerts(out,n,b,ground,t){
    const K=CONFIG.beacon,w=K.width/2,y0=ground+.05,y1=ground+K.height,c=b.color,pulse=.75+.25*Math.sin(t*2.4+hash(b.id)%7);
    for(const [dx,dz] of [[1,0],[0,1]]) // colonne : deux plans croisés, plus dense au sol
      n=pushQuad(out,n,[b.x-dx*w,y0,b.z-dz*w],[b.x+dx*w,y0,b.z+dz*w],[b.x+dx*w*.35,y1,b.z+dz*w*.35],[b.x-dx*w*.35,y1,b.z-dz*w*.35],c,.62*pulse,.04);
    for(const [dx,dz] of [[.707,.707],[.707,-.707]]) // halo large et léger
      n=pushQuad(out,n,[b.x-dx*w*3,y0,b.z-dz*w*3],[b.x+dx*w*3,y0,b.z+dz*w*3],[b.x+dx*w*1.4,y0+K.height*.45,b.z+dz*w*1.4],[b.x-dx*w*1.4,y0+K.height*.45,b.z-dz*w*1.4],c,.16*pulse,0);
    const r=1.7+.25*pulse; // losange au sol
    return pushQuad(out,n,[b.x-r,y0,b.z],[b.x,y0,b.z-r],[b.x+r,y0,b.z],[b.x,y0,b.z+r],c,.5,.5);
  }
  // Boîte orientée (cap h), ombrée par face ; formes simples du bestiaire aquatique.
  function pushBox(out,n,cx,cy,cz,hx,hy,hz,h,c){
    const s=Math.sin(h),k=Math.cos(h),P=(a,b,d)=>[cx+a*k+d*s,cy+b,cz-a*s+d*k],sh=f=>[c[0]*f,c[1]*f,c[2]*f];
    const v=[P(-hx,-hy,-hz),P(hx,-hy,-hz),P(hx,hy,-hz),P(-hx,hy,-hz),P(-hx,-hy,hz),P(hx,-hy,hz),P(hx,hy,hz),P(-hx,hy,hz)];
    for(const [a,b,d,e,f] of [[3,2,6,7,1.15],[0,1,2,3,.8],[5,4,7,6,.8],[4,0,3,7,.65],[1,5,6,2,.65],[4,5,1,0,.45]])n=pushQuad(out,n,v[a],v[b],v[d],v[e],sh(f),1,1);
    return n;
  }
  function creatureVerts(out,n,q,y,t){
    const h=q.heading||0,s=Math.sin(h),k=Math.cos(h),at=(d,side)=>[q.x+s*d+k*side,q.z+k*d-s*side],bob=.05*Math.sin(t*1.7+q.phase);
    if(q.kind==='ray'){ // raie : losange plat, ailes battantes, queue
      const c=[.25,.75,.9],flap=.12*Math.sin(t*2.2+q.phase);
      n=pushBox(out,n,q.x,y+.14+bob,q.z,.5,.07,.75,h,c);
      for(const side of [-1,1]){const [x,z]=at(0,side*.8);n=pushBox(out,n,x,y+.12+bob+flap,z,.42,.04,.5,h,[.18,.58,.74]);}
      const [tx,tz]=at(-1.15,0);n=pushBox(out,n,tx,y+.12+bob,tz,.05,.04,.5,h,[.9,.5,.8]);
      return n;
    }
    if(q.kind==='eel'){ // anguille : chaîne de segments ondulants
      for(let i=0;i<7;i++){const [x,z]=at(1.2-i*.42,.28*Math.sin(t*2.6+q.phase+i*.8));
        n=pushBox(out,n,x,y+.1+bob,z,.11-.008*i,.09,.23,h,i%2?[1.3,.5,1.1]:[.35,.2,.55]);}
      return n;
    }
    if(q.kind==='mussels')return pushBox(out,n,q.x,y+.12,q.z,.5,.12,.4,h,[.2,.35,.5]);
    if(q.kind==='jelly'){ // méduse : cloche pulsante et filaments
      const p=1+.12*Math.sin(t*1.8+q.phase),c=[.55,1.3,1.25];
      n=pushBox(out,n,q.x,y+.3+bob,q.z,.45*p,.16,.45*p,h,c);n=pushBox(out,n,q.x,y+.5+bob,q.z,.28*p,.1,.28*p,h,[.8,1.4,1.35]);
      for(let i=0;i<4;i++){const a=h+i*Math.PI/2+.4;n=pushBox(out,n,q.x+Math.sin(a)*.3,y+.06,q.z+Math.cos(a)*.3,.035,.14,.035,a,[.3,.7,.75]);}
      return n;
    }
    // poulpe : manteau et huit bras
    const c=[.85,.4,.3];n=pushBox(out,n,q.x,y+.3+bob,q.z,.36,.26,.42,h,c);
    for(let i=0;i<8;i++){const a=h+i*Math.PI/4,r=.75+.12*Math.sin(t*1.5+q.phase+i);
      n=pushBox(out,n,q.x+Math.sin(a)*r*.6,y+.07,q.z+Math.cos(a)*r*.6,.06,.05,r*.42,a,i%2?[1.25,.75,.35]:[.6,.25,.2]);}
    return n;
  }
  function canonSection(){
    return {id:'monde-vivant',title:T.canonTitle,lead:T.canonLead,
      source:'Source : décisions de l’utilisateur du 19 décembre 2026 ; CORPORATE_OPERATIONS_BIBLE.md (escouades, guerre économique), BESTIARY_BIBLE.md.',
      entries:[
        {title:'Balises d’objectif',status:'jeu',text:'Colonne lumineuse sans collision au point d’intervention actif d’une cellule réelle (opérations, missions personnelles, Passage Hikari, événements) et distance au HUD.'},
        {title:'Bandeau de secteur',status:'jeu',text:'À l’entrée d’un secteur : faction dominante, cinq indices économiques et effet sur les prix des comptoirs.'},
        {title:'Territoires',status:'jeu',text:'La faction dominante de chaque secteur évolue par pas bornés (jour de jeu, opération close) ; elle choisit les affiches des panneaux fictifs et modifie légèrement les prix.'},
        {title:'Escouades corporatistes',status:'jeu',text:'Six escouades en patrouille selon le contrôle du secteur, non hostiles par défaut, chacune avec une interaction réelle ; jamais des unités de police.'},
        {title:'Gardes et faune aquatique',status:'jeu',text:'Cerbère Euromed et Sentinelle If gardent un siège et le palais de justice (sommation, puis engagement) ; raie, anguille, méduse, moules et poulpe se scannent depuis les quais.'},
        {title:'Rattachement des cellules',status:'proposition',text:'Les 168 cellules réelles sont rattachées au secteur de la bible le plus proche ; ce découpage n’est pas un relevé administratif.'}]};
  }

  /* ---------------- browser runtime ---------------- */
  const g=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  const soma=()=>root.__SOMA__;
  const S=()=>soma()?.state;
  const O=()=>root.__SOMA_OPERATIONS79__,F=()=>root.__SOMA_FACTIONS79__,W=()=>root.__SOMA_WORKSHOP79__,B=()=>root.__SOMA_BILLBOARDS79__,A=()=>root.__SOMA_ARSENAL79__;
  const R={installed:{},errors:[],stateRef:null,manual:new Map(),auto:[],beaconKey:'',lastSector:null,bannerLeft:0,bbKey:'',heldBack:0,
    provoked:new Map(),summons:new Map(),ident:new Map(),down:new Map(),lastHealth:new Map(),routes:new Map(),medusa:{drained:0,until:0},
    aqua:{zone:null,list:[]},gl:null,vb:new Float32Array(7*6000),drawn:{beacons:0,creatures:0},lastFrame:0,cells:null};
  function err(e){if(R.errors.length<12)R.errors.push(String(e?.message||e));}
  function rec(){return normalize(S()?.flags?.[FLAG]);}
  function write(r){const s=S();if(!s)return;s.flags??={};s.flags[FLAG]=copy(normalize(r));}
  function persist(){try{g('save')?.();}catch(e){err(e);}}
  function say(t,sec=3){try{(root.announce||g('announce'))?.(t,sec);}catch{}}
  function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function bootOpen(){const b=document.getElementById('boot');return !!b&&b.classList.contains('open');}
  function isPaused(){try{return !!g('paused')||bootOpen();}catch{return false;}}
  function nowS(){return performance.now()/1000;}
  function dayOf(){const d=S()?.city?.day;return finite(d)&&d>=1?Math.floor(d):1;}
  function zoneNow(){const z=soma()?.zone;return z?.v52District?z:null;}
  function cellNow(){return zoneNow()?.v52CellId||null;}
  function policeLevel(){return Number(S()?.police?.level)||0;}
  function repOf(f){try{const v=F()?.standing?.(f)?.value;if(finite(v))return v;}catch{}return Number(S()?.reputation?.[f])||0;}
  function idxOf(sector,key){try{const o=O();if(o?.idxValue)return o.idxValue(o.record(),sector,key);}catch(e){err(e);}return 50;}
  function ctxNow(){return {idx:idxOf,rep:repOf};}
  function opsFactor(sector){try{const k=O()?.priceFor?.(sector);return finite(k)?k:1;}catch{return 1;}}
  function show(title,lines,choices,meta,mood,art){const f=root.showDialogue||g('showDialogue');if(typeof f!=='function')return false;
    setTimeout(()=>{try{f(title,lines,choices,meta,mood);decorate(art);}catch(e){err(e);}},0);return true;}
  /* Picture card above the choices (art: [{img,alt,round}]); a missing file removes its <img>. It goes away with the
   * dialogue, or as soon as another dialogue rebuilds the choices. */
  function decorate(art){
    document.getElementById('v79-world-card')?.remove();R.cardChoice=null;
    const host=document.getElementById('dialogueChoices');if(!host||!art?.length)return;
    const el=document.createElement('div');el.id='v79-world-card';
    el.innerHTML=art.map(a=>`<img alt="${esc(a.alt||'')}" src="${ART}${esc(a.img)}.webp"${a.round?' class="round"':''}>`).join('');
    for(const img of el.querySelectorAll('img'))img.onerror=()=>img.remove();
    host.before(el);R.cardChoice=host.firstElementChild;
  }
  function syncCard(){
    const el=document.getElementById('v79-world-card');if(!el)return;
    const host=document.getElementById('dialogueChoices');
    if(!host||document.getElementById('dialogueTitle')?.offsetParent===null||host.firstElementChild!==R.cardChoice)el.remove();
  }
  function groundAt(z,x,zz){try{const Tn=root.__SOMA_TERRAIN56__;if(Tn?.activeFor?.(z)){const h=Tn.ground(z,x,zz);return finite(h)?h:0;}}catch{}return 0;}
  function free(z,x,zz,r=.5){const f=g('blocked');return typeof f==='function'?!f(z,x,zz,r):true;}
  function spot(z,from,minR,maxR,seed){
    for(let r=minR;r<=maxR;r+=1.5)for(let k=0;k<16;k++){const a=(k+(seed%16))/16*Math.PI*2,x=from.x+Math.sin(a)*r,zz=from.z+Math.cos(a)*r;if(free(z,x,zz))return {x,z:zz};}
    return null;
  }
  function invalidate(){try{root.__SOMA_PERF65__?.gate?.invalidate?.();}catch{}}
  function resetEphemeral(){R.provoked.clear();R.summons.clear();R.ident.clear();R.down.clear();R.lastHealth.clear();R.routes.clear();R.lastSector=null;R.medusa={drained:0,until:0};}

  // ---- influence, billboards, price ----
  function allCells(){
    if(R.cells)return R.cells;
    try{const m=root.__SOMA_V52__?.zones?.();if(m instanceof Map&&m.size){R.cells=[...m.values()].map(z=>z.v52CellId).filter(c=>parseCell(c));return R.cells;}}catch(e){err(e);}
    const c=cellNow();return c?[c]:[];
  }
  function syncInfluence(){
    const s=S(),o=O();if(!s||!o?.OPS)return;
    const closed=o.OPS.filter(op=>s.contracts?.[op.key]?.status==='done').map(op=>op.id),before=rec();
    const x=advance(before,{day:dayOf(),closed},ctxNow());
    if(!x.steps&&x.rec.day===before.day&&!x.closed.length)return;
    write(x.rec);if(x.steps||x.closed.length)persist();
    for(const c of x.changes)say(fmt(T.domChange,{name:SECTORS[c.sector].name,faction:FACTIONS[c.to].name}),5);
    R.lastChanges=x.changes;
  }
  function syncBillboards(){
    const b=B();if(!b?.registerBasePool||!b.registerCells||!b.FACTION||!Array.isArray(b.PUBS))return;
    // district pictures only: pools of other runtimes (e.g. Hikari's satirical ads) are not faction posters
    const table=Object.fromEntries(b.PUBS.map(p=>[p.image,b.FACTION[p.image]]));
    const r=rec(),key=SECTOR_IDS.map(s=>dominantOf(r,s)).join(',')+'|'+allCells().length;if(key===R.bbKey)return;
    try{
      const own=b.cells(),pools=b.pools();
      for(const f of FACTION_IDS){const imgs=factionPool(f,table);if(imgs.length&&!pools['world79-'+f])b.registerBasePool('world79-'+f,imgs);}
      for(const cell of allCells()){
        const cur=own[cell];if(cur&&!/^world79-/.test(cur.pool))continue; // e.g. Passage Hikari keeps its own layout
        const f=dominantOf(r,sectorOfCell(cell)),images=factionImages(f,cell,table);
        if(!images.length){if(cur)b.unregisterCells([cell],cur.pool);continue;}
        if(cur?.pool==='world79-'+f)continue;
        b.registerCells([cell],'world79-'+f,b.MAX_OVERLAYS||4,{images});
      }
      R.bbKey=key;R.installed.billboards=true;invalidate();
    }catch(e){err(e);}
  }
  function priceEffect(d){
    if(!SECTORS[d])return 1;const dom=dominantOf(rec(),d);
    return combinedFactor(opsFactor(d),influenceShift(d,dom,repOf(dom)));
  }
  const depth={};
  function vendorSector(){try{return g('v27ShopContext')?.()?.district||null;}catch{return null;}}
  function hook(name,after){
    const base=root[name];if(typeof base!=='function'||base.world79)return false;
    depth[name]??=0;
    const wrapped=function(){if(depth[name])return base.apply(this,arguments);depth[name]++;try{return after.call(this,base,arguments);}finally{depth[name]--;}};
    for(const k of Object.keys(base))wrapped[k]=base[k]; // markers of the other v79 wrappers are carried
    wrapped.world79=true;root[name]=wrapped;return true;
  }
  function wrapOwners(){
    hook('v27Price',(base,args)=>{const price=base.apply(null,args),d=vendorSector();if(!d||!finite(price))return price;
      const k=priceEffect(d);return k===1?price:Math.max(1,Math.round(price*k));});
    hook('v27RenderShop',(base,args)=>{const out=base.apply(null,args);try{const d=vendorSector(),host=document.querySelector('#shop27Body .v27-summary');
      if(d&&SECTORS[d]&&host&&!host.querySelector('.v79-world-shop')){const k=priceEffect(d);if(k!==1){const l=document.createElement('small');l.className='v79-world-shop';
        l.textContent=fmt(T.shopLine,{name:SECTORS[d].name,faction:FACTIONS[dominantOf(rec(),d)].name,shift:shiftText(k)});host.querySelector('div')?.appendChild(l);}}}catch(e){err(e);}return out;});
  }

  // ---- sector banner ----
  let bannerEl=null;
  function bannerNow(sector){
    let ind=null;try{const o=O();ind=o?.sectorIndices?.(o.record(),sector)||null;}catch(e){err(e);}
    const r=rec(),dom=dominantOf(r,sector);return bannerModel(sector,ind,opsFactor(sector),r,repOf(dom));
  }
  function syncBanner(){
    const cell=cellNow(),sector=cell?sectorOfCell(cell):null;
    if(!bannerEl&&document.body){bannerEl=document.createElement('div');bannerEl.id='v79-world-banner';bannerEl.setAttribute('role','status');bannerEl.hidden=true;document.body.appendChild(bannerEl);}
    if(!bannerEl)return;
    if(!sector){R.lastSector=null;bannerEl.hidden=true;return;}
    if(sector!==R.lastSector&&!isPaused()&&zoneNow()?.static){ // only once the cell is really built and shown
      R.lastSector=sector;const m=bannerNow(sector);if(!m)return;
      bannerEl.innerHTML=`<b>${esc(m.title)}</b><span>${esc(m.dominant)}</span><small>${esc(m.indices)}</small><small>${esc(m.price)}</small>`;
      R.bannerLeft=CONFIG.banner.seconds;R.lastBanner=m;
    }
    else if(!R.installed.draw&&!isPaused())R.bannerLeft-=.3; // no renderer hook: count the ticks
    bannerEl.hidden=isPaused()||R.bannerLeft<=0;
  }

  // ---- units: squads and guards as native security robots ----
  function controlHere(){const c=cellNow();return c?idxOf(sectorOfCell(c),'controle'):50;}
  function landmarkPoint(z,id){return (z.interactables||[]).find(o=>o.id===id)||null;}
  function hasWater(z){return (z.colliders||[]).some(c=>c.tag==='water');}
  function unit(uid,p,meta,health){return {id:uid,x:p.x,z:p.z,homeX:p.x,homeZ:p.z,targetX:p.x,targetZ:p.z,vx:0,vz:0,heading:(hash(uid)%628)/100,phase:(hash(uid)%600)/100,
    kind:'security',health,maxHealth:health,hostile:false,police:false,world79:meta};}
  function wantedUnits(z){
    const cell=z.v52CellId,day=dayOf(),out=[];
    for(const gd of GUARDS)if(gd.cell===cell)out.push({uid:`world79-guard-${gd.beast}`,meta:{type:'guard',beast:gd.beast,sid:`world79-guard-${gd.beast}`},guard:gd});
    const site=(z.interactables||[]).some(o=>o.type==='v79Landmark');
    for(const q of squadPlan({cell,day,control:controlHere(),water:hasWater(z),site}))
      for(let i=0;i<q.members;i++)out.push({uid:`${q.id}-${i}`,meta:{type:'squad',squad:q.type,sid:q.id,index:i,static:q.static},plan:q});
    return out;
  }
  function placeUnit(z,w){
    const seed=hash(w.uid),pp=g('pedestrianPoint'),cam=soma().camera;
    if(w.guard){const lm=landmarkPoint(z,w.guard.landmark)||z.spawn||{x:0,z:0};return spot(z,lm,5,14,seed);}
    if(w.meta.index>0){const lead=(z.robots||[]).find(q=>q.id===`${w.meta.sid}-0`);if(lead)return spot(z,lead,1.6,6,seed);}
    try{if(typeof pp==='function'&&(z.sidewalks||[]).length){const r=rngFrom(seed);
      for(let i=0;i<8;i++){const p=pp(z,r,seed%997+i);if(p&&free(z,p.x,p.z)&&Math.hypot(p.x-cam.x,p.z-cam.z)>14)return p;}}}catch(e){err(e);}
    return spot(z,z.spawn||{x:0,z:0},16,40,seed);
  }
  function syncUnits(){
    const z=zoneNow();if(!z||!Array.isArray(z.robots))return;
    const want=wantedUnits(z),ids=new Set(want.map(w=>w.uid)),day=dayOf(),cam=soma().camera,far=q=>Math.hypot(q.x-cam.x,q.z-cam.z)>45;
    // stale plans (day change) and units fallen on an earlier day leave once out of sight
    z.robots=z.robots.filter(q=>!q.world79||(ids.has(q.id)&&!(q.health<=0&&(R.down.get(q.id)||day)<day))||!far(q));
    R.heldBack=0;
    for(const w of want){
      if(z.robots.some(q=>q.id===w.uid))continue;
      if(R.down.get(w.uid)>=day)continue;
      if(!w.guard&&!maySpawn(policeLevel())){R.heldBack++;continue;} // the native heat response owns the street
      const p=placeUnit(z,w);if(!p)continue;
      const hp=w.guard?(W()?.BEASTS?.find(b=>b.id===w.guard.beast)?.integrity||100):CONFIG.squads.health;
      const q=unit(w.uid,p,w.meta,hp);if(w.guard){const lm=landmarkPoint(z,w.guard.landmark);if(lm)q.heading=Math.atan2(p.x-lm.x,p.z-lm.z);q.world79.base=q.heading;}
      z.robots.push(q);R.lastHealth.set(w.uid,hp);
    }
  }
  function unitsHere(){return (zoneNow()?.robots||[]).filter(q=>q.world79);}
  function sees(q){
    const cam=soma()?.camera,s=S();if(!cam||!s||!(s.health>0)||(s.recoveryGrace||0)>0)return false;
    let crouch=false;try{crouch=!s.driving&&!!root.__SOMA_V42__?.isCrouched?.();}catch{}
    return seesPoint(q,cam.x,cam.z,CONFIG.guards.sight*(crouch?.65:1),g('lineBlocked'));
  }
  function passActive(){return rec().pass===dayOf();}
  function beastName(id){return W()?.BEASTS?.find(b=>b.id===id)?.name||BEAST_NAMES[id]||id;}
  function tickUnits(){
    const z=zoneNow(),cam=soma()?.camera;if(!z||!cam||isPaused())return;
    const day=dayOf(),now=nowS(),level=policeLevel();
    for(const q of unitsHere()){
      const m=q.world79,before=R.lastHealth.get(q.id)??q.health;
      if(q.health<=0){if(!R.down.has(q.id))R.down.set(q.id,day);q.hostile=false;continue;}
      if(q.health<before&&!R.provoked.has(m.sid)){R.provoked.set(m.sid,{why:'attack',day});
        say(m.type==='guard'?fmt(T.guardAttacked,{name:beastName(m.beast)}):fmt(T.squadProvoked,{name:SQUAD[m.squad].name}),4);}
      R.lastHealth.set(q.id,q.health);
      const pv=R.provoked.get(m.sid);if(pv&&pv.day<day)R.provoked.delete(m.sid);
      if(m.type==='guard'){
        const d=Math.hypot(cam.x-q.homeX,cam.z-q.homeZ),inside=d<CONFIG.guards.perimeter,name=beastName(m.beast);
        if(R.provoked.get(m.sid)?.why==='trespass'&&d>CONFIG.guards.calm){R.provoked.delete(m.sid);say(fmt(T.guardCalm,{name}),3);}
        if(!R.provoked.has(m.sid)){
          const st=trespassStep({deadline:R.summons.get(q.id)??null},{inside,seen:inside&&sees(q),cleared:R.ident.get(q.id)===day||passActive(),now});
          if(st.deadline==null)R.summons.delete(q.id);else R.summons.set(q.id,st.deadline);
          if(st.summons)say(fmt(T.guardSummons,{name,s:CONFIG.guards.summons}),5);
          if(st.trespass){R.summons.delete(q.id);R.provoked.set(m.sid,{why:'trespass',day});say(fmt(T.guardTrespass,{name}),4);}
          q.heading=(m.base??q.heading)+.5*Math.sin(now*.35+q.phase); // slow scan of the approach
        }
        q.hostile=R.provoked.has(m.sid);
      }else q.hostile=squadHostile(R.provoked.has(m.sid),level);
    }
  }
  // Patrol movement, per rendered frame; hostile or static units hold their position (native sentinel behaviour).
  function moveUnits(dt){
    const z=zoneNow();if(!z)return;const pp=g('pedestrianPoint');
    for(const q of unitsHere()){
      const m=q.world79;if(m.type!=='squad'||m.static||q.hostile||q.health<=0)continue;
      let tx,tz;
      if(m.index===0){
        let rt=R.routes.get(q.id);
        if(!rt||Math.hypot(rt.x-q.x,rt.z-q.z)<1||rt.stuck>4){const n=(rt?.n||0)+1,r=rngFrom(hash(q.id+':'+n));let p=null;
          try{p=typeof pp==='function'&&(z.sidewalks||[]).length?pp(z,r,hash(q.id)%991+n):null;}catch(e){err(e);}
          rt={x:p?.x??q.homeX,z:p?.z??q.homeZ,n,stuck:0};R.routes.set(q.id,rt);}
        tx=rt.x;tz=rt.z;
      }else{const lead=z.robots.find(x=>x.id===`${m.sid}-0`&&x.health>0);if(!lead)continue;
        tx=lead.x-Math.sin(lead.heading)*1.8*m.index+Math.cos(lead.heading)*(m.index%2?1.1:-1.1);tz=lead.z-Math.cos(lead.heading)*1.8*m.index-Math.sin(lead.heading)*(m.index%2?1.1:-1.1);}
      const dx=tx-q.x,dz=tz-q.z,d=Math.hypot(dx,dz);if(d<.35)continue;
      const step=Math.min(d,CONFIG.squads.speed*dt),nx=q.x+dx/d*step,nz=q.z+dz/d*step;
      if(free(z,nx,nz,.35)){q.x=nx;q.z=nz;q.heading=Math.atan2(dx,dz);}
      else if(m.index===0){const rt=R.routes.get(q.id);if(rt)rt.stuck+=dt*4;}
    }
  }

  // ---- squad and guard dialogues ----
  function pay(n){const s=S();if(!s||!(s.credits>=n))return false;s.credits-=n;return true;}
  function player27(){try{return g('v27Player')?.()||null;}catch{return null;}}
  function svcUsed(key){return rec().svc[key]===dayOf();}
  function svcMark(key){const r=rec();r.svc[key]=dayOf();write(r);}
  function squadService(type){
    const s=S(),K=CONFIG.squads;if(!s)return {ok:false,reason:''};
    if(type==='patrouille'){
      if(svcUsed(type))return {ok:false,reason:T.doneToday};
      svcMark(type);
      if(passActive()){persist();return {ok:true,reason:T.licPass};}
      let x={ok:true};try{const a=A();if(a?.licenceCheck)x=a.licenceCheck(a.worn(a.record(),player27()?.equipment||{}),s.police?.heat);}catch(e){err(e);}
      if(!x.ok){try{g('raisePoliceHeat')?.(K.licenceHeat,'contrôle de licence défavorable');}catch(e){err(e);}persist();return {ok:false,reason:fmt(T.licFail,{reason:x.reason||'',n:K.licenceHeat})};}
      let relief='';if(s.police&&s.police.heat>0){const b=s.police.heat;s.police.heat=Math.max(0,b-K.licenceRelief);
        try{const lv=g('policeLevelFromHeat');if(typeof lv==='function')s.police.level=lv(s.police.heat);}catch(e){err(e);}relief=fmt(T.licRelief,{n:Math.round(b-s.police.heat)});}
      persist();return {ok:true,reason:fmt(T.licOk,{relief})};
    }
    if(type==='medicale'){
      let max=100;try{const m=g('v27Stats')?.()?.maxHealth;if(finite(m))max=m;}catch{}
      if(s.health>=max)return {ok:false,reason:T.healFull};
      if(!pay(K.healFee))return {ok:false,reason:T.noCredits};
      const b=s.health;s.health=Math.min(max,b+K.heal);persist();return {ok:true,reason:fmt(T.healOk,{n:Math.round(s.health-b),fee:K.healFee})};
    }
    if(type==='reseau'){
      let ev=T.diagNoEvent;try{const a=A(),p=a?.plan?.()||a?.current?.();if(p?.id)ev=fmt(T.diagEvent,{name:a.EVENTS.find(e=>e.id===p.id)?.name||p.id});}catch(e){err(e);}
      const deck=player27()?.cyberdeck;if(!deck||!finite(deck.energy)||deck.energy>=100)return {ok:false,reason:fmt(T.diagFull,{event:ev})};
      if(!pay(K.diagFee))return {ok:false,reason:T.noCredits};
      const b=deck.energy;deck.energy=Math.min(100,b+K.diagEnergy);persist();return {ok:true,reason:fmt(T.diagOk,{n:Math.round(deck.energy-b),fee:K.diagFee,event:ev})};
    }
    if(type==='amphibie'){
      if(svcUsed(type))return {ok:false,reason:T.doneToday};
      svcMark(type);const b=Number(s.tension)||0;s.tension=clamp(b-K.rest,0,100);persist();return {ok:true,reason:fmt(T.restOk,{n:Math.round(b-s.tension)})};
    }
    if(type==='escorte'){
      if(passActive())return {ok:false,reason:T.passHave};
      if(!pay(K.passFee))return {ok:false,reason:T.noCredits};
      const r=rec();r.pass=dayOf();write(r);persist();return {ok:true,reason:T.passOk};
    }
    if(type==='intervention'){
      const lv=policeLevel();if(!(s.police?.heat>0))return {ok:false,reason:T.regNone};
      if(lv>1)return {ok:false,reason:T.regHigh};
      if(!pay(K.regulFee))return {ok:false,reason:T.noCredits};
      try{(soma().clearPolice||g('clearPoliceHeat'))?.(T.regOk);}catch(e){err(e);}persist();return {ok:true,reason:T.regOk};
    }
    return {ok:false,reason:''};
  }
  function serviceLabel(type){const K=CONFIG.squads;return ({patrouille:T.licAsk,medicale:fmt(T.healAsk,{fee:K.healFee,n:K.heal}),reseau:fmt(T.diagAsk,{fee:K.diagFee,n:K.diagEnergy}),
    amphibie:fmt(T.restAsk,{n:K.rest}),escorte:fmt(T.passAsk,{fee:K.passFee}),intervention:fmt(T.regAsk,{fee:K.regulFee})})[type];}
  function surrender(sid){
    if(!R.provoked.has(sid))return {ok:false,reason:''};
    if(!pay(CONFIG.squads.fine))return {ok:false,reason:T.noCredits};
    R.provoked.delete(sid);for(const q of unitsHere())if(q.world79.sid===sid)q.hostile=squadHostile(false,policeLevel());
    persist();return {ok:true,reason:T.squadSurrenderOk};
  }
  function squadDialogue(q){
    const m=q.world79,d=SQUAD[m.squad],control=controlHere(),mates=unitsHere().filter(x=>x.world79.sid===m.sid),alive=mates.filter(x=>x.health>0).length;
    const provoked=R.provoked.has(m.sid),level=policeLevel(),hostile=squadHostile(provoked,level);
    const lines=[fmt(T.squadLine,{chief:d.chief,role:d.role,maker:d.maker}),fmt(T.squadGoal,{goal:d.goal,roe:d.roe}),
      fmt(T.squadMorale,{morale:moraleOf(control),control,alive,total:mates.length}),T.squadFiction],choices=[];
    if(provoked){lines.push(T.squadHostileProvoked);choices.push({label:fmt(T.squadSurrender,{fee:CONFIG.squads.fine}),tone:'reddition',action:()=>{say(surrender(m.sid).reason,4);}});}
    else if(hostile)lines.push(fmt(T.squadHostileWanted,{level}));
    else choices.push({label:serviceLabel(m.squad),tone:d.role,action:()=>{say(squadService(m.squad).reason,5);}});
    choices.push({label:T.leave});
    return show(fmt(T.squadTitle,{name:d.name}),lines,choices,`${d.chief} · ${d.maker}`,hostile?T.squadMoodHostile:T.squadMood,
      [{img:d.art,alt:d.name},{img:d.portrait,alt:d.chief,round:true}]);
  }
  function scanBeast(id){const w=W();if(!w?.observeWorld)return {ok:false,reason:''};
    if(observed(id))return {ok:false,reason:T.scanDone}; // observed once: no second energy cost
   try{return w.observeWorld(id);}catch(e){err(e);return {ok:false,reason:''};}}
  function observed(id){try{return !!W()?.record?.().observed?.includes(id);}catch{return false;}}
  function identify(q){
    if(policeLevel()>0)return {ok:false,reason:T.guardIdentWanted};
    R.ident.set(q.id,dayOf());R.summons.delete(q.id);return {ok:true,reason:T.guardIdentOk};
  }
  function guardDialogue(q){
    const m=q.world79,gd=GUARDS.find(x=>x.beast===m.beast),b=W()?.BEASTS?.find(x=>x.id===m.beast)||{name:BEAST_NAMES[m.beast],nature:'',behaviour:'',counter:'',fallback:''};
    const hostile=R.provoked.has(m.sid),again=()=>setTimeout(()=>guardDialogue(q),40);
    const lines=[fmt(T.guardLine,{nature:b.nature,behaviour:b.behaviour,post:gd.post}),fmt(T.guardRule,{counter:b.counter,fallback:b.fallback}),
      observed(m.beast)?fmt(T.guardSeen,b):T.guardUnseen],choices=[];
    if(hostile)lines.push(T.guardHostile);
    else if(R.ident.get(q.id)!==dayOf()&&!passActive())choices.push({label:T.guardIdentify,tone:'identité',close:false,action:()=>{say(identify(q).reason,4);again();}});
    if(!observed(m.beast))choices.push({label:T.scan,tone:'scan',close:false,action:()=>{say(scanBeast(m.beast).reason,3);again();}});
    choices.push({label:T.leave});
    return show(fmt(T.guardTitle,{name:b.name}),lines,choices,`${m.beast} · ${gd.post}`,hostile?T.guardMoodHostile:T.guardMood);
  }

  // ---- aquatic creatures: decor in the water, scanned from the quay ----
  function placeAqua(z,def){
    const waters=(z.colliders||[]).filter(c=>c.tag==='water'&&Array.isArray(c.v53Polygon));if(!waters.length)return null;
    const r=rngFrom(hash(z.v52CellId+':'+def.beast)),K=CONFIG.aqua,hw=z.w/2-6,hh=z.h/2-6;
    for(let i=0;i<260;i++){
      const c=waters[i%waters.length],ring=Array.isArray(c.v53Polygon[0]?.[0])?c.v53Polygon[0]:c.v53Polygon;
      const x=clamp(c.x0+r()*(c.x1-c.x0),-hw,hw),zz=clamp(c.z0+r()*(c.z1-c.z0),-hh,hh);
      if(!insideRing(ring,x,zz)||free(z,x,zz,.4))continue; // must be water, not a deck
      for(let d=2;d<=K.landMax;d+=1){let land=null;
        for(let k=0;k<24&&!land;k++){const a=k/24*Math.PI*2,lx=x+Math.sin(a)*d,lz=zz+Math.cos(a)*d;
          if(free(z,lx,lz,.5)&&!waters.some(w=>insideRing(Array.isArray(w.v53Polygon[0]?.[0])?w.v53Polygon[0]:w.v53Polygon,lx,lz)))land={x:lx,z:lz};}
        if(land){if(d<K.landMin)break;
          return {id:'world79-aqua-'+def.beast,beast:def.beast,kind:def.kind,x,z:zz,homeX:x,homeZ:zz,heading:r()*6.28,phase:r()*6.28,leash:Math.max(1.2,d-2.6),land,dist:d,ring};}
      }
    }
    return null;
  }
  function syncAqua(){
    const z=zoneNow();
    if(!z){R.aqua={zone:null,list:[]};return;}
    if(R.aqua.zone!==z||R.aqua.colliders!==z.colliders){
      const list=[];for(const def of AQUATICS)if(def.cells.includes(z.v52CellId)){try{const q=placeAqua(z,def);if(q)list.push(q);}catch(e){err(e);}}
      R.aqua={zone:z,colliders:z.colliders,list};
    }
    if(!Array.isArray(z.interactables))return;
    const want=R.aqua.list.map(q=>({id:q.id,type:'world79Aqua',beast:q.beast,x:q.land.x,z:q.land.z,label:fmt(T.aquaLabel,{name:beastName(q.beast)})})),ids=new Set(want.map(o=>o.id));
    z.interactables=z.interactables.filter(o=>o.type!=='world79Aqua'||ids.has(o.id));
    for(const o of want){const old=z.interactables.find(x=>x.id===o.id);if(old)Object.assign(old,o);else z.interactables.push(o);}
  }
  function moveAqua(dt,t){
    const cam=soma()?.camera;
    for(const q of R.aqua.list){if(q.kind==='mussels')continue; // colonie fixée
      const near=cam?Math.hypot(cam.x-q.land.x,cam.z-q.land.z)<10:false;
      // raie : large cercle ; anguille : s'écarte du bord quand on approche ; méduse : dérive lente ; poulpe : s'approche puis se désengage
      const sp=q.kind==='ray'?.5:q.kind==='eel'?.8:q.kind==='jelly'?.12:.3;q.phase+=dt*sp;
      let ox=Math.cos(q.phase)*q.leash,oz=Math.sin(q.phase*(q.kind==='eel'?2:1))*q.leash*(q.kind==='eel'?.5:1);
      const toLand=Math.atan2(q.land.x-q.homeX,q.land.z-q.homeZ),pull=q.kind==='eel'&&near?-q.leash*.7:q.kind==='octopus'&&near&&Math.sin(t*.25)>-.3?q.leash*.8:0;
      ox=ox*(pull?.35:1)+Math.sin(toLand)*pull;oz=oz*(pull?.35:1)+Math.cos(toLand)*pull;
      const nx=q.homeX+ox,nz=q.homeZ+oz;if(!insideRing(q.ring,nx,nz))continue;
      const dx=nx-q.x,dz=nz-q.z,d=Math.hypot(dx,dz),st=Math.min(d,1.6*dt);if(d>.01){q.x+=dx/d*st;q.z+=dz/d*st;if(d>.05)q.heading=Math.atan2(dx,dz);}
    }
  }
  function tickAqua(){
    const cam=soma()?.camera,K=CONFIG.aqua,now=nowS();if(!cam||isPaused())return;
    const j=R.aqua.list.find(q=>q.kind==='jelly');if(!j)return;
    const near=Math.hypot(cam.x-j.homeX,cam.z-j.homeZ)<K.medusaRange,M=R.medusa; // around its mooring: the observation point of the quay is always in range
    if(!near){if(M.drained&&!M.until)M.until=now+K.medusaCooldown;if(M.until&&now>=M.until)R.medusa={drained:0,until:0};return;}
    if(M.until||M.drained>=K.medusaDrain)return;
    const deck=player27()?.cyberdeck;if(!deck||!(deck.energy>=1))return;
    if(!M.drained)say(fmt(T.medusa,{n:K.medusaDrain}),5);
    deck.energy=Math.max(0,deck.energy-1);M.drained++;
  }
  function aquaDialogue(o){
    const q=R.aqua.list.find(x=>x.beast===o.beast);if(!q)return false;
    const b=W()?.BEASTS?.find(x=>x.id===o.beast)||{name:BEAST_NAMES[o.beast],nature:'',behaviour:''},again=()=>setTimeout(()=>aquaDialogue(o),40);
    return show(fmt(T.aquaTitle,{name:b.name}),[fmt(T.aquaLine,{nature:b.nature,behaviour:b.behaviour,dist:Math.round(Math.hypot(q.x-q.land.x,q.z-q.land.z))}),
      fmt(T.aquaRule,{rule:fmt(T['rule'+o.beast],{r:CONFIG.aqua.medusaRange})}),observed(o.beast)?fmt(T.aquaSeen,b):T.aquaUnseen],
      [...(observed(o.beast)?[]:[{label:T.scan,tone:'scan',close:false,action:()=>{say(scanBeast(o.beast).reason,3);again();}}]),{label:T.leave}],`${o.beast} · Vieux-Port`,q.kind==='ray'?T.aquaMoodDrone:T.aquaMood);
  }

  // ---- beacons ----
  function syncBeacons(){
    const cell=cellNow();let list=[];
    if(cell){const src={tracked:null};
      try{const o=O(),st=S();src.ops=o?.points?.()||[];src.tracked=o?.OPS?.find(x=>x.key===st?.trackedContract)?.id||null;
        src.available=(o?.OPS||[]).filter(x=>(st?.contracts?.[x.key]?.status||'available')==='available').map(x=>x.id);}catch(e){err(e);}
      try{src.proofs=root.__SOMA_PEOPLE79__?.proofs?.()||[];}catch(e){err(e);}
      try{src.hikari=root.__SOMA_HIKARI79__?.points?.()||[];}catch(e){err(e);}
      try{src.arsenal=A()?.points?.()||[];}catch(e){err(e);}
      list=collectBeacons(src,cell);}
    R.auto=list;
    const key=beaconsNow().map(b=>`${b.id}@${Math.round(b.x)},${Math.round(b.z)}`).join('|');if(key!==R.beaconKey){R.beaconKey=key;invalidate();}
  }
  function beaconsNow(){
    const cell=cellNow();if(!cell)return [];
    const manual=[...R.manual.values()].filter(b=>!b.cell||b.cell===cell),ids=new Set(manual.map(b=>b.id));
    return [...manual,...R.auto.filter(b=>!ids.has(b.id))].slice(0,CONFIG.beacon.max);
  }
  let hudEl=null;
  function hud(){
    const title=document.getElementById('zoneTitle');
    if(!hudEl&&title){hudEl=document.createElement('div');hudEl.id='v79-world-hud';hudEl.setAttribute('role','status');hudEl.hidden=true;title.before(hudEl);}
    if(!hudEl)return;
    const cam=soma()?.camera,list=beaconsNow();let text='';
    if(cam&&list.length){const b=list.map(x=>({x,d:Math.hypot(x.x-cam.x,x.z-cam.z)})).sort((a,c)=>(a.x.prio??-1)-(c.x.prio??-1)||a.d-c.d)[0];
      text=fmt(T.hudBeacon,{label:b.x.label||b.x.id,dist:Math.round(b.d)});}
    hudEl.hidden=!text;if(hudEl.textContent!==text)hudEl.textContent=text;
  }

  // ---- GL pass (after the native sign pass) ----
  function ensureGL(gl){
    if(R.gl)return R.gl;
    const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('World shader: '+gl.getShaderInfoLog(s));return s;};
    const p=gl.createProgram();
    gl.attachShader(p,sh(gl.VERTEX_SHADER,`#version 300 es
precision highp float;in vec3 p;in vec4 c;uniform mat4 vp;uniform vec3 cam;out vec4 col;out float d;void main(){gl_Position=vp*vec4(p,1.);col=c;d=distance(cam,p);}`));
    gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec4 col;in float d;uniform float fog;uniform float fogK;uniform vec3 fogColor;out vec4 o;
void main(){float f=clamp(1.-exp(-fog*fog*d*d),0.,.9)*fogK;o=vec4(mix(min(col.rgb,vec3(1.)),fogColor,f),col.a*(1.-f*.5));}`));
    gl.bindAttribLocation(p,0,'p');gl.bindAttribLocation(p,1,'c');gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('World shader: '+gl.getProgramInfoLog(p));
    R.gl={program:p,loc:Object.fromEntries(['vp','cam','fog','fogK','fogColor'].map(n=>[n,gl.getUniformLocation(p,n)])),vao:gl.createVertexArray(),buffer:gl.createBuffer()};
    gl.bindVertexArray(R.gl.vao);gl.bindBuffer(gl.ARRAY_BUFFER,R.gl.buffer);gl.bufferData(gl.ARRAY_BUFFER,R.vb.byteLength,gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
    return R.gl;
  }
  function draw(cam,weather,t){
    R.drawn={beacons:0,creatures:0};
    const z=zoneNow();if(!z||!weather)return;
    const beacons=beaconsNow().filter(b=>Math.hypot(b.x-cam.x,b.z-cam.z)<CONFIG.beacon.far),creatures=R.aqua.zone===z&&!root.__SOMA_CITY79__?.ownsBeasts?.()?R.aqua.list:[];
    if(!beacons.length&&!creatures.length)return;
    const r=g('renderer'),gl=r?.gl,M4=g('M4'),fov=g('currentFovRadians');if(!gl||!M4||typeof fov!=='function')return;
    const G=ensureGL(gl);let n=0;
    for(const q of creatures)n=creatureVerts(R.vb,n,q,groundAt(z,q.x,q.z)+.05,t);
    const split=n;
    for(const b of beacons)n=beaconVerts(R.vb,n,b,groundAt(z,b.x,b.z),t);
    const proj=M4.create(),view=M4.create(),vp=M4.create(),eye=[cam.x,cam.y,cam.z],
      dx=Math.sin(cam.yaw)*Math.cos(cam.pitch),dy=Math.sin(cam.pitch),dz=Math.cos(cam.yaw)*Math.cos(cam.pitch);
    M4.perspective(proj,fov(),r.c.width/r.c.height,.05,420);M4.lookAt(view,eye,[cam.x+dx,cam.y+dy,cam.z+dz],[0,1,0]);M4.mul(vp,proj,view);
    gl.useProgram(G.program);gl.uniformMatrix4fv(G.loc.vp,false,vp);gl.uniform3fv(G.loc.cam,eye);gl.uniform1f(G.loc.fog,weather.fog);gl.uniform3fv(G.loc.fogColor,weather.fogColor);
    gl.bindVertexArray(G.vao);gl.bindBuffer(gl.ARRAY_BUFFER,G.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,R.vb,0,n*7);
    const cull=gl.isEnabled(gl.CULL_FACE);if(cull)gl.disable(gl.CULL_FACE);
    if(split){gl.uniform1f(G.loc.fogK,1);gl.drawArrays(gl.TRIANGLES,0,split);R.drawn.creatures=creatures.length;}
    if(n>split){gl.uniform1f(G.loc.fogK,.35);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES,split,n-split);gl.depthMask(true);gl.disable(gl.BLEND);R.drawn.beacons=beacons.length;}
    if(cull)gl.enable(gl.CULL_FACE);gl.bindVertexArray(r.vao);
  }
  function frame(cam,weather){
    const now=nowS(),real=now-(R.lastFrame||now),dt=clamp(real,0,.1);R.lastFrame=now;
    // The banner counts displayed time (a slow frame counts for half a second at most), so it is really seen after a long cell build.
    if(!isPaused()){moveUnits(dt);moveAqua(dt,now);if(R.bannerLeft>0)R.bannerLeft-=clamp(real,0,.5);}
    draw(cam,weather,now);
  }
  function installDraw(){
    const r=g('renderer');if(R.installed.draw||!r||typeof r.drawSigns!=='function')return false;
    const base=r.drawSigns;
    r.drawSigns=function(cam,weather,...rest){const out=base.call(this,cam,weather,...rest);
      try{frame(g('v44RenderCamera')||cam,weather);}catch(e){err(e);}return out;};
    R.installed.draw=true;return true;
  }

  // ---- Codex ----
  function codexHTML(){
    const r=rec(),cells=allCells(),K=CONFIG;
    const rows=SECTOR_IDS.map(s=>{const S_=SECTORS[s],dom=dominantOf(r,s),ranked=FACTION_IDS.map(f=>[f,influenceOf(r,s,f)]).sort((a,b)=>b[1]-a[1]).slice(0,4),
      k=opsFactor(s)*priceEffect(s),control=idxOf(s,'controle'),p=squadPresence(control);
      return `<tr><th>${esc(S_.name)}<br><small>${esc(fmt(T.codexHome,{home:FACTIONS[S_.home].name}))}</small></th><td class="${dom===S_.home?'':'wd-contested'}">${esc(FACTIONS[dom].name)}</td>
<td>${ranked.map(([f,v])=>`${esc(FACTIONS[f].name)} ${v}`).join(' · ')}</td><td>${cellsOfSector(s,cells).length}</td><td>${S_.vendors?esc(shiftText(k)):'—'}</td>
<td>${p?esc(fmt(T.presence,{p,n:squadStrength(control)})):esc(T.presenceNone)}</td></tr>`;}).join('');
    const squads=SQUADS.map(q=>`<tr><td><img class="wd-squad" alt="" src="${ART}${q.art}.webp" onerror="this.remove()">${esc(q.name)}</td><td><img class="wd-chief" alt="" src="${ART}${q.portrait}.webp" onerror="this.remove()">${esc(q.chief)}</td><td>${esc(q.role)} · ${esc(q.maker)}</td><td>${esc(q.service)}</td><td>${esc(q.roe)}</td></tr>`).join('');
    const beasts=[...GUARDS,...AQUATICS].map(e=>`<li><b>${esc(e.beast)} · ${esc(beastName(e.beast))}</b> — ${esc(e.where)}${observed(e.beast)?' ✓':''}</li>`).join('');
    return `<h3>${esc(T.codexTitle)}</h3><p>${esc(fmt(T.codexLead,{step:K.influence.step}))}</p>
<table class="wd-table"><tr>${T.codexCols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${rows}</table>
<p><small>${esc(fmt(T.codexPrice,{p:Math.round(K.influence.price*100),cap:Math.round(K.influence.cap*100)}))}</small></p>
<h4>${esc(T.codexSquadsTitle)}</h4><p>${esc(fmt(T.codexSquadsLead,{high:K.squads.high,wanted:K.squads.wantedLevel}))}</p>
<table class="wd-table"><tr>${T.codexSquadCols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr>${squads}</table>
<h4>${esc(T.codexGuardsTitle)}</h4><p>${esc(T.codexGuardsLead)}</p><ul>${beasts}</ul>`;
  }
  function registerAll(){
    const C=root.__SOMA_CODEX79__,BI=root.__SOMA_BIBLE79__,w=W(),I=R.installed;
    if(C?.registerPage&&!I.codex)try{C.registerPage({id:'territoires',label:T.codexLabel,small:T.codexSmall,render:codexHTML});I.codex=true;}catch(e){err(e);}
    if(BI?.addCanonSection&&!I.canon)try{BI.addCanonSection(canonSection());I.canon=true;}catch(e){err(e);}
    if(w?.registerWorldEncounter&&!I.bestiary)try{I.bestiary=[...GUARDS,...AQUATICS].every(e=>w.registerWorldEncounter(e.beast,e.where));}catch(e){err(e);}
  }

  // ---- installation ----
  function installGlobal(name,make){
    const base=g(name);if(typeof base!=='function')return false;
    root.__world79wrap=make(base);try{(0,eval)(`${name}=globalThis.__world79wrap`);}finally{delete root.__world79wrap;}
    return g(name)!==base;
  }
  function install(){
    const I=R.installed;
    I.robot=installGlobal('robotDialogue',base=>function(q,...rest){
      if(q?.world79){try{q.world79.type==='guard'?guardDialogue(q):squadDialogue(q);}catch(e){err(e);}return;}
      return base.call(this,q,...rest);});
    I.nearest=installGlobal('nearest',base=>function(...a){const n=base.apply(this,a);
      try{const m=n?.ref?.world79;if(m)n.label=m.type==='guard'?fmt(T.guardLabel,{name:beastName(m.beast)}):fmt(T.squadLabel,{name:SQUAD[m.squad].name});}catch(e){err(e);}return n;});
    I.object=installGlobal('objectDialogue',base=>function(o,...rest){
      if(o?.type==='world79Aqua'){try{aquaDialogue(o);}catch(e){err(e);}return;}
      return base.call(this,o,...rest);});
  }
  const CSS=`#v79-world-banner{position:fixed;top:158px;left:50%;transform:translateX(-50%);z-index:66;display:flex;flex-direction:column;align-items:center;gap:2px;max-width:min(720px,92vw);
padding:8px 18px;background:#0a1418e6;border-top:2px solid #59d9d2;border-bottom:2px solid #f0b45a;color:#d8e4e6;font:13px/1.35 system-ui,sans-serif;text-align:center;pointer-events:none}
#v79-world-banner[hidden]{display:none}#v79-world-banner b{font-size:15px;letter-spacing:.12em;color:#59d9d2}#v79-world-banner span{color:#ff8fc0}#v79-world-banner small{color:#e7ba74}
#v79-world-hud{font:600 12px/1.35 system-ui,sans-serif;margin-bottom:3px;padding:2px 8px;border-left:3px solid #59d9d2;background:#06141acc;color:#c9f4f1}
#v79-world-hud[hidden]{display:none}
#v79-codex .wd-table{border-collapse:collapse;font-size:12px;margin:6px 0}#v79-codex .wd-table td,#v79-codex .wd-table th{border:1px solid #3a3a46;padding:3px 7px;text-align:left;vertical-align:top}
#v79-codex .wd-table td.wd-contested{color:#ff8fc0}
#v79-codex .wd-table img.wd-squad{display:block;width:96px;height:64px;object-fit:cover;margin-bottom:3px}#v79-codex .wd-table img.wd-chief{display:block;width:48px;height:48px;border-radius:50%;object-fit:cover;margin-bottom:3px}
#v79-world-card{display:flex;gap:10px;align-items:center;margin:6px 0 10px;padding:8px;border-left:3px solid #e7ba74;background:#0a1418cc}
#v79-world-card img{width:132px;height:88px;object-fit:cover;border:1px solid #e7ba74}#v79-world-card img.round{width:76px;height:76px;border-radius:50%}.v79-world-shop{display:block;color:#59d9d2}`;
  function tick(){
    const s=S();if(!s)return;
    if(R.stateRef!==s){R.stateRef=s;resetEphemeral();} // load / new continuity: ephemeral state never crosses
    registerAll();wrapOwners();installDraw();
    syncCard();syncInfluence();syncBillboards();syncBanner();syncUnits();tickUnits();syncAqua();tickAqua();syncBeacons();hud();
  }
  function setup(){
    if(!soma()?.state||!document.body){setTimeout(setup,150);return;}
    const st=document.createElement('style');st.id='soma-v79-world-style';st.textContent=CSS;document.head.appendChild(st);
    setInterval(()=>{try{tick();}catch(e){err(e);}},300);
  }
  const beacon=Object.freeze({
    set(id,o){const b=normBeacon(id,o);if(!b)return false;R.manual.set(id,b);invalidate();return true;},
    clear(id){const had=R.manual.delete(id);if(had)invalidate();return had;},
    list:()=>beaconsNow().map(b=>({id:b.id,x:b.x,z:b.z,cell:b.cell,label:b.label,color:b.color.slice()}))});
  const API={version:VERSION,FLAG,T,CONFIG,FACTIONS,SECTORS,SQUADS,GUARDS,AQUATICS,ANCHORS,COLORS,
    fmt,hash,parseCell,sectorOfCell,cellsOfSector,baseInfluence,fresh,normalize,influenceOf,dominantOf,targetInfluence,stepInfluence,advance,
    influenceShift,combinedFactor,shiftText,factionImages,factionPool,bannerModel,squadStrength,squadPresence,squadPlan,squadHostile,maySpawn,
    trespassStep,seesPoint,insideRing,colorOf,normBeacon,collectBeacons,beaconVerts,pushBox,creatureVerts,canonSection,
    beacon,record:()=>rec(),sector:()=>{const c=cellNow();return c?sectorOfCell(c):null;},banner:()=>R.lastBanner?{...R.lastBanner,visible:!!bannerEl&&!bannerEl.hidden}:null,
    showBanner:()=>{R.lastSector=null;syncBanner();return R.lastBanner||null;},priceFor:d=>priceEffect(d),
    units:()=>unitsHere().map(q=>({id:q.id,...q.world79,x:q.x,z:q.z,homeX:q.homeX,homeZ:q.homeZ,heading:q.heading,health:q.health,hostile:!!q.hostile,kind:q.kind,police:!!q.police,dispatch:!!q.dispatch})),
    squadService,surrender,identify:id=>{const q=unitsHere().find(x=>x.id===id);return q?identify(q):{ok:false};},
    aquatics:()=>R.aqua.list.map(q=>({id:q.id,beast:q.beast,kind:q.kind,x:q.x,z:q.z,heading:q.heading||0,land:{...q.land},dist:q.dist,leash:q.leash})),
    scan:scanBeast,tick:()=>{try{tick();}catch(e){err(e);}return true;},
    snapshot:()=>({owner:'soma-v79-world',version:VERSION,newPersistenceDomain:false,recordOwner:`state.flags["${FLAG}"]`,colliders:0,
      unitOwner:'zone.robots natifs (kind security, jamais police/dispatch)',installed:{...R.installed},cell:cellNow(),sector:API.sector(),record:rec(),
      beacons:beaconsNow().length,paused:isPaused(),bannerLeft:Math.max(0,Math.round(R.bannerLeft)),drawn:{...R.drawn},heldBack:R.heldBack,provoked:[...R.provoked.keys()],billboardsKey:R.bbKey,changes:R.lastChanges||[],errors:R.errors.slice()})};
  if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
  root.__SOMA_WORLD79__=API;
  try{install();}catch(e){err(e);}
  setup();
})(typeof window!=='undefined'?window:globalThis);
