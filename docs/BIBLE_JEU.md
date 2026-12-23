# SOMA//MASSILIA — Massilia Cyberpunk · Bible du jeu

Version documentaire 1.0 · 13 décembre 2026.

> Cette bible consolide le concept et les règles décrits par les sources citées. Une fonction documentée n’est pas une nouvelle validation en jeu. Les pistes ajoutées pour la production sont signalées comme propositions ou critères.

## 1. Idée fondatrice et promesse

Le brief du 26 août 2026 demande un **jeu cyberpunk 3D avec sprites 2D**, inspiré de **Syndicate, Cyberpunk 2077 et E.Y.E: Divine Cybermancy**, avec thèmes adultes, hypersexualisation et transhumanisme. L’utilisateur demande ensuite un projet jouable ainsi qu’un texte conservant lore et tâches de suivi.

La proposition narrative associée est **SOMA//MASSILIA** : un FPS/RPG tactique à approches multiples dans une Marseille cyberpunk, où le corps, la conscience et les systèmes de contrôle deviennent des enjeux politiques et personnels. Cette bible concerne **massilia-cyberpunk** ; le dépôt voisin **soma-massilia** possède sa propre documentation et ne constitue pas automatiquement l’état de cette branche. [S1]

## 2. Piliers

- **Une ville méditerranéenne reconnaissable** : architecture, relief et circulation participent au jeu.
- **Plusieurs approches d’un problème** : combat, furtivité, piratage et usage des augmentations.
- **Un transhumanisme à conséquences** : le corps et les ressources neurales ne sont pas des bonus sans coût.
- **Des adversaires informés par leurs perceptions** : vue, bruit, mémoire et communication locale.
- **Des missions fondées sur des actes réels** : atteindre, obtenir, livrer ou interrompre doit être vérifiable.
- **Une continuité explicite** : les différences entre fiction, géographie source et formes interprétées restent lisibles. [S1–S2]

## 3. Cadre narratif

Le concept historique situe **Néo-Massilia en 2197**, dans une société de corps licenciés et de consciences administrées. **Vénus**, la **Cellule NULL** et **Station Zéro** appartiennent à la proposition de lore issue du brief. Les arbres proposés — Exécuteur, Fantôme, Interface, Soma et Cybermancie — expriment des façons de jouer ; leur couverture exacte doit être vérifiée dans les systèmes actuels avant d’en garantir tous les contenus.

Les thèmes adultes concernent marchandisation du corps, pouvoir, désir, dépendance et identité. **Direction éditoriale proposée** : les faire apparaître dans les choix, lieux, dialogues et conséquences ; ne pas les réduire à une décoration sexualisée sans rôle narratif.

## 4. Boucle de jeu

Depuis le centre d’opérations, choisir une histoire ou un contrat ; préparer arsenal, ressources et augmentations ; rejoindre physiquement le lieu ; observer les accès et la sécurité ; choisir une approche ; accomplir les preuves requises ; revenir ou livrer ; recevoir la conséquence et la récompense ; améliorer le personnage.

La documentation des actes et contrats insiste sur les **preuves physiques**, les remises locales et la rémunération une seule fois. Un marqueur GPS sert à guider ; il ne valide pas à lui seul une mission. Les rencontres sauvegardées doivent conserver leur résultat. [S1–S2]

## 5. Combat, Cortex et furtivité

Le Cortex tactique comprend **Écho de trame, Rempart cortical et Ancrage réflexe**. Ces augmentations utilisent les ressources, délais et charge neurale du cyberdeck existant. Elles ne doivent pas contourner les canaux de piratage ou de neutralisation déjà engagés. [S1]

La furtivité s’appuie sur accroupissement, pas, tirs, ligne de vue et dernière position connue. Les unités compatibles partagent une observation locale par radio ; cette communication autorise une recherche, pas une vision à travers les murs.

Les attaques préparées offrent du contre-jeu : surcharge de netrunner, tir de sniper, soin de médecin et salve lourde peuvent être interrompus selon leurs règles. **Critère de lisibilité** : le joueur comprend ce qui se prépare, sa fenêtre d’action et pourquoi une interruption réussit.

Recharges, enrayage et changement d’arme conservent leur état cohérent. Un transfert de zone ne doit pas terminer une action devenue incompatible ni reconstituer des munitions.

## 6. Déplacements et portée géographique

La campagne physique documentée couvre **168 cellules de 250 mètres**, soit **10,5 km² du centre de Marseille**. Le **survol indépendant** vise les **92 communes de la métropole**, avec un cache lourd séparé du dépôt ; une copie Git seule utilise le centre partiel annoncé. [S1–S2]

Le survol ne constitue pas une campagne jouable sur toute la métropole et n’utilise pas sa sauvegarde. Façades, toitures et dimensions inconnues restent interprétées ; la fidélité architecturale complète à 1:1 et la traversée physique de tout le territoire restent des objectifs.

Véhicules, relief, routes, obstacles et accès piétons doivent former un espace cohérent. Un itinéraire calculé ne prouve pas qu’un passage est physiquement traversable. Les missions du monde conceptuel peuvent adapter un parcours sans déplacer silencieusement une rue réelle.

## 7. Progression et contenu

La progression doit associer compétences, équipement, options d’approche et conséquences narratives. L’inventaire courant des histoires, contrats, personnages et lieux doit rester dans les données de leur version ; cette bible n’ajoute pas de chiffres de campagne non vérifiés.

**Proposition de fiche de mission** : situation, lieu, objectifs, preuve de réussite, trois approches compatibles si le contenu les permet, réactions ennemies, état après retour, récompense et reprise. Cette fiche doit préciser les alternatives réellement prises en charge.

Les éditions v0.66–v0.77 sont des parents historiques conservés. Une amélioration documentaire ne réécrit pas ces sources et ne prétend pas que tous les systèmes historiques sont homogènes.

## 8. Direction artistique, son et interface

L’identité courante est une **architecture méditerranéenne avec fenêtres éclairées et accents cyan, magenta et ambre**. Le brief associe volume 3D et sprites 2D ; le contenu actuel utilise un pipeline WebGL maison. Les références servent de direction de système et d’ambiance, sans imposer une copie de leurs lieux ou personnages.

Le HUD doit séparer intégrité, munitions, charge neurale, objectif et état de détection. Les repères du Cortex ne doivent pas donner une information que le personnage ne possède pas. Le GPS personnel reste distinct du guidage automatique d’une mission.

**Propositions d’accessibilité** : texte ajustable, signaux d’attaque doublés, contraste configurable et réduction du mouvement ; leur prise en charge complète doit être contrôlée avant annonce.

## 9. Sauvegarde et continuité

Les systèmes ont des domaines de sauvegarde et des propriétaires distincts. Un import ou transfert doit préserver les acquis compatibles, annuler les actions temporaires invalides et éviter les récompenses doubles. La pause normale conserve les attentes prévues.

Le survol, les données géographiques installées et la progression de campagne restent distingués. Une donnée absente ne doit pas devenir une géométrie prétendument relevée. Les échecs de transfert demandent une restauration cohérente de la scène, dans les limites documentées des écritures persistantes. [S2]

## 10. Feuille de route et critères

1. Consolider le canon narratif de cette branche et les fiches de mission.
2. Parcourir une mission par combat, furtivité et piratage quand ces voies sont prévues.
3. Vérifier recherche ennemie, radio et interruption des attaques préparées.
4. Conduire les parcours nécessaires avec obstacles et relief réels.
5. Reprendre histoires et contrats sans perte ni double paiement.
6. Distinguer visuellement données source, interprétation et secteurs non disponibles.
7. Mesurer l’expérience sur matériel joueur et campagne humaine complète avant toute annonce de finition.

Les rapports de versions restent attachés à leurs révisions et scénarios. La présente bible n’est ni une nouvelle validation du moteur, ni une certification de fidélité géographique.

## 11. Passage Hikari (光小路) : le carrefour franco-japonais du Cours Julien

> Canon repris des bibles partagées de l’univers (branche `docs/shared-universe-bible`, `docs/shared-universe/` : `KOSA_HIKARI_CULTURE_BIBLE.md` lot 08, `HIKARI_ARCADE_CONCEPT_BIBLE.md` lot 09, `HIKARI_LEISURE_CAFE_BIBLE.md` lot 10, `HIKARI_MASSILIA_CULTURE_BIBLE.md` lot 11, `MODERN_INTEGRATION_CONTRACT.md` lot 13). Il remplace la proposition « Akiba-Massilia » du 15 décembre 2026 (quatre factions Kagami, Tsukumo, Kurogane, Hinode), qui n’est plus canon. Les noms, personnes, organisations, jeux et marques sont fictifs ; tous les personnages nommés sont adultes.

### Écart de lieu

Les bibles placent le Passage Hikari à la jonction **Joliette / Vieux-Port**, accessible par tram et passerelles. Le jeu le pose au **Cours Julien** et à Notre-Dame-du-Mont, à la demande de l’auteur. La fiction du quartier (halles de calcaire, tours d’électronique, terrasses, ruelles commerçantes) est conservée ; seule l’implantation change.

### KŌSA — Carrefour des deux rives

KŌSA est un réseau de coopératives franco-japonaises : artisans, développeurs, commerçants, familles et associations culturelles, nés des échanges portuaires, migrations et partenariats technologiques entre Marseille et le Japon au XXIIᵉ siècle. Ce n’est **pas une enclave** : on y vit et on y adhère quelle que soit son origine, et ses habitants ne partagent ni les mêmes opinions ni la même faction. Ses valeurs sont débattues (autonomie créative, préservation des archives, accès à la technologie, droit à l’apparence), ses tensions internes concrètes (licences de personnages virtuels, commercialisation de la tradition, surveillance des salles, accès aux ateliers). KŌSA n’est pas criminelle par défaut ; les conflits viennent des intérêts et des choix, jamais de l’origine. Sa réputation est **culturelle**, distincte du contrôle territorial, sans bonus biologique ni ethnique. Les sept factions historiques restent intactes.

| Branche | Fonction | Relation |
| --- | --- | --- |
| Atelier Kintsugi (金継ぎ) | réparation et artisanat augmenté | Chirurgiens de Craie |
| Collectif Minuit (ミッドナイト) | modes alternatives, défilés | Réseau Velours |
| Circuit 16 (サーキット16) | arcades et préservation vidéoludique | Phocée Libre |
| Maison des Saisons (四季の家) | arts traditionnels et transmission | indépendance |
| Studio Hikari (光スタジオ) | cosplay, avatars et fabrication | coopération commerciale |
| Cercle des Veilleurs (見守る輪) | sécurité communautaire et médiation | Directoire Euromed, relation variable |

### Le quartier et ses seize lieux

Jour : commerces, ateliers, cafés. Nuit : compétitions, concerts, défilés, marché de pièces. Les lieux de tradition sont des espaces vivants, pas des décors exotiques. H01 Circuit 16 Grand Hall (arcade multijeux, cinq étages), H02 Salle Pixel de Sel (rétrogaming), H03 Dôme Versus (tournois), H04 Atelier Hikari (cosplay et fabrication), H05 Marché des Cartouches, H06 Galerie Minuit (Gothic Lolita et mode alternative), H07 Rue des Créateurs (streetwear), H08 Maison des Saisons (textile, thé, ateliers), H09 Jardin des Lanternes, H10 Café des Inventeurs, H11 Bibliothèque des Mondes, H12 Studio Avatar (capture de mouvement, identité numérique), H13 Hall Mecha (robotique amateur), H14 Scène Fréquence, H15 Clinique Kintsugi (prothèses personnalisées), H16 Gare Hikari (transport et livraison).

### Habitants

Huit adultes portent les arcs du quartier : Aiko Laurent (couturière Gothic Lolita), Ren Sato (réparateur de bornes), Yuna Mori (cosplayeuse et ingénieure), Kenji Vidal (artisan textile), Mei Tanaka (développeuse), Haru Nakamura (organisateur de tournois), Camille Ishikawa (médiatrice), Noa Fujimoto (artiste Visual Kei).

### Loisirs, cafés et bornes

- **Arcades** : jeux originaux du lot 09 (rythme, course, combat, puzzle, tir coopératif, pétanque futuriste…), en mode libre sans jeton payant, sans pari et sans récompense aléatoire payante.
- **Cafés** (lots 10–11) : cafés à thème et maid ou butler **non sexualisés** (service, costume et politesse de métier ; le personnel peut refuser une photo), salons de thé, cafés de jeux, cantines fusion. Prix fictifs, options végétales.
- **Collections** : santons, monuments, mechas, véhicules, mascottes et BD-manga ; capsules **sans achat aléatoire**, choix direct possible, échange des doublons. En jeu : le Mur de Gacha (GC01, ajout hors catalogue) tire au hasard mais gratuitement, dans un stock fini aux chances affichées ; le choix direct reste possible aux trois distributeurs PR06–PR08.
- **Événements** : marché de cartes, ateliers textiles, exposition mecha, convention cosplay, Coupe du Mistral, Festival des Deux Rives, défilé Minuit, Nuit des bornes, karaoké — à horaires annoncés, avec une alternative si on les manque.
- **Modes** : Gothic, Classic, Sweet et Punk Lolita, Ouji, Visual Kei, kimono et yukata futuristes, techwear… (22 styles, plus 12 styles locaux du lot 11), quatre tenues par style. La Lolita est une sous-culture vestimentaire, sans sexualisation ni présentation infantilisante ; les costumes ne donnent aucune capacité.

