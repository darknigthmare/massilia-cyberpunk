/* SOMA v79 places: sept intérieurs visitables fictifs, points d'entrée des actes dans Marseille
 * réelle et première heure guidée (décisions 20, 26 et 23 du 19 décembre 2026 ; URBAN_SIMULATION_SPEC
 * lot 05, « hypothèse de jeu »). Rien ici ne prétend décrire l'intérieur d'un bâtiment réel.
 * Propriétaires réutilisés :
 *  - zones : WORLD.zones et le constructeur natif (chaîne du constructeur de zone), avec le contrat des
 *    coques intérieures v51 (v51Interior + v51ParentCellId) pour que la cellule réelle reste le parent ;
 *  - appartement : type natif « v28-hideout » -> lit v28 (repos : heure, intégrité, blindage, tension,
 *    énergie), coffre v28/v29 (réserve de planque), établi polyvalent v29 ;
 *  - services : intégrité (plafond v27Stats), tension, dette state.debt, crédits, atelier
 *    __SOMA_WORKSHOP79__, garde-robe __SOMA_ARSENAL79__, bornes __SOMA_ARCADE79__, itinéraires v45 ;
 *  - histoire : campagne v25 (Actes I et II), opérations v45 (Actes III et IV), missions v51/v52
 *    (Actes V et VI) ; aucun état d'acte n'est écrit ici ;
 *  - objectif suivi : l'élément natif d'objectif du HUD, seulement quand aucun contrat natif n'est suivi.
 * Un seul enregistrement state.flags["places79"], borné. Aucune clé de stockage, aucun domaine de
 * sauvegarde. Parties pures exportées pour les tests Node. */
