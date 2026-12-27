# Massilia Cyberpunk — SOMA//MASSILIA v0.78

**Marseille augmentée** poursuit la reconstruction de la ville dans l’ambiance cyberpunk du projet : architecture méditerranéenne, fenêtres éclairées et accents cyan, magenta et ambre.

La v0.78 poursuit **les toitures, les parcours et la continuité du jeu**. Elle restitue six profils pyramidaux renseignés dans OSM, corrige le guidage des escortes et du run Port, et sécurise les actions d’arme et les échecs de transfert entre cellules. Les références *Syndicate*, *Cyberpunk 2077* et *E.Y.E: Divine Cybermancy* orientent les systèmes propres à Massilia.

La campagne embarquée couvre **168 cellules de 250 m, soit 10,5 km² du centre de Marseille**. Le nouveau survol couvre les **92 communes de la métropole Aix-Marseille-Provence**, avec **52 020 secteurs de relief IGN à 5 m**, les objets OSM et **299 391 appariements à des hauteurs IGN de bâtiment**. Le cache métropolitain complet est installé dans cet environnement cloud ; il reste hors Git. Une copie source seule utilise explicitement le centre partiel jusqu’à préparation des données. Les façades, toitures et dimensions encore inconnues restent interprétées : la restitution architecturale complète à 1:1 n’est pas atteinte.

## Jouer