### Quêtes de la bible

Trente-deux entrées : HK01–HK12 (lot 08), HC01–HC10 (lot 10) et MX01–MX10 (lot 11). Plusieurs racontent la même histoire (la borne historique HK01 et MX05, la Coupe du Mistral HK03 et MX02, les cartes de la criée HC02, HC07 et MX08…) ; le jeu les dédoublonne.

### En jeu

Constaté dans l’édition de développement par `game/tests/v79/browser_hikari.cjs` (WebGL logiciel, profil neuf, caméra et choix pilotés par script : pas une partie humaine). Extension `game/tools/v79_hikari.py`, script `game/src/v79/hikari-runtime.js`.

- **Quartier** : quatre cellules réelles du Cours Julien (`V52-MC-55`, `V52-MC-E02-S03`, `V52-MC-E03-S03`, `V52-MC-E03-S02`) affichent le bandeau « 光小路 PASSAGE HIKARI · Cours Julien », l’écran de chargement `chargement-hikari` et des panneaux du quartier (5 images par cellule, dont 2 publicités satiriques piratables).
- **Lieux** : 24 enseignes bilingues japonais et français sur 24 bâtiments réels sans nom OSM. Huit lieux (H01, H03, H06, H08, H09, H12, H15, H16) masquent le bâtiment réel et le recouvrent d’un volume sur la même emprise ; les 8 autres lieux et 8 cafés sont des enseignes seules, le bâtiment réel reste affiché. Les 8 cafés restants sont des salles d’un lieu. Aucune collision, rue ni donnée OSM ou IGN n’est modifiée. La touche E ouvre la fiche (lore, habitants, salles, bornes, événements, contrats) ; chaque lieu a sa page dans le Codex.
- **KŌSA** : réputation dans `state.flags["factions79.reputation"].kosa` (propriétaire : `__SOMA_FACTIONS79__`), carte Codex avec les six branches et leurs relations, origine « Passage Hikari » au choix d’origine. Pas de recrutement. Paliers Favorable : réparation de blindage payante à la Clinique Kintsugi ou à l’Atelier Hikari, cérémonie du thé une fois par jour ; Allié : écharpe des Deux Rives.
- **Habitants** : les 8 PNJ sont des points de dialogue avec portrait à leur lieu (pas de modèle 3D) ; leur réplique suit l’avancement de leurs quêtes.
- **Quêtes** : les 32 entrées deviennent 20 contrats v20 `hikari-*` (étapes physiques dans les cellules, alternatives, paiement unique par le reçu natif, fiche `missionSheet` valide). Vérifié de bout en bout pour « La dernière borne » : 220 crédits versés une fois, KŌSA +1, second versement refusé, conservé après rechargement.
- **Loisirs** : boucle de café (menu, paiement, table, photo avec accord, repos léger plafonné, souvenir), capsule gratuite quotidienne au contenu affiché avant de la prendre, choix direct et échange des doublons, 9 événements à horaires de jeu annoncés avec alternative. Bornes : le catalogue du module arcade v79 (`__SOMA_ARCADE79__`) est proposé dans le lieu de chaque borne ; une borne jouable s’ouvre depuis la fiche (constaté : Doko Mistral au Circuit 16), une borne en restauration reste une fiche. Le module (`game/src/v79/arcade-*.js`, test `browser_arcade.cjs`) rend dix bornes jouables : Doko Mistral, Step Phocée, Orbit Beat et Tambours du Mistral (moteur de rythme commun, fenêtres ±35/75/120 ms, musiques originales synthétisées), Neon Blocks, Mistral Drift, Circuit NULL, Gabian Catch (pince sans taux caché), Mythes du Mistral (règles CA04) et Pétanque 2197 ; les 73 entrées dédoublonnées du catalogue restent sinon des fiches « en restauration » ou « prochainement ». Records dans `state.flags['arcade79.records']`. Une première réussite (`firstClear`) donne une seule fois KŌSA +1 et un objet ; ce versement est vérifié avec un résultat de fin de partie simulé, pas avec une partie jouée. Sans module arcade, la fiche le dit.
- **Contre-publicités** : pirater la publicité « Licence avatar » (contre-pub du Studio Hikari) donne KŌSA +1 et SÔMA −1 ; « Convention sécurisée » (contre-pub du Cercle des Veilleurs), KŌSA +1 et Directoire −1.
- **Sauvegarde** : un seul enregistrement `state.flags.hikari79` dans la sauvegarde native (aucun domaine ni clé de stockage ajoutés) ; une ancienne sauvegarde reçoit un enregistrement vide explicite.
- **Proposition, non construit** : intérieurs des lieux, PNJ animés, mini-jeux de café, atelier de cosplay, tenues portables (le jeu n’a pas de système d’apparence : les modes sont un catalogue du Codex).

## 12. Arsenal, véhicules, garde-robe et événements (v0.79)

Extension `game/tools/v79_arsenal.py` (`game/src/v79/arsenal-runtime.js`). Les catalogues de la bible partagée (lots 02–05) sont portés dans les systèmes natifs ; les valeurs de la bible restent des hypothèses de jeu. Observations : tests unitaires et test navigateur automatisé `game/tests/v79/browser_arsenal.cjs` (Chromium, SwiftShader, profil neuf), pas une partie humaine.

- **Armes (24)** : 21 deviennent des armes natives (`WEAPONS`, identifiants `bx-<nom>`), vendues à l’Armurerie de la Darse au prix v27 (réductions, réputation). Conversion : dégâts identiques ; délai entre tirs = 60 / cadence ; chargeur = capacité, réserve = 5 × capacité ; portée × 2,8 (P-12 TRAME : 70 en jeu pour 25 m) ; mêlée : allonge native 2,2. L’usure v30 s’applique par nom. Constaté : SILEX acheté, équipé, un tir réel inflige 66,6 (65 × bonus natif), chargeur 6 → 5, état 100 → 99,78 %, conservé après rechargement. Gabian Œil, Silence et Relais sont des appareils (équipement v27 utilitaire), pas des armes. Depuis `v79_combat`, chaque arme a sa silhouette en vue subjective, les types de dégâts et les résistances sont simulés et les prix en jeu sont ajustés (§16).
- **Protections (EQ027–EQ032)** : équipement v27 de torse ; une seule protection portée à la fois.
- **Véhicules (18)** : 10 fabricants ajoutés aux marques natives ; 14 modèles remplacent l’identité d’un gabarit existant (vélo, moto, berline, ambulance, utilitaire, taxi, bateau, aéro-van…). Tram Phocéen, Nautile (submersible) et Gabian Cargo (drone) n’ont pas de gabarit pilotable : fiches du Codex. Les places ne sont pas simulées ; l’autonomie, l’achat, l’appel et les services Tram Phocéen et Taxi Azur relèvent de `v79_garage` (§17) ; les cellules déjà construites gardent leurs véhicules.
- **Garde-robe (EQ001–EQ026, EQ033–EQ040)** : achat chez Velours Libre et au comptoir noir, port par emplacement (tête, torse, jambes, pieds, accessoire ; combinaisons intégrales), Pause › Garde-robe. Aucun rendu d’apparence : les tenues agissent sur la licence, la grève, le secours, la panne, la marée et le mistral.
- **Cyberespace et mégastructures** : deux pages illustrées du Codex reprennent la bible partagée. La première présente 20 programmes fictifs en cinq familles et 8 contre-IA, la seconde les 16 mégastructures M01–M16 de la ville simulée. Ce sont des catalogues : le netrun reste celui du cyberdeck, et aucune mégastructure n’est construite. Les 75 bornes du catalogue d’arcade et les 24 recettes de l’atelier ont chacune une image.
- **Styles, corps augmentés, profils** : trois pages illustrées du Codex reprennent la bible partagée. Elles présentent les 12 styles futuristes du lot 04, avec coiffures et accessoires, puis les 6 états corporels et les 24 concepts d’augmentation de la direction cyberpunk, et enfin les 12 builds de référence. Ce sont des catalogues : il n’existe aucun rendu d’apparence, aucun implant ni build jouable n’a été ajouté, et les augmentations en jeu restent les puces et l’équipement natifs. Les 34 modes du Passage Hikari ont chacune une planche (§11).
- **Événements (8)**, un à la fois, tirés de façon déterministe par jour, tranche de 4 h et district, annoncés 0,3 h de jeu à l’avance : panne électrique (comptoirs, bornes et panneaux coupés ; bottes isolantes, protection électrique ou générateur 25 CR), mistral (météo native forcée puis restaurée ; décollages des véhicules volants refusés pendant la durée ; masque : sprint +5 %), marée (marche −5 %, ou +4 % en tenue amphibie ; aucune géométrie modifiée), grève (prix +20 % ; négociation ou caisse 20 CR), contrôle de licence (point de contrôle physique : licence, recours 30 CR ou contournement avec chaleur police), secours (civils puis abri : 60 CR, +20 en tenue médicale, une fois par alerte), marché nocturne (−15 % et étal temporaire), rupture réseau (la Contre-pub du module netrun est refusée).
- **Escouades (6)** et **fabricants (10)** : pages du Codex (les escouades patrouillent aussi dans les cellules réelles, §20) ; un fabricant n’a pas de réputation propre et n’est pas une faction majeure.
- **Sauvegarde** : un seul enregistrement `state.flags.arsenal79` (pièces possédées, tenue portée, occurrences d’événements déjà récompensées). Armes, munitions et protections restent dans l’état natif.

## 13. Opérations corporatistes O01–O24 (v0.79)

Extension `game/tools/v79_operations.py` (`game/src/v79/operations-runtime.js`). Les vingt-quatre opérations du lot 05 (`CORPORATE_OPERATIONS_BIBLE.md`, branche `docs/shared-universe-bible`) deviennent des opérations secondaires jouables dans Marseille réelle. Les sept étapes et les cinq fins canoniques ne changent pas. Observations : tests unitaires et test navigateur automatisé `game/tests/v79/browser_operations.cjs` (Chromium, SwiftShader, profils neufs, cellules et caméra placées par script), pas une partie humaine.

