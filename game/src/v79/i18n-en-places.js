/* SOMA v79 i18n — English dictionary: places (six fictional visitable interiors, doors and opening hours, clinic,
 * bar, workshop, refuge room, arcade and duty-office services, rumor board, entry points of the six acts, guided
 * first hour, Codex page « Intérieurs », canon section). French source strings are the keys.
 * The first register() call holds the fixed strings and their patterns; the second one holds the lines the runtime
 * assembles from a name (an interior, an act, an operation, a character, a cabinet), composed with the entries the
 * other dictionaries already own so that one French name never gets two English names.
 * The KŌSA support of Act IV (act4-runtime.js) is already translated by i18n-en-core.js and is not repeated here.
 * Neither are the refusals the runtime shares word for word with other runtimes (transition under way, state,
 * open menu, missing cyberspace zone, cabinets not installed): their dictionaries own them.
 * An interior is a game set, never the inside of the real building: the English keeps the word « fictional ». */
(function(root){
  'use strict';
  const I=root.__SOMA_I18N79__;if(!I)return;
  const T=s=>I.translate(s,'en');
  const rx=s=>s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');
  /* Pattern helper: the French side is written as shown, with {n} an integer, {d} a decimal number, {c} a cell
   * code, {s} a name (never across a « · », « — » or « | » separator: a segmented line stays segmented) and {t} a
   * title (may hold « — », never « · » nor a line break). */
  const GROUP={n:'(\\d+)',d:'([\\d.,]+)',c:'([A-Z0-9-]+)',s:'([^·—|\\n]+?)',t:'((?:(?! · |\\n).)+?)'};
  const re=fr=>'^'+fr.split(/(\{[ndcst]\})/).map(part=>/^\{[ndcst]\}$/.test(part)?GROUP[part[1]]:rx(part)).join('')+'$';
  const shift=(en,by)=>en.replace(/\$(\d+)/g,(m,k)=>'$'+(+k+by));

  /* ================= fixed strings ================= */
  const rules=[];
  const pat=(fr,en)=>rules.push([re(fr),en]);
  const NOTE_FR='Décor de jeu : il ne décrit pas l’intérieur du bâtiment réel.';
  const NOTE_EN='A game set: it does not depict the inside of the real building.';
  const FIXED={
    /* ---------- fiction label, doors ---------- */
    'Intérieur fictif':'Fictional interior',
    'INTÉRIEUR FICTIF':'FICTIONAL INTERIOR',
    'intérieur fictif':'fictional interior',
    [NOTE_FR]:NOTE_EN,
    'Sortie':'Exit',
    'Sortir':'Leave',
    'Rester':'Stay',
    'Revenir':'Go back',
    'Rester dehors':'Stay outside',
    [`Porte posée sur un bâtiment réel (empreinte de la cellule). ${NOTE_FR}`]:`Door set on a real building (footprint of the cell). ${NOTE_EN}`,
    'Horaires : ouvert en permanence.':'Opening hours: always open.',
    'ouvert en permanence':'always open',
    'Descendez du véhicule avant d’entrer.':'Get out of the vehicle before going in.',
    'Retour dans la rue':'Back in the street',
    'Vous étiez à l’intérieur : retour à la porte.':'You were inside: back at the door.',
    /* ---------- kinds (zone subtitle, Codex row, dialogue mood) ---------- */
    'Habitation du Revenant':'The Revenant’s home',
    'Salle d’arcade':'Arcade',
    'Bureau':'Office',
    'Étage capture':'Capture floor',
    'ÉTAGE CAPTURE':'CAPTURE FLOOR',
    'CLINIQUE':'CLINIC',
    'ATELIER':'WORKSHOP',
    'HABITATION DU REVENANT':'THE REVENANT’S HOME',
    'SALLE D’ARCADE':'ARCADE',
    'BUREAU':'OFFICE',
    /* ---------- choice tones ---------- */
    'intérieur':'interior',
    'comptoir':'counter',
    'rumeurs':'rumors',
    'dossiers':'files',
    'dossier':'file',
    'registre':'register',
    /* ---------- services ---------- */
    'Votre intégrité est déjà au maximum.':'Your integrity is already at its maximum.',
    'L’atelier n’est pas installé dans cette édition.':'The workshop is not installed in this edition.',
    'Installations disponibles ici : —.':'Facilities available here: —.',
    'Déjà servi aujourd’hui : le comptoir vous resservira demain.':'Already served today: the counter will serve you again tomorrow.',
    'Écouter les rumeurs du jour':'Listen to today’s rumors',
    'Rien de neuf aujourd’hui : tout ce qui se dit ici, vous le savez déjà.':'Nothing new today: everything that is said here, you already know.',
    'Tracer l’itinéraire':'Plot the route',
    'Itinéraire tracé':'Route plotted',
    'Itinéraire indisponible depuis ici.':'No route available from here.',
    'Aucune dette à régler.':'No debt to pay.',
    'La garde-robe n’est pas installée dans cette édition.':'The wardrobe is not installed in this edition.',
    'L’étagère est vide : elle se remplira avec les lieux que vous visiterez.':'The shelf is empty: it will fill up with the places you visit.',
    'Chambre refuge prêtée par la Cellule NULL, sans loyer ni bail. Le lit, le coffre et l’établi sont ceux d’une planque.':
      'A refuge room lent by Cellule NULL, with no rent and no lease. The bed, the chest and the bench are those of a safehouse.',
    /* ---------- staff (names are kept) ---------- */
    'médecin de garde':'doctor on duty',
    'patron du zinc':'owner of the bar',
    'cheffe d’atelier':'head of the workshop',
    'gérante de la salle':'manager of the arcade',
    'responsable de l’étage capture':'head of the capture floor',
    '« Ici rien ne se paie : le stock et les chances sont écrits sur chaque machine. Vos lots s’alignent sur l’étagère derrière moi. »':
      '“Nothing costs money here: the stock and the odds are written on every machine. Your prizes line up on the shelf behind me.”',
    'Aucun lot pour l’instant. Les jetons sont gratuits : choisissez une machine.':'No prizes yet. Tokens are free: pick a machine.',
    'permanence des recours':'appeals duty desk',
    '« Ici on soigne d’abord, on compte ensuite. Asseyez-vous. »':'“Here we treat first and count afterwards. Have a seat.”',
    '« Le zinc écoute tout et ne répète que ce qui aide. Qu’est-ce que je vous sers ? »':'“The bar hears everything and repeats only what helps. What can I get you?”',
    '« Les établis sont libres. Ce que vous réparez vous appartient. »':'“The benches are free. What you repair belongs to you.”',
    '« Quatre bornes en état, toutes originales. Les scores restent les vôtres. »':'“Four cabinets in working order, all originals. The scores stay yours.”',
    '« La permanence reçoit sans rendez-vous. Les dossiers des actes sont consultables ici. »':
      '“The duty office sees people without an appointment. The act files can be consulted here.”',
    /* ---------- acts ---------- */
    'POINT D’ENTRÉE':'ENTRY POINT',
    'Cet acte est clos. Ses conséquences restent dans la ville.':'This act is closed. Its consequences remain in the city.',
    'Pas encore ouvert : les huit tours de l’Acte I doivent être closes.':'Not open yet: the eight towers of Act I must be closed.',
    'Pas encore ouvert : les opérations de l’Acte III doivent être closes.':'Not open yet: the operations of Act III must be closed.',
    'Pas encore ouvert : —.':'Not open yet: —.',
    'Cette séquence se joue dans Marseille réelle : son registre s’ouvre ici.':'This sequence plays out in real Marseille: its register opens here.',
    'Ouvrir le registre de l’acte':'Open the act’s register',
    'Tracer l’itinéraire vers ce point':'Plot the route to this point',
    'retour au point d’entrée':'back at the entry point',
    'Huit tours où des corps sont loués étage par étage. Les mandats se préparent au bureau de campagne de Station Zéro.':
      'Eight towers where bodies are rented out floor by floor. The mandates are prepared at the campaign office in Station Zéro.',
    'Neuf périmètres tenus par les recouvreurs. Les fixeurs de quartier confient les dossiers ; la campagne se suit au même bureau.':
      'Nine perimeters held by the collectors. The neighborhood fixers hand out the files; the campaign is followed at the same office.',
    'Cinq opérations sur les flottes, les moteurs et les lignes de secours, engagées et remises au centre des opérations de Station Zéro.':
      'Five operations on the fleets, the engines and the emergency lines, taken on and handed in at the operations center in Station Zéro.',
    'Éva Giraud veut une copie du registre des baux d’éveil, une juriste pour la lire, puis une interruption et une confrontation.':
      'Éva Giraud wants a copy of the wake-lease register, a lawyer to read it, then an interruption and a confrontation.',
    'Huit relevés de continuité (cellules, coutures routières, carrefours) à tenir dans la ville elle-même.':
      'Eight continuity surveys (cells, road seams, junctions) to carry out in the city itself.',
    'Dix relevés de rues, de la Canebière aux quais, enregistrés cellule par cellule.':
      'Ten street surveys, from the Canebière to the quays, recorded cell by cell.',
    '— clos':'— closed',
    '— fermé':'— locked',
    'mène au cyberespace et ramène au point d’entrée':'leads to cyberspace and brings you back to the entry point',
    'se joue dans Marseille réelle':'plays out in real Marseille',
    /* ---------- guided first hour ---------- */
    'menu pause : passer':'pause menu: skip',
    'Prise en main : six objectifs courts s’affichent en haut à gauche. Menu pause › « Passer la prise en main » à tout moment.':
      'Getting started: six short objectives appear at the top left. Pause menu › “Skip getting started” at any time.',
    'Prise en main terminée. Elle ne sera plus proposée.':'Getting started complete. It will not be offered again.',
    'Prise en main passée. Elle ne sera plus proposée.':'Getting started skipped. It will not be offered again.',
    'Passer la prise en main':'Skip getting started',
    /* ---------- Codex page ---------- */
    'Intérieurs':'Interiors',
    '7 lieux visitables · actes':'7 visitable places · acts',
    'Intérieurs visitables et points d’entrée de l’histoire':'Visitable interiors and entry points of the story',
    'Sept intérieurs fictifs s’ouvrent depuis une porte posée sur un bâtiment réel. Ce sont des décors de jeu : aucun ne décrit l’intérieur du bâtiment qui porte la porte.':
      'Six fictional interiors open from a door set on a real building. They are game sets: none of them depicts the inside of the building that carries the door.',
    'jamais visité':'never visited',
    'visité 1 fois':'visited once',
    'façade d’une empreinte de la cellule':'façade of a building footprint in the cell',
    'Points d’entrée des actes':'Entry points of the acts',
    'Prise en main':'Getting started',
    'non commencée (elle ne se lance que sur une nouvelle partie)':'not started (it only launches on a new game)',
    'terminée':'completed',
    'passée':'skipped',
    /* ---------- canon section (Codex › Canon) ---------- */
    'Intérieurs, actes et prise en main':'Interiors, acts and getting started',
    'URBAN_SIMULATION_SPEC.md (lot 05), décisions 18, 20, 23 et 26':'URBAN_SIMULATION_SPEC.md (batch 05), decisions 18, 20, 23 and 26',
    'Lieux visitables fictifs et entrées de l’histoire dans Marseille réelle, sur les propriétaires natifs.':
      'Fictional visitable places and entries of the story in real Marseille, on the native owners.',
    'Intérieurs visitables':'Visitable interiors',
    '7 intérieurs fictifs (clinique, bar, atelier, habitation du Revenant, salle d’arcade, bureau, étage capture) ouverts depuis une porte posée sur un bâtiment réel ; sortie à la porte exacte ; services branchés sur les systèmes existants.':
      '7 fictional interiors (clinic, bar, workshop, the Revenant’s home, arcade, office, capture floor) opened from a door set on a real building; exit at the exact door; services plugged into the existing systems.',
    'Chambre refuge à Station Zéro : repos (lit de planque), coffre (réserve native), garde-robe, terminal des actes, étagère des souvenirs.':
      'A refuge room at Station Zéro: rest (safehouse bed), chest (native stash), wardrobe, act terminal, keepsake shelf.',
    'Chaque acte a un point d’entrée sur un lieu du canon ; les actes I à IV mènent à leur séquence du cyberespace et ramènent au point d’entrée.':
      'Each act has an entry point on a canon place; Acts I to IV lead to their cyberspace sequence and bring you back to the entry point.',
    'Première heure guidée':'Guided first hour',
    'Six objectifs validés sur l’action réelle, que l’on peut passer ; jamais reproposés une fois terminés ou passés.':
      'Six objectives validated on the real action, which can be skipped; never offered again once completed or skipped.',
    'Autres intérieurs de la bible':'Other interiors of the bible',
    'Les 24 autres types d’intérieurs, l’achat ou la location d’un logement, les horaires par métier et les 24 infrastructures restent des cibles du lot 05.':
      'The 24 other types of interiors, buying or renting a home, working hours by trade and the 24 infrastructures remain targets of batch 05.',
  };
  /* Interaction prompts: the label alone and the label after the « [E] » key of the native prompt. */
  const PROMPTS={
    'Sortir vers la rue':'Exit to the street',
    'Comptoir':'Counter',
    'Accueil — soins':'Reception — care',
    'Établi de l’atelier':'Workshop bench',
    'Table de diagnostic':'Diagnostic table',
    'Guichet des recours':'Appeals desk',
    'Tableau des rumeurs':'Rumor board',
    'Ouvrir la garde-robe':'Open the wardrobe',
    'Terminal — dossiers des actes':'Terminal — act files',
    'Étagère des souvenirs':'Keepsake shelf',
    'Se reposer (lit de la chambre)':'Rest (the bed of the room)',
    'Ouvrir le coffre (réserve)':'Open the chest (stash)',
  };
  for(const [k,v] of Object.entries(PROMPTS)){FIXED[k]=v;FIXED['[E] '+k]='[E] '+v;}

  pat(`Porte posée sur un bâtiment réel ({t}). ${NOTE_FR}`,`Door set on a real building ($1). ${NOTE_EN}`);
  pat('La porte donne sur la cellule réelle {c}, à l’endroit exact où vous êtes entré.','The door opens onto real cell $1, at the exact spot where you came in.');
  rules.push(['^Horaires : (\\d\\d) h – (\\d\\d) h\\.$','Opening hours: $1:00 – $2:00.']);
  rules.push(['^(\\[E\\] )?Borne — ([^·—|\\n]+?)$','$1Cabinet — $2']);
  rules.push(['^(▶ )?Acte (I|II|III|IV|V|VI)$','$1Act $2']);
  rules.push(['^ACTE (I|II|III|V|VI)$','ACT $1']); // « ACTE IV » belongs to i18n-en-core.js
  pat('Soins complets : {n} CR. Intégrité {n}/{n}.','Full treatment: $1 CR. Integrity $2/$3.');
  pat('Se faire soigner · {n} CR','Get treated · $1 CR');
  pat('Soins terminés · intégrité {n}','Treatment complete · integrity $1');
  pat('Crédits insuffisants · {n} CR requis.','Not enough credits · $1 CR required.');
  pat('Un verre sans alcool au comptoir : {n} CR, tension −{n} (une fois par jour de jeu).','An alcohol-free drink at the counter: $1 CR, tension −$2 (once per game day).');
  pat('Commander · {n} CR','Order · $1 CR');
  pat('Servi · tension −{n}','Served · tension −$1');
  pat('Régler une échéance : {n} CR pour réduire la dette de {n}. Dette actuelle : {n}.','Pay an installment: $1 CR to reduce the debt by $2. Current debt: $3.');
  pat('Régler une échéance · {n} CR','Pay an installment · $1 CR');
  pat('Échéance réglée · dette {d}','Installment paid · debt $1');
  pat('On cherche une équipe pour « {t} ». Briefing : {t} (cellule {c}).','A crew is wanted for “$1.” Briefing: $2 (cell $3).');
  pat('{s}, {s}, se tient {t} (cellule {c}). On dit qu’il faut lui parler.','$1, $2, can be found here: $3 (cell $4). Word is you should talk to them.');
  pat('Point d’entrée dans Marseille réelle : {t} (cellule {c}). Lieu de fiction posé sur un bâtiment réel.','Entry point in real Marseille: $1 (cell $2). A place of fiction set on a real building.');
  pat('Avancement : {n}/{n}.','Progress: $1/$2.');
  pat('En cours : {t}.','In progress: $1.');
  pat('Prochaine séquence : {t}.','Next sequence: $1.');
  pat('Cette séquence existe dans le cyberespace de Néo-Massilia : {t}. Vous reviendrez à ce point d’entrée en regagnant Marseille réelle.',
    'This sequence exists in the cyberspace of Néo-Massilia: $1. You will come back to this entry point when you return to real Marseille.');
  pat('plongée vers {t}','diving to $1');
  pat('visité {n} fois','visited $1 times');
  pat('façade : {s}','façade: $1');
  pat('PRISE EN MAIN {n}/{n}','GETTING STARTED $1/$2');

  /* ---- guided first hour: the tracked objective is one line « tag · objective · hint » whose objective holds a
   * « — »; it is translated whole. ---- */
  const BAR='Le Zinc du Lacydon',BAR_CELL='V52-MC-33';
  const guide=(fr,en)=>pat(`PRISE EN MAIN {n}/{n} · ${fr} · menu pause : passer`,`GETTING STARTED $1/$2 · ${shift(en,2)} · pause menu: skip`);
  guide('Marchez dans la rue (Z Q S D ou flèches) — encore {n} m','Walk down the street (Z Q S D or arrow keys) — $1 m to go');
  guide(`Achetez quelque chose à un comptoir — ${BAR}, porte à {n} m (touche E)`,`Buy something at a counter — ${BAR}, door $1 m away (E key)`);
  guide(`Achetez quelque chose à un comptoir — par exemple ${BAR} (cellule ${BAR_CELL})`,`Buy something at a counter — for example ${BAR} (cell ${BAR_CELL})`);
  guide(`Achetez quelque chose à un comptoir — par exemple le comptoir de ce bar (cellule ${BAR_CELL})`,`Buy something at a counter — for example the counter of this bar (cell ${BAR_CELL})`);
  guide('Ouvrez le cyberdeck (touche V), puis refermez-le','Open the cyberdeck (V key), then close it again');
  guide('Piratez une première publicité — panneau piratable à {n} m : visez-le à moins de 18 m et maintenez la touche 8',
    'Hack your first ad — hackable billboard $1 m away: aim at it from less than 18 m and hold the 8 key');
  guide('Piratez une première publicité — {t} à {n} m : visez-le à moins de 18 m et maintenez la touche 8',
    'Hack your first ad — $1, $2 m away: aim at it from less than 18 m and hold the 8 key');
  guide('Piratez une première publicité — aucun panneau piratable dans cette cellule : il y en a au Passage Hikari (cellule V52-MC-55) ; visez-en un et maintenez la touche 8',
    'Hack your first ad — no hackable billboard in this cell: there are some at the Passage Hikari (cell V52-MC-55); aim at one and hold the 8 key');
  guide('Parlez à {s} — à {n} m (touche E)','Talk to $1 — $2 m away (E key)');
  guide('Parlez à un personnage de la ville — par exemple — (cellule —)','Talk to a character of the city'); // no character known yet
  guide('Parlez à un personnage de la ville — par exemple {s} (cellule {t})','Talk to a character of the city — for example $1 (cell $2)');
  guide('Ouvrez le Codex depuis le menu pause (Échap › « Codex · canon et factions »)',`Open the Codex from the pause menu (Esc › “${T('Codex · canon et factions')}”)`);
  const STEPS={'se déplacer':'moving around','acheter à un comptoir':'buying at a counter','ouvrir le cyberdeck':'opening the cyberdeck',
    'pirater une publicité':'hacking an ad','parler à un personnage':'talking to a character','ouvrir le Codex':'opening the Codex'};
  for(const [fr,en] of Object.entries(STEPS)){
    FIXED['Objectif validé · '+fr]='Objective complete · '+en;
    pat(`en cours · PRISE EN MAIN {n}/{n} : ${fr}`,`in progress · GETTING STARTED $1/$2: ${en}`); // Codex page
  }
  I.register('en',FIXED,rules);

  /* ================= composed lines ================= */
  const dict={},more=[];
  const put=(k,v)=>{if(k!==v)dict[k]=v;};
  const pat2=(fr,en)=>more.push([re(fr),en]);
  const prompt=(k,v)=>{put(k,v);put('[E] '+k,'[E] '+v);};
  const ROMAN=['I','II','III','IV','V','VI'];

  /* ---- seven interiors: [name, English name, hours as shown or '', description, English description] ----
   * « Le Zinc du Lacydon » and « Clinique des Craies » are names of the fiction and stay as they are. */
  const INTERIORS=[
    ['Clinique des Craies — salle de soins','Clinique des Craies — treatment room','',
      'Salle de soins des Chirurgiens de Craie : soins payés à l’acte, table de diagnostic reliée à l’atelier.',
      'Treatment room of the Chirurgiens de Craie: care paid for per treatment, diagnostic table linked to the workshop.'],
    [BAR,BAR,'11 h – 02 h',
      'Bar de quartier sans alcool : un comptoir, un tableau des rumeurs qui renvoie vers les opérations et les personnages.',
      'An alcohol-free neighborhood bar: a counter, and a rumor board that points to the operations and the characters.'],
    ['Atelier libre des carrosseries','Carrosseries Open Workshop','07 h – 21 h',
      'Atelier ouvert à qui répare : établis de l’atelier v79 (fabrication, démontage).',
      'A workshop open to anyone who repairs: benches of the v79 workshop (crafting, dismantling).'],
    ['Chambre refuge du Revenant','The Revenant’s Refuge Room','',
      'Habitation du Revenant à Station Zéro : repos, coffre, garde-robe, terminal des actes, étagère des souvenirs.',
      'The Revenant’s home at Station Zéro: rest, chest, wardrobe, act terminal, keepsake shelf.'],
    ['Salle des Bornes du Quai','Quayside Cabinet Hall','10 h – 00 h',
      'Salle d’arcade : les bornes jouables du catalogue v79, originales, sans mise ni gain d’argent.',
      'Arcade: the playable cabinets of the v79 catalog, all originals, with no stakes and no money to win.'],
    ['Permanence de la Chambre Civique','Chambre Civique Duty Office','08 h – 19 h',
      'Bureau de permanence : dossiers des actes et règlement d’une échéance de dette.',
      'Duty office: act files and payment of a debt installment.'],
    ['Circuit 16 — étage capture','Circuit 16 — Capture Floor','10 h – 00 h',
      'Étage des machines à lots du Circuit 16 : pinces vitrées, pince géante, mur de gacha à manivelle, comptoir des lots. Jetons gratuits, lots cosmétiques.',
      'The prize-machine floor of Circuit 16: glass claw machines, a giant claw, a wall of crank gacha, a prize counter. Free tokens, cosmetic prizes.']];
  for(const [fr,en,hours,descFr,descEn] of INTERIORS){
    put(fr,en);put(descFr,descEn);
    prompt(`Entrer — ${fr} (intérieur fictif)`,`Enter — ${en} (fictional interior)`);
    put(`${fr} · intérieur fictif`,`${en} · fictional interior`);
    if(hours)put(`${fr} est fermé à cette heure (${hours}).`,`${en} is closed at this hour (${T(hours)}).`);
  }
  // Codex row: the kind sits in a text node that starts with the separator (« · Bureau »), so it is not a segment.
  for(const [fr,en] of [['Clinique',T('Clinique')],['Atelier',T('Atelier')],['Habitation du Revenant','The Revenant’s home'],['Salle d’arcade','Arcade'],['Bureau','Office'],['Étage capture','Capture floor']])
    put('· '+fr,'· '+en);
  /* Keepsake shelf: « Lieux visités : A (2), B (1). Actes clos : Acte I, Acte II. » The visited interiors come in a
   * fixed order: one pattern per subset; the closed acts are carried over by their numerals. */
  const ACTS_RE=`(?:${ROMAN.map(r=>`(?:Acte (${r})(, )?)?`).join('')}|(—))`;
  for(let mask=0;mask<128;mask++){
    const picked=INTERIORS.filter((x,i)=>mask>>i&1),n=picked.length;
    const fr=picked.map(x=>rx(x[0])+' \\((\\d+)\\)').join(', ')||'—',en=picked.map((x,i)=>`${x[1]} ($${i+1})`).join(', ')||'—';
    more.push([`^Lieux visités : ${fr}\\. Actes clos : ${ACTS_RE}\\.$`,
      `Places visited: ${en}. Acts closed: ${Array.from({length:13},(x,i)=>'$'+(n+i+1)).join('')}.`]);
  }

  /* ---- capture floor: gacha machines and prize counter ---- */
  prompt('Comptoir des lots','Prize counter');
  for(const [fr,en] of [['Santons néon','Neon santons'],['Chats des toits','Rooftop cats'],['Gabians déguisés','Gulls in costume'],['Mechas de la Darse','Mechas of the Darse'],
    ['Faune des Calanques','Calanques wildlife'],['Gourmandises','Sweet treats'],['Marseille miniature','Miniature Marseille'],['Mini bornes','Mini cabinets']])prompt('Gacha — '+fr,'Gacha — '+en);
  pat2('Lots gagnés : {n} sur {n}.','Prizes won: $1 of $2.');

  /* ---- six acts: [title, English title, entry place, cell]; a title another dictionary owns keeps its English ---- */
  const own=(fr,en)=>{const had=T(fr);if(had!==fr)return had;put(fr,en);return en;};
  const ACTS=[
    ['Les tours de l’Incarnation','The Towers of the Incarnation','Station Zéro','V52-MC-14'],
    ['Les zones rouges','The Red Zones','Refuge des Noms','V52-MC-E04-N05'],
    ['Le pouls de la ville','The Pulse of the City','Halle de la Criée Haute','V52-MC-W03-S03'],
    ['Le bail du réel','The Lease on the Real','Cadastre des corps','V52-MC-W03-N06'],
    ['La ville en continu','The Continuous City','Noyau VÉNUS','V52-MC-W01-N06'],
    ['Trame de vérité','Weave of Truth','Docks de Velours','V52-MC-W03-N04']];
  const BACK=T('Revenir à Marseille réelle');
  ACTS.forEach(([fr,fallback,place,cell],i)=>{
    const r=ROMAN[i],en=own(fr,fallback);
    prompt(`Point d’entrée — Acte ${r} · ${fr}`,`Entry point — Act ${r} · ${en}`);
    put(`ACTE ${r} · ${fr} — point d’entrée : ${place} (${cell})`,`ACT ${r} · ${en} — entry point: ${place} (${cell})`);
    pat2(`ACTE ${r} · ${fr} — point d’entrée à {n} m (touche E)`,`ACT ${r} · ${en} — entry point $1 m away (E key)`);
    put(`ACTE ${r} · séquence dans le cyberespace — retour : menu pause › « Revenir à Marseille réelle »`,
      `ACT ${r} · sequence in cyberspace — way back: pause menu › “${BACK}”`);
    // terminal of the acts: a closed or locked act, as one line
    for(const mark of ['','▶ '])for(const [sf,se] of [['clos','closed'],['fermé','locked']])
      put(`${mark}Acte ${r} · ${fr} — ${sf} · ${place} (${cell})`,`${mark}Act ${r} · ${en} — ${se} · ${place} (${cell})`);
  });
  /* Sequences whose title another dictionary translates (Act IV of this edition): the entry-point lines carry
   * that English title. Native titles of Acts I to III, V and VI are French data of the parent editions. */
  try{
    const seen=new Set();
    for(const op of [root.__SOMA_ACT4_79__?.definition,...(root.__SOMA_V45__?.operations||[])]){
      if(!op||typeof op.title!=='string'||seen.has(op.title))continue;seen.add(op.title);
      const t=op.title,te=T(t);
      if(te!==t){put(`En cours : ${t}.`,`In progress: ${te}.`);put(`Prochaine séquence : ${t}.`,`Next sequence: ${te}.`);}
      for(const s of op.steps||[]){const l=s?.label;if(typeof l!=='string'||!l)continue;const le=T(l);
        if(te!==t||le!==l)put(`En cours : ${t} — ${l}.`,`In progress: ${te} — ${le}.`);}
    }
  }catch{}

  /* « Plonger vers <zone> (cyberespace) »: i18n-en-core.js owns a pattern for any « … (cyberespace) » label, which is
   * tried before the patterns of this file; the choice is therefore listed for each cyberspace zone of the world
   * table (real cells and the interiors of this runtime are never a dive target). */
  try{const zones=(0,eval)('WORLD')?.zones||{},seen=new Set();
    for(const z of Object.values(zones)){const t=z?.title;
      if(typeof t!=='string'||!t||z.v52District||z.places79||seen.has(t)||seen.size>=600)continue;seen.add(t);
      put(`Plonger vers ${t} (cyberespace)`,`Dive to ${T(t)} (cyberspace)`);}
  }catch{}

  /* ---- rumor board: operations and characters of the city, with the names their own dictionaries give ---- */
  try{const O=root.__SOMA_OPERATIONS79__;
    for(const op of O?.OPS||[]){const pl=O.PLACES?.[op.brief];if(!pl)continue;
      put(`On cherche une équipe pour « ${op.title} ». Briefing : ${pl.name} (cellule ${pl.cell}).`,
        `A crew is wanted for “${T(op.title)}.” Briefing: ${T(pl.name)} (cell ${pl.cell}).`);
      put(`Tracer l’itinéraire — ${pl.name}`,`Plot the route — ${T(pl.name)}`);
      put(`Itinéraire tracé · ${pl.name}`,`Route plotted · ${T(pl.name)}`);}
  }catch{}
  try{const P=root.__SOMA_PEOPLE79__;
    for(const c of P?.CHARS||[])put(`${c.name}, ${c.job}, se tient ${c.where} (cellule ${c.cell}). On dit qu’il faut lui parler.`,
      `${c.name}, ${T(c.job)}, can be found here: ${T(c.where)} (cell ${c.cell}). Word is you should talk to them.`);
  }catch{}

  /* ---- workshop facilities available at a bench: the list keeps the order of the workshop table ---- */
  try{const labels=Object.values(root.__SOMA_WORKSHOP79__?.INSTALLATIONS||{}).map(x=>x?.label).filter(x=>typeof x==='string'&&x);
    if(labels.length&&labels.length<=8)for(let mask=1;mask<1<<labels.length;mask++){
      const list=labels.filter((x,i)=>mask>>i&1);
      put(`Installations disponibles ici : ${list.join(', ')}.`,`Facilities available here: ${list.map(T).join(', ')}.`);}
  }catch{}
  I.register('en',dict,more);
})(typeof window!=='undefined'?window:globalThis);
