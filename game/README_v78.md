# v0.78 — Parcours, actions et monde

Cette édition poursuit la v0.77 publiée et conserve l’ambiance cyberpunk méditerranéenne de Massilia. Les producteurs 66–77 restent gelés.

## Lancer

Python 3.11+ et un navigateur WebGL 2 suffisent pour jouer depuis une copie complète du dépôt.

```sh
python3 lancer.py --prepare-only
python3 lancer.py --verify
python3 lancer.py --no-browser
```

Sous Windows, utiliser `LANCER_JEU.cmd`. La préparation du jeu livré ne télécharge pas de données géographiques. Les outils GIS et Node.js restent facultatifs pour jouer. Après préparation, `python3 game/tools/serve_v78.py --no-browser --port 8790` sert la campagne et le survol courants.

## Portée

La campagne physique conserve 168 cellules et 10,5 km² du centre. Le survol indépendant utilise les données installées des 92 communes ; une copie Git seule annonce le centre partiel. Le cache métropolitain lourd reste hors Git. La restitution architecturale complète à 1:1 et la traversée physique de toute la métropole restent à réaliser.

Les changements de parcours des missions du monde conceptuel sont du level design ; ils ne déplacent pas les coordonnées ou les routes réelles. Les formes interprétées restent identifiées comme telles et les inconnues ne deviennent pas des relevés.

## Survol du centre et hauteurs estimées

Dans le **survol indépendant du centre embarqué**, la touche **I** indique l’origine de la hauteur et de l’altitude de base du bâtiment visé. Les 168 cellules couvrent 10,5 km². Les tables sont intégrées au survol, sans téléchargement au démarrage. La campagne, les collisions, le relief affiché, les routes, les sauvegardes et le cache des 92 communes restent inchangés.

### Couverture des sources

Les 34 986 identités OSM comprennent les parties de bâtiments. Chaque objet compte une fois dans le centre et une fois dans chaque cellule qu’il traverse. La colonne « avec LiDAR » ajoute aux appariements à l’égout les **estimations** fondées sur des retours classés en bâtiment. Elle exclut les quatre abris sous les arbres. La dernière colonne pondère ces mêmes objets par la surface des emprises découpées à la cellule.

| Périmètre | Égout IGN avant | Égout IGN actuel | Avec LiDAR | Surface avec ces sources |
|---|---:|---:|---:|---:|
| Centre | 14 279 / 34 986 · 40,81 % | 17 907 / 34 986 · 51,18 % | 25 657 / 34 986 · 73,34 % | 68,91 % |
| Rue Saint-Pierre · E04-S02 | 471 / 632 · 74,53 % | 571 / 632 · 90,35 % | 584 / 632 · 92,41 % | 98,25 % |
| Rue de Rome · E02-S05 | 249 / 378 · 65,87 % | 334 / 378 · 88,36 % | 356 / 378 · 94,18 % | 96,56 % |
| Le Camas · E05-S01 | 411 / 548 · 75,00 % | 465 / 548 · 84,85 % | 513 / 548 · 93,61 % | 98,59 % |

Ces pourcentages décrivent les sources disponibles. Le calcul des surfaces additionne les aires des fragments de chaque objet. Une superposition de deux objets OSM distincts contribue aux deux aires. Les hauteurs à l’égout indiquent le sommet des murs. Les toits plats à cette cote restent une approximation. Une référence IGN ancienne sans preuve d’égout est conservée et exclue des 17 907. Le compteur général du rendu inclut cette référence. Les hauteurs totales explicites OSM restent prioritaires.

Au Camas, 53 correspondances simples et un immeuble à six volumes complètent les 411 appariements existants. Parmi les 83 autres objets, 48 utilisent des estimations LiDAR, 30 une estimation locale par surface et quatre une estimation d’abri. Le dernier utilise les niveaux et le voisinage. Parmi les 5 111 couvertures ouvertes `wall=no` du centre, 65 se trouvent au Camas. Les supports, l’accès et les collisions ne se déduisent pas de cette indication.

### Appariements, terrain et limites

