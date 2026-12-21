/* SOMA v79 people: les vingt personnages P01–P20 et les 36 rôles de PNJ de la bible partagée
 * (CHARACTERS_BIBLE lot 03 et DESIGN_CATALOGS §PNJ, branche docs/shared-universe-bible).
 * Fiction proposée (« hypothèse de jeu »), posée sur des cellules réelles des 168 du centre.
 * Propriétaires réutilisés : acteurs natifs zone.actors (rendu, interaction E, npcDialogue),
 * points zone.interactables (objectDialogue), dialogues showDialogue (journal natif), crédits
 * state.credits, intégrité/blindage state.health/armor (plafonds v27Stats), tension, mémoire,
 * dette state.debt, consommables v28 (state.player28.consumables, plafonds V28_DATA), énergie du
 * cyberdeck v42, fiches de véhicules v45 (révision), itinéraires v45 (setDestination), police
 * (clearPoliceHeat), entrée de cellule v54, réputation __SOMA_FACTIONS79__.
 * Un seul enregistrement state.flags["people79"], borné, sauvé par le sérialiseur natif. Aucune
 * clé de stockage, aucun domaine de sauvegarde. Les trois compagnons historiques v26 (Nara, Idris,
 * Salomé) ne sont pas touchés : les candidats de la bible deviennent des alliés de contact.
 * Parties pures exportées pour les tests Node. */
