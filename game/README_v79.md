# v0.79 — La ville affichée (en cours)

Cette édition construit la v0.79 sur la v0.78 gelée. Elle est livrée par lots ([spécification](../docs/specs/v79-ville-affichee/spec.md), [plan](../docs/specs/v79-ville-affichee/plan.md)). Les producteurs 66–78 restent gelés.

## Lancer

```sh
python3 lancer.py --prepare-only
python3 lancer.py --no-browser
python3 game/tools/serve_v79.py --no-browser --port 8790
```

## Illustrations

Les 675 illustrations de `game/art/illustrations/` (affiches, publicités, contre-pubs, logos, portraits, liens, lieux, intérieurs, escouades, textures de façade, écrans de chargement, key art ; le détail par type est dans `game/data/v79/FEATURE_REPORT.json`) sont générées par IA à partir de `game/art/prompts.json` avec `game/tools/generate_illustrations.py`. Ce sont des interprétations artistiques ; elles ne représentent aucune façade, enseigne ou personne réelle. Le build vérifie chaque fichier contre le SHA-256 de `manifest.json`, et l'hébergement les copie à côté du HTML.

Vague du 21 décembre 2026 : 120 images ajoutées et branchées. 9 pubs (transports, zinc, salle des bornes, Euromed, Sodium, permanence), 14 contre-pubs, 12 lieux de la bible, 6 intérieurs, 6 escouades, 11 portraits de personnel et de chefs, 36 portraits de rôles PNJ (`pnj-01…36`), 20 illustrations de liens (sans contenu explicite, montrées dès le palier « loyauté ») et 6 textures de façade raccordables.

- Les textures sont appliquées aux murs des lieux de la bible par `landmarks-runtime.js`, avec une répétition tous les 12 m, un maximum de 512 px et une libération avec les volumes lointains.
- Le filtre du générateur a refusé trois fois de retoucher la pub source « Citoyenneté premium ». Sa contre-pub a donc été dessinée sans image de base. Le champ `counters` du manifeste indique la pub qu'elle contre.
- Douze portraits de rôles PNJ ont été refaits pour varier l'âge, le genre et l'origine. Le bar sans alcool a été redessiné sans bouteilles d'alcool.
- Le bloc tricolore façon logo officiel de `pub-cadastre-des-corps` a été effacé à la main.

Vague du 21 décembre 2026 (corps et modes) : 84 images.
- 28 planches de mode complètent les 34 styles du Passage Hikari (Codex › Passage Hikari › mode), avec les uniformes maid et butler hybrides.
- 14 planches de styles : les 12 styles futuristes du lot 04, en quatre tenues chacun, plus les coiffures et les accessoires.
- 6 états corporels, 24 augmentations (six familles de quatre) et 12 profils de référence.
- Pages ajoutées par `arsenal-runtime.js` : Codex › Styles futuristes, Corps augmentés et Profils de référence. Ce sont des catalogues illustrés de la bible : le jeu n'a toujours aucun rendu d'apparence, et aucun implant ni build jouable n'a été ajouté. Les augmentations en jeu restent les puces et l'équipement natifs.

Vague du 21 décembre 2026 (catalogues restants) : 151 images.
- 66 écrans de bornes et illustrations de loisirs : les 75 entrées du catalogue d'arcade ont maintenant une image (`borne-<id>`).
- Atelier : 24 icônes de recettes et 4 icônes de composants, dans le Codex.
- Passage Hikari : 7 vitrines de collection et 6 affiches d'événements, dans l'agenda du Codex et parmi les publicités du quartier.
- Bible partagée : 20 programmes et 8 contre-IA du cyberespace, et 16 mégastructures. Ils sont présentés dans deux nouvelles pages de `bible-runtime.js` : Codex › Programmes et contre-IA, et Codex › Mégastructures. Ce sont des fiches : aucun programme jouable ni niveau n'est ajouté.

## Lot 0 — socle de l'édition

`build_v79.py`, `tools/build_metropole_viewer_v79.py`, `tools/serve_v79.py` et `tools/launch_cache_v79.py` reprennent le contrat de la v0.78 : parent 0.78 reconstruit et contrôlé par SHA-256, sources 0.78 gelées et entrées inchangées pendant la reconstruction. Le lanceur et l'hébergement visent la 0.79.

## Lot 1 — Codex des factions et écran de chargement

- **Codex des factions** : le menu Pause, section « Ville & contacts », ouvre un Codex des 8 factions avec logo, affiche, district, contact (portrait) et lore. La réputation affichée est lue dans `state.reputation[district]` ; aucun état ni domaine de sauvegarde n'est ajouté. « Fermer » ramène au menu Pause. Échap reste géré par la pause native : il revient au jeu et ferme aussi le Codex.
- **Écran de chargement** : l'écran natif « Préparation de l'accès » de la carte (`#v62-loading`) affiche l'illustration du district courant et une astuce. Un district sans illustration reçoit une image stable choisie parmi les 8. L'habillage disparaît quand l'écran natif se masque. La pause et la transition restent celles du jeu.

## Marseille réelle d'abord, cyberespace ensuite

Le jeu démarre désormais dans la vraie carte : les cellules OSM/IGN du centre de Marseille.

- **Accueil** : « Entrer dans Marseille » devient le premier bouton, mis en avant. « Reprendre » et « Nouvelle continuité » gardent leur logique de sauvegarde native (y compris après rechargement d'une sauvegarde faite dans le cyberespace), puis amènent le joueur dans la cellule réelle mémorisée par l'Atlas : `selected`, sinon la dernière visitée, sinon `V52-MC-33`. Un démarrage refusé ou en échec garde son panneau et ses messages.
- **Cyberespace** : l'ancienne ville conceptuelle (Station Zéro, Hall Saint-Charles Zéro, districts de l'histoire) est conservée telle quelle comme *Néo-Massilia simulée*. Le menu Pause, section « Carte & exploration », propose « Plonger dans le cyberespace », qui rejoint le dernier lieu conceptuel enregistré par l'Atlas (`lastHistorical`), puis « Revenir à Marseille réelle ».
- **Signalétique** : dans le cyberespace, un bandeau « CYBERESPACE · NÉO-MASSILIA SIMULÉE » et une trame visuelle légère s'affichent. Ils ne changent ni la visée, ni les collisions, ni la pause.
- **Refus** : la transition est refusée en conduite, pendant une autre transition ou en état de récupération. Aucun état ni domaine de sauvegarde n'est ajouté ; les propriétaires restent `__SOMA_V54__.enter` (cellule réelle) et `enterZone` (zone conceptuelle).

Les histoires, contrats et contacts existants restent attachés aux z## Lots 2 à 7 et bible en jeu

Chaque lot est une extension autonome (`game/tools/v79_<nom>.py` et `game/src/v79/<nom>-runtime.js`). Aucune ne crée de clé de stockage ni de domaine de sauvegarde.

- **Panneaux 3D (lot 2, `v79_billboards`)** :
  - Dans la ville conceptuelle, les kiosques d'affiche portent l'affiche de la faction du district. Jusqu'à 2 publicités sont posées sur des murs donnant sur la rue.
  - Dans les cellules réelles, jusqu'à 4 panneaux publicitaires **fictifs** sont posés à 3,4 m sur des murs de bâtiments sourcés. Ils sont marqués `fictionalOverlay` et ne représentent aucun relevé.
  - Les panneaux n'ajoutent ni collision ni navigation.
  - Au plus 6 textures de 512 px sont chargées à la fois ; elles sont libérées au changement de zone. Si une image ne charge pas, la face native reste visible.
- **Réputation de faction (lot 3, `v79_factions`)** :
  - C'est une vue sur `state.reputation[district]`, en cinq paliers : Hostile ≤ −5, Méfiant −4 à −2, Neutre, Favorable 2 à 4, Allié ≥ 5.
  - Dans les comptoirs du district, les prix varient de +10 % à −10 % selon le palier, et le service est refusé en Hostile.
  - Rivalité SÔMA ↔ NULL : un gain chez l'une coûte la moitié (arrondie au supérieur) chez l'autre, quand il passe par `adjust`. Les écritures directes des dialogues existants n'appliquent pas cette rivalité.
- **Origine (lot 6, dans `v79_factions`)** :
  - Après une vraie nouvelle continuité, le joueur choisit parmi 8 origines. Chacune fixe la réputation de son district (+3, avec le coût rival), la dette SÔMA initiale (14 à 46) et un contact de départ, ajouté sur un fil narratif existant.
  - L'origine est stockée dans `state.flags['origin.district']`. Si le choix est absent, l'origine vaut « inconnue » et la dette 28.
  - Aucune voie de départ n'est proposée : aucun système existant ne porte les voies de la bible.