- **Système natif** : chaque opération est un contrat v20 `ops79-oNN` (`CONTRACTS`, `state.contracts`, `advanceContract`, reçu `contractReceipts`, suivi `trackedObjective`), enregistré avant le chargement de la sauvegarde. Ses points sont des `contractPoint` natifs (marqueur v20) placés par `v20FindFreeInteractionPoint` dans la cellule réelle de l’étape ; la touche E ouvre le dialogue. Le marqueur 3D natif n’étant dessiné que dans la ville conceptuelle, une ligne HUD `#v79-ops-hud` indique la distance au point de l’opération suivie (ou le lieu à rejoindre) ; le suivi d’objectif renvoie au lieu de briefing tant que l’opération n’est pas acceptée, puis au lieu d’extraction pour le bilan. Les bureaux de contrats du cyberespace ne les listent pas ; le journal ne montre pas une opération encore verrouillée.
- **Structure** : briefing (dans la cellule du contact), préparation (choix entre deux voies réellement distinctes : lieux, prérequis et coût différents), insertion, exploration, complication, choix, extraction, bilan. Chaque étape se valide sur place (contrôle natif de la zone). Récompense versée une seule fois, au bilan, après l’extraction validée. Complication : résolution propre (prérequis affiché) ou passage en force = **échec partiel** (conséquences conservées, demi-récompense, tension, confiance et contrôle du secteur dégradés). Abandon avant l’extraction : aucune récompense, tension +3 une seule fois, reprise possible.
- **Consentement** : un témoin peut refuser (O02, O13, O21, O23) ; O05 n’impose aucune communion ; O11 vérifie la volonté de l’agent hors service et, s’il refuse (contrôle de la Corniche ≥ 60), clôt le dossier sans recrutement ni récompense ; O14 garantit à chaque adulte le droit de partir ou de rester.
- **Tranches écrites** : O01 (résidents au pied de la tour, contrat comparé à l’accès, ascenseur fermé et accès par service autorisé, audition publique ou accord collectif, retour à Station Zéro), O05 (deux interprétations à écouter avant de choisir, relais physique ou écoute Spectre, publication ou poursuite de la recherche), O11 (agent hors service, volonté vérifiée en privé, recours ou départ autorisé, protection temporaire ou médiation).
- **Déblocage** : huit opérations dès le début (O01, O03, O05, O08, O09, O11, O12, O21) ; huit après une opération secondaire close ou une opération de l’Acte III ; huit après trois opérations secondaires closes ou deux de l’Acte III. Une opération dont une cellule manque à l’installation est signalée « secteur indisponible ». Aucune répétition n’est demandée.
- **Guerre économique** : neuf secteurs (les districts du jeu), cinq indices (disponibilité, tension, accès public, confiance, contrôle), base 50, bornes 10–90, transactions de ±12 au plus, appliquées une seule fois par opération et par issue. Effets réels : disponibilité et tension changent les prix des comptoirs v27 du secteur (crochet `v27Price`, ±10 % au plus, ligne affichée dans la boutique) ; accès public et confiance ≥ 35 ouvrent les voies officielles et sociales ; contrôle élevé annonce des représailles narratives et peut faire refuser l’agent de O11. Chaque opération garde une voie dont le prérequis ne dépend pas des indices : aucune route n’est toute fermée. Vieux-Port, Calanques et If n’ont pas de comptoir v27 : leurs indices servent aux voies d’accès seulement.
- **Conséquences persistantes** : réputation par `__SOMA_FACTIONS79__` ; « Accès terrasses » (O01), « Accès sanctuaire » (O14) et « Capacité refuge » (O15) ouvrent un point de repos une fois par jour de jeu ; « Clinique » (O07) un soin quotidien ; « Dette » (O03) réduit `state.debt` une fois ; « Journal » (O21) donne de la mémoire une fois ; « Prix énergie », « Commerce », « Stocks », « Services » passent par les indices et les prix ; « Droits d’image », « Interprétation du Chœur », « Preuve », « Transport », « Accès maritime » ouvrent une voie d’une autre opération (O12, O14, O06, O15, O20). Les autres (horaires, statut juridique, confiance Euromed, licence, réputation, navigation, accès laboratoire, stabilité, confiance) sont consignées au Codex avec leurs effets de réputation et d’indices.
- **Événements de l’arsenal** : O07 (secours), O09 (marée), O10 (panne électrique), O16 (grève), O17 (rupture réseau), O22 (contrôle de licence) et O24 (mistral) signalent leur événement ; s’il est en cours dans la zone, il ouvre une résolution sans coût à la complication. Les opérations ne déclenchent pas d’événement.
- **Lieux** : la bible nomme des secteurs hors des 168 cellules (Calanques, If, Garlaban, Aubagne, Estaque, La Ciotat) ou fictifs (Palais des Visages, Bastion, Spectre). Chaque lieu est posé sur la cellule jouable la plus proche et l’écart est affiché : Corniche → Pharo / Catalans (`V52-MC-W06-S05`, `W06-S03`) et Endoume (`W05-S06`) ; Calanques → Endoume et Pharo ; If → embarcadère du Château d’If (`V52-MC-42`) et Palais de justice (`W01-S03`) ; Garlaban → Le Camas (`E06-S01`) ; Forge/Aubagne → Rotonde Pautrier et Belle de Mai (`E06-N05`, `E04-N05`) ; Estaque → Arenc (`W04-N05`, `W05-N06`) ; La Ciotat → J4 (`W05-S00`) ; Palais des Visages → Terrasses du Port (`W04-N04`) ; Bastion → fort Saint-Jean (`W04-S02`) ; Spectre → Noyau VÉNUS (`W01-N06`) ; Notre-Dame → `W02-S06`, `W02-S05`, `W01-S05` ; Joliette → `W04-N03`, `W03-N03` ; Vieux-Port → `42`, `52`, `41`, Panier `W03-S00` ; Couronne → `W03-N05`, `W03-N06` ; Velours → Docks (`W03-N04`) ; Station Zéro → `V52-MC-14`.
- **Codex** : page « Opérations » (24 fiches illustrées `operation-oNN-<slug>`, statut, voies, lieux et écarts, conséquence acquise, tableau des indices par secteur et leurs effets, dernières transactions), section de canon et fiches de mission valides (`missionSheet`).
- **Sauvegarde** : un seul enregistrement `state.flags.operations79` (voie, interprétations écoutées, résolution, choix, issue, montant versé, indices modifiés, transactions appliquées, conséquences, service du jour), normalisé et borné ; une ancienne sauvegarde reçoit un enregistrement vide.
- **Proposition, non construit** : PNJ en 3D, combats propres aux opérations, intérieurs, plongée Spectre en zone de cyberespace (l’écoute de O05 et la plongée de O17 sont des dialogues avec coût de charge). Les escouades corporatistes en jeu relèvent de `v79_world` (§20).

## 14. Personnages et PNJ (v0.79)

Source : bible partagée, `CHARACTERS_BIBLE.md` (lot 03 : tableau, « Relations et recrutement »,
dialogues contextuels, « Contrat dialogue ») et `DESIGN_CATALOGS.md` §PNJ (36 rôles), branche
`docs/shared-universe-bible`. Ces personnages sont des adultes **originaux proposés**, non canoniques
avant validation. Runtime : `game/src/v79/people-runtime.js`, outil `game/tools/v79_people.py`.

**Présence.** Chaque personnage est un acteur nommé ajouté à `zone.actors` d'une cellule réelle
(rendu, invite « Parler — Nom », touche E, `npcDialogue` natif enveloppé). Placement près d'une entrée
de bâtiment réelle, testé contre les collisions (`blockedIn`). Secteurs dans les 168 cellules :
Vieux-Port (V52-MC-42), Joliette (W04-N03, W03-N03), Docks de Velours (W03-N04, W03-N02), Station Zéro
(V52-MC-14), Notre-Dame-de-la-Garde (W02-S06), Couronne (W03-N06, W03-N05). **Approximations
déclarées** (hors des cellules) : Aubagne → carrosseries de la Belle de Mai (E00-N05), La Ciotat → gare
maritime de la Major (W05-S00), Cassis → quai des pêcheurs (V52-MC-52), Garlaban → Libération
(E06-N02, E06-N01), Estaque → Arenc (W04-N06), If → palais de justice (W01-S03) et quai de la Fraternité
(V52-MC-41), Calanques → Catalans/Pharo (W06-S04, W06-S03), Corniche → Pharo (W06-S05).

**Mission personnelle.** Rencontre (réplique de la bible) → objectif → trois approches :
*aide directe* (point de preuve physique dans une autre cellule réelle, puis retour), *échange de
service* (crédits ou énergie du cyberdeck, payés tout de suite), *médiation* (un autre personnage,
rencontré, présent, confiance ≥ 0 et peur < 50, intercède ; le joueur lui doit alors une dette morale).
Prérequis affichés sans secret. L'option qui franchit la limite du personnage est toujours refusée
(non exécutée, confiance −15). Refuser d'aider laisse un dialogue neutre et une alternative : le service
au tarif public (×1,5) ou revenir sur sa décision. Menacé (dialogue ou coup de feu à moins de 18 m),
le personnage quitte la scène jusqu'au lendemain (heure de jeu).

**Relations.** Confiance dirigée −100…+100, respect, dette morale (−100…+100, positive : il vous doit)
et peur (0…100) séparés, par personnage, dans `state.flags.people79` (avec nœud actif, journal des
choix unique borné à 160, rôles rencontrés). Réussite : directe +25/+15/+20, échange +15/+10/0,
médiation +20/+20/+10 (confiance/respect/dette) ; réputation de la faction d'affiliation +1 une fois
(`__SOMA_FACTIONS79__`). Aucun score de persuasion ne change le consentement.

**Services après réussite (effets réels).** Maëlle : patch de blindage (consommable v28) ; Rachid :
révision du véhicule enregistré (fiche v45, −30 %) ; Lina : traversée vers la cellule d'un personnage
rencontré (entrée de cellule v54) ; Bastien : recours de police (`clearPoliceHeat`) ; Inès, Clara :
itinéraire vers un personnage (planificateur v45) ; Mina : itinéraire vers la preuve d'une mission en
cours ; Samir : cellule neurale (v28) ; Joël, Yanis, Karim : intégrité (+30, +50, max) ; Éva, Émile :
mémoire ; Agnès, Nadia : tension ; Noé : gel somatique (v28) ; Lou, Victor : blindage ; Sofia : dette
−3 (tarif SÔMA) ; Anaïs : énergie du cyberdeck v42. Une fois par jour de jeu ; −20 % à confiance ≥ 50 ;
chaque service rendu +2 de confiance.