(function(root){
  'use strict';
  const VERSION='0.79.0';
  const ART='art/illustrations/';
  const FLAG='people79';
  const CONFIG=Object.freeze({meetTrust:5,calmFear:10,threatFear:40,threatTrust:-30,threatRespect:-10,shotFear:20,shotTrust:-10,
    limitTrust:-15,limitRespect:-5,mediatorRespect:5,mediatorDebt:-10,companionTrust:20,serviceTrust:2,companionFear:30,reopenTrust:75,
    discountTrust:50,discount:.2,publicMarkup:1.5,publicMin:10,allyUses:2,logMax:160,mediatorMaxFear:50,
    success:Object.freeze({direct:Object.freeze({trust:25,respect:15,debt:20}),exchange:Object.freeze({trust:15,respect:10,debt:0}),
      mediation:Object.freeze({trust:20,respect:20,debt:10})}),
    threatSeconds:8,shotRadius:18,shotWindow:2.2,leaveSeconds:7});
  const HISTORICAL_COMPANIONS=Object.freeze(['nara','idris','salome']);

  /* ---------------- secteurs de la bible -> cellules réelles ----------------
   * exact: le secteur est dans les 168 cellules ; sinon approximation déclarée. */
  const SECTORS=Object.freeze({
    'Vieux-Port':{cell:'V52-MC-42',exact:true,note:'Quai du Port, Vieux-Port (secteur réel).'},
    'Joliette':{cell:'V52-MC-W04-N03',exact:true,note:'Place et gare maritime de la Joliette (secteur réel).'},
    'Velours':{cell:'V52-MC-W03-N04',exact:true,note:'Docks de Velours, posés sur les Docks Village (lieu du canon v79).'},
    'Station Zéro':{cell:'V52-MC-14',exact:true,note:'Station Zéro, posée sur la gare Saint-Charles (lieu du canon v79).'},
    'Notre-Dame':{cell:'V52-MC-W02-S06',exact:true,note:'Notre-Dame-de-la-Garde (secteur réel).'},
    'Couronne':{cell:'V52-MC-W03-N06',exact:true,note:'Tour La Marseillaise, siège de SÔMA Concessions (lieu du canon v79).'},
    'Corniche':{cell:'V52-MC-W06-S05',exact:false,note:'Approximation : la Corniche commence au-delà ; cellule du Pharo, la plus proche du centre.'},
    'Calanques':{cell:'V52-MC-W06-S04',exact:false,note:'Approximation : les Calanques sont hors des 168 cellules ; anse des Catalans.'},
    'If':{cell:'V52-MC-W01-S03',exact:false,note:'Approximation : l’île d’If est hors des cellules ; palais de justice (Chambre civique des recours).'},
    'Aubagne':{cell:'V52-MC-E00-N05',exact:false,note:'Approximation : Aubagne est hors des cellules ; rue des carrosseries de la Belle de Mai.'},
    'La Ciotat':{cell:'V52-MC-W05-S00',exact:false,note:'Approximation : La Ciotat est hors des cellules ; gare maritime de la Major et J4.'},
    'Cassis':{cell:'V52-MC-52',exact:false,note:'Approximation : Cassis est hors des cellules ; quai des pêcheurs du Vieux-Port.'},
    'Estaque':{cell:'V52-MC-W04-N06',exact:false,note:'Approximation : l’Estaque est hors des cellules ; gare maritime d’Arenc, port industriel.'},
    'Garlaban':{cell:'V52-MC-E06-N02',exact:false,note:'Approximation : le Garlaban est hors des cellules ; hauteurs de la Libération, à l’est.'}
  });
  const AFF=Object.freeze({'Phocée Libre':'port','Chirurgiens de Craie':'forge','Réseau Velours':'velours','Chœur du Mistral':'calanques',
    'Directoire Euromed':'corniche','SÔMA Concessions':'couronne','Maison d’If':'if'});
  const ACCENT=Object.freeze({port:'#59d9d2',forge:'#e7b84a',velours:'#c98bff',calanques:'#7fd6ff',corniche:'#ff5fa2',couronne:'#ffc17b',if:'#9fd88a',none:'#b9c7c9'});

  /* ---------------- vingt personnages (lot 03) ----------------
   * service.kind -> effet réel (voir applyService). mission: lieu physique, trois approches,
   * option qui franchit la limite (toujours refusée). companion: candidat de la bible. */
  const C=(id,slug,name,age,job,sector,aff,motivation,limit,cell,where,service,mission,companion)=>({id,slug,name,age,job,sector,aff,
    faction:AFF[aff]||null,motivation,limit,cell,where,service,mission,companion:companion||null});
  const CHARS=Object.freeze([
    C('P01','maelle-darse','Maëlle Darse',34,'docker','Vieux-Port','Phocée Libre','retrouver le registre de propriété de son corps','refuse de livrer ses collègues',
      'V52-MC-42','Quai du Port',
      {label:'Fret du quai',kind:'consumable',item:'armorPatch',price:30,text:'une caisse de fret déclarée : un patch de blindage (consommable)'},
      {title:'Le registre du corps',cell:'V52-MC-W03-N06',place:'Cadastre des corps (archives, Joliette nord)',direct:'Consulter le registre sur place et relever la cote',
       exchange:{kind:'credits',cost:80,label:'Payer un greffier pour une copie certifiée'},mediator:'P04',mediation:'Bastien Roux dépose une demande d’accès',
       limitOption:'Proposer les noms de ses collègues sous bail en échange du registre',done:'La cote est là : son corps est inscrit comme une parcelle. Maintenant, elle peut la contester.'}),
    C('P02','rachid-sorel','Rachid Sorel',46,'mécanicien','Aubagne','indépendant','ouvrir un atelier libre','refuse les pièces volées aux patients',
      'V52-MC-E00-N05','rue des carrosseries',
      {label:'Révision de véhicule',kind:'vehicle',discount:.3,price:0,text:'révision complète du véhicule enregistré (fiche v45), 30 % sous le tarif du garage'},
      {title:'Un atelier libre',cell:'V52-MC-E06-N01',place:'Garages de la Libération (pièces de réemploi)',direct:'Récupérer des pièces de réemploi déclarées',
       exchange:{kind:'energy',cost:30,label:'Diagnostiquer son banc d’essai au cyberdeck'},mediator:'P15',mediation:'Lou Ferrage négocie l’outillage des ateliers',
       limitOption:'Lui apporter des pièces prélevées sur des patients endettés',done:'Le rideau se lève : un atelier sans licence, ouvert à qui répare.'},'maintenance'),
    C('P03','lina-azur','Lina Azur',29,'pilote','La Ciotat','indépendante','rétablir les traversées','refuse les passagers non consentants',
      'V52-MC-W05-S00','gare maritime de la Major',
      {label:'Traversée',kind:'travel',price:25,text:'un trajet vers une cellule réelle d’un personnage rencontré (entrée de cellule native)'},
      {title:'Rétablir les traversées',cell:'V52-MC-42',place:'Embarcadère du Château d’If (Vieux-Port)',direct:'Vérifier la balise de l’embarcadère',
       exchange:{kind:'credits',cost:90,label:'Financer le carburant de la navette'},mediator:'P08',mediation:'Joël Mistral ouvre le chenal des pêcheurs',
       limitOption:'Embarquer des passagers sous contrat sans leur accord',done:'La navette repart. Chaque passager signe lui-même son billet.'},'pilotage'),
    C('P04','bastien-roux','Bastien Roux',51,'avocat','If','indépendant','faire reconnaître les peines subjectives','refuse la falsification',
      'V52-MC-W01-S03','Chambre civique des recours (palais de justice)',
      {label:'Recours',kind:'police',price:120,text:'régularisation du dossier de police en cours (chaleur effacée par le système natif)'},
      {title:'Les peines subjectives',cell:'V52-MC-41',place:'Quai de la Fraternité (navettes d’If)',direct:'Recueillir le témoignage d’un détenu libéré',
       exchange:{kind:'credits',cost:70,label:'Payer la copie des minutes du procès'},mediator:'P17',mediation:'Émile Sagne certifie une mémoire de peine',
       limitOption:'Antidater une pièce pour gagner du temps',done:'Le recours est déposé : une peine vécue en dix ans subjectifs se plaide enfin.'}),
    C('P05','ines-calade','Inès Calade',37,'journaliste','Joliette','Phocée Libre','publier les contrats abusifs','protège ses sources',
      'V52-MC-W04-N03','place de la Joliette',
      {label:'Dossier de presse',kind:'route',price:0,text:'l’itinéraire vers un personnage du réseau (planificateur v45)'},
      {title:'Les contrats abusifs',cell:'V52-MC-W03-N05',place:'Euroméditerranée (bureaux de la Couronne)',direct:'Photographier les annexes affichées',
       exchange:{kind:'energy',cost:25,label:'Extraire les métadonnées au cyberdeck'},mediator:'P13',mediation:'Clara Prado confirme l’authenticité',
       limitOption:'Révéler le nom de sa source pour accélérer la publication',done:'L’article paraît. Aucune source n’est nommée.'}),
    C('P06','samir-esteve','Samir Estève',42,'technicien','Garlaban','indépendant','maintenir le réseau public','refuse la coupure des soins',
      'V52-MC-E06-N02','hauteurs de la Libération',
      {label:'Cellule neurale',kind:'consumable',item:'neuralCell',price:30,text:'une cellule neurale de réseau public (consommable)'},
      {title:'Le réseau public',cell:'V52-MC-E04-N05',place:'Friche de la Belle de Mai (relais du quartier)',direct:'Redémarrer le relais à la main',
       exchange:{kind:'credits',cost:60,label:'Acheter un module de rechange'},mediator:'P20',mediation:'Anaïs Crau rétablit l’alimentation',
       limitOption:'Couper la ligne de la clinique pour soulager le réseau',done:'Le relais tient. La clinique garde sa ligne.'},'réseau'),
    C('P07','mina-sable','Mina Sable',31,'plongeuse','Calanques','Chirurgiens de Craie','cartographier les laboratoires','refuse les essais forcés',
      'V52-MC-W06-S04','anse des Catalans',
      {label:'Repérage',kind:'route',price:0,text:'l’itinéraire vers le lieu de votre mission personnelle en cours (planificateur v45)'},
      {title:'Cartographier les laboratoires',cell:'V52-MC-W06-S03',place:'Anse du Pharo (prise d’eau)',direct:'Relever les sorties d’eau du laboratoire',
       exchange:{kind:'energy',cost:30,label:'Analyser le sonar au cyberdeck'},mediator:'P14',mediation:'Yanis Goudes prête le poste de secours',
       limitOption:'Vendre ses relevés à un laboratoire qui teste sur des volontaires forcés',done:'La carte est tracée. Elle ne sera remise qu’aux équipes de secours.'},'reconnaissance'),
    C('P08','joel-mistral','Joël Mistral',58,'pêcheur','Cassis','indépendant','préserver les zones de pêche','refuse la pollution',
      'V52-MC-52','quai des pêcheurs',
      {label:'Panier de la criée',kind:'heal',amount:30,price:15,text:'un repas de la criée : intégrité +30'},
      {title:'Les zones de pêche',cell:'V52-MC-W05-S00',place:'Digue du J4',direct:'Relever les rejets dans la passe',
       exchange:{kind:'credits',cost:50,label:'Payer l’analyse de l’eau'},mediator:'P03',mediation:'Lina Azur signale les rejets aux navettes',
       limitOption:'Fermer les yeux sur une cuve de rejet contre une prime',done:'La zone est déclarée. Les filets restent hors de la passe souillée.'}),
    C('P09','eva-sormiou','Éva Sormiou',33,'artiste','Velours','Réseau Velours','récupérer ses droits d’image','refuse la vente de copies',
      'V52-MC-W03-N04','Docks de Velours',
      {label:'Souvenirs de scène',kind:'memory',amount:10,price:0,text:'ses récits de coulisses : mémoire +10'},
      {title:'Mes droits d’image',cell:'V52-MC-W03-N06',place:'Tour La Marseillaise (bureau des licences)',direct:'Retirer ses affiches non autorisées',
       exchange:{kind:'energy',cost:25,label:'Effacer les copies d’un serveur au cyberdeck'},mediator:'P18',mediation:'Nadia Belvédère négocie le retrait',
       limitOption:'Revendre une copie de son visage pour financer l’avocat',done:'Son visage lui revient. Aucune copie n’a été vendue.'}),
    C('P10','karim-veyre','Karim Veyre',39,'médecin','Station Zéro','Chirurgiens de Craie','soigner sans licence','refuse la coercition',
      'V52-MC-14','hall de la gare Saint-Charles',
      {label:'Soins',kind:'heal',amount:'max',price:40,text:'soins complets : intégrité au maximum'},
      {title:'Soigner sans licence',cell:'V52-MC-E04-N05',place:'Refuge des Noms (Friche)',direct:'Livrer la trousse au refuge',
       exchange:{kind:'credits',cost:70,label:'Payer les consommables de la clinique'},mediator:'P11',mediation:'Agnès Fanal ouvre la porte du refuge',
       limitOption:'Obliger un patient endetté à se faire soigner',done:'Le refuge a sa trousse. Personne n’est soigné contre son gré.'},'soins'),
    C('P11','agnes-fanal','Agnès Fanal',62,'pèlerine','Notre-Dame','Chœur du Mistral','retrouver une voix disparue','refuse la fusion forcée',
      'V52-MC-W02-S06','parvis de Notre-Dame-de-la-Garde',
      {label:'Écoute du vent',kind:'tension',amount:15,price:0,text:'une écoute partagée : tension −15'},
      {title:'Une voix disparue',cell:'V52-MC-W01-S05',place:'Montée de la Bonne Mère (relais du Chœur)',direct:'Écouter le relais à l’heure du vent',
       exchange:{kind:'energy',cost:20,label:'Filtrer le bruit du relais au cyberdeck'},mediator:'P17',mediation:'Émile Sagne retrouve l’enregistrement',
       limitOption:'Fusionner la voix avec une autre pour la faire revenir',done:'La voix est là, seule, telle qu’elle était.'}),
    C('P12','noe-arenc','Noé Arenc',28,'livreur','Joliette','indépendant','rembourser sa dette','refuse le trafic de consciences',
      'V52-MC-W03-N03','rue de la République, Joliette',
      {label:'Livraison',kind:'consumable',item:'medgel',price:35,text:'un gel de réparation somatique livré (consommable)'},
      {title:'Rembourser la dette',cell:'V52-MC-14',place:'Gare Saint-Charles (dépôt des livreurs)',direct:'Faire la tournée du dépôt avec lui',
       exchange:{kind:'credits',cost:100,label:'Avancer une partie de la dette'},mediator:'P16',mediation:'Sofia Rive renégocie l’échéancier',
       limitOption:'Transporter une conscience stockée sans dossier',done:'L’échéance est tenue. Aucun colis douteux n’est parti.'}),
    C('P13','clara-prado','Clara Prado',45,'inspectrice','Couronne','Directoire Euromed','enquêter sur les abus internes','refuse les preuves fabriquées',
      'V52-MC-W03-N05','Euroméditerranée',
      {label:'Signalement',kind:'route',price:0,text:'l’itinéraire vers un personnage du réseau (planificateur v45)'},
      {title:'Les abus internes',cell:'V52-MC-W03-N06',place:'Siège de SÔMA Concessions (registre des plaintes)',direct:'Récupérer le registre des plaintes',
       exchange:{kind:'energy',cost:35,label:'Recouper les horodatages au cyberdeck'},mediator:'P19',mediation:'Victor Cap témoigne pour son équipe',
       limitOption:'Fabriquer une preuve pour accélérer la sanction',done:'Le dossier tient sans une seule pièce inventée.'}),
    C('P14','yanis-goudes','Yanis Goudes',36,'sauveteur','Calanques','indépendant','rouvrir le poste de secours','refuse l’abandon de civils',
      'V52-MC-W06-S03','anse du Pharo',
      {label:'Premiers secours',kind:'heal',amount:50,price:0,text:'premiers secours : intégrité +50'},
      {title:'Le poste de secours',cell:'V52-MC-W06-S04',place:'Anse des Catalans (poste fermé)',direct:'Remettre la radio du poste en état',
       exchange:{kind:'credits',cost:60,label:'Payer une radio de remplacement'},mediator:'P10',mediation:'Karim Veyre fournit la trousse du poste',
       limitOption:'Abandonner les baigneurs pour sauver le matériel',done:'Le poste rouvre. La radio répond.'}),
    C('P15','lou-ferrage','Lou Ferrage',40,'ouvrière','Estaque','Phocée Libre','sécuriser les ateliers','refuse le travail forcé',
      'V52-MC-W04-N06','gare maritime d’Arenc',
      {label:'Atelier de blindage',kind:'armor',amount:'max',price:35,text:'réparation du blindage au maximum'},
      {title:'Sécuriser les ateliers',cell:'V52-MC-W05-N06',place:'Môle d’Arenc',direct:'Installer les garde-corps',
       exchange:{kind:'credits',cost:70,label:'Payer les garde-corps'},mediator:'P02',mediation:'Rachid Sorel révise les machines',
       limitOption:'Faire travailler une équipe de nuit sans contrat ni paie',done:'Les ateliers sont sûrs. Personne n’y travaille de force.'}),
    C('P16','sofia-rive','Sofia Rive',32,'courtière','Corniche','SÔMA Concessions','négocier des contrats autonomes','refuse les clauses cachées',
      'V52-MC-W06-S05','terrasses du Pharo',
      {label:'Renégociation',kind:'debt',amount:3,price:20,text:'renégociation du bail : dette −3 (tarif SÔMA de 6 cr par point, arrondi)'},
      {title:'Un contrat autonome',cell:'V52-MC-W01-S03',place:'Palais de justice (greffe)',direct:'Déposer le modèle de contrat au greffe',
       exchange:{kind:'credits',cost:80,label:'Payer l’enregistrement du modèle'},mediator:'P04',mediation:'Bastien Roux relit chaque clause',
       limitOption:'Glisser une clause de reconduction tacite',done:'Le modèle est déposé. Toutes les clauses sont lisibles.'}),
    C('P17','emile-sagne','Émile Sagne',49,'archiviste','If','Maison d’If','préserver les mémoires','refuse leur effacement',
      'V52-MC-41','quai de la Fraternité',
      {label:'Archives',kind:'memory',amount:15,price:0,text:'une séance d’archives : mémoire +15'},
      {title:'Préserver les mémoires',cell:'V52-MC-W03-N06',place:'Archives départementales',direct:'Copier les mémoires menacées',
       exchange:{kind:'energy',cost:30,label:'Dupliquer les fichiers au cyberdeck'},mediator:'P05',mediation:'Inès Calade alerte la presse',
       limitOption:'Effacer une mémoire gênante pour sauver les autres',done:'Les copies sont en lieu sûr. Rien n’a été effacé.'}),
    C('P18','nadia-belvedere','Nadia Belvédère',35,'médiatrice','Velours','Réseau Velours','protéger les témoins','refuse le chantage',
      'V52-MC-W03-N02','quai de la Major',
      {label:'Médiation',kind:'tension',amount:20,price:0,text:'une médiation : tension −20'},
      {title:'Protéger les témoins',cell:'V52-MC-W03-N04',place:'Docks de Velours (refuge des témoins)',direct:'Escorter un témoin jusqu’au refuge',
       exchange:{kind:'credits',cost:60,label:'Payer une chambre sûre'},mediator:'P09',mediation:'Éva Sormiou cache le témoin dans les loges',
       limitOption:'Faire pression sur un témoin avec ses dettes',done:'Le témoin est à l’abri. Personne n’a été forcé.'},'médiation'),
    C('P19','victor-cap','Victor Cap',43,'vigile','Couronne','Directoire Euromed','protéger son équipe','refuse les ordres illégitimes',
      'V52-MC-W03-N06','hall de la Tour La Marseillaise',
      {label:'Escorte',kind:'armor',amount:25,price:0,text:'une escorte jusqu’au coin de la rue : blindage +25'},
      {title:'Protéger son équipe',cell:'V52-MC-W03-N05',place:'Euroméditerranée (poste de garde)',direct:'Remettre le rapport d’incident en main propre',
       exchange:{kind:'energy',cost:25,label:'Sécuriser le canal radio au cyberdeck'},mediator:'P13',mediation:'Clara Prado reçoit le rapport',
       limitOption:'Exécuter l’ordre de vider le squat par la force',done:'L’équipe est couverte. L’ordre illégitime n’a pas été exécuté.'}),
    C('P20','anais-crau','Anaïs Crau',27,'électricienne','Garlaban','indépendante','restaurer les relais','refuse le monopole énergétique',
      'V52-MC-E06-N01','garages de la Libération',
      {label:'Recharge',kind:'energy',amount:'max',price:25,text:'recharge complète du cyberdeck'},
      {title:'Restaurer les relais',cell:'V52-MC-E06-N02',place:'Relais de la Libération',direct:'Reconnecter le relais du quartier',
       exchange:{kind:'credits',cost:50,label:'Payer le câble'},mediator:'P06',mediation:'Samir Estève ouvre l’accès au réseau',
       limitOption:'Vendre la ligne à l’opérateur unique',done:'Le relais est rendu au quartier. Aucune ligne n’est vendue.'})
  ].map(c=>Object.freeze({...c,service:Object.freeze(c.service),mission:Object.freeze({...c.mission,exchange:Object.freeze(c.mission.exchange)}),
    portrait:'portrait-'+c.slug,meeting:`« Je travaille ici. Si tu veux m’aider, il faut ${c.motivation}. »`})));
  const CHAR=Object.freeze(Object.fromEntries(CHARS.map(c=>[c.id,c])));
  const COMPANION_IDS=Object.freeze(CHARS.filter(c=>c.companion).map(c=>c.id));
  const APPROACHES=Object.freeze({direct:'Aide directe',exchange:'Échange de service',mediation:'Médiation'});

  /* ---------------- 36 rôles de PNJ (DESIGN_CATALOGS §PNJ) ----------------
   * group: comportement natif retenu pour la réaction dominante. flee = panique native (fuite),
   * shelter = rejoindre l'entrée de bâtiment réelle la plus proche puis s'y tenir, hold = rester
   * sur place et le dire. Aucun rôle ne devient hostile. link: personnage qui rend le service. */
  const REACTION_GROUP=Object.freeze({'abri':'shelter','fermeture':'shelter','isolement':'shelter','protection archives':'shelter',
    'fuite':'flee','évacuation':'flee','détour':'flee','repli':'flee',
    'secours':'hold','assistance':'hold','réparation':'hold','diagnostic':'hold','observation':'hold','négociation':'hold','désescalade':'hold',
    'contrôle':'hold','appel sécurité':'hold','alerte':'hold','intervention':'hold','combat':'hold'});
  const GROUP_LABEL=Object.freeze({flee:'s’éloigne en courant (panique native)',shelter:'rejoint l’entrée de bâtiment la plus proche et s’y abrite',hold:'reste sur place, sans hostilité'});
  // portrait: interpreted picture of the role (art wave), keyed by the role number.
  const R_=(id,role,sector,service,reaction,link,line)=>({id,role,sector,service,reaction,group:REACTION_GROUP[reaction],link,line,portrait:'pnj-'+id});
  const ROLES=Object.freeze([
    R_('01','Docker','Vieux-Port','fret','abri','P01','Les caisses déclarées passent. Les autres attendent la nuit.'),
    R_('02','Pêcheur','Vieux-Port','ressources','fuite','P08','La passe est souillée, on pêche plus loin.'),
    R_('03','Vendeur','Vieux-Port','commerce','fermeture',null,'Je baisse le rideau au premier coup de feu.'),
    R_('04','Réparateur','Aubagne','maintenance','abri','P02','Ce qui casse se répare, sauf les contrats.'),
    R_('05','Chauffeur','Couronne','transport','évacuation',null,'Je conduis pour la Couronne. Je ne pose pas de questions.'),
    R_('06','Livreur','Joliette','contrat','détour','P12','Je connais tous les raccourcis de la Joliette.'),
    R_('07','Artiste','Velours','information','abri','P09','Les loges entendent tout, si on sait écouter.'),
    R_('08','Infirmier','Corniche','soins','secours','P10','La clinique certifiée trie ; ailleurs, on soigne.'),
    R_('09','Chirurgien','Calanques','implants','secours','P10','Je pose ce qu’on me demande, jamais sous contrainte.'),
    R_('10','Courtier','Corniche','licences','appel sécurité','P16','Tout se licencie : un visage, une voix, une journée.'),
    R_('11','Huissier','Couronne','dette','contrôle',null,'Je constate. Ce sont d’autres qui saisissent.'),
    R_('12','Avocat','If','recours','négociation','P04','Une peine subjective se plaide, même vécue en dix ans.'),
    R_('13','Journaliste','Vieux-Port','preuves','observation','P05','Je note. La publication viendra quand les sources seront à l’abri.'),
    R_('14','Pèlerin','Notre-Dame','dialogue','fuite','P11','Le vent porte des voix. Certaines sont perdues.'),
    R_('15','Cybermancien','Notre-Dame','réseau','isolement',null,'Le relais de la Bonne Mère parle la nuit.'),
    R_('16','Ouvrier','Aubagne','fabrication','abri','P15','On fabrique ce que les autres réparent.'),
    R_('17','Technicien','Joliette','réparation','diagnostic','P06','Le réseau public tient avec du scotch et de la patience.'),
    R_('18','Plongeur','Calanques','exploration','secours','P07','Sous l’eau, les laboratoires laissent des traces.'),
    R_('19','Détenu','If','témoignage','repli',null,'J’ai fait dix ans en une semaine. Personne ne me croit.'),
    R_('20','Gardien','If','contrôle','alerte',null,'Je compte les entrées et les sorties. Rien de plus.'),
    R_('21','Agent','Couronne','sécurité','intervention','P19','Je protège mon équipe, pas les ordres.'),
    R_('22','Mercenaire','Estaque','contrat','combat',null,'Je travaille au contrat. Pas aujourd’hui, pas contre toi.'),
    R_('23','Contrebandier','Vieux-Port','marché','repli',null,'Ce qui n’a pas de licence se vend en dessous du quai.'),
    R_('24','Réfugié','Station Zéro','entraide','abri',null,'Station Zéro nous a rendu un nom.'),
    R_('25','Médiateur','Velours','négociation','désescalade','P18','On parle d’abord. Toujours.'),
    R_('26','Recruteur','Station Zéro','missions','abri',null,'La Cellule cherche des bras. Personne n’est forcé.'),
    R_('27','Pilote','La Ciotat','transport','évacuation','P03','Les navettes repartent quand le chenal est sûr.'),
    R_('28','Mécanicien','Aubagne','garage','réparation','P02','Amène ta machine, on verra ce qu’elle vaut.'),
    R_('29','Archiviste','If','mémoire','protection archives','P17','Une mémoire effacée ne revient jamais.'),
    R_('30','Inspecteur','Couronne','enquête','appel sécurité','P13','J’enquête sur ceux qui signent mes fiches de paie.'),
    R_('31','Hydrologue','Cassis','météo','évacuation',null,'La houle monte avant la tempête ; je préviens les quais.'),
    R_('32','Électricien','Garlaban','énergie','réparation','P20','Les relais du quartier ne sont à personne.'),
    R_('33','Cuisinier','Vieux-Port','repos','fermeture',null,'La soupe est chaude, le rideau tombe vite.'),
    R_('34','Guide','Cassis','itinéraire','abri',null,'Je connais les sentiers que les cartes oublient.'),
    R_('35','Contrôleur tram','Joliette','tickets','évacuation',null,'Ticket ou pas, en cas d’alerte tout le monde descend.'),
    R_('36','Sauveteur','La Ciotat','secours','assistance','P14','Personne ne reste à l’eau.')
  ].map(Object.freeze));
  const ROLE=Object.freeze(Object.fromEntries(ROLES.map(r=>[r.id,r])));

  /* ---------------- contrat de dialogue (nœuds) ---------------- */
  const NODE_IDS=Object.freeze(['rencontre','mission','attente','reussite','proposition','refus','service','depart']);
  function dialogueNodes(id){
    const c=CHAR[id];if(!c)return [];const m=c.mission,med=CHAR[m.mediator];
    const n=(node,text,conditions,options,consequences,next)=>({id:`${id}:${node}`,speaker:c.name,text,conditions,options,consequences,next,exit:true});
    return [
      n('rencontre',c.meeting,'première conversation',['Proposer mon aide','Menacer','Partir'],`confiance +${CONFIG.meetTrust}`,`${id}:mission`),
      n('mission',`Objectif : ${c.motivation}. ${m.title} — ${m.place}.`,'rencontré',
        [`${APPROACHES.direct} : ${m.direct}`,`${APPROACHES.exchange} : ${m.exchange.label}`,`${APPROACHES.mediation} : ${m.mediation}`,m.limitOption,'Refuser d’aider','Menacer','Plus tard'],
        `option de limite refusée (${c.limit}) : confiance ${CONFIG.limitTrust}`,`${id}:attente`),
      n('attente',`En cours : ${m.title}.`,'mission acceptée',['Conclure (preuve obtenue)','Changer d’approche','Menacer','Partir'],'aucune avant la preuve',`${id}:reussite`),
      n('reussite',m.done,'preuve obtenue',['Service','Partir'],'confiance, respect et dette morale selon l’approche ; service débloqué',c.companion?`${id}:proposition`:`${id}:service`),
      n('proposition',`Proposition volontaire : ${c.companion||'—'}.`,c.companion?`candidat compagnon, confiance ≥ ${CONFIG.companionTrust}, peur < ${CONFIG.companionFear}`:'non candidat',
        ['Accepter','Décliner'],'refus persistant, réévaluable seulement si le personnage le propose de nouveau',`${id}:service`),
      n('refus','Comme tu veux. On se croisera.','aide refusée',['Service au tarif public','Revenir sur ma décision','Partir'],'aucune',`${id}:mission`),
      n('service',c.service.label,'mission réussie ou tarif public',['Utiliser le service','Partir'],c.service.text,null),
      n('depart',`${c.name} s’en va.`,'menace',[],`peur +${CONFIG.threatFear}, confiance ${CONFIG.threatTrust}, absent jusqu’au lendemain (heure de jeu)`,null)
    ].map(Object.freeze);
  }

  /* ---------------- pure helpers ---------------- */
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const STAGES=Object.freeze(['unmet','met','active','success','declined']);
  const COMPANION_STATES=Object.freeze(['ally','declined']);
  function freshChar(){return {trust:0,respect:0,debt:0,fear:0,stage:'unmet',approach:null,proof:false,node:'rencontre',limits:0,left:null,
    serviceDay:null,serviceUses:0,companion:null,reopened:false,rewarded:false};}
  function fresh(){return {v:1,chars:{},log:[],roles:[]};}
  function normChar(raw){
    const o=freshChar();if(!raw||typeof raw!=='object')return o;
    o.trust=finite(raw.trust)?clamp(Math.round(raw.trust),-100,100):0;
    o.respect=finite(raw.respect)?clamp(Math.round(raw.respect),-100,100):0;
    o.debt=finite(raw.debt)?clamp(Math.round(raw.debt),-100,100):0;
    o.fear=finite(raw.fear)?clamp(Math.round(raw.fear),0,100):0;
    o.stage=STAGES.includes(raw.stage)?raw.stage:'unmet';
    o.approach=o.stage==='active'||o.stage==='success'?(APPROACHES[raw.approach]?raw.approach:null):null;
    if(o.stage==='active'&&!o.approach)o.stage='met';
    o.proof=o.stage==='active'&&raw.proof===true;
    o.node=NODE_IDS.includes(raw.node)?raw.node:'rencontre';
    o.limits=finite(raw.limits)?clamp(Math.floor(raw.limits),0,99):0;
    o.left=finite(raw.left)?Math.floor(raw.left):null;
    o.serviceDay=finite(raw.serviceDay)?Math.floor(raw.serviceDay):null;
    o.serviceUses=finite(raw.serviceUses)?clamp(Math.floor(raw.serviceUses),0,9):0;
    o.companion=COMPANION_STATES.includes(raw.companion)?raw.companion:null;
    o.reopened=raw.reopened===true;o.rewarded=raw.rewarded===true&&o.stage==='success';
    return o;
  }
  function normalize(raw){
    const out=fresh();if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.v!==1)return out;
    for(const [id,c] of Object.entries(raw.chars||{}))if(CHAR[id])out.chars[id]=normChar(c);
    for(const [id,c] of Object.entries(out.chars))if(c.companion&&!CHAR[id].companion)c.companion=null;
    out.log=Array.isArray(raw.log)?[...new Set(raw.log.filter(x=>typeof x==='string'&&/^P\d{2}:[a-z0-9-]{1,40}$/.test(x)))].slice(-CONFIG.logMax):[];
    out.roles=Array.isArray(raw.roles)?[...new Set(raw.roles.filter(x=>ROLE[x]))]:[];
    return out;
  }
  const copy=r=>JSON.parse(JSON.stringify(r));
  function charOf(rec,id){return rec.chars[id]||freshChar();}
  function withChar(rec,id,fn){const r=normalize(rec),c=charOf(r,id);fn(c,r);r.chars[id]=normChar(c);return r;}
  function bump(c,d){
    if(d.trust)c.trust=clamp(c.trust+d.trust,-100,100);if(d.respect)c.respect=clamp(c.respect+d.respect,-100,100);
    if(d.debt)c.debt=clamp(c.debt+d.debt,-100,100);if(d.fear)c.fear=clamp(c.fear+d.fear,0,100);
  }
  function logChoice(rec,id,choice){const r=normalize(rec),k=`${id}:${choice}`;if(!r.log.includes(k)){r.log.push(k);if(r.log.length>CONFIG.logMax)r.log=r.log.slice(-CONFIG.logMax);}return r;}
  function isAbsent(c,day){return c.left!=null&&c.left===day;}
  // First meeting (and calm return after a threat: fear eases a little).
  function meet(rec,id,day){
    return withChar(rec,id,c=>{if(c.stage==='unmet'){c.stage='met';bump(c,{trust:CONFIG.meetTrust});}
      else if(c.fear>0&&!isAbsent(c,day))bump(c,{fear:-CONFIG.calmFear});});
  }
  /* ctx: {credits, energy, day, mediator:{stage,trust,fear,left}} */
  function approachRefusal(id,approach,ctx){
    const ch=CHAR[id];if(!ch||!APPROACHES[approach])return 'Approche inconnue.';
    if(approach==='exchange'){const x=ch.mission.exchange;
      if(x.kind==='credits')return (ctx?.credits||0)>=x.cost?'':`Crédits insuffisants (${x.cost} cr).`;
      return (ctx?.energy||0)>=x.cost?'':`Charge du cyberdeck insuffisante (${x.cost} requis).`;}
    if(approach==='mediation'){const m=CHAR[ch.mission.mediator],s=ctx?.mediator||freshChar();
      if(s.stage==='unmet')return `Rencontrez d’abord ${m.name} (${m.job}, ${m.sector}).`;
      if(isAbsent(s,ctx?.day))return `${m.name} a quitté les lieux pour aujourd’hui.`;
      if(s.fear>=CONFIG.mediatorMaxFear)return `${m.name} a trop peur de vous pour intercéder.`;
      if(s.trust<0)return `${m.name} ne vous fait pas assez confiance.`;}
    return '';
  }
  // Choose an approach: exchange is paid now and gives the proof at once.
  function choose(rec,id,approach,ctx){
    const r0=normalize(rec),c0=charOf(r0,id);
    if(!['met','active','declined'].includes(c0.stage))return {ok:false,rec:r0,reason:c0.stage==='success'?'Mission déjà accomplie.':'Rencontrez d’abord ce personnage.'};
    const why=approachRefusal(id,approach,ctx);if(why)return {ok:false,rec:r0,reason:why};
    const x=CHAR[id].mission.exchange,pay=approach==='exchange'?{[x.kind]:x.cost}:null;
    const r=withChar(r0,id,c=>{c.stage='active';c.approach=approach;c.proof=approach==='exchange';c.node='attente';});
    return {ok:true,rec:r,pay};
  }
  // An option that crosses the character's limit is never executed.
  function crossLimit(rec,id){
    const r=withChar(rec,id,c=>{bump(c,{trust:CONFIG.limitTrust,respect:CONFIG.limitRespect});c.limits++;});
    return {ok:false,rec:r,reason:`${CHAR[id].name} ${CHAR[id].limit}. Ce choix est refusé.`};
  }
  function threaten(rec,id,day,shot=false){
    return withChar(rec,id,c=>{bump(c,shot?{fear:CONFIG.shotFear,trust:CONFIG.shotTrust}:{fear:CONFIG.threatFear,trust:CONFIG.threatTrust,respect:CONFIG.threatRespect});
      c.left=day;c.node='depart';});
  }
  function decline(rec,id){return withChar(rec,id,c=>{if(['met','active'].includes(c.stage)){c.stage='declined';c.approach=null;c.proof=false;c.node='refus';}});}
  function reconsider(rec,id){return withChar(rec,id,c=>{if(c.stage==='declined'){c.stage='met';c.node='mission';}});}
  function proveDirect(rec,id){
    const c=charOf(normalize(rec),id);if(c.stage!=='active'||c.approach!=='direct'||c.proof)return {ok:false,rec:normalize(rec)};
    return {ok:true,rec:withChar(rec,id,x=>{x.proof=true;})};
  }
  // Mediation: the mediator intercedes (the player now owes them a little).
  function intercede(rec,mediatorId,targetId){
    const r0=normalize(rec),t=charOf(r0,targetId);
    if(CHAR[targetId]?.mission.mediator!==mediatorId||t.stage!=='active'||t.approach!=='mediation'||t.proof)return {ok:false,rec:r0};
    let r=withChar(r0,targetId,x=>{x.proof=true;});
    r=withChar(r,mediatorId,m=>bump(m,{respect:CONFIG.mediatorRespect,debt:CONFIG.mediatorDebt}));
    return {ok:true,rec:r};
  }
  function mediationsFor(rec,mediatorId){const r=normalize(rec);
    return CHARS.filter(c=>c.mission.mediator===mediatorId&&r.chars[c.id]?.stage==='active'&&r.chars[c.id].approach==='mediation'&&!r.chars[c.id].proof).map(c=>c.id);}
  function conclude(rec,id){
    const c0=charOf(normalize(rec),id);if(c0.stage!=='active'||!c0.proof)return {ok:false,rec:normalize(rec)};
    const d=CONFIG.success[c0.approach],first=!c0.rewarded;
    const r=withChar(rec,id,c=>{c.stage='success';bump(c,d);c.rewarded=true;c.node='reussite';});
    return {ok:true,rec:r,deltas:{...d},first,faction:first?CHAR[id].faction:null};
  }
  // A candidate proposes by themself; a declined proposal comes back only if the character allows it (trust high, once).
  function companionOffer(rec,id){
    const ch=CHAR[id],c=charOf(normalize(rec),id);
    if(!ch?.companion||c.stage!=='success'||c.companion==='ally'||c.fear>=CONFIG.companionFear)return false;
    if(c.companion==='declined')return !c.reopened&&c.trust>=CONFIG.reopenTrust;
    return c.trust>=CONFIG.companionTrust;
  }
  function answerCompanion(rec,id,accept){
    if(!companionOffer(rec,id))return {ok:false,rec:normalize(rec)};
    return {ok:true,rec:withChar(rec,id,c=>{if(c.companion==='declined')c.reopened=true;c.companion=accept?'ally':'declined';c.node='service';})};
  }
  // Service price and availability. ctx: {day}
  function servicePlan(rec,id,day){
    const ch=CHAR[id],c=charOf(normalize(rec),id),s=ch.service;
    const open=c.stage==='success'||c.stage==='declined';if(!open)return {ok:false,reason:'Service accessible après la mission personnelle (ou au tarif public après un refus).'};
    if(isAbsent(c,day))return {ok:false,reason:`${ch.name} n’est pas là aujourd’hui.`};
    const ally=c.companion==='ally',uses=c.serviceDay===day?c.serviceUses:0,max=ally?CONFIG.allyUses:1;
    if(uses>=max)return {ok:false,reason:'Service déjà rendu aujourd’hui (heure de jeu). Revenez demain.'};
    let price=s.price;
    if(c.stage==='declined')price=Math.max(CONFIG.publicMin,Math.round(price*CONFIG.publicMarkup));
    else if(ally)price=0;else if(c.trust>=CONFIG.discountTrust)price=Math.round(price*(1-CONFIG.discount));
    return {ok:true,price,ally,public:c.stage==='declined'};
  }
  function useService(rec,id,day){return withChar(rec,id,c=>{c.serviceUses=c.serviceDay===day?c.serviceUses+1:1;c.serviceDay=day;bump(c,{trust:CONFIG.serviceTrust});});}
  function vehicleServiceCost(components,discount){const damage=Object.values(components||{}).reduce((n,v)=>n+(100-(finite(v)?v:100)),0);
    return {damage,cost:Math.max(1,Math.round(Math.max(20,Math.round(damage*1.2))*(1-(discount||0))))};}
  function charsIn(cell){return CHARS.filter(c=>c.cell===cell);}
  function rolesIn(cell){return ROLES.filter(r=>SECTORS[r.sector]?.cell===cell);}
  function relationLine(c){return `Confiance ${c.trust>0?'+':''}${c.trust} · respect ${c.respect>0?'+':''}${c.respect} · dette morale ${c.debt>0?'+':''}${c.debt} · peur ${c.fear}`;}
  function canonSection(){
    return {id:'personnages',title:'Personnages et PNJ de la bible (lot 03, catalogues)',
      lead:'Vingt adultes originaux proposés, présents physiquement dans des cellules réelles, et 36 rôles de PNJ portés par la foule native.',
      source:'Source : bible partagée, CHARACTERS_BIBLE (lot 03) et DESIGN_CATALOGS §PNJ, branche docs/shared-universe-bible. Fiction proposée, non canonique avant validation.',
      entries:[
        {title:'Vingt personnages',status:'jeu',text:'P01–P20 apparaissent comme acteurs nommés dans une cellule réelle de leur secteur ; huit secteurs hors des 168 cellules sont approchés et signalés comme tels.'},
        {title:'Missions personnelles',status:'jeu',text:'Chaque personnage a une mission physique à trois approches (aide directe, échange de service, médiation) ; l’option qui franchit sa limite est toujours refusée ; un refus laisse un dialogue neutre et le service au tarif public.'},
        {title:'Relations',status:'jeu',text:'Confiance dirigée −100 à +100, respect, dette morale et peur séparés, dans state.flags.people79. Menacé, le personnage quitte la scène jusqu’au lendemain.'},
        {title:'Services',status:'jeu',text:'Chaque réussite ouvre un service branché sur un système existant : soins, blindage, consommables v28, énergie v42, révision v45, itinéraire v45, recours de police, dette, tension, mémoire, traversée.'},
        {title:'Candidats compagnons',status:'jeu',text:'Rachid, Lina, Mina, Karim, Samir et Nadia peuvent proposer eux-mêmes de vous suivre après leur mission ; acceptés, ils deviennent des alliés de contact (service gratuit, deux fois par jour). Ils ne remplacent pas l’escouade historique Nara, Idris et Salomé.'},
        {title:'36 rôles de PNJ',status:'jeu',text:'Les rôles sont portés par des passants anonymes de la foule native dans la cellule de leur lieu principal ; réaction dominante traduite en fuite, abri ou maintien sur place.'},
        {title:'Escouade et voix',status:'proposition',text:'Un compagnon qui suit le joueur en combat, les voix, emplois du temps et inventaires individuels des PNJ ne sont pas construits.'}
      ]};
  }

  /* ---------------- browser runtime ---------------- */
  const g=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  const soma=()=>root.__SOMA__;
  const S=()=>soma()?.state;
  const R={unplaced:new Set(),installed:{},errors:[],lastCell:null,stateRef:null,leaving:{},holds:new Map(),spots:{},threat:null,lastShotSeen:0,card:null};
  function err(e){if(R.errors.length<12)R.errors.push(String(e?.message||e));}
  /* Additive hooks for other v79 runtimes (bonds79). presence(id) -> 'gone' (left the city for good: absent
   * everywhere, every day) | 'away' (walking with the player: home actor hidden, service kept) | null.
   * Choice providers add options to the existing dialogues of a met character. Nothing is stored here. */
  const HOOKS={presence:null,choices:[]};
  function presence(id){try{return HOOKS.presence?.(id)||null;}catch(e){err(e);return null;}}
  function extraChoices(id,node){const out=[];for(const fn of HOOKS.choices){try{for(const c of fn(id,node)||[])if(c&&typeof c.label==='string')out.push(c);}catch(e){err(e);}}return out;}
  function rec(){const r=normalize(S()?.flags?.[FLAG]);
    if(HOOKS.presence){const d=day();for(const ch of CHARS)if(presence(ch.id)==='gone')r.chars[ch.id]={...charOf(r,ch.id),left:d};}
    return r;}
  function write(r){const s=S();if(!s)return;s.flags??={};s.flags[FLAG]=copy(normalize(r));}
  function persist(){try{g('save')?.();}catch(e){err(e);}}
  function say(t,sec=3){try{(root.announce||g('announce'))?.(t,sec);}catch{}}
  function dayOf(s){return finite(s?.city?.day)&&s.city.day>=1?Math.floor(s.city.day):1;}
  function day(){return dayOf(S());}
  function paused(){return g('paused')===true;}
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function cell(){return soma()?.zone?.v52CellId||null;}
  const F=()=>root.__SOMA_FACTIONS79__;
  function show(title,lines,choices,meta,mood){const f=root.showDialogue||g('showDialogue');if(typeof f!=='function')return false;
    setTimeout(()=>{try{f(title,lines,choices,meta,mood);decorate(R.card);R.card=null;}catch(e){err(e);}},0);return true;}
  function decorate(card){
    document.getElementById('v79-people-card')?.remove();if(!card)return;
    const host=document.getElementById('dialogueChoices');if(!host)return;
    const el=document.createElement('div');el.id='v79-people-card';
    el.innerHTML=`<img alt="" src="${ART}${esc(card.img)}.webp"><div><b>${esc(card.name)}</b><br><small>${esc(card.sub||'')}</small><br><small class="rel">${esc(card.rel||'')}</small></div>`;
    for(const img of el.querySelectorAll('img'))img.onerror=()=>img.remove();
    host.before(el);
  }
  function choice(label,action,tone=''){return {label,tone,action:()=>setTimeout(()=>{try{action();}catch(e){err(e);}},0)};}
  function setNode(id,node){const r=rec();if(r.chars[id]?.node!==node){r.chars[id]={...charOf(r,id),node};write(r);}}
  function logged(id,key){write(logChoice(rec(),id,key));}
  function hex(h){const n=parseInt(String(h).slice(1),16);return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];}
  function v42deck(){try{return root.__SOMA_V42__?.state?.()?.cyberdeck||null;}catch{return null;}}
  function ctxFor(id){const r=rec(),ch=CHAR[id];return {credits:Number(S()?.credits)||0,energy:Number(v42deck()?.energy)||0,day:day(),mediator:charOf(r,ch.mission.mediator)};}
  function route(cellId,label){try{return root.__SOMA_V45__?.setDestination?.('geo:'+cellId,label)===true;}catch(e){err(e);return false;}}
  function cardFor(ch){const c=charOf(rec(),ch.id),s=SECTORS[ch.sector];
    return {name:ch.name,img:ch.portrait,sub:`${ch.age} ans · ${ch.job} · ${ch.aff} · ${ch.sector}${s.exact?'':' (approché)'} · ${ch.where}`,rel:relationLine(c)};}
  function pay(p){if(!p)return true;const s=S();
    if(p.credits){if((s.credits||0)<p.credits)return false;s.credits-=p.credits;}
    if(p.energy){const d=v42deck();if(!d||(d.energy||0)<p.energy)return false;d.energy-=p.energy;try{root.__SOMA_V42__?.save?.();}catch{}}
    return true;}

  // ---- dialogues ----
  function talk(id){
    const ch=CHAR[id];if(!ch)return false;const d=day();let r=rec(),c=charOf(r,id);
    const a=soma()?.zone?.actors?.find(x=>x.id==='people79-'+id),cam=soma()?.camera;if(a&&cam)a.heading=Math.atan2(cam.x-a.x,cam.z-a.z);
    if(isAbsent(c,d)){say(`${ch.name} n’est plus là aujourd’hui.`,3);return true;}
    if(c.node==='proposition'&&companionOffer(r,id))return proposal(id);
    if(c.stage==='unmet'){r=meet(r,id,d);write(r);persist();R.card=cardFor(ch);setNode(id,'rencontre');
      show(ch.name,[ch.meeting,`${ch.job[0].toUpperCase()+ch.job.slice(1)} · ${ch.aff} · ${ch.where}.`,SECTORS[ch.sector].note,'Une faveur ne garantit ni recrutement ni consentement.'],
        [choice('Proposer mon aide',()=>{logged(id,'aide');mission(id);},'aide'),...mediationChoices(id),choice('Menacer',()=>threat(id),'menace'),{label:'Partir'}],
        `${ch.job} · ${ch.sector}`,'RENCONTRE · BIBLE');
      return true;}
    write(meet(r,id,d));c=charOf(rec(),id);
    if(c.stage==='met')return mission(id);
    if(c.stage==='active')return waiting(id);
    if(c.stage==='declined')return afterRefusal(id);
    if(companionOffer(rec(),id))return proposal(id);
    return afterSuccess(id);
  }
  function mediationChoices(id){
    return mediationsFor(rec(),id).map(t=>choice(`Intercéder pour ${CHAR[t].name} — ${CHAR[t].mission.mediation}`,()=>{
      const x=intercede(rec(),id,t);if(!x.ok)return;write(logChoice(x.rec,t,'mediation-'+id));persist();route(CHAR[t].cell,CHAR[t].name);
      say(`${CHAR[id].name} intercède. Retournez voir ${CHAR[t].name} (${CHAR[t].where}).`,5);},'médiation'));
  }
  function mission(id){
    const ch=CHAR[id],m=ch.mission,ctx=ctxFor(id);setNode(id,'mission');R.card=cardFor(ch);
    const tone={direct:'directe',exchange:'échange',mediation:'médiation'},opt=(key,label)=>{const why=approachRefusal(id,key,ctx);return choice(`${APPROACHES[key]} — ${label}${why?' (indisponible)':''}`,()=>pick(id,key),tone[key]);};
    const lines=[`Objectif personnel : ${ch.motivation}.`,`${m.title} · ${m.place} (cellule réelle ${m.cell}).`,`Limite : ${ch.limit}.`];
    for(const k of Object.keys(APPROACHES)){const why=approachRefusal(id,k,ctx);if(why)lines.push(`${APPROACHES[k]} : ${why}`);}
    show(m.title,lines,[opt('direct',m.direct),opt('exchange',`${m.exchange.label} (${m.exchange.cost} ${m.exchange.kind==='credits'?'cr':'énergie'})`),
      opt('mediation',`${m.mediation} (par ${CHAR[m.mediator].name})`),choice(m.limitOption,()=>limit(id),'limite'),
      choice('Refuser d’aider',()=>{write(logChoice(decline(rec(),id),id,'refus'));persist();afterRefusal(id);},'refus'),...mediationChoices(id),...extraChoices(id,'mission'),
      choice('Menacer',()=>threat(id),'menace'),{label:'Plus tard'}],`${ch.name} · mission personnelle`,'MISSION PERSONNELLE');
    return true;
  }
  function pick(id,key){
    const ch=CHAR[id],x=choose(rec(),id,key,ctxFor(id));
    if(!x.ok){show(ch.mission.title,[x.reason],[choice('Retour',()=>mission(id)),{label:'Fermer'}],ch.name,'MISSION PERSONNELLE');return;}
    if(!pay(x.pay)){show(ch.mission.title,['Paiement impossible.'],[{label:'Fermer'}],ch.name,'MISSION PERSONNELLE');return;}
    write(logChoice(x.rec,id,'approche-'+key));persist();
    if(key==='exchange'){finish(id);return;}
    if(key==='direct'){route(ch.mission.cell,ch.mission.place);say(`${ch.mission.title} · ${ch.mission.direct} — ${ch.mission.place} (${ch.mission.cell}).`,5);}
    else{const med=CHAR[ch.mission.mediator];route(med.cell,med.name);say(`${ch.mission.title} · demandez à ${med.name} (${med.where}) d’intercéder.`,5);}
  }
  function limit(id){
    const ch=CHAR[id],x=crossLimit(rec(),id);write(logChoice(x.rec,id,'limite'));persist();R.card=cardFor(ch);
    show(ch.name,[`« Non. » ${x.reason}`,'Le choix n’est pas exécuté ; la mission reste ouverte par une autre approche.'],[choice('Retour à la mission',()=>mission(id)),{label:'Partir'}],
      `${ch.name} · limite personnelle`,'LIMITE');
  }
  function waiting(id){
    const ch=CHAR[id],c=charOf(rec(),id),m=ch.mission;setNode(id,'attente');R.card=cardFor(ch);
    const how=c.approach==='direct'?`${m.direct} — ${m.place} (${m.cell}).`:c.approach==='mediation'?`${m.mediation} : parlez à ${CHAR[m.mediator].name} (${CHAR[m.mediator].where}).`:'';
    show(m.title,[c.proof?'« Tu l’as ? Alors on peut conclure. »':`« ${how} »`,`Approche : ${APPROACHES[c.approach]}.`],
      [...(c.proof?[choice('Conclure',()=>finish(id),'conclure')]:[]),choice('Changer d’approche',()=>mission(id)),...mediationChoices(id),...extraChoices(id,'attente'),choice('Menacer',()=>threat(id),'menace'),{label:'Partir'}],
      `${ch.name} · mission en cours`,'MISSION PERSONNELLE');
    return true;
  }
  function finish(id){
    const ch=CHAR[id],x=conclude(rec(),id);if(!x.ok)return;
    write(logChoice(x.rec,id,'reussite'));
    if(x.faction){try{F()?.adjust?.(x.faction,1,`${ch.name} · ${ch.mission.title}`);}catch(e){err(e);}}
    persist();R.card=cardFor(ch);setNode(id,'reussite');
    const d=x.deltas,next=companionOffer(rec(),id);
    show(ch.mission.title,[ch.mission.done,`Confiance +${d.trust} · respect +${d.respect} · dette morale ${d.debt?'+'+d.debt+' (dette envers vous)':'0 (échange équitable)'}.`,
      `Service débloqué : ${ch.service.label} — ${ch.service.text}.`,...(x.faction?[`Réputation ${F()?.factions?.[x.faction]||ch.aff} +1 (une seule fois).`]:[])],
      next?[choice('Écouter',()=>proposal(id))]:[choice('Service — '+ch.service.label,()=>service(id),'service'),{label:'Partir'}],`${ch.name} · réussite`,'MISSION ACCOMPLIE');
  }
  function proposal(id){
    const ch=CHAR[id];setNode(id,'proposition');R.card=cardFor(ch);
    show(ch.name,[`« Je peux venir avec toi, pour la ${ch.companion}. C’est mon choix, pas une dette. »`,
      'Accepté : allié de contact, service gratuit deux fois par jour. L’escouade historique (Nara, Idris, Salomé) reste inchangée.',
      'Décliner est définitif, sauf si le personnage vous le propose de nouveau.'],
      [choice('Accepter',()=>{const x=answerCompanion(rec(),id,true);if(x.ok){write(logChoice(x.rec,id,'compagnon-oui'));persist();say(`${ch.name} rejoint vos alliés (${ch.companion}).`,4);}},'accepter'),
       choice('Décliner',()=>{const x=answerCompanion(rec(),id,false);if(x.ok){write(logChoice(x.rec,id,'compagnon-non'));persist();say(`Vous déclinez. ${ch.name} ne reposera la question que si la confiance le permet.`,4);}},'décliner')],
      `${ch.name} · proposition volontaire`,'COMPAGNON');
    return true;
  }
  function afterSuccess(id){
    const ch=CHAR[id],c=charOf(rec(),id);setNode(id,'service');R.card=cardFor(ch);
    show(ch.name,[c.companion==='ally'?`« On fait équipe. Dis-moi quand tu as besoin de la ${ch.companion}. »`:'« Merci encore. Mon service t’est ouvert. »',
      `${ch.service.label} : ${ch.service.text}.`,c.companion==='declined'?'Proposition de compagnon déclinée.':''].filter(Boolean),
      [choice('Service — '+ch.service.label,()=>service(id),'service'),...mediationChoices(id),...extraChoices(id,'service'),choice('Menacer',()=>threat(id),'menace'),{label:'Partir'}],`${ch.name} · contact`,'CONTACT');
    return true;
  }
  function afterRefusal(id){
    const ch=CHAR[id];setNode(id,'refus');R.card=cardFor(ch);
    show(ch.name,['« Comme tu veux. On se croisera. »',`Alternative : ${ch.service.label} au tarif public, ou revenir sur votre décision.`],
      [choice('Service au tarif public — '+ch.service.label,()=>service(id),'service'),choice('Revenir sur ma décision',()=>{write(reconsider(rec(),id));persist();mission(id);}),
       ...mediationChoices(id),...extraChoices(id,'refus'),choice('Menacer',()=>threat(id),'menace'),{label:'Partir'}],`${ch.name} · neutre`,'CONTACT');
    return true;
  }
  function threat(id){
    const ch=CHAR[id];write(logChoice(threaten(rec(),id,day()),id,'menace'));persist();leave(id);
    show(ch.name,['« D’accord. Je m’en vais. »',`${ch.name} quitte la scène : absence jusqu’au lendemain (heure de jeu). La peur et la défiance restent dans la relation.`],[{label:'Fermer'}],ch.name,'DÉPART');
  }

  // ---- services (effets réels) ----
  function service(id){
    const ch=CHAR[id],s=ch.service,plan=servicePlan(rec(),id,day());
    if(!plan.ok){say(plan.reason,4);return;}
    if(s.kind==='travel'||s.kind==='route')return pickDestination(id,plan);
    if((Number(S().credits)||0)<plan.price){say(`Crédits insuffisants (${plan.price} cr).`,3);return;}
    const out=applyService(s);if(!out.ok){say(out.reason,4);return;}
    S().credits-=plan.price;write(logChoice(useService(rec(),id,day()),id,'service'));persist();
    say(`${ch.name} · ${s.label} · ${out.text}${plan.price?` · −${plan.price} cr`:''}`,4);
  }
  function applyService(s){
    const st=S(),stats=(()=>{try{return g('v27Stats')?.()||{};}catch{return {};}})();
    if(s.kind==='heal'){const max=stats.maxHealth||100;if(st.health>=max)return {ok:false,reason:'Intégrité déjà au maximum.'};
      st.health=s.amount==='max'?max:Math.min(max,st.health+s.amount);return {ok:true,text:`intégrité ${Math.round(st.health)}/${max}`};}
    if(s.kind==='armor'){const max=stats.maxArmor||100;if(st.armor>=max)return {ok:false,reason:'Blindage déjà au maximum.'};
      st.armor=s.amount==='max'?max:Math.min(max,st.armor+s.amount);return {ok:true,text:`blindage ${Math.round(st.armor)}/${max}`};}
    if(s.kind==='tension'){if(!(st.tension>0))return {ok:false,reason:'Aucune tension à apaiser.'};st.tension=Math.max(0,st.tension-s.amount);return {ok:true,text:`tension ${Math.round(st.tension)}`};}
    if(s.kind==='memory'){if(st.memory>=100)return {ok:false,reason:'Mémoire déjà complète.'};st.memory=Math.min(100,st.memory+s.amount);return {ok:true,text:`mémoire ${Math.round(st.memory)}`};}
    if(s.kind==='debt'){if(!(st.debt>0))return {ok:false,reason:'Aucune dette à renégocier.'};st.debt=Math.max(0,st.debt-s.amount);return {ok:true,text:`dette ${Math.round(st.debt)}`};}
    if(s.kind==='energy'){const d=v42deck();if(!d)return {ok:false,reason:'Cyberdeck indisponible.'};const max=d.max||100;if(d.energy>=max)return {ok:false,reason:'Cyberdeck déjà chargé.'};
      d.energy=s.amount==='max'?max:Math.min(max,d.energy+s.amount);try{root.__SOMA_V42__?.save?.();}catch{}return {ok:true,text:`énergie ${Math.round(d.energy)}/${max}`};}
    if(s.kind==='consumable'){const p=g('v28State')?.(),def=(g('V28_DATA')?.consumables||[]).find(x=>x.id===s.item);
      if(!p?.consumables||!def)return {ok:false,reason:'Inventaire de consommables indisponible.'};
      if((p.consumables[s.item]||0)>=def.max)return {ok:false,reason:`Réserve pleine (${def.name}).`};
      p.consumables[s.item]=(p.consumables[s.item]||0)+1;return {ok:true,text:`${def.name} +1 (${p.consumables[s.item]}/${def.max})`};}
    if(s.kind==='police'){const p=st.police||{};if(!(p.level>0||p.heat>0))return {ok:false,reason:'Aucun dossier de police ouvert.'};
      const f=g('clearPoliceHeat');if(typeof f!=='function')return {ok:false,reason:'Système de police indisponible.'};f('Recours déposé · dossier régularisé');return {ok:true,text:'dossier de police régularisé'};}
    if(s.kind==='vehicle'){const V=root.__SOMA_V45__?.state?.(),vin=V?.fleet?.activeVin,r=vin&&V.fleet.vehicles[vin];
      if(!r)return {ok:false,reason:'Aucun véhicule enregistré (fiche v45) : conduisez-en un d’abord.'};
      const {damage,cost}=vehicleServiceCost(r.components,s.discount);if(damage<=0)return {ok:false,reason:'Véhicule déjà en parfait état.'};
      if((st.credits||0)<cost)return {ok:false,reason:`Crédits insuffisants (${cost} cr).`};
      st.credits-=cost;for(const k of Object.keys(r.components))r.components[k]=100;r.condition=100;
      for(const v of soma()?.zone?.vehicles||[])if(v.v45Vin===vin){v.condition=100;v.disabled=false;}
      try{root.__SOMA_V45__.save();}catch(e){err(e);}return {ok:true,text:`révision complète (fiche v45) · −${cost} cr`};}
    return {ok:false,reason:'Service inconnu.'};
  }
  function pickDestination(id,plan){
    const ch=CHAR[id],s=ch.service,r=rec(),here=cell();
    let list;
    if(id==='P07'){list=CHARS.filter(c=>r.chars[c.id]?.stage==='active'&&r.chars[c.id].approach==='direct'&&!r.chars[c.id].proof).map(c=>({cell:c.mission.cell,label:`${c.mission.title} — ${c.mission.place}`}));}
    else if(s.kind==='travel')list=CHARS.filter(c=>c.id!==id&&r.chars[c.id]&&r.chars[c.id].stage!=='unmet'&&c.cell!==here).map(c=>({cell:c.cell,label:`${c.name} — ${c.where}`}));
    else list=CHARS.filter(c=>c.id!==id&&c.cell!==here).map(c=>({cell:c.cell,label:`${c.name} — ${c.job}, ${c.where}`}));
    const seen=new Set();list=list.filter(x=>!seen.has(x.cell)&&seen.add(x.cell)).slice(0,8);
    if(!list.length){say(s.kind==='travel'?'Aucune destination : rencontrez d’autres personnages.':'Aucune destination utile pour l’instant.',4);return;}
    show(s.label,[`${ch.name} : ${s.text}.`,plan.price?`Tarif : ${plan.price} cr.`:'Gratuit.'],[...list.map(x=>choice(x.label,()=>{
      if((Number(S().credits)||0)<plan.price){say(`Crédits insuffisants (${plan.price} cr).`,3);return;}
      if(s.kind==='route'){if(!route(x.cell,x.label)){say('Itinéraire impossible (planificateur v45 désactivé ou cellule non reliée).',4);return;}
        S().credits-=plan.price;write(logChoice(useService(rec(),id,day()),id,'service'));persist();say(`Itinéraire : ${x.label}`,4);return;}
      if(S().driving){say('Descendez du véhicule pour embarquer.',3);return;}
      const enter=root.__SOMA_V54__?.enter;if(typeof enter!=='function'){say('Traversée indisponible.',3);return;}
      Promise.resolve(enter(x.cell)).then(ok=>{if(!ok){say('Traversée impossible vers cette cellule.',4);return;}
        S().credits-=plan.price;write(logChoice(useService(rec(),id,day()),id,'service'));persist();say(`Traversée avec ${ch.name} · ${x.label}`,4);}).catch(err);
    },'destination')),{label:'Annuler'}],`${ch.name} · ${s.label}`,'SERVICE');
  }

  // ---- PNJ de rôle ----
  function roleDialogue(n){
    const role=ROLE[n.people79Role];if(!role)return false;const r=rec();
    if(!r.roles.includes(role.id)){r.roles.push(role.id);write(r);}
    const link=role.link&&CHAR[role.link],sec=SECTORS[role.sector];
    R.card={name:role.role,img:role.portrait,sub:`PNJ ${role.id} · ${role.sector}`,rel:''};
    show(role.role,[`« ${role.line} »`,`${role.role} · ${role.sector}${sec.exact?'':' (approché)'} · ${role.service}.`,`Réaction dominante : ${role.reaction} — ${GROUP_LABEL[role.group]}.`,
      link?`Pour ce service, voyez ${link.name} (${link.where}).`:'Aucun service branché pour ce rôle : fiche du Codex (PNJ).'],
      [...(link&&link.cell!==cell()?[choice(`Demander le chemin vers ${link.name}`,()=>{say(route(link.cell,link.name)?`Itinéraire : ${link.name} (${link.where})`:'Itinéraire impossible.',4);},'itinéraire')]:[]),{label:'Fermer'}],
      `PNJ ${role.id} · ${role.sector}`,'PNJ');
    return true;
  }

  // ---- présence physique ----
  function spotFor(z,key){
    const k=z.id+':'+key;if(k in R.spots)return R.spots[k]||null;
    const blockedIn=soma()?.blockedIn,free=(x,y,r=.45)=>blockedIn?!blockedIn(z.id,x,y,r):true;
    const taken=Object.entries(R.spots).filter(([kk,v])=>v&&kk.startsWith(z.id+':')).map(([,v])=>v);
    // Clear of every other prompt (doors, terminals, portals, other spots) so the E key reaches this one,
    // and talkable as the native interaction requires (interactionVisible: free stand, unobstructed line).
    const others=[...(z.interactables||[]).filter(o=>!/^people79/.test(o.type||'')),...(z.portals||[]),...taken];
    const lb=g('lineBlocked'),seen=(ax,az,bx,bz)=>typeof lb!=='function'||!lb(ax,az,bx,bz);
    const ok=(x,y)=>others.every(o=>Math.hypot(o.x-x,o.z-y)>3.4)&&talkable(z,x,y);
    const doors=(z.interactables||[]).filter(o=>o.type==='v51BuildingEntrance').sort((a,b)=>hash(key+a.id)-hash(key+b.id));
    for(const d of doors)for(const [ox,oz] of [[3.6,0],[-3.6,0],[0,3.6],[0,-3.6],[3,3],[-3,-3],[3,-3],[-3,3]]){
      const x=d.x+ox,y=d.z+oz;if(seen(d.x,d.z,x,y)&&ok(x,y))return (R.spots[k]={x,z:y});}
    // Fallback: deterministic spiral over the cell.
    const h=hash(key);for(let ring=1;ring<16;ring++)for(let i=0;i<ring*6;i++){const a=(i/(ring*6)+(h%97)/97)*Math.PI*2,x=Math.sin(a)*ring*4,y=Math.cos(a)*ring*4;
      if(Math.abs(x)<z.w/2-4&&Math.abs(y)<z.h/2-4&&ok(x,y))return (R.spots[k]={x,z:y});}
    R.spots[k]=false;return null;
  }
  // Native interaction test (interactionVisible): free stand around and an unobstructed line.
  function talkable(z,x,y){
    const blockedIn=soma()?.blockedIn,lb=g('lineBlocked');if(!blockedIn)return true;if(blockedIn(z.id,x,y,.45))return false;
    let n=0;for(let i=0;i<8;i++){const a=i/8*Math.PI*2,px=x+Math.sin(a)*1.3,py=y+Math.cos(a)*1.3;
      if(!blockedIn(z.id,px,py,.36)&&(typeof lb!=='function'||!lb(px,py,x,y)))n++;}
    return n>=3;
  }
  // Real cells finish building progressively: re-check the chosen spots and move a person or a
  // proof point whose spot was closed by a building that arrived later.
  function recheckSpots(z){
    for(const a of z.actors||[]){if(!a.people79Id||R.leaving[a.people79Id])continue;
      if(!talkable(z,a.x,a.z)){delete R.spots[z.id+':'+a.people79Id];z.actors=z.actors.filter(x=>x!==a);}}
    for(const o of z.interactables||[]){if(o.type!=='people79Proof')continue;
      if(!talkable(z,o.x,o.z)){delete R.spots[z.id+':proof-'+o.charId];z.interactables=z.interactables.filter(x=>x!==o);}}
    for(const [k,v] of Object.entries(R.spots))if(v===false&&k.startsWith(z.id+':'))delete R.spots[k];
  }
  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  function syncActors(z){
    if(!z?.actors||!z.v52District)return;const r=rec(),d=day(),want=charsIn(z.v52CellId).filter(ch=>(!isAbsent(charOf(r,ch.id),d)||R.leaving[ch.id])&&presence(ch.id)!=='away');
    const ids=new Set(want.map(ch=>'people79-'+ch.id));
    z.actors=z.actors.filter(a=>!a.people79Id||ids.has(a.id));
    for(const ch of want){if(z.actors.some(a=>a.id==='people79-'+ch.id))continue;const p=spotFor(z,ch.id);if(!p){R.unplaced.add(ch.id);continue;}R.unplaced.delete(ch.id);const col=hex(ACCENT[ch.faction||'none']);
      z.actors.push({id:'people79-'+ch.id,people79Id:ch.id,name:ch.name,role:ch.job,x:p.x,z:p.z,homeX:p.x,homeZ:p.z,targetX:p.x,targetZ:p.z,vx:0,vz:0,heading:hash(ch.id)%6,
        personality:'named',skin:hash(ch.id)%6,coat:col,adult:true,panic:0,phase:0,nightAnchored:true});}
  }
  function leave(id){
    const z=soma()?.zone,a=z?.actors?.find(x=>x.id==='people79-'+id);if(!a)return;
    R.leaving[id]=performance.now()/1000+CONFIG.leaveSeconds;a.nightAnchored=false;a.panic=CONFIG.leaveSeconds;
    const p=(z.portals||[]).slice().sort((u,v)=>Math.hypot(u.x-a.x,u.z-a.z)-Math.hypot(v.x-a.x,v.z-a.z))[0];
    a.people79Exit=p?{x:p.x,z:p.z}:{x:a.x>0?z.w/2-2:-z.w/2+2,z:a.z};
  }
  function syncProofs(z){
    if(!z?.interactables)return;const r=rec(),want=[];
    if(z.v52District)for(const ch of CHARS){const c=r.chars[ch.id];if(c?.stage!=='active'||c.approach!=='direct'||c.proof||ch.mission.cell!==z.v52CellId)continue;
      const p=spotFor(z,'proof-'+ch.id);if(!p)continue;want.push({id:'people79-proof-'+ch.id,type:'people79Proof',charId:ch.id,x:p.x,z:p.z,label:`${ch.mission.title} — ${ch.mission.direct}`});}
    const ids=new Set(want.map(o=>o.id));z.interactables=z.interactables.filter(o=>o.type!=='people79Proof'||ids.has(o.id));
    for(const o of want)if(!z.interactables.some(x=>x.id===o.id))z.interactables.push(o);
  }
  function proofDialogue(id){
    const ch=CHAR[id];
    show(ch.mission.title,[`${ch.mission.place}.`,`${ch.mission.direct}.`],[choice('Le faire',()=>{const x=proveDirect(rec(),id);if(!x.ok)return;
      write(logChoice(x.rec,id,'preuve'));persist();route(ch.cell,ch.name);say(`C’est fait. Retournez voir ${ch.name} (${ch.where}).`,5);},'preuve'),{label:'Plus tard'}],`${ch.name} · aide directe`,'MISSION PERSONNELLE');
  }
  function syncRoles(z){
    if(!z?.actors||!z.v52District)return;const roles=rolesIn(z.v52CellId);if(!roles.length)return;
    const have=new Set(z.actors.filter(a=>a.people79Role).map(a=>a.people79Role));
    const pool=z.actors.filter(a=>!a.name&&!a.police&&!a.characterId&&!a.dispatch&&!a.v42Routine&&!a.v22ResidentId&&!a.v24Labor&&!a.people79Role&&!a.people79Id);
    for(const role of roles){if(have.has(role.id))continue;const a=pool.shift();if(!a)break;a.people79Role=role.id;a.people79BaseRole=a.role;a.role=role.role;}
  }
  // Threat: a real shot nearby (v42LastShot) or a threat in a dialogue; roles react by group.
  function threatNow(z){
    const shot=g('v42LastShot'),now=performance.now()/1000;
    if(shot&&shot.zone===z.id&&now-shot.at<CONFIG.shotWindow&&shot.at!==R.lastShotSeen){R.lastShotSeen=shot.at;R.threat={zone:z.id,x:shot.x,z:shot.z,until:now+CONFIG.threatSeconds,shot:true};}
    return R.threat&&R.threat.zone===z.id&&R.threat.until>now?R.threat:null;
  }
  function react(z,t,dt){
    const now=performance.now()/1000;
    for(const a of z.actors){
      if(a.people79Id&&t?.shot&&!R.leaving[a.people79Id]&&Math.hypot(a.x-t.x,a.z-t.z)<CONFIG.shotRadius){write(threaten(rec(),a.people79Id,day(),true));persist();leave(a.people79Id);
        say(`${a.name} s’éloigne : coup de feu.`,3);}
      if(a.people79Id&&R.leaving[a.people79Id]){const e=a.people79Exit;a.targetX=e.x;a.targetZ=e.z;a.panic=Math.max(a.panic||0,1);
        if(now>R.leaving[a.people79Id]||Math.hypot(a.x-e.x,a.z-e.z)<1.5){z.actors=z.actors.filter(x=>x!==a);delete R.leaving[a.people79Id];}continue;}
      const role=a.people79Role&&ROLE[a.people79Role];if(!role)continue;
      const held=R.holds.get(a);
      if(t&&Math.hypot(a.x-t.x,a.z-t.z)<30){
        if(role.group==='flee'){a.panic=Math.max(a.panic||0,4);const dx=a.x-t.x,dz=a.z-t.z,d=Math.hypot(dx,dz)||1;a.targetX=clamp(a.x+dx/d*10,-z.w/2+2,z.w/2-2);a.targetZ=clamp(a.z+dz/d*10,-z.h/2+2,z.h/2-2);a.people79State='fuite';}
        else{if(!held){R.holds.set(a,{anchored:!!a.nightAnchored,goal:role.group==='shelter'?shelterFor(z,a):null});a.nightAnchored=true;a.vx=a.vz=0;}
          const h=R.holds.get(a);a.people79State=role.group==='shelter'?'abri':'sur place';
          if(h.goal&&!paused()){const dx=h.goal.x-a.x,dz=h.goal.z-a.z,d=Math.hypot(dx,dz);if(d>.3){const s=Math.min(d,2*dt),nx=a.x+dx/d*s,nz=a.z+dz/d*s;
            if(!soma()?.blockedIn?.(z.id,nx,nz,.3)){a.x=nx;a.z=nz;a.heading=Math.atan2(dx,dz);}else h.goal=null;}}}
      }else if(held){a.nightAnchored=held.anchored;R.holds.delete(a);a.people79State=null;}
      else if(a.people79State==='fuite'&&!(a.panic>0))a.people79State=null;
    }
  }
  function shelterFor(z,a){const d=(z.interactables||[]).filter(o=>o.type==='v51BuildingEntrance').sort((u,v)=>Math.hypot(u.x-a.x,u.z-a.z)-Math.hypot(v.x-a.x,v.z-a.z))[0];
    return d&&Math.hypot(d.x-a.x,d.z-a.z)<25?{x:d.x,z:d.z}:null;}

  // ---- Codex ----
  function codexPeople(){
    const r=rec(),d=day();
    const row=ch=>{const c=charOf(r,ch.id),s=SECTORS[ch.sector],stage={unmet:'non rencontré',met:'rencontré',active:`mission en cours (${APPROACHES[c.approach]})`,success:`mission accomplie (${APPROACHES[c.approach]})`,declined:'aide refusée'}[c.stage];
      return `<li><img alt="" src="${ART}${ch.portrait}.webp"><div><b>${esc(ch.id)} · ${esc(ch.name)}</b>, ${ch.age} ans · ${esc(ch.job)} · ${esc(ch.aff)}<br>
<small>${esc(ch.sector)} → cellule réelle ${esc(ch.cell)}, ${esc(ch.where)} · ${s.exact?'secteur réel':'<i>approximation</i>'}</small><br>
<small>Motivation : ${esc(ch.motivation)} · limite : ${esc(ch.limit)}</small><br>
<small>Mission « ${esc(ch.mission.title)} » : ${esc(ch.mission.place)} (${esc(ch.mission.cell)}) · médiation par ${esc(CHAR[ch.mission.mediator].name)}</small><br>
<small>Service : ${esc(ch.service.label)} — ${esc(ch.service.text)}${c.stage==='success'?' · <b>ouvert</b>':c.stage==='declined'?' · tarif public':''}</small><br>
<small><b>${esc(stage)}</b>${c.stage!=='unmet'?' · '+esc(relationLine(c)):''}${isAbsent(c,d)?' · absent aujourd’hui':''}${ch.companion?` · candidat compagnon (${esc(ch.companion)})${c.companion==='ally'?' : <b>allié</b>':c.companion==='declined'?' : décliné':''}`:''}</small></div></li>`;};
    return `<h3>Personnages · bible lot 03</h3><p>Vingt adultes originaux proposés (fiction, non canonique avant validation). Chacun est présent en personne dans une cellule réelle de son secteur ; les secteurs hors des 168 cellules sont <i>approchés</i>. Missions personnelles à trois approches, limite respectée, service branché sur un système existant après réussite.</p>
<ul class="pp-list">${CHARS.map(row).join('')}</ul>
<h4>Compagnons</h4><p>Candidats de la bible : ${COMPANION_IDS.map(id=>esc(CHAR[id].name)+' ('+esc(CHAR[id].companion)+')').join(', ')}. Rencontre, mission personnelle, puis proposition volontaire du personnage. Accepté : <b>allié de contact</b> (service gratuit, deux fois par jour) — le jeu n’a pas d’escouade libre : l’escouade v26 des tours (Nara Velvet, Idris Senn, Salomé Craie) est conservée telle quelle et ne reçoit aucun remplaçant.</p>
<h4>Contrat de dialogue</h4><p>Nœuds par personnage : ${NODE_IDS.map(esc).join(', ')} — locuteur, texte, conditions, options, conséquences, suite, sortie possible. Le nœud actif est sauvé ; chaque choix est journalisé une fois (${r.log.length} choix notés) ; les textes passent par l’historique natif des dialogues. Aucun score de persuasion ne modifie le consentement.</p>`;
  }
  function codexRoles(){
    const r=rec();
    return `<h3>PNJ · 36 rôles (catalogues)</h3><p>Les rôles sont portés par des passants anonymes de la foule native, dans la cellule réelle de leur lieu principal (même approximation que les personnages). Leur réaction dominante est traduite en comportement natif quand un coup de feu ou une menace survient : <b>fuite</b> (panique native), <b>abri</b> (entrée de bâtiment réelle la plus proche) ou <b>sur place</b>. Aucun rôle civil ne devient hostile. Identité individuelle, voix, emploi du temps et inventaire ne sont pas construits.</p>
<table class="pp-table"><tr><th>ID</th><th>Rôle</th><th>Lieu → cellule</th><th>Service</th><th>Réaction → comportement</th><th>Service branché</th></tr>${ROLES.map(x=>{const s=SECTORS[x.sector],l=x.link&&CHAR[x.link];
      return `<tr><td>${x.id}</td><td><img alt="" src="${ART}${x.portrait}.webp" onerror="this.remove()">${esc(x.role)}${r.roles.includes(x.id)?' ✓':''}</td><td>${esc(x.sector)} → ${esc(s.cell)}${s.exact?'':' (approché)'}</td><td>${esc(x.service)}</td><td>${esc(x.reaction)} → ${esc(GROUP_LABEL[x.group])}</td><td>${l?esc(l.name+' · '+l.service.label):'fiche seulement'}</td></tr>`;}).join('')}</table>`;
  }
  function registerAll(){
    const Cx=root.__SOMA_CODEX79__,BI=root.__SOMA_BIBLE79__,I=R.installed;
    if(Cx?.registerPage&&!I.codex)try{Cx.registerPage({id:'personnages',label:'Personnages',small:'P01–P20 · bible lot 03',render:codexPeople});
      Cx.registerPage({id:'pnj',label:'PNJ',small:'36 rôles',render:codexRoles});I.codex=true;}catch(e){err(e);}
    if(BI?.addCanonSection&&!I.canon)try{BI.addCanonSection(canonSection());I.canon=true;}catch(e){err(e);}
  }
  function installGlobal(name,make){
    const base=g(name);if(typeof base!=='function'||base.__people79)return base?.__people79===true;
    const w=make(base);w.__people79=true;root.__people79wrap=w;try{(0,eval)(`${name}=globalThis.__people79wrap`);}finally{delete root.__people79wrap;}
    return g(name)===w;
  }
  function install(){
    const I=R.installed;
    I.npc=installGlobal('npcDialogue',base=>function(n,...rest){
      try{if(n?.people79Id){talk(n.people79Id);return true;}if(n?.people79Role&&roleDialogue(n))return true;}catch(e){err(e);return true;}
      return base.call(this,n,...rest);});
    I.object=installGlobal('objectDialogue',base=>function(o,...rest){
      try{if(o?.type==='people79Proof'){proofDialogue(o.charId);return;}}catch(e){err(e);return;}
      return base.call(this,o,...rest);});
  }
  function resetTransient(){
    R.leaving={};R.holds.clear();R.threat=null;R.spots={};
    for(const z of Object.values(soma()?.world?.zones||{}))if(z?.actors)z.actors=z.actors.filter(a=>!a.people79Id);
  }
  function tick(dt){
    const s=S();if(!s)return;
    if(R.stateRef!==s){if(R.stateRef)resetTransient();R.stateRef=s;}
    install();registerAll();
    const z=soma()?.zone;if(!z?.static)return;
    const c=cell();
    if(c!==R.lastCell){R.lastCell=c;const here=charsIn(c).filter(ch=>!isAbsent(charOf(rec(),ch.id),day()));if(here.length)say(`Ici : ${here.map(ch=>`${ch.name} (${ch.job})`).join(', ')}`,4);}
    const now=performance.now();if(!(R.recheck>now)){R.recheck=now+2000;if(R.recheckZone===z.id)recheckSpots(z);R.recheckZone=z.id;}
    syncActors(z);syncProofs(z);syncRoles(z);
    if(paused())return;
    react(z,threatNow(z),dt);
    if(document.getElementById('dialogueTitle')?.offsetParent===null)document.getElementById('v79-people-card')?.remove();
  }
  const CSS=`#v79-people-card{display:flex;gap:12px;align-items:center;margin:6px 0 10px;padding:8px;border-left:3px solid #ffc17b;background:#160e06cc}
#v79-people-card img{width:84px;height:84px;object-fit:cover;border:1px solid #ffc17b}#v79-people-card .rel{color:#ffc17b}
#v79-codex .pp-list{list-style:none;padding-left:0}#v79-codex .pp-list li{display:flex;gap:10px;align-items:flex-start;margin-bottom:8px}
#v79-codex .pp-list img{width:64px;height:64px;object-fit:cover;flex:none}
#v79-codex .pp-table{border-collapse:collapse;font-size:12px}#v79-codex .pp-table img{width:36px;height:36px;object-fit:cover;vertical-align:middle;margin-right:6px}#v79-codex .pp-table td,#v79-codex .pp-table th{border:1px solid #2a4a52;padding:2px 6px}`;
  function setup(){
    if(!soma()?.state||!document.body){setTimeout(setup,150);return;}
    const style=document.createElement('style');style.id='soma-v79-people-style';style.textContent=CSS;document.head.appendChild(style);
    let last=performance.now();
    setInterval(()=>{const now=performance.now(),dt=Math.min(.5,(now-last)/1000);last=now;try{tick(dt);}catch(e){err(e);}},100);
  }
  const API={version:VERSION,FLAG,CONFIG,SECTORS,CHARS,ROLES,APPROACHES,COMPANION_IDS,HISTORICAL_COMPANIONS,REACTION_GROUP,NODE_IDS,
    fresh,normalize,meet,approachRefusal,choose,crossLimit,threaten,decline,reconsider,proveDirect,intercede,mediationsFor,conclude,
    companionOffer,answerCompanion,servicePlan,useService,logChoice,isAbsent,vehicleServiceCost,charsIn,rolesIn,dialogueNodes,relationLine,canonSection,
    record:()=>rec(),setPresence:fn=>{HOOKS.presence=typeof fn==='function'?fn:null;return true;},
    addChoices:fn=>{if(typeof fn!=='function')return false;if(!HOOKS.choices.includes(fn))HOOKS.choices.push(fn);return true;},card:id=>CHAR[id]?cardFor(CHAR[id]):null,talk,mission,pick,limit,service,proposal,threat,proof:proofDialogue,applyService,
    actors:()=>(soma()?.zone?.actors||[]).filter(a=>a.people79Id||a.people79Role).map(a=>({id:a.id,char:a.people79Id||null,role:a.people79Role||null,name:a.name,label:a.role,x:a.x,z:a.z,
      anchored:!!a.nightAnchored,panic:a.panic||0,state:a.people79State||null})),
    proofs:()=>(soma()?.zone?.interactables||[]).filter(o=>o.type==='people79Proof').map(o=>({id:o.id,charId:o.charId,x:o.x,z:o.z,label:o.label})),
    simulateThreat:(x,z)=>{const zn=soma()?.zone;if(!zn)return false;R.threat={zone:zn.id,x,z,until:performance.now()/1000+CONFIG.threatSeconds,shot:false};return true;},
    snapshot:()=>({owner:'soma-v79-people',version:VERSION,newPersistenceDomain:false,recordOwner:`state.flags["${FLAG}"]`,
      companionsUntouched:HISTORICAL_COMPANIONS.every(k=>!!g('V26_DATA')?.companions?.[k])&&Object.keys(g('V26_DATA')?.companions||{}).length===3,
      installed:{...R.installed},cell:cell(),unplaced:[...R.unplaced],record:rec(),errors:R.errors.slice()})};
  if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
  root.__SOMA_PEOPLE79__=API;
  setup();
})(typeof window!=='undefined'?window:globalThis);