- **Netrunning (lot 4, `v79_netrun`)** :
  - Le programme « Contre-pub » se lance avec la touche 8 maintenue, ou depuis la section « Intrusion urbaine » du Cortex.
  - Il coûte 10 d'énergie du cyberdeck v42, avec une liaison de 1,8 s, une portée de 18 m, un délai de 20 s et une vérification de ligne de vue. Il remplace la publicité par sa contre-pub.
  - Effets : NULL ou Phocée Libre +1, SÔMA −1, et alerte de police +5.
  - Caméras et drones : les programmes v42 existants s'en chargent déjà. Une caméra aveuglée ne transmet aucun contact. Aucun « retournement » de drone n'a été inventé.
- **Bail somatique et QR (lot 5, `v79_soma`)** :
  - Une augmentation SÔMA peut être financée au comptoir : elle ajoute de la dette, avec une échéance de 18 h de jeu signalée dans le HUD.
  - Après l'échéance, si la dette atteint 60, des recouvreurs SÔMA partent de la dernière position connue. Ils utilisent la perception et la radio existantes.
  - Une reprise de l'augmentation n'arrive qu'après un avertissement affiché, suivi de 6 h de grâce.
  - Issues possibles : payer, renégocier, ou fuir vers Station Zéro.
  - Scanner le QR d'un tract NULL active le contrat « Le bail en clair », dans le cyberespace. Il comporte trois étapes physiques et une remise au comptoir de Station Zéro ; il est payé une seule fois.
- **Acte IV (lot 7, `v79_act4`)** :
  - « Le bail du réel » est une 6ᵉ opération v45, débloquée après l'Acte III et confiée par Éva Giraud.
  - Elle a quatre étapes en Couronne Phocéenne : obtenir, livrer, interrompre (combat, furtivité ou piratage), puis une confrontation finale dont les choix dépendent des réputations.
  - Elle est payée une seule fois, et sa progression est conservée dans la sauvegarde v45 existante.
- **Bible en jeu (`v79_bible`)** :
  - Le Codex gagne deux onglets :
    - « Canon » : promesse, piliers, cadre, les deux Marseille et les voies, chaque entrée marquée « En jeu » ou « Proposition » ;
    - « Guide de l'opérateur » : la boucle de jeu en 7 étapes.
  - Le HUD affiche une ligne « Détection » : discret, suspect, contact rompu ou repéré.
  - Les options d'accessibilité, conservées dans `state.settings`, proposent :
    - la taille du texte à 100, 115 ou 130 % ;
    - la réduction des mouvements, qui coupe notamment la trame du cyberespace ;
    - un contraste renforcé ;
    - un double signal d'attaque en préparation.
  - `missionSheet(spec)` valide la fiche de mission de la bible (§7). Le centre de commandement en affiche une, repliable, pour chaque opération.

ones conceptuelles : ils se jouent donc aujourd'hui dans le cyberespace.

- **Lieux de la bible sur Marseille réelle (`v79_landmarks`)** :
  - 10 lieux du canon remplacent visuellement un bâtiment réel :
    - Station Zéro sur la gare Saint-Charles ;
    - le siège de SÔMA Concessions sur la tour La Marseillaise ;
    - le Cadastre des corps sur les Archives départementales ;
    - la Chambre Civique des Recours sur le palais de justice ;
    - le Noyau VÉNUS sur un centre de données ;
    - les Docks de Velours sur les Docks ;
    - le Refuge des Noms (repaire NULL) sur la Friche de la Belle de Mai ;
    - la Clinique des Craies sur la Rotonde Pautrier ;
    - la Halle de la Criée Haute sur La Criée ;
    - la Clinique Belvédère sur l'Hôpital Européen.
  - Le bâtiment réel est masqué au rendu, mais ses données sources restent intactes : identité OSM, emprise et altitudes. Le volume fictif reprend son emprise, posée au sol IGN, si bien que la collision reste celle du bâtiment réel. Enseignes et couronnements n'ont aucune collision.
  - Le HUD indique « fiction · recouvre <nom réel> ».
  - La touche E ouvre la fiche du lieu : lore, faction, contact, opérations qui le visent. La fiche propose aussi « Plonger » vers la zone correspondante du cyberespace, avec les mêmes refus que la plongée depuis la pause.
  - Le Codex gagne une page « Lieux ».
  - L'option `state.settings.showRealPlaces` (« Afficher les lieux réels ») retire toutes les surcouches.
  - La carte M ne marque pas ces lieux : son repère d'affichage est interne à la v0.62 gelée.
- **Pubs** : 32 publicités et 10 contre-pubs, au moins 3 par district, couvrent tous les domaines de la bible : corps loués, sommeil, simulation, mémoire, cadastre, logement, assurance, citoyenneté, justice, réemploi, spiritualité, transport, alimentation et spectacle. Chaque panneau tire une pub stable du lot de son district.

- **Passage Hikari au Cours Julien (`v79_hikari`)** : le quartier franco-japonais des bibles partagées (branche `docs/shared-universe-bible`), posé au Cours Julien au lieu de Joliette/Vieux-Port à la demande de l'auteur. Détail et limites : [BIBLE_JEU.md §11](../docs/BIBLE_JEU.md).
  - 4 cellules réelles (`V52-MC-55`, `E02-S03`, `E03-S03`, `E03-S02`) : bandeau « 光小路 PASSAGE HIKARI », écran de chargement, panneaux du quartier.
  - 24 enseignes bilingues japonais/français sur des bâtiments réels sans nom OSM ; 8 lieux masquent le bâtiment réel (mêmes règles que les lieux de la bible), les autres sont des enseignes seules.
  - Faction culturelle KŌSA et ses 6 branches (réputation `state.flags["factions79.reputation"].kosa`, Codex, origine « Passage Hikari »).
  - 8 habitants adultes (points de dialogue avec portrait), 20 contrats `hikari-*` issus des 32 quêtes de la bible, cafés, capsules gratuites, 9 événements à horaires, catalogue de mode (proposition : pas de système de tenue).
  - 2 publicités satiriques (SÔMA, Directoire) piratables par Contre-pub.
  - État : `state.flags.hikari79`.