La publication web utilise [massilia-cyberpunk.vercel.app](https://massilia-cyberpunk.vercel.app/) et sert le même jeu reconstruit avec les données du centre fournies. Le manifeste `/release.json` permet de vérifier le SHA et la version effectivement publiés. [Préparation et contrôle de l’hébergement](hosting/README.md).

Utilisez une copie complète de cette version, avec `game/`, `payload/` et le lanceur à la racine. Python **3.11 ou plus récent** et un navigateur compatible **WebGL 2** suffisent ; aucun outil GIS ou Node.js n’est nécessaire pour jouer.

- Windows : lancez **`LANCER_JEU.cmd` à la racine du dépôt**.
- Linux/macOS : depuis la racine, exécutez `python3 lancer.py`.

Le premier lancement restaure les fichiers originaux, vérifie leurs empreintes, reconstruit les éditions v0.68 à v0.78, les survols et les assets du centre déjà livré. Le serveur ouvre la v0.78 dans le navigateur et reste lié à la machine locale. `Ctrl+C` l’arrête. La préparation du jeu livré ne télécharge aucune donnée. Prévoir au moins 2 Go libres en plus du dépôt pour les sorties et fichiers temporaires ; les imports géographiques peuvent demander davantage.

Les lancements suivants contrôlent les sources, sorties et assets préparés avant de les réutiliser. Une entrée modifiée ou abîmée déclenche la préparation complète. `--prepare-only` et `--verify` conservent leurs contrôles complets.

```sh
python3 lancer.py --prepare-only
python3 lancer.py --verify
python3 lancer.py --no-browser
```

Sous Windows, remplacez `python3` par `python`. Utilisez `--port 8766` si nécessaire. Les anciennes commandes conservées dans `game/` visent les éditions antérieures : le lanceur à la racine choisit la version actuelle.

**Toute la commune de Marseille à pied (facultatif)** : `INSTALLER_COMMUNE.cmd` ajoute les cellules mesurées de la commune et de trois communes voisines. Sans elles, le jeu reste complet sur les 646 cellules livrées. Voir le [guide v0.79](game/README_v79.md).

Le bouton **« Survoler la métropole »** ouvre l’explorateur indépendant. Sa carte propose les 92 communes ; il affiche les données effectivement installées, avec un repli explicitement marqué sur le centre partiel. Le survol n’utilise aucune sauvegarde de campagne. Clavier ZQSD/WASD ou flèches, souris pour regarder, Espace pour monter, C pour descendre et Maj pour accélérer.

## En cours : v0.79 — La ville affichée

- **Marseille réelle d'abord** : « Entrer dans Marseille », « Reprendre » et « Nouvelle continuité » mènent à la vraie carte du centre. L'ancienne ville conceptuelle devient un cyberespace accessible depuis le menu Pause.
- **Illustrations in-lore** : 305 affiches, publicités, contre-pubs piratées, logos, portraits, écrans de chargement et fiches de catalogue (armes, véhicules, tenues, événements), portraits des personnages, bestiaire et opérations générés par IA. Ce sont des interprétations artistiques.
- **Codex des factions** : menu Pause, section « Ville & contacts ». Il présente les 8 factions avec leur affiche, leur contact et la réputation du district.
- **Écran de chargement illustré** : la préparation d'un accès affiche le district courant et une astuce.
- **Panneaux 3D** : affiches de faction et publicités illustrées dans la ville. Dans les cellules réelles, ce sont des panneaux fictifs, sans collision.
- **Réputation et origine** : paliers de faction qui modifient les comptoirs, rivalité SÔMA ↔ NULL, et choix d'une origine en début de partie.
- **Netrunning** : le programme « Contre-pub » du cyberdeck pirate une publicité (touche 8).
- **Bail somatique** : des augmentations financées à crédit, avec une échéance, des recouvreurs SÔMA et la fuite vers Station Zéro. Le QR des tracts NULL ouvre un contrat.
- **Acte IV « Le bail du réel »** : l'enquête contre SÔMA Concessions, avec une fin qui dépend des réputations.
- **Lieux de la bible** : Station Zéro, le siège SÔMA et 8 autres lieux du canon remplacent visuellement des bâtiments réels de Marseille. Ils sont marqués comme fiction, ont une fiche, permettent de plonger dans le cyberespace et peuvent être retirés par une option.
- **Pubs in-lore** : 32 publicités et 10 contre-pubs, réparties sur tous les districts.
- **Passage Hikari** : le quartier franco-japonais de la bible partagée, au Cours Julien. Faction culturelle KŌSA, 24 enseignes bilingues, habitants, quêtes, cafés, événements, 75 bornes d'arcade jouables et un étage capture à parcourir (pinces, pince géante, mur de gacha gratuit aux chances affichées).
- **Salles d'arcade refaites** : moteur de rendu dédié (lumière, reflets, halo, brume), 28 bornes à parcourir dans la salle du quai, 11 clients en tenue gothic lolita, decora, fairy kei, cyber goth…, démos sur les écrans, son spatialisé.
- **Dehors** : nage libre et régate au Vieux-Port, échelles, toits, descente en corde et reptation ; feux et passages piétons actifs, air tremblant les jours de canicule ; écran discret, touche ² pour tout voir.
- **Personnages modulaires** : visages, coiffures, carnations, colorations (ombré, mèches, bicolore, halo…), coloris de tenue et accessoires se combinent, avec un tirage aléatoire qui reste harmonieux.
- **Ville refaite à l'image** : ciel physique, nuages volumétriques, six météos avec transitions et sol mouillé, lumière en lux et en cd/m², ombres, reflets, horizon complet du centre, niveaux de détail et tampons par cellule. Réglable, avec retour au rendu d'origine ; non mesuré sur une vraie carte graphique.
- **Mer et modèles** : houle selon le vent, reflets du ciel et des façades, écume et sillages ; habitants aux tenues composées, 39 modèles de véhicules, robots, animaux et armes sculptés par le projet, sans service payant.
- **Catalogues de la bible** : 21 armes de la bible dans l'arsenal natif, plus 3 appareils ; 18 véhicules, dont 14 en circulation sous un gabarit existant ; 10 fabricants ; garde-robe de 40 pièces ; 8 événements dynamiques (panne, mistral, marée, grève, contrôle de licence, secours, marché nocturne, rupture réseau). Voir [BIBLE_JEU §12](docs/BIBLE_JEU.md).
- **Monde de la bible** : 24 opérations corporatistes jouables sur les contrats natifs, avec indices économiques par secteur ; 20 personnages avec missions personnelles, relations et alliés de contact, et 36 rôles de PNJ dans la foule ; atelier à 24 recettes ; bestiaire de 20 entités, dont 11 rencontrées en ville. Voir [BIBLE_JEU §13–15](docs/BIBLE_JEU.md).
- **Trente décisions de cadrage** : silhouettes, types de dégâts, armes non létales, prix ajustés et trois niveaux de difficulté ; achat, appel et autonomie des véhicules, Tram Phocéen et Taxi Azur ; un compagnon qui suit à pied, arcs d'amitié et de loyauté, romance optionnelle en texte (option « Contenu adulte » désactivée par défaut) ; sept intérieurs fictifs, points d'entrée des actes et prise en main ; balises, influence des factions, escouades en patrouille et gardes ; sons synthétisés, publicités piratées mémorisées, réduction mesurée du pic de mémoire (rendu logiciel), interface v0.79 en français et en anglais. Voir [BIBLE_JEU §16–21](docs/BIBLE_JEU.md) et les [décisions](docs/specs/v79-ville-affichee/decisions-30-questions.md).
- **138 lieux à visiter** : réseau profond en 12 espaces, 16 mégastructures, 6 logements, base de Station Zéro, salles d'épreuve, ponton et fonds marins. Lieux fictifs, ouverts depuis de vraies adresses de la carte.
- **Corps, contrats et vie publique** : 9 corps et 24 implants, 33 contrats à deux voies, 5 rencontres sans mort, pêche, plongée, courses et photographie, messages, mandat et audience, musique originale en quatre états. Voir [BIBLE_JEU §22](docs/BIBLE_JEU.md).
- **Bible en jeu** : Canon et guide dans le Codex, ligne Détection dans le HUD, options d'accessibilité.

[Guide de la v0.79](game/README_v79.md).

## Ce qui change en v0.78

- **Architecture** : six profils pyramidaux deviennent visibles dans le survol depuis les paramètres OSM explicites. Emprises et hauteurs source sont conservées ; profil et sommet restent interprétés.
- **Parcours** : les escortes tracent un itinéraire automobile vers leur livraison. Le run Port rejoint une rue existante ; les sept autres parcours restent conservés.
- **Combat** : un dégagement d’arme enrayée ne termine plus son action après une transition incompatible. La pause, la durée et l’usure natives sont conservées.
- **Continuité** : un échec de transfert restitue la scène physique et libère le verrou. Les limites de compensation persistante restent explicites.

[Guide et validation de la v0.78](game/README_v78.md).

## Ce qui change en v0.77

- **Recharge** : changer d’arme par l’arsenal ou déposer l’arme active annule sa recharge. Les munitions restent gérées par le système existant.
- **Guidage** : les transitions automatiques des missions préservent une destination GPS sans lien avec leur objectif. Les histoires et contrats proposent une action explicite « Tracer » ; les lieux de remise de Station Zéro sont distingués.
- **Bâti** : la fiche Atlas distingue la référence calculée du modèle et les champs altimétriques IGN. Les cotes et géométries restent conservées.
- **Voirie** : l’inspection respecte le côté gauche ou droit déclaré pour les trottoirs asymétriques, sans changer la chaussée ou la navigation.

[Guide et validation de la v0.77](game/README_v77.md).

## Ce qui change en v0.76

- **Histoires et contrats** : 24 références de lieu corrigées depuis les définitions existantes. Les 55 ennemis des histoires et contrats reprennent leur état ; les objectifs, choix et remises demandent leurs preuves physiques.
- **Contre-jeu** : les unités lourdes préparent leur salve pendant 0,70 s et peuvent être interrompues. La brume masque la vue personnelle des robots affectés, avec le stock et le délai existants.
- **Entrées du centre** : avec le pilote 5 m, une arrivée à pied vérifie le corps debout et les véhicules présents. La reprise du cache utilise la même validation.
- **Audit du bâti** : l’Atlas présente les 77 conflits mesurés avec leurs cotes, sources et cellule. Les références IGN restent conservées.

[Guide et validation de la v0.76](game/README_v76.md).

## Ce qui change en v0.75

- **Relief du centre** : le pilote IGN à 5 m utilise la même grille pour le sol, les triangles rendus et les lignes de vue. Activez-le dans l’Atlas depuis la ville historique avant d’entrer dans Marseille réelle. Le cache de relief existant conserve le choix ; les imports de continuité gardent le relief installé.
- **Acte III** : les actions « Tracer » conservent le trajet automobile des étapes de conduite. Les objectifs inactifs expliquent à nouveau leur état, avec les mêmes preuves physiques pour avancer.
- **Snipers** : la préparation visible du tir peut être interrompue par un coup ou une perte de vue. Une ancienne charge ne permet plus un tir immédiat au retour du joueur ; la récupération reste consommée.
- **Véhicules terrestres** : la carrosserie est contrôlée pendant le virage, avec neuf appuis locaux sur le relief. Une pente courte trop forte ne disparaît plus dans la moyenne des coins du véhicule.

[Guide et validation de la v0.75](game/README_v75.md).

## Ce qui change en v0.74

- **Mobilité** : pas terrain bornés, pentes et NoData vérifiés, carrosseries orientées respectées. La sortie terrestre reste locale et demande un accès libre debout.
- **Combat** : les soins ennemis préparent leur effet à vue ; le médecin peut être interrompu. Écho affiche cette préparation et la recharge conserve son propriétaire existant.
- **Acte III** : les rencontres redeviennent sauvegardables et reprennent leur état. Objectifs, choix périmés et remise physique sont vérifiés ; la récompense est versée une seule fois.
- **Architecture** : deux toitures retrouvent la fondation interprétée de leur support, avec une association de contours explicitement documentée, sans modifier leurs emprises ou les données source.

[Guide et validation de la v0.74](game/README_v74.md).

## Ce qui change en v0.73

- **Maj+F2 — Écho de trame** : les corps doivent être dans le champ de caméra et visibles. Les repères présentent rôle, intégrité et conseil tactique, avec les coûts et délais du cyberdeck existant.
- **Guider le corridor par ici** infléchit les cellules analysées vers un détour, sans imposer une étape ni créer de raccord. Les plafonds de cellules, mémoire et temps sont conservés.
- Des toitures à deux ou quatre pans exploitent leurs hauteurs OSM explicites malgré de petits retraits d’emprise. Le profil reste interprété ; triangles source, cours et murs conservent leur contour.
- Les copies groupées des anciennes éditions gardent le propriétaire `core.v70`, sans état temporaire de scan sérialisé.

[Guide et validation de la v0.73](game/README_v73.md).

## Ce qui change en v0.72

- Les unités compatibles partagent une **dernière position réellement observée**, dans une portée locale de 48 m. Une réception radio autorise une recherche, sans permettre de tirer à travers les murs ni de prolonger le souvenir en boucle.
- Le netrunner prépare sa surcharge pendant **1,1 seconde**. Un coup reçu ou une perte de ligne de vue l’interrompt ; l’attaque consomme alors son délai de récupération. Le signal apparaît seulement dans le champ de caméra. L’effet neural et les coûts existants restent propriétaires de leurs actions.
- Le routage conserve les deux extrémités du corridor : jusqu’à **96 cellules**, puis **192 après demande explicite**. Des trajets source de plus de 4 km ont été vérifiés ; une limite de couverture ne devient plus une fausse conclusion d’absence de trajet.
- **J** ou **« Inspecter la voirie »** présente la surface visible, ses axes source compatibles, leurs largeurs déclarées ou estimées, les tags d’accès et d’ouvrage. Les intersections restent explicitement ambiguës. Une cohorte réelle est corrigée : un sentier `width='.5'` est rendu à **0,5 m**, au lieu de la largeur de repli de **1,8 m**.

[Guide de la v0.72](game/README_v72.md).

## Ce qui change en v0.71

- Les policiers à pied, drones, anciennes sentinelles et véhicules de poursuite utilisent des contacts réellement vus ou entendus. Ils cherchent une dernière position connue pendant cinq secondes. Les arrestations, quickhacks et collisions conservent leurs règles ; les ICE numériques et boss restent sous leurs systèmes propres.
- Dans le survol, **I** ou **« Inspecter le bâtiment »** ouvre la fiche de la façade ou du toit visible sous le réticule. Elle distingue hauteur OSM, référence IGN à l’égout, estimations, toiture paramétrique et matériaux interprétés. Les surfaces qui cachent le bâtiment restent des obstacles à la sélection.
- Les itinéraires présentent les **voies nommées** et les escaliers issus des graphes. Leurs repères cyan en 3D restent limités au relief complet déjà affiché, avec interruptions explicites dans les secteurs indisponibles ou partiels. Le bouton **« Effacer le trajet »** les retire.
- La continuité v0.70 reste acceptée, sans nouveau domaine de sauvegarde. Les formes, hauteurs et altitudes du monde sont conservées ; l’inspecteur rend les limites des sources consultables.
- Le lancement normal réutilise les sorties dont les sources et empreintes restent vérifiées, avec contrôle des assets du centre. Les modifications ou corruptions provoquent une reconstruction.

[Guide de la v0.71](game/README_v71.md).

## Ce qui change en v0.70

- **Maj+F1** ouvre le Cortex tactique ; **Maj+F2/F3/F4** activent Écho de trame, Rempart cortical et Ancrage réflexe. Ils consomment le cyberdeck existant, avec délais et charge neurale. Les consommables **F1–F4** conservent leurs raccourcis.
- L’accroupissement **C et Ctrl** est reconnu par la détection des unités tactiques. Elles perçoivent les pas et tirs à leur position d’émission et cherchent la dernière position connue après une perte de contact. Les brouillages existants conservent leurs effets distincts.
- Les transferts et voyages détectent réellement les canaux de hack et de neutralisation en cours. Les augmentations respectent ces canaux et la sauvegarde conserve les attentes, sans rétablir les protections temporaires au chargement.
- Le survol propose un **itinéraire local** sur les axes OSM préparés, avec limites de secteurs et recherche explicites. Le tracé et les projections restent distincts d’un accès physique vérifié.
- L’index spatial conserve les 92 destinations et réduit le coût des recherches de cellules et communes. Les nouveaux matériaux OSM concernent **102 bâtiments**, sans modifier leurs emprises, hauteurs ou relief.

[Commandes, références de jeu et portée de la v0.70](game/README_v70.md).

## Ce qui change en v0.69

- Un lot de **14 279 références IGN à l’égout** est intégré au socle, dont 14 258 identités nouvelles. Elles décrivent la hauteur à l’égout et le pied du bâtiment ; les toitures non relevées restent approximatives. Les déclarations OSM prioritaires sont conservées.
- Les parties documentées de **9 bâtiments composites** deviennent visibles sans être englouties par une enveloppe pleine générique. Les emprises résiduelles restent identifiées comme non reconstituées ; aucun volume ou obstacle n’est inventé pour les combler.
- **26 toits pyramidaux et 15 dômes** des données livrées sont admissibles aux nouveaux profils paramétriques. Leur forme est inférée à partir des paramètres disponibles ; il ne s’agit pas d’un relevé architectural. Les toits à un pan et les cours intérieures restent préservés.
- Les profils **à deux pans et à croupes** exploitent les hauteurs OSM explicites et les contours complets compatibles. L’audit métropolitain trouve **9 toits à deux pans et l’Ombrière du Vieux-Port** nouvellement modélisables. Les pignons suivent le faîtage ; les couvertures ouvertes restent visibles du dessous. Les formes insuffisamment documentées restent approximatives.
- **72 voies couvertes ou intérieures** sont reclassées : les chaussées injustifiées au niveau du MNT sont retirées, avec conservation des recouvrements routiers valides. Les ouvrages sans altitude connue ne deviennent pas des routes plates.
- Le socle existant est préparé en **quatre couches vérifiables par cellule** : vecteurs, relief, surfaces et navigation. Les outils d’import, de préparation et d’assemblage permettent de produire des éditions supplémentaires sans les activer automatiquement dans la campagne.
- Les **51 809 cellules vectorielles métropolitaines** disposent aussi de leur navigation préparée, validée indépendamment avec le moteur historique et les segments OSM natifs. Les restrictions, accès et barrières sont conservés ou refusés prudemment. Cette préparation ne certifie pas les déplacements physiques et n’active pas de nouvelle campagne.
- Un diagnostic de fidélité distingue les sources OSM/IGN, les estimations et les zones encore inconnues. Le périmètre officiel des 92 communes est consultable dans l’espace de développement.
- Le survol distingue les paysages OSM : forêts, plages, roches, cultures et carrières. Les eaux intérieures sans altitude déclarée sont colorées sur le relief valide ; mers, ports et baies gardent leur cote visuelle conventionnelle de 0 m, qui n’est pas un relevé de marée.
- Un outil de **paquet portable vérifié** permet d’exporter, contrôler et réinstaller le cache métropolitain sans dépendances externes ; les données volumineuses restent hors Git.

L’ambiance cyberpunk et les sauvegardes v0.68 sont conservées. Les lumières de façade sont une interprétation artistique stable entre cellules. Le mode « Sans filtre » retire l’étalonnage coloré ; il ne supprime pas les lumières.

## Fidélité actuelle

Les coordonnées utilisent **Lambert-93 / EPSG:2154**, avec des unités en mètres, et le datum altimétrique NGF-IGN69. La campagne conserve **17 689 altitudes IGN échantillonnées à 25 m** ; le survol métropolitain utilise les rasters natifs IGN à **5 m**, éditions d’archives de décembre 2022. Les données absentes restent absentes : 71 secteurs de relief sont partiels. Ce pas ne garantit pas la précision des marches, trottoirs ou ouvrages.

Avant les ajouts v0.69, le socle original audité avait **500 objets bâtis sur 34 986** avec hauteur OSM déclarée ou appariement IGN, soit **1,4291 % des objets**, parties comprises. Le lot de 14 279 références du socle et les 299 391 appariements de l’édition métropolitaine améliorent ce point, sans mesurer la fidélité architecturale. Les hauteurs encore inconnues restent estimées par étages ou procéduralement. Cent voies sur les 7 723 du socle possèdent une largeur OSM déclarée ; la plupart des largeurs métropolitaines restent aussi estimées.

La Major conserve notamment environ **844,4 m² d’emprise résiduelle dont le volume reste inconnu**. Ces zones n’ont pas de volume, collision ou occlusion de bâtiment fabriqués. Une construction partiellement visible ne constitue donc pas un monument intégralement reproduit.

L’audit détaillé des 71 secteurs de relief partiels ne trouve aucun raster absent. Les 1 933 nœuds utiles manquants situés dans le contour restent à moins de 11,03 m de sa limite côtière ; les autres nœuds manquants sont hors contour. Les 92 destinations ont une altitude source disponible. Ces constats ne justifient aucun comblement artificiel du masque IGN.

[Documentation de la v0.69, commandes et limites](game/README_v69.md).
[État chiffré et empreintes de la livraison métropolitaine](game/data/v69/METROPOLE_DELIVERY.json).
[Exporter et réinstaller le cache vérifié](game/tools/metropole/README_world_bundle.md).

## Développer et vérifier

Les fichiers originaux v0.67 et leurs empreintes restent conservés. Les HTML, rapports de build et assets de `game/data/v69/world/` sont générés dans des chemins ignorés par Git.

```sh
python3 lancer.py --prepare-only
python3 lancer.py --verify
python3 game/tools/metropole/bootstrap.py --verify
python3 game/tools/serve_v74.py --no-browser
```

Pour les contrôles JavaScript, utiliser Node.js 18 ou plus récent :

```sh
node --test --test-concurrency=2 game/tests/v67/core.test.cjs game/tests/v68/*.test.cjs game/tests/v69/*.test.cjs game/tests/v70/*.test.cjs game/tests/v71/*.test.cjs game/tests/v72/*.test.cjs game/tests/v73/*.test.cjs game/tests/v74/*.test.cjs
python3 -m unittest discover -s game/tests/v70 -p 'test_*.py'
python3 -m unittest discover -s game/tests/v74 -p 'test_*.py'
```

Les contrôles propres à la version actuelle sont détaillés dans [README_v74.md](game/README_v74.md) ; les augmentations héritées dans [README_v70.md](game/README_v70.md), et les outils GIS facultatifs dans [README_v69.md](game/README_v69.md). Les tests des lanceurs historiques v0.71/v0.72/v0.73 visent leurs commandes respectives ; le lanceur partagé actuel est testé dans v0.74. Le contrôle historique Chromium avec Playwright reste disponible dans `game/tests/v68/browser_smoke.py`, avec `--version 0.69` et une URL de serveur pointant sur le HTML v0.69. Ces vérifications ne certifient ni une campagne humaine complète ni une reproduction métropolitaine 1:1.

## Développement guidé

Les contributions suivent les [consignes du projet](AGENTS.md). La [sélection des guides gamedev](docs/development/GAMEDEV_SKILLS.md) adapte `awesome-gamedev-agent-skills` au moteur WebGL 2 de Massilia, à ses données géographiques et à sa chaîne de reconstruction. La [procédure de validation](docs/development/VALIDATION.md) précise les contrôles à utiliser et les observations des éditions antérieures ; le guide v0.78 indique les contrôles courants.

## Sources

- **OpenStreetMap**, contributeurs OSM, ODbL 1.0 : extrait Marseille fourni, instantané déclaré du 18 septembre 2026, conservé pour la campagne ; extrait régional Geofabrik du **24 octobre 2026** pour les 51 809 cellules vectorielles métropolitaines, toutes acceptées par le validateur du moteur.
- **IGN — RGE ALTI**, Licence Ouverte 2.0 : échantillonnage historique à 25 m pour la campagne ; archives natives à **5 m des départements 13, 83 et 84**, éditions de décembre 2022, pour le survol métropolitain. Les NoData sont conservés ; la date précise des relevés n’est pas déclarée par ces reçus.
- **IGN BD TOPO**, Licence Ouverte 2.0 : les 14 279 correspondances du socle sont intégrées par une preuve compacte livrée dans le dépôt ; leur hauteur décrit l’égout du toit, pas son faîtage. Le rapport complet et un catalogue WFS séparé de 947 118 objets IGN intersectant le contour métropolitain sont conservés hors dépôt. L’activation de la nouvelle édition métropolitaine reste distincte des sauvegardes de campagne.
- **Etalab / INSEE / DGCL**, Licence Ouverte 2.0 : composition officielle des EPCI 2026, paquet `@etalab/decoupage-administratif` 6.0.0, référence AMP `200054807`. Cette source documente l’appartenance administrative. Un contour distinct de ces 92 communes a été acquis et contrôlé via l’API géographique ; son millésime géométrique n’est pas indiqué par le service.
