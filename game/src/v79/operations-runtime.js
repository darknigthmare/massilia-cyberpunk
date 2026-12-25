/* SOMA v79 operations: les 24 opérations corporatistes O01–O24 de la bible partagée
 * (CORPORATE_OPERATIONS_BIBLE.md, lot 05, branche docs/shared-universe-bible), jouées comme
 * opérations secondaires dans Marseille réelle. Synthèse et écarts : docs/BIBLE_JEU.md.
 * Propriétaires réutilisés :
 *  - contrats v20 natifs (CONTRACTS, state.contracts, advanceContract, v20ContractReceipt :
 *    paiement unique, suivi v20UpdateTrackedObjective) — un contrat « ops79-oNN » par opération,
 *    enregistré synchronement avant le chargement v37 (même approche que le Passage Hikari) ;
 *  - points d'intervention natifs « contractPoint » (marqueur v20) placés par
 *    v20FindFreeInteractionPoint dans la cellule réelle de l'étape ;
 *  - réputation par __SOMA_FACTIONS79__.adjust (state.reputation) ; dette state.debt ; repos
 *    state.tension ; soin state.health ; mémoire state.memory ; charge cyberdeck v42 ;
 *  - prix des comptoirs v27 par le crochet v27Price (même schéma que factions/arsenal, garde de
 *    profondeur, marqueurs conservés) ; événements dynamiques de l'arsenal (lecture seule).
 * Un seul enregistrement générique state.flags["operations79"] (voie, choix, issue, indices
 * économiques par secteur, transactions appliquées, conséquences, services du jour), normalisé
 * et borné, sauvé par le sérialiseur natif. Aucune clé de stockage, aucun domaine de sauvegarde.
 * Les sept étapes et cinq fins canoniques ne sont pas touchées. Parties pures exportées. */