**Compagnons.** Candidats : Rachid (maintenance), Lina (pilotage), Mina (reconnaissance), Karim (soins),
Samir (réseau), Nadia (médiation). Rencontre → mission → **proposition du personnage lui-même** si
confiance ≥ 20 et peur < 30 (franchir sa limite coûte assez de confiance pour l'empêcher). Accepté :
**allié de contact** (service gratuit, deux fois par jour). Le jeu n'a pas d'escouade libre : l'escouade
v26 des tours (Nara Velvet, Idris Senn, Salomé Craie) n'est pas modifiée et ne reçoit aucun remplaçant.
Un refus persiste ; il n'est réévalué que si le personnage le repropose (confiance ≥ 75, une fois).

**36 rôles de PNJ.** Portés par des passants anonymes de la foule native de la cellule du lieu
principal (étiquette de rôle, réplique, service, lien vers le personnage qui rend ce service et
itinéraire). Réaction dominante traduite en comportement natif sur coup de feu réel (`v42LastShot`)
ou menace : fuite/évacuation/détour/repli → panique native ; abri/fermeture/isolement/protection des
archives → rejoindre l'entrée de bâtiment réelle la plus proche ; autres → rester sur place.
Aucun rôle ne devient hostile, aucune unité de police n'est ajoutée. Identité individuelle, voix,
emploi du temps : construit au lot 22 pour les passants ordinaires ; inventaire : non construit, par choix (fiche Codex « PNJ »).

**Codex.** Pages « Personnages » (portraits `portrait-<slug>.webp`, cellule et approximation,
relation, mission, service, compagnon) et « PNJ » (table des 36 rôles), section de canon.

## 15. Atelier et bestiaire (v0.79)

Source : branche `docs/shared-universe-bible` — `PRODUCTION_DATA_SPEC.md` (24 recettes R01–R24, stats B01–B20), `EQUIPMENT_BIBLE.md` § Atelier, `BESTIARY_BIBLE.md`. Les valeurs de la bible sont des hypothèses de jeu ; aucun nouveau modèle 3D.

### Atelier

- **Composants** M (pièce mécanique), E (composant électronique), B (biomatériau), C (cellule énergétique) : 4 objets ajoutés à l’inventaire physique v29 (`V29_DATA.items`, `state.player29.items`, poids et volume natifs), installés avant le chargement v37.
- **Sources** : démontage annoncé d’un objet v29 non narratif = moitié de son rendement natif, arrondie au supérieur, en composants de sa catégorie (mécanique/métal/blindage/arme/maritime/industriel → M ; neural/optique/cyber/corporatif → E ; médical/textile/science/survie → B ; énergie → C). Objets de valeur, mémoriels et de données exclus. Réparer une machine du bestiaire rend 1 composant par machine et par jour de jeu. Le démontage natif v29 reste disponible.
- **Installations** (établis natifs `v29BenchForZone`) : Atelier = établi polyvalent des planques, industriel, armurerie ; Laboratoire = données, chimie, neurotech, polyvalent ; Soins = médical, polyvalent, et sur Marseille réelle les cellules de la Clinique des Craies (V52-MC-E06-N05) et de la Clinique Belvédère (V52-MC-W02-N05) ; Drones = Atelier NULL des configurations, Bourse de données VÉNUS ; Garage = zones `garage` v45 hors conduite (établi ajouté près du terminal de flotte) ; Armurerie = Armurerie de la Darse, polyvalent.
- **Recettes** : coûts de la bible inchangés. Produits = identifiants existants : R01 Patch de blindage, R04 Cellule neurale, R06 Gel somatique, R08 Capsule de brume, R16 Tampon mnésique (consommables v28 F1–F4, plafonds natifs) ; R03/R13 Filtre salin, R05 Lentille optronique, R07 Gel biocompatible, R10 Cellule lithium-sel, R12 Joint de pression, R14 Plaque céramique, R21 Tissu intelligent (objets v29) ; R09 Relais, R15 Protection électrique EQ031, R17 Gabian Œil (équipement de l’arsenal), R11 Optiques de rue, R24 Harnais de récupération (équipement v27), R22 Nœud Craie (puce), R23 Refroidissement Forge (module) — uniques, jamais refabriqués ; R02 remet l’usure v30 de l’arme en main à 100 % ; R18/R19/R20 moteur, carrosserie, liseré lumineux du véhicule actif de la flotte v45.
- **Règles** : aperçu (produit, coût, durée, installation, refus) puis confirmation ; composants réservés au lancement ; durée 10 s + 3 s par unité au-delà de la première (13–22 s) en temps de jeu, sur place ; hors mission (refus en conduite, alerte de police, hostile à moins de 35 m, run v45, récupération) ; annulation par le joueur, en quittant la zone ou à l’engagement = composants rendus d’un bloc. Une sauvegarde prise pendant une fabrication est rechargée sans duplication : le travail hors de son installation est annulé et les composants rendus une seule fois.
- Accès : menu Pause › Atelier, bouton de l’établi natif (I › établi), établi de garage. Codex › Atelier.

### Bestiaire

- 20 fiches au Codex (image, nature, habitat, comportement, contre-jeu, stats de la bible, rencontre en jeu ou raison de la fiche seule, drapeau « observé »).
- **11 rencontres en monde**, entrées natives `zone.robots` (silhouette de robot de maintenance, déplacement natif) ou `zone.animals` (goéland, rat) : Gabian vigie (Vieux-Port Nord), Crabe de Darse (Vieux-Port Centre), Veilleur Halo (Euroméditerranée), Suture (Clinique des Craies), Goéland augmenté (Rive-Neuve), Rat de câble (Canebière) ; dans le cyberespace : Mule Forge et Atlas (Forge), Araignée Craie et Balise errante (Calanques), Fanal (Notre-Dame Relais), plus Gabian, Crabe, Goéland (Vieux-Port) et Veilleur (Corniche).
- Jamais hostiles : une machine touchée fuit et demande assistance (alerte de police +3, une fois par jour) ; la faune s’enfuit. Actions : Scanner (Gabian Œil porté, sinon 4 énergie du cyberdeck v42), Réparer (1 M, si en panne ou endommagée), Arrêt sécurisé 60 s (8 énergie, puis comportement de secours), Observer/Effaroucher pour la faune ; aucun butin animal. Une machine sur trois est en panne chaque jour (cycle de maintenance) ; une entité neutralisée ne réapparaît pas avant le jour suivant.
- Rencontres ajoutées par `v79_world` (§20) : Cerbère et Sentinelle (gardes défensifs en ville), Raie, Anguille, Méduse, Poulpe (formes simples dans les plans d’eau du Vieux-Port, scannables depuis le quai ; défense territoriale non simulée). Fiches seules : Moule (colonie immobile sans modèle), Mistral éclaireur (Garlaban hors carte), Gardien de coque (La Ciotat hors carte).
- État : `state.flags.workshop79` (travail en cours, compteurs, observés, récompenses datées, bornés). API de test : `window.__SOMA_WORKSHOP79__`.

## 16. Combat : silhouettes, types de dégâts, non létal, prix, difficulté (v0.79)

Extension `game/tools/v79_combat.py` (`game/src/v79/combat-runtime.js`). Décisions 1, 2, 3, 4 et 22 du 19 décembre 2026 (`docs/specs/v79-ville-affichee/decisions-30-questions.md`). Valeurs = hypothèses de jeu. État : `state.flags.combat79` (compteurs, réputation datée par district, borné) et `state.settings.difficulty` ; aucun domaine de sauvegarde, aucune clé de stockage. API de test : `window.__SOMA_COMBAT79__`. Test navigateur scripté : `game/tests/v79/browser_combat.cjs` (Chromium, SwiftShader), pas une partie humaine.

### Une silhouette par arme (décision 1)

- Les 21 armes `bx-*` ont chacune une silhouette en vue subjective, faite de 4 à 11 primitives natives (`obox`, `cylAxis`) : barillet du Silex, bobines de l’Orage, réservoir du Sodium, disque de la Forge Découpe, canons jumelés et tambour de la Darse, ailettes du Mistral L, fourche du Veilleur, lunette et bipied de l’If Longue Vue…
- Même ancrage, mêmes axes et même recul que le modèle natif verrouillé à la caméra (v42) ; enveloppe contrôlée par test (bouche à 0,25 m au plus de l’ancrage). Les 14 armes natives gardent le dessin natif. Les mods d’arme ne sont pas dessinés (comme sur le modèle natif courant). Pas de sprite à huit directions.

### Types de dégâts (décision 2)

- Quatre types : balistique, thermique, électrique, EMP. Balistique par défaut (projectiles, lames). Électrique : CRAIE-ARC, NUL-1 PACIFICATEUR, Vigile. EMP : CHŒUR-88, Orage, Veilleur. Thermique : MÔLE-9 BRASIER, Sodium, Mistral L, Forge Découpe.
- **Dégâts infligés** (multiplicateur borné 0,8–1,35, appliqué quand la résolution native du tir `v34ResolveHit` rend la cible, avant la lecture des dégâts ; la valeur de l’arme est restituée après le tir) :

| Cible | Balistique | Thermique | Électrique | EMP |
| --- | ---: | ---: | ---: | ---: |
| Machine (drone, tourelle, sentinelle, caméra — `__SOMA_V42__.isMachine`) | 1 | 1 | 1,2 | 1,35 |
| Blindée (blindage ≥ 25 %) | 1 | 1,2 | 1 | 0,8 |
| Organique | 1 | 1,1 | 1 | 0,8 |
| Boss | 1 | 1 | 1 | 1 |

  Le balistique vaut toujours 1 : les armes d’origine à projectiles sont inchangées. Écart assumé : CHŒUR-88 (EMP) perd 20 % contre les cibles organiques et gagne 35 % contre les machines.
- **Dégâts reçus** : type d’après la source réelle du coup (crochet officiel `__SOMA_V32_COMBAT_HOOKS__.damage`, `v26DamagePlayer`, `policeStunPlayer`) — mouche de combat et drone de police : électrique ; tisseur de trace, boss à impulsion ou essaim : EMP ; boss à faisceau : thermique ; le reste : balistique. Le facteur multiplie `v27Stats().damageTakenMult`, que le natif borne déjà entre 0,35 et 1,75.
- **Protections** (réduction par type, plafond commun −30 % toutes pièces portées confondues) : gilet souple balistique −8 % ; plaque thoracique balistique −15 % ; armure lourde balistique −18 %, thermique −5 % ; protection thermique thermique −25 % ; protection électrique électrique −25 %, EMP −12 % ; harnais amphibie électrique −10 % ; torses natifs : Maille portuaire balistique −6 %, Peau composite Craie thermique −8 %, Veste blindée NULL balistique −10 %. Les effets natifs des protections (blindage, dégâts reçus, mobilité) et la règle « une seule protection spécialisée » restent ceux de l’arsenal.
- Affichage : « Type de dégâts : … » sur chaque arme de l’armurerie et de l’arsenal, « Résistance : … » sur les protections, Codex › Combat.

### Armes non létales (décision 3)

- Armes de `kind` natif « non-létal » (NUL-1 PACIFICATEUR, Vigile, Ancre) et toute arme portant le convertisseur pacificateur. Le Veilleur (12 dégâts, « disruption ») est une arme EMP de `kind` impulsion dans la conversion de l’arsenal : il n’est pas non létal dans cette édition.
- Le natif distinguait déjà le tir non létal (cible non rendue hostile, alerte 8 au lieu de 18 sur une unité de sécurité, « capturé » pour un boss). Ajouts : la cible abattue est marquée **neutralisée** (compteur `neutralised` / `killed`) ; l’alerte de police déclenchée par un tir non létal est **divisée par deux** (`raisePoliceHeat` pendant le tir) ; la première neutralisation du jour de jeu dans un district lui apporte **+1 de réputation** par `__SOMA_FACTIONS79__.adjust` (une fois par district et par jour ; la rivalité SÔMA/NULL s’applique comme pour toute réputation). En zone rouge, le natif transforme toute alerte en alarme : pas de différence d’alerte.
- Un tir létal ne change pas : aucune pénalité ajoutée.

### Prix ajustés aux revenus (décision 4)

Revenus relevés dans le code : 240 CR au départ (`defaultState`) ; contrats de quartier 120 et 145 CR (16 contrats) ; opérations de la bible 190 à 270 CR, médiane 235 (moitié en échec partiel) ; caches de voirie 55 CR ; missions de l’acte II à partir de 260–285 CR ; finale 1 350 CR. Armes natives : 110 à 760 CR. Étalon : une opération médiane = 235 CR. Règle : une arme de poing coûte moins d’une opération, une arme principale deux à trois, la plus chère un peu plus de trois (720 CR), alignée sur l’arme native de même rôle. Le prix de la bible reste dans `biblePrice` et au Codex (« prix bible », pages Arsenal, Garde-robe et Combat).

| Arme | Prix bible | Prix en jeu |
| --- | ---: | ---: |
| GABIAN-9 (`bx-gabian-9`) | 180 | 90 |
| CRAIE P7 (`bx-craie-p7`) | 240 | 160 |
| SILEX (`bx-silex`) | 480 | 340 |
| MISTRAL K (`bx-mistral-k`) | 420 | 260 |
| VELOURS COMPACT (`bx-velours-compact`) | 520 | 280 |
| EUROMED F4 (`bx-euromed-f4`) | 700 | 420 |
| PHOCÉE LIBRE F2 (`bx-phocee-libre-f2`) | 560 | 380 |
| FORGE 12 (`bx-forge-12`) | 450 | 430 |
| CALANQUE C8 (`bx-calanque-c8`) | 620 | 400 |
| IF LONGUE VUE (`bx-if-longue-vue`) | 1100 | 620 |
| MÔLE SUPPORT (`bx-mole-support`) | 950 | 720 |
| ORAGE (`bx-orage`) | 800 | 480 |
| SODIUM (`bx-sodium`) | 1050 | 680 |
| FIL DE CRAIE (`bx-fil-de-craie`) | 380 | 100 |
| VIGILE (`bx-vigile`) | 150 | 90 |
| ANCRE (`bx-ancre`) | 350 | 180 |
| FORGE DÉCOUPE (`bx-forge-decoupe`) | 300 | 130 |
| CORNICHE S (`bx-corniche-s`) | 900 | 520 |
| DARSE (`bx-darse`) | 720 | 500 |
| MISTRAL L (`bx-mistral-l`) | 840 | 600 |
| VEILLEUR (`bx-veilleur`) | 210 | 150 |
| **Total** | **11920** | **7530** |

| Appareil de soutien | Prix bible | Prix en jeu |
| --- | ---: | ---: |
| Gabian Œil (drone d’observation) (`bx-gabian-oeil`) | 600 | 260 |
| Silence (brouilleur réseau) (`bx-silence`) | 420 | 380 |
| Relais (drone de réparation) (`bx-relais`) | 750 | 520 |
| **Total** | **1770** | **1160** |

| Protection | Prix bible | Prix en jeu |
| --- | ---: | ---: |
| Gilet souple (Forge Phocéenne) (`bx-eq027`) | 220 | 180 |
| Plaque thoracique (Forge Phocéenne) (`bx-eq028`) | 340 | 300 |
| Armure lourde (Euromed Défense) (`bx-eq029`) | 480 | 520 |
| Protection thermique (Sodium Énergie) (`bx-eq030`) | 300 | 260 |
| Protection électrique (Sodium Énergie) (`bx-eq031`) | 300 | 260 |
| Harnais amphibie (Nautile Systems) (`bx-eq032`) | 260 | 220 |
| **Total** | **1900** | **1740** |

L’armure lourde monte (480 → 520) : avec 34 de blindage, −4 % de dégâts reçus et −18 % balistique, elle se situe entre la Peau composite Craie (430) et la Veste blindée NULL (560).

Tenues (34 pièces hors protections) : 60 % du prix de la bible, 80 % pour les pièces à effet (licence ou contexte), arrondi à 5 CR, plancher 10 CR.

| Tenue | Prix bible | Prix en jeu |
| --- | ---: | ---: |
| Veste docker (`EQ001`) | 70 | 55 |
| Blouson Mistral (`EQ002`) | 95 | 55 |
| Gilet Forge (`EQ003`) | 80 | 65 |
| Chemise Corniche (`EQ004`) | 120 | 95 |
| Manteau Velours (`EQ005`) | 140 | 85 |
| Combinaison Craie (`EQ006`) | 130 | 105 |
| Poncho marin (`EQ007`) | 60 | 50 |
| Veste de réfugié (`EQ008`) | 30 | 20 |
| Pantalon cargo (`EQ009`) | 55 | 35 |
| Jean renforcé (`EQ010`) | 65 | 40 |
| Pantalon clinique (`EQ011`) | 60 | 50 |
| Pantalon habillé (`EQ012`) | 110 | 90 |
| Cuissard technique (`EQ013`) | 90 | 55 |
| Combinaison étanche (`EQ014`) | 160 | 130 |
| Casquette portuaire (`EQ015`) | 30 | 20 |
| Capuche (`EQ016`) | 35 | 20 |
| Casque moto (`EQ017`) | 90 | 55 |
| Visière industrielle (`EQ018`) | 85 | 50 |
| Masque filtrant (`EQ019`) | 70 | 55 |
| Casque Euromed (`EQ020`) | 160 | 130 |
| Bottes de quai (`EQ021`) | 60 | 35 |
| Chaussures urbaines (`EQ022`) | 55 | 35 |
| Bottes isolantes (`EQ023`) | 110 | 90 |
| Chaussures de gala (`EQ024`) | 150 | 120 |
| Palmes (`EQ025`) | 45 | 35 |
| Chaussures médicales (`EQ026`) | 65 | 50 |
| Badge de licence (`EQ033`) | 140 | 110 |
| Écharpe (`EQ034`) | 25 | 15 |
| Lunettes (`EQ035`) | 40 | 25 |
| Bracelet réseau (`EQ036`) | 90 | 55 |
| Sacoche (`EQ037`) | 45 | 25 |
| Ceinture outil (`EQ038`) | 60 | 50 |
| Pendentif relais (`EQ039`) | 75 | 45 |
| Écusson faction (`EQ040`) | 20 | 10 |
| **Total** | **2715** | **1960** |

### Difficulté (décision 22)

| Niveau | Dégâts reçus | Portée de détection (vue et ouïe des adversaires) | Dette contractée |
| --- | ---: | ---: | ---: |
| Récit | −30 % | −15 % | −25 % |
| Standard | 0 | 0 | 0 |
| Revenant | +30 % | +15 % | +25 % |

- Options › Difficulté (accessible depuis le menu Pause), modifiable à tout moment, enregistrée dans `state.settings.difficulty` (même propriétaire que l’accessibilité) ; clé absente = Standard, facteurs neutres.
- Crochets : `v27Stats().damageTakenMult` et `.debtGain` (dette des soins, arrestations et effets) ; copie dérivée de `__SOMA_V32__.archetypes` lue par la perception v70 (Standard = l’objet natif) ; impulsion de police mise à l’échelle.
- Limite : la vitesse de la jauge de détection est une constante du noyau d’infiltration v70 (gelé) ; le niveau règle la distance à laquelle on est vu et entendu, pas la vitesse de la jauge. Les récompenses et les fins ne dépendent pas du niveau.

## 17. Garage et transports (v0.79)

Extension `game/tools/v79_garage.py` (`game/src/v79/garage-runtime.js`). Décisions 5 à 8 des trente questions (`docs/specs/v79-ville-affichee/decisions-30-questions.md`). Source des 18 véhicules : `BIBLE_VEHICLES` de l’arsenal (bible partagée, lot 02). Valeurs de la bible = hypothèses de jeu ; aucun nouveau modèle 3D, aucune physique nouvelle. Test navigateur scripté : `game/tests/v79/browser_garage.cjs` (Chromium, SwiftShader), pas une partie humaine.

### Achat (décision 5)

- **Constat** : Marseille réelle n’a aucune zone de garage native (les 168 cellules sont de type `geo`) ; les neuf dépôts natifs (`zone.type==='garage'`, terminal de flotte v45) n’existent que dans le cyberespace. La conduite fonctionne dans les cellules réelles (voirie OSM, coutures franchies en véhicule).
- **Garages-concessions Azur** (fiction) : un par cellule au plus, placé là où l’extrait OpenStreetMap relève un commerce automobile (`shop=car_repair`, `car`, `car_parts`, `motorcycle`, `motorcycle_repair`, `amenity=car_rental`) — 30 emplacements dans les 168 cellules installées. Le nom du commerce réel n’est pas repris ; le dialogue cite l’identifiant OSM et précise que le service est une fiction. Les dépôts du cyberespace proposent la même concession devant le terminal de flotte natif, qui reste accessible.
- **Catalogue** : 14 modèles vendus — les modèles pilotables et tarifés. Hors vente : Taxi Azur et Tram Phocéen (services), Nautile et Gabian Cargo (non pilotables dans cette édition). Prix de la bible (600 à 12 000 CR), ajusté par le palier de réputation du district (`__SOMA_FACTIONS79__.priceShift`, refus de service en dessous de Méfiant).
- **Règles** : un exemplaire par modèle ; crédits débités une seule fois ; refus sans débit hors garage, en conduite, sans crédits. Le véhicule acheté est un véhicule natif pilotable du type correspondant (`createVehicle`, physique native), enregistré dans la flotte v45 (`registerVehicle` : usure, révision, peinture, améliorations) et garé sur la voie libre la plus proche. Bateaux (Darse S1, If Patrol, Calanque Sauvetage) et navette Euromed Halo : s’il n’y a ni plan d’eau navigable ni aire d’atterrissage sur place, ils attendent « au dépôt » jusqu’à un appel depuis un lieu desservi.

### Appel (décision 6)

- Menu Pause › **Garage et transports** › Appeler. Délai : 8 s dans la même zone, sinon 15 s + 3 s par cellule (45 s au plus) ; compte à rebours au HUD ; annulable.
- Refus : en combat (hostile à moins de 25 m ou dégât reçu depuis moins de 6 s), sous alerte de police (niveau ≥ 1 ou poursuite v45), en conduisant, depuis un lieu sans voie carrossable (intérieurs), batterie vide, véhicule déjà à côté. À l’arrivée les conditions sont revérifiées : le véhicule attend (60 s au plus) plutôt que d’apparaître dans un combat.
- Arrivée sur une place libre de la voirie (ou d’un plan d’eau / d’une aire selon le type), à 6–160 m du joueur (la distance est annoncée) ; l’exemplaire quitte la cellule où il était garé.

### Autonomie (décision 7)

- Batterie en %, autonomie = minutes de la bible (25 à 70 min), consommée uniquement quand le véhicule roule. Jauge au HUD en conduite ; alerte à 15 %.
- À 0 % : le véhicule s’immobilise ; **pendant une mission, un contrat ou une opération** (contrat v20 actif, opération/appel/run v45), il passe en **mode dégradé** (25 % de la vitesse maximale) au lieu de s’arrêter.
- Recharge payante au garage-concession pour les véhicules garés dans la zone (1,2 CR par minute d’autonomie manquante, 5 CR minimum, palier de réputation) ; **dépannage** à distance depuis le menu Pause, trois fois plus cher, refusé en combat et sous alerte.

### Tram Phocéen et Taxi Azur (décision 8)

- **Tram Phocéen** : arrêts sur les quais réels du tramway relevés par l’extrait OSM (`public_transport=platform`, `tram=yes`, nommés) — 17 arrêts dans les cellules installées (Belsunce Alcazar, Cours Saint-Louis, Noailles, Castellane…), chacun dans la cellule qui contient son quai. Ticket 12 CR, arrivée sur le quai de destination. Le service et son tarif sont une fiction ; le dialogue cite l’identifiant OSM du quai.
- **Taxi Azur** : appel depuis le menu Pause ; 25 CR + 8 CR par cellule de distance ; arrivée au point d’entrée de la cellule.
- Trajets immédiats par `__SOMA_V54__.enter`, **uniquement vers des cellules déjà visitées** (compteur `visits` de l’Atlas v52), débités une seule fois après l’arrivée. Refus : combat, alerte de police, conduite, étape de mission qu’on ne peut pas quitter (run v45, appel accepté), hors Marseille réelle, crédits insuffisants.

### État, API, limites

- État : `state.flags.garage79` (modèles possédés : batterie, zone et place de stationnement, VIN v45 ; compteurs de trajets), normalisé et borné. La fiche v45 du véhicule est marquée `garage79` ; une fiche marquée mais non possédée dans la continuité chargée (nouvelle partie) est retirée de la flotte. Appel en cours, compte à rebours et jauge sont éphémères.
- API : `window.__SOMA_GARAGE79__` (`buy`, `recharge`, `rescue`, `summon`, `taxi`, `tram`, `stops`, `garages`, `registerCritical`, `registerMission`, `registerBlocker` pour les autres extensions).
- Limites : pas de repère 3D du garage ni de l’arrêt (invite « E » et bouton « Tracer » du menu Pause seulement) ; le tram ne circule pas physiquement ; places et intégrité de la bible restent des informations ; bateaux et navette non vérifiés en navigateur ; les services natifs du terminal de flotte (révision, peinture, améliorations) ne sont offerts que dans les dépôts du cyberespace.

## 18. Liens avec les personnages (v0.79)

Source : `docs/specs/v79-ville-affichee/decisions-30-questions.md` (9, 10, 11, 29) et bible partagée
`CHARACTERS_BIBLE.md` (lot 03) ; personnages et alliés de contact : §14. Fiction **proposée**, non canonique avant validation. Runtime :
`game/src/v79/bonds-runtime.js` ; textes des scènes : `game/src/v79/bonds-scenes.js` ; outil
`game/tools/v79_bonds.py` (après `tools.v79_people`). État : un seul enregistrement borné
`state.flags.bonds79` (`companion`, `stay`, et par personnage `f` scènes d'amitié vues, `fDay`, `rom`,
`r`, `rDay`, `threats`, `warned`, `gone`, `goneDay`, `gift`). `people79` garde son schéma. Test navigateur scripté :
`game/tests/v79/browser_bonds.cjs` (Chromium, SwiftShader), pas une partie humaine.

**Compagnon (décision 9).** Un seul à la fois, parmi les six alliés qui ont accepté la proposition de
people79 (Rachid, Lina, Mina, Karim, Samir, Nadia). On le lui demande dans son dialogue (« Viens avec
moi ») ; on le congédie ou on lui dit d'attendre dans le dialogue du compagnon lui-même. C'est un
acteur natif `zone.actors` ancré, déplacé à chaque trame avec le test de collision natif (`blockedIn`),
comme les abris de people79 : il suit à 2,6 m, contourne les obstacles, rejoint le joueur s'il est à
plus de 34 m ou bloqué 2,5 s, attend quand le joueur conduit, parle ou ouvre un menu, ne suit pas hors
des cellules réelles (cyberespace, intérieurs). Il ne combat jamais ; à un coup de feu à moins de 45 m
il gagne l'entrée de bâtiment réelle la plus proche (ou s'éloigne de 12 m) pendant 8 s. Il n'a ni
points de vie ni statut de cible. Son acteur « à domicile » est masqué pendant qu'il vous suit ; son
service reste disponible dans son dialogue. Si la peur atteint 30, il cesse de vous accompagner.

