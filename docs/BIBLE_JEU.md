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
- **Collections** : santons, monuments, mechas, véhicules, mascottes et BD-manga ; capsules **sans achat aléatoire**, choix direct possible, échange des doublons.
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

- **Armes (24)** : 21 deviennent des armes natives (`WEAPONS`, identifiants `bx-<nom>`), vendues à l’Armurerie de la Darse au prix v27 (réductions, réputation). Conversion : dégâts identiques ; délai entre tirs = 60 / cadence ; chargeur = capacité, réserve = 5 × capacité ; portée × 2,8 (P-12 TRAME : 70 en jeu pour 25 m) ; mêlée : allonge native 2,2. L’usure v30 s’applique par nom. Constaté : SILEX acheté, équipé, un tir réel inflige 66,6 (65 × bonus natif), chargeur 6 → 5, état 100 → 99,78 %, conservé après rechargement. Gabian Œil, Silence et Relais sont des appareils (équipement v27 utilitaire), pas des armes. La silhouette en vue subjective reste générique ; les résistances par type ne sont pas simulées.
- **Protections (EQ027–EQ032)** : équipement v27 de torse ; une seule protection portée à la fois.
- **Véhicules (18)** : 10 fabricants ajoutés aux marques natives ; 14 modèles remplacent l’identité d’un gabarit existant (vélo, moto, berline, ambulance, utilitaire, taxi, bateau, aéro-van…). Tram Phocéen, Nautile (submersible) et Gabian Cargo (drone) n’ont pas de gabarit pilotable : fiches du Codex. Places et autonomie ne sont pas simulées ; les cellules déjà construites gardent leurs véhicules.
- **Garde-robe (EQ001–EQ026, EQ033–EQ040)** : achat chez Velours Libre et au comptoir noir, port par emplacement (tête, torse, jambes, pieds, accessoire ; combinaisons intégrales), Pause › Garde-robe. Aucun rendu d’apparence : les tenues agissent sur la licence, la grève, le secours, la panne, la marée et le mistral.
- **Événements (8)**, un à la fois, tirés de façon déterministe par jour, tranche de 4 h et district, annoncés 0,3 h de jeu à l’avance : panne électrique (comptoirs, bornes et panneaux coupés ; bottes isolantes, protection électrique ou générateur 25 CR), mistral (météo native forcée puis restaurée ; masque : sprint +5 %), marée (marche −5 %, ou +4 % en tenue amphibie ; aucune géométrie modifiée), grève (prix +20 % ; négociation ou caisse 20 CR), contrôle de licence (point de contrôle physique : licence, recours 30 CR ou contournement avec chaleur police), secours (civils puis abri : 60 CR, +20 en tenue médicale, une fois par alerte), marché nocturne (−15 % et étal temporaire), rupture réseau (la Contre-pub du module netrun est refusée).
- **Escouades (6)** et **fabricants (10)** : pages du Codex ; un fabricant n’a pas de réputation propre et n’est pas une faction majeure.
- **Sauvegarde** : un seul enregistrement `state.flags.arsenal79` (pièces possédées, tenue portée, occurrences d’événements déjà récompensées). Armes, munitions et protections restent dans l’état natif.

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

## Sources

- [S1 — README et portée du projet](https://github.com/darknigthmare/massilia-cyberpunk/blob/main/README.md).
- [S2 — Parcours, actions et monde v0.78](https://github.com/darknigthmare/massilia-cyberpunk/blob/main/game/README_v78.md).
- Brief du 26 août 2026 et proposition de lore associée ; les éléments historiques et les systèmes courants sont distingués dans ce document.

