/* SOMA v79 hikari: le Passage Hikari (光小路) au Cours Julien / Notre-Dame-du-Mont.
 * Canon : bibles partagées KŌSA/Hikari (lots 08–11) et contrat d'intégration moderne (lot 13),
 * branche docs/shared-universe-bible ; synthèse dans docs/BIBLE_JEU.md §11. La bible place le
 * quartier à Joliette/Vieux-Port : l'auteur du jeu l'a déplacé au Cours Julien (écart documenté).
 * Overlay fictionnel 2197 sur quatre cellules réelles : bandeau, écran de chargement, panneaux
 * bilingues (billboards owner), 8 lieux recouvrant un bâtiment réel et 16 enseignes posées sur
 * des bâtiments réels (landmarks owner : identité OSM, emprise, sol IGN et collision inchangés).
 * Propriétaires réutilisés : réputation KŌSA dans __SOMA_FACTIONS79__ (state.flags
 * ["factions79.reputation"].kosa) ; quêtes = contrats v20 (state.contracts, contractReceipts :
 * paiement unique) ; crédits state.credits ; repos state.tension ; cyberdeck v42 (débit d'énergie).
 * Un seul enregistrement générique state.flags["hikari79"] (choix de quête, cafés, collections,
 * événements, récompenses de bornes) sauvé par le sérialiseur natif. Aucune clé de stockage, aucun
 * domaine de sauvegarde. Bornes : API __SOMA_ARCADE79__ (agent arcade), facultative.
 * Parties pures exportées pour les tests Node. */