- **Arcade (`v79_arcade`)** : bornes en plein écran, temps de jeu figé, retour à la même position.
  - Les 75 bornes du catalogue dédoublonné sont jouables du début à la fin (lot 13, 21 décembre 2026). Chaque borne a sa partie, son objectif, sa fin garantie (temps, tours, vies ou fin de récit), quatre difficultés et un écran de résultat.
    - Lot d'origine : Doko Mistral, Step Phocée, Orbit Beat, Tambours du Mistral, Neon Blocks, Mistral Drift, Circuit NULL, Gabian Catch, Mythes du Mistral, Pétanque 2197.
    - Rythme (`arcade-rhythm`, même moteur et mêmes musiques) : guitare 5 frettes, 5 disques, gestes aériens, platines, clavier 7 touches, batterie avec pédale, grille 3×3, rails, voix, duo de danse, 9 boutons, Hikari Idols, karaoké.
    - Tir et action (`arcade-rail`) : Euromed Zero, Nérée Rescue, Mistral Pursuit, Garlaban Rescue, If Spectral, Mecha Horizon, Port Defender.
    - Salle rétro (`arcade-retro`) : Gabian Squadron, Pixel Darse, Le Panier Vertical, Memory Maze, Calanque Dive.
    - Lots et adresse (`arcade-prize`) : pince à 3 griffes, pont, anneau, poussoir, 3 distributeurs de capsules sans tirage, Ticket Lab, Stack Light, Lucky Route, Prize Workshop. Lots cosmétiques fictifs ; règles et forces affichées.
    - Cartes (`arcade-cards2`) : Mecha Deck, Phocée Tactics, Circuit Racers, Abyss Archive, Avatar League, Atelier Chronicle, Criée des Données.
    - Table (`arcade-table`) : belote et tarot contre IA (règles classiques ; ni poignée ni chelem au tarot), Table Nova (retournement 8×8 ou Quatre Phares).
    - Sport (`arcade-sport`) : football 5 contre 5, baby-foot, batting, bowling 10 frames, fléchettes 301, flipper, skiffs, mini-circuit.
    - Simulation (`arcade-sim`) : tram, ferry, Savon Factory, Santons Synthétiques, Marché du Soleil.
    - Loisirs (`arcade-leisure`) : Purikura sans caméra, Dôme VR, Studio Mecha, Retro Repair, Manga Lounge (récit original), Capsule Rest.
  - Accès sur place (lot 14) : point « Bornes » devant chaque lieu du Passage Hikari. Une salle de plus de 12 bornes les classe en rayons (Circuit 16 : 41 bornes en 6 rayons). À une table de café, l'activité propose toutes les bornes de la salle. Avant ce lot, 31 bornes du Circuit 16 n'étaient pas proposées à sa borne d'accès.
  - Son (lot 14) : les moteurs hors rythme ont des effets (touche, gain, vie perdue, décompte, fin) et une musique de fond, une des 4 musiques originales du jeu de rythme. La borne écoute l'état public du jeu, sans le modifier. Le volume suit le réglage général ; la pause coupe la musique.
  - Étage capture (lot 15, `arcade-gacha`) : 5 machines ajoutées par le jeu, codes GC01–GC05, **hors catalogue de la bible**.
    - Mur de Gacha : 8 distributeurs à manivelle, 56 figurines. Le tirage se fait au hasard, sans remise, dans un stock de 24 capsules (5 communes ×4, 1 rare ×3, 1 secrète ×1) ; le stock restant et la chance réelle de chaque figurine sont affichés. Jetons gratuits et limités par partie, 2 doublons contre 1 jeton, aucun achat.
    - Coupe-Ficelle, Panisse Catcher (balle et alvéoles), Navette Scoop (pelle et poussoir), Grand Gabian (pince géante à deux bras) : règles fixes et affichées, aucun tirage caché.
    - Au Passage Hikari, elles forment un septième rayon du Circuit 16. Une machine de la salle peut ouvrir sa borne avec un réglage de départ (`open(id,{options})`).
  - Mode « Démo : la borne joue seule » : le pilote du module n'agit que par les commandes du joueur ; ni record ni lot.
  - Les tests Node font finir chaque borne par son pilote ; l'équilibrage n'a pas été mesuré avec des joueurs humains.
  - Jetons fictifs gratuits, aucun pari ni paiement. Records : `state.flags['arcade79.records']`.

## Arsenal de la bible (`v79_arsenal`)

- 21 armes natives (`bx-*`) à l’Armurerie de la Darse, 3 appareils et 6 protections v27, usure v30 ; 18 véhicules (14 sur un gabarit natif, 3 en fiche seule) et 10 fabricants ; 34 pièces de garde-robe portables (Pause › Garde-robe, sans rendu d’apparence) ; 8 événements dynamiques avec effet réel ; Codex : Arsenal, Véhicules, Garde-robe, Événements, Escouades, fabricants.
- État : `state.flags.arsenal79` uniquement. API de test : `window.__SOMA_ARSENAL79__` (`forceEvent`, `releaseEvent`, `buyOutfit`, `wearOutfit`, `snapshot`).
- Détails et limites : `docs/BIBLE_JEU.md` §12.

## Opérations corporatistes (`v79_operations`)

**Opérations corporatistes (O01–O24).** Les 24 opérations du lot 05 de la bible partagée sont jouables comme opérations secondaires dans Marseille réelle, sur le système natif des contrats v20 (`ops79-oNN`) : briefing dans la cellule du contact, deux voies distinctes, insertion, exploration, complication, choix, extraction et bilan, chacune sur un point d’intervention réel. La récompense n’est versée qu’au bilan, une seule fois ; un passage en force donne un échec partiel (conséquences gardées, demi-récompense). Huit opérations sont ouvertes dès le début, les autres après une ou trois opérations closes (ou une ou deux de l’Acte III). Neuf secteurs portent cinq indices économiques bornés qui changent les prix des comptoirs v27 et ouvrent ou ferment des voies, sans jamais tout fermer. Codex › Opérations : fiches, lieux de la bible et cellule jouable la plus proche, indices. État : `state.flags.operations79`. Extension `tools/v79_operations.py`, script `src/v79/operations-runtime.js`, tests `tests/v79/operations.test.cjs`, `test_operations_patch.py`, `browser_operations.cjs`.

## Personnages et PNJ (`v79_people`)

**Personnages et PNJ de la bible (v0.79).** Les vingt personnages P01–P20 de la bible partagée
vivent dans des cellules réelles de leur secteur (huit secteurs hors du centre sont approchés et
signalés). Chacun propose une mission personnelle à trois approches — aide directe sur un point
physique, échange de service, médiation par un autre personnage —, refuse toujours le choix qui
franchit sa limite, quitte la scène si on le menace, et ouvre après réussite un service branché sur un
système existant (soins, blindage, consommables, énergie, révision de véhicule, itinéraire, recours,
traversée, dette). Confiance, respect, dette morale et peur sont suivis séparément dans
`state.flags.people79`. Six candidats peuvent proposer d'eux-mêmes de devenir alliés de contact, sans
toucher à l'escouade historique. Les 36 rôles de PNJ sont portés par la foule native avec leur
réaction dominante. Pages Codex « Personnages » et « PNJ ». Tests : `node --test
game/tests/v79/people.test.cjs`, `python3 -B -m pytest -q game/tests/v79/test_people_patch.py`,
`node game/tests/v79/browser_people.cjs --url …`.

## Atelier et bestiaire de la bible (`v79_workshop`)

- Atelier : 24 recettes R01–R24 avec composants M/E/B/C dans l’inventaire v29, 6 installations sur les établis natifs, garages v45 et deux cliniques réelles ; aperçu, confirmation, 13–22 s de fabrication hors mission, annulation atomique ; produits = consommables v28, objets v29, équipement/modules/puces v27 uniques, usure v30, flotte v45 ; démontage annoncé (moitié du rendement natif).
- Bestiaire : 20 fiches au Codex, 11 entités rencontrées (Vieux-Port, Canebière, Euroméditerranée, Clinique des Craies, cyberespace), jamais hostiles par défaut ; scan (Gabian Œil ou cyberdeck), réparation, arrêt sécurisé.
- État : `state.flags.workshop79` uniquement. Détails et limites : `docs/BIBLE_JEU.md` §15.
- Validation : `SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_workshop.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html`

## Combat : silhouettes, types, non létal, prix, difficulté (`v79_combat`)

- Une silhouette en vue subjective pour chacune des 21 armes de la bible ; quatre types de dégâts (balistique, thermique, électrique, EMP) avec résistances des protections et faiblesse des machines à l’EMP ; armes non létales qui neutralisent (alerte de police divisée par deux, +1 de réputation du district une fois par jour) ; prix des armes, appareils, protections et tenues de la bible ajustés aux revenus (prix bible au Codex) ; trois niveaux de difficulté dans les Options.
- État : `state.flags.combat79` et `state.settings.difficulty`. API de test : `window.__SOMA_COMBAT79__`. Détails, tableaux de prix et limites : `docs/BIBLE_JEU.md` §16.
- Modification additive de `arsenal-runtime.js` : `setOutfitPrices` / `outfitPrice`, prix en jeu lus sur les propriétaires natifs au Codex.
- Validation : `SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_combat.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html`

## Garage, flotte et transports (`v79_garage`)

- Achat : 14 modèles pilotables de la bible vendus dans des garages-concessions fictifs placés sur des commerces automobiles relevés par OSM (Marseille réelle n’a pas de zone de garage native) et dans les dépôts du cyberespace ; véhicule natif pilotable, fiche de flotte v45, un exemplaire par modèle, débit unique.
- Appel depuis le menu Pause avec délai ; refusé en combat, sous alerte de police, en conduite ou sans voie carrossable.
- Batterie : minutes de la bible consommées en roulant, jauge au HUD, recharge payante au garage, dépannage à distance ; à 0 % arrêt, ou mode dégradé pendant une mission.
- Tram Phocéen (arrêts sur les quais réels du tramway) et Taxi Azur (menu Pause) : voyage rapide payant vers les cellules déjà visitées. Services et tarifs fictifs.
- État : `state.flags.garage79` uniquement, plus la flotte v45 existante. API : `window.__SOMA_GARAGE79__`. Détails et limites (bateaux et navette non contrôlés en navigateur, pas de repère 3D du garage ni de l’arrêt) : `docs/BIBLE_JEU.md` §17.
- Validation : `SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_garage.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html`

## Liens, compagnon et départs (`v79_bonds`)