Bonus passifs réels (cellule réelle, compagnon engagé ; ×1,5 à la loyauté scellée) :

| Rôle | Personnage | Effet | Propriétaire natif |
| --- | --- | --- | --- |
| maintenance | Rachid Sorel | blindage maximal +20 | `v27Stats().maxArmor` |
| pilotage | Lina Azur | vitesse maximale du véhicule conduit +10 % (guidage radio) | fiche `vehicleSpec(v).maxSpeed` lue par v45 |
| reconnaissance | Mina Sable | bruit de vos tirs −20 % | `v27Stats().noiseMult` |
| soins | Karim Veyre | intégrité +0,5/s, 8 s après le dernier tir, plafonnée | `state.health`, plafond `v27Stats().maxHealth` |
| réseau | Samir Estève | énergie du cyberdeck +0,4/s, trace −10 % | cyberdeck v42, `v27Stats().traceMult` |
| médiation | Nadia Belvédère | remise de 8 % chez les vendeurs | `v27Stats().discount` → `v27Price` |

L'escouade historique v26 (Nara, Idris, Salomé) n'est pas modifiée.

**Arcs d'amitié et de loyauté (décision 10).** Cinq scènes par personnage (100 au total), écrites dans
sa voix et cohérentes avec son métier, sa motivation et sa limite. Conditions lues dans people79 :
scène 1 confiance ≥ 5 ; scène 2 mission personnelle réussie et confiance ≥ 15 ; scène 3 confiance ≥ 22
et un autre jour de jeu ; scène 4 confiance ≥ 28, respect ≥ 10, un autre jour ; scène 5 confiance ≥ 34,
un autre jour. Toujours : personnage présent, peur < 30. Paliers : contact (0), amitié (1–3), loyauté
(4), loyauté scellée (5). Chaque scène donne une fois confiance +4/+4/+5/+5/+8 et respect
+2/+2/+2/+3/+4 (écrits par le normaliseur de people79 ; la remise de 20 % de people79 à confiance ≥ 50
en découle). Loyauté scellée : bonus de compagnon ×1,5 pour les six alliés ; réputation de la faction
d'affiliation +1 une fois pour les personnages affiliés ; rien d'autre pour les indépendants.