(function(root){
  'use strict';
  const VERSION='0.79.0';
  const FLAG='places79';
  const ZONE_PREFIX='places79:';
  const CONFIG=Object.freeze({healPrice:45,drinkPrice:8,drinkTension:6,debtPrice:40,debtCut:4,moveMeters:25,stepMax:3,rumoursPerDay:2,
    visitsMax:999,adHint:Object.freeze({name:'Passage Hikari',cell:'V52-MC-55'}),buyWindow:1.5,doorRing:Object.freeze([1.7,2.3,2.9,3.6]),doorRingWide:Object.freeze([4.5,5.5,7,8.5]),clearance:1.3});

  /* ---------------- chaînes visibles (table unique : une traduction anglaise suivra) ---------------- */
  const T={
    fiction:'Intérieur fictif',
    fictionNote:'Décor de jeu : il ne décrit pas l’intérieur du bâtiment réel.',
    enter:n=>`Entrer — ${n} (intérieur fictif)`,
    exitLabel:'Sortir vers la rue',
    exitTitle:'Sortie',
    exitLine:(cell)=>`La porte donne sur la cellule réelle ${cell}, à l’endroit exact où vous êtes entré.`,
    exitGo:'Sortir',stay:'Rester',close:'Fermer',back:'Revenir',enterGo:'Entrer',outside:'Rester dehors',
    doorLine:(d,src)=>`Porte posée sur un bâtiment réel (${src||'empreinte de la cellule'}). ${d}`,
    hoursLine:h=>`Horaires : ${h}.`,always:'ouvert en permanence',
    closed:(n,h)=>`${n} est fermé à cette heure (${h}).`,
    refusalBusy:'Une transition est déjà en cours.',refusalAlive:'Impossible dans cet état.',refusalDriving:'Descendez du véhicule avant d’entrer.',
    refusalPaused:'Fermez d’abord le menu ouvert.',
    entered:n=>`${n} · intérieur fictif`,left:c=>`Retour dans la rue · ${c}`,
    restored:'Vous étiez à l’intérieur : retour à la porte.',
    zoneSub:(k,c)=>`${k} · intérieur fictif · cellule ${c}`,
    kinds:{clinique:'Clinique',bar:'Bar',atelier:'Atelier',appartement:'Habitation du Revenant',arcade:'Salle d’arcade',bureau:'Bureau',capture:'Étage capture'},
    // services
    counter:'Comptoir',counterHere:'le comptoir de ce bar',reception:'Accueil — soins',bench:'Établi de l’atelier',diag:'Table de diagnostic',desk:'Guichet des recours',
    board:'Tableau des rumeurs',wardrobe:'Ouvrir la garde-robe',terminal:'Terminal — dossiers des actes',shelf:'Étagère des souvenirs',
    bed:'Se reposer (lit de la chambre)',chest:'Ouvrir le coffre (réserve)',cabinet:t=>`Borne — ${t}`,gacha:t=>`Gacha — ${t}`,counterPrizes:'Comptoir des lots',
    prizeCount:(n,t)=>`Lots gagnés : ${n} sur ${t}.`,prizeRow:(m,l)=>`${m} : ${l}`,prizeNone:'Aucun lot pour l’instant. Les jetons sont gratuits : choisissez une machine.',
    talk:n=>n,
    healOffer:(p,h,m)=>`Soins complets : ${p} CR. Intégrité ${h}/${m}.`,
    healDo:p=>`Se faire soigner · ${p} CR`,healDone:m=>`Soins terminés · intégrité ${m}`,healFull:'Votre intégrité est déjà au maximum.',
    poor:p=>`Crédits insuffisants · ${p} CR requis.`,
    benchOpen:'Ouvrir l’atelier',benchLine:k=>`Installations disponibles ici : ${k}.`,benchNone:'L’atelier n’est pas installé dans cette édition.',
    drinkOffer:(p,t)=>`Un verre sans alcool au comptoir : ${p} CR, tension −${t} (une fois par jour de jeu).`,
    drinkDo:p=>`Commander · ${p} CR`,drinkDone:t=>`Servi · tension −${t}`,drinkAgain:'Déjà servi aujourd’hui : le comptoir vous resservira demain.',
    rumourAsk:'Écouter les rumeurs du jour',rumourNone:'Rien de neuf aujourd’hui : tout ce qui se dit ici, vous le savez déjà.',
    rumourOp:(t,p,c)=>`On cherche une équipe pour « ${t} ». Briefing : ${p} (cellule ${c}).`,
    rumourChar:(n,j,w,c)=>`${n}, ${j}, se tient ${w} (cellule ${c}). On dit qu’il faut lui parler.`,
    rumourRoute:n=>`Tracer l’itinéraire — ${n}`,routed:n=>`Itinéraire tracé · ${n}`,routeFail:'Itinéraire indisponible depuis ici.',
    debtOffer:(p,c,d)=>`Régler une échéance : ${p} CR pour réduire la dette de ${c}. Dette actuelle : ${d}.`,
    debtDo:p=>`Régler une échéance · ${p} CR`,debtDone:d=>`Échéance réglée · dette ${d}`,debtNone:'Aucune dette à régler.',
    wardrobeNone:'La garde-robe n’est pas installée dans cette édition.',arcadeNone:'Les bornes ne sont pas installées dans cette édition.',
    shelfLine:(v,a)=>`Lieux visités : ${v}. Actes clos : ${a}.`,shelfEmpty:'L’étagère est vide : elle se remplira avec les lieux que vous visiterez.',
    homeLine:'Chambre refuge prêtée par la Cellule NULL, sans loyer ni bail. Le lit, le coffre et l’établi sont ceux d’une planque.',
    staff:{clinique:['Dr Salomé Craie','médecin de garde'],bar:['Tonin','patron du zinc'],atelier:['Mado Ferrand','cheffe d’atelier'],
      arcade:['Yuki Morel','gérante de la salle'],bureau:['Greffière Lenoir','permanence des recours'],capture:['Emi Castellan','responsable de l’étage capture']},
    staffLines:{
      clinique:'« Ici on soigne d’abord, on compte ensuite. Asseyez-vous. »',
      bar:'« Le zinc écoute tout et ne répète que ce qui aide. Qu’est-ce que je vous sers ? »',
      atelier:'« Les établis sont libres. Ce que vous réparez vous appartient. »',
      arcade:'« Quatre bornes en état, toutes originales. Les scores restent les vôtres. »',
      bureau:'« La permanence reçoit sans rendez-vous. Les dossiers des actes sont consultables ici. »',
      capture:'« Ici rien ne se paie : le stock et les chances sont écrits sur chaque machine. Vos lots s’alignent sur l’étagère derrière moi. »'},
    // actes
    actMood:'POINT D’ENTRÉE',actKicker:n=>`ACTE ${ROMAN[n]}`,
    actPoint:(n,t)=>`Point d’entrée — Acte ${ROMAN[n]} · ${t}`,
    actWhere:(p,c)=>`Point d’entrée dans Marseille réelle : ${p} (cellule ${c}). Lieu de fiction posé sur un bâtiment réel.`,
    actProgress:(d,t)=>`Avancement : ${d}/${t}.`,actDone:'Cet acte est clos. Ses conséquences restent dans la ville.',
    actLocked:w=>`Pas encore ouvert : ${w}.`,
    actActive:(t,s)=>`En cours : ${t}${s?` — ${s}`:''}.`,actNext:t=>`Prochaine séquence : ${t}.`,
    actCyber:z=>`Cette séquence existe dans le cyberespace de Néo-Massilia : ${z}. Vous reviendrez à ce point d’entrée en regagnant Marseille réelle.`,
    actReal:'Cette séquence se joue dans Marseille réelle : son registre s’ouvre ici.',
    actDive:z=>`Plonger vers ${z} (cyberespace)`,actOpen:'Ouvrir le registre de l’acte',actRoute:'Tracer l’itinéraire vers ce point',
    dived:(n,z)=>`Acte ${ROMAN[n]} · plongée vers ${z}`,returned:(n,p)=>`Acte ${ROMAN[n]} · retour au point d’entrée — ${p}`,
    diveFail:'Zone du cyberespace absente.',
    acts:{
      1:{title:'Les tours de l’Incarnation',step:'Huit tours où des corps sont loués étage par étage. Les mandats se préparent au bureau de campagne de Station Zéro.',locked:''},
      2:{title:'Les zones rouges',step:'Neuf périmètres tenus par les recouvreurs. Les fixeurs de quartier confient les dossiers ; la campagne se suit au même bureau.',locked:'les huit tours de l’Acte I doivent être closes'},
      3:{title:'Le pouls de la ville',step:'Cinq opérations sur les flottes, les moteurs et les lignes de secours, engagées et remises au centre des opérations de Station Zéro.',locked:''},
      4:{title:'Le bail du réel',step:'Éva Giraud veut une copie du registre des baux d’éveil, une juriste pour la lire, puis une interruption et une confrontation.',locked:'les opérations de l’Acte III doivent être closes'},
      5:{title:'La ville en continu',step:'Huit relevés de continuité (cellules, coutures routières, carrefours) à tenir dans la ville elle-même.',locked:''},
      6:{title:'Trame de vérité',step:'Dix relevés de rues, de la Canebière aux quais, enregistrés cellule par cellule.',locked:''}},
    // objectif suivi
    objAct:(n,t,p,c)=>`ACTE ${ROMAN[n]} · ${t} — point d’entrée : ${p} (${c})`,
    objActHere:(n,t,d)=>`ACTE ${ROMAN[n]} · ${t} — point d’entrée à ${d} m (touche E)`,
    objDive:(n)=>`ACTE ${ROMAN[n]} · séquence dans le cyberespace — retour : menu pause › « Revenir à Marseille réelle »`,
    guideTag:(i,n)=>`PRISE EN MAIN ${i}/${n}`,guideSkipHint:'menu pause : passer',
    guide:{
      move:m=>`Marchez dans la rue (Z Q S D ou flèches) — encore ${m} m`,
      buy:(p,c,d)=>d!=null?`Achetez quelque chose à un comptoir — ${p}, porte à ${d} m (touche E)`:`Achetez quelque chose à un comptoir — par exemple ${p} (cellule ${c})`,
      deck:'Ouvrez le cyberdeck (touche V), puis refermez-le',
      hack:(d,n)=>d!=null?`Piratez une première publicité — ${n||'panneau piratable'} à ${d} m : visez-le à moins de 18 m et maintenez la touche 8`:
        `Piratez une première publicité — aucun panneau piratable dans cette cellule : il y en a au ${CONFIG.adHint.name} (cellule ${CONFIG.adHint.cell}) ; visez-en un et maintenez la touche 8`,
      talk:(n,c,d)=>d!=null?`Parlez à ${n} — à ${d} m (touche E)`:`Parlez à un personnage de la ville — par exemple ${n} (cellule ${c})`,
      codex:'Ouvrez le Codex depuis le menu pause (Échap › « Codex · canon et factions »)'},
    guideStart:'Prise en main : six objectifs courts s’affichent en haut à gauche. Menu pause › « Passer la prise en main » à tout moment.',
    guideStep:t=>`Objectif validé · ${t}`,guideDone:'Prise en main terminée. Elle ne sera plus proposée.',guideSkipped:'Prise en main passée. Elle ne sera plus proposée.',
    guideNames:{move:'se déplacer',buy:'acheter à un comptoir',deck:'ouvrir le cyberdeck',hack:'pirater une publicité',talk:'parler à un personnage',codex:'ouvrir le Codex'},
    guideButton:'Passer la prise en main',
    // codex
    codexLabel:'Intérieurs',codexSmall:'7 lieux visitables · actes',
    codexTitle:'Intérieurs visitables et points d’entrée de l’histoire',
    codexLead:'Sept intérieurs fictifs s’ouvrent depuis une porte posée sur un bâtiment réel. Ce sont des décors de jeu : aucun ne décrit l’intérieur du bâtiment qui porte la porte.',
    codexVisited:n=>n?`visité ${n} fois`:'jamais visité',
    codexActs:'Points d’entrée des actes',codexGuide:'Prise en main',
    guideState:{none:'non commencée (elle ne se lance que sur une nouvelle partie)',active:'en cours',done:'terminée',skipped:'passée'}
  };
  const ROMAN=Object.freeze({1:'I',2:'II',3:'III',4:'IV',5:'V',6:'VI'});

  /* ---------------- sept intérieurs ----------------
   * cell : cellule réelle qui porte la porte. landmark : lieu du canon (landmarks79) dont la façade porte
   * la porte ; sinon la façade d'une empreinte de bâtiment de la cellule. hours : [ouverture, fermeture) en heures
   * de jeu, null = permanent. type : type de zone natif réutilisé. bench : établi déclaré à l'atelier v79. */
  const INTERIORS=Object.freeze([
    {id:'clinique',kind:'clinique',name:'Clinique des Craies — salle de soins',cell:'V52-MC-E06-N05',landmark:'clinique-craies',district:'forge',
     w:30,h:24,hours:null,type:'geo-interior',bench:'medical',accent:[1.0,.55,.26],
     desc:'Salle de soins des Chirurgiens de Craie : soins payés à l’acte, table de diagnostic reliée à l’atelier.'},
    {id:'bar',kind:'bar',name:'Le Zinc du Lacydon',cell:'V52-MC-33',landmark:null,district:'port',
     w:28,h:22,hours:[11,2],type:'geo-interior',bench:null,accent:[.26,.83,.78],
     desc:'Bar de quartier sans alcool : un comptoir, un tableau des rumeurs qui renvoie vers les opérations et les personnages.'},
    {id:'atelier',kind:'atelier',name:'Atelier libre des carrosseries',cell:'V52-MC-E00-N05',landmark:null,district:'forge',
     w:32,h:24,hours:[7,21],type:'geo-interior',bench:'armory',accent:[1.0,.72,.29],
     desc:'Atelier ouvert à qui répare : établis de l’atelier v79 (fabrication, démontage).'},
    {id:'appartement',kind:'appartement',name:'Chambre refuge du Revenant',cell:'V52-MC-14',landmark:'station-zero',district:'station',
     w:26,h:20,hours:null,type:'v28-hideout',bench:null,accent:[.35,.85,.82],
     desc:'Habitation du Revenant à Station Zéro : repos, coffre, garde-robe, terminal des actes, étagère des souvenirs.'},
    {id:'arcade',kind:'arcade',name:'Salle des Bornes du Quai',cell:'V52-MC-42',landmark:null,district:'port',
     w:44,h:30,hours:[10,24],type:'geo-interior',bench:null,accent:[.87,.36,.64],
     desc:'Salle d’arcade : les bornes jouables du catalogue v79, originales, sans mise ni gain d’argent.'},
    {id:'bureau',kind:'bureau',name:'Permanence de la Chambre Civique',cell:'V52-MC-W01-S03',landmark:'chambre-recours',district:'couronne',
     w:26,h:20,hours:[8,19],type:'geo-interior',bench:null,accent:[.91,.73,.45],
     desc:'Bureau de permanence : dossiers des actes et règlement d’une échéance de dette.'},
    {id:'capture',kind:'capture',name:'Circuit 16 — étage capture',cell:'V52-MC-E02-S03',landmark:'hikari-circuit-16',district:'port',
     w:44,h:30,hours:[10,24],type:'geo-interior',bench:null,accent:[.93,.38,.66],
     desc:'Étage des machines à lots du Circuit 16 : pinces vitrées, pince géante, mur de gacha à manivelle, comptoir des lots. Jetons gratuits, lots cosmétiques.'}
  ].map(Object.freeze));
  const BY_ID=Object.freeze(Object.fromEntries(INTERIORS.map(d=>[d.id,d])));
  const zoneIdOf=id=>ZONE_PREFIX+id;

  /* ---------------- six points d'entrée d'acte (lieux du canon landmarks79) ---------------- */
  const ACTS=Object.freeze([
    {n:1,landmark:'station-zero',place:'Station Zéro',cell:'V52-MC-14',mode:'dive'},
    {n:2,landmark:'refuge-noms',place:'Refuge des Noms',cell:'V52-MC-E04-N05',mode:'dive'},
    {n:3,landmark:'criee-lacydon',place:'Halle de la Criée Haute',cell:'V52-MC-W03-S03',mode:'dive'},
    {n:4,landmark:'cadastre-corps',place:'Cadastre des corps',cell:'V52-MC-W03-N06',mode:'dive'},
    {n:5,landmark:'noyau-venus',place:'Noyau VÉNUS',cell:'V52-MC-W01-N06',mode:'real'},
    {n:6,landmark:'docks-velours',place:'Docks de Velours',cell:'V52-MC-W03-N04',mode:'real'}
  ].map(Object.freeze));
  const ACT=Object.freeze(Object.fromEntries(ACTS.map(a=>[a.n,a])));
  /* Illustrations (art/illustrations, interpreted pictures of fictional places and people): interior of each door,
   * portrait of the staff member, place of each act entry point (lieu-<landmark> of landmarks79). */
  const ART='art/illustrations/';
  const STAFF_ART=Object.freeze({clinique:'portrait-salome-craie',bar:'portrait-tonin',atelier:'portrait-mado-ferrand',
    arcade:'portrait-yuki-morel',bureau:'portrait-greffiere-lenoir',capture:'portrait-emi-castellan'});
  const interiorArt=def=>'interieur-'+def.id;
  const actArt=a=>'lieu-'+a.landmark;
  const GUIDE_STEPS=Object.freeze(['move','buy','deck','hack','talk','codex']);
  const GUIDE_STATUS=Object.freeze(['none','active','done','skipped']);

  /* ---------------- enregistrement pur ---------------- */
  const finite=Number.isFinite;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  function fresh(){return {v:1,inside:null,dive:null,visits:{},bar:{day:0},guide:{status:'none',step:0},seen:[]};}
  function normPose(p){return p&&typeof p==='object'&&finite(p.x)&&finite(p.z)&&Math.abs(p.x)<1e5&&Math.abs(p.z)<1e5?
    {x:+p.x,z:+p.z,yaw:finite(p.yaw)?+p.yaw:0}:null;}
  function normalize(raw){
    const out=fresh();if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.v!==1)return out;
    const ip=normPose(raw.inside);if(ip&&BY_ID[raw.inside.id])out.inside={id:raw.inside.id,...ip};
    const dp=normPose(raw.dive);if(dp&&ACT[raw.dive.act]&&typeof raw.dive.cell==='string'&&/^V52-MC-[A-Z0-9-]{1,20}$/.test(raw.dive.cell))
      out.dive={act:raw.dive.act,cell:raw.dive.cell,...dp};
    for(const d of INTERIORS){const n=Math.floor(Number(raw.visits?.[d.id]));if(n>0)out.visits[d.id]=Math.min(CONFIG.visitsMax,n);}
    const day=Math.floor(Number(raw.bar?.day));if(day>0&&day<1e7)out.bar.day=day;
    const g=raw.guide;if(g&&typeof g==='object'&&GUIDE_STATUS.includes(g.status)){
      out.guide.status=g.status;out.guide.step=g.status==='active'?clamp(Math.floor(Number(g.step))||0,0,GUIDE_STEPS.length-1):0;}
    if(Array.isArray(raw.seen))out.seen=[...new Set(raw.seen.filter(n=>ACT[n]))].sort((a,b)=>a-b);
    return out;
  }
  const copy=r=>JSON.parse(JSON.stringify(r));

  /* ---------------- horaires et accès ---------------- */
  function openAt(def,hour){
    if(!def)return false;if(!def.hours)return true;
    const h=((Number(hour)%24)+24)%24,[a,b]=def.hours,end=b%24;
    if(a===end)return true;return a<end?h>=a&&h<end:h>=a||h<end;
  }
  const hh=h=>`${String(h%24).padStart(2,'0')} h`;
  function hoursText(def){return def.hours?`${hh(def.hours[0])} – ${hh(def.hours[1])}`:T.always;}
  /* ctx: {busy, alive, driving, paused, hour} */
  function doorRefusal(def,ctx){
    if(!def)return T.refusalAlive;
    if(ctx.busy)return T.refusalBusy;
    if(!ctx.alive)return T.refusalAlive;
    if(ctx.driving)return T.refusalDriving;
    if(!openAt(def,ctx.hour))return T.closed(def.name,hoursText(def));
    return '';
  }
  function enterRecord(rec,id,pose){
    const r=normalize(rec),p=normPose(pose);if(!BY_ID[id]||!p)return r;
    r.inside={id,...p};r.visits[id]=Math.min(CONFIG.visitsMax,(r.visits[id]||0)+1);return r;
  }
  function leaveRecord(rec){const r=normalize(rec);r.inside=null;return r;}

  /* ---------------- plans de pièce (purs) ----------------
   * Repère : x ∈ [-w/2, w/2], z ∈ [-h/2, h/2] ; la sortie est au sud (z positif), le joueur regarde au nord.
   * solids : volumes avec collision ; deco : volumes sans collision ; points : interactions. */
  /* Étage capture. Chaque machine : [id du catalogue, x, z, face]. La face est le côté où se tient le joueur. */
  const PLUSH=Object.freeze([[.93,.95,.96],[.95,.42,.68],[.98,.72,.3],[.36,.86,.82],[.55,.5,.95],[.98,.45,.35],[.5,.85,.5]]);
  const GACHA=Object.freeze(['santons','chats','gabians','mechas','calanques','gourmandises','monuments','bornes']);
  const GACHA_NAMES=Object.freeze({santons:'Santons néon',chats:'Chats des toits',gabians:'Gabians déguisés',mechas:'Mechas de la Darse',calanques:'Faune des Calanques',
    gourmandises:'Gourmandises',monuments:'Marseille miniature',bornes:'Mini bornes'});
  const CAPTURE=Object.freeze({north:['gabian-catch','hikari-claw','bridge-drop','ring-lift','coupe-ficelle','panisse-catcher'],
    east:['push-parade','ticket-lab','stack-light','lucky-route'],island:['navette-scoop','capsule-hikari','mini-mecha-capsule','memory-capsule']});
  /* Encombrement au sol par famille de machine : largeur, profondeur, hauteur (face vers le joueur). */
  const FOOTPRINT=Object.freeze({upright:[1.1,1.1,2.15],drum:[2,1.6,2.5],stage:[3.2,3,3],racer:[1.4,2.6,2],pod:[2.4,2.6,2.6],pinball:[1,1.9,2.1],booth:[2.6,2,2.6],table:[1.5,2.4,1],
    claw:[3,2.2,2.6],giant:[5.6,4,3.3],capsule:[2.4,2,2.3],gacha:[1.7,1.1,2.5],pusher:[2.4,1.8,2.6]});
  /* Salle des Bornes : [borne, famille, x, z, orientation en quarts de tour (0 = vers le sud, 1 = est, 2 = nord, 3 = ouest)]. */
  const HALL=Object.freeze([
    ['neon-blocks','upright',-19,-13.4,0],['euromed-zero','upright',-17,-13.4,0],['port-defender','upright',-15,-13.4,0],['gabian-squadron','upright',-13,-13.4,0],
    ['doko-mistral','drum',-8.6,-13.1,0],['riff-forge','upright',-5,-13.4,0],['step-phocee','stage',0,-12.6,0],['orbit-beat','upright',5,-13.4,0],['tambours-du-mistral','drum',8.6,-13.1,0],
    ['pixel-darse','upright',13,-13.4,0],['le-panier-vertical','upright',15,-13.4,0],['calanque-dive','upright',17,-13.4,0],['if-spectral','upright',19,-13.4,0],
    ['mistral-drift','racer',-20,-8,1],['circuit-null','racer',-20,-5.6,1],['mistral-pursuit','racer',-20,-3.2,1],['darse-skiff-gp','racer',-20,-.8,1],
    ['mecha-horizon','pod',19.8,-8,3],['purikura-prisma','booth',20,-3.8,3],['karaoke-hikari','booth',20,.2,3],
    ['memory-maze','upright',-9,-2.4,0],['neree-rescue','upright',-7,-2.4,0],['pulse-canvas','upright',-5,-2.4,0],
    ['prism-touch','upright',-9,-3.7,2],['key-cascade','upright',-7,-3.7,2],['drum-darse','upright',-5,-3.7,2],
    ['flipper-bonne-mere','pinball',6,-3,0],['baby-foot-holo','table',10.4,-3,0]].map(Object.freeze));
  function layout(def,shelf=0){
    const w=def.w,h=def.h,N=-h/2,S=h/2,solids=[],deco=[],points=[],staff=[],balls=[],machines=[];
    const machine=(id,kind,x,z,q,serie)=>machines.push({id,kind,x,z,face:q*Math.PI/2,size:FOOTPRINT[kind],...(serie?{serie}:{})});
    const solid=(x,z,sw,sh,sd,tone='metal',tag='prop')=>solids.push({x,z,w:sw,h:sh,d:sd,tone,tag});
    const dec=(x,y,z,sw,sh,sd,tone='accent')=>deco.push({x,y,z,w:sw,h:sh,d:sd,tone});
    const point=(key,type,x,z,label,extra)=>points.push({key,type,x,z,label,...(extra||{})});
    dec(0,3.0,N+1.35,Math.min(16,w-8),.5,.12,'glow');
    for(let x=-w/2+6;x<=w/2-6;x+=6)dec(x,3.4,0,2.2,.08,.35,'light');
    point('exit','places79Exit',0,S-2.2,T.exitLabel);
    if(def.kind==='bar'){
      solid(0,-3.2,12,1.15,1.3,'wood','counter');for(const x of [-8,8])solid(x,N+2.2,7,2.6,.9,'metal','shelf');
      for(const [x,z] of [[-8,3],[8,3],[-8,-1],[8,-1]])solid(x,z,1.6,.8,1.6,'wood','table');
      for(let i=-4;i<=4;i++)dec(i*1.3,1.2,-2.3,.4,.05,.4,'accent');
      for(let i=-5;i<=5;i++)dec(i*1.0,1.3+(i%2?.4:0),N+2.9,.25,.5,.25,'glow');
      staff.push({x:0,z:-5});point('counter','places79Service',0,-1.4,T.counter,{service:'bar'});
      solid(-w/2+2.2,5.5,.3,2.2,3,'metal','board');dec(-w/2+2.45,.9,5.5,.08,1.3,2.4,'glow');
      point('board','places79Service',-w/2+4,5.5,T.board,{service:'rumours'});
    }else if(def.kind==='clinique'){
      solid(0,-3,8,1.1,1.6,'white','counter');for(const x of [-10,-5,5,10])solid(x,N+3,2.2,.7,4.2,'white','bed');
      for(const x of [-10,-5,5,10])dec(x,.75,N+1.6,2.0,.15,1.0,'accent');
      solid(9,3,2.4,1.0,2.4,'metal','scanner');dec(9,1.05,3,1.6,1.5,.2,'glow');
      for(const x of [-12,12])solid(x,5,1.2,2.4,3.2,'metal','cabinet');
      staff.push({x:0,z:-5});point('reception','places79Service',0,-1.1,T.reception,{service:'clinic'});
      point('diag','places79Service',6.6,3,T.diag,{service:'bench'});
    }else if(def.kind==='atelier'){
      for(const x of [-9,0,9])solid(x,N+2.6,6.4,1.05,2.2,'metal','bench');
      for(const x of [-9,0,9])dec(x,1.1,N+2.6,5.6,.1,1.6,'accent');
      solid(-11,3.5,4.4,.5,7,'metal','lift');dec(-11,.5,3.5,3.4,.9,5.6,'dark');
      for(const z of [-2,3])solid(w/2-2.4,z,1.2,2.6,3.6,'metal','rack');
      for(let y=.6;y<2.6;y+=.5)dec(w/2-3.05,y,.5,.06,.08,8,'glow');
      staff.push({x:5,z:-2.6});point('bench','places79Service',0,N+5,T.bench,{service:'bench'});
    }else if(def.kind==='appartement'){
      solid(-8,N+3.2,5.2,.6,2.6,'cloth','bed');dec(-8,.6,N+2.4,5.0,.25,1.0,'accent');
      solid(8.5,N+2.2,2.6,1.1,1.4,'metal','chest');dec(8.5,1.1,N+2.2,2.2,.08,1.0,'glow');
      solid(w/2-2.3,2,1.2,2.5,3.2,'wood','wardrobe');
      solid(0,N+2.1,3.4,.95,1.2,'metal','terminal');dec(0,1.0,N+1.7,2.4,1.2,.1,'glow');
      solid(-w/2+2.2,3,.9,2.2,4.2,'wood','shelf');for(let y=.5;y<2.2;y+=.55)dec(-w/2+2.75,y,3,.06,.08,3.6,'accent');
      point('bed','v28Bed',-8,N+5.6,T.bed);point('chest','v28Stash',8.5,N+4.2,T.chest);
      point('wardrobe','places79Service',w/2-4.4,2,T.wardrobe,{service:'wardrobe'});
      point('terminal','places79Service',0,N+4,T.terminal,{service:'acts'});
      point('shelf','places79Service',-w/2+4.2,3,T.shelf,{service:'shelf'});
    }else if(def.kind==='arcade'){
      for(const [i,[id,kind,x,z,q]] of HALL.entries()){const [fw,fd,fh]=FOOTPRINT[kind],side=q%2,sx=[0,1,0,-1][q],sz=[1,0,-1,0][q],reach=fd/2+1.1;machine(id,kind,x,z,q);
        solid(x,z,side?fd:fw,fh,side?fw:fd,'dark','cabinet');dec(x+sx*fd*.5,1.25,z+sz*fd*.5,side?.08:fw*.7,.8,side?fw*.7:.08,i%2?'glow':'accent');
        point('m-'+id,'places79Cabinet',x+sx*reach,z+sz*reach,T.cabinet('…'),{arcadeId:id});}
      solid(12,9.6,6,1.1,1.2,'metal','counter');solid(12,S-1.2,8,2.6,.8,'wood','shelf');
      for(const [x,z] of [[-15,7],[-15,11],[-9,11]])solid(x,z,3.2,.5,1.2,'cloth','seat');solid(-12,8.8,1.4,.7,1.4,'metal','table');
      staff.push({x:12,z:11.4});
    }else if(def.kind==='bureau'){
      solid(0,-2.6,7,1.05,1.6,'wood','desk');for(const x of [-9,9])solid(x,N+2.2,5,2.5,.9,'wood','files');
      for(const x of [-9,9])for(let y=.5;y<2.4;y+=.5)dec(x,y,N+2.75,4.4,.06,.06,'accent');
      for(const x of [-7,7])solid(x,4.5,4,.5,1.1,'wood','bench');
      staff.push({x:0,z:-4.6});point('desk','places79Service',0,-.7,T.desk,{service:'office'});
    }else if(def.kind==='capture'){
      // Vitrine : socle plein (collision), montants, fronton lumineux ; l'intérieur ouvert montre les peluches.
      const plush=(x,y,z,r,c,k=0,f=1)=>{const top=y+r*2,face=z+f*r*.66;balls.push({x,y:y+r*.8,z,r,c},{x,y:top,z,r:r*.72,c});
        for(const a of [-1,1]){dec(x+a*r*.28,top+r*.05,face,r*.16,r*.18,r*.12,[.05,.06,.08]);if(k%2)dec(x+a*r*.42,top+r*.55,z,r*.26,r*.4,r*.16,c);}
        if(!(k%2))dec(x,top-r*.2,face+f*r*.08,r*.24,r*.14,r*.24,PLUSH[2]);};
      const vitrine=(x,z,sw,sd,sh,i)=>{const base=.85,c=PLUSH[i%PLUSH.length];solid(x,z,sw,base,sd,'dark','cabinet');
        for(const a of [-1,1])for(const b of [-1,1])dec(x+a*(sw/2-.06),base,z+b*(sd/2-.06),.12,sh-base,.12,'white');
        dec(x,sh,z,sw,.42,sd,i%2?'glow':c.map(v=>v*1.45));dec(x,sh-.1,z,sw-.3,.08,sd-.3,'light');};
      for(const [i,id] of CAPTURE.north.entries()){const x=-16+i*6.4,z=N+2.4;vitrine(x,z,3,2.2,2.6,i);
        for(let k=0;k<8;k++)plush(x-1.05+(k%4)*.7,.88,z-.5+(k/4|0)*.85,.25+((k*7+i)%3)*.03,PLUSH[(k+i*2)%7],k+i);
        dec(x,1.95,z,.1,.6,.1,'metal');dec(x,1.85,z,.7,.12,.16,'accent');for(const a of [-1,1])dec(x+a*.32,1.6,z,.09,.3,.12,'light');
        machine(id,'claw',x,z,0);dec(x,.9,z+1.2,1.4,.12,.3,'glow');point('m-'+id,'places79Cabinet',x,z+2.5,T.cabinet('…'),{arcadeId:id});}
      // Pince géante au centre de la salle : une seule peluche, plus haute que le joueur.
      // Tapis de couleur par rayon et rampe lumineuse sur le mur du fond.
      for(const [x,z,cw,cd,c] of [[0,N+5,40,3,[.34,.12,.3]],[-w/2+5,0,3.4,17,[.1,.3,.32]],[w/2-5.8,-3,3.4,16,[.36,.26,.1]],[0,-1,9,8,[.2,.14,.34]]])dec(x,0,z,cw,.03,cd,c);
      for(let i=0;i<7;i++)dec(-18+i*6,3.05,N+.7,5.6,.22,.1,i%2?[1.5,1.15,.45]:[.5,1.45,1.4]);
      vitrine(0,-1.5,5.6,4,3.3,1);balls.push({x:.3,y:1.75,z:-1.5,r:.95,c:PLUSH[0]},{x:.3,y:2.75,z:-1.35,r:.55,c:PLUSH[0]});
      dec(.3,2.66,-.78,.26,.14,.3,PLUSH[2]);for(const a of [-1,1]){dec(.3+a*.2,2.85,-.87,.1,.12,.08,'dark');dec(.3+a*.95,1.3,-1.5,.2,1,.8,'metal');}
      machine('grand-gabian','giant',0,-1.5,0);point('m-grand-gabian','places79Cabinet',0,1.7,T.cabinet('…'),{arcadeId:'grand-gabian'});
      // Mur de gacha : huit colonnes de deux distributeurs, une colonne par série.
      for(const [i,s] of GACHA.entries()){const x=-w/2+1.7,z=N+7+i*1.9,c=PLUSH[i%7];machine('mur-de-gacha','gacha',x,z,1,s);solid(x,z,1.1,2.5,1.7,'white','gacha');
        for(const y of [.35,1.5]){dec(x+.58,y+.32,z,.06,.62,1.4,'dark');dec(x+.6,y,z,.08,.28,1.5,c);dec(x+.68,y+.06,z,.12,.16,.16,'white');
          for(let k=0;k<10;k++)balls.push({x:x+.64,y:y+.43+(k/5|0)*.25,z:z-.52+(k%5)*.26,r:.12,c:PLUSH[(k*3+i)%7]});}
        point('g-'+s,'places79Cabinet',x+2.2,z,T.gacha(GACHA_NAMES[s]),{arcadeId:'mur-de-gacha',options:{serie:s}});}
      dec(-w/2+1.5,2.75,N+13.65,.5,.5,14.6,'glow');
      for(const [i,id] of CAPTURE.east.entries()){const x=w/2-2.2,z=N+6.5+i*3.7;machine(id,'pusher',x,z,3);solid(x,z,1.8,1.1,2.4,'dark','cabinet');dec(x+.6,1.1,z,.5,1.5,2.4,'metal');dec(x+.3,1.35,z,.08,1,2,i%2?'glow':'accent');dec(x-.2,1.1,z,1,.06,1.8,PLUSH[2]);
        point('m-'+id,'places79Cabinet',x-2.5,z,T.cabinet('…'),{arcadeId:id});}
      for(const [i,id] of CAPTURE.island.entries()){const x=[-9.5,9.5,-9.5,9.5][i],z=i<2?-4:3;machine(id,'capsule',x,z,0);vitrine(x,z,2.4,2,2.3,i+3);
        for(let k=0;k<12;k++)balls.push({x:x-.8+(k%4)*.52,y:1.02,z:z-.55+(k/4|0)*.52,r:.17,c:PLUSH[(k+i)%7]});
        point('m-'+id,'places79Cabinet',x,z+2.4,T.cabinet('…'),{arcadeId:id});}
      // Comptoir : l'étagère montre autant de peluches que de lots déjà gagnés (vingt-quatre places).
      solid(12,9.6,6,1.1,1.2,'wood','counter');solid(12,S-1.2,8,2.6,.8,'wood','shelf');for(let y=.3;y<2.3;y+=.75)dec(12,y,S-1.72,7.6,.06,.3,'accent');
      for(let i=0;i<Math.min(24,shelf);i++)plush(8.7+(i%8)*.94,.36+(i/8|0)*.75,S-1.85,.16,PLUSH[i%7],i,-1);
      staff.push({x:12,z:11.4});point('prizes','places79Service',12,7.8,T.counterPrizes,{service:'prizes'});
    }
    return {w,h,spawn:{x:0,z:S-4,yaw:Math.PI},solids,deco,points,staff,balls,machines};
  }

  /* ---------------- services (purs) ---------------- */
  function healPlan(health,max,credits){
    if(!(max>0)||health>=max-.5)return {ok:false,reason:T.healFull};
    if(!(credits>=CONFIG.healPrice))return {ok:false,reason:T.poor(CONFIG.healPrice)};
    return {ok:true,price:CONFIG.healPrice,health:max};
  }
  function drinkPlan(rec,day,credits,tension){
    const r=normalize(rec);if(r.bar.day===day)return {ok:false,reason:T.drinkAgain};
    if(!(credits>=CONFIG.drinkPrice))return {ok:false,reason:T.poor(CONFIG.drinkPrice)};
    r.bar.day=day;return {ok:true,rec:r,price:CONFIG.drinkPrice,tension:Math.max(0,(Number(tension)||0)-CONFIG.drinkTension)};
  }
  function debtPlan(debt,credits){
    const d=Number(debt)||0;if(d<=0)return {ok:false,reason:T.debtNone};
    if(!(credits>=CONFIG.debtPrice))return {ok:false,reason:T.poor(CONFIG.debtPrice)};
    return {ok:true,price:CONFIG.debtPrice,debt:Math.max(0,d-CONFIG.debtCut)};
  }
  /* pool: [{id, kind:'op'|'char', ...}] déjà filtré sur ce qui reste à faire ; tirage déterministe par jour. */
  function rumoursFor(day,pool,n=CONFIG.rumoursPerDay){
    const list=(pool||[]).slice().sort((a,b)=>hash(day+':'+a.id)-hash(day+':'+b.id)||String(a.id).localeCompare(String(b.id)));
    return list.slice(0,Math.max(0,n));
  }

  /* ---------------- actes (purs) ----------------
   * facts[n] = {done, total, locked?, active?:{title, step?, zone?}, next?:{title}, desk?:zoneId} lus chez les propriétaires. */
  function actStatus(n,facts){
    const f=facts?.[n]||{},total=Math.max(0,Math.floor(Number(f.total))||0),done=clamp(Math.floor(Number(f.done))||0,0,total);
    return {n,done,total,complete:total>0&&done>=total,locked:!!f.locked,active:f.active||null,next:f.next||null,desk:f.desk||null};
  }
  function currentAct(facts){
    for(const a of ACTS){const s=actStatus(a.n,facts);if(s.total>0&&!s.complete)return a.n;}
    return null;
  }
  // Zone du cyberespace où mène le point d'entrée : l'étape en cours si elle existe, sinon le bureau de l'acte.
  function actTarget(n,facts){
    const a=ACT[n],s=actStatus(n,facts);if(!a||a.mode!=='dive')return null;
    return s.active?.zone||s.desk||null;
  }
  function actLines(n,facts,zoneTitle){
    const a=ACT[n],t=T.acts[n],s=actStatus(n,facts),out=[t.step,T.actWhere(a.place,a.cell)];
    if(s.complete)out.push(T.actDone);
    else{
      if(s.total)out.push(T.actProgress(s.done,s.total));
      if(s.locked)out.push(T.actLocked(t.locked||'—'));
      else if(s.active)out.push(T.actActive(s.active.title,s.active.step||''));
      else if(s.next)out.push(T.actNext(s.next.title));
    }
    out.push(a.mode==='dive'?T.actCyber(zoneTitle||actTarget(n,facts)||'—'):T.actReal);
    return out;
  }

  /* ---------------- première heure guidée (pure) ----------------
   * facts : {moved (m), bought, deck, hacked, talked, codex} observés sur les actions réelles. */
  /* Nouvelle continuité : aucune trace d'activité dans la sauvegarde native (le chargeur ne distingue pas
   * toujours « nouvelle partie » d'une première sauvegarde automatique). Une partie déjà entamée n'est jamais guidée. */
  function isNewContinuity(s){
    if(!s||typeof s!=='object')return false;
    const st=s.statistics||{};
    return (st.zones||[]).length<=3&&!(s.dialogueLog||[]).length&&!Object.keys(s.contracts||{}).length&&!(s.contractReceipts||[]).length&&
      !(Number(st.shots)>0)&&!(Number(st.activities)>0)&&!(Number(s.city?.day)>1)&&!(s.campaign25?.completed||[]).length;
  }
  function guideStart(rec){const r=normalize(rec);if(r.guide.status==='none')r.guide={status:'active',step:0};return r;}
  function guideSkip(rec){const r=normalize(rec);if(r.guide.status==='active'||r.guide.status==='none')r.guide={status:'skipped',step:0};return r;}
  function guideStepDone(key,facts){
    if(key==='move')return Number(facts?.moved)>=CONFIG.moveMeters;
    return facts?.[{buy:'bought',deck:'deck',hack:'hacked',talk:'talked',codex:'codex'}[key]]===true;
  }
  // Une seule étape par appel : chaque objectif est vu avant le suivant.
  function guideAdvance(rec,facts){
    const r=normalize(rec);if(r.guide.status!=='active')return {rec:r,advanced:null,done:false};
    const key=GUIDE_STEPS[r.guide.step];if(!guideStepDone(key,facts))return {rec:r,advanced:null,done:false};
    if(r.guide.step>=GUIDE_STEPS.length-1){r.guide={status:'done',step:0};return {rec:r,advanced:key,done:true};}
    r.guide.step++;return {rec:r,advanced:key,done:false};
  }
  function guideText(rec,ctx){
    const r=normalize(rec);if(r.guide.status!=='active')return '';
    const key=GUIDE_STEPS[r.guide.step],c=ctx||{},G=T.guide;
    const body=key==='move'?G.move(Math.max(1,Math.ceil(CONFIG.moveMeters-(Number(c.moved)||0)))):
      key==='buy'?G.buy(c.counter?.name||BY_ID.bar.name,c.counter?.cell||BY_ID.bar.cell,c.counter?.d??null):
      key==='talk'?G.talk(c.person?.name||'—',c.person?.cell||'—',c.person?.d??null):
      key==='hack'?G.hack(c.ad?.d??null,c.ad?.name||''):G[key];
    return `${T.guideTag(r.guide.step+1,GUIDE_STEPS.length)} · ${body} · ${T.guideSkipHint}`;
  }
  /* Objectif suivi : prise en main, sinon plongée d'acte en cours, sinon point d'entrée de l'acte courant.
   * ctx : {real, cell, moved, counter, person, ad:{d,name}|null, facts, entry:{d}|null} */
  function objectiveText(rec,ctx){
    const r=normalize(rec),c=ctx||{};
    if(r.guide.status==='active')return guideText(r,c);
    if(r.dive&&!c.real)return T.objDive(r.dive.act);
    if(!c.real)return '';
    const n=currentAct(c.facts);if(!n)return '';
    const a=ACT[n];
    return c.cell===a.cell&&c.entry&&finite(c.entry.d)?T.objActHere(n,T.acts[n].title,Math.round(c.entry.d)):T.objAct(n,T.acts[n].title,a.place,a.cell);
  }
  function canonSection(){
    return {id:'interieurs-actes',title:'Intérieurs, actes et prise en main',source:'URBAN_SIMULATION_SPEC.md (lot 05), décisions 18, 20, 23 et 26',
      lead:'Lieux visitables fictifs et entrées de l’histoire dans Marseille réelle, sur les propriétaires natifs.',
      entries:[
        {title:'Intérieurs visitables',status:'jeu',text:`${INTERIORS.length} intérieurs fictifs (clinique, bar, atelier, habitation du Revenant, salle d’arcade, bureau, étage capture) ouverts depuis une porte posée sur un bâtiment réel ; sortie à la porte exacte ; services branchés sur les systèmes existants.`},
        {title:'Habitation du Revenant',status:'jeu',text:'Chambre refuge à Station Zéro : repos (lit de planque), coffre (réserve native), garde-robe, terminal des actes, étagère des souvenirs.'},
        {title:'Points d’entrée des actes',status:'jeu',text:'Chaque acte a un point d’entrée sur un lieu du canon ; les actes I à IV mènent à leur séquence du cyberespace et ramènent au point d’entrée.'},
        {title:'Première heure guidée',status:'jeu',text:'Six objectifs validés sur l’action réelle, que l’on peut passer ; jamais reproposés une fois terminés ou passés.'},
        {title:'Autres intérieurs de la bible',status:'proposition',text:'Les 24 autres types d’intérieurs, l’achat ou la location d’un logement, les horaires par métier et les 24 infrastructures restent des cibles du lot 05.'}]};
  }

  /* ================= navigateur ================= */
  const g=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  const soma=()=>root.__SOMA__;
  const S=()=>soma()?.state;
  const R={installed:{},errors:[],busy:false,spots:new Map(),stateRef:null,lastPos:null,moved:0,credits:null,uiAt:-1e9,bought:false,
    base:{},deckSeen:false,codexSeen:false,objective:'',entry:null,counter:null,person:null,cabinets:null,facts:null,factsAt:-1e9};
  function err(e){if(R.errors.length<12)R.errors.push(String(e?.message||e));}
  function rec(){return normalize(S()?.flags?.[FLAG]);}
  function write(r){const s=S();if(!s)return;s.flags??={};s.flags[FLAG]=copy(normalize(r));}
  function persist(){try{g('save')?.();}catch(e){err(e);}}
  function say(t,sec=3){try{(root.announce||g('announce'))?.(t,sec);}catch{}}
  function paused(){return g('paused')===true;}
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function day(){const d=S()?.city?.day;return finite(d)&&d>=1?Math.floor(d):1;}
  function nowS(){return performance.now()/1000;}
  function show(title,lines,choices,meta,mood,art){const f=root.showDialogue||g('showDialogue');if(typeof f!=='function')return false;
    setTimeout(()=>{try{f(title,lines,choices,meta,mood);decorate(art);}catch(e){err(e);}},0);return true;}
  /* Picture card above the choices (art: [{img,alt,round}]); a missing file removes its <img>. It goes away with the
   * dialogue, or as soon as another dialogue rebuilds the choices. */
  function decorate(art){
    document.getElementById('v79-places-card')?.remove();R.cardChoice=null;
    const host=document.getElementById('dialogueChoices');if(!host||!art?.length)return;
    const el=document.createElement('div');el.id='v79-places-card';
    el.style.cssText='display:flex;gap:10px;align-items:center;margin:6px 0 10px;padding:8px;border-left:3px solid #e7ba74;background:#120e06cc';
    el.innerHTML=art.map(a=>`<img alt="${esc(a.alt||'')}" src="${ART}${esc(a.img)}.webp" style="${a.round?'width:84px;height:84px;border-radius:50%;object-position:50% 0;'+(a.img.startsWith('mode-')?'object-view-box:inset(3% 28% 55% 28%)':''):'width:132px;height:88px'};object-fit:cover;border:1px solid #e7ba74">`).join('');
    for(const img of el.querySelectorAll('img'))img.onerror=()=>img.remove();
    host.before(el);R.cardChoice=host.firstElementChild;
  }
  function syncCard(){
    const el=document.getElementById('v79-places-card');if(!el)return;
    const host=document.getElementById('dialogueChoices');
    if(!host||document.getElementById('dialogueTitle')?.offsetParent===null||host.firstElementChild!==R.cardChoice)el.remove();
  }
  function staffArt(def){const st=T.staff[def.kind],img=STAFF_ART[def.kind];return st&&img?[{img,alt:st[0],round:true}]:[];}
  function choice(label,action,tone=''){return {label,tone,action:()=>setTimeout(()=>{try{action();}catch(e){err(e);}},0)};}
  const isRealZone=z=>!!z?.v52District;
  const interiorOf=z=>z?.places79&&BY_ID[z.places79]||null;
  function realZoneOf(cellId){
    const zones=soma()?.world?.zones;if(zones?.['geo:'+cellId]?.v52District)return zones['geo:'+cellId];
    try{return root.__SOMA_V52__?.zones?.().get(cellId)||null;}catch{return null;}
  }
  function route(cellId,label){try{return root.__SOMA_V45__?.setDestination?.('geo:'+cellId,label)===true;}catch(e){err(e);return false;}}

  /* ---------------- zones : enregistrement synchrone et construction ---------------- */
  function freshZone(def){
    const L=layout(def);
    return {id:zoneIdOf(def.id),district:def.district,type:def.type,title:def.name,subtitle:T.zoneSub(T.kinds[def.kind],def.cell),w:def.w,h:def.h,
      portals:[],colliders:[],interactables:[],actors:[],vehicles:[],animals:[],robots:[],clusters:[],roads:[],sidewalks:[],crosswalks:[],
      vehicleRoutes:[],waterRoutes:[],airRoutes:[],landingPads:[],roadblocks:[],reserved:[],portalRepairs:[],nightInteractables:[],static:null,
      spawn:{...L.spawn},indoor:true,v51Interior:true,v51ParentCellId:def.cell,places79:def.id,...(def.bench?{w79Bench:def.bench}:{})};
  }
  function registerZones(){
    const W=g('WORLD');if(!W?.zones)return false;
    for(const def of INTERIORS)if(!W.zones[zoneIdOf(def.id)])W.zones[zoneIdOf(def.id)]=freshZone(def);
    return true;
  }
  function tones(def){
    const C=g('C'),D=g('D'),d=D?.[def.district]||D?.station,base=d?.cBase||[.2,.24,.27],stone=d?.cStone||[.4,.4,.4],a=def.accent;
    const mix=(x,y,k)=>C?C.mix(x,y,k):x,mul=(x,k)=>C?C.mul(x,k):x;
    // Un canal >= 1,25 est émissif dans le shader natif : enseigne, écrans et rampes éclairent la pièce.
    return {metal:mix(base,[.52,.56,.6],.6),dark:mix(base,[.2,.21,.25],.6),wood:mix([.62,.44,.3],stone,.2),white:[.86,.88,.86],
      cloth:mix(a,[.5,.52,.56],.6),accent:a,glow:[a[0]*1.7,a[1]*1.7,a[2]*1.7],light:[1.6,1.52,1.36],
      floor:mix(mix(base,stone,.5),[.42,.4,.38],.6),wall:mix(mix(base,stone,.4),[.5,.48,.46],.5)};
  }
  // Boule facettée (peluches, capsules) : le constructeur natif n'a que boîtes et cylindres.
  function ball(geo,{x,y,z,r,c}){
    const U=r>.4?14:7,V=r>.4?9:4,p=(i,j)=>{const a=i/U*Math.PI*2,b=j/V*Math.PI,n=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];return [[x+n[0]*r,y+n[1]*r,z+n[2]*r],n];};
    const put=q=>geo.vertex(q[0],q[1],c);
    for(let i=0;i<U;i++)for(let j=0;j<V;j++){const a=p(i,j),b=p(i+1,j),d=p(i,j+1),e=p(i+1,j+1);if(j)[a,b,d].forEach(put);if(j<V-1)[b,e,d].forEach(put);}
  }
  function prizeRows(){
    const A=root.__SOMA_ARCADE79__,names={};if(!A?.records)return {rows:[],count:0,total:0};
    for(const k of ['GAMES','PRIZE','GACHA']){const m=root['__SOMA_ARCADE79_'+k+'__'];for(const [id,p] of Object.entries(m?.PRIZES||m?.claw?.PRIZES||{}))names[id]=p.name||id;}
    const games=A.records().games||{},rows=Object.keys(games).map(id=>[A.get(id)?.title||id,(games[id].prizes||[]).filter(p=>names[p]).map(p=>names[p])]).filter(r=>r[1].length);
    return {rows,count:rows.reduce((n,r)=>n+r[1].length,0),total:Object.keys(names).length};
  }
  function build(z){
    const def=BY_ID[z.places79],Geo=g('Geo'),L=layout(def,def.kind==='capture'?prizeRows().count:0),tone=tones(def);
    for(const k of ['colliders','clusters','roads','sidewalks','crosswalks','vehicleRoutes','waterRoutes','airRoutes','landingPads','roadblocks',
      'interactables','actors','robots','animals','vehicles'])z[k]=[];
    root.setupReserved?.(z);root.prepareAccess?.(z);
    const geo=new Geo();root.buildFloor(z,geo);
    // Sol clair et lambris posés devant les murs natifs (sans collision : la limite reste celle de la zone).
    geo.plane(0,-.02,0,z.w-.6,z.h-.6,tone.floor);
    for(const [x,zc,ww,dd] of [[0,-z.h/2+.5,z.w-1,.12],[0,z.h/2-.5,z.w-1,.12],[-z.w/2+.5,0,.12,z.h-1],[z.w/2-.5,0,.12,z.h-1]])geo.box(x,0,zc,ww,3.6,dd,tone.wall);
    /* Pose directe : `addSolid` refuse en silence tout meuble dans les zones réservées natives (allée centrale, bord de
     * salle), ce qui laissait des écrans sans borne. Le plan est déjà vérifié (murs, sortie, points) par les tests. */
    for(const s of L.solids){z.colliders.push(root.aabb(s.x,s.z,s.w,s.d,s.tag));geo.box(s.x,.05,s.z,s.w,s.h,s.d,tone[s.tone]||tone.metal);}
    for(const d of L.deco)geo.box(d.x,d.y,d.z,d.w,d.h,d.d,Array.isArray(d.tone)?d.tone:tone[d.tone]||tone.accent);
    for(const b of L.balls)ball(geo,b);
    const safe=(x,zc,r=.45)=>{try{return root.safePosition(z,{x,z:zc},r);}catch{return {x,z:zc};}};
    for(const p of L.points){
      if(p.type==='places79Cabinet'){const e=root.__SOMA_ARCADE79__?.get?.(p.arcadeId);if(!e)continue;const q=safe(p.x,p.z);
        z.interactables.push({id:`places79-${def.id}-${p.key}`,type:p.type,x:q.x,z:q.z,label:p.label&&p.options?p.label:T.cabinet(e.title),arcadeId:e.id,places79:def.id,...(p.options?{arcadeOptions:p.options}:{})});continue;}
      const q=safe(p.x,p.z);
      z.interactables.push({id:p.type.startsWith('v28')?`${p.type==='v28Bed'?'v28-bed':'v28-stash'}-places79`:`places79-${def.id}-${p.key}`,
        type:p.type,x:q.x,z:q.z,label:p.label,places79:def.id,...(p.service?{service:p.service}:{})});
    }
    const st=T.staff[def.kind];
    if(st)for(const [i,p] of L.staff.entries()){const q=safe(p.x,p.z);
      z.actors.push({id:`places79-staff-${def.id}-${i}`,places79Staff:def.id,name:st[0],role:st[1],x:q.x,z:q.z,homeX:q.x,homeZ:q.z,targetX:q.x,targetZ:q.z,
        vx:0,vz:0,heading:0,personality:'named',skin:hash(def.id)%6,coat:tone.cloth,adult:true,panic:0,phase:0,nightAnchored:true});}
    // Clients des salles d'arcade (venue-runtime.js) : même contrat d'acteur que l'équipe.
    for(const n of root.__SOMA_VENUE79__?.guests?.(def.id)||[])z.actors.push({...n,homeX:n.x,homeZ:n.z,targetX:n.x,targetZ:n.z,
      vx:0,vz:0,heading:0,personality:'named',skin:hash(n.id)%6,coat:tone.accent,adult:true,panic:0,phase:0,nightAnchored:true});
    root.buildAccessDecks?.(z,geo);root.finishAccess?.(z);
    z.spawn={...L.spawn};z.static=geo.v;z.places79Built=true;return z;
  }
  function installGlobal(name,make){
    const base=g(name);if(typeof base!=='function'||base.__places79)return base?.__places79===true;
    const w=make(base);w.__places79=true;root.__places79wrap=w;try{(0,eval)(`${name}=globalThis.__places79wrap`);}finally{delete root.__places79wrap;}
    return g(name)===w;
  }
  const buildWrapper=base=>function(z,...rest){
    if(z?.places79&&BY_ID[z.places79])return build(z);
    return base.call(this,z,...rest);};
  /* Le constructeur natif des coques v51 intercepte toute zone v51Interior quand il est en tête de la chaîne
   * buildZone (son installation peut suivre celle de ce runtime). On ne surenchérit pas sur la chaîne : la zone
   * est construite ici, directement, avant d'y entrer ; une zone montée en coque native est reconstruite. */
  function ensureBuilt(z){
    if(!z?.places79||!BY_ID[z.places79]||(z.static&&z.places79Built))return false;
    z.v51Built=false;build(z);return true;
  }
  function healInterior(z){
    if(R.busy||!interiorOf(z)||!z.static||z.places79Built)return;
    R.busy=true;
    try{ensureBuilt(z);soma().enterZone(z.id);}catch(e){err(e);}finally{R.busy=false;}
  }
  function install(){
    const I=R.installed;
    I.zones=registerZones();
    I.build=installGlobal('buildZone',buildWrapper);
    I.object=installGlobal('objectDialogue',base=>function(o,...rest){
      try{if(o?.type&&String(o.type).startsWith('places79')){objectHandler(o);return;}}catch(e){err(e);return;}
      return base.call(this,o,...rest);});
    I.npc=installGlobal('npcDialogue',base=>function(n,...rest){
      try{if(n?.places79Guest&&root.__SOMA_VENUE79__?.talk(n))return true;
        if(n?.places79Staff){root.__SOMA_VENUE79__?.staffTalk(n.id);staffDialogue(n.places79Staff);return true;}}catch(e){err(e);return true;}
      return base.call(this,n,...rest);});
    // Les deux rafraîchissements natifs de la ligne d'objectif (HUD et contrats v20) la vident quand rien n'est suivi.
    I.hud=installGlobal('updateHUD',base=>function(...args){
      const out=base.apply(this,args);try{paintObjective();}catch(e){err(e);}return out;});
    I.tracked=installGlobal('v20UpdateTrackedObjective',base=>function(...args){
      const out=base.apply(this,args);try{paintObjective();}catch(e){err(e);}return out;});
  }

  /* ---------------- portes dans les cellules réelles ---------------- */
  function freeNear(z,x,zc,seed,taken,ring=CONFIG.doorRing,seam=true){
    const blockedIn=soma()?.blockedIn,a0=(hash(seed)%12)/12*Math.PI*2;
    for(const d of ring)for(let k=0;k<12;k++){
      const a=a0+k/12*Math.PI*2,px=x+Math.sin(a)*d,pz=zc+Math.cos(a)*d;
      if(seam&&(Math.abs(px)>(z.w||250)/2-5||Math.abs(pz)>(z.h||250)/2-5))continue; // pas sur la couture de la cellule
      if(blockedIn&&blockedIn(z.id,px,pz,.42))continue;
      if(taken.some(o=>Math.hypot(o.x-px,o.z-pz)<CONFIG.clearance))continue;
      return {x:px,z:pz};
    }
    return null;
  }
  function landmarkInfo(id){const M=root.__SOMA_LANDMARKS79__;return M?.LANDMARKS?.find(l=>l.id===id)||M?.list?.().find(l=>l.id===id)||null;}
  /* Façades candidates d'une cellule réelle : milieu du plus long côté des premières empreintes de bâtiment (même
   * règle que les entrées d'immeuble natives v51, qui ne sont pas reconstruites après un rechargement : on ne
   * dépend donc pas d'elles, la porte reste au même endroit d'une session à l'autre). */
  function facadeEntries(z){
    const feet=Array.isArray(z.v50Footprints)?z.v50Footprints:[],out=[];
    const native=new Map(z.interactables.filter(o=>o.v51InteriorId&&o.v51SourceId).map(o=>[o.v51SourceId,o.v51Address||'']));
    for(let i=0;i<Math.min(6,feet.length);i++){
      const foot=feet[(i*3)%feet.length],ring=foot?.ring;if(!Array.isArray(ring)||ring.length<2)continue;
      let best=null;
      for(let k=0;k<ring.length;k++){const a=ring[k],b=ring[(k+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!best||len>best.len)best={a,b,len};}
      if(!best||!(best.len>0))continue;
      out.push({x:(best.a[0]+best.b[0])/2,z:(best.a[1]+best.b[1])/2,v51SourceId:String(foot.sourceId||''),v51Address:native.get(foot.sourceId)||''});
    }
    return out;
  }
  // Points voulus dans la cellule réelle courante : portes d'intérieur et points d'entrée d'acte.
  function wantedPoints(z){
    const cellId=z.v52CellId,key=z.id,cache=R.spots.get(key);
    const stands=new Map(z.interactables.filter(o=>o.type==='v79Landmark').map(o=>[o.landmarkId,o]));
    const entries=facadeEntries(z);
    const sig=[...stands.keys()].sort().join(',')+'|'+entries.length+'|'+entries.filter(e=>e.v51Address).length;
    if(cache&&cache.static===z.static&&cache.sig===sig)return cache.points;
    const out=[],taken=z.interactables.filter(o=>!o.places79Point).map(o=>({x:o.x,z:o.z}));
    const mine=[]; // façade : seuls mes propres points comptent, pour que la porte ne dépende pas des objets natifs présents
    const place=(x,zc,seed,ring,seam,own)=>{const p=freeNear(z,x,zc,seed,own?mine:taken,ring,seam);if(p){taken.push(p);mine.push(p);}return p;};
    for(const def of INTERIORS){
      if(def.cell!==cellId)continue;let p=null,src='';
      const st=def.landmark&&stands.get(def.landmark),lm=def.landmark&&landmarkInfo(def.landmark);
      if(st){p=place(st.x,st.z,'door:'+def.id);src=[lm?.realName,lm?.target].filter(Boolean).join(', ');}
      // Sans lieu du canon : devant une façade d'empreinte réelle de la cellule. Le milieu de façade est dans le mur ou
      // en bord de cellule : on prend la première (ordre stable) qui offre un point libre à côté.
      // Passes : au plus près et hors couture, puis un peu plus loin, puis en acceptant la couture de la cellule.
      for(const [ring,seam] of [[CONFIG.doorRing,true],[CONFIG.doorRingWide,true],[CONFIG.doorRing,false]])
        for(let i=0;!p&&i<entries.length;i++){const e=entries[(hash(def.id)+i)%entries.length];
          p=place(e.x,e.z,'door:'+def.id,ring,seam,true);if(p)src=`${e.v51Address||''}, ${e.v51SourceId||''}`.replace(/^, |, $/g,'');}
      if(!p&&z.spawn){p=place(z.spawn.x,z.spawn.z,'door:'+def.id);src='';}
      if(p)out.push({id:'places79-door-'+def.id,type:'places79Door',places79Point:true,interior:def.id,x:p.x,z:p.z,label:T.enter(def.name),source:src});
    }
    for(const a of ACTS){
      if(a.cell!==cellId)continue;const st=stands.get(a.landmark);
      const p=st?place(st.x,st.z,'act:'+a.n):z.spawn?place(z.spawn.x,z.spawn.z,'act:'+a.n):null;
      if(p)out.push({id:'places79-act-'+a.n,type:'places79Act',places79Point:true,act:a.n,x:p.x,z:p.z,label:T.actPoint(a.n,T.acts[a.n].title)});
    }
    R.spots.set(key,{static:z.static,sig,points:out});
    return out;
  }
  function syncPoints(){
    const z=soma()?.zone;if(!z?.interactables)return;
    if(!isRealZone(z)||!z.static){R.entry=null;return;}
    const want=wantedPoints(z),ids=new Set(want.map(o=>o.id).filter(Boolean));
    if(z.interactables.some(o=>o.places79Point&&!ids.has(o.id)))z.interactables=z.interactables.filter(o=>!o.places79Point||ids.has(o.id));
    for(const o of want){
      const old=z.interactables.find(x=>x.id===o.id);if(old)Object.assign(old,o);else z.interactables.push({...o});}
  }

  /* ---------------- entrer / sortir ---------------- */
  function statusCtx(){const s=S();return {busy:R.busy,alive:(s?.health||0)>0&&!s?.recovery?.pending,driving:!!s?.driving,hour:Number(s?.time)||0};}
  function enter(id){
    const def=BY_ID[id],s=soma(),z=s?.zone;if(!def||!z)return {ok:false,reason:T.refusalAlive};
    const why=doorRefusal(def,statusCtx());if(why){say(why,3.5);return {ok:false,reason:why};}
    if(!isRealZone(z)||z.v52CellId!==def.cell)return {ok:false,reason:T.refusalAlive};
    const cam=s.camera,pose={x:cam.x,z:cam.z,yaw:cam.yaw};
    R.busy=true;
    try{
      const inner=s.world?.zones?.[zoneIdOf(id)];if(inner&&def.kind==='capture')inner.places79Built=false; // l'étagère suit les lots gagnés
      ensureBuilt(inner);
      const ok=s.enterZone(zoneIdOf(id));
      if(ok){write(enterRecord(rec(),id,pose));persist();try{root.closeModals?.();}catch{}say(T.entered(def.name),3);}
      return {ok:!!ok,zone:zoneIdOf(id)};
    }finally{R.busy=false;}
  }
  function placeCamera(z,pose){
    const cam=soma().camera;let p=pose;try{p=root.safePosition(z,pose,.38);}catch{}
    cam.x=p.x;cam.z=p.z;cam.yaw=finite(pose.yaw)?pose.yaw:cam.yaw;cam.pitch=0;
    try{root.__SOMA_TERRAIN56__?.poseCamera?.();}catch{}
    const st=S();if(st)st.lastOnFoot={zone:z.id,x:cam.x,z:cam.z,yaw:cam.yaw};
  }
  async function leave(){
    const s=soma(),def=interiorOf(s?.zone);if(!def)return {ok:false};
    if(R.busy)return {ok:false,reason:T.refusalBusy};
    const r=rec(),pose=r.inside&&r.inside.id===def.id?{x:r.inside.x,z:r.inside.z,yaw:r.inside.yaw+Math.PI}:null;
    R.busy=true;
    try{
      let parent=realZoneOf(def.cell),ok=false;
      if(parent)ok=s.enterZone(parent.id,null,pose||parent.spawn);
      else{ok=!!(await root.__SOMA_V54__?.enter?.(def.cell));parent=s.zone;if(ok&&pose)placeCamera(parent,pose);}
      if(ok){if(pose)placeCamera(s.zone,pose);write(leaveRecord(rec()));persist();try{root.closeModals?.();}catch{}say(T.left(def.cell),3);}
      return {ok:!!ok,cell:def.cell,pose};
    }catch(e){err(e);return {ok:false,reason:String(e?.message||e)};}
    finally{R.busy=false;}
  }
  function doorDialogue(o){
    const def=BY_ID[o.interior];if(!def)return false;
    const open=openAt(def,Number(S()?.time)||0);
    return show(def.name,[def.desc,T.doorLine(T.fictionNote,o.source),T.hoursLine(hoursText(def)),...(open?[]:[T.closed(def.name,hoursText(def))])],
      [...(open?[choice(T.enterGo,()=>enter(def.id),'intérieur')]:[]),{label:T.outside}],T.fiction,T.kinds[def.kind].toUpperCase(),[{img:interiorArt(def),alt:def.name}]);
  }
  function exitDialogue(){
    const def=interiorOf(soma()?.zone);if(!def)return false;
    return show(T.exitTitle,[T.exitLine(def.cell)],[choice(T.exitGo,()=>leave()),{label:T.stay}],def.name,T.fiction.toUpperCase());
  }

  /* ---------------- services ---------------- */
  function charge(price){const s=S();if(!s||!(s.credits>=price))return false;s.credits-=price;R.bought=true;return true;}
  function maxHealth(){try{return Number(g('v27Stats')?.().maxHealth)||100;}catch{return 100;}}
  function heal(){
    const s=S(),p=healPlan(Number(s.health)||0,maxHealth(),Number(s.credits)||0);
    if(!p.ok){say(p.reason,3);return p;}
    if(!charge(p.price))return {ok:false,reason:T.poor(p.price)};
    s.health=p.health;persist();say(T.healDone(Math.round(p.health)),3);return p;
  }
  function drink(){
    const s=S(),p=drinkPlan(rec(),day(),Number(s.credits)||0,s.tension);
    if(!p.ok){say(p.reason,3);return p;}
    if(!charge(p.price))return {ok:false,reason:T.poor(p.price)};
    s.tension=p.tension;write(p.rec);persist();say(T.drinkDone(CONFIG.drinkTension),3);return {ok:true,price:p.price,tension:p.tension};
  }
  function payDebt(){
    const s=S(),p=debtPlan(s.debt,Number(s.credits)||0);
    if(!p.ok){say(p.reason,3);return p;}
    if(!charge(p.price))return {ok:false,reason:T.poor(p.price)};
    s.debt=p.debt;persist();say(T.debtDone(p.debt),3);return p;
  }
  function openBench(){
    const W=root.__SOMA_WORKSHOP79__;if(!W?.open){say(T.benchNone,3);return false;}
    try{root.openModal?.('pause');return W.open()!==false;}catch(e){err(e);return false;}
  }
  function openWardrobe(){
    const A=root.__SOMA_ARSENAL79__;if(!A?.openWardrobe){say(T.wardrobeNone,3);return false;}
    try{root.openModal?.('pause');return A.openWardrobe()!==false;}catch(e){err(e);return false;}
  }
  function openCabinet(id,options){
    const A=root.__SOMA_ARCADE79__;if(!A?.open){say(T.arcadeNone,3);return {ok:false};}
    let res;try{res=A.open(id,{closeMenus:true,options});}catch(e){err(e);res={refusal:String(e?.message||e)};}
    if(res!==true){say(res?.refusal||T.arcadeNone,4);return {ok:false,reason:res?.refusal};}
    return {ok:true};
  }
  function rumourPool(){
    const out=[],O=root.__SOMA_OPERATIONS79__,P=root.__SOMA_PEOPLE79__;
    try{for(const op of O?.OPS||[]){const st=O.status(op.id);if(st?.status!=='available'||st.lock)continue;const pl=O.PLACES?.[op.brief];
      if(pl)out.push({id:'op:'+op.id,kind:'op',title:op.title,place:pl.name,cell:pl.cell});}}catch(e){err(e);}
    try{const r=P?.record?.();for(const ch of P?.CHARS||[]){const c=r?.chars?.[ch.id];if(c&&c.stage!=='unmet')continue;if(P.isAbsent&&c&&P.isAbsent(c,day()))continue;
      out.push({id:'char:'+ch.id,kind:'char',name:ch.name,job:ch.job,where:ch.where,cell:ch.cell});}}catch(e){err(e);}
    return out;
  }
  function rumours(){return rumoursFor(day(),rumourPool());}
  function rumourDialogue(){
    const list=rumours(),lines=list.length?list.map(x=>x.kind==='op'?T.rumourOp(x.title,x.place,x.cell):T.rumourChar(x.name,x.job,x.where,x.cell)):[T.rumourNone];
    return show(T.board,lines,[...list.map(x=>choice(T.rumourRoute(x.kind==='op'?x.place:x.name),()=>{
      const n=x.kind==='op'?x.place:x.name;say(route(x.cell,n)?T.routed(n):T.routeFail,3);})),{label:T.close}],BY_ID.bar.name,T.fiction.toUpperCase());
  }
  function serviceDialogue(kind,defId){
    const def=BY_ID[defId]||interiorOf(soma()?.zone),s=S();if(!def||!s)return false;
    const mood=T.kinds[def.kind].toUpperCase(),st=T.staff[def.kind],meta=st?`${st[0]} · ${st[1]}`:def.name,art=[...staffArt(def),{img:interiorArt(def),alt:def.name}];
    if(kind==='clinic'){const m=maxHealth();
      return show(def.name,[T.staffLines.clinique,T.healOffer(CONFIG.healPrice,Math.round(s.health||0),Math.round(m)),T.fictionNote],
        [choice(T.healDo(CONFIG.healPrice),heal,'soins'),choice(T.benchOpen,openBench,'atelier'),{label:T.close}],meta,mood,art);}
    if(kind==='bench'){const W=root.__SOMA_WORKSHOP79__;let here=[];try{here=W?.here?.()||[];}catch(e){err(e);}
      return show(def.name,[T.staffLines[def.kind]||'',W?T.benchLine(here.map(k=>W.INSTALLATIONS?.[k]?.label||k).join(', ')||'—'):T.benchNone].filter(Boolean),
        [...(W?[choice(T.benchOpen,openBench,'atelier')]:[]),{label:T.close}],meta,mood,art);}
    if(kind==='bar')return show(def.name,[T.staffLines.bar,T.drinkOffer(CONFIG.drinkPrice,CONFIG.drinkTension)],
      [choice(T.drinkDo(CONFIG.drinkPrice),drink,'comptoir'),choice(T.rumourAsk,rumourDialogue,'rumeurs'),{label:T.close}],meta,mood,art);
    if(kind==='rumours')return rumourDialogue();
    if(kind==='office')return show(def.name,[T.staffLines.bureau,T.debtOffer(CONFIG.debtPrice,CONFIG.debtCut,Math.round(Number(s.debt)||0))],
      [choice(T.terminal,()=>actsDialogue(def),'dossiers'),choice(T.debtDo(CONFIG.debtPrice),payDebt,'recours'),{label:T.close}],meta,mood,art);
    if(kind==='acts')return actsDialogue(def);
    if(kind==='wardrobe'){openWardrobe();return true;}
    if(kind==='shelf'){const r=rec(),F=actFacts(),v=INTERIORS.filter(d=>r.visits[d.id]).map(d=>`${d.name} (${r.visits[d.id]})`),
      a=ACTS.filter(x=>actStatus(x.n,F).complete).map(x=>`Acte ${ROMAN[x.n]}`);
      return show(T.shelf,[T.homeLine,v.length||a.length?T.shelfLine(v.join(', ')||'—',a.join(', ')||'—'):T.shelfEmpty],[{label:T.close}],def.name,mood,art);}
    if(kind==='arcade'){const hall=HALL.map(m=>root.__SOMA_ARCADE79__?.get?.(m[0])).filter(Boolean);return show(def.name,[T.staffLines.arcade,hall.map(e=>e.title).join(' · ')],
      [...hall.slice(0,6).map(e=>choice(T.cabinet(e.title),()=>openCabinet(e.id),'borne')),{label:T.close}],meta,mood,art);}
    if(kind==='prizes'){const P=prizeRows();
      return show(def.name,[T.staffLines.capture,T.prizeCount(P.count,P.total),...(P.rows.length?P.rows.map(([m,l])=>T.prizeRow(m,l.join(', '))):[T.prizeNone])],[{label:T.close}],meta,mood,art);}
    return false;
  }
  function staffDialogue(defId){
    const kind={clinique:'clinic',bar:'bar',atelier:'bench',arcade:'arcade',bureau:'office',capture:'prizes'}[defId];
    return kind?serviceDialogue(kind,defId):false;
  }
  function objectHandler(o){
    if(o.type==='places79Door')return doorDialogue(o);
    if(o.type==='places79Exit')return exitDialogue();
    if(o.type==='places79Act')return actDialogue(o.act);
    if(o.type==='places79Cabinet')return openCabinet(o.arcadeId,o.arcadeOptions);
    if(o.type==='places79Service')return serviceDialogue(o.service,o.places79);
    return false;
  }

  /* ---------------- actes : faits lus chez les propriétaires ---------------- */
  function actFacts(){
    const out={},s=S();
    try{const V25=g('V25_DATA'),c=s?.campaign25||{},done=new Set(c.completed||[]),ms=V25?.missions||[];
      const pack=(list,locked)=>{const act=list.find(m=>m.id===c.active),next=list.find(m=>!done.has(m.id));
        return {done:list.filter(m=>done.has(m.id)).length,total:list.length,locked,desk:V25?.deskZone||'station-exterior',
          active:act?{title:act.title,step:act.complexName||'',zone:act.entryZone}:null,next:next?{title:next.title}:null};};
      const a1=ms.filter(m=>!m.v32Act2),a2=ms.filter(m=>m.v32Act2);
      out[1]=pack(a1,false);out[2]=pack(a2,a1.some(m=>!done.has(m.id)));
    }catch(e){err(e);}
    try{const V=root.__SOMA_V45__,st=V?.state?.().operations||{},ops=V?.operations||[];
      const pack=(list,lockedIf)=>{const act=list.find(o=>['active','return'].includes(st[o.id]?.status)),next=list.find(o=>st[o.id]?.status==='available'),r=act&&st[act.id];
        return {done:list.filter(o=>st[o.id]?.status==='done').length,total:list.length,locked:lockedIf(list),desk:'station-exterior',
          active:act?{title:act.title,step:r.status==='return'?'':act.steps[r.step]?.label||'',zone:r.status==='return'?'station-exterior':act.steps[r.step]?.zone}:null,
          next:next?{title:next.title}:null};};
      out[3]=pack(ops.filter(o=>o.act!==4),()=>false);
      out[4]=pack(ops.filter(o=>o.act===4),list=>list.length>0&&list.every(o=>st[o.id]?.status==='locked'));
    }catch(e){err(e);}
    for(const [n,api] of [[5,root.__SOMA_V51__],[6,root.__SOMA_V52__]]){
      try{const ms=api?.missions?.missions||[],G=api?.state?.().global||{},done=new Set(G.completedMissions||[]),next=ms.find(m=>!done.has(m.id));
        out[n]={done:ms.filter(m=>done.has(m.id)).length,total:ms.length,locked:false,next:next?{title:next.title}:null};}catch(e){err(e);}
    }
    return out;
  }
  function factsCached(){const t=nowS();if(!R.facts||t-R.factsAt>2){R.facts=actFacts();R.factsAt=t;}return R.facts;}
  function zoneTitle(id){return soma()?.world?.zones?.[id]?.title||id;}
  function dive(n){
    const a=ACT[n],s=soma(),z=s?.zone;if(!a||!z)return {ok:false,reason:T.refusalAlive};
    const c=statusCtx();if(c.busy)return {ok:false,reason:T.refusalBusy};
    if(!c.alive||c.driving){const why=c.driving?T.refusalDriving:T.refusalAlive;say(why,3);return {ok:false,reason:why};}
    if(a.mode==='real'){const api=n===5?root.__SOMA_V51__:root.__SOMA_V52__;
      try{api?.open?.('missions');}catch(e){err(e);return {ok:false};}
      markSeen(n);return {ok:true,mode:'real'};}
    if(!isRealZone(z))return {ok:false,reason:T.refusalAlive};
    const target=actTarget(n,actFacts());
    if(!target||!s.world?.zones?.[target]){say(T.diveFail,3);return {ok:false,reason:T.diveFail};}
    const cam=s.camera,pose={x:cam.x,z:cam.z,yaw:cam.yaw},cellId=z.v52CellId;
    R.busy=true;
    try{
      const ok=s.enterZone(target);
      if(ok){const r=rec();r.dive={act:n,cell:cellId,...pose};if(!r.seen.includes(n))r.seen.push(n);write(r);persist();
        try{root.closeModals?.();}catch{}say(T.dived(n,zoneTitle(target)),3.5);}
      return {ok:!!ok,zone:target,mode:'dive'};
    }finally{R.busy=false;}
  }
  function markSeen(n){const r=rec();if(!r.seen.includes(n)){r.seen.push(n);write(r);persist();}}
  function actDialogue(n){
    const a=ACT[n];if(!a)return false;
    const F=actFacts(),target=actTarget(n,F),here=soma()?.zone?.v52CellId===a.cell,st=actStatus(n,F);
    const choices=[];
    if(here&&a.mode==='dive'&&target&&soma()?.world?.zones?.[target])choices.push(choice(T.actDive(zoneTitle(target)),()=>dive(n),'cyberespace'));
    if(a.mode==='real'&&here)choices.push(choice(T.actOpen,()=>dive(n),'registre'));
    if(!here)choices.push(choice(T.actRoute,()=>say(route(a.cell,a.place)?T.routed(a.place):T.routeFail,3),'itinéraire'));
    choices.push({label:T.close});
    markSeen(n);
    return show(T.acts[n].title,actLines(n,F,target?zoneTitle(target):''),choices,`${T.actKicker(n)} · ${st.done}/${st.total}`,T.actMood,[{img:actArt(a),alt:a.place}]);
  }
  function actsDialogue(def){
    const F=actFacts(),cur=currentAct(F);
    const lines=ACTS.map(a=>{const s=actStatus(a.n,F);
      return `${a.n===cur?'▶ ':''}Acte ${ROMAN[a.n]} · ${T.acts[a.n].title} — ${s.complete?'clos':s.locked?'fermé':`${s.done}/${s.total}`} · ${a.place} (${a.cell})`;});
    return show(T.terminal,lines,[...ACTS.map(a=>choice(`Acte ${ROMAN[a.n]} · ${T.acts[a.n].title}`,()=>actDialogue(a.n),'dossier')),{label:T.close}],def?.name||'',T.actMood);
  }
  // Retour d'une plongée d'acte : dès que la zone redevient la cellule réelle de départ, la pose est rendue.
  function trackDive(z){
    const r=rec();if(!r.dive||!isRealZone(z))return;
    if(!z.static)return;
    const d=r.dive;r.dive=null;write(r);
    if(z.v52CellId===d.cell){placeCamera(z,{x:d.x,z:d.z,yaw:d.yaw});say(T.returned(d.act,ACT[d.act].place),3.5);}
    persist();
  }
  // Rechargement à l'intérieur : la zone intérieure n'est pas restaurée par la cellule ; on rend la porte.
  function trackInside(z){
    const r=rec();if(!r.inside)return;
    const def=BY_ID[r.inside.id];
    if(interiorOf(z)===def)return;
    if(R.busy)return;
    if(isRealZone(z)&&!z.static)return;
    const p=r.inside;r.inside=null;write(r);
    if(isRealZone(z)&&z.v52CellId===def.cell){placeCamera(z,{x:p.x,z:p.z,yaw:p.yaw+Math.PI});say(T.restored,3);}
    persist();
  }

  /* ---------------- première heure guidée ---------------- */
  function uiOpen(){return !!g('activeDialogue')||!!document.querySelector('.modal.open');}
  function nearestCounter(z,cam){
    const def=BY_ID.bar;if(interiorOf(z)===def)return {name:T.counterHere,cell:def.cell,d:null};
    const o=isRealZone(z)&&z.interactables.find(x=>x.type==='places79Door'&&x.interior==='bar');
    return {name:def.name,cell:def.cell,d:o?Math.round(Math.hypot(o.x-cam.x,o.z-cam.z)):null};
  }
  // Panneau piratable (non encore piraté) le plus proche de la zone courante, lu chez billboards79.
  function nearestAd(z,cam){
    let best=null;
    try{for(const it of root.__SOMA_BILLBOARDS79__?.list?.()||[]){if(!it.hackable||it.hacked||(it.zoneId&&it.zoneId!==z.id))continue;
      const d=Math.hypot(it.x-cam.x,it.z-cam.z);if(!best||d<best.d)best={d:Math.round(d),name:it.title||''};}}catch(e){err(e);}
    return best;
  }
  function nearestPerson(z,cam){
    const P=root.__SOMA_PEOPLE79__;let best=null;
    for(const a of z?.actors||[]){if(!a.people79Id)continue;const d=Math.hypot(a.x-cam.x,a.z-cam.z);if(!best||d<best.d)best={name:a.name,cell:z.v52CellId,d:Math.round(d)};}
    if(best)return best;
    const first=(P?.CHARS||[]).find(c=>c.cell===z?.v52CellId)||(P?.CHARS||[]).find(c=>c.cell==='V52-MC-42')||P?.CHARS?.[0];
    return first?{name:first.name,cell:first.cell,d:null}:null;
  }
  function guideFacts(key){
    const f={moved:R.moved,bought:R.bought,deck:R.deckSeen,hacked:false,talked:false,codex:R.codexSeen};
    try{if(key==='hack'){const n=Number(root.__SOMA_NETRUN79__?.snapshot?.().counts?.completed)||0;
      if(R.base.hack==null)R.base.hack=n;f.hacked=n>R.base.hack;}}catch(e){err(e);}
    try{if(key==='talk'){const chars=root.__SOMA_PEOPLE79__?.record?.().chars||{};f.talked=Object.values(chars).some(c=>c&&c.stage&&c.stage!=='unmet');}}catch(e){err(e);}
    return f;
  }
  function resetGuideWatch(){R.moved=0;R.bought=false;R.deckSeen=false;R.codexSeen=false;R.base={};R.lastPos=null;R.credits=null;}
  function tickGuide(z,cam){
    const s=S();let r=rec();
    if(r.guide.status==='none'){
      // Décidé une seule fois par continuité chargée, à la première arrivée dans Marseille réelle.
      if(R.guideChecked===s||!isRealZone(z))return;
      R.guideChecked=s;
      if(!isNewContinuity(s))return;
      r=guideStart(r);write(r);persist();resetGuideWatch();say(T.guideStart,5);
    }
    if(r.guide.status!=='active')return;
    const key=GUIDE_STEPS[r.guide.step],t=nowS();
    // Observations des actions réelles (jamais pendant une pause pour le déplacement).
    if(R.lastPos&&R.lastPos.zone===z.id&&!paused()&&!s.driving&&isRealZone(z)){const d=Math.hypot(cam.x-R.lastPos.x,cam.z-R.lastPos.z);if(d<CONFIG.stepMax)R.moved+=d;}
    R.lastPos={zone:z.id,x:cam.x,z:cam.z};
    if(uiOpen())R.uiAt=t;
    if(R.credits!=null&&s.credits<R.credits-.5&&t-R.uiAt<=CONFIG.buyWindow&&key==='buy')R.bought=true;
    R.credits=s.credits;
    if(key==='deck'&&document.getElementById('cyberdeck27')?.classList.contains('open'))R.deckSeen=true;
    if(key==='codex'&&root.__SOMA_CODEX79__?.isOpen?.())R.codexSeen=true;
    if(key!=='buy')R.bought=false;
    const out=guideAdvance(r,guideFacts(key));
    if(out.advanced){write(out.rec);persist();resetGuideWatch();say(out.done?T.guideDone:T.guideStep(T.guideNames[out.advanced]),out.done?5:3);}
  }
  function skipGuide(){
    const r=rec();if(r.guide.status!=='active'&&r.guide.status!=='none')return false;
    write(guideSkip(r));persist();say(T.guideSkipped,4);syncButton();return true;
  }
  function syncButton(){
    const actions=document.querySelector('#pause .actions');if(!actions)return;
    let b=document.getElementById('places79SkipButton');
    if(!b){b=document.createElement('button');b.id='places79SkipButton';b.type='button';b.textContent=T.guideButton;b.dataset.v66Category='explore';
      b.onclick=()=>skipGuide();actions.appendChild(b);}
    b.hidden=rec().guide.status!=='active';
  }

  /* ---------------- objectif suivi (HUD natif) ---------------- */
  function computeObjective(z,cam){
    const r=rec(),real=isRealZone(z);
    if(!z||(!real&&!interiorOf(z)&&!r.dive&&r.guide.status!=='active'))return '';
    const key=r.guide.status==='active'?GUIDE_STEPS[r.guide.step]:null;
    const F=factsCached(),n=currentAct(F),o=real&&n?z.interactables.find(x=>x.id==='places79-act-'+n):null;
    R.entry=o?{act:n,d:Math.hypot(o.x-cam.x,o.z-cam.z)}:null;
    return objectiveText(r,{real:real||!!interiorOf(z),cell:z.v52CellId||z.v51ParentCellId||null,moved:R.moved,facts:F,entry:R.entry,
      counter:key==='buy'?nearestCounter(z,cam):null,person:key==='talk'?nearestPerson(z,cam):null,ad:key==='hack'?nearestAd(z,cam):null});
  }
  // Écrit dans l'élément natif seulement quand aucun objectif natif (contrat, incident) n'y est affiché.
  function paintObjective(){
    const el=document.getElementById('trackedObjective');if(!el)return;
    const text=R.objective;let mine=el.dataset.places79==='1';
    if(mine&&!el.hidden&&el.textContent!==R.painted){delete el.dataset.places79;mine=false;} // un propriétaire natif vient d'écrire
    if(!text||S()?.trackedContract||(!el.hidden&&!mine)){if(mine){delete el.dataset.places79;if(!S()?.trackedContract&&el.textContent===R.painted)el.hidden=true;}return;}
    if(el.textContent!==text)el.textContent=text;
    el.hidden=false;el.dataset.places79='1';R.painted=text;
  }

  /* ---------------- Codex ---------------- */
  function codexPage(){
    const r=rec(),F=actFacts(),cur=currentAct(F);
    const rows=INTERIORS.map(d=>`<li><img alt="" src="${ART}${interiorArt(d)}.webp" onerror="this.remove()" style="float:left;width:120px;height:80px;object-fit:cover;margin:0 10px 6px 0;border:1px solid #e7ba74"><b>${esc(d.name)}</b> · ${esc(T.kinds[d.kind])} <span class="v79-tag prop">${esc(T.fiction)}</span><br>
<small>Cellule réelle ${esc(d.cell)}${d.landmark?` · façade : ${esc(landmarkInfo(d.landmark)?.name||d.landmark)}`:' · façade d’une empreinte de la cellule'} · ${esc(hoursText(d))} · ${esc(T.codexVisited(r.visits[d.id]||0))}</small><br>${esc(d.desc)}${T.staff[d.kind]&&STAFF_ART[d.kind]?`<br><small><img alt="" src="${ART}${STAFF_ART[d.kind]}.webp" onerror="this.remove()" style="width:28px;height:28px;border-radius:50%;object-fit:cover;vertical-align:middle;margin-right:6px">${esc(T.staff[d.kind][0])} · ${esc(T.staff[d.kind][1])}</small>`:''}<br style="clear:both"></li>`).join('');
    const acts=ACTS.map(a=>{const s=actStatus(a.n,F);
      return `<li><b>${a.n===cur?'▶ ':''}Acte ${ROMAN[a.n]} · ${esc(T.acts[a.n].title)}</b> — ${s.complete?'clos':s.locked?'fermé':`${s.done}/${s.total}`}<br>
<small>${esc(a.place)} · cellule ${esc(a.cell)} · ${a.mode==='dive'?'mène au cyberespace et ramène au point d’entrée':'se joue dans Marseille réelle'}</small><br>${esc(T.acts[a.n].step)}</li>`;}).join('');
    return `<h3>${esc(T.codexTitle)}</h3><p>${esc(T.codexLead)}</p><ul>${rows}</ul>
<h3>${esc(T.codexActs)}</h3><ul>${acts}</ul>
<h3>${esc(T.codexGuide)}</h3><p>${esc(T.guideState[r.guide.status])}${r.guide.status==='active'?` · ${esc(T.guideTag(r.guide.step+1,GUIDE_STEPS.length))} : ${esc(T.guideNames[GUIDE_STEPS[r.guide.step]])}`:''}</p>`;
  }
  function registerAll(){
    const Cx=root.__SOMA_CODEX79__,BI=root.__SOMA_BIBLE79__,I=R.installed;
    if(Cx?.registerPage&&!I.codex)try{Cx.registerPage({id:'interieurs',label:T.codexLabel,small:T.codexSmall,render:codexPage});I.codex=true;}catch(e){err(e);}
    if(BI?.addCanonSection&&!I.canon)try{BI.addCanonSection(canonSection());I.canon=true;}catch(e){err(e);}
    if(!I.build||!I.object||!I.npc||!I.hud||!I.tracked)try{install();}catch(e){err(e);}
  }
  function tick(){
    const s=soma(),z=s?.zone,cam=s?.camera,st=S();if(!z||!cam||!st)return;
    if(st!==R.stateRef){R.stateRef=st;resetGuideWatch();R.facts=null;}
    registerAll();healInterior(z);syncPoints();syncButton();syncCard();
    if(root.__SOMA_BOOTING__)return;
    const boot=document.getElementById('boot'),booting=!!boot&&getComputedStyle(boot).display!=='none'&&!boot.classList.contains('hidden');
    if(booting){R.objective='';paintObjective();return;}
    trackInside(z);trackDive(z);tickGuide(z,cam);
    R.objective=computeObjective(z,cam);paintObjective();
  }
  function setup(){
    if(!soma()?.state||!document.body){setTimeout(setup,150);return;}
    registerAll();
    // Un achat se fait dans un dialogue ou un panneau : le dernier clic sur un bouton date la fenêtre d'achat.
    document.addEventListener('click',e=>{if(e.target?.closest?.('button'))R.uiAt=nowS();},true);
    setInterval(()=>{try{tick();}catch(e){err(e);}},250);
  }
  const API={version:VERSION,FLAG,CONFIG,T,INTERIORS,ACTS,GUIDE_STEPS,CAPTURE,GACHA,GACHA_NAMES,HALL,FOOTPRINT,ZONE_PREFIX,zoneIdOf,ART,STAFF_ART,interiorArt,actArt,
    fresh,normalize,openAt,hoursText,doorRefusal,enterRecord,leaveRecord,layout,healPlan,drinkPlan,debtPlan,rumoursFor,
    actStatus,currentAct,actTarget,actLines,isNewContinuity,guideStart,guideSkip,guideStepDone,guideAdvance,guideText,objectiveText,canonSection,hash,
    record:()=>rec(),enter,leave,door:id=>{const o=soma()?.zone?.interactables?.find(x=>x.type==='places79Door'&&x.interior===id);return o?{id:o.id,x:o.x,z:o.z,label:o.label,source:o.source}:null;},
    points:()=>(soma()?.zone?.interactables||[]).filter(o=>String(o.type||'').startsWith('places79')||o.places79).map(o=>({id:o.id,type:o.type,x:o.x,z:o.z,label:o.label,service:o.service||null,act:o.act||null})),
    /* Outils partagés avec le registre des lieux ajoutés (spaces-runtime.js). */
    kit:{isRealZone,realZoneOf,facadeEntries,freeNear,placeCamera,landmarkInfo,ring:CONFIG.doorRing,ringWide:CONFIG.doorRingWide},route,
    dialogue:show,prizeCount:()=>prizeRows().count,service:serviceDialogue,heal,drink,payDebt,rumours,openBench,openWardrobe,openCabinet,
    acts:()=>{const F=actFacts();return ACTS.map(a=>({...a,title:T.acts[a.n].title,...actStatus(a.n,F),target:actTarget(a.n,F)}));},
    current:()=>currentAct(actFacts()),act:actDialogue,dive,skipGuide,objective:()=>R.objective,
    guide:()=>({...rec().guide,key:rec().guide.status==='active'?GUIDE_STEPS[rec().guide.step]:null,moved:R.moved}),
    snapshot:()=>({owner:'soma-v79-places',version:VERSION,newPersistenceDomain:false,recordOwner:`state.flags["${FLAG}"]`,
      zoneOwner:'WORLD.zones + constructeur natif ; contrat v51Interior/v51ParentCellId',homeOwner:'type natif v28-hideout (lit v28, réserve v28/v29)',
      actOwners:'campaign25 (I, II), v45 (III, IV), v51 (V), v52 (VI)',objectiveOwner:'#trackedObjective (HUD natif)',
      installed:{...R.installed},zone:soma()?.zone?.id||null,interior:interiorOf(soma()?.zone)?.id||null,record:rec(),objective:R.objective,errors:R.errors.slice()})};
  if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
  root.__SOMA_PLACES79__=API;
  // Synchrone : les zones doivent exister avant la restauration de la sauvegarde (state.zone) au DOMContentLoaded.
  try{install();}catch(e){err(e);}
  setup();
})(typeof window!=='undefined'?window:globalThis);
