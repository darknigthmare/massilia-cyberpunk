/* SOMA v79 i18n — English dictionary: Passage Hikari (hikari-runtime) and its arcade cabinets (arcade-runtime, arcade-games, arcade-rhythm). French source strings are the keys. */
(function(root){
  'use strict';
  const I=root.__SOMA_I18N79__;if(!I)return;
  I.register('en',{
    /* ---------- arcade shell (arcade-runtime) ---------- */
    'Écran de la borne':'Cabinet screen',
    'JETONS DE DÉMO GRATUITS':'FREE DEMO TOKENS',
    'AUCUN PAIEMENT':'NO PAYMENT',
    'Échap / P':'Esc / P',
    'Retour arrière':'Backspace',
    'retour / quitter':'back / quit',
    'Entrée':'Enter',
    'valider':'confirm',
    'Manette et souris acceptées':'Gamepad and mouse supported',
    'Le temps du jeu est suspendu':'Game time is suspended',
    'Aucun record local pour l’instant.':'No local record yet.',
    'Aucun record':'No record',
    'Initiation':'Beginner',
    'Initiation :':'Beginner:',
    'Normal :':'Normal:',
    'Expert :':'Expert:',
    'Master :':'Master:',
    'TERMINÉ':'CLEARED',
    'Jetons de démo gratuits et fictifs : rejouez autant que vous voulez.':'Free, fictional demo tokens: replay as often as you like.',
    'Jouer':'Play',
    'Règles':'Rules',
    'Quitter la borne':'Leave the cabinet',
    'Illustration en cours de génération':'Illustration being generated',
    'Commandes':'Controls',
    'Jugement':'Judgement',
    '◆ Parfait ±35 ms · ● Super ±75 ms · ▲ Bien ±120 ms · ✕ Raté au-delà. Score sur 1 000 000 (Parfait 1, Super 0,7, Bien 0,3). Le combo est affiché à part. Une note tenue, glissée ou un roulement ne compte qu’une fois.':'◆ Parfait (perfect) ±35 ms · ● Super (great) ±75 ms · ▲ Bien (good) ±120 ms · ✕ Raté (miss) beyond that. Score out of 1,000,000 (Parfait 1, Super 0.7, Bien 0.3). The combo is shown separately. A held note, a slide or a drum roll only counts once.',
    'Accessibilité':'Accessibility',
    'Aucun flash. Chaque note a une forme en plus de sa couleur. « Réduire les mouvements » et « Contraste renforcé » des options du jeu s’appliquent ici. Vitesse visuelle et calibration réglables.':'No flashing. Every note has a shape as well as a colour. The game’s “Reduce motion” and “High contrast” options apply here. Scroll speed and calibration are adjustable.',
    'Continuer':'Continue',
    'Retour':'Back',
    'Réglages':'Settings',
    'Difficulté':'Difficulty',
    'Vitesse visuelle · calibration':'Scroll speed · calibration',
    'Vitesse −':'Speed −',
    'Vitesse +':'Speed +',
    'Décalage −5 ms':'Offset −5 ms',
    'Calibrer':'Calibrate',
    'Partie classée':'Ranked run',
    'Entraînement (sans record ni lot)':'Practice (no record, no prize)',
    'Lancer':'Start',
    'La partie est figée. Reprise après un compte à rebours de 3 secondes.':'The run is frozen. It resumes after a 3-second countdown.',
    'Reprendre':'Resume',
    'Recommencer':'Restart',
    'Résultat':'Result',
    'ENTRAÎNEMENT · non enregistré':'PRACTICE · not saved',
    'NOUVEAU RECORD':'NEW RECORD',
    'PREMIÈRE RÉUSSITE':'FIRST CLEAR',
    'RÉUSSI':'COMPLETED',
    'Rejouer':'Play again',
    'Pas assez de frappes : décalage inchangé.':'Not enough taps: offset unchanged.',
    'jouable':'playable',
    'prochainement':'coming soon',
    'en restauration':'under restoration',
    'Borne inconnue du catalogue.':'This cabinet is not in the catalog.',
    'Cette borne est en restauration : fiche consultable, pas encore jouable.':'This cabinet is under restoration: you can read its sheet, but it is not playable yet.',
    'Une borne est déjà ouverte.':'A cabinet is already open.',
    'La partie n’a pas commencé.':'The game has not started.',
    'Borne indisponible dans cet état.':'Cabinet unavailable in your current state.',
    'Les bornes du Passage Hikari sont dans Marseille réelle, pas dans le cyberespace.':'The Passage Hikari cabinets are in real Marseille, not in cyberspace.',
    'Garez-vous et descendez du véhicule pour jouer.':'Park and get out of the vehicle to play.',
    'Combat en cours : la borne attendra.':'Combat in progress: the cabinet will wait.',
    'Fermez d’abord le menu ouvert.':'Close the open menu first.',
    'Moteur de borne indisponible.':'Cabinet engine unavailable.',
    'Le jeu a refusé l’ouverture de la borne.':'The game refused to open the cabinet.',

    /* ---------- rhythm and arcade games (DOM side: rules, options, result line) ---------- */
    'Morceau':'Track',
    'J-core et électro méditerranéenne':'J-core and Mediterranean electro',
    'hip-hop marseillais et breakbeat':'Marseille hip-hop and breakbeat',
    'percussions provençales réinterprétées':'reimagined Provençal percussion',
    'musette électronique et city pop':'electronic musette and city pop',
    'F / K / Espace : centre du tambour (●)':'F / K / Space: drum centre (●)',
    'D / L / ← → : bord du tambour (◯)':'D / L / ← →: drum rim (◯)',
    'Grosse note : F et K ensemble':'Big note: F and K together',
    'Roulement : frappez vite pendant la barre ambre':'Drum roll: hit fast during the amber bar',
    '← ↓ ↑ → (ou A S W D) : les quatre flèches du tapis':'← ↓ ↑ → (or A S W D): the four arrows of the mat',
    'Doubles : deux flèches à la fois':'Doubles: two arrows at once',
    'Tenues : gardez la flèche enfoncée jusqu’au bout':'Holds: keep the arrow pressed to the end',
    'Anneau : W E D C X Z A Q (N, NE, E… dans le sens horaire)':'Ring: W E D C X Z A Q (N, NE, E… clockwise)',
    'Flèches : N, E, S, O · souris/tactile : touchez l’anneau':'Arrows: N, E, S, W · mouse/touch: tap the ring',
    'Glissé ★ : touchez le départ puis la case d’arrivée sur le temps':'Slide ★: tap the start, then the end pad on the beat',
    '← → déplacer, ↑ ou X tourner, Z sens inverse':'← → move, ↑ or X rotate, Z rotate the other way',
    '↓ descente douce, Espace pose immédiate':'↓ soft drop, Space hard drop',
    'Objectif de lignes en 2 minutes ; la grille saturée termine la partie':'Line target in 2 minutes; a full grid ends the run',
    '↑ accélérer, ↓ freiner, ← → braquer':'↑ accelerate, ↓ brake, ← → steer',
    'Espace : glisse (moins d’adhérence)':'Space: drift (less grip)',
    '3 tours contre 3 IA ; sortir de la piste ralentit':'3 laps against 3 AI drivers; leaving the track slows you down',
    '← → se déplacer, ↑ sauter, ↓ garder':'← → move, ↑ jump, ↓ guard',
    'F ou Espace : coup rapide · D : coup lourd':'F or Space: quick strike · D: heavy strike',
    'Deux manches gagnantes ; manche nulle si PV égaux au temps':'Best of three rounds; a round is drawn if HP are level at time',
    '← → déplacer la pince, Espace descendre':'← → move the claw, Space lower it',
    'Souris : cliquer au-dessus du lot':'Mouse: click above the prize',
    'Force constante affichée ; aucun taux caché ; pousser un lot vers la trappe compte aussi':'Constant strength, displayed; no hidden rate; pushing a prize to the chute counts too',
    '← → choisir une carte, Entrée la jouer puis choisir la voie':'← → pick a card, Enter to play it, then pick the lane',
    '↓ annuler · Espace fin du tour':'↓ cancel · Space end turn',
    'Deck 20 · main 4 · énergie 1→5 · intégrité 15 · 20 tours max':'Deck 20 · hand 4 · energy 1→5 · integrity 15 · 20 turns max',
    '← → viser, ↑ ↓ régler la distance':'← → aim, ↑ ↓ set the distance',
    'D : pointer ou tirer · Espace : lancer':'D: point or shoot · Space: throw',
    '3 boules par mène ; 5 points ou 3 mènes ; égalité possible':'3 boules per end; 5 points or 3 ends; a draw is possible',
    'Deck de départ gratuit':'Free starter deck',
    'Deck Mistral (vent)':'Mistral Deck (wind)',
    'Deck Calanques (pierre)':'Calanques Deck (stone)',
    'Temps écoulé':'Time up',
    'Grille saturée':'Grid full',
    'Objectif atteint':'Target reached',
    'Arrivée 1ᵉ sur 4':'Finished 1st of 4',
    'Arrivée 2ᵉ sur 4':'Finished 2nd of 4',
    'Arrivée 3ᵉ sur 4':'Finished 3rd of 4',
    'Arrivée 4ᵉ sur 4':'Finished 4th of 4',
    'Course non terminée':'Race not finished',
    'Victoire':'Victory',
    'Défaite':'Defeat',
    'Égalité':'Draw',
    'Interrompu':'Interrupted',
    'entraînement (aucun lot conservé)':'practice (no prize kept)',
    'simulation sportive, sans pari':'sports simulation, no betting',

    /* ---------- Passage Hikari: KŌSA and its branches ---------- */
    'Carrefour des deux rives':'Crossroads of the Two Shores',
    'KŌSA, carrefour des deux rives':'KŌSA, crossroads of the two shores',
    'médiatrice du Cercle des Veilleurs':'mediator of the Cercle des Veilleurs',
    'Réseau de coopératives franco-japonaises, d’artisans, de développeurs, de commerçants, de familles et d’associations culturelles, né d’échanges portuaires, de migrations et de partenariats technologiques entre Marseille et le Japon au XXIIe siècle. Ce n’est ni une enclave ni une organisation criminelle : on y adhère quelle que soit son origine, et les habitants n’y partagent ni les mêmes opinions ni la même faction. Valeurs débattues : autonomie créative, archives culturelles, accès à la technologie, droit à l’apparence. Tensions internes : licences de personnages virtuels, commercialisation de la tradition, surveillance des salles, accès aux ateliers.':'A network of Franco-Japanese cooperatives, artisans, developers, shopkeepers, families and cultural associations, born of port trade, migration and technology partnerships between Marseille and Japan in the 22nd century. It is neither an enclave nor a criminal organisation: anyone may join, whatever their origin, and its residents share neither the same opinions nor the same faction. Values under debate: creative autonomy, cultural archives, access to technology, the right to one’s appearance. Internal tensions: licences on virtual characters, the selling of tradition, surveillance of the arcades, access to the workshops.',
    'réparation et artisanat augmenté':'repair and augmented craft',
    'modes alternatives et défilés':'alternative fashion and shows',
    'arcades et préservation vidéoludique':'arcades and video game preservation',
    'arts traditionnels et transmission':'traditional arts and their passing-on',
    'cosplay, avatars et fabrication':'cosplay, avatars and making',
    'sécurité communautaire et médiation':'community safety and mediation',
    'proche des Chirurgiens de Craie':'close to the Chirurgiens de Craie',
    'proche du Réseau Velours':'close to the Réseau Velours',
    'proche de Phocée Libre':'close to Phocée Libre',
    'indépendance revendiquée':'proudly independent',
    'coopération commerciale : ses prix suivent votre réputation KŌSA':'trade cooperation: its prices follow your KŌSA reputation',
    'relation variable avec le Directoire Euromed (selon vos choix)':'shifting relationship with the Directoire Euromed (depending on your choices)',
    'Les artisans de l’atelier':'The workshop’s artisans',
    'contact : Les artisans de l’atelier':'contact: The workshop’s artisans',

    /* ---------- places H01–H16 ---------- */
    'arcade multijeux':'multi-game arcade',
    'rétrogaming et restauration':'retro gaming and restoration',
    'tournois de combat virtuel':'virtual fighting tournaments',
    'cosplay et fabrication':'cosplay and making',
    'jeux, pièces et collection':'games, parts and collecting',
    'Gothic Lolita et mode alternative':'Gothic Lolita and alternative fashion',
    'boutiques streetwear':'streetwear shops',
    'textile, thé, arts et ateliers':'textiles, tea, arts and workshops',
    'repos et événements':'rest and events',
    'rencontres geek et prototypes':'geek meet-ups and prototypes',
    'mangas fictifs, archives et jeux':'fictional manga, archives and games',
    'capture de mouvement et identité numérique':'motion capture and digital identity',
    'robotique amateur et expositions':'hobby robotics and exhibitions',
    'musique originale et performances':'original music and performances',
    'prothèses personnalisées':'custom prosthetics',
    'transport et livraison':'transport and delivery',
    'Rez-de-chaussée rythme · 1er étage danse et performance · 2e étage instruments et gestes · 3e étage tir sur rails et simulation · étage capture (pinces, capsules) · étage cartes · espace rétro et compétition':'Ground floor: rhythm · 1st floor: dance and performance · 2nd floor: instruments and gestures · 3rd floor: rail shooters and simulation · prize floor (claws, capsules) · card floor · retro and competition area',
    'Une ancienne halle de calcaire coiffée d’écrans : cinq étages de bornes originales où les jeux japonais et marseillais alternent sur chaque palier, rangés par genre et non par nationalité. Ren Sato y restaure les bornes que personne ne fabrique plus.':'An old limestone market hall crowned with screens: five floors of original cabinets where Japanese and Marseille games alternate on every landing, sorted by genre, not by nationality. Ren Sato restores the cabinets nobody builds any more.',
    'Une salle basse aux murs de sel cristallisé où l’on rejoue des consoles fictives restaurées. Au fond, Pixel Brew sert le café entre deux bornes de table.':'A low room with walls of crystallised salt where restored fictional consoles get played again. At the back, Pixel Brew serves coffee between two cocktail cabinets.',
    'Le dôme des tournois contre l’IA : règles affichées en grand, arbitres en veste lumineuse, aucun pari. Haru Nakamura y tient les feuilles de match comme d’autres tiennent des registres.':'The dome for tournaments against the AI: rules posted large, referees in glowing jackets, no betting. Haru Nakamura keeps the match sheets the way others keep ledgers.',
    'Établis, imprimantes et mannequins : on y choisit un personnage original du monde, on obtient son patron, on fabrique les pièces et on teste le mouvement. Les accessoires de cosplay ne sont pas des armes.':'Workbenches, printers and mannequins: you pick an original character from this world, get its pattern, make the pieces and test how it moves. Cosplay props are not weapons.',
    'Des étals de cartouches fictives, de pièces détachées, de mangas et de BD originaux, de figurines mecha et de santons. Les prix sont affichés ; on y échange plus qu’on n’y vend.':'Stalls of fictional cartridges, spare parts, original manga and comics, mecha figures and santons. Prices are posted; people trade here more than they sell.',
    'Gothic Lolita, goth romantique, Ouji et couture cyber exposés côte à côte. La galerie du Collectif Minuit défend les patrons libres : une robe se copie, un savoir-faire se transmet. Au sous-sol, le café Minuit Noir.':'Gothic Lolita, romantic goth, Ouji and cyber couture shown side by side. The Collectif Minuit’s gallery stands up for free patterns: a dress gets copied, a craft gets passed on. In the basement, the Minuit Noir café.',
    'Une enseigne fictive pour une rangée de boutiques : streetwear Massilia, techwear Mistral, membranes anti-mistral et sneakers adaptées aux escaliers du Cours Julien. La rue elle-même reste la rue réelle.':'A fictional sign for a row of shops: Massilia streetwear, Mistral techwear, mistral-proof membranes and sneakers built for the Cours Julien steps. The street itself remains the real street.',
    'Textile, thé, ateliers provençaux et japonais sous le même toit. Kenji Vidal y transmet la coupe des haori adaptés au mistral. Le salon de thé est un espace vivant, pas un décor.':'Textiles, tea, Provençal and Japanese workshops under one roof. Kenji Vidal teaches the cut of haori made for the mistral. The tea room is a living space, not a stage set.',
    'Un jardin suspendu sur les toits, lanternes et oliviers en bacs : on s’y repose, on y tient le Festival des Deux Rives et le bal populaire. Le Cercle des Veilleurs y reçoit ceux qui ont un différend à régler.':'A hanging garden on the rooftops, lanterns and potted olive trees: people rest here, and hold the Two Shores Festival and the street dance here. The Cercle des Veilleurs receives anyone with a dispute to settle.',
    'Rencontres geek, prototypes et jeux de table. Mei Tanaka y garde une étagère de cartouches qu’aucun éditeur ne réclame plus.':'Geek meet-ups, prototypes and tabletop games. Mei Tanaka keeps a shelf of cartridges no publisher claims any more.',
    'Mangas et BD fictifs, archives de patrons, registres datés et jeux préservés. Ici, une preuve d’antériorité vaut mieux qu’un procès.':'Fictional manga and comics, pattern archives, dated registers and preserved games. Here, proof of prior art beats a lawsuit.',
    'Capture de mouvement et identité numérique. Noa Fujimoto y a enregistré son avatar de scène ; un contrat de licence l’en a dépossédée. Le Café Cosplay occupe l’entresol.':'Motion capture and digital identity. Noa Fujimoto recorded her stage avatar here; a licensing contract took it away from her. The Café Cosplay occupies the mezzanine.',
    'Robotique amateur, maquettes et mechas d’exposition. Le Café Mecha y assemble des miniatures et des santons motorisés.':'Hobby robotics, scale models and exhibition mechas. The Café Mecha assembles miniatures and motorised santons here.',
    'Programmation croisée : hip-hop marseillais, électro, musette réinventée et J-core, tous originaux. Pas de reprise sans droits.':'A crossover line-up: Marseille hip-hop, electro, reinvented musette and J-core, all original. No covers without rights.',
    'Des prothèses réparées à la façon du kintsugi : la fêlure se voit, dorée, et l’on en est fier. Au fond, l’Atelier Savon & Kintsugi restaure aussi les miniatures et les objets de famille.':'Prosthetics repaired the kintsugi way: the crack shows, gilded, and people are proud of it. At the back, the Atelier Savon & Kintsugi also restores miniatures and family heirlooms.',
    'La gare fictive du tram suspendu et des livraisons du quartier. On y attend les exposants des festivals ; la Boulangerie Photon y cuit des navettes à l’aube.':'The fictional station of the suspended tram and the district’s deliveries. Festival exhibitors are met here; the Boulangerie Photon bakes navettes at dawn.',

    /* ---------- collections ---------- */
    'Écharpe des Deux Rives':'Two Shores Scarf',

    /* ---------- quests: shared interface ---------- */
    'Valider sur place':'Confirm on site',
    'Quête':'Quest',
    'Remettre':'Hand in',
    'QUÊTE':'QUEST',
    'REMISE':'HAND-IN',
    'PREUVE':'PROOF',
    'Accepter':'Accept',
    'Pas maintenant':'Not now',
    'Plus tard':'Later',
    'Fermer':'Close',
    'indisponible':'unavailable',
    'contrat':'contract',
    'remise':'hand-in',
    'borne':'cabinet',
    'achat':'purchase',
    'preuve':'proof',
    'fiche':'sheet',
    'échange':'trade',
    'événement':'event',
    'habitant':'resident',
    'Quête accomplie':'Quest completed',
    'Quête accomplie.':'Quest completed.',
    'Étape validée.':'Step confirmed.',
    'Ce dossier est déjà ouvert.':'This case is already open.',
    'Les étapes ne sont pas terminées.':'The steps are not finished.',
    'Cette récompense a déjà été versée.':'This reward has already been paid.',
    'Aucun doublon de collection (capsules du Circuit 16).':'No duplicate collectible (Circuit 16 capsules).',
    'Aucune borne jouable correspondante n’est disponible ici.':'No matching playable cabinet is available here.',
    'Aucune borne jouable correspondante.':'No matching playable cabinet.',
    'Charge cyberdeck insuffisante':'Not enough cyberdeck charge',
    'Hors horaire.':'Off schedule.',
    'Aucun doublon à échanger.':'No duplicate to trade.',
    'Interaction physique sur place':'Physical interaction on site',
    'choix proposé au point de preuve':'choice offered at the proof point',
    'Aucun combat : quête culturelle facultative. Aucune quête n’est obligatoire pour la campagne et KŌSA ne recrute personne.':'No combat: an optional cultural quest. No quest is required for the campaign and KŌSA recruits no one.',
    'Sauvé par le sérialiseur natif (state.contracts, contractReceipts) ; les choix sont notés dans state.flags.hikari79.':'Saved by the native serializer (state.contracts, contractReceipts); choices are recorded in state.flags.hikari79.',
    'Licence avatar':'Avatar License',
    'Convention sécurisée':'Secured Convention',
    'première réussite à une borne':'first clear on a cabinet',

    /* ---------- cabinets seen from the district ---------- */
    'Bornes':'Cabinets',
    'BORNES':'CABINETS',
    'bornes':'cabinets',
    'FICHE DE BORNE':'CABINET SHEET',
    'Les bornes ne sont pas installées dans cette édition.':'The cabinets are not installed in this edition.',
    'Borne indisponible.':'Cabinet unavailable.',
    'Première réussite':'First clear',
    'Partie non terminée : l’étape attend une partie complète, ou l’autre approche.':'Run not finished: the step needs a complete run, or the other approach.',
    'Les bornes de ce lieu sont décrites dans le Codex ; le module de bornes jouables n’est pas chargé dans cette édition.':'This venue’s cabinets are described in the Codex; the playable cabinet module is not loaded in this edition.',
    'Aucune borne du catalogue n’est installée ici.':'No cabinet from the catalog is installed here.',
    'Capsule Hikari — capsule gratuite du jour (étage capture)':'Capsule Hikari — today’s free capsule (prize floor)',
    'Comptoir d’échange des doublons':'Duplicate trading counter',
    'Mode libre gratuit : aucun jeton payant, aucun pari, aucune récompense aléatoire payante. Une première réussite par borne rapporte une fois KŌSA +1.':'Free play: no paid tokens, no betting, no paid random rewards. A first clear on each cabinet earns KŌSA +1, once.',
    'Borne en restauration : présentée en fiche, elle n’est pas jouable.':'Cabinet under restoration: shown as a sheet, it is not playable.',
    'en restauration (fiche)':'under restoration (sheet)',
    '✓ première réussite':'✓ first clear',

    /* ---------- capsules and trading ---------- */
    'Série inconnue.':'Unknown series.',
    'Objet inconnu.':'Unknown item.',
    'Capsule du jour déjà prise. La suivante sera prête demain (heure de jeu).':'Today’s capsule already taken. The next one will be ready tomorrow (game time).',
    'Capsule du jour déjà prise.':'Today’s capsule already taken.',
    'L’échange se fait dans la même série.':'Trades happen within the same series.',
    'Vous possédez déjà cet objet.':'You already own this item.',
    'étage capture':'prize floor',
    'étage capture (PR06)':'prize floor (PR06)',
    'Choisir directement un objet manquant (sélection directe)':'Pick a missing item directly (direct selection)',
    'Une capsule gratuite par jour de jeu. Le contenu de chaque capsule est affiché avant de la prendre : aucun tirage caché, aucun achat.':'One free capsule per game day. The content of each capsule is shown before you take it: no hidden draw, no purchase.',
    'Catalogue complet et progression : Codex › Hikari · loisirs.':'Full catalog and progress: Codex › Hikari · leisure.',
    'sélection directe':'direct selection',
    'Choisissez l’objet de votre capsule du jour.':'Choose the item for today’s capsule.',
    'Capsule ouverte':'Capsule opened',
    'Échange':'Trade',
    'ÉCHANGE':'TRADE',
    'Comptoir d’échange':'Trading counter',
    'Échange déterministe des doublons, dans la même série.':'Deterministic duplicate trading, within the same series.',
    'Collection complète':'Collection complete',
    'KŌSA +1 (une fois)':'KŌSA +1 (once)',

    /* ---------- cafés ---------- */
    'S’asseoir à une table':'Sit at a table',
    'Se mettre au comptoir':'Take a seat at the counter',
    'Repartir':'Leave',
    'Installé à une table. La carte (prix fictifs, en crédits) :':'Seated at a table. The menu (fictional prices, in credits):',
    'Installé au comptoir. La carte (prix fictifs, en crédits) :':'Seated at the counter. The menu (fictional prices, in credits):',
    'Rien n’est obligatoire : on peut aussi regarder la carte et repartir.':'Nothing is required: you can also read the menu and leave.',
    'Regarder la carte et repartir':'Read the menu and leave',
    'Commander':'Order',
    'Activité facultative':'Optional activity',
    'Partie terminée : vous revenez à votre table.':'Game over: you return to your table.',
    'Demander une photo souvenir (avec accord)':'Ask for a souvenir photo (with consent)',
    'Discuter':'Chat',
    'Finir et partir':'Finish and leave',
    'Vous vous êtes déjà reposé ici aujourd’hui.':'You have already rested here today.',
    'Assez de pauses pour aujourd’hui : le repos léger est plafonné.':'Enough breaks for today: light rest is capped.',
    'Vous repartez sans rien commander. On vous dit à bientôt quand même.':'You leave without ordering anything. They say “see you soon” all the same.',

    /* ---------- events ---------- */
    'L’événement a lieu maintenant.':'The event is happening now.',
    'Vous y avez déjà participé : le souvenir et la réputation ne se gagnent qu’une fois.':'You have already taken part: the keepsake and the reputation are only earned once.',
    'Participer':'Take part',
    'Prendre l’alternative':'Take the alternative',
    'ÉVÉNEMENT':'EVENT',
    'Événement':'Event',
    'souvenir':'keepsake',
    'en direct':'live',
    'en cours.':'happening now.',
    'en cours':'happening now',

    /* ---------- residents and services ---------- */
    'HABITANT':'RESIDENT',
    'Parler':'Talk',
    'Entrer':'Enter',
    'Ajuster prothèses et blindage':'Tune prosthetics and armor',
    'blindage remis à neuf':'armor fully restored',
    'Cérémonie du thé (KŌSA Favorable, une fois par jour)':'Tea ceremony (KŌSA Favorable, once a day)',
    'Recevoir l’écharpe des Deux Rives (KŌSA Allié)':'Receive the Two Shores Scarf (KŌSA Allied)',
    'objet de collection (Codex)':'collectible (Codex)',

    /* ---------- Codex pages, loading tip, canon section ---------- */
    'lieux, cafés et overlay':'places, cafés and overlay',
    'Hikari · quêtes':'Hikari · quests',
    'Hikari · loisirs':'Hikari · leisure',
    'Hikari · mode':'Hikari · fashion',
    'quêtes':'quests',
    'loisirs':'leisure',
    'mode':'fashion',
    'agenda, bornes, collections':'schedule, cabinets, collections',
    'catalogue (proposition)':'catalog (proposal)',
    '光小路 : KŌSA est un carrefour, pas une enclave. Bornes, cafés et ateliers sont ouverts à tous.':'光小路: KŌSA is a crossroads, not an enclave. Cabinets, cafés and workshops are open to all.',
    'Réputation culturelle':'Cultural reputation',
    '· distincte du contrôle territorial. KŌSA ouvre des services (Favorable : ajustement de prothèses à la Clinique Kintsugi et à l’Atelier Hikari, cérémonie du thé à la Maison des Saisons ; Allié : écharpe des Deux Rives) et des objets de collection. Elle ne verrouille jamais la campagne et ne recrute personne.':'· separate from territorial control. KŌSA opens up services (Favorable: prosthetics tuning at the Clinique Kintsugi and the Atelier Hikari, tea ceremony at the Maison des Saisons; Allied: Two Shores Scarf) and collectibles. It never locks the campaign and recruits no one.',
    'Habitants':'Residents',
    'Overlay fictionnel 2197 sur quatre cellules réelles du Cours Julien et de Notre-Dame-du-Mont. La bible situe le quartier à Joliette/Vieux-Port ; l’auteur du jeu l’a déplacé ici. Aucune source OSM ou IGN n’est modifiée : huit lieux remplacent le rendu d’un bâtiment réel (même emprise, même collision), seize enseignes sont posées sur des bâtiments réels qui restent affichés.':'A fictional 2197 overlay on four real cells of the Cours Julien and Notre-Dame-du-Mont. The bible places the district at Joliette/Vieux-Port; the game’s author moved it here. No OSM or IGN source is altered: eight places replace the rendering of a real building (same footprint, same collision), and sixteen signs are set on real buildings that remain displayed.',
    'point E calculé à la construction de la cellule':'E point computed when the cell is built',
    'Cafés à enseigne propre':'Cafés with their own sign',
    'Dédoublonnage des cafés':'Café deduplication',
    'Registre d’overlay':'Overlay register',
    'Cellule':'Cell',
    'Ancre OSM':'OSM anchor',
    'Opération':'Operation',
    'masquer le rendu + ajouter un volume':'hide the rendering + add a volume',
    'ajouter une enseigne':'add a sign',
    'Provenance : fiction 2197 (bibles partagées, lots 08–11). Collision et navigation inchangées ; aucun intérieur : la touche E ouvre une fiche, sans changement de zone.':'Provenance: 2197 fiction (shared bibles, lots 08–11). Collision and navigation unchanged; no interior: the E key opens a sheet, with no zone change.',
    'Les 32 quêtes et événements de la bible (HK01–12, HC01–10, MX01–10) sont dédoublonnés en 20 contrats physiques, payés une seule fois. Toutes sont facultatives.':'The bible’s 32 quests and events (HK01–12, HC01–10, MX01–10) are deduplicated into 20 physical contracts, each paid only once. All are optional.',
    'proposée':'offered',
    'à remettre':'ready to hand in',
    'accomplie':'completed',
    'Fiche de mission':'Mission sheet',
    'Fiche indisponible.':'Sheet unavailable.',
    'Agenda (heure de jeu, chaque jour)':'Schedule (game time, every day)',
    'Module de bornes absent de cette édition.':'Cabinet module absent from this edition.',
    'Capsule gratuite une fois par jour au Circuit 16 (contenu affiché avant de la prendre, ou sélection directe), échange de 2 doublons contre un objet manquant de la même série, objets des quêtes et événements. Aucun achat, aucun tirage payant, aucun avantage de combat. Une collection complète rapporte une fois KŌSA +1.':'One free capsule a day at Circuit 16 (content shown before you take it, or direct selection), 2 duplicates traded for one missing item of the same series, items from quests and events. No purchase, no paid draw, no combat advantage. A complete collection earns KŌSA +1, once.',
    'Cafés visités':'Cafés visited',
    'cosmétiques : aucun.':'cosmetics: none.',
    'Proposition.':'Proposal.',
    'Le jeu n’a aucun système d’apparence ni de tenue pour le joueur ou les PNJ : ce catalogue décrit les styles de la bible, il ne donne aucune tenue portable. Styles accessibles à tous genres et origines, personnages adultes ; la mode Lolita est distincte de toute sexualisation ; les costumes ne donnent aucune capacité.':'The game has no appearance or outfit system for the player or the NPCs: this catalog describes the bible’s styles and grants no wearable outfit. Styles are open to all genders and origins, characters are adults; Lolita fashion is distinct from any sexualisation; costumes grant no ability.',
    'Modes japonaises futuristes (22 styles × 4 tenues, lot 08)':'Futuristic Japanese fashion (22 styles × 4 outfits, lot 08)',
    'Modes locales et hybrides (12 styles × 4 tenues, lot 11)':'Local and hybrid fashion (12 styles × 4 outfits, lot 11)',
    'Tenues liées aux bornes (lot 09, à rapprocher des précédentes)':'Cabinet-related outfits (lot 09, to be matched with the above)',
    'Tenues (proposition) : quotidien, sortie, événement, variante fonctionnelle.':'Outfits (proposal): everyday, going out, event, functional variant.',
    'Tenues (proposition) : quotidien, sortie, travail ou fonction, événement.':'Outfits (proposal): everyday, going out, work or duty, event.',
    'Gothic Lolita de performance':'performance Gothic Lolita',
    'Visual Kei guitariste':'Visual Kei guitarist',
    'techwear danse':'dance techwear',
    'Decora rythme tactile':'touch-rhythm Decora',
    'kimono de festival à manches adaptées':'festival kimono with adapted sleeves',
    'combinaison pilote mecha':'mecha pilot suit',
    'uniforme opérateur arcade.':'arcade operator uniform.',
    'uniforme opérateur arcade':'arcade operator uniform',
    'Dédoublonnage : Haori urbain (lot 08) et Haori du Mistral (lot 11), Techwear Tokyo et Techwear Mistral, Gothic Lolita et Lolita des Deux Rives, Ouji et Ouji phocéen sont des variantes proches ; les variantes de couleur ne sont pas de nouveaux modèles.':'Deduplication: Urban Haori (lot 08) and Mistral Haori (lot 11), Techwear Tokyo and Techwear Mistral, Gothic Lolita and Two Shores Lolita, Ouji and Phocaean Ouji are close variants; colour variants are not new models.',
    'Le carrefour franco-japonais de 2197 : KŌSA, ses six branches, ses bornes, ses cafés et ses ateliers. La bible le place à Joliette/Vieux-Port ; le jeu le pose au Cours Julien, par choix de l’auteur.':'The Franco-Japanese crossroads of 2197: KŌSA, its six branches, its cabinets, its cafés and its workshops. The bible places it at Joliette/Vieux-Port; the game sets it on the Cours Julien, by the author’s choice.',
    'Source : bibles partagées (lots 08–11, contrat moderne lot 13), synthèse docs/BIBLE_JEU.md §11. Lieux de fiction posés sur des bâtiments réels ; illustrations interprétées.':'Source: shared bibles (lots 08–11, modern contract lot 13), summary in docs/BIBLE_JEU.md §11. Fictional places set on real buildings; interpreted illustrations.',
    'Le quartier':'The district',
    'Quatre cellules réelles (V52-MC-55, E02-S03, E03-S03, E03-S02) affichent « Passage Hikari · Cours Julien », l’écran de chargement du quartier et des panneaux bilingues (lieux, cafés, événements, pubs satiriques).':'Four real cells (V52-MC-55, E02-S03, E03-S03, E03-S02) display “Passage Hikari · Cours Julien”, the district’s loading screen and bilingual billboards (places, cafés, events, satirical ads).',
    'KŌSA, faction culturelle':'KŌSA, a cultural faction',
    'Réputation culturelle distincte du contrôle territorial (cinq paliers), six branches et leurs relations. Origine « Passage Hikari » possible. Aucun recrutement forcé ; la réputation ouvre des services et des objets, jamais la campagne.':'Cultural reputation separate from territorial control (five tiers), six branches and their relationships. A “Passage Hikari” origin is available. No forced recruitment; reputation opens up services and items, never the campaign.',
    'Seize lieux H01–H16 et seize cafés':'Sixteen places H01–H16 and sixteen cafés',
    'Huit lieux recouvrent un bâtiment réel, les autres et huit cafés sont des enseignes sur des bâtiments réels ; huit cafés sont des salles d’un lieu. Fiche (touche E) et page Codex pour chacun.':'Eight places cover a real building; the others and eight cafés are signs on real buildings; eight cafés are rooms inside a place. A sheet (E key) and a Codex page for each.',
    'Huit habitants adultes':'Eight adult residents',
    'Aiko Laurent, Ren Sato, Yuna Mori, Kenji Vidal, Mei Tanaka, Haru Nakamura, Camille Ishikawa, Noa Fujimoto : un point de dialogue dans leur lieu, un arc suivi par leurs quêtes. Pas de modèle 3D dédié.':'Aiko Laurent, Ren Sato, Yuna Mori, Kenji Vidal, Mei Tanaka, Haru Nakamura, Camille Ishikawa, Noa Fujimoto: a dialogue point at their place, an arc followed through their quests. No dedicated 3D model.',
    'Vingt quêtes (32 entrées de la bible)':'Twenty quests (32 bible entries)',
    'HK01–12, HC01–10 et MX01–10 dédoublonnées en vingt contrats physiques, payés une seule fois, avec les alternatives de la bible.':'HK01–12, HC01–10 and MX01–10 deduplicated into twenty physical contracts, each paid only once, with the bible’s alternatives.',
    'Cafés, collections, événements':'Cafés, collections, events',
    'Boucle de café (table ou comptoir, menu fictif, paiement unique, repos léger plafonné, souvenir, photo avec accord), capsule gratuite par jour et échange des doublons, neuf événements à horaires annoncés avec alternative.':'Café loop (table or counter, fictional menu, single payment, capped light rest, keepsake, photo with consent), one free capsule a day and duplicate trading, nine events at announced times, each with an alternative.',
    'Les bornes du catalogue arcade sont proposées dans leur lieu ; une borne non jouable reste une fiche. Une première réussite rapporte une fois KŌSA +1.':'The cabinets of the arcade catalog are offered at their venue; a non-playable cabinet remains a sheet. A first clear earns KŌSA +1, once.',
    'Modes':'Fashion',
    'Aucun système d’apparence du joueur n’existe : les 22 + 12 styles et leurs tenues sont un catalogue du Codex, sans tenue portable.':'There is no player appearance system: the 22 + 12 styles and their outfits are a Codex catalog, with no wearable outfit.',
    'Tranche intérieure, PNJ animés et mini-jeux de café':'Interior slice, animated NPCs and café mini-games',
    'Les intérieurs, les PNJ en 3D et les mini-jeux de cuisine ou de pince propres au quartier ne sont pas construits : l’entrée d’un lieu ouvre une fiche et des dialogues.':'Interiors, 3D NPCs and the district’s own cooking or claw mini-games are not built: entering a place opens a sheet and dialogues.',
  },[
    /* arcade shell and result lines */
    [/^parties : (\d+)( ·)?$/,'plays: $1$2'],
    [/^(· )?lots : (\d+)$/,'$1prizes: $2'],
    [/^Décalage mesuré : (-?\d+) ms \((\d+) frappes\)\.$/,'Measured offset: $1 ms ($2 taps).'],
    [/^(\d+) parfaits$/,'$1 perfect'],
    [/^(\d+) super$/,'$1 great'],
    [/^(\d+) bien$/,'$1 good'],
    [/^(\d+) ratés$/,'$1 missed'],
    [/^combo max (\d+)$/,'max combo $1'],
    [/^(\d+) lignes \/ objectif (\d+)$/,'$1 lines / target $2'],
    [/^(\d+) pièces$/,'$1 pieces'],
    [/^tours (.+)$/,'laps $1'],
    [/^tour (\d+)$/,'lap $1'],
    [/^tour (\d+)\/(\d+)$/,'turn $1/$2'],
    [/^manches (\d+)–(\d+) \((.*)\)$/,'rounds $1–$2 ($3)'],
    [/^(\d+) dégâts infligés$/,'$1 damage dealt'],
    [/^(\d+) lot\(s\) en (\d+) essai\(s\)$/,'$1 prize(s) in $2 attempt(s)'],
    [/^force de prise constante ([\d.,]+) %$/,'constant grip strength $1%'],
    [/^intégrité (\d+) contre (\d+)$/,'integrity $1 to $2'],
    [/^(\d+) unité\(s\) détruite\(s\)$/,'$1 unit(s) destroyed'],
    [/^(\d+)–(\d+) en (\d+) mène\(s\)$/,'$1–$2 in $3 end(s)'],
    /* Passage Hikari */
    [/^(\d+) ans$/,'age $1'],
    [/^, (\d+) ans$/,', age $1'],
    [/^KŌSA, branche (.+)\.$/,'KŌSA, $1 branch.'],
    [/^branche ([^·]+)$/,'$1 branch'],
    [/^contact : ([^·]+)$/,'contact: $1'],
    [/^Café : (.+)$/,'Café: $1'],
    [/^Bornes : (\d+) au catalogue\.$/,'Cabinets: $1 in the catalog.'],
    [/^Page Codex : (.+)$/,'Codex page: $1'],
    [/^Proposée par ([^·—]+)$/,'Offered by $1'],
    [/^Remise à ([^·—]+)$/,'Hand in to $1'],
    [/^Parler à (.+)$/,'Talk to $1'],
    [/^(· )?(\d+) h – (\d+) h$/,'$1$2:00 – $3:00'],
    [/^(\d+) h – (\d+) h \(heure de jeu, chaque jour\)(\.?)$/,'$1:00 – $2:00 (game time, every day)$3'],
    [/^(\d+) h – (\d+) h \(heure de jeu, chaque jour\), (.+)\. »$/,'$1:00 – $2:00 (game time, every day), $3.”'],
    [/^Récompense : (\d+) crédits, une seule fois \(reçu de contrat natif\)$/,'Reward: $1 credits, paid once (native contract receipt)'],
    [/^(\d+) crédits, une seule fois \(reçu de contrat natif\)$/,'$1 credits, paid once (native contract receipt)'],
    [/^([^·]+) proche des Chirurgiens de Craie : \+(\d+)(\.?)$/,'$1, close to the Chirurgiens de Craie: +$2$3'],
    [/^([^·]+) proche du Réseau Velours : \+(\d+)(\.?)$/,'$1, close to the Réseau Velours: +$2$3'],
    [/^([^·]+) proche de Phocée Libre : \+(\d+)(\.?)$/,'$1, close to Phocée Libre: +$2$3'],
    [/^Bible : (.+)\. Facultatif : refuser ne ferme rien\.$/,'Bible: $1. Optional: declining closes nothing.'],
    [/^Camille attend que vous ayez aidé le quartier \((\d+)\/(\d+) quêtes Hikari accomplies\)\.$/,'Camille is waiting until you have helped the district ($1/$2 Hikari quests completed).'],
    [/^Étape (\d+)\/(\d+)$/,'Step $1/$2'],
    [/^Rapportez-le à (.+)\.$/,'Report back to $1.'],
    [/^rapportez-le à (.+) \((.+)\)\.$/,'report back to $1 ($2).'],
    [/^Crédits insuffisants \((\d+)\)\.$/,'Not enough credits ($1).'],
    [/^(\d+) requise\.$/,'$1 required.'],
    [/^Il faut (\d+) doublons de cet objet\.$/,'You need $1 duplicates of this item.'],
    [/^Il faut (\d+) doublons d’un même objet pour un échange\.$/,'You need $1 duplicates of the same item for a trade.'],
    [/^contrat v20 (.+)$/,'v20 contract $1'],
    [/^Marseille réelle, Passage Hikari \(Cours Julien\) : (.+)\. Lieux de fiction posés sur des bâtiments réels\.$/,'Real Marseille, Passage Hikari (Cours Julien): $1. Fictional places set on real buildings.'],
    [/^Chaque étape se valide sur son point physique, dans la bonne cellule réelle \(advanceContract natif\) ; la remise se fait devant (.+) \((.+)\)\.$/,'Each step is confirmed at its physical point, in the right real cell (native advanceContract); the hand-in takes place in front of $1 ($2).'],
    [/^Installé à une table\. La carte \(prix fictifs, en crédits, ajustés par votre réputation KŌSA ([+\-−]?\d+) %\) :$/,'Seated at a table. The menu (fictional prices, in credits, adjusted by your KŌSA reputation: $1%):'],
    [/^Installé au comptoir\. La carte \(prix fictifs, en crédits, ajustés par votre réputation KŌSA ([+\-−]?\d+) %\) :$/,'Seated at the counter. The menu (fictional prices, in credits, adjusted by your KŌSA reputation: $1%):'],
    [/^(.+) accepte la photo et choisit la pose\. Elle reste dans votre album local\.$/,'$1 agrees to the photo and picks the pose. It stays in your local album.'],
    [/^(.+) décline poliment : « Pas de photo aujourd’hui\. » C’est son droit ; personne n’insiste\.$/,'$1 politely declines: “No photo today.” That is their right; nobody insists.'],
    [/^Repos léger : tension −(\d+)\.$/,'Light rest: tension −$1.'],
    [/^Souvenir : un sous-verre du (.+) rejoint votre collection\.$/,'Keepsake: a coaster from $1 joins your collection.'],
    [/^Votre réputation : ([^·]+)$/,'Your reputation: $1'],
    [/^Réputation KŌSA : ([^·]+)$/,'KŌSA reputation: $1'],
    [/^objets : (\d+)$/,'items: $1'],
    [/^cosmétiques : (.+)\.$/,'cosmetics: $1.'],
    [/^(\d+)\/(\d+) quêtes accomplies\.$/,'$1/$2 quests completed.'],
    [/^en cours \(étape (\d+)\/(\d+)\)$/,'in progress (step $1/$2)'],
    [/^Recouvre : Bâtiment, secteur ([^·]+) \(OSM sans nom\) \(([^·]+)\)$/,'Covers: Building, $1 area (unnamed in OSM) ($2)'],
    [/^Enseigne sur : Bâtiment, secteur ([^·]+) \(OSM sans nom\) \(([^·]+)\)$/,'Sign on: Building, $1 area (unnamed in OSM) ($2)'],
    [/^cellule (V52-[\w-]+)$/,'cell $1'],
    [/^point E à \((.+) ; (.+)\) m, repère local de la cellule$/,'E point at ($1; $2) m, cell-local frame'],
    [/^CF01–16 et MF01–12 \(28 entrées\) deviennent 16 cafés : (.+)$/,'CF01–16 and MF01–12 (28 entries) become 16 cafés: $1'],
    [/^(\d+)\/(\d+) \(défis et quêtes seulement\)$/,'$1/$2 (challenges and quests only)'],
    [/^(\d+)\/(\d+) souvenirs$/,'$1/$2 keepsakes'],
    [/^(\d+) photo\(s\) avec accord$/,'$1 photo(s) taken with consent'],
    [/^mémoire \+(\d+)$/,'memory +$1'],
    [/^(\d+) crédits$/,'$1 credits'],
  ]);

  /* ---------- composed strings ----------
   * The runtimes interpolate names into sentences inside a single text node. The pairs below
   * are French -> English data; the loops build the exact sentences the runtimes display. */
  const D={};
  const add=(fr,en)=>{if(fr!==en)D[fr]=en;};
  const pairs=list=>{for(const [fr,en] of list)add(fr,en);};
  const cap=s=>s[0].toUpperCase()+s.slice(1);
  const SEP=' · ';
  // A title may hold « a · b »: the whole string and its outer segments are registered.
  function wrap(t,preFr,preEn,sufFr='',sufEn=''){
    add(preFr+t[0]+sufFr,preEn+t[1]+sufEn);
    const f=t[0].split(SEP),e=t[1].split(SEP);if(f.length<2||f.length!==e.length)return;
    add(preFr+f[0],preEn+e[0]);add(f[f.length-1]+sufFr,e[e.length-1]+sufEn);
    f.forEach((seg,i)=>add(seg,e[i]));
  }

  /* arcade catalog: genre segments, controllers, summaries */
  const GENRES=[['rythme','rhythm'],['tambour','drum'],['guitare','guitar'],['commandes multiples','multiple controls'],['gestes aériens','air gestures'],
    ['danse','dance'],['écran circulaire','circular screen'],['DJ','DJ'],['clavier','keyboard'],['batterie','drum kit'],['dalle tactile','touch panel'],
    ['curseurs','sliders'],['chant','singing'],['danse gestuelle','gesture dance'],['boutons','buttons'],['tambour provençal','Provençal drum'],
    ['tir sur rails SF','sci-fi rail shooter'],['tir sur rails sous-marin','underwater rail shooter'],['tir sur rails véhicule','vehicle rail shooter'],
    ['cockpit robot','robot cockpit'],['course chrono','time-attack racing'],['course maritime','sea racing'],['combat 2D','2D fighting'],
    ['shoot’em up','shoot ’em up'],['puzzle','puzzle'],['plateforme','platformer'],['labyrinthe','maze'],['exploration','exploration'],['défense','defence'],
    ['capture','prize game'],['UFO catcher','UFO catcher'],['collection','collection'],['capsules','capsules'],['adresse','skill'],['tickets','tickets'],
    ['assemblage','assembly'],['cartes','cards'],['robots','robots'],['stratégie','strategy'],['performance','performance'],['duel fantasy','fantasy duel'],
    ['course','racing'],['tactique','tactics'],['création','creation'],['sport','sport'],['football arcade','arcade football'],['sport de table','table sport'],
    ['simulation','simulation'],['tir sur rails','rail shooter'],['gestion','management'],['cartes arcade','arcade cards'],['belote','belote'],['tarot','tarot'],
    ['flipper','pinball'],['cabine photo','photo booth'],['karaoké','karaoke'],['jeux de société','board games'],['voitures miniatures','miniature cars'],
    ['expériences virtuelles','virtual experiences'],['sport virtuel','virtual sport'],['bowling','bowling'],['fléchettes','darts'],['modélisme','model making'],
    ['restauration','restoration'],['lecture','reading'],['repos','rest']];
  // « batterie » alone is left to the catalogue dictionary (vehicle battery); the drum-kit genre is registered as whole lines.
  for(const [fr,en] of GENRES){if(fr!=='batterie')add(fr,en);add(fr+' (en restauration : fiche)',en+' (under restoration: sheet)');add(fr+' ✓',en+' ✓');}
  add('RH09 · rythme · batterie','RH09 · rhythm · drum kit');
  add('· RH09 · rythme · batterie · Circuit 16 Grand Hall · en restauration (fiche)','· RH09 · rhythm · drum kit · Circuit 16 Grand Hall · under restoration (sheet)');
  const CONTROLLERS=[['deux grands tambours (centre et bord)','two large drums (centre and rim)'],['guitare à frettes et médiator','fretted guitar and pick'],
    ['cinq disques rotatifs lumineux','five glowing rotary discs'],['bande tactile et capteurs','touch strip and sensors'],['tapis lumineux quatre flèches','light-up four-arrow mat'],
    ['anneau de boutons et dalle ronde','button ring and round panel'],['deux platines et touches','two turntables and keys'],['sept touches lumineuses','seven light-up keys'],
    ['pads et pédale','pads and pedal'],['grille lumineuse','light-up grid'],['deux curseurs et boutons','two sliders and buttons'],['micro (option sans micro)','microphone (mic-free option)'],
    ['capteurs de mouvement (mode assis)','motion sensors (seated mode)'],['neuf gros boutons colorés','nine big coloured buttons'],
    ['tambour (contrôleur RH01) en habillage tambourin','drum (RH01 controller) dressed as a tambourin'],['pistolet optique fictif','fictional light gun'],
    ['contrôleur à deux mains','two-handed controller'],['viseur et pédale','sight and pedal'],['doubles joysticks','twin joysticks'],['volant et pédales','steering wheel and pedals'],
    ['guidon','handlebars'],['stick et boutons','stick and buttons'],['boutons','buttons'],['stick','stick'],['stick et bouton','stick and button'],
    ['pince à deux branches','two-prong claw'],['pince trois branches','three-prong claw'],['pont de barres','bar bridge'],['anneau et crochet','ring and hook'],
    ['poussoir','pusher'],['distributeur gratuit','free dispenser'],['bouton unique','single button'],['commandes de bille','ball controls'],['établi','workbench'],
    ['lecteur de cartes virtuel','virtual card reader'],['plateau de cartes','card board'],['lecteur de cartes et boutons','card reader and buttons'],['lecteur de cartes','card reader'],
    ['boule capteur et piste','sensor boule and lane'],['barres holographiques','holographic rods'],['manipulateur de tram','tram controller'],['barre et manettes','helm and levers'],
    ['table tactile','touch table'],['table holographique','holographic table'],['flippers et lanceur','flippers and plunger'],['écran tactile','touch screen'],
    ['micro facultatif','optional microphone'],['table','table'],['télécommande','remote control'],['dôme (sans casque réel)','dome (no real headset)'],
    ['batte capteur','sensor bat'],['boule capteur','sensor ball'],['fléchettes sportives virtuelles','virtual sport darts'],['cabines','booths'],['liseuse','e-reader']];
  for(const [fr,en] of CONTROLLERS){add(fr,en);add('Contrôleur : '+fr,'Controller: '+en);}
  pairs([
    ['Frappez le centre ou le bord, enchaînez doubles frappes et roulements sur quatre morceaux originaux.','Hit the centre or the rim, chain double hits and drum rolls across four original tracks.'],
    ['Accords, notes tenues et grattage sur un manche lumineux ; thème rock de la Joliette (MA02).','Chords, held notes and strumming on a light-up neck; Joliette rock theme (MA02).'],
    ['Frapper, tourner et maintenir cinq disques au rythme.','Hit, spin and hold five discs in time.'],
    ['Glisser, maintenir et lever les mains au-dessus d’une bande tactile.','Slide, hold and raise your hands above a touch strip.'],
    ['Quatre flèches, doubles et tenues sur le tapis ; le thème Bal des Deux Rives (MA03) y est intégré.','Four arrows, doubles and holds on the mat; the Bal des Deux Rives theme (MA03) is built in.'],
    ['Touchez les huit boutons de l’anneau et suivez les arcs ; thème Cercle du Soleil (MA04).','Tap the eight buttons of the ring and follow the arcs; Cercle du Soleil theme (MA04).'],
    ['Scratch, accords et mix ; thème Fréquence 13 (MA05).','Scratch, chords and mixing; Fréquence 13 theme (MA05).'],
    ['Notes, accords et tenues ; thème Accordéon Photon et soufflet simulé (MA06).','Notes, chords and holds; Accordéon Photon theme with simulated bellows (MA06).'],
    ['Rythmes, fills et coordination pieds-mains.','Beats, fills and hand-foot coordination.'],
    ['Toucher les cases, suivre les motifs et les glissés.','Tap the pads, follow the patterns and the slides.'],
    ['Trajectoires et frappes synchrones sur deux rails.','Paths and synchronised hits on two rails.'],
    ['Hauteur et durée de la voix ; mode sans micro prévu.','Pitch and length of the voice; a mic-free mode is planned.'],
    ['Poses et mouvements à deux, avec un mode assis.','Poses and moves for two, with a seated mode.'],
    ['Séquences et accords sur neuf boutons.','Sequences and chords on nine buttons.'],
    ['Le contrôleur tambour de RH01 en thème provençal : tambourin, galoubet et percussions portuaires.','The RH01 drum controller in a Provençal theme: tambourin, galoubet and dockside percussion.'],
    ['Cibles robotiques fictives, couverture et score ; aucun entraînement réel.','Fictional robot targets, cover and score; no real-world training.'],
    ['Drones hostiles fictifs, secours et précision sous la mer.','Fictional hostile drones, rescue and precision under the sea.'],
    ['Escorte virtuelle, cibles identifiées.','Virtual escort, identified targets.'],
    ['Pilotage et combat simulé dans un cockpit.','Piloting and simulated combat in a cockpit.'],
    ['Trois tours de la Corniche fictive contre trois pilotes IA ; glisse au frein à main. (Concept Calade Velocity fusionné.)','Three laps of the fictional Corniche against three AI drivers; handbrake drifting. (Merged with the Calade Velocity concept.)'],
    ['Bouées, vagues et chrono dans la darse (fusion de MA12).','Buoys, waves and the clock in the dock basin (merged with MA12).'],
    ['Duel au meilleur des trois manches contre une IA locale ; l’égalité est possible.','A best-of-three duel against a local AI; a draw is possible.'],
    ['Vagues et score dans le ciel du port.','Waves and score in the sky above the port.'],
    ['Assemblez les blocs néon et complétez des lignes avant la fin du chrono.','Fit the neon blocks together and complete lines before the clock runs out.'],
    ['Parcours, collecte et sortie dans les quais pixelisés.','Run, collect and reach the exit on the pixelated quays.'],
    ['Mémoire et navigation.','Memory and navigation.'],
    ['Parcours sous-marin dans des calanques fictives.','An underwater course through fictional calanques.'],
    ['Protéger des installations portuaires fictives.','Protect fictional port facilities.'],
    ['Pince à physique transparente : force constante affichée, entraînement gratuit, un exemplaire de chaque lot au plus.','A claw with transparent physics: constant strength on display, free practice, one copy of each prize at most.'],
    ['Saisir une figurine légère.','Grab a light figure.'],
    ['Déplacer une boîte vers l’ouverture.','Move a box towards the opening.'],
    ['Aligner le crochet dans l’anneau.','Line the hook up with the ring.'],
    ['Déplacer un objet sur le plateau.','Move an object across the tray.'],
    ['Capsule cosmétique gratuite par cycle, catalogue visible, choix direct.','One free cosmetic capsule per cycle, visible catalog, direct choice.'],
    ['Choisir une série, collectionner les pièces, échanger les doublons.','Pick a series, collect the pieces, trade the duplicates.'],
    ['Miniatures de souvenirs rétro.','Retro keepsake miniatures.'],
    ['Défis d’adresse, échange déterministe, tickets non convertibles.','Skill challenges, deterministic trading, non-convertible tickets.'],
    ['Synchroniser l’empilement des blocs.','Time the stacking of the blocks.'],
    ['Guider une bille par commandes, sans hasard payant.','Guide a ball with the controls, with no paid chance.'],
    ['Compléter une figurine avec les pièces obtenues.','Complete a figure with the pieces you have earned.'],
    ['Poser des cartes unités sur le lecteur.','Place unit cards on the reader.'],
    ['Déplacer les cartes sur un plateau.','Move the cards on a board.'],
    ['Composer équipe et tenue, puis jouer un chart.','Build a team and an outfit, then play a chart.'],
    ['Duel de cartes : deck 20, main 4, énergie 1 à 5, intégrité 15, 20 tours maximum ; decks de départ gratuits.','Card duel: deck of 20, hand of 4, energy 1 to 5, integrity 15, 20 turns at most; free starter decks.'],
    ['Cartes véhicules et modules.','Vehicle and module cards.'],
    ['Cartes outils et événements.','Tool and event cards.'],
    ['Cartes avatars et capacités (fusion d’Avatar Arena A12).','Avatar and ability cards (merged with Avatar Arena A12).'],
    ['Cartes patrons et matériaux.','Pattern and material cards.'],
    ['Pointer ou tirer sous le mistral fictif : simulation sportive, sans pari.','Point or shoot under the fictional mistral: a sports simulation, no betting.'],
    ['Tirs, passes et défi IA avec des clubs fictifs.','Shots, passes and an AI challenge with fictional clubs.'],
    ['Contrôle des barres du baby-foot de café.','Work the rods of a café table-football game.'],
    ['Arrêts, ponctualité et confort.','Stops, punctuality and comfort.'],
    ['Accostage fictif et secours.','Fictional docking and rescue.'],
    ['Drones fictifs, protection de balises.','Fictional drones, protecting beacons.'],
    ['Cibles virtuelles et archives d’un fort réinventé.','Virtual targets and the archives of a reinvented fort.'],
    ['Assembler lots et couleurs de savons.','Match batches and colours of soap.'],
    ['Composer un village miniature.','Build a miniature village.'],
    ['Stock, commandes et service.','Stock, orders and service.'],
    ['Parcours et collecte dans escaliers et ruelles.','Run and collect through stairways and alleys.'],
    ['Deck logistique et échanges.','A logistics deck and trades.'],
    ['Règles classiques contre IA.','Classic rules against the AI.'],
    ['Plis et stratégie contre IA.','Tricks and strategy against the AI.'],
    ['Rampes, cibles et score.','Ramps, targets and score.'],
    ['Cadres, stickers et poses ; photos locales, caméra facultative.','Frames, stickers and poses; local photos, camera optional.'],
    ['Box privé et chansons originales.','Private booth and original songs.'],
    ['Jeux de société et de cartes.','Board and card games.'],
    ['Voitures miniatures sur piste.','Miniature cars on a track.'],
    ['Expériences virtuelles courtes.','Short virtual experiences.'],
    ['Frappe sportive virtuelle.','Virtual batting.'],
    ['Bowling futuriste.','Futuristic bowling.'],
    ['Fléchettes sportives virtuelles.','Virtual sport darts.'],
    ['Assemblage et peinture (fusion de Mecha Workshop A07).','Assembly and painting (merged with Mecha Workshop A07).'],
    ['Restauration de consoles fictives.','Restoring fictional consoles.'],
    ['Lecture de récits originaux.','Reading original stories.'],
    ['Espace repos et cabines.','Rest area and booths.']]);

  /* reputation tiers inside the resident line */
  for(const [fr,en] of [['Hostile','Hostile'],['Méfiant','Wary'],['Neutre','Neutral'],['Favorable','Favorable'],['Allié','Allied']])
    add(fr+'. KŌSA ne recrute personne ; aider reste un choix.',en+'. KŌSA recruits no one; helping remains a choice.');
  for(const [fr,en] of [['réparation et artisanat augmenté','repair and augmented craft'],['modes alternatives et défilés','alternative fashion and shows'],
    ['arcades et préservation vidéoludique','arcades and video game preservation'],['arts traditionnels et transmission','traditional arts and their passing-on'],
    ['cosplay, avatars et fabrication','cosplay, avatars and making'],['sécurité communautaire et médiation','community safety and mediation']])
    for(const who of ['Les artisans de l’atelier','Aiko Laurent','Ren Sato','Kenji Vidal','Yuna Mori','Camille Ishikawa'])
      add(`contact : ${who}, ${fr}.`,`contact: ${who==='Les artisans de l’atelier'?'The workshop’s artisans':who}, ${en}.`);

  /* events */
  const EVENTS={
    'marche-cartes':[['Marché des cartes et des cartouches','Card and cartridge market'],['Hors marché, les exposants laissent un deck de départ gratuit au comptoir.','Outside market hours, the exhibitors leave a free starter deck at the counter.']],
    'atelier-textile':[['Atelier textile de la Maison des Saisons','Maison des Saisons textile workshop'],['Kenji laisse un patron imprimé et une heure d’atelier libre à toute heure.','Kenji leaves a printed pattern and an hour of open workshop time, at any hour.']],
    'expo-mecha':[['Exposition mecha','Mecha exhibition'],['La captation de l’exposition tourne en boucle dans le hall.','The recording of the exhibition plays on a loop in the hall.']],
    'convention-cosplay':[['Convention cosplay','Cosplay convention'],['Les ateliers de la convention sont rejouables en différé au Studio Avatar.','The convention’s workshops can be replayed later at the Studio Avatar.']],
    'coupe-du-mistral':[['Coupe du Mistral (pétanque et rythme)','Mistral Cup (pétanque and rhythm)'],['Les manches de qualification restent ouvertes au comptoir en dehors de la Coupe.','The qualifying rounds stay open at the counter outside Cup hours.']],
    'festival-deux-rives':[['Festival des Deux Rives','Two Shores Festival'],['Les Veilleurs gardent les lanternes du festival allumées ; on peut aider à préparer celui du lendemain.','The Veilleurs keep the festival lanterns lit; you can help prepare the next day’s.']],
    'defile-minuit':[['Défilé du Collectif Minuit','Collectif Minuit fashion show'],['Le défilé est rediffusé en vitrine ; Aiko commente les silhouettes à la demande.','The show is replayed in the window; Aiko comments on the looks on request.']],
    'nuit-des-bornes':[['Nuit des bornes','Arcade Night'],['Hors Nuit des bornes, Ren laisse jouer en mode libre et note votre nom pour la prochaine.','Outside Arcade Night, Ren lets you play in free mode and puts your name down for the next one.']],
    'karaoke':[['Soirée karaoké','Karaoke night'],['Les box de la Guinguette restent ouverts : chansons originales, micro facultatif.','The Guinguette’s booths stay open: original songs, microphone optional.']]};
  for(const [name,alt] of Object.values(EVENTS)){
    add(name[0],name[1]);add(alt[0],alt[1]);
    add('Événement : '+name[0],'Event: '+name[1]);
    add('Hors horaire : '+name[0],'Off schedule: '+name[1]);
    add('Si manqué : '+alt[0],'If missed: '+alt[1]);
    add('Événement manqué ou à venir. Alternative : '+alt[0],'Event missed or still to come. Alternative: '+alt[1]);
    add('« Ce soir ou demain : '+name[0],'“Tonight or tomorrow: '+name[1]);
  }

  /* collections */
  const SERIES=[
    [['Santons de Néo-Massilia','Santons of Neo-Massilia'],[['Poissonnière de la Criée','Fishwife of the Criée'],['Réparateur de bornes','Cabinet repairman'],['Tambourinaire','Tambourinaire'],['Docker augmenté','Augmented docker'],['Couturière de dentelle','Lace seamstress'],['Gardienne du tram','Tram keeper']]],
    [['Monuments Miniatures','Miniature Monuments'],[['Tour du Mistral','Mistral Tower'],['Arche des Deux Rives','Two Shores Arch'],['Phare de la Darse','Dock Basin Lighthouse'],['Dôme Versus','Dôme Versus'],['Gare suspendue','Suspended station'],['Jardin des Lanternes','Jardin des Lanternes']]],
    [['Mechas des Docks','Mechas of the Docks'],[['Grue-Gabian','Gabian Crane'],['Porte-conteneurs K-7','K-7 container carrier'],['Soudeur à quatre bras','Four-armed welder'],['Mecha de quartier','Neighbourhood mecha'],['Plongeur de darse','Dock basin diver'],['Robot de service R-07','R-07 service robot']]],
    [['Véhicules du Mistral','Vehicles of the Mistral'],[['Tram suspendu','Suspended tram'],['Skiff du Vieux-Port','Vieux-Port skiff'],['Ferry des Îles','Islands ferry'],['Navette de livraison','Delivery shuttle'],['Moto-cigale','Cicada bike'],['Téléphérique des calanques','Calanques cable car']]],
    [['Mascottes des Deux Rives','Two Shores Mascots'],[['Gabian lumineux','Glowing gabian'],['Chat-hologramme','Hologram cat'],['Tanuki des docks','Dockside tanuki'],['Cigale néon','Neon cicada'],['Poulpe de la Criée','Octopus of the Criée'],['Renard de Notre-Dame','Fox of Notre-Dame']]],
    [['BD & Manga du Futur','Comics & Manga of the Future'],[['Les Veilleurs du Mistral','The Watchers of the Mistral'],['Docks en Syncope','Docks en Syncope'],['La Couturière de Minuit','The Midnight Seamstress'],['Pixel de Sel','Pixel de Sel'],['Mémoire 16 bits','16-Bit Memory'],['Deux Rives','Two Shores']]],
    [['Cartes de la Criée','Cards of the Criée'],[['Carte Quartier : Cours Julien','District card: Cours Julien'],['Carte Métier : Réparatrice','Trade card: Repairwoman'],['Carte Robot : R-07','Robot card: R-07'],['Carte Véhicule : Tram','Vehicle card: Tram'],['Carte Artiste : Fréquence 13','Artist card: Fréquence 13'],['Carte Équipe : Les Gabians (club fictif)','Team card: Les Gabians (fictional club)']]]];
  const ITEM_EN={};
  for(const [name,items] of SERIES){
    add(name[0],name[1]);
    add('collection complète : '+name[0],'complete collection: '+name[1]);
    for(const [fr,en] of items){
      ITEM_EN[fr]=en;
      add(fr,en);add(`« ${fr} »`,`“${en}”`);
      add(`objet de collection « ${fr} »`,`collectible “${en}”`);add(`objet de collection « ${fr} ».`,`collectible “${en}”.`);
      add(`objet « ${fr} » (une seule fois par borne)`,`item “${en}” (only once per cabinet)`);
      add(`capsule du jour : « ${fr} »`,`today’s capsule: “${en}”`);
      add(`${fr} (${name[0]})`,`${en} (${name[1]})`);
      add(`« ${fr} » rejoint votre collection`,`“${en}” joins your collection`);
      add(`Première participation : KŌSA +1 et « ${fr} ».`,`First participation: KŌSA +1 and “${en}”.`);
      add('· '+fr,'· '+en);add('✓ '+fr,'✓ '+en);
      for(let n=2;n<=9;n++)add(`✓ ${fr} ×${n}`,`✓ ${en} ×${n}`);
      for(const [fr2,en2] of items)if(fr2!==fr)add(`2 × « ${fr} » → « ${fr2} »`,`2 × “${en}” → “${en2}”`);
    }
  }
  for(const [fr,en] of [['Haori du Mistral (pièce de collection)','Mistral Haori (collector’s piece)'],['Patron du costume accessible de Yuna','Pattern for Yuna’s accessible costume'],
    ['Écharpe des Deux Rives (KŌSA Allié)','Two Shores Scarf (KŌSA Allied)'],['Badge « Nuit des bornes »','“Arcade Night” badge'],
    ['Photo souvenir du Festival des Deux Rives','Souvenir photo of the Two Shores Festival'],['Patron de l’uniforme « Dentelle et Sel »','Pattern for the “Lace and Salt” uniform']]){
    add(fr,en);add(fr+'.',en+'.');add(`cosmétiques : ${fr}.`,`cosmetics: ${en}.`);}

  /* residents: [name, role, arc, three lines] */
  const NPCS=[
    ['Aiko Laurent',['couturière Gothic Lolita','Gothic Lolita seamstress'],['défendre les patrons libres','standing up for free patterns'],[
      ['« Une robe, ça se copie. Un patron libre, c’est autre chose : c’est une main tendue. Studio ou pas, personne ne m’enfermera la mienne sous licence. »','“A dress gets copied. A free pattern is something else: it’s an outstretched hand. Studio or no studio, nobody is locking mine up under a licence.”'],
      ['« Le registre a parlé. On n’a pas gagné contre quelqu’un : on a gagné le droit de continuer à prêter nos patrons. »','“The register has spoken. We didn’t win against anyone: we won the right to go on lending our patterns.”'],
      ['« Mes patrons circulent. Les jeunes du quartier les coupent mal, et c’est très bien comme ça. »','“My patterns are out there. The neighbourhood kids cut them badly, and that’s just fine.”']]],
    ['Ren Sato',['réparateur de bornes','cabinet repairman'],['sauver les bornes historiques','saving the historic cabinets'],[
      ['« Une borne qu’on ne répare plus, c’est un jeu qu’on oublie. J’en ai trois au sous-sol qui attendent des pièces que personne ne fabrique. »','“A cabinet nobody repairs is a game people forget. I’ve got three in the basement waiting for parts nobody makes.”'],
      ['« Elle tourne. Écoute ce ventilateur : il a quarante ans de plus que toi. »','“She’s running. Listen to that fan: it’s forty years older than you.”'],
      ['« Les bornes tournent, et la pince dit enfin la vérité. Le reste, c’est de l’entretien. »','“The cabinets are running, and the claw finally tells the truth. The rest is maintenance.”']]],
    ['Yuna Mori',['cosplayeuse et ingénieure','cosplayer and engineer'],['créer un costume accessible','creating an accessible costume'],[
      ['« Mon bras, je l’ai dessiné moi-même. Je veux un costume que n’importe qui peut porter, prothèse, fauteuil ou pas. »','“I designed my arm myself. I want a costume anyone can wear, prosthesis, wheelchair or not.”'],
      ['« Le robot répond. Le costume suit. Il reste à monter sur scène. »','“The robot responds. The costume follows. All that’s left is to get on stage.”'],
      ['« Le patron du costume est libre. Trois personnes l’ont déjà adapté à leur fauteuil. »','“The costume pattern is free. Three people have already adapted it to their wheelchair.”']]],
    ['Kenji Vidal',['artisan textile','textile artisan'],['transmettre un savoir-faire','passing on a craft'],[
      ['« Le mistral arrache tout ce qui est mal cousu. Un haori, ça s’apprend en trois saisons ; je n’en ai plus que deux à donner. »','“The mistral tears off anything badly sewn. A haori takes three seasons to learn; I only have two left to give.”'],
      ['« Tu tiens l’aiguille comme ma grand-mère de Toulon. C’est un compliment. »','“You hold the needle like my grandmother from Toulon. That’s a compliment.”'],
      ['« Le jardin, la terrasse, le menu : ce quartier se transmet aussi par ce qu’on partage. »','“The garden, the terrace, the menu: this district is also passed on through what we share.”']]],
    ['Mei Tanaka',['développeuse','developer'],['préserver un jeu abandonné','preserving an abandoned game'],[
      ['« « Pixel Darse » n’a plus d’éditeur, plus de serveur, plus de licence. Il lui reste moi et une cartouche quelque part au Marché. »','“‘Pixel Darse’ has no publisher left, no server, no licence. All it has is me and a cartridge somewhere at the Marché.”'],
      ['« Le code est à l’abri. Un jeu qu’on peut encore lancer, c’est un jeu vivant. »','“The code is safe. A game you can still boot is a living game.”'],
      ['« Archives, prototypes, santons : je garde tout. Quelqu’un doit bien s’en souvenir. »','“Archives, prototypes, santons: I keep everything. Somebody has to remember.”']]],
    ['Haru Nakamura',['organisateur de tournois','tournament organiser'],['garantir des règles équitables','guaranteeing fair rules'],[
      ['« Ici, on joue contre l’IA et les uns avec les autres. Pas de paris, pas de mises : un règlement affiché, et le même pour tout le monde. »','“Here we play against the AI and with one another. No bets, no stakes: rules on the wall, and the same for everyone.”'],
      ['« La Coupe s’est jouée proprement. C’est tout ce que je demande. »','“The Cup was played cleanly. That’s all I ask.”'],
      ['« Cartes, bornes, pétanque : les règles sont publiques. La Nuit des bornes peut commencer. »','“Cards, cabinets, pétanque: the rules are public. Arcade Night can begin.”']]],
    ['Camille Ishikawa',['médiatrice','mediator'],['résoudre le conflit des licences','resolving the licence dispute'],[
      ['« Le Cercle ne porte pas d’armes. Il écoute, il note, il réunit. Et quand le Directoire veut filmer une convention, il demande pourquoi. »','“The Cercle carries no weapons. It listens, it takes notes, it brings people together. And when the Directoire wants to film a convention, it asks why.”'],
      ['« Les caméras ont des zones blanches, maintenant. Ce n’est pas rien. »','“The cameras have blind zones now. That’s not nothing.”'],
      ['« Deux rives, une voix : pas la même voix pour tous, mais une table où chacun parle. »','“Two shores, one voice: not the same voice for everyone, but a table where everyone speaks.”']]],
    ['Noa Fujimoto',['artiste Visual Kei','Visual Kei artist'],['reprendre les droits sur son avatar','winning back the rights to her avatar'],[
      ['« Mon avatar chante dans des pubs que je n’ai jamais vues. Le contrat disait « capture », pas « cession ». »','“My avatar sings in ads I’ve never seen. The contract said ‘capture’, not ‘transfer’.”'],
      ['« J’ai récupéré mon visage. Il me reste à remonter sur scène avec. »','“I got my face back. Now I just have to get back on stage with it.”'],
      ['« Ce soir, c’est moi qui chante. Avec ma voix, et mon visage. »','“Tonight I’m the one singing. With my voice, and my face.”']]]];

  /* cafés: theme, staff [name, role], menu [name, price, plant-based], activity, note */
  const CAFES=[
    {theme:['maid café Gothic Lolita et dentelle phocéenne','Gothic Lolita maid café with Phocaean lace'],
     staff:[['Lucie','serveuse, uniforme Gothic Lolita','waitress, Gothic Lolita uniform'],['Sacha','serveur, uniforme non genré à fibres lumineuses','waiter, gender-neutral uniform with glowing fibres']],
     menu:[['Thé noir à la fleur d’oranger','Black tea with orange blossom',7,1],['Mille-feuille matcha','Matcha mille-feuille',9,1],['Omurice décoré','Decorated omurice',12]],
     activity:['Défilé de pâtisseries : le service présente le dessert du jour et sa dentelle de sucre.','Pastry parade: the staff present the dessert of the day and its sugar lace.'],
     note:['Maid café non sexualisé : employés adultes sous contrat volontaire, droit de refuser une photo ou une interaction, aucune relation achetable. La « salle lumineuse » reprend le concept Hikari Maid (CF02).','A non-sexualised maid café: adult staff under voluntary contract, the right to refuse a photo or an interaction, no relationship for sale. The “bright room” takes up the Hikari Maid concept (CF02).']},
    {theme:['butler café aristocratique','aristocratic butler café'],
     staff:[['Maël','majordome, gilet Ouji brodé','butler, embroidered Ouji waistcoat'],['Inès','majordome, version Ouji phocéen','butler, Phocaean Ouji style']],
     menu:[['Thé fumé et sablés','Smoked tea and shortbread',8,1],['Énigme du jour et chocolat','Riddle of the day and hot chocolate',6,1],['Curry de la maison','House curry',13]],
     activity:['Énigme de salon : le majordome pose une énigme ; la réponse est sur la nappe.','Parlour riddle: the butler sets a riddle; the answer is on the tablecloth.'],
     note:['Butler café : conversation et énigmes, sans service intime ni relation achetable.','Butler café: conversation and riddles, with no intimate service and no relationship for sale.']},
    {theme:['bande dessinée franco-belge et manga originaux','original Franco-Belgian comics and manga'],
     staff:[['Jo','libraire','bookseller'],['Aya','libraire de nuit','night bookseller']],
     menu:[['Café allongé','Long black coffee',4,1],['Onigiri au thon de la Criée','Onigiri with tuna from the Criée',6],['Box de repos (une heure)','Rest booth (one hour)',10,1]],
     activity:['Lecture : un tome de « Docks en Syncope », récit original, et un atelier de dessin au comptoir.','Reading: a volume of “Docks en Syncope”, an original story, and a drawing workshop at the counter.'],
     note:['Reprend aussi Manga Nook (CF10) et Manga Lounge (LO11).','Also takes in Manga Nook (CF10) and Manga Lounge (LO11).']},
    {theme:['ramen futuriste','futuristic ramen'],
     staff:[['Tomo','cuisinier','cook'],['Rania','cuisinière du soir','evening cook']],
     menu:[['Ramen au pistou','Pistou ramen',11,1],['Ramen bouillabaisse','Bouillabaisse ramen',13],['Gyoza aux panisses','Panisse gyoza',7,1]],
     activity:['Cuisine simplifiée : composer son bol (bouillon, garniture, herbes) devant le comptoir.','Simplified cooking: build your bowl (broth, topping, herbs) at the counter.'],
     note:['Recette fictive, aucune recette réelle obligatoire.','Fictional recipe; no real recipe required.']},
    {theme:['bistrot franco-japonais','Franco-Japanese bistro'],
     staff:[['Mireille','patronne','owner'],['Kaito','serveur','waiter']],
     menu:[['Thé, café ou citronnade','Tea, coffee or lemonade',4,1],['Bouillabaisse et riz','Bouillabaisse and rice',15],['Panisses et tapenade','Panisses and tapenade',8,1],['Boisson du soir sans alcool','Alcohol-free evening drink',5,1]],
     activity:['Baby-foot holo au fond de la salle, et les matchs virtuels du Café des Supporters.','Holo table football at the back of the room, and the Café des Supporters’ virtual matches.'],
     note:['Reprend le menu de la Darse Izakaya (CF12, boissons fictives et sans alcool), du Comptoir du Vieux-Port (MF06) et le Café des Supporters (MF11).','Takes in the menu of the Darse Izakaya (CF12, fictional alcohol-free drinks) and of the Comptoir du Vieux-Port (MF06), and the Café des Supporters (MF11).']},
    {theme:['chats virtuels et desserts pastel','virtual cats and pastel desserts'],
     staff:[['Nour','soigneuse d’hologrammes','hologram keeper'],['Léo','pâtissier','pastry chef']],
     menu:[['Lait au miel','Honey milk',5,1],['Gâteau pastel à décorer','Pastel cake to decorate',8,1],['Mochi à la figue','Fig mochi',6,1]],
     activity:['Les chats sont des hologrammes : on les appelle, ils viennent ou non. Décoration de pâtisserie fictive (Café Kawaii, CF07).','The cats are holograms: you call them, and they come or they don’t. Fictional pastry decorating (Café Kawaii, CF07).'],
     note:['Animaux holographiques par défaut : aucun animal réel.','Holographic animals by default: no real animals.']},
    {theme:['bal, danse et scène virtuelle','dance hall, dancing and virtual stage'],
     staff:[['Zoé','régisseuse','stage manager'],['Hugo','barman (sans alcool possible)','bartender (alcohol-free on request)']],
     menu:[['Citronnade au basilic','Basil lemonade',5,1],['Chichi frégi','Chichi frégi',6,1],['Assiette du bal','Dance-hall platter',12]],
     activity:['Bal sur tapis lumineux et spectacles virtuels de l’Idol Stage Café (CF15).','Dancing on light-up mats and the Idol Stage Café’s virtual shows (CF15).'],
     note:['Musique originale ; performances d’adultes volontaires.','Original music; performances by consenting adults.']},
    {theme:['café sportif futuriste','futuristic sports café'],
     staff:[['Dédé','patron','owner'],['Sora','arbitre de pétanque virtuelle','virtual pétanque referee']],
     menu:[['Pastis sans alcool','Alcohol-free pastis',4,1],['Pan bagnat','Pan bagnat',9],['Fougasse aux olives','Olive fougasse',6,1]],
     activity:['Pétanque virtuelle : simulation sportive, sans pari.','Virtual pétanque: a sports simulation, no betting.'],
     note:['Simulation sportive, jamais un pari.','A sports simulation, never a bet.']},
    {theme:['nerd et geek, prototypes et jeux de table','nerd and geek, prototypes and tabletop games'],
     staff:[['Mei Tanaka','développeuse, habituée','developer, a regular'],['Bastien','barista','barista']],
     menu:[['Café filtre','Filter coffee',4,1],['Cookie au sésame','Sesame cookie',4,1],['Plateau de jeux de table (une heure)','Tabletop game tray (one hour)',8,1]],
     activity:['Jeux de table de la Table Nova (LO03) et démonstration de prototypes.','Tabletop games from the Table Nova (LO03) and prototype demos.'],
     note:['Même lieu que H10 : l’Atelier des Inventeurs (CF14) est le Café des Inventeurs.','Same place as H10: the Atelier des Inventeurs (CF14) is the Café des Inventeurs.']},
    {theme:['salon de thé japonais et provençal','Japanese and Provençal tea room'],
     staff:[['Kenji Vidal','artisan, maître de thé ce jour-là','artisan, tea master for the day'],['Odette','maîtresse de thé','tea master']],
     menu:[['Matcha cérémoniel','Ceremonial matcha',9,1],['Navette & matcha','Navette & matcha',6,1],['Thé de garrigue','Garrigue herbal tea',6,1]],
     activity:['Atelier culturel et dégustation fictive ; l’espace d’écoute du Sanctuaire du Thé (CF16).','Cultural workshop and fictional tasting; the listening space of the Sanctuaire du Thé (CF16).'],
     note:['Reprend le Sanctuaire du Thé (CF16) et le Salon Navette & Matcha (MF05).','Takes in the Sanctuaire du Thé (CF16) and the Salon Navette & Matcha (MF05).']},
    {theme:['robots, maquettes et santons motorisés','robots, scale models and motorised santons'],
     staff:[['R-07','robot de service (réparé)','service robot (repaired)'],['Inaya','maquettiste','model maker']],
     menu:[['Soda aux agrumes','Citrus soda',4,1],['Croque-mecha','Croque-mecha',8],['Gaufre boulonnée','Bolted waffle',6,1]],
     activity:['Assembler une miniature, regarder la démonstration ; la Maison du Santon Mecha (MF12) peint les santons robots.','Assemble a miniature, watch the demo; the Maison du Santon Mecha (MF12) paints the robot santons.'],
     note:['Reprend la Maison du Santon Mecha (MF12).','Takes in the Maison du Santon Mecha (MF12).']},
    {theme:['rétrogaming et flipper','retro gaming and pinball'],
     staff:[['Gaby','barista','barista'],['Kiyo','réparateur de flippers','pinball repairman']],
     menu:[['Expresso','Espresso',3,1],['Chocolat « 8 bits »','“8-bit” hot chocolate',5,1],['Panini','Panini',7]],
     activity:['Bornes de table et flipper de la Joliette (MF08).','Cocktail cabinets and the Joliette pinball table (MF08).'],
     note:['Reprend le Flipper de la Joliette (MF08).','Takes in the Flipper de la Joliette (MF08).']},
    {theme:['goth et Visual Kei','goth and Visual Kei'],
     staff:[['Noa Fujimoto','artiste, programme les soirées','artist, books the evenings'],['Ilan','barman','bartender']],
     menu:[['Thé noir au cassis','Blackcurrant black tea',6,1],['Tarte à la mûre','Blackberry tart',7,1],['Soupe au pistou','Pistou soup',9,1]],
     activity:['Musique originale et rencontres au sous-sol de la Galerie Minuit.','Original music and meet-ups in the basement of the Galerie Minuit.'],
     note:['Musique originale uniquement.','Original music only.']},
    {theme:['univers originaux tournants','rotating original worlds'],
     staff:[['Yuna Mori','ingénieure et cosplayeuse','engineer and cosplayer'],['Elio','serveur costumé','waiter in costume']],
     menu:[['Boisson du personnage du mois','Character-of-the-month drink',6,1],['Bento des héros','Heroes’ bento',11],['Cookie mascotte','Mascot cookie',4,1]],
     activity:['Concours amical jugé sur la fabrication et la créativité, jamais sur le corps ; photos avec accord.','A friendly contest judged on craft and creativity, never on bodies; photos with consent.'],
     note:['Personnages originaux du monde ; aucune licence réelle.','Original characters from this world; no real licence.']},
    {theme:['boulangerie automatisée artisanale','automated artisan bakery'],
     staff:[['Marius','boulanger','baker'],['Hana','boulangère','baker']],
     menu:[['Navettes à la fleur d’oranger','Orange blossom navettes',4,1],['Fougasse','Fougasse',5,1],['Melon-pan au citron','Lemon melon-pan',4,1]],
     activity:['Décoration de navettes et commandes pour les voyageurs du tram.','Decorating navettes and orders for tram passengers.'],
     note:['Stand de la Gare Hikari.','A stand at the Gare Hikari.']},
    {theme:['artisanat : savon, restauration et collection','craft: soap, restoration and collecting'],
     staff:[['Fanny','savonnière','soap maker'],['Jun','restaurateur','restorer']],
     menu:[['Infusion de verveine','Verbena infusion',4,1],['Calisson','Calisson',3,1],['Atelier savon (une heure)','Soap workshop (one hour)',8,1]],
     activity:['Restaurer une miniature ébréchée à l’or, ou couler un savon.','Restore a chipped miniature with gold, or pour a bar of soap.'],
     note:['Salle de la Clinique Kintsugi.','A room of the Clinique Kintsugi.']}];
  const SHIFTS=[0,.10,-.05,-.10]; // factions79 price tiers that still serve
  for(const c of CAFES){
    pairs([c.theme,c.activity,c.note]);
    add(`${c.theme[0]}. ${c.activity[0]}`,`${cap(c.theme[1])}. ${c.activity[1]}`);
    add(`${c.theme[0]}. ${c.note[0]}`,`${cap(c.theme[1])}. ${c.note[1]}`);
    for(const [who,fr,en] of c.staff){
      add(`${cap(c.theme[0])}. ${who} (${fr}) vous accueille.`,`${cap(c.theme[1])}. ${who} (${en}) welcomes you.`);
      add(`${who}, ${fr}.`,`${who}, ${en}.`);
    }
    for(const [fr,en,price,veg] of c.menu){
      add(fr,en);add('· '+fr+(veg?' (végétal)':''),'· '+en+(veg?' (plant-based)':''));
      add(`${fr} ${price} cr`,`${en} ${price} cr`);add(`Carte : ${fr} ${price} cr`,`Menu: ${en} ${price} cr`);
      for(const s of SHIFTS){const p=Math.max(1,Math.round(price*(1+s)));
        add(`${fr} (${p} cr)`,`${en} (${p} cr)`);
        add(`${fr} arrive. Payé une fois : ${p} crédits.`,`${en} arrives. Paid once: ${p} credits.`);}
    }
  }

  /* fashion catalog: [name, silhouette, 2197 adaptation] */
  const LOOKS=[
    [['Gothic Lolita','Gothic Lolita'],['robe structurée, jupon, dentelle noire, coiffe','structured dress, petticoat, black lace, headdress'],['dentelle conductrice, bijoux de données','conductive lace, data jewellery']],
    [['Classic Lolita','Classic Lolita'],['coupe historique, motifs sobres','historical cut, understated prints'],['textile thermorégulé','thermoregulated fabric']],
    [['Sweet Lolita','Sweet Lolita'],['volumes, pastel, motifs ludiques','volume, pastels, playful prints'],['broderie lumineuse discrète','subtle glowing embroidery']],
    [['Punk Lolita','Punk Lolita'],['asymétrie, tartan, bottes','asymmetry, tartan, boots'],['pièces modulaires','modular pieces']],
    [['Ouji','Ouji'],['veste, gilet, pantalon court structuré','jacket, waistcoat, structured short trousers'],['accessoires holographiques','holographic accessories']],
    [['Visual Kei','Visual Kei'],['silhouettes dramatiques, coiffures sculptées','dramatic silhouettes, sculpted hair'],['fibres optiques, scène AR','optical fibres, AR stage']],
    [['Jirai Kei inspiré','Jirai Kei-inspired'],['rubans, contraste sombre/rose','ribbons, dark/pink contrast'],['accessoires personnalisés, sans stigmatisation','custom accessories, without stigma']],
    [['Decora','Decora'],['couches colorées, accessoires multiples','colourful layers, piles of accessories'],['badges numériques','digital badges']],
    [['Fairy Kei','Fairy Kei'],['pastel et références rétro','pastels and retro references'],['textile phosphorescent','glow-in-the-dark fabric']],
    [['Gyaru','Gyaru'],['mode expressive, coiffure et maquillage','expressive fashion, hair and make-up'],['maquillage AR volontaire','opt-in AR make-up']],
    [['Mori Kei','Mori Kei'],['couches naturelles, volumes souples','natural layers, soft volumes'],['fibres biosourcées','bio-based fibres']],
    [['Harajuku mix','Harajuku mix'],['assemblage créatif','creative mix-and-match'],['pièces interchangeables','interchangeable pieces']],
    [['Streetwear Ura-Harajuku','Ura-Harajuku streetwear'],['sneakers, vestes, volumes','sneakers, jackets, volume'],['textiles intelligents','smart fabrics']],
    [['Techwear Tokyo','Techwear Tokyo'],['membranes, coupes techniques','membranes, technical cuts'],['régulation climatique','climate regulation']],
    [['Mode minimaliste','Minimalist fashion'],['lignes nettes, monochrome','clean lines, monochrome'],['tissu électrochrome','electrochromic fabric']],
    [['Cyber-goth','Cyber-goth'],['noir, accessoires techniques','black, technical accessories'],['optiques et prothèses visibles','visible optics and prosthetics']],
    [['Kimono futuriste','Futuristic kimono'],['coupe et obi respectés','cut and obi respected'],['fibres lumineuses intégrées','built-in glowing fibres']],
    [['Yukata futuriste','Futuristic yukata'],['textile léger, motifs saisonniers','light fabric, seasonal prints'],['régulation thermique','thermal regulation']],
    [['Hakama contemporain','Contemporary hakama'],['plis et veste adaptée','pleats and a matching jacket'],['textile résistant','hard-wearing fabric']],
    [['Haori urbain','Urban haori'],['veste superposée','layered jacket'],['membrane anti-mistral','mistral-proof membrane']],
    [['Jinbei futuriste','Futuristic jinbei'],['ensemble léger','light two-piece'],['tissu respirant','breathable fabric']],
    [['Artisan portuaire','Dockside artisan'],['vêtements de travail inspirés du noragi','workwear inspired by the noragi'],['protections modulaires','modular protection']],
    [['Marin phocéen SF','Sci-fi Phocaean sailor'],['marinière technique, veste anti-embruns','technical Breton top, spray-proof jacket']],
    [['Streetwear Massilia','Massilia streetwear'],['survêtement futuriste, sneakers, accessoires AR','futuristic tracksuit, sneakers, AR accessories']],
    [['Techwear Mistral','Techwear Mistral'],['coupe-vent, membranes, capuche','windbreaker, membranes, hood']],
    [['Provençal contemporain','Contemporary Provençal'],['motifs textiles originaux, fibres thermiques','original textile prints, thermal fibres']],
    [['Artisan savon','Soap artisan'],['tablier technique, poches et gants','technical apron, pockets and gloves']],
    [['Docker augmenté','Augmented docker'],['veste robuste, protections modulaires','rugged jacket, modular protection']],
    [['Couture française cyber','French cyber couture'],['tailleur sculpté, tissu électrochrome','sculpted suit, electrochromic fabric']],
    [['Goth romantique français','French romantic goth'],['dentelle, manteau, métal sombre','lace, coat, dark metal']],
    [['Lolita des Deux Rives','Two Shores Lolita'],['silhouette Lolita adulte, motifs maritimes originaux','adult Lolita silhouette, original maritime prints']],
    [['Ouji phocéen','Phocaean Ouji'],['gilet aristocratique, broderie portuaire','aristocratic waistcoat, dockside embroidery']],
    [['Haori du Mistral','Mistral Haori'],['haori adapté au vent, motifs méditerranéens','wind-ready haori, Mediterranean prints']],
    [['Supporter futuriste','Futuristic supporter'],['écharpe et maillot de club fictif','scarf and shirt of a fictional club']]];
  for(const [name,sil,ad] of LOOKS){
    add(name[0],name[1]);add(sil[0],sil[1]);add('— '+sil[0],'— '+sil[1]);
    if(ad){add(ad[0],ad[1]);add('2197 : '+ad[0],'2197: '+ad[1]);}
  }
  add('Uniformes maid et butler hybrides (lot 11)','Hybrid maid and butler uniforms (lot 11)');add('Uniformes maid et butler hybrides','Hybrid maid and butler uniforms');
  add('— dentelle, tablier, motifs maritimes, versions non genrées, employés adultes.','— lace, apron, maritime prints, gender-neutral versions, adult staff.');

  /* quests: id, bible codes, giver, title, brief, completion, steps (label, line, options) */
  const o=(l,n,x)=>({l,n,...(x||{})});
  const QUESTS=[
    {id:'derniere-borne',codes:['HK01','MX05'],giver:'Ren Sato',t:['La dernière borne','The Last Cabinet'],
     b:['Une borne historique de Circuit 16 ne s’allume plus : carte mère grillée, monnayeur d’origine introuvable. Ren veut la sauver plutôt que la remplacer.','A historic Circuit 16 cabinet no longer powers on: fried motherboard, original coin mech nowhere to be found. Ren wants to save it rather than replace it.'],
     d:['La borne rallume son écran d’attraction. Ren colle une étiquette : « restaurée au Cours Julien ».','The cabinet lights up its attract screen again. Ren sticks on a label: “restored on the Cours Julien”.'],
     s:[{l:['Trouver les pièces au Marché des Cartouches','Find the parts at the Marché des Cartouches'],o:[
          o(['Acheter les pièces au stand','Buy the parts at the stall'],['Le marchand emballe la carte mère dans du papier journal de 2160.','The seller wraps the motherboard in newspaper from 2160.'],{pay:60}),
          o(['Demander à un artisan du marché de refaire la pièce (une heure d’aide au stand)','Ask a market artisan to remake the part (an hour’s help at the stall)'],['L’artisan ressoude la carte d’origine pendant que vous tenez son étal.','The artisan resolders the original board while you mind the stall.'])]},
        {l:['Remonter la borne et la tester avec Ren','Reassemble the cabinet and test it with Ren'],o:[
          o(['Tester en jouant une borne de Circuit 16','Test it by playing a Circuit 16 cabinet'],['La partie passe sans un hoquet. Ren range son tournevis.','The run goes through without a hiccup. Ren puts his screwdriver away.'],{arcade:1}),
          o(['Tester pas à pas avec Ren (diagnostic)','Test it step by step with Ren (diagnostics)'],['Ren lit les tensions une à une. Tout est vert.','Ren reads the voltages one by one. All green.'])]}]},
    {id:'pince-capricieuse',codes:['HC01'],giver:'Ren Sato',t:['La pince capricieuse','The Fickle Claw'],
     b:['Gabian Catch, la pince de l’étage capture, rate tout. L’exploitant soupçonne un réglage ; Ren veut la réparer sans manipuler ses chances.','Gabian Catch, the claw on the prize floor, misses everything. The operator suspects a setting; Ren wants to fix it without rigging its odds.'],
     d:['La pince attrape ce qu’elle doit attraper, ni plus ni moins. Ren affiche le réglage à côté du monnayeur.','The claw grabs what it should grab, no more, no less. Ren posts the setting next to the coin mech.'],
     s:[{l:['Lire le journal de la pince à l’étage capture','Read the claw’s log on the prize floor']},
        {l:['Régler la pince de façon transparente','Tune the claw transparently'],o:[
          o(['Régler une force constante et l’afficher sur la vitre','Set a constant strength and display it on the glass'],['« Force de prise : constante. Entraînement gratuit. » La vitre l’annonce désormais.','“Grip strength: constant. Free practice.” The glass now says so.']),
          o(['Remettre la pince en entraînement gratuit, récompenses plafonnées','Switch the claw back to free practice, with capped rewards'],['Plus de crédit par tentative : on s’entraîne, et la vitrine indique le plafond.','No more credit per attempt: people practise, and the window shows the cap.'])]}]},
    {id:'dentelle-licence',codes:['HK02'],giver:'Aiko Laurent',t:['Dentelle sous licence','Lace Under Licence'],
     b:['Un studio a déposé sous licence une robe tirée d’un patron libre d’Aiko et réclame des droits aux couturières du quartier.','A studio has licensed a dress taken from one of Aiko’s free patterns and is demanding royalties from the district’s seamstresses.'],
     d:['Le patron reste libre. Aiko l’épingle de nouveau au mur de la galerie.','The pattern stays free. Aiko pins it back on the gallery wall.'],
     s:[{l:['Examiner la copie sous licence en vitrine','Examine the licensed copy in the window']},
        {l:['Retrouver le patron original daté aux archives','Find the dated original pattern in the archives']},
        {l:['Faire reconnaître le patron libre','Have the free pattern recognised'],o:[
          o(['Médiation : Camille réunit Aiko et le studio','Mediation: Camille brings Aiko and the studio together'],['Le studio retire sa licence et cite le patron d’Aiko au catalogue.','The studio withdraws its licence and credits Aiko’s pattern in the catalog.']),
          o(['Preuve : présenter le registre daté de la Bibliothèque','Proof: present the Bibliothèque’s dated register'],['La date du registre précède la licence de trois ans. L’affaire s’arrête là.','The register’s date predates the licence by three years. The matter ends there.'])]}]},
    {id:'coupe-du-mistral',codes:['HK03','MX02'],giver:'Haru Nakamura',t:['La Coupe du Mistral','The Mistral Cup'],
     b:['Le tournoi des deux rives croise pétanque virtuelle et rythme. Haru cherche des joueurs, ou des bras pour l’organiser proprement.','The two-shores tournament mixes virtual pétanque and rhythm. Haru is looking for players, or for hands to run it properly.'],
     d:['La Coupe du Mistral est remise sous les applaudissements. Aucun pari n’a été pris, le règlement est resté affiché.','The Mistral Cup is awarded to applause. No bets were taken; the rules stayed on the wall.'],
     s:[{l:['Manche de pétanque virtuelle au Bar des Boulistes','Virtual pétanque round at the Bar des Boulistes'],o:[
          o(['Jouer la manche (borne d’adresse)','Play the round (skill cabinet)'],['Votre boule s’arrête à un doigt du cochonnet. Simulation sportive, sans mise.','Your boule stops a finger’s width from the jack. A sports simulation, no stakes.'],{arcade:1}),
          o(['Tenir la feuille de marque (assistance)','Keep the score sheet (assisting)'],['Vous notez les points, Haru vérifie. Personne ne conteste.','You record the points, Haru checks. Nobody disputes them.'])]},
        {l:['Finale de rythme au Dôme Versus','Rhythm final at the Dôme Versus'],o:[
          o(['Jouer la finale sur une borne de rythme','Play the final on a rhythm cabinet'],['Le public du Dôme suit vos frappes sur l’écran géant.','The Dôme crowd follows your hits on the giant screen.'],{arcade:1}),
          o(['Arbitrer la finale avec Haru (règles affichées)','Referee the final with Haru (rules on display)'],['Les règles défilent sur le mur ; la finale se joue sans litige.','The rules scroll across the wall; the final is played without dispute.'])]}]},
    {id:'avatar-sans-proprietaire',codes:['HK04','HC05'],giver:'Noa Fujimoto',t:['Avatar sans propriétaire','Avatar Without an Owner'],
     b:['L’avatar de scène de Noa chante dans des publicités « Licence avatar » de SÔMA. Le contrat disait « capture », pas « cession ».','Noa’s stage avatar sings in SÔMA’s “Avatar License” ads. The contract said “capture”, not “transfer”.'],
     d:['Noa récupère son avatar. Les écrans « Licence avatar » passent en noir pendant une seconde, puis diffusent autre chose.','Noa gets her avatar back. The “Avatar License” screens go black for a second, then show something else.'],
     s:[{l:['Relever le contrat de capture au Studio Avatar','Retrieve the capture contract at the Studio Avatar']},
        {l:['Établir les droits d’image','Establish the image rights'],o:[
          o(['Recours : déposer les captures datées','Appeal: file the dated captures'],['Le dépôt horodaté prouve l’antériorité de l’avatar de Noa.','The timestamped filing proves that Noa’s avatar came first.']),
          o(['Audit fictif : faire relire le contrat par le Cercle des Veilleurs','Fictional audit: have the Cercle des Veilleurs review the contract'],['Le Cercle relève la clause abusive : la capture ne valait pas cession.','The Cercle flags the unfair clause: capture did not amount to transfer.'])]},
        {l:['Une photo à soi : faire retirer les photos prises sans accord','A photo of one’s own: have the photos taken without consent removed'],
         n:['La Maison Dentelle décroche les clichés pris sans consentement et affiche sa règle.','The Maison Dentelle takes down the shots taken without consent and posts its rule.']}]},
    {id:'kimono-du-mistral',codes:['HK05'],giver:'Kenji Vidal',t:['Le kimono du mistral','The Mistral Kimono'],
     b:['Kenji veut transmettre la coupe d’un kimono qui tienne au mistral : coupe et obi respectés, membrane cachée dans la doublure.','Kenji wants to pass on the cut of a kimono that holds up in the mistral: cut and obi respected, a membrane hidden in the lining.'],
     d:['La pièce tient au vent sur la terrasse. Kenji ne dit rien ; il hoche la tête.','The piece holds in the wind on the terrace. Kenji says nothing; he nods.'],
     s:[{l:['Réunir tissu et membrane anti-mistral','Gather fabric and a mistral-proof membrane'],o:[
          o(['Acheter le métrage','Buy the length of fabric'],['Trois mètres de soie technique et une membrane respirante.','Three metres of technical silk and a breathable membrane.'],{pay:40}),
          o(['Échanger un doublon de collection contre les chutes','Trade a duplicate collectible for the offcuts'],['La boutique accepte votre doublon contre ses chutes de membrane.','The shop takes your duplicate in exchange for its membrane offcuts.'],{dupe:1})]},
        {l:['Coudre la pièce','Sew the piece'],o:[
          o(['Atelier : coudre avec Kenji','Workshop: sew with Kenji'],['Kenji corrige votre point deux fois, puis plus du tout.','Kenji corrects your stitch twice, then not at all.']),
          o(['Échange : un artisan vous cède une tenue contre une journée d’atelier','Exchange: an artisan lets you have an outfit for a day’s work in the workshop'],['Une artisane vous confie la pièce finie ; vous lui rendez une journée.','An artisan entrusts you with the finished piece; you give her a day in return.'])]}]},
    {id:'dentelle-et-sel',codes:['MX07','HC03'],giver:'Aiko Laurent',t:['Dentelle et Sel','Lace and Salt'],
     b:['La Maison Dentelle veut un uniforme hybride, dentelle et motifs maritimes, que l’équipe choisit librement de porter.','The Maison Dentelle wants a hybrid uniform, lace and maritime prints, that the staff are free to choose to wear.'],
     d:['L’uniforme « Dentelle et Sel » est adopté par celles et ceux qui le veulent. Les autres gardent le leur.','The “Lace and Salt” uniform is adopted by those who want it. The others keep their own.'],
     s:[{l:['Dessiner l’uniforme hybride','Design the hybrid uniform'],o:[
          o(['Version robe et tablier','Dress-and-apron version'],['Dentelle noire, tablier à motif de cordage.','Black lace, an apron with a rope print.']),
          o(['Version non genrée','Gender-neutral version'],['Veste courte, gilet, pantalon : même dentelle, même cordage.','Short jacket, waistcoat, trousers: same lace, same rope print.'])]},
        {l:['Proposer l’uniforme à l’équipe, sans obligation','Offer the uniform to the staff, with no obligation'],
         n:['L’équipe essaie, garde ce qui lui plaît, et le règlement affiche « uniforme au choix ».','The staff try it on, keep what they like, and the rules now read “uniform optional”.']}]},
    {id:'memoire-16-bits',codes:['HK06'],giver:'Mei Tanaka',t:['Mémoire 16 bits','16-Bit Memory'],
     b:['« Pixel Darse », un jeu fictif sans éditeur ni serveur, disparaît avec ses dernières cartouches.','“Pixel Darse”, a fictional game with no publisher and no server, is vanishing with its last cartridges.'],
     d:['Le jeu est préservé. Mei ajoute une ligne à son registre : « Pixel Darse — vivant ».','The game is preserved. Mei adds a line to her register: “Pixel Darse — alive”.'],
     s:[{l:['Retrouver une cartouche de « Pixel Darse »','Track down a “Pixel Darse” cartridge'],o:[
          o(['Acheter la cartouche','Buy the cartridge'],['Étiquette délavée, mais le connecteur brille.','The label is faded, but the connector shines.'],{pay:30}),
          o(['Échanger un doublon de collection','Trade a duplicate collectible'],['Le collectionneur préfère votre doublon à vos crédits.','The collector prefers your duplicate to your credits.'],{dupe:1})]},
        {l:['Préserver le jeu','Preserve the game'],o:[
          o(['Restaurer et rejouer sur une borne de la salle','Restore it and replay it on one of the room’s cabinets'],['Le jeu se lance. Mei filme l’écran d’attraction pour l’archive.','The game boots. Mei films the attract screen for the archive.'],{arcade:1}),
          o(['Archiver le code (copie déposée à la Bibliothèque des Mondes)','Archive the code (a copy lodged at the Bibliothèque des Mondes)'],['La copie part aux archives, avec sa notice.','The copy goes to the archives, with its record.'])]}]},
    {id:'cartes-de-la-criee',codes:['HC02','HC07','MX08'],giver:'Haru Nakamura',t:['Les cartes de la Criée','The Cards of the Criée'],
     b:['Un jeu de cartes physique original, « Criée des Données », a perdu ses règles. Haru veut le restaurer et l’ouvrir en tournoi.','An original physical card game, “Criée des Données”, has lost its rules. Haru wants to restore it and open it up to tournament play.'],
     d:['Le deck circule à nouveau. Aucun booster payant : les cartes s’échangent ou se gagnent.','The deck is circulating again. No paid boosters: cards are traded or won.'],
     s:[{l:['Restaurer le deck oublié (règles et cartes)','Restore the forgotten deck (rules and cards)']},
        {l:['Tournoi : participer ou arbitrer','Tournament: take part or referee'],o:[
          o(['Participer sur une borne de cartes','Take part on a card cabinet'],['Votre deck tient jusqu’au dernier tour.','Your deck holds out to the last turn.'],{arcade:1}),
          o(['Arbitrer avec les règles publiées','Referee with the published rules'],['Les règles sont lues à voix haute avant chaque table.','The rules are read aloud before each table.'])]},
        {l:['Médiation : une carte contestée au Café des Deux Rives','Mediation: a disputed card at the Café des Deux Rives'],o:[
          o(['Rendre la carte originale à son autrice','Return the original card to its author'],['L’autrice récupère son illustration ; le joueur garde une copie signée.','The author gets her illustration back; the player keeps a signed copy.']),
          o(['Proposer un échange équitable','Propose a fair trade'],['Deux cartes contre une, sous les yeux de toute la table.','Two cards for one, in front of the whole table.'])]}]},
    {id:'convention-surveillance',codes:['HK07'],giver:'Camille Ishikawa',t:['Convention sous surveillance','Convention Under Surveillance'],
     b:['La « Convention sécurisée » du Directoire veut filmer chaque visiteur de la convention cosplay. Camille veut protéger leur vie privée.','The Directoire’s “Secured Convention” wants to film every visitor to the cosplay convention. Camille wants to protect their privacy.'],
     d:['La convention se tient. Les visiteurs savent où ils sont filmés, et où ils ne le sont pas.','The convention goes ahead. Visitors know where they are filmed, and where they are not.'],
     s:[{l:['Relever l’emplacement des caméras de la convention','Map the positions of the convention’s cameras']},
        {l:['Protéger la vie privée des visiteurs','Protect the visitors’ privacy'],o:[
          o(['Négocier avec le Directoire des zones sans captation','Negotiate recording-free zones with the Directoire'],['Le Directoire accepte des zones blanches signalées. Camille les fait peindre au sol.','The Directoire agrees to signposted blind zones. Camille has them painted on the ground.']),
          o(['Réseau fictif : brouiller les caméras','Fictional network: jam the cameras'],['Les flux tournent en boucle sur une salle vide. Le Directoire n’apprécie pas.','The feeds loop on an empty room. The Directoire is not amused.'],{energy:20})]}]},
    {id:'mecha-de-quartier',codes:['HK08','HC09'],giver:'Yuna Mori',t:['Mecha de quartier','Neighbourhood Mecha'],
     b:['Le mecha d’exposition du Hall Mecha s’est figé, et R-07, le robot de service du Café Mecha, renverse les tasses.','The Hall Mecha’s exhibition mecha has frozen, and R-07, the Café Mecha’s service robot, keeps spilling the cups.'],
     d:['Le mecha salue de nouveau les visiteurs. R-07 sert sans renverser.','The mecha greets visitors again. R-07 serves without spilling.'],
     s:[{l:['Diagnostiquer le mecha d’exposition','Diagnose the exhibition mecha']},
        {l:['Réparer R-07, l’assistant du Café Mecha','Repair R-07, the Café Mecha’s assistant'],o:[
          o(['Pièces : remplacer le servo','Parts: replace the servo'],['Servo neuf, R-07 porte de nouveau trois tasses sans trembler.','New servo: R-07 carries three cups again without shaking.'],{pay:35}),
          o(['Diagnostic : recalibrer sans pièce','Diagnostics: recalibrate without parts'],['Un capteur était simplement décalé de deux degrés.','One sensor was simply two degrees off.'])]}]},
    {id:'cafe-des-inventeurs',codes:['HK09','MX09'],giver:'Mei Tanaka',t:['Le café des inventeurs','The Inventors’ Café'],
     b:['Le prototype collectif du Café des Inventeurs attend son matériel, bloqué à la Gare Hikari.','The Café des Inventeurs’ collective prototype is waiting for its hardware, stuck at the Gare Hikari.'],
     d:['Le prototype tourne sur la table du fond. Il ne sert à rien d’utile, et tout le monde l’adore.','The prototype runs on the back table. It does nothing useful, and everybody loves it.'],
     s:[{l:['Récupérer le matériel du tram des créateurs','Collect the hardware from the makers’ tram'],o:[
          o(['Livraison : porter les caisses','Delivery: carry the crates'],['Trois caisses, deux escaliers, un tram.','Three crates, two staircases, one tram.']),
          o(['Médiation : convaincre le transporteur de livrer','Mediation: persuade the carrier to deliver'],['Le transporteur accepte une livraison groupée avec le festival.','The carrier agrees to a delivery combined with the festival’s.'])]},
        {l:['Monter le prototype collectif','Assemble the collective prototype']}]},
    {id:'nuit-des-createurs',codes:['HK10'],giver:'Yuna Mori',t:['Nuit des créateurs','Makers’ Night'],
     b:['Yuna prépare un défilé où chaque tenue peut se porter avec une prothèse, un fauteuil ou une canne.','Yuna is preparing a show where every outfit can be worn with a prosthesis, a wheelchair or a cane.'],
     d:['Le défilé se termine sur le costume de Yuna. Le patron est publié, libre.','The show closes on Yuna’s costume. The pattern is published, free.'],
     s:[{l:['Préparer le défilé','Prepare the show'],o:[
          o(['Création : concevoir une pièce accessible','Design: create an accessible piece'],['Une manche qui s’ouvre d’une main, sans aiguille.','A sleeve that opens with one hand, no needle required.']),
          o(['Logistique : rampes, cabines et ordre de passage','Logistics: ramps, changing booths and running order'],['Tout le monde passe, personne n’attend dans l’escalier.','Everyone gets through; nobody waits on the stairs.'])]},
        {l:['Lancer le défilé à la Galerie Minuit','Open the show at the Galerie Minuit']}]},
    {id:'minuit-sur-scene',codes:['HC08','MX06'],giver:'Noa Fujimoto',t:['Minuit sur scène · Fréquence 13','Midnight on Stage · Fréquence 13'],
     b:['Noa veut remonter sur scène avec une performance originale, entre Visual Kei et hip-hop marseillais.','Noa wants to get back on stage with an original performance, somewhere between Visual Kei and Marseille hip-hop.'],
     d:['Noa chante avec sa voix et son visage. La salle reprend le refrain qu’elle ne connaissait pas une heure plus tôt.','Noa sings with her own voice and face. The room joins in on a chorus it didn’t know an hour earlier.'],
     s:[{l:['Préparer la performance originale','Prepare the original performance'],o:[
          o(['Composer sur une borne de rythme','Compose on a rhythm cabinet'],['La boucle tient ; Noa chante dessus du premier coup.','The loop holds; Noa sings over it on the first take.'],{arcade:1}),
          o(['Régie : lumières, sous-titres et volume réglable','Stage management: lights, subtitles and adjustable volume'],['Lumière réduite pour qui le demande, sous-titres sur le mur.','Dimmed lights for anyone who asks, subtitles on the wall.'])]},
        {l:['Jouer devant la Guinguette Holographique','Perform in front of the Guinguette Holographique']}]},
    {id:'jardin-des-saisons',codes:['HK11','MX10'],giver:'Kenji Vidal',t:['Le jardin des saisons · Une terrasse pour tous','The Garden of the Seasons · A Terrace for All'],
     b:['Le Jardin des Lanternes s’abîme et la terrasse voisine est privatisée. Kenji veut rendre l’un et ouvrir l’autre.','The Jardin des Lanternes is falling into disrepair and the terrace next door has been privatised. Kenji wants to restore the one and open the other.'],
     d:['Le jardin rouvre, la terrasse aussi. Une rampe, des sièges, des lanternes basses.','The garden reopens, and so does the terrace. A ramp, seats, low lanterns.'],
     s:[{l:['Relever marches et lanternes cassées','Record the broken steps and lanterns']},
        {l:['Négocier l’accès public et la rampe','Negotiate public access and the ramp'],o:[
          o(['Réparation : financer la rampe','Repair: fund the ramp'],['La rampe est posée le soir même.','The ramp is installed that very evening.'],{pay:50}),
          o(['Coopération : terrasse partagée entre commerçants','Cooperation: a terrace shared between shopkeepers'],['Les tables restent, l’allée aussi. Tout le monde passe.','The tables stay, and so does the aisle. Everyone gets through.'])]}]},
    {id:'deux-rives-une-voix',codes:['HK12'],giver:'Camille Ishikawa',t:['Deux rives, une voix','Two Shores, One Voice'],
     b:['Les branches de KŌSA se disputent les licences d’avatars et l’accès aux ateliers. Camille demande quelqu’un qui a travaillé avec chacune.','KŌSA’s branches are fighting over avatar licences and access to the workshops. Camille is asking for someone who has worked with each of them.'],
     d:['KŌSA reste un carrefour : pas une seule voix, mais une table où chacun parle.','KŌSA remains a crossroads: not a single voice, but a table where everyone speaks.'],
     s:[{l:['Écouter le Cercle des Veilleurs et la Maison des Saisons','Hear out the Cercle des Veilleurs and the Maison des Saisons']},
        {l:['Écouter Circuit 16 et le Studio Hikari','Hear out Circuit 16 and the Studio Hikari']},
        {l:['Proposer un compromis','Propose a compromise'],o:[
          o(['Une charte commune des patrons et avatars libres','A shared charter of free patterns and avatars'],['Chaque branche signe ; personne n’a tout obtenu.','Every branch signs; nobody got everything.']),
          o(['Un comité tournant des six branches','A rotating committee of the six branches'],['Une chaise par branche, une présidence qui tourne chaque saison.','One chair per branch, and a chair of the committee that rotates every season.'])]}]},
    {id:'navette-et-matcha',codes:['HC04','MX04'],giver:'Kenji Vidal',t:['Navette & Matcha','Navette & Matcha'],
     b:['Le Café des Deux Rives et le salon de thé des Saisons préparent un menu commun pour la soirée des Deux Rives.','The Café des Deux Rives and the Saisons tea room are preparing a joint menu for the Two Shores evening.'],
     d:['Le menu des Deux Rives est servi, avec une option végétale et sans alcool à chaque ligne.','The Two Shores menu is served, with a plant-based, alcohol-free option on every line.'],
     s:[{l:['Composer le menu collaboratif','Put together the joint menu'],o:[
          o(['Navette au matcha et thé de garrigue','Matcha navette and garrigue herbal tea'],['La navette garde sa fleur d’oranger, le matcha l’adoucit.','The navette keeps its orange blossom; the matcha softens it.']),
          o(['Panisse et onigiri, version végétale','Panisse and onigiri, plant-based version'],['Pois chiche et riz : tout le monde mange.','Chickpea and rice: everyone eats.'])]},
        {l:['Servir le menu au salon de thé','Serve the menu in the tea room']}]},
    {id:'capsule-manquante',codes:['HC06','MX03'],giver:'Mei Tanaka',t:['La capsule manquante · Le Santon perdu','The Missing Capsule · The Lost Santon'],
     b:['Il manque un santon à la série d’une collectionneuse : un exemplaire ébréché dort à la Clinique Kintsugi.','One santon is missing from a collector’s series: a chipped copy lies forgotten at the Clinique Kintsugi.'],
     d:['Le santon est restauré à l’or. La collectionneuse vous en offre un double.','The santon is restored with gold. The collector gives you a spare.'],
     s:[{l:['Chercher le santon au comptoir des capsules','Look for the santon at the capsule counter'],o:[
          o(['Échanger un de vos doublons au comptoir','Trade one of your duplicates at the counter'],['Le comptoir note l’échange, sans tirage.','The counter records the trade, with no draw.'],{dupe:1}),
          o(['Suivre la piste de l’exemplaire ébréché','Follow the trail of the chipped copy'],['Le registre du comptoir mène à la Clinique Kintsugi.','The counter’s register leads to the Clinique Kintsugi.'])]},
        {l:['Restaurer la miniature et sa fiche d’archive à l’Atelier Savon & Kintsugi','Restore the miniature and its archive record at the Atelier Savon & Kintsugi']}]},
    {id:'nuit-des-bornes',codes:['HC10'],giver:'Haru Nakamura',t:['La nuit des bornes','Arcade Night'],
     b:['Haru et Ren organisent la Nuit des bornes : mode libre gratuit, tournois contre l’IA, aucun jeton payant.','Haru and Ren are organising Arcade Night: free play, tournaments against the AI, no paid tokens.'],
     d:['La Nuit des bornes est lancée. Le mode libre reste gratuit jusqu’à l’aube.','Arcade Night is under way. Free play stays free until dawn.'],
     s:[{l:['Préparer le festival : bornes en libre accès','Prepare the festival: cabinets on open access']},
        {l:['Ouvrir la Nuit des bornes','Open Arcade Night'],o:[
          o(['Jouer une borne pendant la Nuit des bornes (21 h – 2 h)','Play a cabinet during Arcade Night (21:00 – 2:00)'],['La salle applaudit le premier score de la nuit.','The room applauds the first score of the night.'],{arcade:1,ev:'nuit-des-bornes'}),
          o(['Accueillir le public (préparation, à toute heure)','Welcome the public (preparation, at any hour)'],['Vous montrez les sorties, les sièges et le volume réglable.','You point out the exits, the seats and the adjustable volume.'])]}]},
    {id:'festival-deux-rives',codes:['MX01'],giver:'Camille Ishikawa',t:['Festival des Deux Rives','Two Shores Festival'],
     b:['Convention, musique et gastronomie : le festival partagé entre les branches de KŌSA et les acteurs locaux, sans compétition entre origines.','Convention, music and food: the festival shared between KŌSA’s branches and local players, with no competition between origins.'],
     d:['Le festival des Deux Rives a lieu. Personne n’a eu à choisir une rive.','The Two Shores Festival takes place. Nobody had to choose a shore.'],
     s:[{l:['Accueillir les exposants à la Gare Hikari','Welcome the exhibitors at the Gare Hikari']},
        {l:['Ouvrir le festival','Open the festival'],o:[
          o(['Ouvrir le festival (18 h – 23 h)','Open the festival (18:00 – 23:00)'],['Les lanternes s’allument une à une au-dessus du Cours Julien.','The lanterns light up one by one above the Cours Julien.'],{ev:'festival-deux-rives'}),
          o(['Préparer celui du lendemain (alternative si l’horaire est passé)','Prepare the next day’s (alternative if the time slot has passed)'],['Vous accrochez les lanternes de demain avec les Veilleurs.','You hang tomorrow’s lanterns with the Veilleurs.'])]}]}];
  const questsOf={};
  for(const q of QUESTS)questsOf[q.giver]=(questsOf[q.giver]||0)+1;
  for(const q of QUESTS){
    const G=q.giver;
    wrap(q.t,'','');pairs([q.b,q.d]);
    wrap(q.t,'Contrat « ','Contract “',' »','”');
    wrap(q.t,'Quête acceptée : ','Quest accepted: ');
    wrap(q.t,'','',' (plus tard)',' (later)');
    wrap(q.t,'Cette étape fait partie de « ','This step is part of “',` », proposée par ${G}.`,`”, offered by ${G}.`);
    add(`Contrat « done », reçu contract-hikari-${q.id}. ${q.d[0]}`,`Contract “done”, receipt contract-hikari-${q.id}. ${q.d[1]}`);
    for(const c of q.codes){wrap(q.t,c+' → ',c+' → ');wrap(q.t,'Couverture : '+c+' → ','Coverage: '+c+' → ');wrap(q.t,c+' → ',c+' → ','.','.');}
    for(const [name] of Object.values(EVENTS))
      wrap(q.t,`« ${G} cherche de l’aide : `,`“${G} is looking for help: `,`. » « Ce soir ou demain : ${name[0]}`,`.” “Tonight or tomorrow: ${name[1]}`);
    q.s.forEach((s,i)=>{
      add(s.l[0],s.l[1]);if(s.n)add(s.n[0],s.n[1]);
      add(`${i+1}. ${s.l[0]}`,`${i+1}. ${s.l[1]}`);
      add(`étape ${i+1} : ${s.l[0]}`,`step ${i+1}: ${s.l[1]}`);
      add('Suivant : '+s.l[0],'Next: '+s.l[1]);
      add(`L’étape en cours est ailleurs : ${s.l[0]}.`,`The current step is elsewhere: ${s.l[1]}.`);
      if(!s.o)return;
      add(s.o.map(x=>x.l[0]).join(' / '),s.o.map(x=>x.l[1]).join(' / '));
      for(const x of s.o){
        add(x.l[0],x.l[1]);add(x.n[0],x.n[1]);
        if(x.pay)add(`${x.l[0]} : Crédits insuffisants (${x.pay}).`,`${x.l[1]}: Not enough credits (${x.pay}).`);
        if(x.dupe)add(`${x.l[0]} : Aucun doublon de collection (capsules du Circuit 16).`,`${x.l[1]}: No duplicate collectible (Circuit 16 capsules).`);
        if(x.energy){add(`${x.l[0]} : Charge cyberdeck insuffisante · ${x.energy} requise.`,`${x.l[1]}: Not enough cyberdeck charge · ${x.energy} required.`);
          add(`Charge cyberdeck insuffisante · ${x.energy} requise.`,`Not enough cyberdeck charge · ${x.energy} required.`);}
        if(x.ev)add(`${x.l[0]} : Hors horaire : ${EVENTS[x.ev][0][0]}`,`${x.l[1]}: Off schedule: ${EVENTS[x.ev][0][1]}`);
        if(x.arcade)add(`${x.l[0]} : Aucune borne jouable correspondante n’est disponible ici.`,`${x.l[1]}: No matching playable cabinet is available here.`);
      }
    });
  }
  for(const [name,role,arc,lines] of NPCS){
    pairs([role,arc,...lines]);
    add(`Habitant : ${name}, ${role[0]}.`,`Resident: ${name}, ${role[1]}.`);
    add('Arc : '+arc[0],'Arc: '+cap(arc[1]));
    for(let d=0,t=questsOf[name]||0;d<=t;d++)add(`arc : ${arc[0]} (${d}/${t})`,`arc: ${arc[1]} (${d}/${t})`);
  }
  I.register('en',D);
})(typeof window!=='undefined'?window:globalThis);