- Compagnon : un allié de la bible à la fois peut suivre à pied dans Marseille réelle ; il s’abrite aux coups de feu, ne combat pas, attend quand le joueur conduit, et applique un bonus réel selon son rôle (blindage, vitesse du véhicule, bruit, soins, cyberdeck, prix).
- Arcs : chacun des vingt personnages a cinq scènes d’amitié puis de loyauté, débloquées par la confiance, sa mission personnelle et les jours de jeu. Fiction proposée, non canonique avant validation.
- Romance optionnelle en texte, derrière l’option « Contenu adulte » désactivée par défaut (`state.settings.adultContent`) : accord explicite et révocable des deux côtés, refus sans conséquence, route fermée si l’on franchit la limite du personnage.
- Départ : un personnage trahi deux fois ou menacé trois fois quitte la ville pour de bon ; personne ne meurt.
- État : `state.flags.bonds79`. Page Codex « Liens ». Textes des scènes : `src/v79/bonds-scenes.js`. Ajouts additifs à `people-runtime.js` : `setPresence`, `addChoices`, `card`. Détails et limites : `docs/BIBLE_JEU.md` §18.
- Validation : `node --test game/tests/v79/bonds.test.cjs`, `python3 -B -m pytest -q game/tests/v79/test_bonds_patch.py`, `SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_bonds.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html`

## Rendu des salles d’arcade (`v79_venue`, lot 16)

- Moteur WebGL 2 dédié à la Salle des Bornes du Quai et à l’étage capture ; la ville réelle a le sien (`v79_city`). Volume de lumière calculé à l’ouverture (ombres des meubles, rebond diffus), matériaux, reflets de sol en espace écran, halo, brume légère, particules, vitrines transparentes.
- `venue-engine` (moteur), `venue-rooms` (géométrie des salles, à partir du même plan que les collisions), `venue-runtime` (cycle de vie, clients, écrans, son).
- **Clients** : 11 adultes fictifs habillés d’après les planches `mode-*` (gothic, sweet et punk lolita, jirai kei, decora, fairy kei, visual kei, cyber goth, gyaru, ouji, kimono augmenté), plus Emi et Yuki au comptoir. Touche E : ils parlent de leur tenue, donnent un conseil sur une borne et peuvent la lancer. Deux se promènent et s’arrêtent devant le joueur.
- **Garde-robe modulaire** (`venue-look`, `venue-wear`) : les 13 personnages partagent un squelette et se découpent en corps, visage et coiffure échangeables.
  - Une couleur se remplace par zone (peau, cheveux, deux tissus) grâce à un masque `<modèle>-mask.webp` calculé localement. 12 carnations, proposées à tous les visages, sans lien avec un rôle ou un style.
  - 39 colorations préparées, en huit techniques : uni, ombré, pointes trempées, mèches larges, fines ou de visage, bicolore, halo ; racines ombrées possibles. 46 coloris de tenue, dont dégradés, carreaux, rayures et pois.
  - 8 accessoires construits par le jeu et ajustés à chaque tête : lunettes, visière, masque, casque, barrettes, nœud, mini-sac, bracelets.
  - **Hasard cohérent** : le tirage choisit parmi les recettes préparées qui vont au vestiaire, puis refuse les teintes fortes qui jurent (`harmony`). Un visage ne reçoit qu’une coiffure compatible. Même graine, même résultat.
  - Six visiteurs de passage par salle (deux en qualité basse), renouvelés chaque jour de jeu. Les habitués gardent visage et peau ; le choix « Proposer un autre style » change leur tenue. Rien n’est sauvegardé.
  - Pour ajouter une pièce : une ligne dans `DYES`, `COLORS` ou `EXTRAS` (et un tracé dans `KINDS`) ; les tests vérifient l’accord et l’ajustement.
  - Limites : les vêtements d’un corps restent d’un seul tenant (pas encore de haut, bas ou chaussures échangeables) ; visual kei et fairy kei gardent leur coiffure sur leur propre visage.
- **Écrans** : les bornes proches affichent une vraie partie de démonstration ; celles sans pilote (rythme surtout) une affiche animée. **Son** : synthèse spatialisée, une boucle par borne proche, foule, pas selon le sol, fanfare de victoire. Aucun fichier audio.
- **Jeux** (`arcade-fx`) : volume et ombres sur les formes, décor tiré de l’illustration de la borne, halo, particules, secousses. Rien ne change aux règles. « Réduire les mouvements » et « contraste élevé » sont respectés.
- **Qualité** : menu Pause › « Rendu des salles d’arcade » : automatique, haute, moyenne, basse, rendu d’origine. L’automatique suit le temps de trame. Une erreur du moteur rend la main au rendu natif. État : `state.flags.venue79`. API de test : `window.__SOMA_VENUE79__`.
- Modèles : `art/models/` (13 personnages, 4 peluches, animations ; environ 24 Mo), générés par IA (Meshy) puis simplifiés localement ; empreintes dans `manifest.json`.
- Limites : aucune mesure sur une vraie carte graphique ; vêtements sans simulation de tissu ; éclairage des salles fixe hors néons animés.
- Validation : `node --test game/tests/v79/venue.test.cjs game/tests/v79/venue_look.test.cjs`, `SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_venue.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html`

## Rendu de la ville réelle (`v79_city`, lots 17 et 18)

- Moteur WebGL 2 dédié aux 168 cellules réelles. Le cyberespace et les intérieurs gardent leur rendu. Modules : `city-sky` (astronomie, météo, photométrie), `city-mesh` (géométrie, LOD, grille de lumière), `city-water` (mer), `city-models` (habitants, véhicules, robots, animaux, armes), `city-engine` (passes de rendu), `city-runtime` (branchement sur le jeu).
- **Ciel** : diffusion atmosphérique (Rayleigh, Mie, ozone), soleil calculé pour la latitude de Marseille à une date fixe (déclinaison 9°), lune, étoiles, crépuscules. L’heure vient de `state.time`.
- **Nuages volumétriques** : densité 3D parcourue par rayon, éclairée par le soleil et par la ville la nuit. Une même couverture donne la forme des nuages, leur ombre au sol et la couleur du ciel ; ils dérivent avec le vent.
- **Météo** : les six temps du jeu (`clear`, `rain`, `fog`, `mistral`, `storm`, `smog`) fixent couverture, visibilité, vent, pluie et teinte. La transition dure environ trente secondes ; le sol se mouille, reflète, puis sèche selon le vent et le soleil. Éclairs espacés d’au moins quelques secondes, coupés par « Réduire les mouvements ». Pluie, vent et tonnerre synthétisés.
- **Lumière en unités réelles** : lux et cd/m². Soleil de midi ≈ 89 000 lx, ciel ≈ 15 000 lx, fenêtre 46 cd/m², exposition automatique en EV. Ombres en deux cascades, occlusion, brume éclairée, reflets d’écran, halo. Les fenêtres et néons existants éclairent les rues par une grille de lumière. Ce n’est pas Lumen, qui appartient à un autre moteur : pas de rebond calculé en temps réel.
- **Streaming** : un tampon GPU par cellule, préparé par petites tranches et libéré au-delà de deux cellules. Le tampon unique natif (cellule + 8 voisines) n’est plus reconstruit à chaque passage.
- **LOD** : blocs de 42 m, petits triangles omis à 95 et 330 m, blocs hors champ ignorés. Au loin, les 168 cellules s’affichent en volumes simples tirés des emprises OSM et des hauteurs déjà calculées par le jeu, sur le relief IGN embarqué ; un nœud sans donnée reste un trou.
- **Mer** (lot 18) : houle et clapot calculés d’après le vent de la météo, plus calmes près des quais, plus forts au large. Reflet du ciel et des nuages, éclat du soleil et de la lune, écume, sillages, impacts de pluie, couleur selon la distance à la rive. En qualité moyenne et haute, les façades, lumières et bateaux visibles à l’écran s’y reflètent. Le maillage se resserre près de la caméra.
  - Emplacement de l’eau : plans d’eau OSM, et relief source plat au niveau zéro. Aucune profondeur n’est connue ni inventée : la couleur dépend de la distance à la rive, pas d’une bathymétrie.
  - Le jeu place parfois des personnages sur l’eau ; une barque fictive les porte. Elle n’a ni collision ni effet de jeu.