- **Contours** — © contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0, [extrait du 18 septembre 2026](data/v69/OSM_SOURCE_RECEIPT.json). Les chemins fermés du PBF sont reprojetés en Lambert-93. Le générateur contrôle l’ordre des nœuds et l’union des fragments préparés, même lorsque la découpe a laissé un contour de murs ouvert. Les emprises incomplètes sont écartées.
- **Égouts** — IGN BD TOPO, Licence Ouverte 2.0. Les [références de juin 2026](data/v69/building-height-matches.json.gz) sont conservées. Le [complément WFS](../scripts/centre_eaves.py) du 15 décembre 2026 couvre 49 744 bâtiments distincts, avec une marge autour du centre. Il ajoute 3 627 appariements directs, avec intersection sur union ≥ 90 % et marges dans les deux sens ≥ 15 points. Les références déjà employées, les parties et les cas ambigus sont protégés. Le modèle utilise la hauteur IGN et l’altitude minimale du sol NGF-IGN69 fournies par la source.
- **Immeuble de neuf niveaux** — Pour [OSM 68983397](https://www.openstreetmap.org/way/68983397), l’union des six emprises IGN recouvre le contour OSM avec un rapport intersection sur union de 99,52 %. Le [découpage](../scripts/camas_volumes.py) prolonge les cinq limites communes jusqu’au bord OSM et conserve la cour. Les écarts au contour IGN de chaque partie restent bornés à 10 cm, une tolérance géométrique. Les hauteurs à l’égout varient de 21,1 à 29,9 m. Chaque partie peut être visée séparément. Les murs mitoyens n’affichent que la différence de niveau.
- **Toitures** — [LiDAR HD](https://www.data.gouv.fr/datasets/nuages-de-points-lidar-hd) et [modèle numérique de terrain](https://www.data.gouv.fr/datasets/mnt-lidar-hd) IGN, Licence Ouverte 2.0, acquisition de juin à octobre 2021, classement automatique IGN_AUTO_V5, édition du 14 mars 2025. La [liste des sources](../scripts/centre_lidar_sources.json) conserve URL, dates et SHA-256. Les 16 fichiers COPC livrent 482 615 414 points, contre 482 655 812 au catalogue. Le recalcul vérifie le nombre livré. Le bâti a pu changer entre les millésimes.
- **Estimation LiDAR** — Pour 7 745 emprises, la grille de 50 cm couvre l’intérieur après retrait de 75 cm. Une maille admissible comporte au moins deux points non synthétiques de classe 6, avec un écart vertical maximal de 1,5 m et un terrain valide. Au moins 12 mailles et 70 % des mailles intérieures doivent convenir. La médiane des altitudes moyennes par maille définit le dessus du modèle et la médiane du terrain sa base, au décimètre. La dispersion et la compatibilité avec les niveaux OSM sont contrôlées. Cinq petites annexes du Camas utilisent des points directs sur au moins deux bandes de vol, avec contrôle de la couverture spatiale. Les masques de terrain du jeu restent actifs.
- **Abris du Camas** — Les quatre couvertures passent de 2,7 à 2,5 m. Les 284 retours compatibles sont classés en **végétation haute**. La planéité, l’accord entre deux bandes et l’absence de retours voisins dans la même tranche de hauteur étayent cette interprétation incertaine. L’inspecteur indique sa limite. Les 24 autres abris admissibles du centre restent schématiques à 2,7 m.
- **Repli local** — La [table de voisinage](../scripts/centre_heights.py) contient toujours 17 698 prédictions. Après priorité aux nouvelles sources, 7 141 sont utilisées. Le modèle prend la médiane de 21 références proches de même type et nombre de niveaux, ou de même classe d’aire sans niveaux déclarés. Les classes retenues comptent au moins 30 témoins et réduisent de plus de 10 % l’erreur absolue moyenne en excluant les cellules communes. Au Camas, tenu à l’écart de la sélection, elle passe de 4,779 à 2,144 m sur 372 références masquées. Ce test ne mesure pas l’erreur réelle sur les bâtiments restants.

### Reproduire les contrôles

Après préparation du jeu, lancer depuis la racine avec Python standard et Node.js.

```sh
python3 -B scripts/centre_fidelity.py
python3 -B scripts/centre_heights.py
python3 -B -m unittest discover -s scripts -p 'test_*.py'
node scripts/centre_render.cjs
```

Le rapport classe les secteurs selon les deux indicateurs. Le contrôle de rendu parcourt les 168 cellules, vérifie les sources réellement utilisées et les hauteurs des fragments. Avec Playwright, Chromium et le serveur du jeu sur le port 8765, `node game/tests/v78/browser_centre.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html` vérifie dix visées dans le survol natif, dont deux sur le même immeuble.

Pour les contrôles géographiques optionnels, installer les [dépendances SIG](tools/metropole/requirements.txt) et `laspy==2.7.0` avec `lazrs==0.9.0` dans un environnement Python séparé. Les fichiers de cache restent en dehors du dépôt. Prévoir plus de 3,2 Go de téléchargements et plusieurs Go de mémoire pour un recalcul complet.

```sh
python3 -B -m unittest discover -s scripts/gis_tests -p 'test_*.py'
python3 -B scripts/check_centre_roofs.py
python3 -B scripts/check_camas.py --export-missing /tmp/Camas-83.geojson
python3 -B scripts/check_camas.py --cell V52-MC-E04-S02
python3 -B scripts/check_camas.py --cell V52-MC-E02-S05
python3 -B scripts/centre_eaves.py --cache /tmp/massilia-wfs --download
python3 -B scripts/centre_lidar.py --cache /tmp/massilia-lidar --wfs-cache /tmp/massilia-wfs --download
```

Les générateurs comparent les tables à l’octet par défaut. Retirer `--download` pour rejouer les contrôles hors ligne et utiliser `--write` pour régénérer les modules avant reconstruction. Une modification des sources distantes peut empêcher de retrouver les empreintes publiées.

Le contrôle complet `check_centre_roofs.py` rassemble les fragments des 11 382 objets modifiés depuis le survol précédent. Sur les 168 cellules, les 64 368 triangles supérieurs ont la cote du modèle et les 11 382 contours réunis correspondent à leur chemin OSM complet. Le rapport intersection sur union minimal vaut 0,999994982. Le contrôle porte sur la fidélité numérique de la conversion et du rendu.

Le contrôle des trois cellules totalise 1 558 comparaisons. Il compare l’union des faces supérieures rendues aux contours OSM découpés à la cellule, contrôle les chevauchements et impose un rapport intersection sur union ≥ 0,999 et une distance de Hausdorff discrète ≤ 1 mm. Ces seuils vérifient la conversion numérique. La précision réelle des sources, des façades, du faîtage et des accès reste inconnue. L’export optionnel exige un nom libre et conserve les contours **entiers** sans égout apparié et l’origine du modèle, y compris pour les estimations LiDAR.

## Toitures renseignées dans OSM

Six toitures `pyramidal` disposant de hauteurs explicites restaient plates dans le survol : de petits retraits du contour faisaient échouer la condition de convexité. Un cadre convexe dérivé est maintenant admis si les deux contours complets restent à moins de 1 cm l’un de l’autre. Le profil est découpé sur le domaine source ; les emprises, cours et positions horizontales des murs ne sont pas remplacées par ce cadre.

Les hauteurs totales, hauteurs de toit, `min_height` et bases NGF restent celles du modèle source. Le toit et le haut des murs suivent le profil interprété. La borne de 1 cm est horizontale ; elle n’est ni une précision de relevé ni une borne verticale. Le profil pyramidal et son sommet restent explicitement interprétés dans l’inspecteur **I**. Relief, références IGN, routes et NAV sont conservés.

## Escortes et run Port

L’acheminement des trois escortes45 utilise le graphe routier existant, au lieu d’un trajet pouvant passer par le métro. Le bouton « Tracer » des appels actifs vise la destination de livraison pour les escortes. Le système natif ne possède pas d’état de passager ou de prise en charge distinct : cette édition aligne le guidage sur son objectif existant, sans ajouter un tel mécanisme. La destination GPS personnelle reste protégée pendant les transitions automatiques.

Le run Port arrive désormais dans `corniche-exterior`, rue existante compatible avec les véhicules, au lieu du pont supérieur `corniche-route` sans liaison automobile connue. C’est une adaptation explicite du parcours dans le monde conceptuel ; aucun alias géographique ou raccord réel n’est créé. Les sept autres parcours restent inchangés. Les refus de tracé et de lancement expliquent leur cause.

## Dégagement de chambre

Le dégagement d’une arme enrayée pouvait s’achever après un changement de zone. L’action conserve son propriétaire30, ses 0,9 seconde et son usure native de 0,6 ; elle est annulée si l’arme, la fiche de condition associée, la scène ou la partie deviennent incompatibles, ou lors d’un décès, d’une récupération, de conduite ou de passage cyber. Une pause normale conserve le temps restant.

L’import direct37 réinitialise cette action temporaire. Le transfert groupé64 la refuse lorsqu’elle est active, comme les autres canaux occupés. Munitions, dégâts et domaines de sauvegarde restent chez leurs propriétaires existants.

## Échec d’une couture

Le transfert métrique55 disposait d’un rollback incomplet : une erreur pouvait laisser une voiture dans les deux cellules avec les coordonnées de destination, ou conserver le verrou lorsque le snapshot initial échouait. La correction vise la cohérence de la scène physique et la libération du verrou. Les tests injectent explicitement des fautes aux frontières du propriétaire ; ils ne décrivent pas un trajet ayant naturellement provoqué une panne.

La compensation persistante utilise les propriétaires natifs et reste limitée par une éventuelle erreur durable de stockage. Elle ne constitue pas une annulation globale des visites, découvertes et récompenses gérées par les autres systèmes.

## Validation

Lire [AGENTS.md](../AGENTS.md), les propriétaires des systèmes et [VALIDATION.md](../docs/development/VALIDATION.md). Les résultats propres à cette édition sont consignés dans [FEATURE_REPORT.json](data/v78/FEATURE_REPORT.json) : **1 155 tests réussis** (725 JavaScript et 430 Python), sans échec ni saut dans les résultats finaux. Les **29 étapes navigateur** sur trois profils neufs (18 campagne, 7 survol, 4 monde ; 27 noms distincts) sont liées aux sources et scripts réels. Les quatre fichiers HTML/rapports testés sont exactement retrouvés par la préparation complète ; aucun ancien PASS n’est substitué à une exécution courante.

Les 21 builders sont reconstruits puis vérifiés. Les 160 sources parentes et 36 livrables hérités restent identiques. La vérification n’a modifié aucun des 917 fichiers surveillés ni des 148 fichiers de bytecode. Une copie isolée de 216 fichiers, sans Git ni cache world/AMP copié, vérifie 5 payloads et 27 originaux puis régénère 168 cellules/673 fichiers par le bootstrap stdlib avec les imports GIS bloqués. Les 196 entrées transitives et les deux HTML/deux rapports78 sont identiques au canonique. Le lancement HTTP depuis le reçu vérifié sert les deux HTML sans relancer de builder.

```sh
node --test game/tests/v78/*.test.cjs
python3 -B -m unittest discover -s game/tests/v78 -p 'test_*.py'
```

Les 60 cas Python de la v0.78 ont été exécutés par sous-suites (44 infrastructure et 16 fonctionnalités). Les suites historiques 71–77 utilisent leurs lanceurs exacts en mémoire, avec les références Git indiquées dans le rapport. Node 24.19.0 et Python 3.12.14 sont les versions exécutées ; le jeu conserve son minimum documenté Python 3.11+.

Les drivers facultatifs `browser_gameplay.cjs`, `browser_viewer.cjs` et `browser_world.cjs` partagent les options `--url`, `--chromium` et `--output`. Les profils de test sont jetables, les poses/ressources/états préparés déclarés. La couture positive utilise un taxi source et un portail vérifié avec pose préparée ; elle ne constitue pas une conduite continue. Les fautes de rollback sont des tests du contrat natif55/58, distincts du navigateur normal.

Captures : Playwright 1.62.1 / Chromium 154 / SwiftShader,1280 × 720. Elles ne mesurent pas un GPU joueur et ne constituent pas une campagne humaine. Le repli navigateur sans cache AMP n’est pas rejoué dans cette édition ; sa reconstruction stdlib l’est. Les preuves et diagnostics intermédiaires restent hors Git sous `/workspace/massilia-geodata-generated/validation-v78-2026-11-09`. La restauration dans une nouvelle machine cloud n’est pas indépendamment vérifiée.