**Romance optionnelle (décisions 10 et 29).** Les vingt personnages sont adultes (27 à 62 ans), le
protagoniste aussi. Option « Contenu adulte » dans Options, **désactivée par défaut**, stockée dans
`state.settings.adultContent` (propriétaire natif des réglages, comme l'accessibilité de la bible) ;
l'option native « contenu mature réduit » la neutralise. Option désactivée : aucune route n'est
proposée ni mentionnée (dialogues, Codex). Option active : après la scène d'amitié 3, mission réussie,
confiance ≥ 30, peur < 10 et limite jamais franchie, le personnage dit lui-même ce qu'il ressent
(« aveu ») et le joueur répond oui, non ou plus tard. Quatre étapes, une par jour de jeu : aveu,
rendez-vous, nuit (après la scène d'amitié 4), matin. Chaque étape est un choix explicite ; la nuit est
une question du personnage à laquelle le joueur répond (oui / pas ce soir / retirer son accord). Un
refus ou un retrait d'accord ne change ni confiance, ni respect, ni palier d'amitié ; les deux peuvent
se choisir de nouveau plus tard. Franchir la limite du personnage (ou peur ≥ 30) ferme la route pour de
bon — c'est alors le personnage qui retire son accord. Texte seulement, aucune image. Si l'option est
désactivée alors qu'une route est ouverte, la route continue et la nuit s'arrête sur une scène tendre,
sans le passage intime.

**Départ définitif (décision 11).** Limite franchie deux fois (« trahison ») ou trois menaces en
dialogue (avertissement à la deuxième) : le personnage quitte Marseille pour de bon. Annonce, dialogue
de départ avec sa lettre, acteur retiré, service et arc fermés, romance close, compagnon congédié,
médiations par ce personnage indisponibles ; le Codex « Liens » l'affiche avec le jour et la raison.
Personne ne meurt : ces acteurs n'ont pas de points de vie, un coup de feu proche les fait seulement
partir pour la journée (people79) et ne compte pas comme menace.

**Codex.** Page « Liens » (palier, scènes vues, prochaine condition sans dévoiler la scène, compagnon
et table des bonus, départs avec lettre ; romance seulement si l'option est active) et section de canon.

**Volumes (comptés par `sceneStats()`).** Par personnage : 5 scènes d'amitié + 4 étapes de romance
(9 scènes, 180 au total), 1 176 à 1 443 mots ; 26 031 mots en tout (amitié 493–618 mots, romance hors
nuit 309–391, passage intime 161–206, variante tendre 39–59, réponses courtes et lettre 151–184).

**Non construit.** Voix, illustrations des scènes, cadeaux, jalousie entre personnages, vie commune,
compagnon en combat ou en véhicule. Les scènes ont une traduction anglaise (§21).

## 19. Intérieurs, entrées d’histoire, prise en main, soutien KŌSA (v0.79)

Décisions 18, 20, 23 et 26 du 19 décembre 2026 (`docs/specs/v79-ville-affichee/decisions-30-questions.md`). Extension `game/tools/v79_places.py` (`game/src/v79/places-runtime.js`), plus un ajout à `game/src/v79/act4-runtime.js` (décision 18). État : un seul enregistrement `state.flags.places79` normalisé et borné (`inside`, `dive`, `visits`, `bar.day`, `guide`, `seen`) ; aucun domaine de sauvegarde, aucune clé de stockage. API de test : `window.__SOMA_PLACES79__`. Observations : tests unitaires et test navigateur automatisé `game/tests/v79/browser_places.cjs` (Chromium, SwiftShader, profils neufs, caméra placée par script près des points puis touche E réelle), pas une partie humaine.

### Sept intérieurs fictifs (décision 20, lot 15)

Chaque intérieur est une **vraie zone native** (`WORLD.zones`, construite par `buildZone`, parcourue à pied, collisions natives), rattachée à une cellule réelle par le contrat natif des intérieurs v51 (`v51Interior`, `v51ParentCellId`). On y entre par une porte de la cellule réelle (invite « Entrer — … (intérieur fictif) », touche E, dialogue qui cite la source de la porte) et on en sort par le point « Sortir vers la rue », qui ramène **à l’endroit exact** où l’on se tenait (position et cap mémorisés dans `places79.inside`). **Aucun intérieur ne décrit l’intérieur du bâtiment réel** : le sous-titre de zone, l’invite, le dialogue de porte et le Codex le disent.

| Intérieur | Cellule | Porte | Horaires | Services réellement branchés |
|---|---|---|---|---|
| Clinique des Craies — salle de soins | V52-MC-E06-N05 | lieu du canon `clinique-craies` (landmarks79) | permanent | soins complets 45 CR (santé native, refus si déjà au maximum ou sans crédits) ; table de diagnostic = installation « soins » de l’atelier v79 |
| Le Zinc du Lacydon (bar sans alcool) | V52-MC-33 | façade d’une empreinte réelle de la cellule | 11 h – 02 h | un verre 8 CR, tension −6, une fois par jour de jeu ; tableau des rumeurs : 2 rumeurs par jour tirées des opérations O01–O24 non commencées et des personnages P01–P20 non rencontrés, avec tracé d’itinéraire natif (v45) |
| Atelier libre des carrosseries | V52-MC-E00-N05 | façade d’une empreinte réelle de la cellule | 7 h – 21 h | établi « armurerie » → panneau de l’atelier v79 (fabrication, démontage) |
| Chambre refuge du Revenant | V52-MC-14 | lieu du canon `station-zero` | permanent | zone de type planque native (`v28-hideout`) : **repos** natif (lit `v28Bed` : heure avancée à la phase suivante, santé, blindage, tension, énergie), **coffre** = réserve native de planque (`state.player28.stash`, fabricateur v28), établi polyvalent natif ; **garde-robe** = garde-robe d’arsenal79 ; terminal des dossiers des actes ; étagère des souvenirs (lieux visités, actes clos) |
| Salle des Bornes du Quai | V52-MC-42 | façade d’une empreinte réelle de la cellule | 10 h – 24 h | 28 bornes d’arcade79 sur 28 meubles (`open(id)`, lot 16), sans mise ni gain ; six clients à qui parler, personnages proposés, non canoniques |
| Permanence de la Chambre Civique | V52-MC-W01-S03 | lieu du canon `chambre-recours` | 8 h – 19 h | règlement d’une échéance (40 CR → dette −4, propriétaire natif `state.debt`) ; terminal des dossiers des actes |
| Circuit 16 — étage capture | V52-MC-E02-S03 | enseigne `hikari-circuit-16` du Passage Hikari | 10 h – 24 h | 23 points de jeu : toutes les machines à lots PR01–PR11 et les cinq machines GC01–GC05 (ajout hors catalogue de la bible) ; comptoir des lots gagnés. Jetons gratuits, lots cosmétiques |

- Loyer, bail et propriété de la chambre (URBAN_SIMULATION_SPEC § Habitation) ne sont **pas** simulés : la chambre est prêtée par la Cellule NULL. Un seul logement.
- Un PNJ nommé par lieu (hors chambre) ouvre les mêmes services par « Parler ».
- Hors horaires, la porte répond « fermé à cette heure » et ne propose que « Rester dehors ».
- Sauvegarde faite à l’intérieur : au rechargement on reprend dans l’intérieur, ou, si la zone restaurée est la rue, le joueur est replacé à la porte et `inside` est effacé.
- Portes sans lieu du canon : le point est posé sur un emplacement libre devant la façade (milieu du plus long côté) d’une empreinte de bâtiment réelle de la cellule, source OSM affichée ; les entrées d’immeuble natives v51 et leurs coques procédurales restent en place. La position ne dépend pas des entrées natives (elles ne sont pas reconstruites après un rechargement).
- Le constructeur natif des coques v51 intercepte toute zone `v51Interior` : le runtime construit donc lui-même sa zone avant d’y entrer (sans surenchère sur la chaîne `buildZone`) et reconstruit une zone qui aurait été montée en coque native.
- Effets de bord connus : le contrat de zone v51 est partagé avec les coques natives ; sur profil neuf le test a relevé « Acte V 1/8, Acte VI 1/10 » après des visites d’intérieurs, sans que le runtime écrive dans ces propriétaires (à confirmer côté v51/v52). Modifications minimales de runtimes partagés : `workshop-runtime.js` lit `zone.w79Bench` hors cellule réelle ; `arcade-runtime.js` et `cyberspace-runtime.js` considèrent un intérieur rattaché à une cellule `V52-` comme Marseille réelle (pas de pastille « cyberespace », pas de retour forcé).

### Points d’entrée de l’histoire (décision 26)

Chaque acte a un point d’entrée dans une cellule réelle, sur un lieu du canon (landmarks79) : Acte I Station Zéro (V52-MC-14), Acte II Refuge des Noms (V52-MC-E04-N05), Acte III Halle de la Criée Haute (V52-MC-W03-S03), Acte IV Cadastre des corps (V52-MC-W03-N06), Acte V Noyau VÉNUS (V52-MC-W01-N06), Acte VI Docks de Velours (V52-MC-W03-N04). Le point (touche E) explique l’étape, donne l’avancement lu chez le propriétaire de l’acte (campagne v25 pour I–II, opérations v45 pour III–IV, relevés v51/v52 pour V–VI) et dit ce qui verrouille l’acte.

- Actes I à IV : la séquence n’existe que dans le cyberespace. « Plonger vers … » y conduit (bureau de campagne ou centre des opérations de Station Zéro) ; la position est gardée dans `places79.dive` et **rendue au retour** dans la cellule d’entrée (menu pause › « Revenir à Marseille réelle »).
- Actes V et VI : la séquence se joue dans Marseille réelle ; le point ouvre son registre natif.
- Le point d’entrée de l’acte courant est l’**objectif suivi** (`#trackedObjective`), sauf si un contrat ou un incident natif l’occupe déjà.
- L’histoire, ses étapes et ses cinq fins ne sont pas réécrites ; le point d’entrée n’écrit rien dans l’état de l’histoire.

### Prise en main (décision 23)

Sur une **nouvelle continuité** (aucune trace d’activité dans l’état), six objectifs courts s’affichent dans l’objectif suivi natif, chacun validé par l’action réelle : marcher 25 m ; acheter à un comptoir (crédits réellement débités pendant un dialogue de comptoir) ; ouvrir le cyberdeck (touche V) ; pirater une première publicité (compteur de netrun79) ; parler à un premier personnage de la bible (stade de people79) ; ouvrir le Codex. « Passer la prise en main » est dans le menu pause à tout moment ; terminée ou passée, elle n’est plus jamais proposée (`places79.guide.status`). Aucune récompense.

### Soutien KŌSA à l’Acte IV (décision 18)

À l’étape 3 de « Le bail du réel », si le rapport de district KŌSA (factions79) vaut au moins +2, un quatrième choix apparaît : « Soutien KŌSA · pirater avec le relais du Passage Hikari » — même approche « piratage », 15 de charge au lieu de 35 et 3 s au lieu de 5 (mécanique native de canalisation du cyberdeck). Le soutien est revérifié à la validation. S’il a servi, le bilan de l’acte ajoute une ligne d’épilogue. Les trois approches historiques et les cinq fins sont inchangées. Sans ce rapport, rien n’apparaît.

### Codex

Page « Intérieurs » : les six lieux (cellule, horaires, services, nombre de visites), les six points d’entrée avec leur avancement, l’état de la prise en main.

### Limites

- Décors d’intérieur faits de primitives natives (sol, panneaux, mobilier en boîtes) ; un PNJ fixe par lieu ; pas de foule intérieure.
- Les rumeurs pointent, elles ne débloquent rien.
- Publicités : dans l’édition de base, les panneaux des cellules réelles sont ceux du district « station » (aucune contre-pub) ; les premiers panneaux piratables de Marseille réelle sont au Passage Hikari (V52-MC-55 et voisines). L’objectif « pirater » indique le panneau piratable le plus proche de la cellule, ou renvoie au Passage Hikari. Pendant l’événement « Rupture réseau » (arsenal79), la contre-pub est refusée par son propriétaire.
- La détection « nouvelle continuité » est une heuristique sur l’état chargé ; une sauvegarde ancienne ne déclenche pas la prise en main.
- Si l’option « lieux réels » masque un lieu du canon, la porte se replie sur une entrée d’immeuble native de la cellule.

## 20. Monde vivant : balises, territoires, escouades, gardes (v0.79)

Extension `game/tools/v79_world.py` (`game/src/v79/world-runtime.js`). Décisions 12, 13, 14, 16, 17, 19 et 21 des trente questions (`docs/specs/v79-ville-affichee/decisions-30-questions.md`). Sources : `CORPORATE_OPERATIONS_BIBLE.md` (escouades, guerre économique), `BESTIARY_BIBLE.md`. Tout ce qui suit est une **proposition de jeu** posée sur la géographie réelle ; aucune collision, aucun volume, aucune donnée de source n’est ajouté ou modifié.

### Secteurs (base commune)

- Les 168 cellules réelles ne portent nativement que deux districts (`station`, `velours`). L’extension rattache chaque cellule au **secteur de la bible dont le lieu documenté est le plus proche** (lieux des opérations et repères de la bible, distance sur la grille des cellules). Les neuf secteurs des opérations ont chacun au moins une cellule. Ce découpage est une proposition, pas un relevé administratif ; les huit secteurs dont le territoire réel est hors carte (Aubagne, Cassis, La Ciotat, Garlaban, Estaque, If, Calanques, Corniche) sont représentés par les cellules de leurs lieux d’opération, en attendant leurs zones (décision 12).

### Balise d’objectif (décision 13)

- Colonne lumineuse de 70 m, sans collision, dessinée dans la passe des enseignes (un seul programme, un seul tampon GPU réutilisé, six balises au plus par cellule), visible jusqu’à 400 m, plus la distance au HUD (« Balise · … · N m »).
- Automatique pour : les points des opérations (étape suivie en premier ; briefings encore proposés en dernier), les preuves des missions personnelles, la quête du Passage Hikari et les points des événements de l’arsenal — lus par leurs API publiques, dans la cellule courante seulement. La balise disparaît avec son point (étape validée, opération acceptée, changement de cellule).
- API générique : `window.__SOMA_WORLD79__.beacon.set(id,{x,z,cell,color,label})`, `.clear(id)`, `.list()`.

### Bandeau de secteur (décision 14)

- À l’entrée dans un secteur (pas à chaque cellule), huit secondes : nom du secteur, faction dominante, les cinq indices des opérations (tension, confiance, contrôle, accès, disponibilité) et l’effet réel sur les prix des comptoirs. Jamais pendant l’écran-titre, la pause ou un menu.

### Influence des factions (décision 17)

- Par secteur, chaque faction a une influence 0–100. Sa cible dépend des indices des opérations (contrôle et confiance pour la faction d’ancrage, contrôle et tension pour SÔMA Concessions, contrôle bas et accès pour NULL, confiance et disponibilité pour Phocée Libre) et de la réputation du joueur (`state.reputation`, KŌSA comprise via `factions79`, bornée).
- Elle avance d’**au plus 8 points par pas** : un pas par jour de jeu (trois rattrapés au plus) et un pas par opération close (une seule fois chacune). La faction dominante ne change qu’avec 4 points d’avance (hystérésis).
- Effets réels : (1) les panneaux fictifs du secteur affichent les affiches et publicités de la faction dominante (`registerBasePool` / `registerCells` de l’extension panneaux ; les cellules déjà réservées, Passage Hikari par exemple, ne sont pas touchées) ; (2) quand une autre faction que celle d’ancrage domine, les comptoirs du secteur varient de ±3 % selon la réputation auprès d’elle (+1 % si neutre). Ce décalage **partage le plafond de ±10 %** des indices économiques : le produit des deux reste dans [0,90 ; 1,10].
- État : `state.flags.world79` (`inf`, `dom`, `day`, `closed` ≤ 40, `pass`, `svc`), normalisé et borné. Codex › **Territoires**.

### Escouades corporatistes (décision 16)

- Les six escouades de la bible patrouillent dans les cellules réelles. Un jour donné, une cellule reçoit une escouade avec une probabilité égale à l’indice de contrôle du secteur (aucune sous 20) ; deux unités, trois à partir de 65, parfois deux escouades ; six unités au plus. Amphibie seulement près de l’eau, intervention seulement en contrôle élevé.
- Ce sont des unités de sécurité natives (`zone.robots`, type `security`), **jamais des unités de police** : aucune n’apparaît tant que la police native est déployée (pas de double apparition), aucune n’arrête le joueur. Fiction affichée : unités autonomes, opérateurs à distance.
- Non hostiles par défaut. Hostiles si on les attaque (jusqu’à la fin du jour, ou amende de 40 CR) ou si le joueur est recherché (alerte ≥ 2). Leur tir suit la perception native v71 : un contact radio seul ne suffit pas.
- Une interaction réelle par rôle, une fois par jour de jeu : patrouille — contrôle de licence (règle de l’arsenal : chaleur −6 en règle, +3 sinon) ; médicale — soins +30 pour 25 CR ; réseau — diagnostic, charge du cyberdeck +15 pour 10 CR et annonce de l’événement en cours ; amphibie — abri, tension −6 ; escorte — laissez-passer du jour (20 CR) reconnu par les contrôles et les gardes ; intervention — régularisation d’une alerte de niveau 1 (30 CR).

### Gardes et bestiaire aquatique (décision 21)

- **Cerbère Euromed** (B03) garde le Siège de SÔMA Concessions (repère de la bible, cellule de la tour La Marseillaise) ; **Sentinelle If** (B04) garde la Chambre Civique des Recours (cellule du palais de justice). Défensifs : sommation de 10 s si le garde **voit lui-même** le joueur dans son périmètre de 7 m, engagement ensuite ou en cas d’attaque, repli quand le joueur s’éloigne de 45 m. Présenter son identité (refusé sous alerte) ou le laissez-passer d’escorte lève la sommation.
- **Raie réseau** (B06), **Anguille synaptique** (B13), **Méduse relais** (B14) et **Poulpe interface** (B18) nagent dans les plans d’eau relevés du Vieux-Port, hors d’atteinte et sans collision, en formes simples. Un poste d’observation sur le quai permet de les scanner. La Méduse perturbe le réseau à moins de 13 m de son mouillage (charge du cyberdeck −6 au plus, puis une minute de répit).
- Le scan passe par l’atelier (`observeWorld`) : même coût qu’un scan de l’atelier, fiche du bestiaire complétée une seule fois. Les Calanques n’étant pas jouables, les aquatiques sont placés au Vieux-Port (proposition).

### Fréquence des événements (décision 19)

- Mesure avant changement (1 000 jours × 9 districts) : 2,39 événements par jour et par district en moyenne, de 0 à 6. Après : **un ou deux par jour** (moyenne 1,5), jamais sur deux créneaux consécutifs (`CONFIG.eventsPerDay`, `daySlots` dans l’arsenal).

### Limites

- Les patrouilles sont des unités autonomes, pas des personnages humains animés ; une unité hostile tient sa position (comportement natif de la sentinelle).
- Le découpage en secteurs et l’emplacement des gardes et des créatures sont des propositions de jeu.
- Contrôlé par tests unitaires et par un test navigateur scripté (`game/tests/v79/browser_world.cjs`, rendu logiciel) ; pas de partie humaine.

## 21. Son, mémoire et langues (v0.79)

Décisions 24, 25, 27, 28 et 29 (`docs/specs/v79-ville-affichee/decisions-30-questions.md`). Extensions `game/tools/v79_audio.py`, `v79_perf.py`, `v79_i18n.py` et module `game/src/v79/netrun-runtime.js`. Contrôles : tests unitaires (`audio.test.cjs`, `perf.test.cjs`, `i18n*.test.cjs`, `netrun.test.cjs`) ; ces trois extensions n’ont pas de test navigateur dédié.

### Sons synthétisés (décision 24)

- Neuf signaux courts (`ok`, `coin`, `deny`, `fail`, `alert`, `banner`, `engine`, `bond`, `event`), chacun fait de deux ou trois notes d’oscillateur Web Audio du navigateur ; aucun fichier audio.
- Le signal est choisi en classant le texte des annonces du jeu (`announce`, texte français ou anglais, première règle qui correspond). Un signal exprime une annonce qui a réellement eu lieu et ne change aucune valeur de jeu.
- Volume : le réglage existant `state.settings.volume` ; à zéro, rien n’est joué. Une annonce de Contre-pub ne joue pas de signal propre. Rien n’est stocké. API : `window.__SOMA_AUDIO79__`.
- Limite de ce module : ni musique ni ambiance (voir §22 pour le lot 19) ; une annonce qu’aucune règle ne reconnaît reste muette.

### Publicités piratées mémorisées (décision 25)

- Une récompense par publicité et par jour de jeu : la liste des publicités déjà payées le jour courant est gardée dans `state.flags.netrun79` (liste bornée à 96 entrées, remise à zéro au changement de jour) ; un rechargement ne redonne pas la récompense.
- Canal, délai du programme et état visuel « détournée » restent éphémères.

### Mémoire (décision 27)

- Constat : le contrôle de provenance v0.53 (`__SOMA_V53_CORE__.isSourceDeclared`) reparcourait toutes les entités de la cellule à chaque test de collision. `v79_perf` mémorise la réponse par enregistrement de cellule et la recalcule si un de ses champs de contrôle change. Les sources v0.53 gelées ne sont pas modifiées.
- Mesure sur une seule machine, WebGL logiciel (SwiftShader), même trajet de quatre cellules. Pic RSS du processus de rendu : avant 4 642 / 3 281 / 3 531 Mo (trois passages), après 2 684 / 2 827 Mo (deux passages). Allocation échantillonnée : 55,6 Go → 24,9 Go.
- Limites : mesure variable d’un passage à l’autre ; non mesuré sur un GPU réel.

### Langues (décision 28)

- Français par défaut ; anglais par un bouton du menu Pause (Options), choix gardé dans `state.flags.lang79` (clé absente = français). Des dictionnaires (`game/src/v79/i18n-en-*.js`) traduisent le texte de l’interface v0.79 au moment de l’affichage ; les chaînes françaises du jeu ne sont pas réécrites.
- Les longues scènes d’amitié et de romance (§18) sont traduites.
- Limites : l’interface native antérieure à la v0.79 reste en grande partie en français ; le texte dessiné dans la scène 3D ou dans un canvas et les illustrations ne sont pas traduits.

### Contenu adulte (décisions 10 et 29)

- Texte uniquement, entre adultes consentants ; option « Contenu adulte » désactivée par défaut (`state.settings.adultContent`, §18) ; écriture retenue, littéraire, sans description graphiquement explicite.

## 22. Lieux, corps, activités, contrats et vie publique (v0.79, lot 19)

Extension `game/tools/v79_spaces.py`, dix-sept modules `game/src/v79/{spaces,deep,mega,home,base,play,work,civic,score,move}-*.js`. Contrôles : `game/tests/v79/spaces.test.cjs`, `life.test.cjs`, `test_spaces_patch.py` et la suite navigateur `browser_life.cjs`. Tous les lieux sont fictifs, marqués comme tels, et s'ouvrent par une porte posée dans une cellule réelle ; aucun ne décrit l'intérieur d'un bâtiment existant.

### Ce qui se joue

| Domaine | Contenu | État (`state.flags`) |
| --- | --- | --- |
| Réseau profond | 12 espaces N01–N12, chacun avec son énigme ; 20 programmes, 8 contre-IA, 6 disciplines ; rupture annoncée quatre secondes avant | `deep79` |
| Mégastructures | M01–M16, 110 secteurs visitables, trois pièces à réunir par affaire, deux fins | `mega79` |
| Logements | 6 logements à louer ou acheter, lit, coffre, couleurs | `home79` |
| Corps | 9 corps, 24 implants en 6 familles (énergie, masse, emplacement, entretien, inconvénient), transfert consenti à la Salle de transfert | `base79` |
| Base | 6 personnes, 6 affectations volontaires, 6 domaines de recherche en 5 étapes, 8 dilemmes (un par jour) | `base79` |
| Rencontres | Bastion, Archiviste, Hydre, Veilleur : jauge de contention, coups annoncés au sol, personne ne meurt ; Régisseur Velours : duel de paroles | `play79` |
| Activités | tir de précision, arène non létale, pêche technologique, plongée avec réserve d'air, 3 courses chronométrées, 12 sujets de photographie | `play79` |
| Contrats | Q01–Q20 et les 13 contrats signature D01–D13 : deux voies, deux décisions, conséquence durable, aucune échéance | `work79` |
| Messages | 12 types filtrables, chacun déclenché par un fait du jeu ; nouvelles de quartier tirées des décisions prises | `civic79` |
| Justice | suspicion, faits, mandat, dette et réputation distincts ; retenue avec quatre sorties ; audience à la Chambre des recours ; papiers d'emprunt ; réputation réparable | `civic79` |
| Son | musique originale en 4 états (exploration, suspicion, engagement, extraction), 32 repères avec version écrite à l'écran | `score79` |
| Déplacement | saut court et franchissement d'un obstacle bas (Espace, à pied) | aucun |

### Règles

- Le Carnet du lot 19 est dans le menu Pause. Une récompense par activité et par jour, une seule fois par rencontre et par contrat.
- L'impulsion des salles d'épreuve remplace le tir pendant l'épreuve : elle ne consomme pas de munition et ne change ni l'arme ni les dégâts du jeu.
- L'intégrité ne descend jamais sous 12 dans une rencontre. L'interpellation garde ses frais, sa dette et ses saisies d'origine ; dans la ville réelle, elle mène à la salle de retenue puis rend le joueur à l'endroit exact.
- Canicule : environ un jour sur onze, de 12 h à 18 h, dehors, course ralentie de 10 % sauf implant thermique. Elle est annoncée.

### Limites

- Plusieurs contrats prévus hors du centre (Aubagne, Garlaban, Cassis, La Ciotat, l'Estaque, les Calanques) sont placés au plus près dans la zone où l'on peut marcher ; le jeu l'indique.
- Les courses se font sur les routes existantes. Nage libre et régate de skiffs : lot 20, dans les plans d'eau relevés ; on ne change pas de cellule à la nage.
- Un obstacle de la ville dont la hauteur n'est pas connue ne se franchit pas. On grimpe aux façades par les échelles de service seulement (lot 20), et l'on redescend par l'échelle ou en corde.
- Les papiers d'emprunt changent la manche visible du joueur, seule partie de lui que montre la vue. 30 clients sur 33 ont un portrait, repris des portraits de métiers ; Sœur Thaïs, Priscille Maury et Honorine Bez n'en ont pas.
- Feux, passages piétons, échelles et régate sont fictifs : les données n'en contiennent pas.
- Le Cortex ne donne pas d'ordres de combat au compagnon : la décision 15 dit qu'il ne combat pas.
- Rencontres équilibrées avec un joueur simulé (20 à 35 s pour un tir régulier) ; aucune partie humaine.

## Intégration en jeu v0.79

Ce qui est réellement porté dans l’édition v0.79 par l’extension `game/tools/v79_bible.py` (`game/src/v79/bible-runtime.js`). Les observations ci-dessous viennent d’un test navigateur automatisé (`game/tests/v79/browser_bible.cjs`, WebGL logiciel, profil neuf), pas d’une partie humaine.

- **Canon (§1–3)** : le Codex (Pause › Ville & contacts) gagne un onglet « Canon » au-dessus des factions : promesse, piliers, cadre (Néo-Massilia 2197, Vénus, Cellule NULL, Station Zéro), « Deux Marseille » (Marseille réelle et cyberespace de Néo-Massilia simulée) et les cinq voies avec leurs correspondances dans les systèmes actuels. Chaque entrée porte « En jeu » ou « Proposition » : Vénus (au-delà de ses traces), la Cybermancie et le lien narratif entre les deux Marseille restent des propositions.
- **Boucle (§4)** : un onglet « Guide de l’opérateur » du Codex décrit la boucle en sept étapes avec les commandes existantes. Le jeu n’avait pas d’écran d’aide dédié.
- **HUD (§8)** : intégrité, munitions, charge neurale, objectif et alerte de préparation d’attaque existaient déjà ; l’état de détection n’était lisible qu’en pourcentage de suspicion. Le Cortex tactique affiche maintenant une ligne « Détection » (discret, suspect, contact rompu, repéré), sans compte ni position d’ennemis. « Contact rompu » n’apparaît que dans les 30 s qui suivent un engagement.
- **Accessibilité (§8)** : dans Options, taille du texte de l’interface (100, 115 ou 130 %, appliquée aux panneaux, au Codex et aux éléments textuels du HUD), signaux d’attaque doublés (cadre d’écran et mention écrite en miroir de l’alerte native, sans pulsation si « Réduire les flashs » ou « Réduire les mouvements » est actif). « Réduire les mouvements » coupe aussi le voile de balayage du cyberespace et les animations CSS v0.79 ; « Contraste renforcé » rend aussi opaques les fonds des panneaux et du HUD. Les réglages restent dans `state.settings` (deux clés ajoutées : `uiTextScale`, `attackCues`, avec valeurs par défaut pour une ancienne sauvegarde) et sont conservés après rechargement.
- **Fiche de mission (§7)** : `window.__SOMA_BIBLE79__.missionSheet(spec)` valide les champs `situation`, `lieu`, `objectifs` (1–8), `preuve`, `approches` (1–3, chacune avec `supported` explicite, au moins une prise en charge), `reactions`, `etatApresRetour`, `recompense`, `reprise`. Les cartes de l’Acte III du centre de commandement affichent une « Fiche de mission » dérivée de leurs propres données ; furtivité et piratage n’y sont marqués « pris en charge » que si une étape les déclare comme alternative réelle (`step.approaches`, cas prévu pour l’Acte IV) ; sinon ils restent « non pris en charge ».

Non vérifié en jeu : déclenchement réel d’une attaque préparée avec le cadre doublé (contrôlé par le nœud DOM de l’alerte), états « suspect », « contact rompu » et « repéré » en combat (tests unitaires seulement), lisibilité sur matériel joueur.

## Lieux de la bible sur Marseille réelle

Extension `game/tools/v79_landmarks.py` (`game/src/v79/landmarks-runtime.js`). Dix lieux du canon (titres des zones conceptuelles, codex des factions, Acte IV, contrat « Le bail en clair ») sont posés **par-dessus** des bâtiments réels choisis dans les 168 cellules du centre. Ce sont des **surcouches de fiction** (`fictionalOverlay`) : aucune donnée source n’est modifiée.

| Lieu de fiction | Faction | Cellule (enseigne, touche E) | Bâtiment réel recouvert | Zone du cyberespace |
|---|---|---|---|---|
| Station Zéro | Cellule NULL | V52-MC-14 | Gare de Marseille-Saint-Charles (`osm/way/67708158`) | Hall Saint-Charles Zéro |
| Siège de SÔMA Concessions | SÔMA Concessions | V52-MC-W03-N06 | Tour La Marseillaise (`osm/way/613859001`) | Couronne Phocéenne |
| Cadastre des corps | SÔMA Concessions | V52-MC-W03-N06 | Archives et bibliothèque départementales Gaston Defferre (`osm/way/68941860`) | Cadastre des corps |
| Chambre Civique des Recours | SÔMA Concessions | V52-MC-W01-S03 | Palais de justice (`osm/way/69136185`) | Chambre Civique des Recours |
| Noyau VÉNUS | SÔMA Concessions | V52-MC-W01-N06 | Digital Realty MRS1 (`osm/way/68940404`) | Noyau VÉNUS |
| Docks de Velours | Réseau Velours | V52-MC-W03-N04 | Les Docks Village (`osm/relation/1069945`) | Docks de Velours |
| Refuge des Noms (repaire NULL) | Cellule NULL | V52-MC-E04-N05 | Friche de la Belle de Mai (`osm/way/68949586`) | Refuge des Noms |
| Clinique des Craies | Chirurgiens de Craie | V52-MC-E06-N05 | Rotonde Pautrier (`osm/relation/1083608`) | Clinique des Craies |
| Halle de la Criée Haute (marché du Lacydon) | Phocée Libre | V52-MC-W03-S03 | La Criée (`osm/way/70058140`) | Halle de la Criée Haute |
| Clinique Belvédère | Directoire Euromed | V52-MC-W02-N05 | Hôpital Européen (`osm/relation/2725425`) | Clinique Belvédère |

- **Rendu** : les triangles du bâtiment réel (et des `building:part` OSM inscrits dans son contour) sont masqués dans le tampon statique de chaque cellule qui en porte un fragment ; le masque est réversible. Un volume fictif est dessiné sur la **même emprise**, du sol IGN le plus bas sous ses murs jusqu’à la hauteur source (relevée ou estimée, la plus haute des parties), avec façade, couleur d’accent de la faction et bandeau lumineux. L’enseigne holographique (nom, faction, logo) et le couronnement holographique au-dessus du toit sont de la lumière : ni collision ni volume.
- **Collision et navigation** : la collision reste celle du bâtiment réel ; le volume fictif la recouvre à 4 cm près. Aucune rue n’est déplacée, aucun collisionneur ajouté.
- **Gameplay** : la touche E devant l’enseigne ouvre la fiche (lore, faction, contact et portrait, publicité in-lore, opérations et contrats qui visent la zone, ligne « Recouvre : <nom OSM> »). « Plonger dans <zone> » entre dans la zone conceptuelle avec les refus de la transition cyberespace (conduite, transition en cours, récupération). L’approche d’un lieu affiche « Lieu découvert » (mémoire de session seulement) et une ligne sous le titre de cellule du HUD.
- **Codex** : page « Lieux » (cellule, bâtiment recouvert, zone, opérations).
- **Lieux réels** : Options › « Afficher les lieux réels » retire toutes les surcouches et rétablit les bâtiments. Le choix est un booléen `state.settings.showRealPlaces` (absent d’une ancienne sauvegarde : fiction affichée) ; l’API d’options de la bible n’accepte que ses quatre clés.
- **Non fait** : la carte M ne marque pas les lieux (son repère d’affichage n’est pas exposé par la v0.62 gelée). Façades, fenêtres et enseignes sont des interprétations ; elles ne décrivent aucun bâtiment réel.

## Monde ouvert (v0.79, lot 22)

- **Ciel** : aires de pose fictives (sol et toits à échelle), navette pilotable ou automatique, couloirs autorisés de 45 à 135 m, trafic aérien. La navette relie des cellules connectées ; elle ne survole pas les communes hors campagne.
- **Route** : sens de braquage corrigé, son du moteur, radio, conduite assistée, tableau de bord.
- **Combat** : coup non létal, filet, leurre, charge IEM et brume lancés, cadence de tir, glissade, se pencher.
- **Passants** : métier, quartier, horaires, besoin, mémoire et réactions ; huit scènes de rue. Le domicile est un quartier annoncé, pas un logement où l'on peut les suivre.
- **Confort** : commandes réaffectables, bascules, marche automatique, roue d'équipement, taille des textes, réticule.
- **Non fait** : inventaire des passants (choix : les civils ne sont pas une source de butin), escouade commandée, montures ou véhicules lourds pilotés hors route.

## Réseau, chair et mémoire (v0.79, lot 23)

Références de genre demandées par le joueur, retenues comme principes seulement : aucun nom, personnage, lieu ou texte existant n'est repris.

- **Réseau de rue** (touche ²) : jusqu'à quinze appareils fictifs par cellule réelle (caméras, lampadaires, bornes, relais), toujours aux mêmes places. Douze programmes sur appareils, unités hostiles et véhicules. Une caméra prise prête son œil ; le corps reste sur place, sans défense. L'énergie est celle du cyberdeck. La trace monte à chaque programme : pleine, elle déclenche une remontée de huit secondes à couper ou à fuir. On ne pirate ni un passant ni un esprit.
- **Implants actifs** (U à pied) : six gestes portés par des implants déjà posés à la Salle de transfert — camouflage, réflexes, vision de chaleur (jamais à travers un mur), bond, onde de choc non létale, garde. Le prix est l'usure : une fatigue d'être soi, jamais une folie, qui ne prend pas les commandes et que réparent le sommeil, le calme et les conversations.
- **Tirs de technologie** : visée tenue pour charger (Sodium, Mistral L), guidage (Corniche S, Gabian-9), rebond unique à 60 % de force (Calanque C8, Silex).
- **Courses de motos** : tracé enchaîné sur les voies réelles de la cellule, trois rivaux fictifs à allure indépendante de celle du joueur, traînées lumineuses.
- **Enquêtes de mémoire** : Cabinet Peyrol, six souvenirs prêtés par des personnes présentes et consentantes. Trois couches (image, chaleur, son), trois indices, une conclusion, une décision qui appartient au client.
- **Lumière de rue** : hologrammes, vapeur, faisceaux et dirigeable publicitaire, sans collision, désactivables, figés par « réduire les mouvements ».
- **Non fait** : faisceaux réellement translucides, réglage à l'oreille ou à la main par une personne.

## La machine, la route, la porte (v0.79, lot 24)

- **Prendre les commandes** (touche ², treizième programme) : trente secondes au plus aux commandes d'un véhicule ou d'une machine, tant qu'elle reste à moins de 95 m. Le corps reste sur place, sans défense ; une blessure rompt la liaison. Le frein d'urgence de la machine reste câblé : il passe avant l'ordre dès que quelqu'un est devant. Refusé sur une personne, même augmentée, sur une cible lourde et sur une unité déjà en alerte. Rendue, la machine reprend sa ligne si elle en est restée proche, sinon elle attend au bord.
- **La Traversée** : une course de motos sur quatre quartiers voisins au plus. À chaque frontière, le tracé se calcule sur les voies réelles vers un raccord de rue vérifié et un quartier pas encore traversé. Les trois rivaux sont ceux des courses de quartier ; hors de vue, ils gardent une allure moyenne fixe. Prime une fois par jour.
- **Chez l'habitant** : un passant dont on a gagné la confiance peut inviter. Il marche devant, attend si l'on traîne, ouvre sa porte. Le logement, fictif, est composé d'après la personne et reste le même à chaque visite. On y écoute deux récits de métier, on partage un repas, on règle ensemble le besoin dont elle parlait dans la rue. Personne ne répond aux heures de travail ou de sommeil. Rien ne s'y vole.

## Sources

- [S1 — README et portée du projet](https://github.com/darknigthmare/massilia-cyberpunk/blob/main/README.md).
- [S2 — Parcours, actions et monde v0.78](https://github.com/darknigthmare/massilia-cyberpunk/blob/main/game/README_v78.md).
- Brief du 26 août 2026 et proposition de lore associée ; les éléments historiques et les systèmes courants sont distingués dans ce document.