- **Modèles sculptés** : 5 paquets dans `art/models/city-*.s79`, trois niveaux de détail. D'abord tirés de formes mathématiques (lot 18, `tools/v79_sculpt.cjs`), refaits sous Blender au lot 29 (plus bas). Aucun service payant, aucune IA générative pour ces paquets.
  - **Habitants** : 20 tenues composées de pièces séparées (hauts, bas, chaussures, sacs, accessoires), couleurs accordées, 12 carnations. Visages et coiffures : lot 29. Même identité, même apparence.
  - **Véhicules** (39 modèles fictifs) : vitres, jantes, phares éclairant la route la nuit, gyrophares, conducteurs sur les motos. **Robots, animaux, armes** : modèles articulés ; l’arme tenue suit les mains.
  - Les positions, tailles de collision, visées et dégâts restent ceux du jeu. Marqueurs de personnage, barre de panique et halo d’élite sont conservés. Si un paquet manque ou échoue, le modèle d’origine s’affiche.
  - Refaire un paquet : voir le lot 29. `tools/v79_sculpt.cjs` écraserait un paquet refait sous Blender par sa version du lot 18.
- **Qualité** : menu Pause › « Rendu de la ville » : automatique, haute, moyenne, basse, rendu d’origine. L’automatique suit le temps de trame ; sur un rendu logiciel, ou après une erreur, le rendu natif reprend la main. État : `state.flags.city79`. API de test : `window.__SOMA_CITY79__` (`status`, `setQuality`, `settle`, `lodCheck`).
- Mise en scène, pas relevé : date solaire fixe, clarté de la lune renforcée, halo urbain, forme des nuages, luminance des fenêtres, textures de façade.
- Limites : aucune mesure sur une vraie carte graphique. La construction d’une cellule voisine reste faite par le jeu d’origine sur le fil principal et peut encore provoquer un à-coup. Le mobilier urbain garde ses modèles simples. Vêtements sans simulation de tissu : un pan ample peut se plier sèchement quand le bras se lève. Volumes lointains à toit plat, sans ouvertures réelles.
- Validation : `node --test game/tests/v79/city.test.cjs game/tests/v79/city_models.test.cjs`, `python3 -B -m pytest -q game/tests/v79/test_city_patch.py`, `SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_city.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html`

## Intérieurs, points d’entrée, prise en main (`v79_places`)

- Sept intérieurs fictifs (clinique, bar, atelier, chambre du Revenant, salle d’arcade, bureau, étage capture) s’ouvrent depuis une porte posée sur un bâtiment réel et ramènent à l’endroit exact de l’entrée. Ils branchent des services existants (soins, comptoir, rumeurs, établis de l’atelier, repos et coffre de planque, garde-robe, bornes d’arcade, échéance de dette) et ne décrivent pas le bâtiment réel.
- **Circuit 16 — étage capture** (lot 15, cellule `V52-MC-E02-S03`, 10 h – 00 h) : salle à parcourir à pied, avec 23 points de jeu sur 23 meubles. Six pinces vitrées aux peluches visibles, une pince géante au centre, un mur de 8 colonnes de gacha (chacune ouvre sa série), 4 machines d’adresse, 4 machines en îlot et un comptoir des lots. L’étagère du comptoir montre une peluche par lot gagné (24 au plus).
- **Salle des Bornes du Quai** (lot 16) : 44 × 30 m, 28 bornes sur 28 meubles : meubles droits, scène de danse, tambours, courses, flipper, baby-foot, cabine photo, karaoké. Elle n’en avait que 4.
- Correction (lot 15) : le placement natif refusait en silence une partie des meubles des intérieurs, d’où des écrans flottants sans borne à la Salle des Bornes du Quai. Les meubles sont maintenant posés, avec leur collision.
- Chaque acte a un point d’entrée dans une cellule réelle, objectif suivi de l’acte courant, qui mène à sa séquence (plongée dans le cyberespace pour les actes I–IV) et rend la position au retour.
- Une prise en main en six objectifs se lance sur une nouvelle partie et se passe depuis le menu Pause.
- Un rapport KŌSA d’au moins +2 ouvre un piratage moins coûteux à l’étape 3 de l’Acte IV (ajout à `act4-runtime.js`).
- État : `state.flags.places79`. API de test : `window.__SOMA_PLACES79__`. Page Codex « Intérieurs ». Détails, effets de bord connus et limites : `docs/BIBLE_JEU.md` §19.
- Validation : `node --test game/tests/v79/places.test.cjs`, `python3 -B -m pytest -q game/tests/v79/test_places_patch.py`, `SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_places.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html`

## Monde vivant (`v79_world`)

- Balise lumineuse sans collision aux points d’objectif des cellules réelles (opérations, missions personnelles, Hikari, événements ; API `__SOMA_WORLD79__.beacon.set/clear`).
- Bandeau à l’entrée d’un secteur (indices économiques et effet sur les prix).
- Influence des factions par secteur : pas bornés au changement de jour et à la clôture d’une opération ; elle choisit les panneaux du secteur et décale légèrement les prix, plafond commun de ±10 %.
- Six escouades corporatistes en patrouille : unités de sécurité natives, non hostiles par défaut, une interaction réelle par rôle, jamais en double de la police native.
- Gardes Cerbère Euromed et Sentinelle If ; quatre créatures aquatiques scannables depuis les quais du Vieux-Port.
- La décision 19 (un ou deux événements par jour) est réglée dans l’arsenal (`daySlots`).
- État : `state.flags.world79`. Codex › Territoires. Secteurs, emplacements des gardes et des créatures : propositions de jeu. L’extension est chargée après ses propriétaires requis (factions, codex, billboards, bible, arsenal, operations, workshop). Détails et limites : `docs/BIBLE_JEU.md` §20.
- Validation : `node --test game/tests/v79/world.test.cjs`, `python3 -B -m pytest -q game/tests/v79/test_world_patch.py`, `SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_world.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html`

## Lieux ajoutés, corps, contrats, vie publique (`v79_spaces`, lot 19)

- `spaces-runtime` porte ce qui est commun : portes et postes de rue placés dans les cellules réelles, zones intérieures, retour à l'endroit exact, carnet, effets durables (`X.FX`, ajoutés à la liste native `v27ItemEffects`). `spaces-kit` construit les décors pour le moteur `venue-engine`.
- Un domaine = une paire règles / affichage : `deep-*`, `mega-*`, `home-runtime`, `base-runtime`, `play-core` + `play-runtime`, `work-data` + `work-runtime`, `civic-runtime`, `score-runtime`, `move-runtime`. Les règles se chargent dans Node.
- 138 lieux. État dans `state.flags.{spaces79,deep79,mega79,home79,base79,play79,work79,civic79,score79}` ; aucune clé de stockage ajoutée.
- `performArrest`, `raisePoliceHeat`, `enterZone` et `update` sont enveloppés, jamais remplacés.
- Détail du contenu et limites : [BIBLE_JEU §22](../docs/BIBLE_JEU.md).

### Lot 20 — corps dehors, rue, visages, écran

- `outdoor-runtime` : échelles de service posées sur des façades réelles (hauteur connue ou estimée, 5 à 22 m ; toit supposé plat), marche sur le toit, descente en corde, reptation (`Maj+C`), nage libre dans les plans d'eau relevés, régate de skiffs au Vieux-Port. Tout passe par `Espace`. Une partie enregistrée reprend toujours au sol. État : `state.flags.outdoor79` (meilleur temps, jour de la prime). La manche visible reprend les papiers d'emprunt, sinon la tenue du torse.
- `street-runtime` : feux et passages piétons aux carrefours calculés à partir des routes réelles. Les données ne contiennent aucun feu ni passage : ce mobilier est fictif. Les véhicules autonomes s'arrêtent à la ligne, huit passants au plus traversent. Canicule : air qui tremble au loin et voile chaud, sauf mouvements réduits. Aucun état.
- `hud-runtime` : écran discret par défaut. Un panneau apparaît quand son contenu change, puis s'efface après 6 s. Alertes, objectif et attribution des données restent. `²` tenue montre tout ; le menu Pause rend l'affichage complet. État : `state.flags.hud79`.
- Clients : 30 des 33 ont un portrait déjà présent (`FACE` dans `work-data`). Les 33 demandes de portraits propres sont dans `art/prompts.json` (`client-…`), non générées.
- Pendant le chargement du modèle d'arme, le rendu de la ville ne montre plus l'ancien bloc.
- Validation : `node --test game/tests/v79/outdoor.test.cjs` et les étapes du lot 20 de `browser_life.cjs`.

### Lot 21 — voix, mesure, arme du rendu de secours