(function(root){
  'use strict';
  const VERSION='0.79.0';
  const ART='art/illustrations/';
  const FLAG='operations79';
  const PREFIX='ops79-';
  const CONFIG=Object.freeze({base:50,min:10,max:90,maxTx:12,gate:35,controlHigh:65,priceSlope:.002,priceCap:.10,
    partialPay:.5,maxApplied:120,tier2:{ops:1,act:1},tier3:{ops:3,act:2}});

  /* ---------------- secteurs et indices (« Guerre économique ») ---------------- */
  const SECTORS=Object.freeze({
    station:{name:'Station Zéro',faction:'Cellule NULL',vendors:true},
    port:{name:'Vieux-Port Vertical',faction:'Phocée Libre',vendors:false},
    corniche:{name:'Corniche Haute',faction:'Directoire Euromed',vendors:true},
    velours:{name:'Docks de Velours',faction:'Réseau Velours',vendors:true},
    forge:{name:'Aubagne Forge',faction:'Chirurgiens de Craie',vendors:true},
    calanques:{name:'Calanques Noires',faction:'Chœur du Mistral',vendors:false},
    relais:{name:'Notre-Dame Relais',faction:'Chœur du Mistral',vendors:true},
    if:{name:'Prison d’If',faction:'Maison d’If',vendors:false},
    couronne:{name:'Couronne Phocéenne',faction:'SÔMA Concessions',vendors:true}});
  const SECTOR_IDS=Object.freeze(Object.keys(SECTORS));
  const IDX=Object.freeze(['disponibilite','tension','acces','confiance','controle']);
  const IDX_LABEL=Object.freeze({disponibilite:'Disponibilité',tension:'Tension',acces:'Accès public',confiance:'Confiance',controle:'Contrôle'});
  const IDX_EFFECT=Object.freeze({
    disponibilite:'baisse les prix des comptoirs v27 du secteur (0,2 % par point au-dessus de 50)',
    tension:'monte les prix des comptoirs du secteur (0,2 % par point au-dessus de 50) ; plafond commun ±10 %',
    acces:`ouvre les voies « officielles » (badge, guichet) des opérations du secteur à partir de ${CONFIG.gate}`,
    confiance:`ouvre les voies « sociales » (médiation, témoignages) à partir de ${CONFIG.gate}`,
    controle:`à partir de ${CONFIG.controlHigh} : représailles narratives annoncées ; à partir de 60 dans la Corniche, l’agent de O11 refuse de partir`});

  /* ---------------- lieux : bible -> cellule réelle jouable ----------------
   * sub: la bible nomme un lieu hors des 168 cellules (ou une fiction) ; la cellule est la plus proche
   * documentée et l'écart est affiché au joueur. */
  const PLACES=Object.freeze(Object.fromEntries([
    ['pharo-catalans','V52-MC-W06-S05','Pharo · Catalans (Hôtel du Pharo)','Corniche','La Corniche Kennedy commence au sud des 168 cellules : entrée de la Corniche la plus proche.'],
    ['pharo','V52-MC-W06-S03','Pharo (Brasserie Le Pharo)','Corniche','Tour fictive « Belvédère-Soleil » posée sur le Pharo.'],
    ['endoume','V52-MC-W05-S06','Endoume (Grande Pharmacie d’Endoume)','Corniche · Calanques','Cellule littorale la plus au sud : les Calanques sont hors carte.'],
    ['station-zero','V52-MC-14','Gare Saint-Charles (Station Zéro)','Station Zéro',''],
    ['terrasses-port','V52-MC-W04-N04','Joliette · Terrasses du Port','Palais des Visages','Le Palais des Visages est une fiction : il est posé sur la Joliette.'],
    ['docks','V52-MC-W03-N04','Les Docks Village (Docks de Velours)','Velours',''],
    ['euromed','V52-MC-W03-N05','Euroméditerranée (rue de la République nord)','Couronne',''],
    ['tour-marseillaise','V52-MC-W03-N06','Tour La Marseillaise · Archives départementales (Siège SÔMA, Cadastre)','Couronne',''],
    ['noyau-venus','V52-MC-W01-N06','Digital Realty MRS1 (Noyau VÉNUS)','Spectre · Couronne','Spectre est l’espace réseau : on l’aborde depuis les serveurs du Noyau VÉNUS.'],
    ['chambre-recours','V52-MC-W01-S03','Palais de justice (Chambre Civique des Recours)','If · Couronne','L’île d’If n’est pas jouable : audiences et greffe de la Maison d’If au Palais de justice.'],
    ['ferry-if','V52-MC-42','Vieux-Port · embarcadère du Château d’If','If','L’île est hors des 168 cellules : on s’arrête à l’embarcadère.'],
    ['rotonde','V52-MC-E06-N05','Rotonde Pautrier, Belle de Mai (Clinique des Craies)','Forge · Aubagne','Aubagne est hors carte : secteur Forge documenté à la Belle de Mai.'],
    ['belle-de-mai','V52-MC-E04-N05','Friche de la Belle de Mai (Refuge des Noms)','Forge · Station Zéro',''],
    ['camas','V52-MC-E06-S01','Le Camas, bord est de la carte','Garlaban','Le Garlaban est hors carte : cellule documentée la plus à l’est, vers les collines.'],
    ['ndg','V52-MC-W02-S06','Notre-Dame de la Garde (musée, parvis)','Notre-Dame',''],
    ['ndg-montee','V52-MC-W02-S05','Montée de Notre-Dame (char Jeanne-d’Arc)','Notre-Dame',''],
    ['ndg-garage','V52-MC-W01-S05','Bas de la colline (« L’ascenseur », garage Notre-Dame)','Notre-Dame',''],
    ['joliette','V52-MC-W04-N03','Gare maritime de la Joliette','Joliette',''],
    ['joliette-nord','V52-MC-W03-N03','Joliette (place, Pharmacie de la Joliette)','Joliette',''],
    ['vieux-port','V52-MC-42','Vieux-Port (quai des Belges)','Vieux-Port',''],
    ['vieux-port-sud','V52-MC-52','Vieux-Port · Rive-Neuve (navettes)','Vieux-Port',''],
    ['mairie','V52-MC-41','Vieux-Port · Hôtel de Ville (ferry-boat)','Vieux-Port',''],
    ['panier','V52-MC-W03-S00','Le Panier','Vieux-Port',''],
    ['fort-saint-jean','V52-MC-W04-S02','Fort Saint-Jean (Tour du Roi René)','Bastion','Le Bastion Euromed de la bible est posé sur le fort Saint-Jean.'],
    ['j4','V52-MC-W05-S00','J4 · Gare des croisières','La Ciotat','Le chantier de La Ciotat est hors carte : môle du J4, chantier fictif.'],
    ['arenc','V52-MC-W04-N05','Gare maritime d’Arenc','Estaque','L’Estaque est hors carte : quais d’Arenc, au plus près vers le nord.'],
    ['mole-arenc','V52-MC-W05-N06','Môle d’Arenc','Estaque','']
  ].map(([id,cell,name,bible,sub])=>[id,Object.freeze({id,cell,name,bible,sub})])));
  const zoneOf=cell=>'geo:'+cell;

  /* ---------------- les 24 opérations ----------------
   * need : {acces:1}|{confiance:1}|{energy:n}|{credits:n}|{rep:[d,n]}|{flag:k}|{night:1}|{any:[...]} ;
   * paths a (objectif de la bible) et b (voie alternative), chacune : insertion puis exploration ;
   * l'étape 3 (lieu d'exploration) porte la complication et le choix ; l'étape 4 l'extraction.
   * Récompense après extraction validée seulement (reçu de contrat v20). */
  const P=(id,label,line)=>Object.freeze({place:id,label,line:line||''});
  const C=(id,label,rep,idx,line)=>Object.freeze({id,label,line:line||'',rep:Object.freeze(rep||[]),idx:Object.freeze(idx||[])});
  const RAW=[
    {id:'O01',slug:'proprietaires-du-soleil',title:'Les propriétaires du soleil',lieu:'Corniche',sector:'corniche',tier:1,detailed:true,reward:220,
     giver:['Mireille Achard','porte-parole des résidents'],brief:'pharo-catalans',
     objective:'Enquêter sur l’accès solaire',alternative:'Médiation des résidents',consequence:'Accès terrasses',
     intro:['Au pied de la tour Belvédère-Soleil, les résidents vous attendent. Depuis que le Directoire a vendu « l’accès solaire » des toits, leurs terrasses sont fermées et les panneaux qu’ils ont payés alimentent les étages loués.',
       'Ils veulent savoir si le contrat de copropriété autorise vraiment cette vente.'],
     paths:{a:{label:'Enquête sur l’accès solaire',kind:'officielle',need:{acces:1},prep:'Badge de visite du syndic (accès public du secteur requis).',
         ins:P('pharo','Entrer dans le hall de la tour par l’accueil du syndic','Le syndic vous laisse consulter le registre, sous l’œil d’une caméra.'),
         exp:P('pharo','Comparer le contrat et l’accès réel aux terrasses','Le contrat parle d’« usage partagé » ; les badges des toits ne s’ouvrent plus qu’aux locataires des étages hauts.')},
       b:{label:'Médiation des résidents',kind:'sociale',need:{any:[{confiance:1},{credits:20}]},prep:'Les résidents vous font confiance (confiance du secteur), ou vous louez la salle d’assemblée (20 crédits).',
         ins:P('endoume','Réunir l’assemblée des résidents à Endoume','Une trentaine de résidents apportent leurs copies du contrat et leurs factures de panneaux.'),
         exp:P('pharo-catalans','Comparer le contrat et l’accès avec les copies des résidents','Les copies des résidents ne portent pas la clause de « cession solaire » : elle a été ajoutée après signature.')}},
     comp:{label:'Ascenseur fermé',line:'L’ascenseur des terrasses est coupé « pour maintenance » dès votre arrivée.',
       clean:['Accès alternatif par service autorisé (escalier de service, agent du syndic)',{any:[{acces:1},{confiance:1}]}],
       force:['Forcer la porte de l’escalier technique','Vous atteignez les toits, mais le syndic dépose une plainte : une partie du relevé est écartée.']},
     choice:['Que demander pour les résidents ?',[
       C('audition','Audition publique à la Chambre des Recours',[['corniche',-1],['port',1]],[['corniche','acces',10],['corniche','controle',-6]],'L’audition est publique : le syndic doit lire la clause devant les résidents.'),
       C('accord','Accord collectif avec le syndic',[['corniche',1]],[['corniche','confiance',6],['corniche','tension',-4]],'Le syndic signe un calendrier d’ouverture des terrasses, négocié ligne par ligne.')]],
     ext:P('station-zero','Revenir à Station Zéro et consigner le dossier'),
     cons:{key:'acces-terrasses',kind:'rest',place:'pharo-catalans',amount:8,partial:4,label:'Accès terrasses',
       text:'Terrasse solaire rouverte : point de repos au Pharo, une fois par jour de jeu (tension −8 ; −4 après un échec partiel).'}},
    {id:'O02',slug:'un-visage-pour-mille',title:'Un visage pour mille',lieu:'Palais des Visages',sector:'couronne',tier:2,reward:240,
     giver:['Inès Varga','modèle adulte dont le visage est copié'],brief:'terrasses-port',
     objective:'Distinguer les copies volontaires',alternative:'Audition indépendante',consequence:'Droits d’image',
     intro:['Au Palais des Visages, le même visage sourit sur mille écrans. Certaines copies ont été vendues avec l’accord d’Inès ; les autres non.'],
     paths:{a:{label:'Distinguer les copies volontaires',kind:'technique',need:{energy:20},prep:'Analyse des signatures de copie au cyberdeck (20 de charge).',
         ins:P('terrasses-port','Entrer dans la galerie du Palais des Visages'),exp:P('terrasses-port','Comparer les signatures des copies')},
       b:{label:'Audition indépendante',kind:'sociale',need:{confiance:1},prep:'Les modèles copiés acceptent de témoigner (confiance requise).',
         ins:P('chambre-recours','Déposer la demande d’audition'),exp:P('terrasses-port','Entendre les personnes copiées volontaires')}},
     comp:{label:'Un modèle refuse d’être identifié',line:'L’un des modèles copiés refuse que son visage figure au dossier. Son refus prévaut.',
       clean:['Respecter son refus et prouver par les métadonnées seules',{energy:15}],
       force:['Clore le relevé sans ses données','Le dossier reste incomplet : une partie des copies ne peut pas être contestée.']},
     choice:['Que faire des copies ?',[C('retrait','Exiger le retrait des copies non consenties',[['velours',1]],[['couronne','controle',-6]]),
       C('registre','Créer un registre public des copies volontaires',[['couronne',1]],[['couronne','confiance',6]])]],
     ext:P('docks','Remettre le dossier au Réseau Velours'),
     cons:{key:'droits-image',kind:'flag',label:'Droits d’image',text:'Droits d’image reconnus : ouvre la voie « arbitrage » de O12 même sans confiance du secteur.'}},
    {id:'O03',slug:'la-clause-fantome',title:'La clause fantôme',lieu:'Couronne',sector:'couronne',tier:1,reward:230,
     giver:['Hugo Ferrand','locataire de bail somatique'],brief:'euromed',
     objective:'Retrouver un contrat effacé',alternative:'Recours juridique',consequence:'Dette',
     intro:['Hugo rembourse une dette dont la clause n’existe plus dans sa copie du bail. La Couronne affirme qu’elle n’a jamais existé — mais elle continue de prélever.'],
     paths:{a:{label:'Retrouver le contrat effacé',kind:'technique',need:{energy:25},prep:'Fouille des versions du bail sur les serveurs (25 de charge).',
         ins:P('tour-marseillaise','Approcher le Cadastre des corps'),exp:P('noyau-venus','Retrouver la version effacée sur les serveurs')},
       b:{label:'Recours juridique',kind:'officielle',need:{acces:1},prep:'Dépôt au greffe (accès public requis).',
         ins:P('chambre-recours','Déposer un recours au greffe'),exp:P('tour-marseillaise','Obtenir la copie certifiée aux Archives')}},
     comp:{label:'La clause se réécrit pendant la lecture',line:'Sous vos yeux, le texte de la clause change de date.',
       clean:['Horodater la clause devant un témoin du greffe',{credits:35}],force:['Copier ce qui reste lisible','La copie est partielle : la dette est contestée, pas annulée.']},
     choice:['Que demander ?',[C('annulation','Faire annuler la clause',[['station',1],['couronne',-1]],[['couronne','controle',-6]]),
       C('renegociation','Renégocier la dette',[['couronne',1]],[['couronne','confiance',6]])]],
     ext:P('station-zero','Remettre la preuve à Station Zéro'),
     cons:{key:'dette',kind:'debt',amount:8,partial:3,label:'Dette',text:'Dette réduite une seule fois (state.debt −8 ; −3 après un échec partiel).'}},
    {id:'O04',slug:'ouvriers-sans-sommeil',title:'Les ouvriers sans sommeil',lieu:'Forge',sector:'forge',tier:2,reward:210,
     giver:['Salomé Ortiz','déléguée de l’atelier de nuit'],brief:'rotonde',
     objective:'Documenter la fatigue imposée',alternative:'Négociation collective',consequence:'Horaires',
     intro:['Les ouvriers de l’atelier de nuit portent un implant qui efface la sensation de fatigue. Les accidents, eux, ne s’effacent pas.'],
     paths:{a:{label:'Documenter la fatigue imposée',kind:'terrain',need:{any:[{night:1},{energy:15}]},prep:'Relever les pointages de nuit (20 h – 5 h), ou les copier à distance (15 de charge).',
         ins:P('rotonde','Entrer dans l’atelier pendant le poste de nuit'),exp:P('belle-de-mai','Relever les pointages et les incidents')},
       b:{label:'Négociation collective',kind:'sociale',need:{confiance:1},prep:'Les délégués acceptent de négocier ensemble (confiance requise).',
         ins:P('belle-de-mai','Réunir les délégués'),exp:P('rotonde','Présenter les revendications au contremaître')}},
     comp:{label:'Le contremaître coupe les badges',line:'Les badges des délégués sont désactivés pendant la réunion.',
       clean:['Faire constater par la médecine du travail',{credits:25}],force:['Bloquer la chaîne une nuit','La chaîne s’arrête, mais le constat médical manque.']},
     choice:['Quel accord ?',[C('plafond','Horaires plafonnés',[['forge',1]],[['forge','tension',-6]]),C('repos','Salle de repos et pauses',[['forge',1]],[['forge','confiance',6]])]],
     ext:P('belle-de-mai','Archiver l’accord au Refuge des Noms'),
     cons:{key:'horaires',kind:'flag',label:'Horaires',text:'Horaires de l’atelier de nuit encadrés (consigné ; effets : réputation et indices de la Forge).'}},
    {id:'O05',slug:'la-nef-des-machines',title:'La nef des machines',lieu:'Notre-Dame',sector:'relais',tier:1,detailed:true,reward:210,
     giver:['Frère Anselme et Lou Ferrat','un pèlerin du Chœur et une technicienne d’antenne'],brief:'ndg',
     objective:'Identifier l’anomalie',alternative:'Écoute volontaire',consequence:'Interprétation du Chœur',
     intro:['Sous la basilique, le réseau du relais chante la nuit : une anomalie que personne n’a programmée.',
       'Deux personnes vous attendent sur le parvis ; écoutez-les toutes deux avant de choisir comment explorer.'],
     listen:[['Frère Anselme','« C’est une voix. Le Chœur l’écoute depuis trois nuits ; on ne débranche pas quelqu’un qui parle. »'],
       ['Lou Ferrat','« C’est une boucle de rétroaction entre deux antennes mal réglées. Belle, oui. Mystique, non. »']],
     paths:{a:{label:'Relais physique',kind:'terrain',need:null,prep:'Accès à pied par la montée ; aucun prérequis.',
         ins:P('ndg-montee','Monter jusqu’au relais d’antenne','Les câbles du relais grimpent le long de la montée.'),
         exp:P('ndg','Explorer le relais physique sous la basilique','Deux antennes se répondent : le motif se répète toutes les 41 secondes.')},
       b:{label:'Espace Spectre (écoute volontaire)',kind:'technique',need:{energy:25},prep:'Plongée de diagnostic depuis le terminal de l’ascenseur (25 de charge ; dialogue, pas de zone de cyberespace).',
         ins:P('ndg-garage','Brancher le cyberdeck au terminal de l’ascenseur','Le terminal accepte une écoute en lecture seule.'),
         exp:P('ndg','Explorer l’anomalie dans l’espace Spectre','Dans Spectre, l’anomalie a une forme : une nef de lumière qui se reconstruit à chaque battement.')}},
     comp:{label:'Le relais surchauffe pendant l’office',line:'Une fidèle vous invite à rejoindre l’écoute ; vous pouvez accepter ou décliner : personne n’impose de communion. Le relais, lui, surchauffe.',
       clean:['Réduire la charge sans couper l’office (réparation)',{any:[{credits:30},{energy:15}]}],
       force:['Couper le relais','Les observations de la nuit sont perdues ; l’office s’arrête net.']},
     choice:['Que faire des observations ?',[C('publication','Publier les observations',[['relais',1]],[['relais','acces',8]],'Le relevé est publié : chacun peut l’écouter et en juger.'),
       C('recherche','Poursuivre la recherche avec le Chœur',[['calanques',1]],[['relais','confiance',8]],'La recherche continue, avec le Chœur et sans imposer d’interprétation.')]],
     ext:P('ndg-garage','Redescendre par l’ascenseur et remettre le relevé'),
     cons:{key:'interpretation-choeur',kind:'flag',label:'Interprétation du Chœur',text:'Interprétation consignée : ouvre la voie « débat » de O14 même sans confiance du secteur.'}},
    {id:'O06',slug:'les-morts-de-demain',title:'Les morts de demain',lieu:'If',sector:'if',tier:3,reward:260,
     giver:['Aïcha Ben Salem','avocate'],brief:'chambre-recours',
     objective:'Comparer des sauvegardes divergentes',alternative:'Témoignages',consequence:'Statut juridique',
     intro:['Deux sauvegardes d’une même détenue ont divergé pendant sa peine. Chacune réclame le corps, le nom et la sortie.'],
     paths:{a:{label:'Comparer les sauvegardes',kind:'technique',need:{energy:25},prep:'Lecture des deux sauvegardes (25 de charge).',
         ins:P('ferry-if','Récupérer les copies à l’embarcadère de l’If'),exp:P('noyau-venus','Comparer les deux sauvegardes')},
       b:{label:'Témoignages',kind:'sociale',need:{any:[{confiance:1},{flag:'preuve'}]},prep:'Témoins prêts à parler (confiance du secteur, ou preuve de O13).',
         ins:P('panier','Recueillir les témoignages des proches'),exp:P('chambre-recours','Présenter les témoignages au greffe')}},
     comp:{label:'Les deux sauvegardes réclament la même identité',line:'Chacune refuse d’être appelée « la copie ».',
       clean:['Faire entendre les deux versions séparément',{credits:30}],force:['Trancher sur la seule date de copie','La décision tombe, mais l’une des deux n’a pas été entendue.']},
     choice:['Quel statut ?',[C('deux','Reconnaître deux personnes',[['if',1]],[['if','confiance',6]]),C('continuite','Faire valoir la continuité de la première',[['couronne',1]],[['if','controle',4]])]],
     ext:P('chambre-recours','Faire enregistrer la décision'),
     cons:{key:'statut-juridique',kind:'flag',label:'Statut juridique',text:'Statut des sauvegardes divergentes consigné (effets : réputation et indices d’If).'}},
    {id:'O07',slug:'la-maree-des-corps',title:'La marée des corps',lieu:'Calanques',sector:'calanques',tier:2,reward:240,event:'secours',
     giver:['Ysée Arnaud','plongeuse et chercheuse'],brief:'endoume',
     objective:'Secourir des travailleurs isolés',alternative:'Navette de secours',consequence:'Clinique',
     intro:['Des travailleurs sous bail sont restés sur une plateforme de pompage quand la marée a monté. Le contrat dit qu’ils « attendent la relève ».'],
     paths:{a:{label:'Secourir à pied',kind:'terrain',need:null,prep:'Accès par la cale ; aucun prérequis.',
         ins:P('endoume','Rejoindre la cale d’Endoume'),exp:P('pharo','Atteindre la plateforme isolée')},
       b:{label:'Navette de secours',kind:'paiement',need:{credits:40},prep:'Affréter une navette (40 crédits).',
         ins:P('vieux-port-sud','Affréter une navette de secours'),exp:P('pharo','Accoster à la plateforme')}},
     comp:{label:'La marée monte plus vite que prévu',line:'L’eau couvre déjà la passerelle.',
       clean:['Évacuer en chaîne avec les harnais',{any:[{energy:15},{credits:30}]}],force:['Évacuer les blessés d’abord, laisser le matériel','Tout le monde sort, mais les relevés de la plateforme sont perdus.']},
     choice:['Que demander ensuite ?',[C('clinique','Ouvrir une clinique de quai',[['calanques',1]],[['calanques','confiance',6]]),C('alerte','Exiger un réseau d’alerte',[['port',1]],[['calanques','acces',6]])]],
     ext:P('vieux-port','Ramener les rescapés au Vieux-Port'),
     cons:{key:'clinique',kind:'heal',place:'vieux-port-sud',amount:25,partial:10,label:'Clinique',text:'Clinique de quai à Rive-Neuve : soin gratuit une fois par jour de jeu (+25 intégrité ; +10 après un échec partiel).'}},
    {id:'O08',slug:'un-ciel-sous-licence',title:'Un ciel sous licence',lieu:'Joliette',sector:'port',tier:1,reward:220,
     giver:['Karim Delmas','chauffeur de navette suspendu'],brief:'joliette',
     objective:'Rouvrir une ligne suspendue',alternative:'Accord tarifaire',consequence:'Transport',
     intro:['La navette aérienne de la Joliette est suspendue : la licence a été rachetée pour être revendue plus cher.'],
     paths:{a:{label:'Rouvrir la ligne',kind:'technique',need:{energy:20},prep:'Relancer l’aiguillage (20 de charge).',
         ins:P('joliette','Entrer dans la gare maritime'),exp:P('joliette-nord','Relancer l’aiguillage de la navette')},
       b:{label:'Accord tarifaire',kind:'officielle',need:{acces:1},prep:'Rendez-vous à la concession (accès public requis).',
         ins:P('euromed','Négocier au bureau de la concession'),exp:P('joliette','Présenter l’accord au quai')}},
     comp:{label:'Le quai est sous scellé de licence',line:'Un scellé lumineux barre l’embarquement.',
       clean:['Présenter le mandat de la régie',{any:[{acces:1},{credits:40}]}],force:['Passer sous le scellé','La ligne rouvre, mais la licence reste contestée.']},
     choice:['Quel service ?',[C('sociale','Ligne publique à tarif social',[['port',1]],[['port','disponibilite',8]]),C('mixte','Ligne mixte, licence partagée',[['couronne',1]],[['port','confiance',6]])]],
     ext:P('station-zero','Rendre compte à Station Zéro'),
     cons:{key:'transport',kind:'flag',label:'Transport',text:'Ligne rouverte : ouvre la voie « accord de transport » de O15 même sans accès public.'}},
    {id:'O09',slug:'le-dernier-ferry',title:'Le dernier ferry',lieu:'Vieux-Port',sector:'port',tier:1,reward:200,event:'maree',
     giver:['Lina Marceau','docker de Phocée Libre'],brief:'mairie',
     objective:'Rétablir la traversée',alternative:'Réparation',consequence:'Accès maritime',
     intro:['Le dernier ferry-boat du Vieux-Port ne traverse plus : moteur en panne et autorisation retirée.'],
     paths:{a:{label:'Rétablir la traversée',kind:'officielle',need:{acces:1},prep:'Demande d’autorisation (accès public requis).',
         ins:P('mairie','Monter à bord du ferry-boat'),exp:P('vieux-port-sud','Obtenir l’autorisation de traversée')},
       b:{label:'Réparation',kind:'paiement',need:{credits:30},prep:'Pièces de la coopérative (30 crédits).',
         ins:P('vieux-port','Récupérer les pièces à la coopérative'),exp:P('mairie','Réparer le moteur')}},
     comp:{label:'Le moteur cale au milieu du bassin',line:'Le ferry dérive vers les pontons.',
       clean:['Remorquer avec les pêcheurs',{any:[{rep:['port',1]},{energy:15}]}],force:['Laisser dériver jusqu’au quai','Le ferry touche le quai : la coque est à reprendre.']},
     choice:['Qui gère la traversée ?',[C('gratuit','Traversée gratuite',[['port',1]],[['port','acces',8]]),C('cooperative','Traversée en coopérative',[['port',1]],[['port','confiance',6]])]],
     ext:P('vieux-port','Amarrer le ferry'),
     cons:{key:'acces-maritime',kind:'flag',label:'Accès maritime',text:'Traversée rétablie : ouvre la voie « coopérative » de O20 même sans confiance du secteur.'}},
    {id:'O10',slug:'la-cite-sans-courant',title:'La cité sans courant',lieu:'Garlaban',sector:'forge',tier:2,reward:230,event:'panne-electrique',
     giver:['Dr Jeanne Ribot','médecin de dispensaire'],brief:'camas',
     objective:'Rétablir l’énergie des soins',alternative:'Alimentation de secours',consequence:'Prix énergie',
     intro:['Le dispensaire des collines est dans le noir : le contrat d’énergie a donné la priorité aux entrepôts.'],
     paths:{a:{label:'Rétablir l’énergie des soins',kind:'technique',need:{energy:25},prep:'Rebrancher la sous-station (25 de charge).',
         ins:P('camas','Rejoindre le dispensaire dans le noir'),exp:P('rotonde','Rebrancher la sous-station')},
       b:{label:'Alimentation de secours',kind:'paiement',need:{credits:45},prep:'Louer un groupe de secours (45 crédits).',
         ins:P('rotonde','Louer un groupe de secours'),exp:P('camas','Installer le groupe au dispensaire')}},
     comp:{label:'Délestage : le réseau coupe à nouveau',line:'Les écrans du dispensaire s’éteignent une seconde fois.',
       clean:['Isoler la ligne des soins',{energy:15}],force:['Tout basculer sur la batterie','Le dispensaire tient la nuit, avec une autonomie réduite.']},
     choice:['Quelle priorité ?',[C('soins','Priorité aux soins',[['forge',1]],[['forge','confiance',6]]),C('partage','Partage avec le quartier',[['station',1]],[['forge','tension',-4]])]],
     ext:P('belle-de-mai','Faire le point à la Belle de Mai'),
     cons:{key:'prix-energie',kind:'price',label:'Prix énergie',text:'Énergie rétablie : disponibilité +10 et tension −6 dans la Forge, donc prix des comptoirs de la Forge en baisse.'},
     idx:[['forge','disponibilite',10],['forge','tension',-6]]},
    {id:'O11',slug:'le-soldat-proprietaire',title:'Le soldat propriétaire',lieu:'Bastion',sector:'corniche',tier:1,detailed:true,reward:240,
     giver:['Malo Brun','agent Euromed hors service'],brief:'fort-saint-jean',
     objective:'Aider un agent à quitter son contrat',alternative:'Médiation',consequence:'Confiance Euromed',
     intro:['Sur les remparts du Bastion, un agent du Directoire en civil vous attend. Son contrat le loue au Directoire jusqu’à ce que sa dette d’équipement soit soldée — c’est-à-dire jamais.',
       'Il veut partir. Il faudra vérifier que c’est bien sa volonté, et non celle de quelqu’un d’autre.'],
     paths:{a:{label:'Obtenir un recours',kind:'officielle',need:{acces:1},prep:'Recours contre la clause d’engagement (accès public requis).',
         ins:P('chambre-recours','Déposer le recours contre la clause d’engagement','Le greffe enregistre le recours ; il faudra la signature de l’agent.'),
         exp:P('fort-saint-jean','Vérifier sa volonté, en privé','Seuls, sans uniforme ni témoin du Directoire.')},
       b:{label:'Organiser un départ autorisé',kind:'paiement',need:{credits:40},prep:'Transport et papiers (40 crédits).',
         ins:P('vieux-port-sud','Organiser le départ (transport et papiers)','Une navette et des papiers de sortie en règle.'),
         exp:P('fort-saint-jean','Vérifier sa volonté, en privé','Seuls, sans uniforme ni témoin du Directoire.')}},
     consent:{step:1,key:'controle',max:60,refuse:'« Pas maintenant. » Il regarde la caméra du rempart. Il refuse de partir tant que le contrôle du Directoire est aussi serré. Son refus prévaut : le dossier est clos sans recrutement.'},
     comp:{label:'Son officier exige un dernier service',line:'Un message arrive : une dernière mission, ou le préavis double.',
       clean:['Faire valoir la médiation',{any:[{confiance:1},{rep:['corniche',1]}]}],force:['Partir sans solder le préavis','Il part, mais le préavis reste dû : le Directoire le garde en dossier.']},
     choice:['Quelle suite pour lui ?',[C('protection','Protection temporaire à Station Zéro',[['station',1],['corniche',-1]],[['corniche','controle',-4]],'Il dormira à Station Zéro le temps que le recours aboutisse. Personne ne le recrute : il choisira lui-même.'),
       C('mediation','Médiation avec le Directoire',[['corniche',1]],[['corniche','confiance',8]],'Le Directoire accepte une médiation : le contrat est rompu sans pénalité.')]],
     ext:P('station-zero','L’accompagner jusqu’à Station Zéro'),
     cons:{key:'confiance-euromed',kind:'flag',label:'Confiance Euromed',text:'Confiance Euromed modifiée selon le choix (réputation et indices de la Corniche) ; aucun recrutement.'}},
    {id:'O12',slug:'la-peau-du-marche',title:'La peau du marché',lieu:'Velours',sector:'velours',tier:1,reward:220,
     giver:['Nara Velvet','artiste des Docks de Velours'],brief:'docks',
     objective:'Prouver une appropriation d’apparence',alternative:'Arbitrage',consequence:'Commerce',
     intro:['Une boutique des Docks vend une « peau » qui reproduit l’apparence de Nara, sans son accord.'],
     paths:{a:{label:'Prouver l’appropriation',kind:'technique',need:{energy:20},prep:'Analyse des gabarits (20 de charge).',
         ins:P('docks','Entrer dans la boutique de peaux'),exp:P('terrasses-port','Remonter la chaîne du gabarit')},
       b:{label:'Arbitrage',kind:'sociale',need:{any:[{confiance:1},{flag:'droits-image'}]},prep:'Saisir l’arbitre du Réseau (confiance, ou droits d’image de O02).',
         ins:P('docks','Saisir l’arbitre du Réseau'),exp:P('docks','Confronter le vendeur devant l’arbitre')}},
     comp:{label:'Le vendeur détruit son stock',line:'Les gabarits partent à la broyeuse.',
       clean:['Sauvegarder les gabarits avec la plaignante',{energy:10}],force:['Se contenter des factures','Les factures prouvent la vente, pas la copie.']},
     choice:['Quelle issue ?',[C('restitution','Restitution et retrait',[['velours',1]],[['velours','confiance',6]]),C('licence','Licence libre consentie',[['velours',1]],[['velours','disponibilite',6]])]],
     ext:P('docks','Clore l’arbitrage aux Docks'),
     cons:{key:'commerce',kind:'price',label:'Commerce',text:'Commerce assaini : disponibilité +8, tension −4 aux Docks de Velours (prix des comptoirs du secteur).'},
     idx:[['velours','disponibilite',8],['velours','tension',-4]]},
    {id:'O13',slug:'la-conscience-temoin',title:'La conscience témoin',lieu:'If',sector:'if',tier:2,reward:250,
     giver:['Odile Marchetti','greffière de la Maison d’If'],brief:'chambre-recours',
     objective:'Préserver une archive consentante',alternative:'Audition',consequence:'Preuve',
     intro:['Une conscience archivée à If a vu ce qu’il ne fallait pas voir. Elle accepte de témoigner — à condition d’être entendue avant toute copie.'],
     paths:{a:{label:'Préserver l’archive',kind:'technique',need:{energy:25},prep:'Canal de lecture protégé (25 de charge).',
         ins:P('ferry-if','Recevoir l’archive à l’embarcadère'),exp:P('noyau-venus','Isoler l’archive des serveurs de la peine')},
       b:{label:'Audition',kind:'officielle',need:{acces:1},prep:'Audience au greffe (accès public requis).',
         ins:P('chambre-recours','Ouvrir l’audience'),exp:P('chambre-recours','Entendre l’archive en séance')}},
     comp:{label:'L’archive demande à être entendue avant toute copie',line:'Son consentement est la condition du témoignage.',
       clean:['Recueillir son accord explicite par un canal dédié',{energy:10}],force:['Reporter la copie','L’archive est préservée en l’état, sans copie : la preuve reste fragile.']},
     choice:['Que faire de l’archive ?',[C('preuve','La verser comme preuve',[['if',1]],[['if','acces',6]]),C('hors','La garder hors procédure',[['station',1]],[['if','confiance',6]])]],
     ext:P('station-zero','Mettre l’archive à l’abri à Station Zéro'),
     cons:{key:'preuve',kind:'flag',label:'Preuve',text:'Preuve conservée : ouvre la voie « témoignages » de O06 même sans confiance du secteur.'}},
    {id:'O14',slug:'les-enfants-du-signal',title:'Les enfants du signal',lieu:'Notre-Dame',sector:'relais',tier:3,reward:240,
     giver:['Lou Ferrat','technicienne d’antenne'],brief:'ndg-montee',
     objective:'Enquêter sur une communauté adulte de disciples',alternative:'Débat',consequence:'Accès sanctuaire',
     intro:['Des adultes se sont installés autour du relais et disent recevoir le signal. Leurs familles s’inquiètent ; eux affirment avoir choisi.'],
     paths:{a:{label:'Enquêter sur la communauté',kind:'terrain',need:null,prep:'Visite ouverte ; aucun prérequis.',
         ins:P('ndg-montee','Rejoindre le campement'),exp:P('ndg','Écouter les membres, un par un')},
       b:{label:'Débat',kind:'sociale',need:{any:[{confiance:1},{flag:'interpretation-choeur'}]},prep:'Débat public (confiance, ou interprétation de O05).',
         ins:P('ndg','Organiser un débat sur le parvis'),exp:P('ndg-garage','Recueillir les positions au pied de la colline')}},
     comp:{label:'Un membre veut partir, un autre l’en dissuade',line:'Chacun est adulte ; chacun peut partir ou rester.',
       clean:['Garantir à chacun le droit de partir et de rester',{any:[{confiance:1},{credits:20}]}],force:['Quitter les lieux sans médiation','Personne n’est contraint, mais la question reste ouverte.']},
     choice:['Le sanctuaire ?',[C('ouvert','Sanctuaire ouvert aux visiteurs',[['relais',1]],[['relais','acces',8]]),C('protege','Sanctuaire protégé, visites sur accord',[['calanques',1]],[['relais','confiance',6]])]],
     ext:P('ndg-garage','Redescendre et faire le point'),
     cons:{key:'acces-sanctuaire',kind:'rest',place:'ndg',amount:6,partial:3,label:'Accès sanctuaire',text:'Salle d’écoute ouverte à Notre-Dame : une fois par jour de jeu, tension −6 (−3 après un échec partiel).'}},
    {id:'O15',slug:'le-port-des-exiles',title:'Le port des exilés',lieu:'Estaque',sector:'station',tier:2,reward:230,
     giver:['Naïma Khel','coordinatrice de la Cellule NULL'],brief:'arenc',
     objective:'Organiser un refuge',alternative:'Accord de transport',consequence:'Capacité refuge',
     intro:['Des familles sans bail arrivent par la mer. Il faut un refuge avant la nuit.'],
     paths:{a:{label:'Organiser le refuge',kind:'paiement',need:{credits:30},prep:'Matériel de couchage (30 crédits).',
         ins:P('arenc','Ouvrir l’entrepôt des quais d’Arenc'),exp:P('mole-arenc','Installer le refuge sur le môle')},
       b:{label:'Accord de transport',kind:'officielle',need:{any:[{acces:1},{flag:'transport'}]},prep:'Accord de navettes (accès public, ou ligne rouverte par O08).',
         ins:P('joliette','Négocier les navettes à la gare maritime'),exp:P('arenc','Accueillir les familles à Arenc')}},
     comp:{label:'Une inspection de licences arrive',line:'Des agents demandent les papiers de chacun.',
       clean:['Montrer les registres d’accueil volontaire',{any:[{confiance:1},{credits:30}]}],force:['Disperser le refuge pour la nuit','Les familles sont à l’abri, mais séparées.']},
     choice:['Quel refuge ?',[C('ouvert','Refuge ouvert',[['station',1]],[['station','acces',6]]),C('discret','Refuge discret',[['station',1]],[['station','controle',-6]])]],
     ext:P('belle-de-mai','Inscrire les familles au Refuge des Noms'),
     cons:{key:'capacite-refuge',kind:'rest',place:'belle-de-mai',amount:8,partial:4,label:'Capacité refuge',text:'Refuge agrandi à la Belle de Mai : une fois par jour de jeu, tension −8 (−4 après un échec partiel).'}},
    {id:'O16',slug:'les-machines-en-greve',title:'Les machines en grève',lieu:'Aubagne',sector:'forge',tier:3,reward:250,event:'greve',
     giver:['Lucie Pagès','contremaîtresse de maintenance'],brief:'rotonde',
     objective:'Résoudre un conflit de maintenance',alternative:'Réparation publique',consequence:'Stocks',
     intro:['Les robots de maintenance refusent de travailler : leurs consignes de sécurité ont été désactivées pour tenir les cadences.'],
     paths:{a:{label:'Résoudre le conflit',kind:'technique',need:{energy:20},prep:'Lire les journaux des robots (20 de charge).',
         ins:P('rotonde','Entrer dans l’atelier arrêté'),exp:P('belle-de-mai','Comparer les consignes et les incidents')},
       b:{label:'Réparation publique',kind:'paiement',need:{credits:35},prep:'Pièces et atelier ouvert au public (35 crédits).',
         ins:P('belle-de-mai','Ouvrir un atelier de réparation public'),exp:P('rotonde','Réparer les robots devant les ouvriers')}},
     comp:{label:'Les robots refusent un ordre dangereux',line:'Le contremaître veut forcer la reprise.',
       clean:['Retirer l’ordre et réécrire la consigne de sécurité',{energy:10}],force:['Arrêter la chaîne entière','Plus d’accident, mais plus de production non plus.']},
     choice:['Où vont les stocks ?',[C('publics','Stocks publics',[['forge',1]],[['forge','acces',6]]),C('atelier','Stocks à l’atelier',[['forge',1]],[['forge','confiance',6]])]],
     ext:P('station-zero','Rendre compte à Station Zéro'),
     cons:{key:'stocks',kind:'price',label:'Stocks',text:'Stocks reconstitués : disponibilité +10 dans la Forge (prix des comptoirs du secteur).'},
     idx:[['forge','disponibilite',10]]},
    {id:'O17',slug:'le-silence-de-venus',title:'Le silence de VÉNUS',lieu:'Spectre',sector:'couronne',tier:3,reward:270,event:'rupture-reseau',
     giver:['Théo Lainé','analyste indépendant'],brief:'noyau-venus',
     objective:'Vérifier une prédiction',alternative:'Enquête physique',consequence:'Confiance',
     intro:['VÉNUS a prédit une émeute aux Docks dans trois jours. La prédiction sert déjà à refuser des baux.'],
     paths:{a:{label:'Vérifier la prédiction',kind:'technique',need:{energy:30},prep:'Plongée dans Spectre (30 de charge ; dialogue).',
         ins:P('noyau-venus','Se brancher au Noyau VÉNUS'),exp:P('noyau-venus','Remonter les sources de la prédiction')},
       b:{label:'Enquête physique',kind:'terrain',need:null,prep:'Enquête de terrain ; aucun prérequis.',
         ins:P('euromed','Interroger les agents de la concession'),exp:P('tour-marseillaise','Consulter les sources papier aux Archives')}},
     comp:{label:'La prédiction change quand on l’observe',line:'Chaque lecture modifie le score.',
       clean:['Figer une copie horodatée',{credits:30}],force:['Publier la version partielle','La vérification est contestable.']},
     choice:['Que faire ?',[C('publier','Publier la vérification',[['velours',1],['couronne',-1]],[['couronne','controle',-6]]),C('alerter','Alerter discrètement les personnes visées',[['station',1]],[['couronne','confiance',4]])]],
     ext:P('station-zero','Mettre la copie à l’abri'),
     cons:{key:'confiance',kind:'flag',label:'Confiance',text:'Confiance dans les prédictions de VÉNUS modifiée (indices de la Couronne).'}},
    {id:'O18',slug:'l-ombre-de-la-couronne',title:'L’ombre de la Couronne',lieu:'Couronne',sector:'couronne',tier:2,reward:250,
     giver:['Éva Giraud','juriste de la Chambre Civique des Recours'],brief:'tour-marseillaise',
     objective:'Identifier un conflit d’intérêts',alternative:'Publication',consequence:'Réputation',
     intro:['Un administrateur de SÔMA siège aussi au conseil qui attribue les licences de soins. Il faut le prouver.'],
     paths:{a:{label:'Identifier le conflit',kind:'technique',need:{energy:20},prep:'Croiser les registres (20 de charge).',
         ins:P('tour-marseillaise','Accéder aux registres du siège'),exp:P('euromed','Croiser les registres des licences')},
       b:{label:'Publication',kind:'sociale',need:{confiance:1},prep:'Des témoins acceptent d’être cités (confiance requise).',
         ins:P('docks','Rencontrer la rédaction des Docks'),exp:P('tour-marseillaise','Faire confirmer les faits au siège')}},
     comp:{label:'Le conseil reporte la séance',line:'Le procès-verbal disparaît de l’ordre du jour.',
       clean:['Obtenir le procès-verbal par le greffe',{any:[{acces:1},{credits:40}]}],force:['Publier sans le procès-verbal','La publication tient, mais sans pièce officielle.']},
     choice:['Quelle suite ?',[C('audit','Exiger un audit',[['couronne',1]],[['couronne','confiance',6]]),C('noms','Publier les noms',[['station',1],['couronne',-1]],[['couronne','acces',6]])]],
     ext:P('station-zero','Archiver le dossier'),
     cons:{key:'reputation',kind:'flag',label:'Réputation',text:'Réputation de la Couronne modifiée selon le choix (réputation et indices).'}},
    {id:'O19',slug:'les-plongeurs-de-neree',title:'Les plongeurs de Nérée',lieu:'Calanques',sector:'calanques',tier:3,reward:260,
     giver:['Ysée Arnaud','plongeuse et chercheuse'],brief:'endoume',
     objective:'Retrouver une équipe de plongée',alternative:'Drone de secours',consequence:'Accès laboratoire',
     intro:['L’équipe du laboratoire Nérée ne répond plus depuis la dernière plongée.'],
     paths:{a:{label:'Retrouver l’équipe',kind:'terrain',need:null,prep:'Recherche depuis la côte ; aucun prérequis.',
         ins:P('endoume','Partir de la cale d’Endoume'),exp:P('pharo','Suivre la balise le long de la côte')},
       b:{label:'Drone de secours',kind:'technique',need:{energy:25},prep:'Piloter un drone (25 de charge).',
         ins:P('vieux-port-sud','Lancer le drone depuis Rive-Neuve'),exp:P('pharo','Localiser l’équipe au sonar')}},
     comp:{label:'Le signal de l’équipe faiblit',line:'La balise n’émet plus qu’une fois par minute.',
       clean:['Relayer le signal par la balise',{energy:10}],force:['Remonter les plongeurs sans leurs relevés','Tout le monde remonte ; les relevés restent au fond.']},
     choice:['Le laboratoire ?',[C('ouvert','Ouvrir le laboratoire aux secours',[['calanques',1]],[['calanques','acces',8]]),C('scelle','Laisser le laboratoire sous scellé',[['couronne',1]],[['calanques','controle',4]])]],
     ext:P('vieux-port','Ramener l’équipe au Vieux-Port'),
     cons:{key:'acces-laboratoire',kind:'flag',label:'Accès laboratoire',text:'Accès au laboratoire Nérée consigné (effets : réputation et indices des Calanques).'}},
    {id:'O20',slug:'le-chantier-des-libres',title:'Le chantier des libres',lieu:'La Ciotat',sector:'port',tier:3,reward:260,
     giver:['Maëlys Roux','coopérative du chantier'],brief:'j4',
     objective:'Remettre en service un ferry',alternative:'Coopérative',consequence:'Navigation',
     intro:['Une coopérative veut remettre à l’eau un ferry abandonné par sa concession.'],
     paths:{a:{label:'Remettre le ferry en service',kind:'paiement',need:{credits:40},prep:'Pièces et calfatage (40 crédits).',
         ins:P('j4','Monter sur le chantier'),exp:P('vieux-port-sud','Essayer le ferry dans le bassin')},
       b:{label:'Coopérative',kind:'sociale',need:{any:[{confiance:1},{flag:'acces-maritime'}]},prep:'Associer les marins (confiance, ou accès maritime de O09).',
         ins:P('mairie','Réunir les marins au ferry-boat'),exp:P('j4','Voter le plan de remise en service')}},
     comp:{label:'La coque prend l’eau à l’essai',line:'Une voie d’eau s’ouvre à la proue.',
       clean:['Calfater avec les anciens du chantier',{any:[{credits:25},{energy:15}]}],force:['Lancer le ferry à demi-charge','Le ferry navigue, à demi-charge seulement.']},
     choice:['Quelle navigation ?',[C('cooperative','Navigation coopérative',[['port',1]],[['port','confiance',6]]),C('concession','Concession partagée',[['couronne',1]],[['port','disponibilite',6]])]],
     ext:P('vieux-port','Amarrer au Vieux-Port'),
     cons:{key:'navigation',kind:'flag',label:'Navigation',text:'Navigation coopérative consignée (le Vieux-Port n’a pas de comptoir v27 : indices consignés).'}},
    {id:'O21',slug:'la-memoire-des-rues',title:'La mémoire des rues',lieu:'Vieux-Port',sector:'port',tier:1,reward:190,
     giver:['Odette Brémond','habitante du Panier'],brief:'panier',
     objective:'Recueillir des témoignages',alternative:'Archives',consequence:'Journal',
     intro:['Les anciens du Panier racontent une ville que les relevés de SÔMA n’ont pas retenue. Ils veulent qu’on l’écrive.'],
     paths:{a:{label:'Recueillir les témoignages',kind:'sociale',need:null,prep:'Chaque témoin choisit ce qu’il confie ; aucun prérequis.',
         ins:P('panier','Frapper aux portes du Panier'),exp:P('vieux-port','Enregistrer les récits sur le quai')},
       b:{label:'Archives',kind:'officielle',need:{acces:1},prep:'Salle de lecture des Archives (accès public requis).',
         ins:P('tour-marseillaise','Consulter les Archives départementales'),exp:P('panier','Confronter les archives aux récits')}},
     comp:{label:'Un témoin retire son récit',line:'Il ne veut plus que son nom apparaisse. C’est son droit.',
       clean:['Retirer le récit et le remplacer par une source d’archive',{any:[{energy:10},{credits:20}]}],force:['Publier le recueil incomplet','Le journal paraît avec un trou au milieu.']},
     choice:['Quel journal ?',[C('public','Journal public des rues',[['port',1]],[['port','acces',6]]),C('quartier','Journal réservé au quartier',[['port',1]],[['port','confiance',6]])]],
     ext:P('station-zero','Copier le journal à Station Zéro'),
     cons:{key:'journal',kind:'memory',amount:10,partial:4,label:'Journal',text:'Journal des rues : mémoire +10 une seule fois (+4 après un échec partiel).'}},
    {id:'O22',slug:'l-agent-sans-visage',title:'L’agent sans visage',lieu:'Corniche',sector:'corniche',tier:2,reward:230,event:'controle-licence',
     giver:['Salomé Nkoulou','médiatrice'],brief:'pharo',
     objective:'Vérifier une identité contestée',alternative:'Médiation',consequence:'Licence',
     intro:['Un agent de la Corniche a deux dossiers et deux visages. Sa licence est suspendue tant qu’on ne sait pas lequel est le sien.'],
     paths:{a:{label:'Vérifier l’identité',kind:'technique',need:{energy:20},prep:'Comparer les registres (20 de charge).',
         ins:P('pharo','Rencontrer l’agent'),exp:P('noyau-venus','Comparer les registres d’identité')},
       b:{label:'Médiation',kind:'sociale',need:{confiance:1},prep:'Médiation acceptée par les deux parties (confiance requise).',
         ins:P('chambre-recours','Ouvrir la médiation'),exp:P('pharo','Entendre l’agent et ses proches')}},
     comp:{label:'Deux registres donnent deux visages',line:'Les deux sont signés par le Directoire.',
       clean:['Confronter les registres devant témoin',{credits:30}],force:['Retenir le registre le plus récent','La licence est rendue, mais le doute demeure.']},
     choice:['La licence ?',[C('rendue','Rendre sa licence à l’agent',[['corniche',1]],[['corniche','confiance',6]]),C('suspendue','Suspendre le temps d’un recours',[['station',1]],[['corniche','controle',6]])]],
     ext:P('station-zero','Rendre compte à Station Zéro'),
     cons:{key:'licence',kind:'flag',label:'Licence',text:'Licence de l’agent tranchée (réputation et indices de la Corniche).'}},
    {id:'O23',slug:'le-marche-des-reves',title:'Le marché des rêves',lieu:'Velours',sector:'velours',tier:3,reward:250,
     giver:['Clara Mestre','auditrice indépendante'],brief:'docks',
     objective:'Enquêter sur une manipulation affective',alternative:'Audit volontaire',consequence:'Services',
     intro:['Une boutique vend des rêves émotionnels. Certains clients reviennent tous les soirs sans savoir pourquoi.'],
     paths:{a:{label:'Enquêter sur la manipulation',kind:'technique',need:{energy:25},prep:'Analyser les rêves vendus (25 de charge).',
         ins:P('docks','Entrer dans la boutique de rêves'),exp:P('terrasses-port','Remonter jusqu’au fournisseur')},
       b:{label:'Audit volontaire',kind:'officielle',need:{acces:1},prep:'Audit accepté par la boutique (accès public requis).',
         ins:P('euromed','Obtenir le mandat d’audit'),exp:P('docks','Auditer la boutique')}},
     comp:{label:'Un client demande à garder son rêve',line:'Il sait ce que c’est, et il le veut quand même.',
       clean:['Respecter son choix et auditer le reste',{confiance:1}],force:['Suspendre toute la boutique','Plus aucune manipulation, mais plus aucun service non plus.']},
     choice:['Les services ?',[C('encadres','Services encadrés',[['velours',1]],[['velours','confiance',6]]),C('fermes','Fermeture des rêves induits',[['velours',1]],[['velours','controle',-4]])]],
     ext:P('docks','Remettre le rapport d’audit'),
     cons:{key:'services',kind:'price',label:'Services',text:'Services assainis : tension −6 aux Docks de Velours (prix des comptoirs du secteur).'},
     idx:[['velours','tension',-6]]},
    {id:'O24',slug:'le-pacte-du-mistral',title:'Le pacte du Mistral',lieu:'Garlaban',sector:'calanques',tier:3,reward:260,event:'mistral',
     giver:['Paul Ricaud','conseil des éoliennes'],brief:'camas',
     objective:'Arbitrer un partage énergétique',alternative:'Négociation',consequence:'Stabilité',
     intro:['Les éoliennes des collines produisent plus que jamais ; personne ne s’accorde sur qui en profite.'],
     paths:{a:{label:'Arbitrer le partage',kind:'officielle',need:{acces:1},prep:'Arbitrage public (accès public requis).',
         ins:P('camas','Rejoindre la table de négociation'),exp:P('rotonde','Relever la production réelle')},
       b:{label:'Négociation',kind:'sociale',need:{any:[{confiance:1},{energy:15}]},prep:'Chaque quartier envoie un délégué (confiance), ou vous réunissez les délégués en visioconférence (15 de charge).',
         ins:P('belle-de-mai','Réunir les délégués des quartiers'),exp:P('camas','Négocier en plein vent')}},
     comp:{label:'Le vent tombe pendant la séance',line:'Les chiffres de production deviennent invérifiables.',
       clean:['Établir un relevé commun',{energy:15}],force:['Signer sur les chiffres de la veille','Le pacte tient, sur des chiffres contestés.']},
     choice:['Quel partage ?',[C('quotas','Quotas par quartier',[['calanques',1]],[['calanques','confiance',6]]),C('reserve','Réserve commune',[['station',1]],[['forge','disponibilite',6]])]],
     ext:P('station-zero','Déposer le pacte à Station Zéro'),
     cons:{key:'stabilite',kind:'flag',label:'Stabilité',text:'Pacte du Mistral signé : stabilité consignée (indices des Calanques et de la Forge selon le choix).'}}
  ];
  const OPS=Object.freeze(RAW.map(o=>Object.freeze({...o,key:PREFIX+o.id.toLowerCase(),art:`operation-${o.id.toLowerCase()}-${o.slug}`,
    paths:Object.freeze(o.paths),idx:Object.freeze(o.idx||[])})));
  const OP=Object.freeze(Object.fromEntries(OPS.map(o=>[o.id,o])));
  const OP_BY_KEY=Object.freeze(Object.fromEntries(OPS.map(o=>[o.key,o])));
  const PATHS=Object.freeze(['a','b']);

  /* ---------------- pure helpers ---------------- */
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const finite=v=>typeof v==='number'&&Number.isFinite(v);
  const copy=v=>JSON.parse(JSON.stringify(v));
  function fresh(){return {v:1,ops:{},idx:{},applied:[],cons:{},services:{}};}
  function normIdx(raw){
    const out={};
    for(const s of SECTOR_IDS){const r=raw?.[s];if(!r||typeof r!=='object')continue;const row={};
      for(const k of IDX){const v=r[k];if(finite(v)&&Math.round(v)!==CONFIG.base)row[k]=clamp(Math.round(v),CONFIG.min,CONFIG.max);}
      if(Object.keys(row).length)out[s]=row;}
    return out;
  }
  function normalize(raw){
    const out=fresh();if(!raw||typeof raw!=='object')return out;
    for(const [id,r] of Object.entries(raw.ops||{})){const op=OP[id];if(!op||!r||typeof r!=='object')continue;
      const o={};
      if(PATHS.includes(r.path))o.path=r.path;
      if(Array.isArray(r.heard))o.heard=[...new Set(r.heard.filter(i=>i===0||i===1))];
      if(['clean','force','event'].includes(r.comp))o.comp=r.comp;
      if(op.choice[1].some(c=>c.id===r.choice))o.choice=r.choice;
      if(r.partial===true)o.partial=true;
      if(['success','partial','refus'].includes(r.outcome))o.outcome=r.outcome;
      if(Number.isInteger(r.abandons)&&r.abandons>0)o.abandons=Math.min(r.abandons,99);
      if(Number.isInteger(r.paid)&&r.paid>=0)o.paid=Math.min(r.paid,100000);
      if(Object.keys(o).length)out.ops[id]=o;}
    out.idx=normIdx(raw.idx);
    if(Array.isArray(raw.applied))out.applied=[...new Set(raw.applied.filter(k=>typeof k==='string'&&/^O\d\d:[a-z]{3,12}$/.test(k)&&OP[k.slice(0,3)]))].slice(-CONFIG.maxApplied);
    for(const [k,c] of Object.entries(raw.cons||{})){const op=OPS.find(o=>o.cons.key===k);
      if(op&&c&&c.op===op.id&&['success','partial'].includes(c.variant))out.cons[k]={op:op.id,variant:c.variant};}
    for(const [k,d] of Object.entries(raw.services||{}))if(OPS.some(o=>o.cons.key===k)&&Number.isInteger(d)&&d>=0&&d<1e6)out.services[k]=d;
    return out;
  }
  function idxValue(rec,sector,key){const v=rec?.idx?.[sector]?.[key];return finite(v)?v:CONFIG.base;}
  function sectorIndices(rec,sector){return Object.fromEntries(IDX.map(k=>[k,idxValue(rec,sector,k)]));}
  // One bounded transaction set, applied once per key (O01:success, O01:abandon…).
  function applyTx(rec,key,txs){
    const r=normalize(rec);if(r.applied.includes(key))return {rec:r,applied:[],skipped:true};
    const applied=[];
    for(const [sector,k,delta] of txs||[]){
      if(!SECTORS[sector]||!IDX.includes(k)||!finite(delta))continue;
      const d=clamp(Math.round(delta),-CONFIG.maxTx,CONFIG.maxTx),before=idxValue(r,sector,k),after=clamp(before+d,CONFIG.min,CONFIG.max);
      if(after!==before){r.idx[sector]??={};r.idx[sector][k]=after;applied.push({sector,key:k,before,after});}
    }
    r.applied.push(key);r.applied=r.applied.slice(-CONFIG.maxApplied);r.idx=normIdx(r.idx);
    return {rec:r,applied,skipped:false};
  }
  function priceFactor(rec,sector){
    if(!SECTORS[sector])return 1;
    const t=idxValue(rec,sector,'tension')-CONFIG.base,d=idxValue(rec,sector,'disponibilite')-CONFIG.base;
    return 1+clamp(t*CONFIG.priceSlope-d*CONFIG.priceSlope,-CONFIG.priceCap,CONFIG.priceCap);
  }
  function isNight(time){const h=finite(time)?((time%24)+24)%24:12;return h>=20||h<5;}
  // ctx: {rec, sector, energy, credits, time, rep:fn(d)}
  function needOk(need,ctx,sector){
    if(!need||typeof need!=='object')return true;
    if(Array.isArray(need.any))return need.any.some(n=>needOk(n,ctx,sector));
    if(need.acces)return idxValue(ctx.rec,sector,'acces')>=CONFIG.gate;
    if(need.confiance)return idxValue(ctx.rec,sector,'confiance')>=CONFIG.gate;
    if(finite(need.energy))return (Number(ctx.energy)||0)>=need.energy;
    if(finite(need.credits))return (Number(ctx.credits)||0)>=need.credits;
    if(Array.isArray(need.rep))return (Number(ctx.rep?.(need.rep[0]))||0)>=need.rep[1];
    if(need.flag)return !!ctx.rec?.cons?.[need.flag];
    if(need.night)return isNight(ctx.time);
    return true;
  }
  // The option actually used (first satisfied alternative) and its cost.
  function needPick(need,ctx,sector){
    if(!need||typeof need!=='object')return {};
    if(Array.isArray(need.any)){for(const n of need.any)if(needOk(n,ctx,sector))return needPick(n,ctx,sector);return null;}
    return needOk(need,ctx,sector)?need:null;
  }
  function needText(need,sector){
    if(!need||typeof need!=='object'||!Object.keys(need).length)return 'aucun prérequis';
    if(Array.isArray(need.any))return need.any.map(n=>needText(n,sector)).join(' ou ');
    const sn=SECTORS[sector]?.name||sector;
    if(need.acces)return `accès public ${sn} ≥ ${CONFIG.gate}`;
    if(need.confiance)return `confiance ${sn} ≥ ${CONFIG.gate}`;
    if(finite(need.energy))return `${need.energy} de charge cyberdeck`;
    if(finite(need.credits))return `${need.credits} crédits`;
    if(Array.isArray(need.rep))return `réputation ${SECTORS[need.rep[0]]?.faction||need.rep[0]} ≥ ${need.rep[1]}`;
    if(need.flag){const o=OPS.find(x=>x.cons.key===need.flag);return `conséquence « ${o?.cons.label||need.flag} » (${o?.id||'?'})`;}
    if(need.night)return 'de nuit (20 h – 5 h)';
    return 'prérequis';
  }
  function tierOpen(op,opsDone,actDone){
    if(op.tier<=1)return true;
    const t=op.tier===2?CONFIG.tier2:CONFIG.tier3;
    return opsDone>=t.ops||actDone>=t.act;
  }
  function tierText(op){
    if(op.tier<=1)return 'disponible dès le début';
    const t=op.tier===2?CONFIG.tier2:CONFIG.tier3;
    return `après ${t.ops} opération${t.ops>1?'s':''} secondaire${t.ops>1?'s':''} close${t.ops>1?'s':''} ou ${t.act} opération${t.act>1?'s':''} de l’Acte III`;
  }
  function pathOf(op,r){return PATHS.includes(r?.path)?r.path:'a';}
  function stepsOf(op,path){const p=op.paths[path]||op.paths.a;return [p.ins.place,p.exp.place,p.exp.place,op.ext.place].map(id=>PLACES[id].cell);}
  function stepLabelsOf(op,path){const p=op.paths[path]||op.paths.a;
    return [p.ins,p.exp,{place:p.exp.place,label:'Complication — '+op.comp.label},op.ext].map(s=>`${s.label} · ${PLACES[s.place].name}`);}
  // Effects decided at the debrief (bilan): reward, reputation, indices, consequence.
  function planBilan(op,r){
    const partial=r?.partial===true,choice=op.choice[1].find(c=>c.id===r?.choice)||null,s=op.sector;
    const rep=[...(partial?[[s,1]]:[[s,2]]),...(choice?choice.rep:[])];
    const idx=[...(partial?[[s,'tension',4],[s,'confiance',-3],[s,'controle',3]]:[[s,'confiance',6],[s,'tension',-4]]),...(choice?choice.idx:[]),...(partial?[]:op.idx)];
    return {variant:partial?'partial':'success',pay:partial?Math.round(op.reward*CONFIG.partialPay):op.reward,rep,idx,cons:op.cons};
  }
  function consentRefused(op,rec){const c=op.consent;if(!c)return false;return idxValue(rec,op.sector,c.key)>=c.max;}
  function contractDef(op){
    return {id:op.key,district:op.sector,title:`${op.id} · ${op.title}`,giver:`${op.giver[0]} (${op.giver[1]})`,reward:op.reward,rep:0,
      get steps(){return stepsOf(op,pathOf(op,liveRec().ops[op.id])).map(zoneOf);},
      get stepLabels(){return stepLabelsOf(op,pathOf(op,liveRec().ops[op.id]));},
      // Native tracker: acceptance at the briefing cell, hand-in (bilan) at the extraction cell.
      get deskZone(){const st=S()?.contracts?.[op.key]?.status;return zoneOf(PLACES[!st||st==='available'?op.brief:op.ext.place].cell);},brief:`${op.objective} (${op.lieu}). ${op.intro[0]}`,
      completion:`Opération ${op.id} close. Conséquence : ${op.cons.label}.`,operations79:true};
  }
  function sheetSpec(op){
    const pl=id=>PLACES[id];
    return {title:`${op.id} · ${op.title}`,source:`Opérations corporatistes (lot 05) · contrat v20 ${op.key}`,
      situation:op.intro.join(' ').slice(0,700),
      lieu:`Bible : ${op.lieu}. En jeu : ${pl(op.brief).name} (${pl(op.brief).cell})${pl(op.brief).sub?' — '+pl(op.brief).sub:''}`.slice(0,600),
      objectifs:['Briefing et préparation : '+pl(op.brief).name,...PATHS.map(k=>`Voie ${k.toUpperCase()} (${op.paths[k].label}) : ${op.paths[k].ins.label} puis ${op.paths[k].exp.label}`),
        `Complication : ${op.comp.label}`,`Choix : ${op.choice[0]}`,`Extraction et bilan : ${op.ext.label} · ${pl(op.ext.place).name}`],
      preuve:'Chaque étape se valide sur son point d’intervention dans la bonne cellule réelle (advanceContract natif) ; le bilan exige l’extraction validée.',
      approches:PATHS.map(k=>({label:`${op.paths[k].label} (${op.paths[k].kind})`,supported:true,detail:needText(op.paths[k].need,op.sector)})),
      reactions:`Complication « ${op.comp.label} » : résolution propre (${needText(op.comp.clean[1],op.sector)}) ou passage en force = échec partiel (conséquences conservées, demi-récompense). Abandon possible avant l’extraction : aucune récompense, tension +3 une seule fois.`.slice(0,880),
      etatApresRetour:`Contrat « done », reçu contract-${op.key}. Conséquence : ${op.cons.label} — ${op.cons.text}`.slice(0,880),
      recompense:`${op.reward} crédits une seule fois (moitié après un échec partiel), réputation et indices économiques du secteur ${SECTORS[op.sector].name}.`,
      reprise:'Sauvé par le sérialiseur natif (state.contracts, contractReceipts) ; voie, choix et indices dans state.flags.operations79.'};
  }
  function canonSection(){
    return {id:'operations',title:'Opérations corporatistes O01–O24',
      lead:'Les vingt-quatre opérations secondaires du lot 05, jouables dans Marseille réelle. Les sept étapes et les cinq fins canoniques ne changent pas.',
      source:'Source : CORPORATE_OPERATIONS_BIBLE.md (lot 05), branche docs/shared-universe-bible. Lieux de la bible posés sur des cellules réelles, écarts affichés.',
      entries:[
        {title:'Structure jouable',status:'jeu',text:'Briefing, préparation (choix d’une voie parmi deux), insertion, exploration, complication, choix, extraction et bilan, chacune sur un point d’intervention natif dans une cellule réelle.'},
        {title:'Récompense après extraction',status:'jeu',text:'Paiement unique par le reçu de contrat natif, au bilan seulement ; échec partiel : conséquences conservées, demi-récompense ; abandon : aucune récompense.'},
        {title:'Guerre économique',status:'jeu',text:'Neuf secteurs, cinq indices bornés (10–90) modifiés par transactions uniques ; disponibilité et tension changent les prix des comptoirs v27 du secteur ; accès et confiance ouvrent des voies ; aucune route n’est jamais toute fermée.'},
        {title:'Tranches O01, O05, O11',status:'jeu',text:'Séquences écrites de la bible : résidents au pied de la tour et ascenseur fermé ; deux interprétations et pas de communion imposée ; volonté de l’agent vérifiée, clôture sans recrutement s’il refuse.'},
        {title:'Escouades et procédures',status:'jeu',text:'Les escouades corporatistes patrouillent dans Marseille réelle selon le contrôle du secteur, non hostiles par défaut (Codex › Territoires) ; aucune procédure militaire réelle n’est simulée.'}]};
  }

  /* ---------------- browser runtime ---------------- */
  const g=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  const soma=()=>root.__SOMA__;
  const S=()=>soma()?.state;
  const R={installed:{},errors:[],points:[],pos:typeof WeakMap==='function'?new WeakMap():null,card:null};
  function err(e){if(R.errors.length<12)R.errors.push(String(e?.message||e));}
  function liveRec(){return normalize(S()?.flags?.[FLAG]);}
  function write(r){const s=S();if(!s)return;s.flags??={};s.flags[FLAG]=copy(normalize(r));}
  function persist(){try{g('save')?.();}catch(e){err(e);}}
  function say(t,sec=3){try{(root.announce||g('announce'))?.(t,sec);}catch{}}
  function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function show(title,lines,choices,meta,mood){const f=root.showDialogue||g('showDialogue');if(typeof f!=='function')return false;
    setTimeout(()=>{try{f(title,lines,choices,meta,mood);decorate(R.card);R.card=null;}catch(e){err(e);}},0);return true;}
  function decorate(card){
    document.getElementById('v79-ops-card')?.remove();if(!card)return;
    const host=document.getElementById('dialogueChoices');if(!host)return;
    const el=document.createElement('div');el.id='v79-ops-card';
    el.innerHTML=`<img alt="" src="${ART}${esc(card.img)}.webp"><div><b>${esc(card.name)}</b><br><small>${esc(card.sub||'')}</small></div>`;
    el.querySelector('img').onerror=function(){this.remove();};host.before(el);
  }
  const F=()=>root.__SOMA_FACTIONS79__;
  function repOf(d){try{const v=F()?.standing?.(d)?.value;if(finite(v))return v;}catch{}return Number(S()?.reputation?.[d])||0;}
  function adjust(d,delta,why){try{if(F()?.adjust)return F().adjust(d,delta,why);}catch(e){err(e);}
    const s=S();if(s?.reputation&&d in s.reputation){s.reputation[d]=clamp((Number(s.reputation[d])||0)+delta,-100,100);return {ok:true};}return null;}
  function deck(){return root.__SOMA_V42__?.state?.()?.cyberdeck||null;}
  function ctx(){const s=S();return {rec:liveRec(),energy:Number(deck()?.energy)||0,credits:Number(s?.credits)||0,time:s?.time,rep:repOf};}
  function dayOf(s){const d=s?.city?.day;return finite(d)&&d>=1?Math.floor(d):1;}
  function cell(){return soma()?.zone?.v52CellId||null;}
  function contractList(){const l=g('CONTRACTS');return Array.isArray(l)?l:null;}
  function contractObj(op){return contractList()?.find(c=>c.id===op.key)||null;}
  function cstate(op){return S()?.contracts?.[op.key]||{status:'available',step:0};}
  function track(){try{g('v20UpdateTrackedObjective')?.();}catch(e){err(e);}}
  function opsDone(){const s=S();return OPS.filter(o=>s?.contracts?.[o.key]?.status==='done').length;}
  function actDone(){try{return (root.__SOMA_PROGRESSION74__?.snapshot?.().operations||[]).filter(o=>o.status==='done').length;}catch{return 0;}}
  function cellAvailable(c){try{const m=root.__SOMA_V52__?.records?.();if(m instanceof Map&&m.size)return m.has(c);}catch{}return true;}
  function opCells(op){return [...new Set([op.brief,op.ext.place,...PATHS.flatMap(k=>[op.paths[k].ins.place,op.paths[k].exp.place])].map(id=>PLACES[id].cell))];}
  function lockReason(op){
    if(!tierOpen(op,opsDone(),actDone()))return `Pas encore disponible : ${tierText(op)}.`;
    const missing=opCells(op).filter(c=>!cellAvailable(c));
    if(missing.length)return `Secteur indisponible dans cette installation (cellules absentes : ${missing.join(', ')}).`;
    return '';
  }
  function eventActive(op){try{const c=root.__SOMA_ARSENAL79__?.current?.();return !!op.event&&c?.id===op.event;}catch{return false;}}
  function eventName(id){try{return root.__SOMA_ARSENAL79__?.EVENTS?.find(e=>e.id===id)?.name||id;}catch{return id;}}
  function opRec(id){return liveRec().ops[id]||{};}
  function setOp(id,patch){const r=liveRec();r.ops[id]={...(r.ops[id]||{}),...patch};for(const k of Object.keys(r.ops[id]))if(r.ops[id][k]===undefined)delete r.ops[id][k];write(r);}
  function debit(pick){
    const s=S();if(!pick)return false;
    if(finite(pick.credits)){if(!(s.credits>=pick.credits))return false;s.credits-=pick.credits;}
    if(finite(pick.energy)&&root.__SOMA_V42__?.debitEnergy?.(pick.energy)!==true)return false;
    return true;
  }
  function payText(pick){return pick&&finite(pick.credits)?` · −${pick.credits} crédits`:pick&&finite(pick.energy)?` · −${pick.energy} de charge`:'';}
  function card(op,sub){R.card={name:`${op.id} · ${op.title}`,img:op.art,sub:sub||`${op.giver[0]}, ${op.giver[1]} · ${op.lieu}`};}
  function placeLine(id){const p=PLACES[id];return `${p.name} (${p.cell})${p.sub?' — '+p.sub.replace(/\.$/,''):''}`;}

  // ---- briefing and preparation ----
  function inCell(placeId){return cell()===PLACES[placeId].cell;}
  function briefDialogue(id){
    const op=OP[id];if(!op)return false;
    const st=cstate(op),r=opRec(id),lock=lockReason(op),c=ctx();
    card(op);
    if(st.status==='done'){show(op.title,[`Opération close : ${r.outcome==='refus'?'clôturée sans recrutement (refus respecté)':r.outcome==='partial'?'échec partiel, conséquences conservées':'réussite'}.`,`Conséquence : ${op.cons.label}. ${op.cons.text}`],[{label:'Fermer'}],op.giver[0],'OPÉRATION · ARCHIVE');return true;}
    if(st.status==='active'||st.status==='ready'){
      const labels=stepLabelsOf(op,pathOf(op,r));
      show(op.title,[st.status==='ready'?`Extraction validée : faites le bilan sur place (${PLACES[op.ext.place].name}).`:`En cours · voie « ${op.paths[pathOf(op,r)].label} » · étape ${st.step+1}/4 : ${labels[st.step]}.`,
        'Abandonner ne verse aucune récompense ; la tension du secteur monte une seule fois (+3) et l’opération peut être reprise plus tard.'],
        [...(st.status==='active'?[{label:'Abandonner l’opération',tone:'abandon',action:()=>{abandon(id);}}]:[]),{label:'Fermer'}],op.giver[0],'OPÉRATION');
      return true;}
    const lines=[...op.intro,`Objectif : ${op.objective}. Voie alternative de la bible : ${op.alternative}. Conséquence persistante : ${op.cons.label}.`,`Lieu de la bible : ${op.lieu} → ${placeLine(op.brief)}.`];
    if(op.event)lines.push(`Événement lié : ${eventName(op.event)}${eventActive(op)?' — en cours ici : une voie de plus à la complication.':' (s’il survient pendant l’opération, il ouvre une voie à la complication).'}`);
    const choices=[];
    if(lock)lines.push(lock);
    else{
      if(op.listen){const heard=r.heard||[];
        op.listen.forEach(([who,line],i)=>choices.push({label:`Écouter ${who}${heard.includes(i)?' ✓':''}`,tone:'écoute',action:()=>{const h=[...new Set([...(opRec(id).heard||[]),i])];setOp(id,{heard:h});setTimeout(()=>show(op.title,[`${who} : ${line}`],[{label:'Revenir au briefing',action:()=>setTimeout(()=>briefDialogue(id),0)}],op.giver[0],'OPÉRATION · ÉCOUTE'),0);}}));
        if(heard.length<op.listen.length)lines.push('Écoutez les deux interprétations avant de choisir une voie.');}
      for(const k of PATHS){const p=op.paths[k],ok=needOk(p.need,c,op.sector),gate=op.listen&&(r.heard||[]).length<op.listen.length;
        lines.push(`Voie ${k.toUpperCase()} · ${p.label} (${p.kind}) — ${p.prep} Prérequis : ${needText(p.need,op.sector)}${ok?'':' (non rempli)'}.`);
        if(ok&&!gate&&inCell(op.brief))choices.push({label:`Préparer — ${p.label}`,tone:'contrat',action:()=>{accept(id,k);}});}
      if(!inCell(op.brief))lines.push(`Le briefing se tient sur place : ${PLACES[op.brief].name}.`);
      lines.push(`Récompense après extraction validée : ${op.reward} crédits une seule fois (moitié après un échec partiel).`);
    }
    choices.push({label:'Pas maintenant'});
    show(op.title,lines,choices,`${op.giver[0]} · ${op.giver[1]}`,'OPÉRATION · BRIEFING');
    return true;
  }
  function accept(id,path){
    const op=OP[id],s=S(),c=contractObj(op);if(!op||!s||!c||!PATHS.includes(path))return {ok:false,reason:'Opération inconnue.'};
    if(cstate(op).status!=='available')return {ok:false,reason:'Opération déjà ouverte.'};
    const lock=lockReason(op);if(lock){say(lock,4);return {ok:false,reason:lock};}
    if(!inCell(op.brief)){const why=`Le briefing se tient sur place : ${PLACES[op.brief].name}.`;say(why,4);return {ok:false,reason:why};}
    if(op.listen&&(opRec(id).heard||[]).length<op.listen.length){const why='Écoutez d’abord les deux interprétations.';say(why,3);return {ok:false,reason:why};}
    const pick=needPick(op.paths[path].need,ctx(),op.sector);
    if(!pick){const why=`Prérequis non rempli : ${needText(op.paths[path].need,op.sector)}.`;say(why,4);return {ok:false,reason:why};}
    if(!debit(pick)){const why='Préparation impossible (crédits ou charge insuffisants).';say(why,3);return {ok:false,reason:why};}
    setOp(id,{path,comp:undefined,choice:undefined,partial:undefined,outcome:undefined});
    s.contracts[op.key]={status:'active',step:0};s.trackedContract=op.key;persist();track();
    say(`Opération ${op.id} préparée · ${op.paths[path].label}${payText(pick)} · ${stepLabelsOf(op,path)[0]}`,5);
    return {ok:true,path};
  }
  function abandon(id){
    const op=OP[id],s=S();if(!op||!s)return {ok:false};
    if(cstate(op).status!=='active')return {ok:false,reason:'Rien à abandonner.'};
    delete s.contracts[op.key];if(s.trackedContract===op.key)s.trackedContract=null;
    const tx=applyTx(liveRec(),`${op.id}:abandon`,[[op.sector,'tension',3]]);
    const r=tx.rec;r.ops[id]={...(r.ops[id]||{}),abandons:Math.min(99,(r.ops[id]?.abandons||0)+1)};
    for(const k of ['path','comp','choice','partial'])delete r.ops[id][k];
    write(r);persist();track();
    say(`Opération ${op.id} abandonnée · aucune récompense${tx.skipped?'':` · tension ${SECTORS[op.sector].name} +3`}`,4);
    return {ok:true,tension:!tx.skipped};
  }

  // ---- steps ----
  function advance(op){
    const c=contractObj(op),before={...cstate(op)};if(!c||before.status!=='active')return {ok:false};
    try{g('advanceContract')?.(c);}catch(e){err(e);}
    const after=cstate(op);return {ok:after.step!==before.step||after.status!==before.status,state:after};
  }
  function stepDialogue(id,index){
    const op=OP[id],st=cstate(op),r=opRec(id);if(!op)return false;
    const path=pathOf(op,r),p=op.paths[path],labels=stepLabelsOf(op,path),steps=stepsOf(op,path);
    card(op,`Voie ${path.toUpperCase()} · ${p.label}`);
    if(st.status==='ready'&&index===3)return bilanDialogue(id);
    if(st.status!=='active'||st.step!==index){show(op.title,[st.status==='available'?`Cette intervention fait partie de l’opération ${op.id}, à préparer auprès de ${op.giver[0]} (${PLACES[op.brief].name}).`:st.status==='done'?'Opération close.':`L’étape en cours est ailleurs : ${labels[Math.min(st.step,3)]}.`],[{label:'Fermer'}],op.giver[0],'OPÉRATION');return true;}
    if(cell()!==steps[index]){show(op.title,[`Cette étape se joue dans ${placeLine([p.ins,p.exp,p.exp,op.ext][index].place)}.`],[{label:'Fermer'}],op.giver[0],'OPÉRATION');return true;}
    if(index===0||index===1){
      const s=index===0?p.ins:p.exp,phase=index===0?'INSERTION':'EXPLORATION';
      if(index===op.consent?.step&&consentRefused(op,liveRec())){
        show(op.title,[s.line,op.consent.refuse],[{label:'Respecter son refus et clore le dossier',tone:'clôture',action:()=>{closeRefusal(id);}}],op.giver[0],'OPÉRATION · VOLONTÉ');return true;}
      const lines=[`${phase} · ${s.label}.`,s.line||`Vous êtes sur place : ${PLACES[s.place].name}.`];
      if(index===op.consent?.step)lines.push('Il confirme, sans témoin et sans pression : il veut partir. Rien ne l’engage envers vous ; personne ne le recrute.');
      show(op.title,lines,[{label:index===0?'Valider l’insertion':'Valider l’exploration',tone:'terrain',action:()=>{const a=advance(op);if(a.ok)persist();}},{label:'Plus tard'}],op.giver[0],'OPÉRATION · '+phase);
      return true;
    }
    if(index===2)return complicationDialogue(id);
    return extractionDialogue(id);
  }
  function complicationDialogue(id){
    if(opRec(id).comp)return choiceDialogue(id,'Complication déjà résolue.');
    const op=OP[id],c=ctx(),rec=liveRec(),cleanOk=needOk(op.comp.clean[1],c,op.sector),high=idxValue(rec,op.sector,'controle')>=CONFIG.controlHigh;
    const lines=[`COMPLICATION · ${op.comp.label}.`,op.comp.line,`Résolution propre : ${op.comp.clean[0]} — ${needText(op.comp.clean[1],op.sector)}${cleanOk?'':' (non rempli)'}.`,
      `Passer en force : ${op.comp.force[0]} — échec partiel (conséquences conservées, demi-récompense).${high?' Contrôle élevé dans le secteur : représailles narratives annoncées.':''}`];
    const choices=[];
    if(cleanOk)choices.push({label:op.comp.clean[0],tone:'preuve',action:()=>{resolve(id,'clean');}});
    if(eventActive(op)){lines.push(`Événement en cours : ${eventName(op.event)} — il ouvre une voie sans coût.`);choices.push({label:`Profiter de l’événement (${eventName(op.event)})`,tone:'événement',action:()=>{resolve(id,'event');}});}
    choices.push({label:op.comp.force[0]+' (échec partiel)',tone:'force',action:()=>{resolve(id,'force');}});
    choices.push({label:'Plus tard'});
    show(op.title,lines,choices,op.giver[0],'OPÉRATION · COMPLICATION');
    return true;
  }
  function resolve(id,how){
    const op=OP[id],st=cstate(op);if(!op||st.status!=='active'||st.step!==2)return {ok:false};
    if(cell()!==stepsOf(op,pathOf(op,opRec(id)))[2])return {ok:false,reason:'Hors du lieu de la complication.'};
    let line='';
    if(how==='clean'){const pick=needPick(op.comp.clean[1],ctx(),op.sector);if(!pick||!debit(pick)){say('Résolution propre impossible.',3);return {ok:false};}line=op.comp.clean[0]+payText(pick)+'.';}
    else if(how==='event'){if(!eventActive(op))return {ok:false,reason:'Aucun événement lié en cours.'};line=`${eventName(op.event)} : la complication est contournée.`;}
    else if(how==='force')line=op.comp.force[1];
    else return {ok:false};
    setOp(id,{comp:how,partial:how==='force'?true:undefined});persist();
    setTimeout(()=>choiceDialogue(id,line),0);
    return {ok:true,partial:how==='force'};
  }
  function choiceDialogue(id,first){
    const op=OP[id];card(op);
    show(op.title,[...(first?[first]:[]),`CHOIX · ${op.choice[0]}`,...op.choice[1].map(c=>`${c.label} : réputation ${c.rep.map(([d,n])=>`${SECTORS[d]?.faction||d} ${n>0?'+':''}${n}`).join(', ')||'—'} · indices ${c.idx.map(([s,k,n])=>`${IDX_LABEL[k]} ${SECTORS[s].name} ${n>0?'+':''}${n}`).join(', ')||'—'} (appliqués au bilan).`)],
      [...op.choice[1].map(c=>({label:c.label,tone:'décision',action:()=>{choose(id,c.id);}})),{label:'Décider plus tard'}],op.giver[0],'OPÉRATION · CHOIX');
    return true;
  }
  function choose(id,choiceId){
    const op=OP[id],st=cstate(op),r=opRec(id),c=op?.choice[1].find(x=>x.id===choiceId);
    if(!op||!c||st.status!=='active'||st.step!==2||!r.comp)return {ok:false};
    setOp(id,{choice:choiceId});const a=advance(op);persist();
    if(a.ok){card(op);show(op.title,[c.line||`Décision : ${c.label}.`,`Extraction : ${op.ext.label} · ${PLACES[op.ext.place].name}. Aucune récompense avant l’extraction.`],[{label:'Fermer'}],op.giver[0],'OPÉRATION');}
    return {ok:a.ok,state:a.state};
  }
  function extractionDialogue(id){
    const op=OP[id];
    show(op.title,[`EXTRACTION · ${op.ext.label}.`,`Vous êtes à ${PLACES[op.ext.place].name}. Validez l’extraction pour ouvrir le bilan.`],
      [{label:'Valider l’extraction',tone:'extraction',action:()=>{const a=advance(op);if(a.ok&&a.state.status==='ready'){persist();setTimeout(()=>bilanDialogue(id),0);}}},{label:'Plus tard'}],op.giver[0],'OPÉRATION · EXTRACTION');
    return true;
  }
  function bilanDialogue(id){
    const op=OP[id],st=cstate(op),r=opRec(id);if(st.status!=='ready')return false;
    const plan=planBilan(op,r);card(op);
    show(op.title,[`BILAN · ${plan.variant==='partial'?'échec partiel : les conséquences sont conservées':'réussite'}.`,
      `Versement : ${plan.pay} crédits (une seule fois). Conséquence : ${op.cons.label} — ${op.cons.text}`],
      [{label:'Clore l’opération et encaisser',tone:'remise',action:()=>{submit(id);}},{label:'Plus tard'}],op.giver[0],'OPÉRATION · BILAN');
    return true;
  }
  function submit(id){
    const op=OP[id],s=S(),c=contractObj(op),st=cstate(op);if(!op||!s||!c)return {ok:false};
    if(st.status!=='ready')return {ok:false,reason:'Extraction non validée.'};
    if(cell()!==PLACES[op.ext.place].cell)return {ok:false,reason:`Le bilan se fait au point d’extraction : ${PLACES[op.ext.place].name}.`};
    const plan=planBilan(op,opRec(id)),pay={...c,reward:plan.pay};
    const receipt=g('v20ContractReceipt');if(typeof receipt!=='function'||!receipt(pay)){const why='Cette récompense a déjà été versée.';say(why,3);return {ok:false,reason:why};}
    st.status='done';s.credits+=plan.pay;if(s.trackedContract===op.key)s.trackedContract=null;
    const repApplied=[];for(const [d,n] of plan.rep){const x=adjust(d,n,`${op.id} · ${op.title}`);if(x?.ok!==false)repApplied.push([d,n]);}
    const tx=applyTx(liveRec(),`${op.id}:${plan.variant==='partial'?'partial':'success'}`,plan.idx);let r=tx.rec;
    r.ops[id]={...(r.ops[id]||{}),outcome:plan.variant,paid:plan.pay};
    const extra=[];const cons=op.cons,amount=plan.variant==='partial'?(cons.partial??cons.amount):cons.amount;
    if(!r.cons[cons.key]){
      if(cons.kind==='debt'&&finite(amount)){const b=Number(s.debt)||0;s.debt=Math.max(0,b-amount);extra.push(`dette −${b-s.debt}`);}
      if(cons.kind==='memory'&&finite(amount)){const b=Number(s.memory)||0;s.memory=clamp(b+amount,0,100);extra.push(`mémoire +${s.memory-b}`);}
    }
    r.cons[cons.key]={op:op.id,variant:plan.variant};
    write(r);persist();track();
    const idxLine=tx.applied.map(a=>`${IDX_LABEL[a.key]} ${SECTORS[a.sector].name} ${a.before}→${a.after}`).join(', ');
    show(op.title,[`Opération close (${plan.variant==='partial'?'échec partiel':'réussite'}) · ${plan.pay} crédits.`,
      `Réputation : ${repApplied.map(([d,n])=>`${SECTORS[d]?.faction||d} ${n>0?'+':''}${n}`).join(', ')||'—'}.`,`Indices : ${idxLine||'inchangés'}.`,
      `Conséquence : ${op.cons.label}${extra.length?' ('+extra.join(', ')+')':''}. Fiche : Codex › Opérations.`],[{label:'Fermer'}],op.giver[0],'OPÉRATION · CLOSE');
    say(`Opération ${op.id} close · ${plan.pay} crédits · ${op.cons.label}`,5);
    return {ok:true,pay:plan.pay,variant:plan.variant,indices:tx.applied,rep:repApplied};
  }
  function closeRefusal(id){
    const op=OP[id],s=S(),st=cstate(op);if(!op||!s||st.status!=='active')return {ok:false};
    st.status='done';if(s.trackedContract===op.key)s.trackedContract=null;setOp(id,{outcome:'refus'});persist();track();
    say(`Opération ${op.id} close sans recrutement · refus respecté · aucune récompense`,5);return {ok:true};
  }

  // ---- consequence services (rest / heal) ----
  function serviceDialogue(key){
    const op=OPS.find(o=>o.cons.key===key),s=S(),r=liveRec(),c=r.cons[key];if(!op||!c||!s)return false;
    const amount=c.variant==='partial'?(op.cons.partial??op.cons.amount):op.cons.amount,day=dayOf(s),used=r.services[key]===day;
    card(op,op.cons.label);
    show(op.cons.label,[op.cons.text,used?'Déjà utilisé aujourd’hui (jour de jeu).':`Disponible aujourd’hui : ${op.cons.kind==='heal'?`intégrité +${amount}`:`tension −${amount}`}.`],
      [...(used?[]:[{label:op.cons.kind==='heal'?'Se faire soigner':'Se reposer',tone:'service',action:()=>{useService(key);}}]),{label:'Fermer'}],`${op.id} · ${PLACES[op.cons.place].name}`,'SERVICE');
    return true;
  }
  function useService(key){
    const op=OPS.find(o=>o.cons.key===key),s=S(),r=liveRec(),c=r.cons[key];if(!op||!c||!s)return {ok:false};
    if(cell()!==PLACES[op.cons.place].cell)return {ok:false,reason:'Hors du lieu.'};
    const day=dayOf(s);if(r.services[key]===day)return {ok:false,reason:'Déjà utilisé aujourd’hui.'};
    const amount=c.variant==='partial'?(op.cons.partial??op.cons.amount):op.cons.amount;
    if(op.cons.kind==='heal'){const b=Number(s.health)||0;s.health=clamp(b+amount,0,100);}
    else{const b=Number(s.tension)||0;s.tension=clamp(b-amount,0,100);}
    r.services[key]=day;write(r);persist();say(`${op.cons.label} · ${op.cons.kind==='heal'?'intégrité +':'tension −'}${amount}`,4);return {ok:true,amount};
  }

  // ---- interactables (native contractPoint objects in the real cell) ----
  function posFor(z,id){
    let m=R.pos?.get(z);if(!m){m=new Map();R.pos?.set(z,m);}
    if(m.has(id))return m.get(id);
    let p=null;try{const f=g('v20FindFreeInteractionPoint');if(typeof f==='function')p=f(z,id);}catch(e){err(e);}
    if(!p||!finite(p.x))p={x:z.spawn?.x||0,z:z.spawn?.z||0};
    m.set(id,p);return p;
  }
  function wantedPoints(z){
    const out=[],here=z.v52CellId,s=S();if(!here||!s)return out;
    const rec=liveRec();
    for(const op of OPS){
      const st=cstate(op),path=pathOf(op,rec.ops[op.id]),steps=stepsOf(op,path),labels=stepLabelsOf(op,path);
      if(PLACES[op.brief].cell===here&&st.status!=='done'&&(st.status!=='available'||!lockReason(op)))
        out.push({id:`ops79-brief-${op.id}`,kind:'brief',op:op.id,label:`Opération ${op.id} — ${op.title} (${op.giver[0]})`});
      if(st.status==='active'&&steps[st.step]===here)out.push({id:`ops79-step-${op.id}-${st.step}`,kind:'step',op:op.id,step:st.step,label:`${op.id} · ${labels[st.step]}`});
      if(st.status==='ready'&&steps[3]===here)out.push({id:`ops79-step-${op.id}-3`,kind:'step',op:op.id,step:3,label:`${op.id} · Bilan — ${op.title}`});
    }
    for(const op of OPS){const c=rec.cons[op.cons.key];if(c&&op.cons.place&&['rest','heal'].includes(op.cons.kind)&&PLACES[op.cons.place].cell===here)
      out.push({id:`ops79-svc-${op.cons.key}`,kind:'service',key:op.cons.key,op:op.id,label:`${op.cons.label} (${op.id})`});}
    return out.map(o=>({...o,...posFor(z,o.id),type:'contractPoint',contractId:o.op?OP[o.op].key:null,ops79:true}));
  }
  function syncPoints(){
    const z=soma()?.zone;if(!z?.interactables)return;
    const want=z.v52District?wantedPoints(z):[],ids=new Set(want.map(o=>o.id));
    z.interactables=z.interactables.filter(o=>!o.ops79||ids.has(o.id));
    for(const o of want){const old=z.interactables.find(x=>x.id===o.id);if(old)Object.assign(old,o);else z.interactables.push(o);}
    R.points=want;
  }
  // HUD: distance to the next point of the followed operation when it is in the current cell (real cells have no v20 3D marker).
  let hudEl=null;
  function hud(){
    const title=document.getElementById('zoneTitle');
    if(!hudEl&&title){hudEl=document.createElement('div');hudEl.id='v79-ops-hud';hudEl.setAttribute('role','status');hudEl.hidden=true;title.before(hudEl);}
    if(!hudEl)return;
    const s=S(),cam=soma()?.camera,tracked=OP_BY_KEY[s?.trackedContract];let text='';
    const p=tracked&&R.points.find(o=>o.op===tracked.id&&o.kind==='step');
    if(p&&cam)text=`Opération ${tracked.id} · point d’intervention à ${Math.round(Math.hypot(p.x-cam.x,p.z-cam.z))} m (touche E)`;
    else if(tracked&&cstate(tracked).status==='available')text=`Opération ${tracked.id} · briefing : ${PLACES[tracked.brief].name} (${PLACES[tracked.brief].cell})`;
    else if(tracked&&cstate(tracked).status==='active'){const st=cstate(tracked),pa=tracked.paths[pathOf(tracked,opRec(tracked.id))],pl=PLACES[[pa.ins,pa.exp,pa.exp,tracked.ext][clamp(st.step,0,3)].place];
      text=`Opération ${tracked.id} · rejoindre ${pl.name} (${pl.cell})`;}
    hudEl.hidden=!text;if(hudEl.textContent!==text)hudEl.textContent=text;
  }
  function opsInteract(o){
    if(o.kind==='brief')return briefDialogue(o.op);
    if(o.kind==='step')return stepDialogue(o.op,o.step);
    if(o.kind==='service')return serviceDialogue(o.key);
    return false;
  }

  // ---- price hook (v27, depth-guarded, markers of the other v79 wrappers carried) ----
  const depth={};
  function vendorSector(){try{return g('v27ShopContext')?.()?.district||null;}catch{return null;}}
  function hook(name,after){
    const base=root[name];if(typeof base!=='function'||base.operations79)return false;
    depth[name]??=0;
    const wrapped=function(){if(depth[name])return base.apply(this,arguments);depth[name]++;try{return after.call(this,base,arguments);}finally{depth[name]--;}};
    wrapped.operations79=true;for(const k of ['v79Factions','arsenal79'])if(base[k])wrapped[k]=base[k];
    root[name]=wrapped;return true;
  }
  function wrapOwners(){
    hook('v27Price',(base,args)=>{const price=base.apply(null,args),d=vendorSector();if(!d||!finite(price))return price;
      const k=priceFactor(liveRec(),d);return k===1?price:Math.max(1,Math.round(price*k));});
    hook('v27RenderShop',(base,args)=>{const out=base.apply(null,args);try{const d=vendorSector(),host=document.querySelector('#shop27Body .v27-summary');
      if(d&&host&&!host.querySelector('.v79-ops-shop')){const k=priceFactor(liveRec(),d);if(k!==1){const l=document.createElement('small');l.className='v79-ops-shop';
        l.textContent=`Indices économiques ${SECTORS[d]?.name||d} : prix ${k>1?'+':'−'}${Math.round(Math.abs(k-1)*100)} %`;host.querySelector('div')?.appendChild(l);}}}catch(e){err(e);}return out;});
  }

  // ---- Codex ----
  function statusOf(op){const st=cstate(op),r=opRec(op.id);
    if(st.status==='done')return r.outcome==='refus'?'close · refus respecté':r.outcome==='partial'?'close · échec partiel':'close · réussite';
    if(st.status==='active')return `en cours · voie ${pathOf(op,r).toUpperCase()} · étape ${st.step+1}/4`;
    if(st.status==='ready')return 'bilan à faire';
    return lockReason(op)?'verrouillée':'disponible';}
  function codexHTML(){
    const r=liveRec();
    const rows=SECTOR_IDS.map(sx=>{const v=sectorIndices(r,sx),k=priceFactor(r,sx);
      return `<tr><th>${esc(SECTORS[sx].name)}<br><small>${esc(SECTORS[sx].faction)}</small></th>${IDX.map(i=>`<td class="${v[i]>CONFIG.base?'up':v[i]<CONFIG.base?'down':''}">${v[i]}</td>`).join('')}<td>${SECTORS[sx].vendors?(k===1?'—':`${k>1?'+':'−'}${Math.round(Math.abs(k-1)*100)} %`):'pas de comptoir'}</td></tr>`;}).join('');
    const ops=OPS.map(op=>{const st=statusOf(op),c=r.cons[op.cons.key],rr=r.ops[op.id]||{};
      return `<article class="ops-op"><img alt="" src="${ART}${op.art}.webp" onerror="this.remove()"><div><h4>${op.id} · ${esc(op.title)} <small>${esc(st)}</small></h4>
<p>${esc(op.intro[0])}</p>
<p><small>Bible : ${esc(op.lieu)} · objectif « ${esc(op.objective)} » · alternative « ${esc(op.alternative)} » · secteur ${esc(SECTORS[op.sector].name)} · ${esc(tierText(op))}${op.detailed?' · séquence écrite de la bible':''}${op.event?` · événement lié : ${esc(eventName(op.event))}`:''}</small></p>
<p><small>Briefing : ${esc(placeLine(op.brief))}. Voie A — ${esc(op.paths.a.label)} (${esc(needText(op.paths.a.need,op.sector))}) : ${esc(PLACES[op.paths.a.ins.place].name)} → ${esc(PLACES[op.paths.a.exp.place].name)}. Voie B — ${esc(op.paths.b.label)} (${esc(needText(op.paths.b.need,op.sector))}) : ${esc(PLACES[op.paths.b.ins.place].name)} → ${esc(PLACES[op.paths.b.exp.place].name)}. Extraction : ${esc(PLACES[op.ext.place].name)}.</small></p>
<p><small>Conséquence : <b>${esc(op.cons.label)}</b> — ${esc(op.cons.text)}${c?` <b>Acquise (${c.variant==='partial'?'échec partiel':'réussite'}).</b>`:''}${rr.choice?` Choix : ${esc(op.choice[1].find(x=>x.id===rr.choice)?.label||'')}.`:''}</small></p></div></article>`;}).join('');
    const log=r.applied.slice(-12).map(k=>`<li>${esc(k)}</li>`).join('');
    return `<h3>Opérations corporatistes · O01–O24</h3>
<p>Opérations secondaires du lot 05, jouées dans les cellules réelles de Marseille. Chacune suit la structure de la bible : briefing, préparation (deux voies réellement distinctes), insertion, exploration, complication, choix, extraction, bilan. La récompense n’est versée qu’au bilan, après l’extraction (reçu de contrat natif, une seule fois). Un passage en force donne un échec partiel : conséquences conservées, demi-récompense. Le consentement prévaut : un témoin peut refuser, un agent peut dire non. Les sept étapes et les cinq fins canoniques ne changent pas.</p>
<h4>Guerre économique · indices par secteur</h4>
<table class="ops-idx"><tr><th>Secteur</th>${IDX.map(i=>`<th>${IDX_LABEL[i]}</th>`).join('')}<th>Prix v27</th></tr>${rows}</table>
<ul class="ops-legend">${IDX.map(i=>`<li><b>${IDX_LABEL[i]}</b> : ${esc(IDX_EFFECT[i])}.</li>`).join('')}</ul>
<p><small>Base ${CONFIG.base}, bornes ${CONFIG.min}–${CONFIG.max}, transaction ±${CONFIG.maxTx} au plus, appliquée une seule fois. Aucune route n’est jamais toute fermée : chaque opération garde une voie dont le prérequis ne dépend pas des indices. Les secteurs sans comptoir v27 (Vieux-Port, Calanques, If) gardent leurs indices pour les voies d’accès. ${log?'Dernières transactions :':''}</small></p>${log?`<ul class="ops-log">${log}</ul>`:''}
<h4>Les vingt-quatre opérations</h4>${ops}
<p class="note">Lieux : la bible nomme des secteurs hors des 168 cellules (Calanques, If, Garlaban, Aubagne, Estaque, La Ciotat) ou fictifs (Palais des Visages, Bastion, Spectre) : chaque fiche indique la cellule jouable la plus proche et l’écart. Illustrations : interprétations ; une image absente n’empêche rien.</p>`;
  }
  function registerAll(){
    const C=root.__SOMA_CODEX79__,BI=root.__SOMA_BIBLE79__,I=R.installed;
    if(C?.registerPage&&!I.codex)try{C.registerPage({id:'operations',label:'Opérations',small:'O01–O24 · guerre économique',render:codexHTML});I.codex=true;}catch(e){err(e);}
    if(BI?.addCanonSection&&!I.canon)try{BI.addCanonSection(canonSection());I.canon=true;I.sheets=OPS.filter(op=>BI.missionSheet?.(sheetSpec(op))?.ok===true).length;}catch(e){err(e);}
  }

  // ---- installation ----
  function installGlobal(name,make){
    const base=g(name);if(typeof base!=='function')return false;
    root.__ops79wrap=make(base);try{(0,eval)(`${name}=globalThis.__ops79wrap`);}finally{delete root.__ops79wrap;}
    return g(name)!==base;
  }
  // Native desks, step markers and the journal never list locked operations; desks and populate never list any.
  function hideOwn(pred){return fn=>function(...args){
    const list=contractList();if(!list)return fn.apply(this,args);
    const removed=[];for(let i=list.length-1;i>=0;i--){const op=OP_BY_KEY[list[i].id];if(op&&pred(op))removed.unshift([i,...list.splice(i,1)]);}
    try{return fn.apply(this,args);}finally{for(const [i,c] of removed)list.splice(i,0,c);}
  };}
  function registerContracts(){const list=contractList();if(!list)return false;for(const op of OPS)if(!list.some(c=>c.id===op.key))list.push(contractDef(op));return true;}
  function install(){
    const I=R.installed;
    I.contracts=registerContracts();
    I.desk=installGlobal('contractDeskDialogue',hideOwn(()=>true));
    I.populate=installGlobal('populate',hideOwn(()=>true));
    I.journal=installGlobal('renderContracts',hideOwn(op=>cstate(op).status==='available'&&!!lockReason(op)));
    I.object=installGlobal('objectDialogue',base=>function(o,...rest){
      if(o?.ops79){try{opsInteract(o);}catch(e){err(e);}return;}
      return base.call(this,o,...rest);});
  }
  const CSS=`#v79-ops-hud{font:600 12px/1.35 system-ui,sans-serif;margin-bottom:3px;padding:2px 8px;border-left:3px solid #f0b45a;background:#120c06cc;color:#ffe2b0}
#v79-ops-hud[hidden]{display:none}
#v79-ops-card{display:flex;gap:12px;align-items:center;margin:6px 0 10px;padding:8px;border-left:3px solid #f0b45a;background:#120c06cc}
#v79-ops-card img{width:132px;height:88px;object-fit:cover;border:1px solid #f0b45a}
#v79-codex .ops-idx{border-collapse:collapse;font-size:12px;margin:6px 0}#v79-codex .ops-idx td,#v79-codex .ops-idx th{border:1px solid #3a3a46;padding:2px 6px;text-align:center}
#v79-codex .ops-idx td.up{color:#59d9d2}#v79-codex .ops-idx td.down{color:#ff6fae}
#v79-codex .ops-op{display:flex;gap:10px;margin:8px 0;padding-top:6px;border-top:1px solid #2a2a33}#v79-codex .ops-op img{width:150px;height:100px;object-fit:cover;flex:none}
#v79-codex .ops-op h4{margin:0 0 4px}#v79-codex .ops-op h4 small{color:#f0b45a;font-weight:400}
.v79-ops-shop{display:block;color:#f0b45a}`;
  function setup(){
    if(!soma()?.state||!document.body){setTimeout(setup,150);return;}
    const st=document.createElement('style');st.id='soma-v79-operations-style';st.textContent=CSS;document.head.appendChild(st);
    registerAll();wrapOwners();
    setInterval(()=>{try{registerAll();wrapOwners();syncPoints();hud();if(document.getElementById('dialogueTitle')?.offsetParent===null)document.getElementById('v79-ops-card')?.remove();}catch(e){err(e);}},400);
  }
  const API={version:VERSION,FLAG,CONFIG,SECTORS,IDX,PLACES,OPS,
    fresh,normalize,idxValue,sectorIndices,applyTx,priceFactor,isNight,needOk,needPick,needText,tierOpen,tierText,stepsOf,stepLabelsOf,planBilan,consentRefused,contractDef,sheetSpec,canonSection,
    record:()=>liveRec(),brief:briefDialogue,accept,abandon,step:stepDialogue,resolve,choose,submit,closeRefusal,service:serviceDialogue,useService,
    status:id=>{const op=OP[id];return op?{contract:{...cstate(op)},record:opRec(id),lock:lockReason(op),status:statusOf(op)}:null;},
    points:()=>R.points.map(o=>({id:o.id,kind:o.kind,op:o.op,step:o.step,x:o.x,z:o.z,label:o.label})),
    interact:id=>{const o=soma()?.zone?.interactables?.find(x=>x.ops79&&x.id===id);if(!o)return false;try{(root.objectDialogue||g('objectDialogue'))(o);}catch(e){err(e);return false;}return true;},
    priceFor:sector=>priceFactor(liveRec(),sector),
    snapshot:()=>({owner:'soma-v79-operations',version:VERSION,newPersistenceDomain:false,recordOwner:`state.flags["${FLAG}"]`,
      contractOwner:'v20 CONTRACTS / state.contracts / contractReceipts',installed:{...R.installed},cell:cell(),record:liveRec(),errors:R.errors.slice()})};
  if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
  root.__SOMA_OPERATIONS79__=API;
  // Synchronous: CONTRACTS must hold the operations before the v37 saver loads on DOMContentLoaded.
  try{install();}catch(e){err(e);}
  setup();
})(typeof window!=='undefined'?window:globalThis);