(function(root){
  'use strict';
  const VERSION='0.79.0';
  const ART='art/illustrations/';
  const FLAG='hikari79';
  const JP='光小路';
  const NAME='Passage Hikari';
  // Real cells (catalog V52-MC): Cours Julien / Rue d'Aubagne, Cours Julien / Trois Frères Barthélémy,
  // Place Notre-Dame du Mont, Rue Crudère / Rue Saint-Michel. All are game district « station ».
  const CELLS=Object.freeze(['V52-MC-55','V52-MC-E02-S03','V52-MC-E03-S03','V52-MC-E03-S02']);
  const zoneOf=cell=>'geo:'+cell;
  const CONFIG=Object.freeze({restTension:6,restPerDay:3,photoRefuseEvery:3,teaMemory:8,teaTension:8,
    repairArmor:.4,repairMin:10,quest3Gate:3,dupesForSwap:2,maxCount:99});

  /* ---------------- KŌSA and its six branches (lot 08) ---------------- */
  const KOSA=Object.freeze({key:'kosa',faction:'KŌSA',full:'KŌSA — Carrefour des deux rives',jp:'交叉',accent:'#7fd6ff',
    logo:'logo-kosa',poster:'affiche-kosa',contact:'Camille Ishikawa',role:'médiatrice du Cercle des Veilleurs',portrait:'portrait-camille-ishikawa',
    lore:'Réseau de coopératives franco-japonaises, d’artisans, de développeurs, de commerçants, de familles et d’associations culturelles, né d’échanges portuaires, de migrations et de partenariats technologiques entre Marseille et le Japon au XXIIe siècle. Ce n’est ni une enclave ni une organisation criminelle : on y adhère quelle que soit son origine, et les habitants n’y partagent ni les mêmes opinions ni la même faction. Valeurs débattues : autonomie créative, archives culturelles, accès à la technologie, droit à l’apparence. Tensions internes : licences de personnages virtuels, commercialisation de la tradition, surveillance des salles, accès aux ateliers.'});
  const BRANCHES=Object.freeze([
    {key:'atelier-kintsugi',name:'Atelier Kintsugi',jp:'金継ぎ',accent:'#e7b84a',fn:'réparation et artisanat augmenté',
     relation:{district:'forge',label:'proche des Chirurgiens de Craie',delta:1},contact:'Les artisans de l’atelier',portrait:'logo-atelier-kintsugi'},
    {key:'collectif-minuit',name:'Collectif Minuit',jp:'ミッドナイト',accent:'#c98bff',fn:'modes alternatives et défilés',
     relation:{district:'velours',label:'proche du Réseau Velours',delta:1},contact:'Aiko Laurent',portrait:'portrait-aiko-laurent'},
    {key:'circuit-16',name:'Circuit 16',jp:'サーキット16',accent:'#ff5fa2',fn:'arcades et préservation vidéoludique',
     relation:{district:'port',label:'proche de Phocée Libre',delta:1},contact:'Ren Sato',portrait:'portrait-ren-sato'},
    {key:'maison-des-saisons',name:'Maison des Saisons',jp:'四季の家',accent:'#9fd88a',fn:'arts traditionnels et transmission',
     relation:{district:null,label:'indépendance revendiquée',delta:0},contact:'Kenji Vidal',portrait:'portrait-kenji-vidal'},
    {key:'studio-hikari',name:'Studio Hikari',jp:'光スタジオ',accent:'#ffd36b',fn:'cosplay, avatars et fabrication',
     relation:{district:null,label:'coopération commerciale : ses prix suivent votre réputation KŌSA',delta:0},contact:'Yuna Mori',portrait:'portrait-yuna-mori'},
    {key:'cercle-des-veilleurs',name:'Cercle des Veilleurs',jp:'見守る輪',accent:'#59d9d2',fn:'sécurité communautaire et médiation',
     relation:{district:'corniche',label:'relation variable avec le Directoire Euromed (selon vos choix)',delta:0,variable:true},contact:'Camille Ishikawa',portrait:'portrait-camille-ishikawa'}
  ].map(b=>Object.freeze({...b,logo:'logo-'+b.key,relation:Object.freeze(b.relation)})));
  const BRANCH=Object.freeze(Object.fromEntries(BRANCHES.map(b=>[b.key,b])));

  /* ---------------- 16 places H01–H16 (lot 08) ----------------
   * kind 'landmark': the real building's render is replaced by a fictional volume on the same
   * footprint; kind 'sign': a bilingual sign on a real building that stays displayed.
   * target: OSM building of the cell's pack (unnamed in OSM: realName says so). */
  const OSM_NONAME=(street)=>`Bâtiment, secteur ${street} (OSM sans nom)`;
  const PLACES=Object.freeze([
    {id:'circuit-16',code:'H01',name:'Circuit 16 Grand Hall',jp:'サーキット16',kind:'landmark',branch:'circuit-16',style:'hall',art:'pub-circuit-16',
     target:'osm/way/69140881',cell:'V52-MC-E02-S03',street:'Cours Julien',gameplay:'arcade multijeux',
     floors:'Rez-de-chaussée rythme · 1er étage danse et performance · 2e étage instruments et gestes · 3e étage tir sur rails et simulation · étage capture (pinces, capsules) · étage cartes · espace rétro et compétition',
     lore:'Une ancienne halle de calcaire coiffée d’écrans : cinq étages de bornes originales où les jeux japonais et marseillais alternent sur chaque palier, rangés par genre et non par nationalité. Ren Sato y restaure les bornes que personne ne fabrique plus.'},
    {id:'pixel-de-sel',code:'H02',name:'Salle Pixel de Sel',jp:'ピクセル・ド・セル',kind:'sign',branch:'circuit-16',art:'pub-pixel-de-sel',
     target:'osm/way/69136943',cell:'V52-MC-E02-S03',street:'Cours Julien',gameplay:'rétrogaming et restauration',
     lore:'Une salle basse aux murs de sel cristallisé où l’on rejoue des consoles fictives restaurées. Au fond, Pixel Brew sert le café entre deux bornes de table.'},
    {id:'dome-versus',code:'H03',name:'Dôme Versus',jp:'ドーム・バーサス',kind:'landmark',branch:'circuit-16',style:'tower',art:'pub-dome-versus',
     target:'osm/way/69132509',cell:'V52-MC-E02-S03',street:'Cours Julien',gameplay:'tournois de combat virtuel',
     lore:'Le dôme des tournois contre l’IA : règles affichées en grand, arbitres en veste lumineuse, aucun pari. Haru Nakamura y tient les feuilles de match comme d’autres tiennent des registres.'},
    {id:'atelier-hikari',code:'H04',name:'Atelier Hikari',jp:'光アトリエ',kind:'sign',branch:'studio-hikari',art:'pub-atelier-hikari',
     target:'osm/way/645469613',cell:'V52-MC-55',street:'Cours Julien',gameplay:'cosplay et fabrication',
     lore:'Établis, imprimantes et mannequins : on y choisit un personnage original du monde, on obtient son patron, on fabrique les pièces et on teste le mouvement. Les accessoires de cosplay ne sont pas des armes.'},
    {id:'marche-des-cartouches',code:'H05',name:'Marché des Cartouches',jp:'カートリッジ市場',kind:'sign',branch:'circuit-16',art:'pub-marche-des-cartouches',
     target:'osm/way/69122549',cell:'V52-MC-E02-S03',street:'Cours Julien',gameplay:'jeux, pièces et collection',
     lore:'Des étals de cartouches fictives, de pièces détachées, de mangas et de BD originaux, de figurines mecha et de santons. Les prix sont affichés ; on y échange plus qu’on n’y vend.'},
    {id:'galerie-minuit',code:'H06',name:'Galerie Minuit',jp:'ギャラリー・ミッドナイト',kind:'landmark',branch:'collectif-minuit',style:'civic',art:'pub-galerie-minuit',
     target:'osm/way/69122359',cell:'V52-MC-55',street:'Cours Julien',gameplay:'Gothic Lolita et mode alternative',
     lore:'Gothic Lolita, goth romantique, Ouji et couture cyber exposés côte à côte. La galerie du Collectif Minuit défend les patrons libres : une robe se copie, un savoir-faire se transmet. Au sous-sol, le café Minuit Noir.'},
    {id:'rue-des-createurs',code:'H07',name:'Rue des Créateurs',jp:'クリエイター通り',kind:'sign',branch:'studio-hikari',art:'pub-rue-des-createurs',
     target:'osm/way/69131352',cell:'V52-MC-55',street:'Cours Julien',gameplay:'boutiques streetwear',
     lore:'Une enseigne fictive pour une rangée de boutiques : streetwear Massilia, techwear Mistral, membranes anti-mistral et sneakers adaptées aux escaliers du Cours Julien. La rue elle-même reste la rue réelle.'},
    {id:'maison-des-saisons',code:'H08',name:'Maison des Saisons',jp:'四季の家',kind:'landmark',branch:'maison-des-saisons',style:'civic',art:'pub-maison-des-saisons',
     target:'osm/way/69126962',cell:'V52-MC-E03-S03',street:'Notre-Dame-du-Mont',gameplay:'textile, thé, arts et ateliers',
     lore:'Textile, thé, ateliers provençaux et japonais sous le même toit. Kenji Vidal y transmet la coupe des haori adaptés au mistral. Le salon de thé est un espace vivant, pas un décor.'},
    {id:'jardin-des-lanternes',code:'H09',name:'Jardin des Lanternes',jp:'灯籠の庭',kind:'landmark',branch:'cercle-des-veilleurs',style:'hall',art:'pub-jardin-des-lanternes',
     target:'osm/way/69142642',cell:'V52-MC-E03-S02',street:'Rue Saint-Michel',gameplay:'repos et événements',
     lore:'Un jardin suspendu sur les toits, lanternes et oliviers en bacs : on s’y repose, on y tient le Festival des Deux Rives et le bal populaire. Le Cercle des Veilleurs y reçoit ceux qui ont un différend à régler.'},
    {id:'cafe-des-inventeurs',code:'H10',name:'Café des Inventeurs',jp:'発明家カフェ',kind:'sign',branch:'studio-hikari',art:'pub-cafe-des-inventeurs',
     target:'osm/way/69140401',cell:'V52-MC-E03-S03',street:'Notre-Dame-du-Mont',gameplay:'rencontres geek et prototypes',
     lore:'Rencontres geek, prototypes et jeux de table. Mei Tanaka y garde une étagère de cartouches qu’aucun éditeur ne réclame plus.',cafe:'cafe-des-inventeurs'},
    {id:'bibliotheque-des-mondes',code:'H11',name:'Bibliothèque des Mondes',jp:'世界の図書館',kind:'sign',branch:'maison-des-saisons',art:'pub-bibliotheque-des-mondes',
     target:'osm/way/69124004',cell:'V52-MC-E03-S03',street:'Notre-Dame-du-Mont',gameplay:'mangas fictifs, archives et jeux',
     lore:'Mangas et BD fictifs, archives de patrons, registres datés et jeux préservés. Ici, une preuve d’antériorité vaut mieux qu’un procès.'},
    {id:'studio-avatar',code:'H12',name:'Studio Avatar',jp:'アバター・スタジオ',kind:'landmark',branch:'studio-hikari',style:'tower',art:'pub-studio-avatar',
     target:'osm/way/69141701',cell:'V52-MC-E02-S03',street:'Cours Julien',gameplay:'capture de mouvement et identité numérique',
     lore:'Capture de mouvement et identité numérique. Noa Fujimoto y a enregistré son avatar de scène ; un contrat de licence l’en a dépossédée. Le Café Cosplay occupe l’entresol.'},
    {id:'hall-mecha',code:'H13',name:'Hall Mecha',jp:'メカ・ホール',kind:'sign',branch:'atelier-kintsugi',art:'pub-hall-mecha',
     target:'osm/relation/1069882',cell:'V52-MC-E03-S02',street:'Rue Crudère',gameplay:'robotique amateur et expositions',
     lore:'Robotique amateur, maquettes et mechas d’exposition. Le Café Mecha y assemble des miniatures et des santons motorisés.'},
    {id:'scene-frequence',code:'H14',name:'Scène Fréquence',jp:'ステージ・フリクエンシー',kind:'sign',branch:'collectif-minuit',art:'pub-scene-frequence',
     target:'osm/way/68991091',cell:'V52-MC-E03-S02',street:'Rue Crudère',gameplay:'musique originale et performances',
     lore:'Programmation croisée : hip-hop marseillais, électro, musette réinventée et J-core, tous originaux. Pas de reprise sans droits.'},
    {id:'clinique-kintsugi',code:'H15',name:'Clinique Kintsugi',jp:'金継ぎクリニック',kind:'landmark',branch:'atelier-kintsugi',style:'clinic',art:'pub-clinique-kintsugi',
     target:'osm/way/69132904',cell:'V52-MC-E03-S03',street:'Notre-Dame-du-Mont',gameplay:'prothèses personnalisées',
     lore:'Des prothèses réparées à la façon du kintsugi : la fêlure se voit, dorée, et l’on en est fier. Au fond, l’Atelier Savon & Kintsugi restaure aussi les miniatures et les objets de famille.'},
    {id:'gare-hikari',code:'H16',name:'Gare Hikari',jp:'光駅',kind:'landmark',branch:'cercle-des-veilleurs',style:'warehouse',art:'pub-gare-hikari',
     target:'osm/way/69126679',cell:'V52-MC-E03-S02',street:'Rue Crudère',gameplay:'transport et livraison',
     lore:'La gare fictive du tram suspendu et des livraisons du quartier. On y attend les exposants des festivals ; la Boulangerie Photon y cuit des navettes à l’aube.'}
  ].map(p=>Object.freeze({...p,realName:OSM_NONAME(p.street)})));

  /* ---------------- 16 cafés (CF01–16 + MF01–12, dédoublonnés) ----------------
   * host: room of a place (no sign of its own); otherwise own sign on a real building. */
  const MENU=(...rows)=>Object.freeze(rows.map(([name,price,veg])=>Object.freeze({name,price,veg:!!veg})));
  const CAFES=Object.freeze([
    {id:'maison-dentelle',codes:['CF01','CF02','MF02'],name:'Maison Dentelle',jp:'メゾン・ダンテル',theme:'maid café Gothic Lolita et dentelle phocéenne',
     sign:{target:'osm/way/69129009',cell:'V52-MC-55',street:'Cours Julien'},art:'pub-maison-dentelle',branch:'collectif-minuit',
     staff:[['Lucie','serveuse, uniforme Gothic Lolita'],['Sacha','serveur, uniforme non genré à fibres lumineuses']],
     menu:MENU(['Thé noir à la fleur d’oranger',7,1],['Mille-feuille matcha',9,1],['Omurice décoré',12]),
     activity:'Défilé de pâtisseries : le service présente le dessert du jour et sa dentelle de sucre.',
     note:'Maid café non sexualisé : employés adultes sous contrat volontaire, droit de refuser une photo ou une interaction, aucune relation achetable. La « salle lumineuse » reprend le concept Hikari Maid (CF02).'},
    {id:'salon-ouji',codes:['CF03'],name:'Salon Ouji',jp:'王子サロン',theme:'butler café aristocratique',
     sign:{target:'osm/way/69142365',cell:'V52-MC-55',street:'Cours Julien'},art:'pub-salon-ouji',branch:'collectif-minuit',
     staff:[['Maël','majordome, gilet Ouji brodé'],['Inès','majordome, version Ouji phocéen']],
     menu:MENU(['Thé fumé et sablés',8,1],['Énigme du jour et chocolat',6,1],['Curry de la maison',13]),
     activity:'Énigme de salon : le majordome pose une énigme ; la réponse est sur la nappe.',
     note:'Butler café : conversation et énigmes, sans service intime ni relation achetable.'},
    {id:'cafe-bd-manga',codes:['MF07','CF10','LO11'],name:'Café BD & Manga',jp:'BD＆マンガ喫茶',theme:'bande dessinée franco-belge et manga originaux',
     sign:{target:'osm/way/69127064',cell:'V52-MC-E02-S03',street:'Cours Julien'},art:'pub-cafe-bd-manga',branch:'maison-des-saisons',
     staff:[['Jo','libraire'],['Aya','libraire de nuit']],
     menu:MENU(['Café allongé',4,1],['Onigiri au thon de la Criée',6],['Box de repos (une heure)',10,1]),
     activity:'Lecture : un tome de « Docks en Syncope », récit original, et un atelier de dessin au comptoir.',
     note:'Reprend aussi Manga Nook (CF10) et Manga Lounge (LO11).'},
    {id:'cyber-noodle',codes:['CF11'],name:'Cyber Noodle',jp:'サイバー・ヌードル',theme:'ramen futuriste',
     sign:{target:'osm/way/69124540',cell:'V52-MC-E02-S03',street:'Cours Julien'},art:'pub-cyber-noodle',branch:'studio-hikari',
     staff:[['Tomo','cuisinier'],['Rania','cuisinière du soir']],
     menu:MENU(['Ramen au pistou',11,1],['Ramen bouillabaisse',13],['Gyoza aux panisses',7,1]),
     activity:'Cuisine simplifiée : composer son bol (bouillon, garniture, herbes) devant le comptoir.',
     note:'Recette fictive, aucune recette réelle obligatoire.'},
    {id:'cafe-des-deux-rives',codes:['MF01','CF12','MF06','MF11'],name:'Café des Deux Rives',jp:'二つの岸カフェ',theme:'bistrot franco-japonais',
     sign:{target:'osm/way/69137826',cell:'V52-MC-E03-S03',street:'Notre-Dame-du-Mont'},art:'pub-cafe-des-deux-rives',branch:'maison-des-saisons',
     staff:[['Mireille','patronne'],['Kaito','serveur']],
     menu:MENU(['Thé, café ou citronnade',4,1],['Bouillabaisse et riz',15],['Panisses et tapenade',8,1],['Boisson du soir sans alcool',5,1]),
     activity:'Baby-foot holo au fond de la salle, et les matchs virtuels du Café des Supporters.',
     note:'Reprend le menu de la Darse Izakaya (CF12, boissons fictives et sans alcool), du Comptoir du Vieux-Port (MF06) et le Café des Supporters (MF11).'},
    {id:'neko-hologram',codes:['CF06','CF07'],name:'Neko Hologram',jp:'ネコ・ホログラム',theme:'chats virtuels et desserts pastel',
     sign:{target:'osm/way/69133268',cell:'V52-MC-E03-S03',street:'Notre-Dame-du-Mont'},art:'pub-neko-hologram',branch:'studio-hikari',
     staff:[['Nour','soigneuse d’hologrammes'],['Léo','pâtissier']],
     menu:MENU(['Lait au miel',5,1],['Gâteau pastel à décorer',8,1],['Mochi à la figue',6,1]),
     activity:'Les chats sont des hologrammes : on les appelle, ils viennent ou non. Décoration de pâtisserie fictive (Café Kawaii, CF07).',
     note:'Animaux holographiques par défaut : aucun animal réel.'},
    {id:'guinguette-holographique',codes:['MF10','CF15'],name:'Guinguette Holographique',jp:'ホロ・ガンゲット',theme:'bal, danse et scène virtuelle',
     sign:{target:'osm/way/69128158',cell:'V52-MC-E03-S02',street:'Rue Crudère'},art:'pub-guinguette-holographique',branch:'collectif-minuit',
     staff:[['Zoé','régisseuse'],['Hugo','barman (sans alcool possible)']],
     menu:MENU(['Citronnade au basilic',5,1],['Chichi frégi',6,1],['Assiette du bal',12]),
     activity:'Bal sur tapis lumineux et spectacles virtuels de l’Idol Stage Café (CF15).',
     note:'Musique originale ; performances d’adultes volontaires.'},
    {id:'bar-des-boulistes',codes:['MF03'],name:'Bar des Boulistes 2197',jp:'ブーリスト・バー',theme:'café sportif futuriste',
     sign:{target:'osm/way/69134582',cell:'V52-MC-E03-S02',street:'Rue Crudère'},art:'pub-bar-des-boulistes',branch:'circuit-16',
     staff:[['Dédé','patron'],['Sora','arbitre de pétanque virtuelle']],
     menu:MENU(['Pastis sans alcool',4,1],['Pan bagnat',9],['Fougasse aux olives',6,1]),
     activity:'Pétanque virtuelle : simulation sportive, sans pari.',arcade:['MA07','MA08'],
     note:'Simulation sportive, jamais un pari.'},
    {id:'cafe-des-inventeurs',codes:['CF14'],name:'Café des Inventeurs',jp:'発明家カフェ',theme:'nerd et geek, prototypes et jeux de table',
     host:'cafe-des-inventeurs',art:'pub-cafe-des-inventeurs',branch:'studio-hikari',
     staff:[['Mei Tanaka','développeuse, habituée'],['Bastien','barista']],
     menu:MENU(['Café filtre',4,1],['Cookie au sésame',4,1],['Plateau de jeux de table (une heure)',8,1]),
     activity:'Jeux de table de la Table Nova (LO03) et démonstration de prototypes.',
     note:'Même lieu que H10 : l’Atelier des Inventeurs (CF14) est le Café des Inventeurs.'},
    {id:'salon-des-saisons',codes:['CF09','CF16','MF05'],name:'Salon de thé des Saisons',jp:'四季の茶房',theme:'salon de thé japonais et provençal',
     host:'maison-des-saisons',art:'pub-maison-des-saisons',branch:'maison-des-saisons',
     staff:[['Kenji Vidal','artisan, maître de thé ce jour-là'],['Odette','maîtresse de thé']],
     menu:MENU(['Matcha cérémoniel',9,1],['Navette & matcha',6,1],['Thé de garrigue',6,1]),
     activity:'Atelier culturel et dégustation fictive ; l’espace d’écoute du Sanctuaire du Thé (CF16).',
     note:'Reprend le Sanctuaire du Thé (CF16) et le Salon Navette & Matcha (MF05).'},
    {id:'cafe-mecha',codes:['CF04','MF12'],name:'Café Mecha',jp:'メカ・カフェ',theme:'robots, maquettes et santons motorisés',
     host:'hall-mecha',art:'pub-hall-mecha',branch:'atelier-kintsugi',
     staff:[['R-07','robot de service (réparé)'],['Inaya','maquettiste']],
     menu:MENU(['Soda aux agrumes',4,1],['Croque-mecha',8],['Gaufre boulonnée',6,1]),
     activity:'Assembler une miniature, regarder la démonstration ; la Maison du Santon Mecha (MF12) peint les santons robots.',
     note:'Reprend la Maison du Santon Mecha (MF12).'},
    {id:'pixel-brew',codes:['CF05','MF08'],name:'Pixel Brew',jp:'ピクセル・ブリュー',theme:'rétrogaming et flipper',
     host:'pixel-de-sel',art:'pub-pixel-de-sel',branch:'circuit-16',
     staff:[['Gaby','barista'],['Kiyo','réparateur de flippers']],
     menu:MENU(['Expresso',3,1],['Chocolat « 8 bits »',5,1],['Panini',7]),
     activity:'Bornes de table et flipper de la Joliette (MF08).',arcade:['MA24'],
     note:'Reprend le Flipper de la Joliette (MF08).'},
    {id:'minuit-noir',codes:['CF08'],name:'Minuit Noir',jp:'ミッドナイト・ノワール',theme:'goth et Visual Kei',
     host:'galerie-minuit',art:'pub-galerie-minuit',branch:'collectif-minuit',
     staff:[['Noa Fujimoto','artiste, programme les soirées'],['Ilan','barman']],
     menu:MENU(['Thé noir au cassis',6,1],['Tarte à la mûre',7,1],['Soupe au pistou',9,1]),
     activity:'Musique originale et rencontres au sous-sol de la Galerie Minuit.',
     note:'Musique originale uniquement.'},
    {id:'cafe-cosplay',codes:['CF13'],name:'Café Cosplay',jp:'コスプレ・カフェ',theme:'univers originaux tournants',
     host:'studio-avatar',art:'pub-studio-avatar',branch:'studio-hikari',
     staff:[['Yuna Mori','ingénieure et cosplayeuse'],['Elio','serveur costumé']],
     menu:MENU(['Boisson du personnage du mois',6,1],['Bento des héros',11],['Cookie mascotte',4,1]),
     activity:'Concours amical jugé sur la fabrication et la créativité, jamais sur le corps ; photos avec accord.',
     note:'Personnages originaux du monde ; aucune licence réelle.'},
    {id:'boulangerie-photon',codes:['MF04'],name:'Boulangerie Photon',jp:'フォトン・ベーカリー',theme:'boulangerie automatisée artisanale',
     host:'gare-hikari',art:'pub-gare-hikari',branch:'atelier-kintsugi',
     staff:[['Marius','boulanger'],['Hana','boulangère']],
     menu:MENU(['Navettes à la fleur d’oranger',4,1],['Fougasse',5,1],['Melon-pan au citron',4,1]),
     activity:'Décoration de navettes et commandes pour les voyageurs du tram.',
     note:'Stand de la Gare Hikari.'},
    {id:'atelier-savon-kintsugi',codes:['MF09'],name:'Atelier Savon & Kintsugi',jp:'石鹸と金継ぎ',theme:'artisanat : savon, restauration et collection',
     host:'clinique-kintsugi',art:'pub-clinique-kintsugi',branch:'atelier-kintsugi',
     staff:[['Fanny','savonnière'],['Jun','restaurateur']],
     menu:MENU(['Infusion de verveine',4,1],['Calisson',3,1],['Atelier savon (une heure)',8,1]),
     activity:'Restaurer une miniature ébréchée à l’or, ou couler un savon.',
     note:'Salle de la Clinique Kintsugi.'}
  ].map(c=>Object.freeze({...c})));
  const CAFE=Object.freeze(Object.fromEntries(CAFES.map(c=>[c.id,c])));
  const PLACE_BY_ID=Object.freeze(Object.fromEntries(PLACES.map(p=>[p.id,p])));
  // Places that show a sign: the 16 H places plus the 8 cafés with their own sign.
  const SIGNS=Object.freeze([...PLACES.map(p=>({...p,cafe:p.cafe||null})),
    ...CAFES.filter(c=>c.sign).map(c=>({id:c.id,code:c.codes.join(' · '),name:c.name,jp:c.jp,kind:'sign',branch:c.branch,art:c.art,
      target:c.sign.target,cell:c.sign.cell,street:c.sign.street,gameplay:c.theme,realName:OSM_NONAME(c.sign.street),cafe:c.id,
      lore:`${c.name} — ${c.theme}. ${c.activity}`}))].map(Object.freeze));
  const SIGN_BY_ID=Object.freeze(Object.fromEntries(SIGNS.map(s=>[s.id,s])));
  function placeOfCafe(id){const c=CAFE[id];return c?(c.host||c.id):null;}
  function roomsOf(placeId){return CAFES.filter(c=>c.host===placeId||(!c.host&&c.id===placeId)).map(c=>c.id);}

  /* ---------------- 8 adult NPCs (lot 08) ---------------- */
  const NPCS=Object.freeze([
    {id:'aiko-laurent',name:'Aiko Laurent',age:32,role:'couturière Gothic Lolita',branch:'collectif-minuit',place:'galerie-minuit',arc:'défendre les patrons libres',
     lines:['« Une robe, ça se copie. Un patron libre, c’est autre chose : c’est une main tendue. Studio ou pas, personne ne m’enfermera la mienne sous licence. »',
       '« Le registre a parlé. On n’a pas gagné contre quelqu’un : on a gagné le droit de continuer à prêter nos patrons. »',
       '« Mes patrons circulent. Les jeunes du quartier les coupent mal, et c’est très bien comme ça. »']},
    {id:'ren-sato',name:'Ren Sato',age:38,role:'réparateur de bornes',branch:'circuit-16',place:'circuit-16',arc:'sauver les bornes historiques',
     lines:['« Une borne qu’on ne répare plus, c’est un jeu qu’on oublie. J’en ai trois au sous-sol qui attendent des pièces que personne ne fabrique. »',
       '« Elle tourne. Écoute ce ventilateur : il a quarante ans de plus que toi. »',
       '« Les bornes tournent, et la pince dit enfin la vérité. Le reste, c’est de l’entretien. »']},
    {id:'yuna-mori',name:'Yuna Mori',age:29,role:'cosplayeuse et ingénieure',branch:'studio-hikari',place:'atelier-hikari',arc:'créer un costume accessible',
     lines:['« Mon bras, je l’ai dessiné moi-même. Je veux un costume que n’importe qui peut porter, prothèse, fauteuil ou pas. »',
       '« Le robot répond. Le costume suit. Il reste à monter sur scène. »',
       '« Le patron du costume est libre. Trois personnes l’ont déjà adapté à leur fauteuil. »']},
    {id:'kenji-vidal',name:'Kenji Vidal',age:45,role:'artisan textile',branch:'maison-des-saisons',place:'maison-des-saisons',arc:'transmettre un savoir-faire',
     lines:['« Le mistral arrache tout ce qui est mal cousu. Un haori, ça s’apprend en trois saisons ; je n’en ai plus que deux à donner. »',
       '« Tu tiens l’aiguille comme ma grand-mère de Toulon. C’est un compliment. »',
       '« Le jardin, la terrasse, le menu : ce quartier se transmet aussi par ce qu’on partage. »']},
    {id:'mei-tanaka',name:'Mei Tanaka',age:34,role:'développeuse',branch:'circuit-16',place:'cafe-des-inventeurs',arc:'préserver un jeu abandonné',
     lines:['« « Pixel Darse » n’a plus d’éditeur, plus de serveur, plus de licence. Il lui reste moi et une cartouche quelque part au Marché. »',
       '« Le code est à l’abri. Un jeu qu’on peut encore lancer, c’est un jeu vivant. »',
       '« Archives, prototypes, santons : je garde tout. Quelqu’un doit bien s’en souvenir. »']},
    {id:'haru-nakamura',name:'Haru Nakamura',age:31,role:'organisateur de tournois',branch:'circuit-16',place:'dome-versus',arc:'garantir des règles équitables',
     lines:['« Ici, on joue contre l’IA et les uns avec les autres. Pas de paris, pas de mises : un règlement affiché, et le même pour tout le monde. »',
       '« La Coupe s’est jouée proprement. C’est tout ce que je demande. »',
       '« Cartes, bornes, pétanque : les règles sont publiques. La Nuit des bornes peut commencer. »']},
    {id:'camille-ishikawa',name:'Camille Ishikawa',age:36,role:'médiatrice',branch:'cercle-des-veilleurs',place:'jardin-des-lanternes',arc:'résoudre le conflit des licences',
     lines:['« Le Cercle ne porte pas d’armes. Il écoute, il note, il réunit. Et quand le Directoire veut filmer une convention, il demande pourquoi. »',
       '« Les caméras ont des zones blanches, maintenant. Ce n’est pas rien. »',
       '« Deux rives, une voix : pas la même voix pour tous, mais une table où chacun parle. »']},
    {id:'noa-fujimoto',name:'Noa Fujimoto',age:28,role:'artiste Visual Kei',branch:'collectif-minuit',place:'studio-avatar',arc:'reprendre les droits sur son avatar',
     lines:['« Mon avatar chante dans des pubs que je n’ai jamais vues. Le contrat disait « capture », pas « cession ». »',
       '« J’ai récupéré mon visage. Il me reste à remonter sur scène avec. »',
       '« Ce soir, c’est moi qui chante. Avec ma voix, et mon visage. »']}
  ].map(n=>Object.freeze({...n,portrait:'portrait-'+n.id})));
  const NPC=Object.freeze(Object.fromEntries(NPCS.map(n=>[n.id,n])));

  /* ---------------- collections (lot 10/11) ---------------- */
  const SERIES=Object.freeze([
    {id:'santons',name:'Santons de Néo-Massilia',items:['Poissonnière de la Criée','Réparateur de bornes','Tambourinaire','Docker augmenté','Couturière de dentelle','Gardienne du tram']},
    {id:'monuments',name:'Monuments Miniatures',items:['Tour du Mistral','Arche des Deux Rives','Phare de la Darse','Dôme Versus','Gare suspendue','Jardin des Lanternes']},
    {id:'mechas',name:'Mechas des Docks',items:['Grue-Gabian','Porte-conteneurs K-7','Soudeur à quatre bras','Mecha de quartier','Plongeur de darse','Robot de service R-07']},
    {id:'vehicules',name:'Véhicules du Mistral',items:['Tram suspendu','Skiff du Vieux-Port','Ferry des Îles','Navette de livraison','Moto-cigale','Téléphérique des calanques']},
    {id:'mascottes',name:'Mascottes des Deux Rives',items:['Gabian lumineux','Chat-hologramme','Tanuki des docks','Cigale néon','Poulpe de la Criée','Renard de Notre-Dame']},
    {id:'bd-manga',name:'BD & Manga du Futur',items:['Les Veilleurs du Mistral','Docks en Syncope','La Couturière de Minuit','Pixel de Sel','Mémoire 16 bits','Deux Rives']},
    {id:'cartes',name:'Cartes de la Criée',capsule:false,items:['Carte Quartier : Cours Julien','Carte Métier : Réparatrice','Carte Robot : R-07','Carte Véhicule : Tram','Carte Artiste : Fréquence 13','Carte Équipe : Les Gabians (club fictif)']}
  ].map(s=>Object.freeze({...s,art:'collection-'+s.id,capsule:s.capsule!==false,items:Object.freeze(s.items.map((name,i)=>Object.freeze({id:`${s.id}-${i+1}`,name})))})));
  const ITEM=Object.freeze(Object.fromEntries(SERIES.flatMap(s=>s.items.map(it=>[it.id,{...it,series:s.id}]))));
  const COSMETICS=Object.freeze({
    'haori-du-mistral':'Haori du Mistral (pièce de collection)','costume-accessible':'Patron du costume accessible de Yuna',
    'echarpe-deux-rives':'Écharpe des Deux Rives (KŌSA Allié)','badge-nuit-des-bornes':'Badge « Nuit des bornes »',
    'photo-festival':'Photo souvenir du Festival des Deux Rives','uniforme-dentelle-sel':'Patron de l’uniforme « Dentelle et Sel »'});

  /* ---------------- events: announced game hours, alternative when missed ---------------- */
  const EVENTS=Object.freeze([
    {id:'marche-cartes',name:'Marché des cartes et des cartouches',place:'marche-des-cartouches',from:10,to:13,item:'cartes-1',
     alt:'Hors marché, les exposants laissent un deck de départ gratuit au comptoir.'},
    {id:'atelier-textile',name:'Atelier textile de la Maison des Saisons',place:'maison-des-saisons',from:9,to:12,item:'santons-5',
     alt:'Kenji laisse un patron imprimé et une heure d’atelier libre à toute heure.'},
    {id:'expo-mecha',name:'Exposition mecha',place:'hall-mecha',from:11,to:17,item:'mechas-4',
     alt:'La captation de l’exposition tourne en boucle dans le hall.'},
    {id:'convention-cosplay',name:'Convention cosplay',place:'studio-avatar',from:14,to:18,item:'mascottes-2',
     alt:'Les ateliers de la convention sont rejouables en différé au Studio Avatar.'},
    {id:'coupe-du-mistral',name:'Coupe du Mistral (pétanque et rythme)',place:'bar-des-boulistes',from:17,to:20,item:'monuments-4',art:'pub-coupe-du-mistral',
     alt:'Les manches de qualification restent ouvertes au comptoir en dehors de la Coupe.'},
    {id:'festival-deux-rives',name:'Festival des Deux Rives',place:'jardin-des-lanternes',from:18,to:23,item:'monuments-2',cosmetic:'photo-festival',art:'pub-festival-deux-rives',
     alt:'Les Veilleurs gardent les lanternes du festival allumées ; on peut aider à préparer celui du lendemain.'},
    {id:'defile-minuit',name:'Défilé du Collectif Minuit',place:'galerie-minuit',from:20,to:22,item:'bd-manga-3',
     alt:'Le défilé est rediffusé en vitrine ; Aiko commente les silhouettes à la demande.'},
    {id:'nuit-des-bornes',name:'Nuit des bornes',place:'circuit-16',from:21,to:2,item:'vehicules-1',cosmetic:'badge-nuit-des-bornes',art:'pub-nuit-des-bornes',
     alt:'Hors Nuit des bornes, Ren laisse jouer en mode libre et note votre nom pour la prochaine.'},
    {id:'karaoke',name:'Soirée karaoké',place:'guinguette-holographique',from:21,to:24,item:'mascottes-4',
     alt:'Les box de la Guinguette restent ouverts : chansons originales, micro facultatif.'}
  ].map(e=>Object.freeze({...e,art:e.art||'pub-hikari-'+e.id})));
  const EVENT=Object.freeze(Object.fromEntries(EVENTS.map(e=>[e.id,e])));

  /* ---------------- fashion catalogue (lot 08 + lot 11 + lot 09 tenues) ---------------- */
  /* Planches de mode générées après le lot 08/11 (nom du style → image). */
  const LOOK_ART=Object.freeze({"Classic Lolita":"mode-classic-lolita","Sweet Lolita":"mode-sweet-lolita","Punk Lolita":"mode-punk-lolita","Visual Kei":"mode-visual-kei","Jirai Kei inspiré":"mode-jirai-kei","Decora":"mode-decora","Fairy Kei":"mode-fairy-kei","Gyaru":"mode-gyaru","Mori Kei":"mode-mori-kei","Harajuku mix":"mode-harajuku-mix","Streetwear Ura-Harajuku":"mode-ura-harajuku","Techwear Tokyo":"mode-techwear-tokyo","Mode minimaliste":"mode-minimaliste","Cyber-goth":"mode-cyber-goth","Yukata futuriste":"mode-yukata-futuriste","Hakama contemporain":"mode-hakama-contemporain","Haori urbain":"mode-haori-urbain","Jinbei futuriste":"mode-jinbei-futuriste","Artisan portuaire":"mode-artisan-portuaire","Marin phocéen SF":"mode-marin-phoceen","Streetwear Massilia":"mode-streetwear-massilia","Provençal contemporain":"mode-provencal-contemporain","Artisan savon":"mode-artisan-savon","Docker augmenté":"mode-docker-augmente","Couture française cyber":"mode-couture-francaise-cyber","Goth romantique français":"mode-goth-romantique","Supporter futuriste":"mode-supporter-futuriste","Ouji phocéen":"mode-ouji"});
  const LOOKS=Object.freeze([
    ['Gothic Lolita','robe structurée, jupon, dentelle noire, coiffe','dentelle conductrice, bijoux de données','mode-gothic-lolita'],
    ['Classic Lolita','coupe historique, motifs sobres','textile thermorégulé'],['Sweet Lolita','volumes, pastel, motifs ludiques','broderie lumineuse discrète'],
    ['Punk Lolita','asymétrie, tartan, bottes','pièces modulaires'],['Ouji','veste, gilet, pantalon court structuré','accessoires holographiques','mode-ouji'],
    ['Visual Kei','silhouettes dramatiques, coiffures sculptées','fibres optiques, scène AR'],['Jirai Kei inspiré','rubans, contraste sombre/rose','accessoires personnalisés, sans stigmatisation'],
    ['Decora','couches colorées, accessoires multiples','badges numériques'],['Fairy Kei','pastel et références rétro','textile phosphorescent'],
    ['Gyaru','mode expressive, coiffure et maquillage','maquillage AR volontaire'],['Mori Kei','couches naturelles, volumes souples','fibres biosourcées'],
    ['Harajuku mix','assemblage créatif','pièces interchangeables'],['Streetwear Ura-Harajuku','sneakers, vestes, volumes','textiles intelligents'],
    ['Techwear Tokyo','membranes, coupes techniques','régulation climatique'],['Mode minimaliste','lignes nettes, monochrome','tissu électrochrome'],
    ['Cyber-goth','noir, accessoires techniques','optiques et prothèses visibles'],['Kimono futuriste','coupe et obi respectés','fibres lumineuses intégrées','mode-kimono-futuriste'],
    ['Yukata futuriste','textile léger, motifs saisonniers','régulation thermique'],['Hakama contemporain','plis et veste adaptée','textile résistant'],
    ['Haori urbain','veste superposée','membrane anti-mistral'],['Jinbei futuriste','ensemble léger','tissu respirant'],
    ['Artisan portuaire','vêtements de travail inspirés du noragi','protections modulaires']
  ].map(([name,silhouette,adaptation,art])=>Object.freeze({name,silhouette,adaptation,art:art||LOOK_ART[name]||null,source:'lot 08'})));
  const LOCAL_LOOKS=Object.freeze([
    ['Marin phocéen SF','marinière technique, veste anti-embruns'],['Streetwear Massilia','survêtement futuriste, sneakers, accessoires AR'],
    ['Techwear Mistral','coupe-vent, membranes, capuche','mode-techwear-mistral'],['Provençal contemporain','motifs textiles originaux, fibres thermiques'],
    ['Artisan savon','tablier technique, poches et gants'],['Docker augmenté','veste robuste, protections modulaires'],
    ['Couture française cyber','tailleur sculpté, tissu électrochrome'],['Goth romantique français','dentelle, manteau, métal sombre'],
    ['Lolita des Deux Rives','silhouette Lolita adulte, motifs maritimes originaux','mode-lolita-deux-rives'],['Ouji phocéen','gilet aristocratique, broderie portuaire'],
    ['Haori du Mistral','haori adapté au vent, motifs méditerranéens','mode-haori-du-mistral'],['Supporter futuriste','écharpe et maillot de club fictif']
  ].map(([name,silhouette,art])=>Object.freeze({name,silhouette,adaptation:'',art:art||LOOK_ART[name]||null,source:'lot 11'})));
  const OUTFITS_JP=Object.freeze(['quotidien','sortie','événement','variante fonctionnelle']);
  const OUTFITS_FR=Object.freeze(['quotidien','sortie','travail ou fonction','événement']);
  const ARCADE_LOOKS=Object.freeze(['Gothic Lolita de performance','Visual Kei guitariste','techwear danse','Decora rythme tactile',
    'kimono de festival à manches adaptées','Ouji DJ','combinaison pilote mecha','uniforme opérateur arcade']);

  /* ---------------- quests: v20 contracts (HK01–12, HC01–10, MX01–10 dédoublonnées) ----------------
   * Each step is proven at a physical point of its place; options are the bible's alternatives.
   * Option kinds: ok | pay(cost) | dupe (one duplicate collectible) | energy(cost, cyberdeck v42) |
   * arcade(codes or genres: a completed run of a matching borne) | event (live during the window). */
  const Q=(id,codes,title,giver,branch,reward,brief,steps,done,extra={})=>Object.freeze({id:'hikari-'+id,codes:Object.freeze(codes),title,giver,branch,reward,brief,
    steps:Object.freeze(steps.map(s=>Object.freeze({...s,options:Object.freeze((s.options||[{id:'ok',label:'Valider sur place',kind:'ok'}]).map(o=>Object.freeze({kind:'ok',...o})))}))),done,...extra});
  const QUESTS=Object.freeze([
    Q('derniere-borne',['HK01','MX05'],'La dernière borne','ren-sato','circuit-16',220,
      'Une borne historique de Circuit 16 ne s’allume plus : carte mère grillée, monnayeur d’origine introuvable. Ren veut la sauver plutôt que la remplacer.',
      [{place:'marche-des-cartouches',label:'Trouver les pièces au Marché des Cartouches',options:[
         {id:'acheter',label:'Acheter les pièces au stand',kind:'pay',cost:60,line:'Le marchand emballe la carte mère dans du papier journal de 2160.'},
         {id:'artisan',label:'Demander à un artisan du marché de refaire la pièce (une heure d’aide au stand)',line:'L’artisan ressoude la carte d’origine pendant que vous tenez son étal.'}]},
       {place:'circuit-16',label:'Remonter la borne et la tester avec Ren',options:[
         {id:'jouer',label:'Tester en jouant une borne de Circuit 16',kind:'arcade',venue:'circuit-16',line:'La partie passe sans un hoquet. Ren range son tournevis.'},
         {id:'diagnostic',label:'Tester pas à pas avec Ren (diagnostic)',line:'Ren lit les tensions une à une. Tout est vert.'}]}],
      'La borne rallume son écran d’attraction. Ren colle une étiquette : « restaurée au Cours Julien ».',{item:'santons-2'}),
    Q('pince-capricieuse',['HC01'],'La pince capricieuse','ren-sato','circuit-16',150,
      'Gabian Catch, la pince de l’étage capture, rate tout. L’exploitant soupçonne un réglage ; Ren veut la réparer sans manipuler ses chances.',
      [{place:'circuit-16',label:'Lire le journal de la pince à l’étage capture'},
       {place:'circuit-16',label:'Régler la pince de façon transparente',options:[
         {id:'afficher',label:'Régler une force constante et l’afficher sur la vitre',line:'« Force de prise : constante. Entraînement gratuit. » La vitre l’annonce désormais.'},
         {id:'entrainement',label:'Remettre la pince en entraînement gratuit, récompenses plafonnées',line:'Plus de crédit par tentative : on s’entraîne, et la vitrine indique le plafond.'}]}],
      'La pince attrape ce qu’elle doit attraper, ni plus ni moins. Ren affiche le réglage à côté du monnayeur.',{item:'mechas-1'}),
    Q('dentelle-licence',['HK02'],'Dentelle sous licence','aiko-laurent','collectif-minuit',200,
      'Un studio a déposé sous licence une robe tirée d’un patron libre d’Aiko et réclame des droits aux couturières du quartier.',
      [{place:'galerie-minuit',label:'Examiner la copie sous licence en vitrine'},
       {place:'bibliotheque-des-mondes',label:'Retrouver le patron original daté aux archives'},
       {place:'jardin-des-lanternes',label:'Faire reconnaître le patron libre',options:[
         {id:'mediation',label:'Médiation : Camille réunit Aiko et le studio',line:'Le studio retire sa licence et cite le patron d’Aiko au catalogue.'},
         {id:'preuve',label:'Preuve : présenter le registre daté de la Bibliothèque',line:'La date du registre précède la licence de trois ans. L’affaire s’arrête là.'}]}],
      'Le patron reste libre. Aiko l’épingle de nouveau au mur de la galerie.'),
    Q('coupe-du-mistral',['HK03','MX02'],'La Coupe du Mistral','haru-nakamura','circuit-16',240,
      'Le tournoi des deux rives croise pétanque virtuelle et rythme. Haru cherche des joueurs, ou des bras pour l’organiser proprement.',
      [{place:'bar-des-boulistes',label:'Manche de pétanque virtuelle au Bar des Boulistes',options:[
         {id:'jouer',label:'Jouer la manche (borne d’adresse)',kind:'arcade',codes:['MA07','MA08'],line:'Votre boule s’arrête à un doigt du cochonnet. Simulation sportive, sans mise.'},
         {id:'assistance',label:'Tenir la feuille de marque (assistance)',line:'Vous notez les points, Haru vérifie. Personne ne conteste.'}]},
       {place:'dome-versus',label:'Finale de rythme au Dôme Versus',options:[
         {id:'jouer',label:'Jouer la finale sur une borne de rythme',kind:'arcade',genres:['rythme'],line:'Le public du Dôme suit vos frappes sur l’écran géant.'},
         {id:'arbitrer',label:'Arbitrer la finale avec Haru (règles affichées)',line:'Les règles défilent sur le mur ; la finale se joue sans litige.'}]}],
      'La Coupe du Mistral est remise sous les applaudissements. Aucun pari n’a été pris, le règlement est resté affiché.',{item:'monuments-4'}),
    Q('avatar-sans-proprietaire',['HK04','HC05'],'Avatar sans propriétaire','noa-fujimoto','collectif-minuit',260,
      'L’avatar de scène de Noa chante dans des publicités « Licence avatar » de SÔMA. Le contrat disait « capture », pas « cession ».',
      [{place:'studio-avatar',label:'Relever le contrat de capture au Studio Avatar'},
       {place:'bibliotheque-des-mondes',label:'Établir les droits d’image',options:[
         {id:'recours',label:'Recours : déposer les captures datées',line:'Le dépôt horodaté prouve l’antériorité de l’avatar de Noa.'},
         {id:'audit',label:'Audit fictif : faire relire le contrat par le Cercle des Veilleurs',line:'Le Cercle relève la clause abusive : la capture ne valait pas cession.'}]},
       {place:'maison-dentelle',label:'Une photo à soi : faire retirer les photos prises sans accord',line:'La Maison Dentelle décroche les clichés pris sans consentement et affiche sa règle.'}],
      'Noa récupère son avatar. Les écrans « Licence avatar » passent en noir pendant une seconde, puis diffusent autre chose.'),
    Q('kimono-du-mistral',['HK05'],'Le kimono du mistral','kenji-vidal','maison-des-saisons',180,
      'Kenji veut transmettre la coupe d’un kimono qui tienne au mistral : coupe et obi respectés, membrane cachée dans la doublure.',
      [{place:'rue-des-createurs',label:'Réunir tissu et membrane anti-mistral',options:[
         {id:'acheter',label:'Acheter le métrage',kind:'pay',cost:40,line:'Trois mètres de soie technique et une membrane respirante.'},
         {id:'echange',label:'Échanger un doublon de collection contre les chutes',kind:'dupe',line:'La boutique accepte votre doublon contre ses chutes de membrane.'}]},
       {place:'maison-des-saisons',label:'Coudre la pièce',options:[
         {id:'atelier',label:'Atelier : coudre avec Kenji',line:'Kenji corrige votre point deux fois, puis plus du tout.'},
         {id:'echange',label:'Échange : un artisan vous cède une tenue contre une journée d’atelier',line:'Une artisane vous confie la pièce finie ; vous lui rendez une journée.'}]}],
      'La pièce tient au vent sur la terrasse. Kenji ne dit rien ; il hoche la tête.',{cosmetic:'haori-du-mistral'}),
    Q('dentelle-et-sel',['MX07','HC03'],'Dentelle et Sel','aiko-laurent','collectif-minuit',180,
      'La Maison Dentelle veut un uniforme hybride, dentelle et motifs maritimes, que l’équipe choisit librement de porter.',
      [{place:'galerie-minuit',label:'Dessiner l’uniforme hybride',options:[
         {id:'robe',label:'Version robe et tablier',line:'Dentelle noire, tablier à motif de cordage.'},
         {id:'non-genree',label:'Version non genrée',line:'Veste courte, gilet, pantalon : même dentelle, même cordage.'}]},
       {place:'maison-dentelle',label:'Proposer l’uniforme à l’équipe, sans obligation',line:'L’équipe essaie, garde ce qui lui plaît, et le règlement affiche « uniforme au choix ».'}],
      'L’uniforme « Dentelle et Sel » est adopté par celles et ceux qui le veulent. Les autres gardent le leur.',{cosmetic:'uniforme-dentelle-sel'}),
    Q('memoire-16-bits',['HK06'],'Mémoire 16 bits','mei-tanaka','circuit-16',200,
      '« Pixel Darse », un jeu fictif sans éditeur ni serveur, disparaît avec ses dernières cartouches.',
      [{place:'marche-des-cartouches',label:'Retrouver une cartouche de « Pixel Darse »',options:[
         {id:'acheter',label:'Acheter la cartouche',kind:'pay',cost:30,line:'Étiquette délavée, mais le connecteur brille.'},
         {id:'echange',label:'Échanger un doublon de collection',kind:'dupe',line:'Le collectionneur préfère votre doublon à vos crédits.'}]},
       {place:'pixel-de-sel',label:'Préserver le jeu',options:[
         {id:'restaurer',label:'Restaurer et rejouer sur une borne de la salle',kind:'arcade',venue:'pixel-de-sel',line:'Le jeu se lance. Mei filme l’écran d’attraction pour l’archive.'},
         {id:'archiver',label:'Archiver le code (copie déposée à la Bibliothèque des Mondes)',line:'La copie part aux archives, avec sa notice.'}]}],
      'Le jeu est préservé. Mei ajoute une ligne à son registre : « Pixel Darse — vivant ».',{item:'bd-manga-5'}),
    Q('cartes-de-la-criee',['HC02','HC07','MX08'],'Les cartes de la Criée','haru-nakamura','circuit-16',220,
      'Un jeu de cartes physique original, « Criée des Données », a perdu ses règles. Haru veut le restaurer et l’ouvrir en tournoi.',
      [{place:'bibliotheque-des-mondes',label:'Restaurer le deck oublié (règles et cartes)'},
       {place:'marche-des-cartouches',label:'Tournoi : participer ou arbitrer',options:[
         {id:'jouer',label:'Participer sur une borne de cartes',kind:'arcade',genres:['cartes'],line:'Votre deck tient jusqu’au dernier tour.'},
         {id:'arbitrer',label:'Arbitrer avec les règles publiées',line:'Les règles sont lues à voix haute avant chaque table.'}]},
       {place:'cafe-des-deux-rives',label:'Médiation : une carte contestée au Café des Deux Rives',options:[
         {id:'rendre',label:'Rendre la carte originale à son autrice',line:'L’autrice récupère son illustration ; le joueur garde une copie signée.'},
         {id:'echange',label:'Proposer un échange équitable',line:'Deux cartes contre une, sous les yeux de toute la table.'}]}],
      'Le deck circule à nouveau. Aucun booster payant : les cartes s’échangent ou se gagnent.',{item:'cartes-2'}),
    Q('convention-surveillance',['HK07'],'Convention sous surveillance','camille-ishikawa','cercle-des-veilleurs',240,
      'La « Convention sécurisée » du Directoire veut filmer chaque visiteur de la convention cosplay. Camille veut protéger leur vie privée.',
      [{place:'studio-avatar',label:'Relever l’emplacement des caméras de la convention'},
       {place:'gare-hikari',label:'Protéger la vie privée des visiteurs',options:[
         {id:'negocier',label:'Négocier avec le Directoire des zones sans captation',line:'Le Directoire accepte des zones blanches signalées. Camille les fait peindre au sol.',deltas:[['corniche',1]]},
         {id:'reseau',label:'Réseau fictif : brouiller les caméras',kind:'energy',cost:20,line:'Les flux tournent en boucle sur une salle vide. Le Directoire n’apprécie pas.',deltas:[['corniche',-1]]}]}],
      'La convention se tient. Les visiteurs savent où ils sont filmés, et où ils ne le sont pas.'),
    Q('mecha-de-quartier',['HK08','HC09'],'Mecha de quartier','yuna-mori','atelier-kintsugi',200,
      'Le mecha d’exposition du Hall Mecha s’est figé, et R-07, le robot de service du Café Mecha, renverse les tasses.',
      [{place:'hall-mecha',label:'Diagnostiquer le mecha d’exposition'},
       {place:'hall-mecha',label:'Réparer R-07, l’assistant du Café Mecha',options:[
         {id:'pieces',label:'Pièces : remplacer le servo',kind:'pay',cost:35,line:'Servo neuf, R-07 porte de nouveau trois tasses sans trembler.'},
         {id:'diagnostic',label:'Diagnostic : recalibrer sans pièce',line:'Un capteur était simplement décalé de deux degrés.'}]}],
      'Le mecha salue de nouveau les visiteurs. R-07 sert sans renverser.',{item:'mechas-6'}),
    Q('cafe-des-inventeurs',['HK09','MX09'],'Le café des inventeurs','mei-tanaka','studio-hikari',180,
      'Le prototype collectif du Café des Inventeurs attend son matériel, bloqué à la Gare Hikari.',
      [{place:'gare-hikari',label:'Récupérer le matériel du tram des créateurs',options:[
         {id:'livraison',label:'Livraison : porter les caisses',line:'Trois caisses, deux escaliers, un tram.'},
         {id:'mediation',label:'Médiation : convaincre le transporteur de livrer',line:'Le transporteur accepte une livraison groupée avec le festival.'}]},
       {place:'cafe-des-inventeurs',label:'Monter le prototype collectif'}],
      'Le prototype tourne sur la table du fond. Il ne sert à rien d’utile, et tout le monde l’adore.',{item:'vehicules-4'}),
    Q('nuit-des-createurs',['HK10'],'Nuit des créateurs','yuna-mori','studio-hikari',220,
      'Yuna prépare un défilé où chaque tenue peut se porter avec une prothèse, un fauteuil ou une canne.',
      [{place:'atelier-hikari',label:'Préparer le défilé',options:[
         {id:'creation',label:'Création : concevoir une pièce accessible',line:'Une manche qui s’ouvre d’une main, sans aiguille.'},
         {id:'logistique',label:'Logistique : rampes, cabines et ordre de passage',line:'Tout le monde passe, personne n’attend dans l’escalier.'}]},
       {place:'galerie-minuit',label:'Lancer le défilé à la Galerie Minuit'}],
      'Le défilé se termine sur le costume de Yuna. Le patron est publié, libre.',{cosmetic:'costume-accessible'}),
    Q('minuit-sur-scene',['HC08','MX06'],'Minuit sur scène · Fréquence 13','noa-fujimoto','collectif-minuit',200,
      'Noa veut remonter sur scène avec une performance originale, entre Visual Kei et hip-hop marseillais.',
      [{place:'scene-frequence',label:'Préparer la performance originale',options:[
         {id:'composer',label:'Composer sur une borne de rythme',kind:'arcade',genres:['rythme'],line:'La boucle tient ; Noa chante dessus du premier coup.'},
         {id:'regie',label:'Régie : lumières, sous-titres et volume réglable',line:'Lumière réduite pour qui le demande, sous-titres sur le mur.'}]},
       {place:'guinguette-holographique',label:'Jouer devant la Guinguette Holographique'}],
      'Noa chante avec sa voix et son visage. La salle reprend le refrain qu’elle ne connaissait pas une heure plus tôt.',{item:'mascottes-4'}),
    Q('jardin-des-saisons',['HK11','MX10'],'Le jardin des saisons · Une terrasse pour tous','kenji-vidal','maison-des-saisons',220,
      'Le Jardin des Lanternes s’abîme et la terrasse voisine est privatisée. Kenji veut rendre l’un et ouvrir l’autre.',
      [{place:'jardin-des-lanternes',label:'Relever marches et lanternes cassées'},
       {place:'cafe-des-deux-rives',label:'Négocier l’accès public et la rampe',options:[
         {id:'reparation',label:'Réparation : financer la rampe',kind:'pay',cost:50,line:'La rampe est posée le soir même.'},
         {id:'cooperation',label:'Coopération : terrasse partagée entre commerçants',line:'Les tables restent, l’allée aussi. Tout le monde passe.'}]}],
      'Le jardin rouvre, la terrasse aussi. Une rampe, des sièges, des lanternes basses.',{item:'monuments-6'}),
    Q('deux-rives-une-voix',['HK12'],'Deux rives, une voix','camille-ishikawa','cercle-des-veilleurs',300,
      'Les branches de KŌSA se disputent les licences d’avatars et l’accès aux ateliers. Camille demande quelqu’un qui a travaillé avec chacune.',
      [{place:'jardin-des-lanternes',label:'Écouter le Cercle des Veilleurs et la Maison des Saisons'},
       {place:'circuit-16',label:'Écouter Circuit 16 et le Studio Hikari'},
       {place:'maison-des-saisons',label:'Proposer un compromis',options:[
         {id:'charte',label:'Une charte commune des patrons et avatars libres',line:'Chaque branche signe ; personne n’a tout obtenu.'},
         {id:'comite',label:'Un comité tournant des six branches',line:'Une chaise par branche, une présidence qui tourne chaque saison.'}]}],
      'KŌSA reste un carrefour : pas une seule voix, mais une table où chacun parle.',{gate:CONFIG.quest3Gate,kosa:2}),
    Q('navette-et-matcha',['HC04','MX04'],'Navette & Matcha','kenji-vidal','maison-des-saisons',160,
      'Le Café des Deux Rives et le salon de thé des Saisons préparent un menu commun pour la soirée des Deux Rives.',
      [{place:'cafe-des-deux-rives',label:'Composer le menu collaboratif',options:[
         {id:'navette',label:'Navette au matcha et thé de garrigue',line:'La navette garde sa fleur d’oranger, le matcha l’adoucit.'},
         {id:'panisse',label:'Panisse et onigiri, version végétale',line:'Pois chiche et riz : tout le monde mange.'}]},
       {place:'maison-des-saisons',label:'Servir le menu au salon de thé'}],
      'Le menu des Deux Rives est servi, avec une option végétale et sans alcool à chaque ligne.'),
    Q('capsule-manquante',['HC06','MX03'],'La capsule manquante · Le Santon perdu','mei-tanaka','circuit-16',140,
      'Il manque un santon à la série d’une collectionneuse : un exemplaire ébréché dort à la Clinique Kintsugi.',
      [{place:'circuit-16',label:'Chercher le santon au comptoir des capsules',options:[
         {id:'echange',label:'Échanger un de vos doublons au comptoir',kind:'dupe',line:'Le comptoir note l’échange, sans tirage.'},
         {id:'piste',label:'Suivre la piste de l’exemplaire ébréché',line:'Le registre du comptoir mène à la Clinique Kintsugi.'}]},
       {place:'clinique-kintsugi',label:'Restaurer la miniature et sa fiche d’archive à l’Atelier Savon & Kintsugi'}],
      'Le santon est restauré à l’or. La collectionneuse vous en offre un double.',{item:'santons-1'}),
    Q('nuit-des-bornes',['HC10'],'La nuit des bornes','haru-nakamura','circuit-16',220,
      'Haru et Ren organisent la Nuit des bornes : mode libre gratuit, tournois contre l’IA, aucun jeton payant.',
      [{place:'circuit-16',label:'Préparer le festival : bornes en libre accès'},
       {place:'circuit-16',label:'Ouvrir la Nuit des bornes',options:[
         {id:'jouer',label:'Jouer une borne pendant la Nuit des bornes (21 h – 2 h)',kind:'arcade',venue:'circuit-16',event:'nuit-des-bornes',line:'La salle applaudit le premier score de la nuit.'},
         {id:'accueil',label:'Accueillir le public (préparation, à toute heure)',line:'Vous montrez les sorties, les sièges et le volume réglable.'}]}],
      'La Nuit des bornes est lancée. Le mode libre reste gratuit jusqu’à l’aube.',{cosmetic:'badge-nuit-des-bornes'}),
    Q('festival-deux-rives',['MX01'],'Festival des Deux Rives','camille-ishikawa','cercle-des-veilleurs',200,
      'Convention, musique et gastronomie : le festival partagé entre les branches de KŌSA et les acteurs locaux, sans compétition entre origines.',
      [{place:'gare-hikari',label:'Accueillir les exposants à la Gare Hikari'},
       {place:'jardin-des-lanternes',label:'Ouvrir le festival',options:[
         {id:'ouvrir',label:'Ouvrir le festival (18 h – 23 h)',kind:'event',event:'festival-deux-rives',line:'Les lanternes s’allument une à une au-dessus du Cours Julien.'},
         {id:'preparer',label:'Préparer celui du lendemain (alternative si l’horaire est passé)',line:'Vous accrochez les lanternes de demain avec les Veilleurs.'}]}],
      'Le festival des Deux Rives a lieu. Personne n’a eu à choisir une rive.',{cosmetic:'photo-festival'})
  ]);
  const QUEST=Object.freeze(Object.fromEntries(QUESTS.map(q=>[q.id,q])));
  const BIBLE_QUEST_IDS=Object.freeze([...Array.from({length:12},(_,i)=>'HK'+String(i+1).padStart(2,'0')),
    ...Array.from({length:10},(_,i)=>'HC'+String(i+1).padStart(2,'0')),...Array.from({length:10},(_,i)=>'MX'+String(i+1).padStart(2,'0'))]);

  /* ---------------- satirical ads and their counter-ads (netrun owner) ---------------- */
  const COUNTER_EFFECTS=Object.freeze({
    'pub-licence-avatar':{deltas:[{district:'kosa',delta:1},{district:'couronne',delta:-1}],label:'KŌSA +1 · SÔMA −1',by:'Studio Hikari'},
    'pub-convention-securisee':{deltas:[{district:'kosa',delta:1},{district:'corniche',delta:-1}],label:'KŌSA +1 · Directoire −1',by:'Cercle des Veilleurs'}
  });
  // Billboard pool: place and café ads, events, the two satirical ads and the faction affiche.
  const POOL=Object.freeze([
    ...PLACES.map(p=>({image:p.art,faction:'KŌSA · '+BRANCH[p.branch].name,title:`Publicité — ${p.name} · ${p.jp}`})),
    ...CAFES.filter(c=>c.sign).map(c=>({image:c.art,faction:'KŌSA · '+BRANCH[c.branch].name,title:`Publicité — ${c.name} · ${c.jp}`})),
    ...EVENTS.filter(e=>e.art).map(e=>({image:e.art,faction:'KŌSA',title:`Publicité — ${e.name}`})),
    {image:'pub-licence-avatar',faction:'SÔMA Concessions',title:'Publicité — Licence avatar · アバター・ライセンス',counter:'contrepub-licence-avatar'},
    {image:'pub-convention-securisee',faction:'Directoire Euromed',title:'Publicité — Convention sécurisée · 安全な大会',counter:'contrepub-convention-securisee'},
    {image:'affiche-kosa',faction:'KŌSA',title:'Affiche — KŌSA · 交叉'}
  ].map(Object.freeze));
  // At most 5 pictures per cell (billboards POOL_IMAGES), chosen so each sign also has its ad nearby.
  const CELL_IMAGES=Object.freeze({
    'V52-MC-55':Object.freeze(['pub-galerie-minuit','pub-licence-avatar','pub-maison-dentelle','pub-atelier-hikari','affiche-kosa']),
    'V52-MC-E02-S03':Object.freeze(['pub-circuit-16','pub-convention-securisee','pub-cafe-bd-manga','pub-pixel-de-sel','pub-nuit-des-bornes']),
    'V52-MC-E03-S03':Object.freeze(['pub-maison-des-saisons','pub-cafe-des-deux-rives','pub-clinique-kintsugi','pub-licence-avatar','pub-neko-hologram']),
    'V52-MC-E03-S02':Object.freeze(['pub-festival-deux-rives','pub-convention-securisee','pub-coupe-du-mistral','pub-guinguette-holographique','affiche-kosa'])
  });

  /* ---------------- pure helpers ---------------- */
  const finite=n=>typeof n==='number'&&Number.isFinite(n);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function fresh(){return {v:1,quests:{},cafes:{visits:{},souvenirs:[],rest:{day:null,count:0,cafes:[]},photos:0},
    items:{},capsule:{day:null},arcade:{rewarded:[]},events:{seen:[],live:[]},cosmetics:[],services:{teaDay:null},talks:{}};}
  const ID_RE=/^[a-z0-9-]{1,60}$/;
  function ids(list,valid,max=64){return Array.isArray(list)?[...new Set(list.filter(x=>typeof x==='string'&&valid(x)))].slice(0,max):[];}
  function normalize(raw){
    const out=fresh();if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.v!==1)return out;
    for(const [id,q] of Object.entries(raw.quests||{})){
      if(!QUEST[id]||!q||typeof q!=='object')continue;const ch={};
      for(const [k,v] of Object.entries(q.choices||{})){const i=Number(k),st=QUEST[id].steps[i];if(st&&st.options.some(o=>o.id===v))ch[i]=v;}
      out.quests[id]={choices:ch};
    }
    const c=raw.cafes||{};
    for(const [id,n] of Object.entries(c.visits||{}))if(CAFE[id]&&finite(n))out.cafes.visits[id]=clamp(Math.floor(n),0,9999);
    out.cafes.souvenirs=ids(c.souvenirs,x=>!!CAFE[x]);
    const r=c.rest||{};out.cafes.rest={day:finite(r.day)?Math.floor(r.day):null,count:finite(r.count)?clamp(Math.floor(r.count),0,CONFIG.restPerDay):0,cafes:ids(r.cafes,x=>!!CAFE[x])};
    out.cafes.photos=finite(c.photos)?clamp(Math.floor(c.photos),0,9999):0;
    for(const [id,n] of Object.entries(raw.items||{}))if(ITEM[id]&&finite(n)&&n>0)out.items[id]=clamp(Math.floor(n),0,CONFIG.maxCount);
    out.capsule={day:finite(raw.capsule?.day)?Math.floor(raw.capsule.day):null};
    out.arcade={rewarded:ids(raw.arcade?.rewarded,x=>ID_RE.test(x),128)};
    out.events={seen:ids(raw.events?.seen,x=>!!EVENT[x]),live:ids(raw.events?.live,x=>!!EVENT[x])};
    out.cosmetics=ids(raw.cosmetics,x=>!!COSMETICS[x]);
    out.services={teaDay:finite(raw.services?.teaDay)?Math.floor(raw.services.teaDay):null};
    for(const [id,n] of Object.entries(raw.talks||{}))if(NPC[id]&&finite(n))out.talks[id]=clamp(Math.floor(n),0,9999);
    return out;
  }
  function copy(r){return JSON.parse(JSON.stringify(r));}
  function dayOf(s){return finite(s?.city?.day)&&s.city.day>=1?Math.floor(s.city.day):1;}
  function hourNow(s){return dayOf(s)*24+(finite(s?.time)?s.time:0);}
  function inHikari(cellId){return CELLS.includes(cellId);}
  function hash(text){let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
  // Event window in game hours; to<from wraps past midnight.
  function inWindow(ev,time){if(!finite(time))return false;const t=((time%24)+24)%24;return ev.from<ev.to?t>=ev.from&&t<ev.to:(t>=ev.from||t<ev.to);}
  function hourLabel(h){return `${h%24} h`;}
  function eventLabel(ev){return `${ev.name} · ${hourLabel(ev.from)} – ${hourLabel(ev.to)} (heure de jeu, chaque jour)`;}
  function grantItem(rec,id,n=1){const r=normalize(rec);if(!ITEM[id])return r;r.items[id]=clamp((r.items[id]||0)+n,0,CONFIG.maxCount);return r;}
  function seriesProgress(rec,seriesId){const r=normalize(rec),s=SERIES.find(x=>x.id===seriesId);if(!s)return null;
    const owned=s.items.filter(it=>(r.items[it.id]||0)>0).length;return {owned,total:s.items.length,complete:owned===s.items.length};}
  function duplicates(rec){const r=normalize(rec);return Object.entries(r.items).filter(([,n])=>n>1).map(([id,n])=>({id,extra:n-1}));}
  // Free capsule: one per game day; the content is shown BEFORE taking it (deterministic), or
  // chosen directly. Never paid, never hidden odds.
  function capsuleOffer(rec,day,seriesId){
    const s=SERIES.find(x=>x.id===seriesId&&x.capsule);if(!s)return {ok:false,reason:'Série inconnue.'};
    const r=normalize(rec);if(r.capsule.day===day)return {ok:false,reason:'Capsule du jour déjà prise. La suivante sera prête demain (heure de jeu).'};
    return {ok:true,item:s.items[hash(day+':'+seriesId)%s.items.length].id};
  }
  function takeCapsule(rec,day,itemId){
    const it=ITEM[itemId],s=it&&SERIES.find(x=>x.id===it.series);if(!it||!s.capsule)return {ok:false,reason:'Objet inconnu.'};
    const r=normalize(rec);if(r.capsule.day===day)return {ok:false,reason:'Capsule du jour déjà prise.'};
    const out=grantItem(r,itemId);out.capsule.day=day;return {ok:true,rec:out,item:itemId};
  }
  // Exchange: CONFIG.dupesForSwap duplicates of one series -> one chosen missing item of the same series.
  function swap(rec,giveId,wantId){
    const r=normalize(rec),g=ITEM[giveId],w=ITEM[wantId];
    if(!g||!w||g.series!==w.series)return {ok:false,reason:'L’échange se fait dans la même série.'};
    if((r.items[giveId]||0)<1+CONFIG.dupesForSwap)return {ok:false,reason:`Il faut ${CONFIG.dupesForSwap} doublons de cet objet.`};
    if((r.items[wantId]||0)>0)return {ok:false,reason:'Vous possédez déjà cet objet.'};
    r.items[giveId]-=CONFIG.dupesForSwap;r.items[wantId]=1;return {ok:true,rec:r};
  }
  function spendDuplicate(rec){
    const r=normalize(rec),d=Object.entries(r.items).filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1])[0];
    if(!d)return {ok:false,reason:'Aucun doublon à échanger.'};r.items[d[0]]--;return {ok:true,rec:r,item:d[0]};
  }
  // Light rest, capped: once per café per game day, CONFIG.restPerDay per day in all.
  function restPlan(rec,day,cafeId){
    const r=normalize(rec),rs=r.cafes.rest.day===day?r.cafes.rest:{day,count:0,cafes:[]};
    if(rs.cafes.includes(cafeId))return {ok:false,rec:r,reason:'Vous vous êtes déjà reposé ici aujourd’hui.'};
    if(rs.count>=CONFIG.restPerDay)return {ok:false,rec:r,reason:'Assez de pauses pour aujourd’hui : le repos léger est plafonné.'};
    r.cafes.rest={day,count:rs.count+1,cafes:[...rs.cafes,cafeId]};return {ok:true,rec:r,tension:CONFIG.restTension};
  }
  // Consent: a staff member may decline a photo (deterministic per visit); the player can decline too.
  function photoConsent(cafeId,visit){return hash(cafeId+':'+visit)%CONFIG.photoRefuseEvery!==0;}
  function priceWith(base,shift){return Math.max(1,Math.round(base*(1+(finite(shift)?shift:0))));}
  function staffOnDuty(cafe,time){const t=((finite(time)?time:12)%24+24)%24;return cafe.staff[t>=7&&t<16?0:1];}
  function questGate(rec,contracts,q){if(!q.gate)return '';
    const done=QUESTS.filter(x=>x.id!==q.id&&contracts?.[x.id]?.status==='done').length;
    return done>=q.gate?'':`Camille attend que vous ayez aidé le quartier (${done}/${q.gate} quêtes Hikari accomplies).`;}
  /* Option availability. ctx: {credits, energy, dupes, time, arcadeOk(option)->bool}. */
  function optionRefusal(opt,ctx){
    if(opt.kind==='pay')return ctx.credits>=opt.cost?'':`Crédits insuffisants (${opt.cost}).`;
    if(opt.kind==='dupe')return ctx.dupes>0?'':'Aucun doublon de collection (capsules du Circuit 16).';
    if(opt.kind==='energy')return ctx.energy>=opt.cost?'':`Charge cyberdeck insuffisante · ${opt.cost} requise.`;
    if(opt.kind==='event')return inWindow(EVENT[opt.event],ctx.time)?'':`Hors horaire : ${eventLabel(EVENT[opt.event])}.`;
    if(opt.kind==='arcade'){
      if(opt.event&&!inWindow(EVENT[opt.event],ctx.time))return `Hors horaire : ${eventLabel(EVENT[opt.event])}.`;
      return ctx.arcadeOk?.(opt)?'':'Aucune borne jouable correspondante n’est disponible ici.';}
    return '';
  }
  // Catalog entry matches an arcade option (codes, genres or venue).
  function arcadeMatches(entry,opt){
    if(!entry||entry.playable!==true)return false;
    if(opt.codes)return opt.codes.includes(entry.code);
    if(opt.genres)return opt.genres.some(g=>String(entry.genre||'').toLowerCase().includes(g));
    if(opt.venue)return entry.venue===opt.venue;
    return true;
  }
  function counterEffects(baseImage){const e=COUNTER_EFFECTS[baseImage];return e?{deltas:e.deltas.map(d=>({...d})),label:e.label}:null;}
  function contractRows(placeId,contracts){
    const out=[];
    for(const q of QUESTS){
      const st=contracts?.[q.id]?.status||'available';
      q.steps.forEach((s,i)=>{if(s.place===placeId)out.push({kind:'contract',id:q.id,title:q.title,step:i+1,label:s.label});});
      if(NPC[q.giver].place===placeId)out.push({kind:'contract',id:q.id,title:q.title,step:0,
        label:st==='done'?'Quête accomplie':st==='available'?'Proposée par '+NPC[q.giver].name:'Remise à '+NPC[q.giver].name});
    }
    return out;
  }
  function contractDef(q){
    const giver=NPC[q.giver];
    return {id:q.id,district:'station',title:q.title,giver:`${giver.name} (KŌSA · ${BRANCH[giver.branch].name})`,reward:q.reward,rep:0,
      steps:q.steps.map(s=>zoneOf((PLACE_BY_ID[s.place]||SIGN_BY_ID[s.place]).cell)),deskZone:zoneOf(PLACE_BY_ID[giver.place].cell),
      brief:q.brief,stepLabels:q.steps.map(s=>s.label),completion:q.done};
  }
  function questRewardText(q){
    const b=BRANCH[q.branch],parts=[`${q.reward} crédits, une seule fois (reçu de contrat natif)`,`KŌSA +${q.kosa||1}`];
    if(b.relation.district&&b.relation.delta)parts.push(`${b.name} ${b.relation.label} : +${b.relation.delta}`);
    if(q.item)parts.push('objet de collection « '+ITEM[q.item].name+' »');
    if(q.cosmetic)parts.push(COSMETICS[q.cosmetic]);
    return parts.join(' · ')+'.';
  }
  function sheetSpec(q){
    const placeName=id=>(PLACE_BY_ID[id]||SIGN_BY_ID[id]).name,giver=NPC[q.giver];
    const alts=q.steps.flatMap(s=>s.options.length>1?[s.options.map(o=>o.label).join(' / ')]:[]);
    const approaches=(alts.length?alts:['Interaction physique sur place']).slice(0,3).map(label=>({label,supported:true,detail:'choix proposé au point de preuve'}));
    return {title:q.title,source:`Passage Hikari · ${q.codes.join(' + ')} · contrat v20 ${q.id}`,situation:q.brief,
      lieu:`Marseille réelle, Passage Hikari (Cours Julien) : ${[...new Set(q.steps.map(s=>placeName(s.place)))].join(', ')}. Lieux de fiction posés sur des bâtiments réels.`,
      objectifs:q.steps.map(s=>s.label),
      preuve:`Chaque étape se valide sur son point physique, dans la bonne cellule réelle (advanceContract natif) ; la remise se fait devant ${giver.name} (${placeName(giver.place)}).`,
      approches:approaches,
      reactions:'Aucun combat : quête culturelle facultative. Aucune quête n’est obligatoire pour la campagne et KŌSA ne recrute personne.',
      etatApresRetour:'Contrat « done », reçu contract-'+q.id+'. '+(q.done||''),
      recompense:questRewardText(q),
      reprise:'Sauvé par le sérialiseur natif (state.contracts, contractReceipts) ; les choix sont notés dans state.flags.hikari79.'};
  }
  function overlayEntries(){
    return SIGNS.map(p=>({id:'hikari79/'+p.id,cell:p.cell,anchor:p.target,operation:p.kind==='landmark'?'masquer le rendu + ajouter un volume':'ajouter une enseigne',
      provenance:'fiction 2197 · bibles partagées KŌSA/Hikari (lots 08–11)',geometry:p.kind==='landmark'?'emprise OSM réelle, sol IGN':'panneau holographique sur un mur réel',
      collision:'inchangée (bâtiment réel)',navigation:'inchangée',access:'point E devant la façade (retour sûr : aucun intérieur)',state:'actif',version:VERSION}));
  }
  function canonSection(){
    return {id:'hikari',title:'Passage Hikari · 光小路 (Cours Julien)',
      lead:'Le carrefour franco-japonais de 2197 : KŌSA, ses six branches, ses bornes, ses cafés et ses ateliers. La bible le place à Joliette/Vieux-Port ; le jeu le pose au Cours Julien, par choix de l’auteur.',
      source:'Source : bibles partagées (lots 08–11, contrat moderne lot 13), synthèse docs/BIBLE_JEU.md §11. Lieux de fiction posés sur des bâtiments réels ; illustrations interprétées.',
      entries:[
        {title:'Le quartier',status:'jeu',text:'Quatre cellules réelles (V52-MC-55, E02-S03, E03-S03, E03-S02) affichent « Passage Hikari · Cours Julien », l’écran de chargement du quartier et des panneaux bilingues (lieux, cafés, événements, pubs satiriques).'},
        {title:'KŌSA, faction culturelle',status:'jeu',text:'Réputation culturelle distincte du contrôle territorial (cinq paliers), six branches et leurs relations. Origine « Passage Hikari » possible. Aucun recrutement forcé ; la réputation ouvre des services et des objets, jamais la campagne.'},
        {title:'Seize lieux H01–H16 et seize cafés',status:'jeu',text:'Huit lieux recouvrent un bâtiment réel, les autres et huit cafés sont des enseignes sur des bâtiments réels ; huit cafés sont des salles d’un lieu. Fiche (touche E) et page Codex pour chacun.'},
        {title:'Huit habitants adultes',status:'jeu',text:'Aiko Laurent, Ren Sato, Yuna Mori, Kenji Vidal, Mei Tanaka, Haru Nakamura, Camille Ishikawa, Noa Fujimoto : un point de dialogue dans leur lieu, un arc suivi par leurs quêtes. Pas de modèle 3D dédié.'},
        {title:'Vingt quêtes (32 entrées de la bible)',status:'jeu',text:'HK01–12, HC01–10 et MX01–10 dédoublonnées en vingt contrats physiques, payés une seule fois, avec les alternatives de la bible.'},
        {title:'Cafés, collections, événements',status:'jeu',text:'Boucle de café (table ou comptoir, menu fictif, paiement unique, repos léger plafonné, souvenir, photo avec accord), capsule gratuite par jour et échange des doublons, neuf événements à horaires annoncés avec alternative.'},
        {title:'Bornes',status:'jeu',text:'Les bornes du catalogue arcade sont proposées dans leur lieu ; une borne non jouable reste une fiche. Une première réussite rapporte une fois KŌSA +1.'},
        {title:'Modes',status:'proposition',text:'Aucun système d’apparence du joueur n’existe : les 22 + 12 styles et leurs tenues sont un catalogue du Codex, sans tenue portable.'},
        {title:'Tranche intérieure, PNJ animés et mini-jeux de café',status:'proposition',text:'Les intérieurs, les PNJ en 3D et les mini-jeux de cuisine ou de pince propres au quartier ne sont pas construits : l’entrée d’un lieu ouvre une fiche et des dialogues.'}
      ]};
  }

  /* ---------------- browser runtime ---------------- */
  const g=name=>{try{return (0,eval)(name);}catch{return undefined;}};
  const soma=()=>root.__SOMA__;
  const S=()=>soma()?.state;
  const R={installed:{},errors:[],lastCell:null,points:[],arcadeSeen:typeof WeakSet==='function'?new WeakSet():null,arcadeCtx:null,visit:null,stands:{}};
  function err(e){if(R.errors.length<12)R.errors.push(String(e?.message||e));}
  function rec(){return normalize(S()?.flags?.[FLAG]);}
  function write(r){const s=S();if(!s)return;s.flags??={};s.flags[FLAG]=copy(normalize(r));}
  function persist(){try{g('save')?.();}catch(e){err(e);}}
  function say(t,sec=3){try{(root.announce||g('announce'))?.(t,sec);}catch{}}
  function show(title,lines,choices,meta,mood){const f=root.showDialogue||g('showDialogue');if(typeof f!=='function')return false;
    setTimeout(()=>{try{f(title,lines,choices,meta,mood);decorate(R.card);R.card=null;}catch(e){err(e);}},0);return true;}
  const F=()=>root.__SOMA_FACTIONS79__;
  function standing(k='kosa'){try{return F()?.standing?.(k)||{value:0,tier:'neutre',label:'Neutre'};}catch{return {value:0,tier:'neutre',label:'Neutre'};}}
  function adjust(k,d,why){try{if(F()?.adjust)return F().adjust(k,d,why);}catch(e){err(e);}return null;}
  function shift(){try{return F()?.priceShift?.(standing().value)||0;}catch{return 0;}}
  function refusal(){try{return F()?.serviceRefusal?.('kosa',standing().value)||'';}catch{return '';}}
  function cell(){return soma()?.zone?.v52CellId||null;}
  function here(){return inHikari(cell());}
  function v42(){return root.__SOMA_V42__;}
  function deck(){return v42()?.state?.()?.cyberdeck||null;}
  function arcade(){const a=root.__SOMA_ARCADE79__;return a&&typeof a.catalog==='function'&&typeof a.open==='function'?a:null;}
  function catalog(){try{const c=arcade()?.catalog();return Array.isArray(c)?c:[];}catch(e){err(e);return [];}}
  // Portrait card above the native dialogue choices (same place as the landmarks card).
  function decorate(card){
    document.getElementById('v79-hikari-card')?.remove();if(!card)return;
    const host=document.getElementById('dialogueChoices');if(!host)return;
    const el=document.createElement('div');el.id='v79-hikari-card';el.dataset.title=card.title||'';
    el.innerHTML=`${card.img?`<img alt="" src="${ART}${esc(card.img)}.webp">`:''}<div><b>${esc(card.name)}</b>${card.jp?` <span lang="ja">${esc(card.jp)}</span>`:''}<br><small>${esc(card.sub||'')}</small></div>`;
    for(const img of el.querySelectorAll('img'))img.onerror=()=>img.remove();
    host.before(el);
  }
  function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

  // ---- place positions (landmarks owner: E point and sign wall) ----
  function placeStand(id){
    if(R.stands[id]&&R.stands[id].zone===soma()?.zone)return R.stands[id].v;
    let v=null;
    try{const r=root.__SOMA_LANDMARKS79__?.list?.().find(l=>l.id==='hikari-'+id);const z=r?.zones?.find(q=>q.cell===r.cell&&q.stand&&q.sign);
      if(z)v={stand:z.stand,sign:z.sign,cell:r.cell};}catch(e){err(e);}
    if(v)R.stands[id]={zone:soma()?.zone,v};
    return v;
  }
  function slotPoint(z,placeId,offset){
    const s=placeStand(placeId);if(!s||z.v52CellId!==s.cell)return null;
    const t=[-s.sign.nz,s.sign.nx];
    for(const k of [offset,offset*1.4,offset*.7,-offset*1.6]){const x=s.stand[0]+t[0]*k,y=s.stand[1]+t[1]*k;
      if(!soma()?.blockedIn?.(z.id,x,y,.38))return [x,y];}
    return null;
  }

  // ---- quests (v20 CONTRACTS) ----
  function contractList(){const list=g('CONTRACTS');return Array.isArray(list)?list:null;}
  function contractObj(id){return contractList()?.find(c=>c.id===id)||null;}
  function cstate(id){return S()?.contracts?.[id]||{status:'available',step:0};}
  function track(){try{g('v20UpdateTrackedObjective')?.();}catch(e){err(e);}}
  function accept(id){
    const s=S(),c=contractObj(id),q=QUEST[id];if(!s||!c||!q)return {ok:false};
    if(cstate(id).status!=='available')return {ok:false,reason:'Ce dossier est déjà ouvert.'};
    const gate=questGate(rec(),s.contracts,q);if(gate){say(gate,4);return {ok:false,reason:gate};}
    s.contracts[id]={status:'active',step:0};s.trackedContract=id;persist();track();
    say(`Quête acceptée : ${q.title} · ${q.steps[0].label}`,4);return {ok:true};
  }
  function advance(id){
    const c=contractObj(id),before=cstate(id);if(!c||before.status!=='active')return {ok:false};
    try{g('advanceContract')?.(c);}catch(e){err(e);}
    const after=cstate(id),ok=after.step!==before.step||after.status!==before.status;
    if(ok&&after.status==='ready')say(`${QUEST[id].title} · rapportez-le à ${NPC[QUEST[id].giver].name} (${PLACE_BY_ID[NPC[QUEST[id].giver].place].name}).`,5);
    return {ok,state:after};
  }
  function submit(id){
    const s=S(),c=contractObj(id),q=QUEST[id],st=cstate(id);if(!s||!c||!q)return {ok:false};
    if(st.status!=='ready')return {ok:false,reason:'Les étapes ne sont pas terminées.'};
    const receipt=g('v20ContractReceipt');if(typeof receipt!=='function'||!receipt(c)){const r='Cette récompense a déjà été versée.';say(r,3);return {ok:false,reason:r};}
    st.status='done';s.credits+=q.reward;if(s.trackedContract===id)s.trackedContract=null;
    adjust('kosa',q.kosa||1,q.title);
    const b=BRANCH[q.branch];if(b.relation.district&&b.relation.delta)adjust(b.relation.district,b.relation.delta,q.title+' ('+b.name+')');
    const r=rec(),choices=r.quests[id]?.choices||{};
    for(const [i,o] of Object.entries(choices)){const opt=q.steps[i]?.options.find(x=>x.id===o);for(const [k,d] of opt?.deltas||[])adjust(k,d,q.title);}
    let out=r;if(q.item)out=grantItem(out,q.item);if(q.cosmetic&&!out.cosmetics.includes(q.cosmetic))out.cosmetics.push(q.cosmetic);
    write(out);checkSeries();persist();track();
    return {ok:true,reward:q.reward};
  }
  function questChoices(npcId){
    const out=[],s=S();
    for(const q of QUESTS){if(q.giver!==npcId)continue;const st=cstate(q.id);
      if(st.status==='available'){const gate=questGate(rec(),s?.contracts,q);
        out.push({label:`Quête — ${q.title}${gate?' (plus tard)':''}`,tone:'contrat',action:()=>setTimeout(()=>offerDialogue(q.id),0)});}
      else if(st.status==='ready')out.push({label:`Remettre — ${q.title}`,tone:'remise',action:()=>setTimeout(()=>handIn(q.id),0)});
    }
    return out;
  }
  function offerDialogue(id){
    const q=QUEST[id],n=NPC[q.giver],gate=questGate(rec(),S()?.contracts,q);
    R.card={name:n.name,img:n.portrait,sub:`${n.role} · ${n.age} ans · KŌSA · ${BRANCH[n.branch].name}`};
    show(q.title,[q.brief,...q.steps.map((s,i)=>`${i+1}. ${s.label} — ${(PLACE_BY_ID[s.place]||SIGN_BY_ID[s.place]).name}`),
      `Récompense : ${questRewardText(q)}`,`Bible : ${q.codes.join(' + ')}. Facultatif : refuser ne ferme rien.`,...(gate?[gate]:[])],
      [...(gate?[]:[{label:'Accepter',tone:'contrat',action:()=>{accept(id);}}]),{label:'Pas maintenant'}],`${n.name} · ${n.role}`,'QUÊTE');
  }
  function handIn(id){
    const q=QUEST[id],n=NPC[q.giver],r=submit(id);if(!r.ok)return;
    R.card={name:n.name,img:n.portrait,sub:`${n.role} · KŌSA · ${BRANCH[n.branch].name}`};
    show(q.title,[q.done,`Récompense : ${questRewardText(q)}`],[{label:'Fermer'}],`${n.name} · ${n.role}`,'QUÊTE · REMISE');
  }
  function proofDialogue(qid,stepIndex){
    const q=QUEST[qid],st=cstate(qid),step=q.steps[stepIndex];if(!q||!step)return;
    if(st.status!=='active'||st.step!==stepIndex){show(q.title,[st.status==='available'?`Cette étape fait partie de « ${q.title} », proposée par ${NPC[q.giver].name}.`:st.status==='done'?'Quête accomplie.':`L’étape en cours est ailleurs : ${q.steps[Math.min(st.step,q.steps.length-1)].label}.`],[{label:'Fermer'}],'KŌSA','QUÊTE');return;}
    const ctx=liveCtx(),choices=step.options.map(o=>{const why=optionRefusal(o,ctx);
      return {label:why?`${o.label} — indisponible`:o.label,tone:o.kind==='arcade'?'borne':o.kind==='pay'?'achat':'preuve',action:()=>chooseOption(qid,stepIndex,o.id)};});
    choices.push({label:'Plus tard'});
    show(q.title,[`Étape ${stepIndex+1}/${q.steps.length} · ${step.label}`,...(step.line?[step.line]:[]),
      ...step.options.map(o=>{const why=optionRefusal(o,ctx);return why?`${o.label} : ${why}`:'';}).filter(Boolean)],choices,`${NPC[q.giver].name} · ${q.codes.join(' + ')}`,'QUÊTE · PREUVE');
  }
  function liveCtx(){const s=S();return {credits:Number(s?.credits)||0,energy:Number(deck()?.energy)||0,dupes:duplicates(rec()).length,time:s?.time,
    arcadeOk:o=>catalog().some(e=>arcadeMatches(e,o))};}
  function chooseOption(qid,stepIndex,optId){
    const q=QUEST[qid],step=q.steps[stepIndex],o=step?.options.find(x=>x.id===optId),st=cstate(qid);
    if(!o||st.status!=='active'||st.step!==stepIndex)return {ok:false};
    const why=optionRefusal(o,liveCtx());if(why){say(why,4);return {ok:false,reason:why};}
    const commit=()=>{
      const s=S();
      if(o.kind==='pay'){if(!(s.credits>=o.cost)){say(`Crédits insuffisants (${o.cost}).`,3);return {ok:false};}s.credits-=o.cost;}
      if(o.kind==='energy'&&v42()?.debitEnergy?.(o.cost)!==true){say(`Charge cyberdeck insuffisante · ${o.cost} requise.`,3);return {ok:false};}
      let r=rec();
      if(o.kind==='dupe'){const d=spendDuplicate(r);if(!d.ok){say(d.reason,3);return {ok:false};}r=d.rec;}
      r.quests[qid]??={choices:{}};r.quests[qid].choices[stepIndex]=optId;write(r);
      const a=advance(qid);persist();
      if(a.ok)show(q.title,[o.line||step.line||'Étape validée.',a.state.status==='ready'?`Rapportez-le à ${NPC[q.giver].name}.`:`Suivant : ${q.steps[a.state.step].label} — ${(PLACE_BY_ID[q.steps[a.state.step].place]||SIGN_BY_ID[q.steps[a.state.step].place]).name}.`],[{label:'Fermer'}],'KŌSA','QUÊTE');
      return a;
    };
    if(o.kind==='arcade'){
      const entry=catalog().find(e=>arcadeMatches(e,o));if(!entry){say('Aucune borne jouable correspondante.',3);return {ok:false};}
      return openBorne(entry.id,{quest:qid,step:stepIndex,option:optId,commit});
    }
    return commit();
  }

  // ---- bornes (__SOMA_ARCADE79__) ----
  const BORNE_PAGE=12;
  const BORNE_AISLES=[['Rythme et danse',/^RH/],['Tir, course et combat',/^A(R|\d)/],['Pinces, lots et capsules',/^PR/],['Gacha et pinces géantes',/^GC/],['Jeux de cartes',/^CA/],['Jeux de Marseille',/^MA/],['Loisirs et salons',/^LO/]];
  function venueOf(entry){return SIGN_BY_ID[entry.venue]||CAFE[entry.venue]?entry.venue:'circuit-16';}
  function bornesAt(placeId){
    const rooms=roomsOf(placeId);
    return catalog().filter(e=>{const v=venueOf(e);return v===placeId||rooms.includes(v)||(CAFE[v]&&placeOfCafe(v)===placeId);});
  }
  function openBorne(id,ctx){
    const a=arcade();if(!a){say('Les bornes ne sont pas installées dans cette édition.',3);return {ok:false,reason:'arcade-absent'};}
    R.arcadeCtx={id,...(ctx||{})};
    let res;try{res=a.open(id,{onClose:onArcade,closeMenus:true});}catch(e){err(e);res={refusal:String(e?.message||e)};}
    if(res!==true){R.arcadeCtx=null;const why=res?.refusal||'Borne indisponible.';say(why,4);return {ok:false,reason:why};}
    return {ok:true};
  }
  function onArcade(result){
    if(!result||typeof result!=='object')return;
    if(R.arcadeSeen){if(R.arcadeSeen.has(result))return;R.arcadeSeen.add(result);}
    const ctx=R.arcadeCtx&&R.arcadeCtx.id===result.id?R.arcadeCtx:null;R.arcadeCtx=null;
    try{
      if(result.firstClear===true){const r=rec();
        if(!r.arcade.rewarded.includes(result.id)){r.arcade.rewarded.push(result.id);
          const series=SERIES.find(s=>s.id==='mascottes'),item=series.items[hash(result.id)%series.items.length].id;
          write(grantItem(r,item));adjust('kosa',1,'première réussite à une borne');persist();
          say(`Première réussite · KŌSA +1 · objet « ${ITEM[item].name} » (une seule fois par borne)`,5);}}
      if(ctx?.resume)setTimeout(ctx.resume,0);
      if(ctx?.commit&&result.completed===true)ctx.commit();
      else if(ctx?.commit)say('Partie non terminée : l’étape attend une partie complète, ou l’autre approche.',4);
    }catch(e){err(e);}
  }
  /* Salles de plus de BORNE_PAGE bornes : un rayon par famille du catalogue, pour que chaque borne soit au choix sur place. */
  function borneAisles(list){
    if(list.length<=BORNE_PAGE)return null;
    return BORNE_AISLES.map(([label,re])=>({label,list:list.filter(e=>re.test(e.code))})).filter(a=>a.list.length);
  }
  function borneDialogue(placeId,aisle){
    const p=SIGN_BY_ID[placeId],all=bornesAt(placeId),aisles=borneAisles(all),cur=aisles?.find(a=>a.label===aisle),list=cur?cur.list:aisles?[]:all,r=rec();
    const lines=[];
    if(cur)lines.push(cur.label);else if(placeId==='circuit-16')lines.push(p.floors);
    if(!arcade())lines.push('Les bornes de ce lieu sont décrites dans le Codex ; le module de bornes jouables n’est pas chargé dans cette édition.');
    else if(!all.length)lines.push('Aucune borne du catalogue n’est installée ici.');
    const choices=[...list].sort((x,y)=>(y.playable===true)-(x.playable===true)).map(e=>({label:`${e.title}${e.jp?' · '+e.jp:''} — ${e.genre}${e.playable?'':' (en restauration : fiche)'}${r.arcade.rewarded.includes(e.id)?' ✓':''}`,
      tone:e.playable?'borne':'fiche',action:()=>setTimeout(()=>{if(e.playable)openBorne(e.id);else borneSheet(e);},0)}));
    if(cur)choices.push({label:'Retour aux rayons',tone:'borne',action:()=>setTimeout(()=>borneDialogue(placeId),0)});
    else if(aisles)for(const a of aisles)choices.push({label:`${a.label} · ${a.list.length} bornes`,tone:'borne',action:()=>setTimeout(()=>borneDialogue(placeId,a.label),0)});
    if(placeId==='circuit-16'&&!cur){choices.push({label:'Capsule Hikari — capsule gratuite du jour (étage capture)',tone:'collection',action:()=>setTimeout(capsuleDialogue,0)});
      choices.push({label:'Comptoir d’échange des doublons',tone:'collection',action:()=>setTimeout(swapDialogue,0)});}
    choices.push({label:'Fermer'});
    lines.push('Mode libre gratuit : aucun jeton payant, aucun pari, aucune récompense aléatoire payante. Une première réussite par borne rapporte une fois KŌSA +1.');
    R.card={name:p.name,jp:p.jp,img:p.art,sub:`${p.code} · bornes`};
    show(`Bornes — ${p.name}`,lines,choices,'KŌSA · '+BRANCH[p.branch].name,'BORNES');
  }
  function borneSheet(e){
    R.card={name:e.title,jp:e.jp,img:e.art,sub:`${e.code} · ${e.genre}`};
    show(e.title,[e.summary||'',`Contrôleur : ${e.controller||'—'} · ${e.code}`,'Borne en restauration : présentée en fiche, elle n’est pas jouable.'],[{label:'Fermer'}],'Circuit 16','FICHE DE BORNE');
  }

  // ---- collections ----
  function checkSeries(){
    const r=rec();
    for(const s of SERIES){const p=seriesProgress(r,s.id);const key='series-'+s.id;
      if(p.complete&&!r.arcade.rewarded.includes(key)){r.arcade.rewarded.push(key);write(r);adjust('kosa',1,'collection complète : '+s.name);
        say(`Collection complète · ${s.name} · KŌSA +1 (une fois)`,5);}}
  }
  function capsuleDialogue(){
    const s=S(),day=dayOf(s),r=rec();
    if(r.capsule.day===day){show('Capsule Hikari',['Capsule du jour déjà prise. La suivante sera prête demain (heure de jeu).'],[{label:'Fermer'}],'Circuit 16 · étage capture','CAPSULE');return;}
    const choices=[];
    for(const se of SERIES.filter(x=>x.capsule)){const o=capsuleOffer(r,day,se.id);if(!o.ok)continue;
      choices.push({label:`${se.name} — capsule du jour : « ${ITEM[o.item].name} »`,tone:'collection',action:()=>{takeAndSay(day,o.item);}});}
    choices.push({label:'Choisir directement un objet manquant (sélection directe)',tone:'collection',action:()=>setTimeout(directDialogue,0)});
    choices.push({label:'Plus tard'});
    show('Capsule Hikari · ガチャ',['Une capsule gratuite par jour de jeu. Le contenu de chaque capsule est affiché avant de la prendre : aucun tirage caché, aucun achat.',
      'Catalogue complet et progression : Codex › Hikari · loisirs.'],choices,'Circuit 16 · étage capture (PR06)','CAPSULE');
  }
  function directDialogue(){
    const day=dayOf(S()),r=rec(),missing=SERIES.filter(x=>x.capsule).flatMap(se=>se.items.filter(it=>!(r.items[it.id]>0))).slice(0,10);
    show('Capsule Hikari · sélection directe',['Choisissez l’objet de votre capsule du jour.'],
      [...missing.map(it=>({label:`${it.name} (${SERIES.find(x=>x.id===ITEM[it.id].series).name})`,tone:'collection',action:()=>{takeAndSay(day,it.id);}})),{label:'Plus tard'}],'Circuit 16','CAPSULE');
  }
  function takeAndSay(day,item){const t=takeCapsule(rec(),day,item);if(!t.ok){say(t.reason,3);return;}write(t.rec);checkSeries();persist();say(`Capsule ouverte · « ${ITEM[item].name} »`,4);}
  function swapDialogue(){
    const r=rec(),choices=[];
    for(const d of duplicates(r).filter(x=>x.extra>=CONFIG.dupesForSwap)){const se=SERIES.find(s=>s.id===ITEM[d.id].series);
      for(const it of se.items.filter(it=>!(r.items[it.id]>0)).slice(0,3))
        choices.push({label:`${CONFIG.dupesForSwap} × « ${ITEM[d.id].name} » → « ${it.name} »`,tone:'échange',action:()=>{const x=swap(rec(),d.id,it.id);if(!x.ok){say(x.reason,3);return;}write(x.rec);checkSeries();persist();say(`Échange · « ${it.name} » rejoint votre collection`,4);}});}
    choices.push({label:'Fermer'});
    show('Comptoir d’échange',[choices.length>1?'Échange déterministe des doublons, dans la même série.':`Il faut ${CONFIG.dupesForSwap} doublons d’un même objet pour un échange.`],choices,'Circuit 16','ÉCHANGE');
  }

  // ---- cafés: the bible loop ----
  function cafeDialogue(id){
    const c=CAFE[id],s=S();if(!c||!s)return false;
    const why=refusal();if(why){say(why,4);return false;}
    const staff=staffOnDuty(c,s.time);
    R.visit={cafe:id,paid:false,photo:false,activity:false,order:null,n:(rec().cafes.visits[id]||0)+1};
    R.card={name:c.name,jp:c.jp,img:c.art,sub:`${c.codes.join(' · ')} · ${c.theme}`};
    show(c.name,[`${c.theme[0].toUpperCase()+c.theme.slice(1)}. ${staff[0]} (${staff[1]}) vous accueille.`,c.note],
      [{label:'S’asseoir à une table',tone:'café',action:()=>setTimeout(()=>menuDialogue(id,'table'),0)},
       {label:'Se mettre au comptoir',tone:'café',action:()=>setTimeout(()=>menuDialogue(id,'comptoir'),0)},{label:'Repartir'}],c.name,'CAFÉ');
    return true;
  }
  function menuDialogue(id,seat){
    const c=CAFE[id],sh=shift();
    show(c.name,[`Installé${seat==='table'?' à une table':' au comptoir'}. La carte (prix fictifs, en crédits${sh?`, ajustés par votre réputation KŌSA ${sh>0?'+':''}${Math.round(sh*100)} %`:''}) :`,
      ...c.menu.map(m=>`· ${m.name}${m.veg?' (végétal)':''} — ${priceWith(m.price,sh)} cr`),'Rien n’est obligatoire : on peut aussi regarder la carte et repartir.'],
      [...c.menu.map(m=>({label:`Commander — ${m.name} (${priceWith(m.price,sh)} cr)`,tone:'café',action:()=>{order(id,m);}})),{label:'Regarder la carte et repartir'}],c.name,'MENU');
  }
  function order(id,m){
    const s=S(),v=R.visit,c=CAFE[id],price=priceWith(m.price,shift());
    if(!v||v.cafe!==id||v.paid)return {ok:false};
    if(!(s.credits>=price)){say(`Crédits insuffisants (${price}).`,3);return {ok:false};}
    s.credits-=price;v.paid=true;v.order=m.name;persist();
    setTimeout(()=>tableDialogue(id,`${m.name} arrive. Payé une fois : ${price} crédits.`),0);
    return {ok:true,price};
  }
  function tableDialogue(id,first){
    const c=CAFE[id],v=R.visit,s=S(),staff=staffOnDuty(c,s.time);if(!v)return;
    const choices=[];
    const games=catalog().filter(e=>e.playable&&(c.arcade?c.arcade.includes(e.code):e.venue===id));
    const play=e=>openBorne(e.id,{resume:()=>tableDialogue(id,'Partie terminée : vous revenez à votre table.')});
    if(games.length||!v.activity)choices.push({label:'Activité facultative',tone:'café',action:()=>{v.activity=true;
      if(games.length===1)play(games[0]);else if(!games.length)setTimeout(()=>tableDialogue(id,c.activity),0);
      else setTimeout(()=>show(c.name,[c.activity],[...games.map(e=>({label:`${e.title}${e.jp?' · '+e.jp:''} — ${e.genre}`,tone:'borne',action:()=>setTimeout(()=>play(e),0)})),
        {label:'Revenir à la table',tone:'café',action:()=>setTimeout(()=>tableDialogue(id),0)}],c.name,'CAFÉ'),0);}});
    if(!v.photo)choices.push({label:'Demander une photo souvenir (avec accord)',tone:'café',action:()=>{v.photo=true;
      const ok=photoConsent(id,v.n);if(ok){const r=rec();r.cafes.photos++;write(r);persist();}
      setTimeout(()=>tableDialogue(id,ok?`${staff[0]} accepte la photo et choisit la pose. Elle reste dans votre album local.`:`${staff[0]} décline poliment : « Pas de photo aujourd’hui. » C’est son droit ; personne n’insiste.`),0);}});
    choices.push({label:'Discuter',tone:'café',action:()=>setTimeout(()=>tableDialogue(id,rumor(id)),0)});
    choices.push({label:'Finir et partir',tone:'café',action:()=>setTimeout(()=>leaveCafe(id),0)});
    show(c.name,[first||'',`${staff[0]}, ${staff[1]}.`],choices,c.name,'CAFÉ');
  }
  function rumor(id){
    const s=S(),open=QUESTS.filter(q=>cstate(q.id).status==='available'&&!questGate(rec(),s?.contracts,q));
    const ev=EVENTS[hash(id+dayOf(s))%EVENTS.length];
    const q=open[hash(id)%Math.max(1,open.length)];
    return `${q?`« ${NPC[q.giver].name} cherche de l’aide : ${q.title}. » `:''}« Ce soir ou demain : ${eventLabel(ev)}, ${SIGN_BY_ID[ev.place].name}. »`;
  }
  function leaveCafe(id){
    const s=S(),v=R.visit,c=CAFE[id];if(!v||v.cafe!==id)return;R.visit=null;
    const lines=[];let r=rec();
    if(v.paid){r.cafes.visits[id]=(r.cafes.visits[id]||0)+1;
      const rest=restPlan(r,dayOf(s),id);r=rest.rec;
      if(rest.ok){s.tension=clamp((s.tension||0)-rest.tension,0,100);lines.push(`Repos léger : tension −${rest.tension}.`);}else lines.push(rest.reason);
      if(!r.cafes.souvenirs.includes(id)){r.cafes.souvenirs.push(id);lines.push(`Souvenir : un sous-verre du ${c.name} rejoint votre collection.`);}
    }else lines.push('Vous repartez sans rien commander. On vous dit à bientôt quand même.');
    write(r);persist();
    show(c.name,lines,[{label:'Fermer'}],c.name,'CAFÉ');
  }

  // ---- events ----
  function eventsAt(placeId){return EVENTS.filter(e=>e.place===placeId);}
  function attend(evId,live){
    const ev=EVENT[evId],s=S();if(!ev||!s)return {ok:false};
    const now=inWindow(ev,s.time);if(live&&!now)return {ok:false,reason:'Hors horaire.'};
    let r=rec();const first=!r.events.seen.includes(evId);
    if(first){r.events.seen.push(evId);r=grantItem(r,ev.item);}
    if(live&&!r.events.live.includes(evId)){r.events.live.push(evId);if(ev.cosmetic&&!r.cosmetics.includes(ev.cosmetic))r.cosmetics.push(ev.cosmetic);}
    write(r);if(first)adjust('kosa',1,ev.name);checkSeries();persist();
    return {ok:true,first,live};
  }
  function eventDialogue(evId){
    const ev=EVENT[evId],s=S(),live=inWindow(ev,s?.time),r=rec();
    const lines=[eventLabel(ev),live?'L’événement a lieu maintenant.':`Événement manqué ou à venir. Alternative : ${ev.alt}`,
      r.events.seen.includes(evId)?'Vous y avez déjà participé : le souvenir et la réputation ne se gagnent qu’une fois.':`Première participation : KŌSA +1 et « ${ITEM[ev.item].name} ».`];
    show(ev.name,lines,[{label:live?'Participer':'Prendre l’alternative',tone:'événement',action:()=>{const a=attend(evId,live);if(a.ok)say(`${ev.name}${a.first?' · KŌSA +1 · souvenir':''}${live?' · en direct':' · alternative'}`,4);}},{label:'Plus tard'}],SIGN_BY_ID[ev.place].name,'ÉVÉNEMENT');
  }

  // ---- NPCs ----
  function arcStage(n){const done=QUESTS.filter(q=>q.giver===n.id&&cstate(q.id).status==='done').length,total=QUESTS.filter(q=>q.giver===n.id).length;
    return {done,total,line:n.lines[done===0?0:done<total?1:2]};}
  function npcDialogue(id){
    const n=NPC[id];if(!n)return false;const a=arcStage(n),r=rec();r.talks[id]=(r.talks[id]||0)+1;write(r);
    R.card={name:n.name,img:n.portrait,sub:`${n.age} ans · ${n.role} · KŌSA · ${BRANCH[n.branch].name}`};
    const choices=[...questChoices(id),...serviceChoices(n.place),{label:'Fermer'}];
    show(n.name,[a.line,`Arc : ${n.arc} — ${a.done}/${a.total} quêtes accomplies.`,`Réputation KŌSA : ${standing().value>0?'+':''}${standing().value} · ${standing().label}. KŌSA ne recrute personne ; aider reste un choix.`],
      choices,`${n.role} · ${PLACE_BY_ID[n.place].name}`,'HABITANT');
    return true;
  }
  // Reputation opens services and cosmetics, never the campaign.
  function serviceChoices(placeId){
    const out=[],s=S(),st=standing();
    if(placeId==='clinique-kintsugi'||placeId==='atelier-hikari'){
      const missing=clamp(100-(Number(s?.armor)||0),0,100),cost=priceWith(Math.max(CONFIG.repairMin,Math.ceil(missing*CONFIG.repairArmor)),shift());
      if(st.value>=2&&missing>=1)out.push({label:`Ajuster prothèses et blindage — ${cost} cr (KŌSA Favorable)`,tone:'service',action:()=>{
        if(!(S().credits>=cost)){say(`Crédits insuffisants (${cost}).`,3);return;}S().credits-=cost;S().armor=100;persist();say(`Clinique Kintsugi · blindage remis à neuf · ${cost} crédits`,4);}});
    }
    if(placeId==='maison-des-saisons'&&st.value>=2){const day=dayOf(s),done=rec().services.teaDay===day;
      if(!done)out.push({label:'Cérémonie du thé (KŌSA Favorable, une fois par jour)',tone:'service',action:()=>{
        const r=rec();if(r.services.teaDay===dayOf(S()))return;r.services.teaDay=dayOf(S());write(r);
        S().memory=clamp((S().memory||0)+CONFIG.teaMemory,0,100);S().tension=clamp((S().tension||0)-CONFIG.teaTension,0,100);persist();
        say(`Maison des Saisons · mémoire +${CONFIG.teaMemory} · tension −${CONFIG.teaTension}`,4);}});}
    if(st.value>=5&&!rec().cosmetics.includes('echarpe-deux-rives'))out.push({label:'Recevoir l’écharpe des Deux Rives (KŌSA Allié)',tone:'service',action:()=>{
      const r=rec();if(!r.cosmetics.includes('echarpe-deux-rives')){r.cosmetics.push('echarpe-deux-rives');write(r);persist();say('Écharpe des Deux Rives · objet de collection (Codex)',4);}}});
    return out;
  }

  // ---- landmarks, billboards, codex, bible, netrun registration ----
  function branchFaction(b){return {faction:'KŌSA · '+b.name,accent:b.accent,contact:b.contact,role:b.fn,portrait:b.portrait,poster:'affiche-kosa'};}
  function placeLines(lm){
    const p=SIGN_BY_ID[lm.id.replace(/^hikari-/,'')];if(!p)return [];
    const out=[`${p.code} · ${p.gameplay} · KŌSA, branche ${BRANCH[p.branch].name}.`];
    const npcs=NPCS.filter(n=>n.place===p.id);if(npcs.length)out.push('Habitant : '+npcs.map(n=>`${n.name}, ${n.role}`).join(' ; ')+'.');
    const rooms=roomsOf(p.id).map(id=>CAFE[id]);if(rooms.length)out.push('Café : '+rooms.map(c=>`${c.name} (${c.codes.join(' · ')})`).join(' ; ')+'.');
    for(const ev of eventsAt(p.id))out.push('Événement : '+eventLabel(ev)+(inWindow(ev,S()?.time)?' — en cours.':'.'));
    if(bornesAt(p.id).length)out.push(`Bornes : ${bornesAt(p.id).length} au catalogue.`);
    out.push(`Page Codex : Codex › Passage Hikari › ${p.name}.`);
    return out;
  }
  function placeChoices(lm){
    const p=SIGN_BY_ID[lm.id.replace(/^hikari-/,'')];if(!p)return [];
    const out=[];
    for(const n of NPCS.filter(x=>x.place===p.id))out.push({label:`Parler à ${n.name}`,tone:'habitant',action:()=>setTimeout(()=>npcDialogue(n.id),0)});
    for(const id of roomsOf(p.id))out.push({label:`Entrer — ${CAFE[id].name}`,tone:'café',action:()=>setTimeout(()=>cafeDialogue(id),0)});
    if(bornesAt(p.id).length||p.id==='circuit-16')out.push({label:'Bornes',tone:'borne',action:()=>setTimeout(()=>borneDialogue(p.id),0)});
    for(const ev of eventsAt(p.id))out.push({label:`Événement — ${ev.name}`,tone:'événement',action:()=>setTimeout(()=>eventDialogue(ev.id),0)});
    out.push(...serviceChoices(p.id));
    return out;
  }
  function registerAll(){
    const L=root.__SOMA_LANDMARKS79__,B=root.__SOMA_BILLBOARDS79__,C=root.__SOMA_CODEX79__,BI=root.__SOMA_BIBLE79__,N=root.__SOMA_NETRUN79__,I=R.installed;
    if(L?.register&&!I.landmarksTried){I.landmarksTried=true;
      const fac=Object.fromEntries(BRANCHES.map(b=>[b.key,branchFaction(b)]));let ok=0;I.placeErrors=[];
      for(const p of SIGNS){try{L.register([{id:'hikari-'+p.id,district:p.branch,name:p.name,jp:p.jp,style:p.style||'civic',art:p.art,target:p.target,
        realName:p.realName,cell:p.cell,zone:zoneOf(p.cell),dive:false,signOnly:p.kind!=='landmark',lore:p.lore,
        choices:placeChoices,lines:placeLines,ops:lm=>contractRows(lm.id.replace(/^hikari-/,''),S()?.contracts)}],fac);ok++;}
        catch(e){I.placeErrors.push(p.id+': '+String(e?.message||e));}}
      I.landmarks=ok;
    }
    if(B?.registerPool&&!I.billboards)try{
      B.registerPool('hikari',POOL.slice());
      const exclude=SIGNS.map(p=>p.target);
      for(const c of CELLS)B.registerCells([c],'hikari',8,{images:CELL_IMAGES[c].slice(),exclude});
      I.billboards=true;}catch(e){err(e);}
    if(C?.registerFactions&&!I.codex)try{
      C.registerFactions({id:'hikari',label:'Passage Hikari · 光小路',factions:[{key:'kosa',faction:KOSA.full,jp:KOSA.jp,place:'Passage Hikari · Cours Julien',
        accent:KOSA.accent,contact:KOSA.contact,role:KOSA.role,poster:KOSA.poster,portrait:KOSA.portrait,logo:KOSA.logo,lore:KOSA.lore,extraHTML:codexKosa}]});
      C.registerPage({id:'hikari',label:'Passage Hikari',small:'lieux, cafés et overlay',render:codexPlaces});
      C.registerPage({id:'hikari-quetes',label:'Hikari · quêtes',small:'HK, HC, MX',render:codexQuests});
      C.registerPage({id:'hikari-loisirs',label:'Hikari · loisirs',small:'agenda, bornes, collections',render:codexLeisure});
      C.registerPage({id:'hikari-mode',label:'Hikari · mode',small:'catalogue (proposition)',render:codexFashion});
      C.registerLoading(loadingFor);I.codex=true;}catch(e){err(e);}
    if(BI?.addCanonSection&&!I.canon)try{BI.addCanonSection(canonSection());I.canon=true;
      I.sheets=QUESTS.filter(q=>BI.missionSheet?.(sheetSpec(q))?.ok===true).length;}catch(e){err(e);}
    if(N?.registerEffects&&!I.netrun)try{N.registerEffects(t=>counterEffects(t?.baseImage));I.netrun=true;}catch(e){err(e);}
  }
  function codexKosa(){
    const r=rec(),st=standing();
    return `<p><b>Réputation culturelle</b> · distincte du contrôle territorial. KŌSA ouvre des services (Favorable : ajustement de prothèses à la Clinique Kintsugi et à l’Atelier Hikari, cérémonie du thé à la Maison des Saisons ; Allié : écharpe des Deux Rives) et des objets de collection. Elle ne verrouille jamais la campagne et ne recrute personne.</p>
<h4>Six branches</h4><ul class="hk-branches">${BRANCHES.map(b=>`<li><img alt="" src="${ART}${b.logo}.webp"><div><b style="color:${b.accent}">${esc(b.name)}</b> <span lang="ja">${esc(b.jp)}</span><br><small>${esc(b.fn)} · ${esc(b.relation.label)} · contact : ${esc(b.contact)}</small></div></li>`).join('')}</ul>
<h4>Habitants</h4><ul class="hk-npcs">${NPCS.map(n=>{const a=arcStage(n);return `<li><img alt="" src="${ART}${n.portrait}.webp"><div><b>${esc(n.name)}</b>, ${n.age} ans · ${esc(n.role)}<br><small>${esc(PLACE_BY_ID[n.place].name)} · arc : ${esc(n.arc)} (${a.done}/${a.total})</small></div></li>`;}).join('')}</ul>
<p><small>Votre réputation : ${st.value>0?'+':''}${st.value} · ${esc(st.label)} · objets : ${Object.keys(r.items).length} · cosmétiques : ${r.cosmetics.length}.</small></p>`;
  }
  function codexPlaces(){
    const list=root.__SOMA_LANDMARKS79__?.list?.()||[];
    const row=p=>{const l=list.find(x=>x.id==='hikari-'+p.id),z=l?.zones?.find(q=>q.cell===p.cell&&q.stand);
            return `<section id="hk-${p.id}"><h4 style="color:${BRANCH[p.branch].accent}">${esc(p.code)} · ${esc(p.name)} <span lang="ja">${esc(p.jp)}</span></h4>
<p>${esc(p.lore)}</p><p><small>${p.kind==='landmark'?'Recouvre':'Enseigne sur'} : ${esc(p.realName)} (${esc(p.target)}) · cellule ${esc(p.cell)} · ${z?`point E à (${z.stand[0].toFixed(1)} ; ${z.stand[1].toFixed(1)}) m, repère local de la cellule`:'point E calculé à la construction de la cellule'} · branche ${esc(BRANCH[p.branch].name)}</small></p>
${roomsOf(p.id).map(id=>{const c=CAFE[id];return `<p><b>${esc(c.name)}</b> <span lang="ja">${esc(c.jp)}</span> · ${esc(c.codes.join(' · '))} — ${esc(c.theme)}. ${esc(c.note)}<br><small>Carte : ${c.menu.map(m=>esc(m.name)+' '+m.price+' cr').join(' · ')}</small></p>`;}).join('')}</section>`;};
    return `<h3>Passage Hikari · 光小路</h3><p>Overlay fictionnel 2197 sur quatre cellules réelles du Cours Julien et de Notre-Dame-du-Mont. La bible situe le quartier à Joliette/Vieux-Port ; l’auteur du jeu l’a déplacé ici. Aucune source OSM ou IGN n’est modifiée : huit lieux remplacent le rendu d’un bâtiment réel (même emprise, même collision), seize enseignes sont posées sur des bâtiments réels qui restent affichés.</p>
${SIGNS.filter(p=>PLACE_BY_ID[p.id]).map(row).join('')}<h4>Cafés à enseigne propre</h4>${SIGNS.filter(p=>!PLACE_BY_ID[p.id]).map(row).join('')}
<h4>Dédoublonnage des cafés</h4><p>CF01–16 et MF01–12 (28 entrées) deviennent 16 cafés : ${CAFES.map(c=>`${esc(c.name)} (${c.codes.join(', ')})`).join(' ; ')}.</p>
<h4>Registre d’overlay</h4><table class="hk-table"><tr><th>Id</th><th>Cellule</th><th>Ancre OSM</th><th>Opération</th></tr>${overlayEntries().map(o=>`<tr><td>${esc(o.id)}</td><td>${esc(o.cell)}</td><td>${esc(o.anchor)}</td><td>${esc(o.operation)}</td></tr>`).join('')}</table>
<p class="note">Provenance : fiction 2197 (bibles partagées, lots 08–11). Collision et navigation inchangées ; aucun intérieur : la touche E ouvre une fiche, sans changement de zone.</p>`;
  }
  function codexQuests(){
    const s=S(),BI=root.__SOMA_BIBLE79__;
    const items=QUESTS.map(q=>{const st=cstate(q.id),sheet=BI?.missionSheet?.(sheetSpec(q));
      const status={available:'proposée',active:`en cours (étape ${st.step+1}/${q.steps.length})`,ready:'à remettre',done:'accomplie'}[st.status]||st.status;
      return `<li><b>${esc(q.title)}</b> · ${esc(q.codes.join(' + '))} · ${esc(NPC[q.giver].name)} · <i>${status}</i>
<details><summary>Fiche de mission</summary>${sheet?.ok?sheet.html:'<p>Fiche indisponible.</p>'}</details></li>`;}).join('');
    return `<h3>Passage Hikari · quêtes</h3><p>Les 32 quêtes et événements de la bible (HK01–12, HC01–10, MX01–10) sont dédoublonnés en ${QUESTS.length} contrats physiques, payés une seule fois. Toutes sont facultatives.</p><ol>${items}</ol>
<p class="note">Couverture : ${BIBLE_QUEST_IDS.map(id=>`${id} → ${esc(QUESTS.find(q=>q.codes.includes(id))?.title||'—')}`).join(' · ')}.</p>`;
  }
  function codexLeisure(){
    const r=rec(),s=S(),list=catalog();
    const series=SERIES.map(se=>{const p=seriesProgress(r,se.id);return `<li><img alt="" src="${ART}${esc(se.art)}.webp"><b>${esc(se.name)}</b> ${p.owned}/${p.total}${se.capsule?'':' (défis et quêtes seulement)'}<br><small>${se.items.map(it=>`${r.items[it.id]>0?'✓':'·'} ${esc(it.name)}${r.items[it.id]>1?' ×'+r.items[it.id]:''}`).join(' · ')}</small></li>`;}).join('');
    const ev=EVENTS.map(e=>`<li><img alt="" src="${ART}${esc(e.art)}.webp"><b>${esc(e.name)}</b> · ${hourLabel(e.from)} – ${hourLabel(e.to)} · ${esc(SIGN_BY_ID[e.place].name)}${inWindow(e,s?.time)?' · <b>en cours</b>':''}${r.events.seen.includes(e.id)?' · ✓':''}<br><small>Si manqué : ${esc(e.alt)}</small></li>`).join('');
    const bornes=list.length?list.map(e=>`<li>${e.art?`<img alt="" src="${ART}${esc(e.art)}.webp">`:''}<b>${esc(e.title)}</b> ${e.jp?`<span lang="ja">${esc(e.jp)}</span>`:''} · ${esc(e.code)} · ${esc(e.genre)} · ${esc((SIGN_BY_ID[venueOf(e)]||CAFE[venueOf(e)])?.name||e.venue)}${e.playable?'':' · en restauration (fiche)'}${r.arcade.rewarded.includes(e.id)?' · ✓ première réussite':''}</li>`).join(''):'<li>Module de bornes absent de cette édition.</li>';
    return `<h3>Passage Hikari · loisirs</h3>
<h4>Agenda (heure de jeu, chaque jour)</h4><ul class="hk-bornes">${ev}</ul>
<h4>Bornes</h4><ul class="hk-bornes">${bornes}</ul>
<h4>Collections</h4><p>Capsule gratuite une fois par jour au Circuit 16 (contenu affiché avant de la prendre, ou sélection directe), échange de ${CONFIG.dupesForSwap} doublons contre un objet manquant de la même série, objets des quêtes et événements. Aucun achat, aucun tirage payant, aucun avantage de combat. Une collection complète rapporte une fois KŌSA +1.</p><ul class="hk-bornes">${series}</ul>
<h4>Cafés visités</h4><p>${r.cafes.souvenirs.length}/${CAFES.length} souvenirs · ${r.cafes.photos} photo(s) avec accord · cosmétiques : ${r.cosmetics.map(c=>esc(COSMETICS[c])).join(', ')||'aucun'}.</p>`;
  }
  function codexFashion(){
    const look=(l,outfits)=>`<li>${l.art?`<img alt="Planche ${esc(l.name)}" src="${ART}${l.art}.webp">`:''}<b>${esc(l.name)}</b> — ${esc(l.silhouette)}${l.adaptation?` · 2197 : ${esc(l.adaptation)}`:''}<br><small>Tenues (proposition) : ${outfits.join(', ')}.</small></li>`;
    return `<h3>Passage Hikari · mode</h3><p><b>Proposition.</b> Le jeu n’a aucun système d’apparence ni de tenue pour le joueur ou les PNJ : ce catalogue décrit les styles de la bible, il ne donne aucune tenue portable. Styles accessibles à tous genres et origines, personnages adultes ; la mode Lolita est distincte de toute sexualisation ; les costumes ne donnent aucune capacité.</p>
<h4>Modes japonaises futuristes (22 styles × 4 tenues, lot 08)</h4><ul class="hk-looks">${LOOKS.map(l=>look(l,OUTFITS_JP)).join('')}</ul>
<h4>Modes locales et hybrides (12 styles × 4 tenues, lot 11)</h4><ul class="hk-looks">${LOCAL_LOOKS.map(l=>look(l,OUTFITS_FR)).join('')}</ul>
<h4>Tenues liées aux bornes (lot 09, à rapprocher des précédentes)</h4><p>${ARCADE_LOOKS.join(' · ')}.</p>
<h4>Uniformes maid et butler hybrides (lot 11)</h4><ul class="hk-looks"><li><img alt="Planche Uniformes maid et butler hybrides" src="${ART}mode-uniforme-maison.webp"><b>Uniformes maid et butler hybrides</b> — dentelle, tablier, motifs maritimes, versions non genrées, employés adultes.</li></ul>
<p class="note">Dédoublonnage : Haori urbain (lot 08) et Haori du Mistral (lot 11), Techwear Tokyo et Techwear Mistral, Gothic Lolita et Lolita des Deux Rives, Ouji et Ouji phocéen sont des variantes proches ; les variantes de couleur ne sont pas de nouveaux modèles.</p>`;
  }
  function loadingFor(title){
    const name=String(title||'').split(' · ').slice(1).join(' · ');let target=null;
    if(name){try{R.catalog??=JSON.parse(document.getElementById('soma-v62-catalog')?.textContent||'{}');
      target=(R.catalog.pois||[]).find(p=>p.name===name)?.cellId||null;}catch{R.catalog={};}}
    const c=target||cell();if(!inHikari(c))return null;
    return {image:ART+'chargement-hikari.webp',tip:'Passage Hikari · 光小路 : KŌSA est un carrefour, pas une enclave. Bornes, cafés et ateliers sont ouverts à tous.'};
  }

  // ---- interactables in the real cells ----
  function wantedPoints(z){
    const out=[];if(!inHikari(z.v52CellId))return out;
    for(const n of NPCS){const p=PLACE_BY_ID[n.place];if(p.cell!==z.v52CellId)continue;const q=slotPoint(z,p.id,3.2);
      if(q)out.push({id:'hikari79-npc-'+n.id,type:'hikari79Npc',npcId:n.id,x:q[0],z:q[1],label:`Parler — ${n.name} (${p.name})`});}
    for(const p of SIGNS){if(p.cell!==z.v52CellId||!(bornesAt(p.id).length||p.id==='circuit-16'))continue;const q=slotPoint(z,p.id,-3.2);
      if(q)out.push({id:'hikari79-bornes-'+p.id,type:'hikari79Bornes',placeId:p.id,x:q[0],z:q[1],label:`Bornes — ${p.name}`});}
    const s=S();
    for(const ev of EVENTS){const p=SIGN_BY_ID[ev.place];if(p.cell!==z.v52CellId||!inWindow(ev,s?.time))continue;const q=slotPoint(z,p.id,6.4);
      if(q)out.push({id:'hikari79-event-'+ev.id,type:'hikari79Event',eventId:ev.id,x:q[0],z:q[1],label:`Événement en cours — ${ev.name}`});}
    for(const q of QUESTS){const st=cstate(q.id);if(st.status!=='active')continue;const step=q.steps[st.step],p=SIGN_BY_ID[step.place];
      if(p.cell!==z.v52CellId)continue;const pt=slotPoint(z,p.id,-6.4);
      if(pt)out.push({id:'hikari79-proof-'+q.id,type:'hikari79Proof',questId:q.id,step:st.step,x:pt[0],z:pt[1],label:`${q.title} — ${step.label}`});}
    return out;
  }
  function syncPoints(){
    const z=soma()?.zone;if(!z?.interactables)return;
    const want=z.v52District?wantedPoints(z):[],idset=new Set(want.map(o=>o.id));
    z.interactables=z.interactables.filter(o=>!/^hikari79/.test(o.type||'')||idset.has(o.id));
    for(const o of want){const old=z.interactables.find(x=>x.id===o.id);if(old)Object.assign(old,o);else z.interactables.push(o);}
    R.points=want;
  }
  // ---- HUD ----
  let banner=null;
  function hud(){
    const title=document.getElementById('zoneTitle');
    if(!banner&&title){banner=document.createElement('div');banner.id='v79-hikari-banner';banner.setAttribute('role','status');banner.hidden=true;
      banner.innerHTML=`<b lang="ja">${JP}</b> <span>PASSAGE HIKARI · Cours Julien</span>`;title.before(banner);}
    const on=here();if(banner)banner.hidden=!on;
    const c=cell();
    if(c!==R.lastCell){if(on&&!inHikari(R.lastCell))say(`Passage Hikari · ${JP} · Cours Julien — KŌSA, carrefour des deux rives`,4);R.lastCell=c;}
    if(document.getElementById('dialogueTitle')?.offsetParent===null)document.getElementById('v79-hikari-card')?.remove();
  }
  // ---- wrappers over native owners ----
  function installGlobal(name,make){
    const base=g(name);if(typeof base!=='function')return false;
    root.__hikari79wrap=make(base);try{(0,eval)(`${name}=globalThis.__hikari79wrap`);}finally{delete root.__hikari79wrap;}
    return g(name)!==base;
  }
  // Native desks and step markers never list the Hikari quests: they live at the Hikari places.
  function hideOwn(fn){return function(...args){
    const list=contractList();if(!list)return fn.apply(this,args);
    const removed=[];for(let i=list.length-1;i>=0;i--)if(QUEST[list[i].id])removed.unshift([i,...list.splice(i,1)]);
    try{return fn.apply(this,args);}finally{for(const [i,c] of removed)list.splice(i,0,c);}
  };}
  function registerContracts(){
    const list=contractList();if(!list)return false;
    for(const q of QUESTS)if(!list.some(x=>x.id===q.id))list.push(contractDef(q));
    return true;
  }
  function install(){
    const I=R.installed;
    I.contracts=registerContracts();
    I.desk=installGlobal('contractDeskDialogue',hideOwn);
    I.populate=installGlobal('populate',hideOwn);
    I.object=installGlobal('objectDialogue',base=>function(o,...rest){
      try{
        if(o?.type==='hikari79Npc'){npcDialogue(o.npcId);return;}
        if(o?.type==='hikari79Bornes'){borneDialogue(o.placeId);return;}
        if(o?.type==='hikari79Event'){eventDialogue(o.eventId);return;}
        if(o?.type==='hikari79Proof'){proofDialogue(o.questId,o.step);return;}
      }catch(e){err(e);return;}
      return base.call(this,o,...rest);});
    registerAll();
  }
  const CSS=`#v79-hikari-banner{font:600 12px/1.35 system-ui,sans-serif;letter-spacing:.08em;margin-bottom:3px;padding:2px 8px;border-left:3px solid #7fd6ff;
 background:linear-gradient(90deg,#1a0f2acc,#06121a99);color:#e8f6ff}
#v79-hikari-banner b{font:700 13px "Noto Sans CJK JP","IPAGothic","WenQuanYi Zen Hei",system-ui,sans-serif;color:#ff5fa2;margin-right:6px}
#v79-hikari-banner[hidden]{display:none}
#v79-hikari-card{display:flex;gap:12px;align-items:center;margin:6px 0 10px;padding:8px;border-left:3px solid #7fd6ff;background:#06121acc}
#v79-hikari-card img{width:84px;height:84px;object-fit:cover;border:1px solid #7fd6ff}
#v79-codex .hk-branches,#v79-codex .hk-npcs,#v79-codex .hk-bornes,#v79-codex .hk-looks{list-style:none;padding-left:0}
#v79-codex .hk-branches li,#v79-codex .hk-npcs li{display:flex;gap:10px;align-items:center}
#v79-codex .hk-branches img,#v79-codex .hk-npcs img{width:48px;height:48px;object-fit:cover}
#v79-codex .hk-bornes img{width:96px;height:64px;object-fit:cover;vertical-align:middle;margin-right:8px}
#v79-codex .hk-looks img{width:120px;height:80px;object-fit:cover;float:left;margin:0 10px 6px 0}
#v79-codex .hk-looks li{overflow:hidden}
#v79-codex .hk-table{border-collapse:collapse;font-size:12px}#v79-codex .hk-table td,#v79-codex .hk-table th{border:1px solid #2a4a52;padding:2px 6px}`;
  function setup(){
    if(!soma()?.state||!document.body){setTimeout(setup,150);return;}
    const style=document.createElement('style');style.id='soma-v79-hikari-style';style.textContent=CSS;document.head.appendChild(style);
    registerAll();
    root.addEventListener?.('soma:arcade79',e=>{try{onArcade(e.detail);}catch(x){err(x);}});
    document.addEventListener('soma:arcade79',e=>{try{onArcade(e.detail);}catch(x){err(x);}});
    setInterval(()=>{try{registerAll();hud();syncPoints();}catch(e){err(e);}},400);
  }
  const API={version:VERSION,FLAG,CELLS,CONFIG,KOSA,BRANCHES,PLACES,CAFES,SIGNS,NPCS,SERIES,ITEM,COSMETICS,EVENTS,QUESTS,BIBLE_QUEST_IDS,
    LOOKS,LOCAL_LOOKS,ARCADE_LOOKS,COUNTER_EFFECTS,POOL,CELL_IMAGES,
    fresh,normalize,hourNow,dayOf,inHikari,inWindow,eventLabel,grantItem,seriesProgress,duplicates,capsuleOffer,takeCapsule,swap,spendDuplicate,
    restPlan,photoConsent,priceWith,staffOnDuty,questGate,optionRefusal,arcadeMatches,counterEffects,contractRows,contractDef,sheetSpec,
    overlayEntries,canonSection,roomsOf,placeOfCafe,
    record:()=>rec(),accept,advance,submit,chooseOption,proof:(id)=>{const st=cstate(id);proofDialogue(id,st.step);return st;},
    npc:npcDialogue,cafe:cafeDialogue,order:(id,i)=>order(id,CAFE[id]?.menu[i]),leaveCafe,attend,event:eventDialogue,bornes:borneDialogue,
    openBorne,capsule:capsuleDialogue,takeToday:(item)=>takeAndSay(dayOf(S()),item),swapDuplicates:(give,want)=>{const x=swap(rec(),give,want);if(x.ok){write(x.rec);checkSeries();persist();}return x;},
    onArcade,points:()=>R.points.map(o=>({id:o.id,type:o.type,x:o.x,z:o.z,label:o.label})),overlay:overlayEntries,
    snapshot:()=>({owner:'soma-v79-hikari',version:VERSION,newPersistenceDomain:false,recordOwner:`state.flags["${FLAG}"]`,
      reputationOwner:'__SOMA_FACTIONS79__ (state.flags["factions79.reputation"].kosa)',contractOwner:'v20 CONTRACTS / state.contracts / contractReceipts',
      arcade:!!arcade(),installed:{...R.installed},cell:cell(),inHikari:here(),record:rec(),errors:R.errors.slice()})};
  if(typeof module!=='undefined'&&module.exports){module.exports=API;return;}
  root.__SOMA_HIKARI79__=API;
  // Synchronous: the v37 saver validates state.contracts against CONTRACTS on DOMContentLoaded,
  // and the landmarks owner records the chosen buildings while the cells build.
  try{install();}catch(e){err(e);}
  setup();
})(typeof window!=='undefined'?window:globalThis);