- `voice-runtime` : lecture facultative des dialogues par une voix **déjà installée et locale** ; désactivée au départ, réglable au menu Pause, aucun texte envoyé. Une personne garde la même voix. Ce ne sont pas des voix enregistrées. État : `state.flags.voice79`. Essayé avec une voix simulée seulement : le navigateur de test n'en a aucune.
- `bench-runtime` : menu Pause › « Mesurer cet ordinateur ». Trois réglages du rendu de la ville, un tour de caméra chacun, puis images par seconde, 95 % des images, pire image et réglage conseillé. Rien n'est envoyé ; le résultat se copie. Vue et réglage d'avant sont rendus.
- Rendu de secours : l'arme native était dessinée à 19 cm de l'œil, à gauche, et cachait un quart de l'écran. Mêmes pièces, à droite et plus petites (`held` dans `combat-runtime`). Visée et tir inchangés.
- Validation : `node --test game/tests/v79/tools_player.test.cjs` et les étapes du lot 21 de `browser_life.cjs`.

### Lot 22 — monde ouvert

Inspiration prise au niveau des principes (plusieurs approches, corps augmenté, foule qui réagit) ; aucun nom, personnage ni texte d'un autre jeu.

- `air-runtime` : la carte réelle n'avait ni aire de pose ni trafic aérien. Chaque cellule reçoit au plus une aire au sol et une aire sur un toit plat déjà équipé d'une échelle ; ce sont des ouvrages **fictifs**. Navette en libre-service (40 crédits), vol à inertie, prise au vent, choc contre les bâtiments d'après leur hauteur (estimée quand la source ne la donne pas), couloir autorisé entre 45 et 135 m au-dessus du sol, avertissement puis petite alerte en vol bas. Passage de cellule en vol, pilote automatique vers huit destinations (`F`), sortie sur le toit. Trafic décoratif sur des lignes fixes de la ville. État : `state.flags.air79` (vols, distance).
- **Correction** : au volant comme en vol, `D` tournait à gauche. Les commandes du joueur sont remises à l'endroit (`ride-runtime`, `air-runtime`) ; la conduite des autres véhicules est inchangée.
- `ride-runtime` : moteur, vent, pneus et rotors synthétisés ; cinq stations de radio originales, dont un journal lié à l'état de la partie ; conduite assistée (voie, distance, feux) qui rend la main à la première commande ; tableau de bord (`F`), réparation d'urgence, fumée sous 35 % de châssis. État : `state.flags.ride79`.
- `kit-runtime` : `F` bref frappe sans tuer, `F` maintenu (ou bouton du milieu) lance un engin : charge IEM et brume (mêmes consommables que `F1–F4`), leurre sonore, filet de contention. La brume coupe la vue des deux côtés, pas les balles. `9` : tir continu, rafale ou coup par coup. Course puis `C` : glissade. Accroupi en visant : se pencher. État : `state.flags.kit79`.
- `folk-runtime` : identité stable, métier, quartier, horaires et besoin de chaque passant ordinaire ; pauses, gestes de métier, conversations à deux ; rue proche plus peuplée le jour que la nuit, apparitions hors du champ de vision ; réactions à une arme, une bousculade, un véhicule, un klaxon, une blessure, une alerte ; mémoire de 120 personnes. Huit scènes de rue, deux par cellule et par demi-journée, gains bornés. Aucun vol sur les passants, aucune prise de contrôle : une annonce publique conseille. État : `state.flags.folk79`.
- `ease-runtime` : 22 commandes réaffectables avec échange automatique, course et visée maintenues ou basculées, marche automatique (`0`), roue d'équipement (`X` maintenu), taille des textes, réticule. État : `state.flags.ease79`.
- Limites : sons non écoutés par un humain, équilibrage non joué, fluidité avec la rue peuplée non mesurée sur un vrai GPU.
- Validation : `node --test game/tests/v79/openworld.test.cjs` et `node game/tests/v79/browser_openworld.cjs`.

### Lot 23 — réseau, implants actifs, mémoire, vitesse et lumière

- `net-runtime.js` : appareils de rue, douze programmes, vue par caméra, trace et remontée (`state.flags.net79`). `chrome-runtime.js` : six gestes d'implants et leur usure (`chrome79`). `tech-runtime.js` : charge, guidage, rebond, sans état. `speed-runtime.js` : courses et traînées (`speed79`). `recall-runtime.js` : Cabinet Peyrol et six souvenirs rejoués (`recall79`). `glow-runtime.js` : hologrammes, vapeur, faisceaux, dirigeable (`glow79`).
- Commandes : ² réseau (appui bref ; tenue, elle montre tous les panneaux comme au lot 20), U implant (Maj+U : suivant), réaffectables ; dans un souvenir, flèches pour le temps, la pause et la couche, E pour relever un indice.
- Défauts antérieurs corrigés : deux modules écrivant la même enveloppe mot pour mot étaient confondus et le second ne s'affichait pas (engins lancés, brume, aires de pose, repères de scènes, fumée) ; la charge IEM et le filet n'atteignaient pas le registre d'effets v42 ; les accroches « au sommet » s'empilaient sans fin et menaient à une erreur après une quinzaine de minutes.
- **Sauvegarde (défaut du lot 22, corrigé)** : le trafic aérien portait des identifiants refusés par le contrôle v37 ; après un retour dans un quartier déjà visité, plus rien ne s'enregistrait. Ce trafic est désormais retiré avant l'inventaire natif des véhicules et n'entre plus dans la sauvegarde.
- Validation : `node --test game/tests/v79/chrome.test.cjs`, `node game/tests/v79/browser_chrome.cjs`. Sur machine lente : `node -r ./game/tests/v79/slow.cjs …` multiplie les délais d'attente sans changer les vérifications.

### Lot 24 — prise de machine, Traversée, chez l'habitant

- `net-runtime.js` : programme `prise` et conduite à distance (`pilot`, règle pure). `rally-runtime.js` : course sur quatre quartiers (`state.flags.rally79`), qui partage la conduite des rivaux et les portes avec `speed-runtime.js`. `guest-runtime.js` : invitation, marche guidée, logement composé et foyers connus, vingt au plus (`state.flags.guest79`).
- La Traversée passe les frontières par le raccord natif v0.55 ; elle n'ajoute ni voie ni passage. Sans raccord carrossable à portée, le départ est refusé.
- Défaut du lot 23 corrigé : les motards d'une course finie pouvaient réapparaître immobiles en revenant dans le quartier.
- Validation : `node --test game/tests/v79/neighbours.test.cjs`, `node game/tests/v79/browser_neighbours.cjs`.

### Lot 25 — la vraie Marseille (`v79_marseille`)

- **Hauteurs mesurées** : 34 986 emprises OSM du centre ; 90 % reçoivent sol, égout et faîte du LiDAR HD de l'IGN (avant : 84 % des hauteurs étaient estimées). Murs, visée et collisions lisent la même valeur. Une hauteur déclarée par OSM reste prioritaire.
- **Toits réels** : pans plans ajustés sur le LiDAR (écart médian 12 cm, un peu moins de 50 cm au 90e centile, cheminées comprises), habillés par la photo aérienne IGN. On peut marcher dessus.
- **Arbres** : 22 191 arbres placés à leur position, hauteur et envergure mesurées. Essence et feuillage interprétés.
- **Relief** : RGE ALTI 5 m par défaut si aucun relief n'a été choisi ; horizon réel (Étoile, Garlaban, Calanques) au pas de 100 m.
- **Façades** : fenêtres jusqu'en haut, persiennes, génoises et enduits à la marseillaise. Interprétation d'après l'année et l'usage (BD TOPO), pas un relevé.
- **Au-delà du centre** : 338 cellules réelles de plus (21 km², total du lot 31,6 km²), chargées quand on approche à pied ou en véhicule. Une partie enregistrée là-bas y reprend.
- Limites : pas une copie certifiée 1:1. Photo, LiDAR et OSM n'ont pas la même date. Façades restent interprétées. Les autres communes des Bouches-du-Rhône restent visibles en survol, pas jouables à pied.
- Sources, statuts et fabrication : `docs/specs/v79-vraie-marseille/README.md`. Validation : `node --test game/tests/v79/marseille.test.cjs`, `python3 -B -m pytest -q game/tests/v79/test_marseille_patch.py`, `node game/tests/v79/browser_marseille.cjs --url …`.

### Lot 26 — la rue à hauteur d'yeux (`marseille-rue`, `marseille-commerce`)

- **Vrais commerces** : 4 674 vitrines, stores et enseignes (3 465 au centre, 1 209 autour) posés sur la bonne façade d'après OpenStreetMap ; 47 026 portes d'immeuble interprétées. L'enseigne dit le métier, jamais le nom réel.
- **Vrais usages** : manger, boire et se soigner (touche d'interaction), aux horaires OpenStreetMap quand ils existent. Fermé la nuit veut dire fermé.
- **Vrai mobilier** : bancs, corbeilles, arceaux, colonnes de tri, fontaines, boîtes aux lettres à leur position relevée. Visuel, sans collision.
- **Image** : bitume gris sous les arbres, ombres de jour lisibles.
- Validation : `node --test game/tests/v79/marseille_rue.test.cjs game/tests/v79/marseille_commerce.test.cjs`, `node game/tests/v79/browser_commerce.cjs`.

### Lot 27 — littoral, commerces ouverts, toute la commune

- **Région « Prado »** : 140 cellules réelles de plus (Vélodrome, plages du Prado, Borély, Pointe-Rouge). Total livré : 646 cellules, 40,4 km².
- **Le reste sur votre machine** : `python game/tools/v79_marseille_commune.py` prépare toute la commune, bloc par bloc, et reprend où il s'est arrêté. Compter environ 1 Go livré au jeu, 12 Go libres pendant le travail et plusieurs heures. `--plan` montre ce qui serait fait sans rien télécharger. Chaque bloc fini est jouable au démarrage suivant.
- **Département** : `--commune 13001` (Aix), `13028` (La Ciotat), `13004` (Arles)… pour les 119 communes ; l'extrait OpenStreetMap et le relief du département sont téléchargés une fois. Essayé sur 16 cellules du centre d'Aix et 16 de Sormiou. Une commune seule est jouable ; le passage à pied entre une commune préparée ainsi et Marseille n'est pas garanti (deux extraits OSM de dates différentes).
- **Mer** : vraie profondeur (EMODnet, maille d'environ 100 m) dans toute la rade ; couleur de l'eau selon le fond, écume de rive, sable sur les plages déclarées par OSM. On entre dans l'eau en marchant et on en ressort. Herbiers, vagues et rives plus fines que la maille : mise en scène.
- **Calanques** : matière de calcaire sur les pentes raides, interprétée ; relief et teinte sont mesurés.
- **Commerces ouverts** : « Entrer » au comptoir des vitrines réelles. Dix familles de salles, une personne derrière le comptoir, zéro à cinq clients selon l'heure, achat au même prix que dans la rue. Adresse, métier et horaires sont réels ; la salle, les gens et les prix sont fictifs. État : `state.flags.shop79` (commerce où l'on se trouve).
- **Confort** : la touche F lit la durée réelle de l'appui ; l'arrivée d'une cellule bloque l'image environ 27 ms au lieu de 230 (conteneur). « Ciel clair » s'affiche le jour.
- Validation : `node --test game/tests/v79/marseille_mer.test.cjs game/tests/v79/shop.test.cjs`, `node game/tests/v79/browser_littoral.cjs`, `node game/tests/v79/browser_commerce.cjs`.

### Lot 28 — matières, finitions, armes alternatives

- **Matières** (`city-matter`) : neuf matières calculées sur la carte graphique au premier affichage (enduit, pierre, béton, bitume, dalles, tuiles, gravier, métal brossé, écorce). Chacune porte sa normale, son creux (AO) et sa rugosité. Elles s'ajoutent à la couleur mesurée du lieu, sans la remplacer. Actives à partir de « Moyenne ». Aucun fichier d'image.
- **Lumière** : pénombre des ombres selon la distance de l'obstacle (« Haute »), diffusion du rouge sous la peau et oreilles traversées par le soleil, reflets de soleil dansants au fond de l'eau et sur les quais.
- **Qualité « Ultra »** : choix volontaire, jamais proposé seul. Reflet plan de la ville dans l'eau, brume, nuages et ombres plus denses. Aucune mesure sur une vraie carte graphique.
- Déjà présents avant ce lot : courbe ACES, bloom des sources lumineuses, reflets de Fresnel, brume volumétrique, occlusion et reflets d'écran.
- **Finitions** (`skin-runtime`, Pause → carnet → Finitions) : 33 finitions pour les armes et les véhicules possédés, 18 motifs dessinés par formule. 23 s’achètent en crédits du jeu, 10 se méritent. Aspect seul : dégâts, visée et prix ne changent pas. Ni argent réel ni tirage. Une voiture sur vingt-cinq en porte une dans la rue. État : `state.flags.skin79`.
- **Armes alternatives** : douze armes hors bible (`alt-…`), à l'Armurerie, chacune avec un défaut assumé. `WEAPON_DEFS` garde les 21 armes de la bible.
- **Correction** : les armes de la bible s'affichaient en blocs, car l'ancienne silhouette passait devant le modèle sculpté. La silhouette ne sert plus qu'au rendu d'origine. Le corps des armes est en acier teinté ; la couleur vive reste sur les parties lumineuses.
- **Rivage** : l'eau suit la pente au lieu d'un escalier ; la frange au bord des plages est du sable.
- **Coiffures** : les coiffures sculptées localement sont ramenées à la taille et à la place du crâne de chaque tête stylée (elles flottaient au-dessus). Le liseré blanc des contours de peau et de tissu est supprimé.
- Validation : `node --test game/tests/v79/skin.test.cjs game/tests/v79/city.test.cjs`, `node game/tests/v79/browser_skin.cjs`.

### Lot 29 — modèles refaits sous Blender

- **Habitants** : corps, vêtements, chaussures et accessoires remodelés ; dix visages sculptés (cinq par gabarit) avec globes oculaires, iris, cils, lèvres et sourcils ; huit coupes faites de mèches, avec mèches colorées. Teint, yeux, lèvres, coupe et couleurs se combinent ; même identité, même apparence. Les personnages stylés des salles d'arcade gardent leurs modèles.
- **Armes** : 47 modèles et les mains gantées de la vue à la première personne.
- **Véhicules** : 32 véhicules, bateaux compris, plus roues et rotor. Cotes à environ 4 % des anciennes, roues comprises, sauf le rotor (7 %).
- **Robots, drones, animaux, objets** : 44 modèles, du garde articulé au tram, du chat au poulpe de service, et les objets tenus par les passants. Écarts de cotes sous 12 cm.
- **Visée** : hausse, viseur ouvert ou lunette au centre de l'image ; une vraie lunette agrandit 2,6 fois la vue déjà rendue, réticule compris. Dégâts, portée et dispersion inchangés.
- **Anciens lieux et intérieurs** : ils passent aussi par le moteur de la ville (lumière, matières, modèles). Plafond, murs d'enceinte et tubes lumineux y sont un décor sans collision. Leur mobilier reste fait de volumes simples. Le cyberespace et les salles d'arcade gardent leur propre rendu.
- **Chargement** : les modèles se chargent dès l'écran titre, avec nouvelle tentative et message en cas d'échec. Pendant l'attente, rien ne s'affiche à la place des anciens blocs.
- **Refaire** : `python tools/blender/<module>.py` avec le module Python `bpy` 5.3, puis `node tools/v79_blender_pack.cjs <paquet> <dossier .raw>` (paquet npm `meshoptimizer`). Aucun des deux n'est nécessaire pour jouer.
- **Source** : corps et têtes de base « Human Base Meshes » 1.4.1, Blender Studio, CC0. Aucun visage de personne réelle.
- Poids : `art/models` passe de 47 à 132 Mo ; 181 Mo de mémoire graphique une fois chargé (relevé sur rendu logiciel).
- Limites : pas d'images de texture, les matières sont calculées ; coût non mesuré sur une vraie carte graphique. Détails : `docs/specs/v79-modeles-blender/README.md`.
- Validation : `node --test game/tests/v79/city_models.test.cjs game/tests/v79/city.test.cjs`.

### Lot 30 — lumière, air et particules

- **Herbe en volume** sur les pelouses déclarées dans OpenStreetMap, autour du joueur, dès « Moyenne ». Les brins sont une interprétation, l'emprise vient de la source.
- **Particules d'eau** : rives par vent fort, étraves, pneus sur sol mouillé, impacts de pluie, plongeon. Fumées, vapeur et brume de grenade ne sont plus faites de cubes.
- **Air** : rayons du soleil dans toutes les qualités, lointains colorés par la distance. Réflectances bornées.
- Ces effets ne changent ni visée, ni collision, ni sauvegarde. Particules arrêtées en pause, absentes en mouvements réduits.
- Coût relevé sur rendu logiciel : environ 10 à 15 % par image ; non mesuré sur une vraie carte graphique. Détails : `docs/specs/v79-lumiere-et-particules/README.md`.
- Validation : `node --test game/tests/v79/city_spray.test.cjs`.

### Lot 31 — la commune entière, le cadastre, les meubles et les habitacles

- **Toute la commune** : 3 282 cellules de plus (205 km²), en téléchargement séparé, plus La Penne-sur-Huveaune, Plan-de-Cuques et Septèmes-les-Vallons où l'on va à pied. `INSTALLER_COMMUNE.cmd` à la racine ; archives vérifiées par SHA-256 ; `--retirer` pour revenir en arrière. Une archive `massilia-*.zip` posée à la racine est utilisée sans téléchargement.
- **Cadastre** : touche `,` pour voir les limites de parcelles et la parcelle sous les pieds. Indicatif, sans propriétaire ni bornage.
- **Meubles et décors** des anciens lieux refaits sous Blender ; **vitres transparentes et habitacles** pour 28 véhicules ; vues « capot » et « poursuite » réparées (touche V en conduite).
- **Corrections** : une partie redevient enregistrable après avoir quitté une cellule éloignée ; des noms accentués s'affichaient mal (« FranÃ§aise ») ; les abords du château d'If se construisent.
- Détails : `docs/specs/v79-vraie-marseille/README.md`, `docs/specs/v79-modeles-blender/README.md`.
- Validation : `node --test game/tests/v79/marseille_cadastre.test.cjs game/tests/v79/furniture.test.cjs game/tests/v79/city_cabins.test.cjs`, `pytest game/tests/v79/test_marseille_packs.py`.

## Sons synthétisés (`v79_audio`)

- Neuf signaux courts produits par des oscillateurs Web Audio du navigateur, sans fichier audio. Le signal est choisi en classant le texte des annonces du jeu ; une annonce de Contre-pub ne joue pas de signal propre.
- Volume : le réglage existant `state.settings.volume`. Aucun état ajouté. API : `window.__SOMA_AUDIO79__` (`classify`, `cue`, `status`).
- Limites : pas de musique ni d’ambiance ; pas de test navigateur dédié. Détails : `docs/BIBLE_JEU.md` §21.
- Validation : `node --test game/tests/v79/audio.test.cjs`

## Mémoire (`v79_perf`)

- Le contrôle de provenance v0.53 (`__SOMA_V53_CORE__.isSourceDeclared`) reparcourait toutes les entités de la cellule à chaque test de collision ; l’extension mémorise la réponse par enregistrement. Aucun état ajouté. API : `window.__SOMA_PERF79__` (`status`).
- Mesure sur une seule machine, WebGL logiciel (SwiftShader), même trajet de quatre cellules. Pic RSS du processus de rendu : avant 4 642 / 3 281 / 3 531 Mo (trois passages), après 2 684 / 2 827 Mo (deux passages). Allocation échantillonnée : 55,6 Go → 24,9 Go.
- Limites : mesure variable ; non mesuré sur un GPU réel. Les chiffres de mémoire de la section Validation ci-dessous sont antérieurs à cette extension.
- Validation : `node --test game/tests/v79/perf.test.cjs`

## Langues (`v79_i18n`)

- Français par défaut ; anglais par un bouton du menu Pause (Options), choix gardé dans `state.flags.lang79`. Les dictionnaires `src/v79/i18n-en-*.js` traduisent le texte de l’interface v0.79 au moment de l’affichage. Les longues scènes d’amitié et de romance sont traduites.
- Limites : l’interface native antérieure à la v0.79 reste en grande partie en français ; le texte dessiné dans la scène 3D ou dans un canvas et les illustrations ne sont pas traduits. Pas de test navigateur dédié.
- API : `window.__SOMA_I18N79__` (`setLang`, `lang`, `translate`, `status`). Détails : `docs/BIBLE_JEU.md` §21.
- Validation : `node --test game/tests/v79/i18n*.test.cjs`

## Validation

```sh
node --test game/tests/v79/*.test.cjs
python3 -B -m unittest discover -s game/tests/v79 -p 'test_*.py'
python3 -B game/tools/serve_v79.py --port 8829 --no-browser &
node game/tests/v79/browser_codex.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_cyberspace.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_factions.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_billboards.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_bible.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_netrun.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_soma.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_act4.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_landmarks.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_arcade.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_arcade_all.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_hikari.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_arsenal.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_operations.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_people.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_workshop.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_combat.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_garage.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_bonds.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_places.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_world.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_venue.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
SOMA_TEST_GC_MS=2000 node game/tests/v79/browser_city.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
```

Chaque navigateur de jeu occupe 2,5 à 5 Go : lancer les tests navigateur un par un.

Mémoire mesurée au Cours Julien (cellule `V52-MC-55`), Chromium sans GPU et rendu SwiftShader, pic RSS de tous les processus Chrome :
- v0.78 : 4,4 Go ;
- v0.79 sans Hikari ni arcade : 5,3 à 6,0 Go ;
- v0.79 complète : au-delà de 7 Go, tuée par le noyau.

Ces chiffres additionnent le RSS de tous les processus Chrome, ce qui compte deux fois la mémoire partagée entre le rendu et le processus GPU. Après l'ajout des opérations, des personnages et de l'atelier, mesuré le 16 décembre 2026 avec `SOMA_TEST_GC_MS=2000` : le processus de rendu culmine à 3,3–4,0 Go pendant les tests navigateur, et la mémoire système réellement utilisée (MemTotal − MemAvailable) à 7,0 Go au plus sur une machine de 16 Go. Sur le trajet Vieux-Port → Couronne → Pharo, le processus de rendu reste entre 1,6 et 1,8 Go avec ou sans ces trois extensions.

Un ramasse-miettes forcé ramène le processus de rendu à 1,2–1,3 Go. Ce pic n'est donc pas une fuite : ce sont des tampons de reconstruction de cellules libérés en retard. Le streaming natif provoque environ une reconstruction par seconde, le masquage des lieux trois à l'entrée.

Dans un conteneur à mémoire limitée, `SOMA_TEST_GC_MS=2000` fait forcer à `browser_hikari.cjs`, `browser_arcade.cjs`, `browser_landmarks.cjs`, `browser_arsenal.cjs`, `browser_operations.cjs`, `browser_people.cjs`, `browser_workshop.cjs`, `browser_combat.cjs`, `browser_garage.cjs`, `browser_bonds.cjs`, `browser_places.cjs` et `browser_world.cjs` un ramasse-miettes toutes les 2 s. L'option est désactivée par défaut. Ce n'est pas une mesure sur un vrai navigateur avec GPU.

Le test navigateur utilise un profil neuf, Chromium et SwiftShader. Il ouvre le Codex depuis le menu Pause et contrôle les 8 factions et le chargement de toutes les images, puis la fermeture par le bouton et par Échap. Il affiche l'écran de chargement dans la carte ouverte, contrôle l'image servie et vérifie l'absence d'erreurs. L'écran de chargement est déclenché au niveau du DOM : le voyage réel vers une cellule n'est pas rejoué. Ce n'est pas une campagne humaine.

`browser_cyberspace.cjs` accepte `--start continueGame|newGame|v54-explore`. Un profil neuf sauvegarde dès le chargement : « Nouvelle continuité » affiche alors la confirmation native, que le test accepte. Si cette confi## Limites connues

- Les tests navigateur placent le joueur par script. Aucune partie humaine n'a été jouée, et aucune mesure n'a été faite sur un vrai GPU : SwiftShader rend à 2–3 images/s.
- Plusieurs cas ne sont couverts que par les tests unitaires :
  - les étapes 3 et 4 de l'Acte IV et ses fins ;
  - la fuite vers Station Zéro ;
  - les états « suspect », « contact rompu » et « repéré » de la ligne Détection ;
  - la notification de changement de palier, construite mais jamais observée sur une capture.
- L’état visuel d’une publicité piratée est éphémère. La récompense, elle, est mémorisée : une par publicité et par jour de jeu (`state.flags.netrun79`), rechargement compris.
- Les séquences des actes I à IV et les contrats historiques restent dans le cyberespace ; chaque acte a un point d'entrée dans Marseille réelle (`v79_places`), sans portage de la séquence elle-même.
