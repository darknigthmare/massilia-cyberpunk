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

## Guidage en campagne

Dans le panneau **Itinéraire**, la flèche indique la direction du passage menant au prochain secteur. Les huit directions suivent l’orientation de la caméra. La distance en ligne directe est calculée depuis le véhicule en conduite ou depuis la position du joueur à pied. Elle ne tient pas compte des obstacles ni des détours. La flèche disparaît si les coordonnées sont indisponibles.

Une fois sur place, le panneau **Objectif** indique l’interaction de l’appel ou de l’opération suivie, y compris le retour à la console. Ce guidage local concerne les interactions à pied. Il respecte la destination manuelle, le réglage du GPS et le suivi d’opération. Désactiver le planificateur masque le guidage. Aucun itinéraire ni état de mission supplémentaire n’est enregistré.

### Étapes en véhicule

Lorsqu’une livraison, une étape de conduite ou un point de course suivi doit être atteint au volant, l’arrivée à pied conserve la destination. Le GPS indique un véhicule routier disponible dans le secteur, puis propose une sortie autorisée dans les deux sens pour revenir au volant. Il compare les distances directes, sans garantir le chemin jusqu’au véhicule. Le changement de secteur en véhicule reste nécessaire pour valider l’étape. Les transitions désactivées et l’absence de passage confirmé sont signalées. Une destination saisie manuellement reste prioritaire.

Dans le rayon du passage suivi, le GPS compare l’axe de sortie au sens de déplacement du véhicule, marche arrière comprise. Il propose de tourner, de faire demi-tour ou de continuer. Dans le monde des missions, le bras de la caméra de poursuite raccourcit si la caméra risque de passer derrière la porte. La vue se redresse à mesure que le véhicule s’éloigne. Le moteur de conduite reste responsable de la transition et de la validation de l’étape.

En conduite, l’affichage routier rassemble la vitesse, le rapport, l’adhérence et la limite. Les informations de flotte restent visibles. L’affichage d’origine reprend la main si les instruments routiers sont désactivés ou en vol. À la descente, les indicateurs de conduite disparaissent.

## Textures de Marseille

- **Campagne** — Les [matières de campagne](src/v78/campaign-materials.js) différencient enrobé, pavage, trottoirs, chemins, espaces verts, enduits et soubassements. Un octet par sommet statique identifie le traitement. Le champ de bruit partagé occupe 87 381 octets avec ses niveaux de détail. Le relief visuel s’atténue entre 15 et 70 m. Le shader évite certains calculs de grain, de pluie et de joints lorsque leur contribution est nulle. Les dérivées des coordonnées restent calculées avant les branchements qui dépendent de la hauteur. Sous la pluie, les flaques restent ancrées au sol sur l’enrobé, les pavés et les trottoirs. Les reflets cyan et ambre dépendent de l’angle de vue et simulent un environnement urbain. La géométrie dynamique, les enseignes, les marquages routiers et les collisions gardent leurs traitements propres.
- **Survol** — Les [textures procédurales](src/v78/viewer-materials.js) sont calculées localement au démarrage. Le tableau de huit couches RG8 de 256 × 256 texels occupe 1 398 096 octets avec ses neuf niveaux de détail. L’envoi WebGL garde 36 octets par sommet en comprimant les normales. Les positions, les couleurs sources et les triangles d’inspection restent intacts. Les cellules entièrement hors du champ de vision ne sont pas dessinées.
- **Interprétation** — La cadence des volets et des encadrements reprend celle des fenêtres du modèle. Les 1 425 profils estimés par LiDAR orientent les rangs de tuiles selon la pente de chaque pan. Le motif utilise les distances mesurées sur la surface dans deux directions, parallèle et perpendiculaire à la crête en plan. Les deux pans partent du même faîtage, y compris quand celui-ci traverse plusieurs cellules. Une rangée de faîtières arrondies couvre la jonction sur les toits en tuiles. Le motif graphique répète 16 rouleaux et 12 rangs sur 4 m de côté. Les faîtières ont une largeur représentée de 26 cm et des joints tous les 40 cm. Les dimensions des tuiles, les enduits, les ouvertures décoratives, la lumière et le ciel sont des choix graphiques. Ils n’attestent ni les matériaux réels ni le nombre d’étages. Les textures augmentent le travail de rendu, notamment en émulation logicielle.

## Survol du centre et hauteurs estimées

Dans le **survol indépendant du centre embarqué**, la touche **I** indique l’origine de la hauteur et de l’altitude de base du bâtiment visé. Les 168 cellules couvrent 10,5 km². Les tables sont intégrées au survol, sans téléchargement au démarrage. La campagne, les collisions, le relief affiché, les routes, les sauvegardes et le cache des 92 communes restent inchangés.

### Couverture des sources

Les 34 986 identités OSM comprennent les parties de bâtiments. Chaque objet compte une fois dans le centre et une fois dans chaque cellule qu’il traverse. La colonne « avec LiDAR » ajoute aux appariements à l’égout les **estimations** fondées sur des retours classés en bâtiment. Elle exclut les quatre abris sous les arbres. La dernière colonne pondère ces mêmes objets par la surface des emprises découpées à la cellule.

| Périmètre | Égout IGN | Avec LiDAR au [commit 32de127](https://github.com/darknigthmare/massilia-cyberpunk/commit/32de1273ccde7923117d3604ab8ea1df4bd0ca76) | Avec LiDAR maintenant | Surface avec ces sources |
|---|---:|---:|---:|---:|
| Centre | 17 920 / 34 986 · 51,22 % | 25 657 / 34 986 · 73,34 % | 26 162 / 34 986 · 74,78 % | 69,91 % |
| Rue de Rome · E02-S05 | 345 / 378 · 91,27 % | 356 / 378 · 94,18 % | 363 / 378 · 96,03 % | 99,43 % |
| Le Camas · E05-S01 | 465 / 548 · 84,85 % | 513 / 548 · 93,61 % | 513 / 548 · 93,61 % | 98,59 % |
| Rue Saint-Pierre · E04-S02 | 571 / 632 · 90,35 % | 584 / 632 · 92,41 % | 588 / 632 · 93,04 % | 99,26 % |

Par rapport à [2bd3ae0](https://github.com/darknigthmare/massilia-cyberpunk/commit/2bd3ae009ae5d5a80ca5e0798830aa8471236c93), le centre gagne **34 profils sur 31 cellules**, dont sept à cheval sur deux cellules. Les 8 nouveaux toits à un pan et les 26 à deux pans avaient déjà une hauteur estimée. Le nombre de toitures en pente modélisées passe de 1 391 à **1 425 sur 8 242** (de 16,88 % à 17,29 %). On compte 371 toits à un pan, 1 053 à deux pans et un à deux niveaux. La couverture des hauteurs reste à 74,78 % dans le centre.

**Rue de Rome** conserve 363 objets couverts. Parmi les 18 estimations LiDAR, une cour présente deux niveaux distincts et quatre toits ont des profils à deux pans. Les 15 objets restants occupent 215,64 m² dans la cellule. Onze utilisent une estimation par surface, trois exploitent une partie du toit et un kiosque reprend la hauteur relative d’un voisin.

Ces pourcentages décrivent les sources disponibles. Le calcul des surfaces additionne les aires des fragments de chaque objet. Une superposition de deux objets OSM distincts contribue aux deux aires. Les hauteurs à l’égout indiquent le sommet des murs. Les toits plats à cette cote restent une approximation. Une référence IGN ancienne sans preuve d’égout est conservée et exclue des 17 920. Le compteur général du rendu inclut cette référence. Les hauteurs totales explicites OSM restent prioritaires.

Au Camas, 53 correspondances simples et un immeuble à six volumes complètent les 411 appariements existants. Parmi les 83 autres objets, 48 utilisent des estimations LiDAR, 30 une estimation locale par surface et quatre une estimation d’abri. Le dernier utilise les niveaux et le voisinage. Parmi les 5 111 couvertures ouvertes `wall=no` du centre, 65 se trouvent au Camas. Les supports, l’accès et les collisions ne se déduisent pas de cette indication.

### Appariements, terrain et limites

- **Contours** — © contributeurs [OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0, [extrait du 18 septembre 2026](data/v69/OSM_SOURCE_RECEIPT.json). Les chemins fermés du PBF sont reprojetés en Lambert-93. Le générateur contrôle l’ordre des nœuds et l’union des fragments préparés, même lorsque la découpe a laissé un contour de murs ouvert. Les emprises incomplètes sont écartées.
- **Égouts** — IGN BD TOPO, Licence Ouverte 2.0. Les [références de juin 2026](data/v69/building-height-matches.json.gz) sont conservées. Le [complément WFS](../scripts/centre_eaves.py) du 15 décembre 2026 couvre 49 744 bâtiments distincts, avec une marge autour du centre. Il ajoute 3 627 appariements directs, avec intersection sur union ≥ 90 % et marges dans les deux sens ≥ 15 points. Les références déjà employées, les parties et les cas ambigus sont protégés. Le modèle utilise la hauteur IGN et l’altitude minimale du sol NGF-IGN69 fournies par la source.
- **Îlot de la rue de Rome** — Le [contrôle local](../scripts/rome_eaves.py) ajoute 13 correspondances aux 3 627 précédentes. Il confirme les 15 mitoyennetés, écarte la cible et son identifiant RNB des témoins et vérifie les concurrents avant et après recalage. Les quatre emprises initialement sans source ont neuf témoins extérieurs à ce groupe. La translation médiane d’environ 1 m sert uniquement à comparer les sources. Le jeu conserve les coordonnées OSM. Après recalage, les recouvrements vont de 97,39 à 99,41 %. L’inspecteur donne la méthode IGN et la précision altimétrique indiquée (1 ou 2,5 m).
- **Place Castellane** — Les orthophotos IGN [2023](https://data.geopf.fr/wms-r?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS2023&STYLES=&CRS=EPSG%3A2154&BBOX=893506%2C6245906%2C893546%2C6245946&WIDTH=400&HEIGHT=400&FORMAT=image%2Fjpeg) et [2026](https://data.geopf.fr/wms-r?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS.RVB-EXPRESS.2026&STYLES=&CRS=EPSG%3A2154&BBOX=893506%2C6245906%2C893546%2C6245946&WIDTH=400&HEIGHT=400&FORMAT=image%2Fjpeg) montrent un réaménagement. Les retours de 2021 ne permettent pas d’attribuer une hauteur au [kiosque OSM 1323220765](https://www.openstreetmap.org/way/1323220765). Le modèle utilise 2,8 m d’après le [kiosque 69135715](https://www.openstreetmap.org/way/69135715) à environ 156 m, en conservant le sol local. Cette hypothèse est exclue des deux indicateurs.
- **Immeuble de neuf niveaux** — Pour [OSM 68983397](https://www.openstreetmap.org/way/68983397), l’union des six emprises IGN recouvre le contour OSM avec un rapport intersection sur union de 99,52 %. Le [découpage](../scripts/camas_volumes.py) prolonge les cinq limites communes jusqu’au bord OSM et conserve la cour. Les écarts au contour IGN de chaque partie restent bornés à 10 cm, une tolérance géométrique. Les hauteurs à l’égout varient de 21,1 à 29,9 m. Chaque partie peut être visée séparément. Les murs mitoyens n’affichent que la différence de niveau.
- **Toitures** — [LiDAR HD](https://www.data.gouv.fr/datasets/nuages-de-points-lidar-hd) et [modèle numérique de terrain](https://www.data.gouv.fr/datasets/mnt-lidar-hd) IGN, Licence Ouverte 2.0, acquisition de juin à octobre 2021, classement automatique IGN_AUTO_V5, édition du 14 mars 2025. La [liste des sources](../scripts/centre_lidar_sources.json) conserve URL, dates et SHA-256. Les 16 fichiers COPC livrent 482 615 414 points, contre 482 655 812 au catalogue. Le recalcul vérifie le nombre livré. Le bâti a pu changer entre les millésimes.
- **Estimation LiDAR** — Pour 7 942 emprises, la grille de 50 cm couvre l’intérieur après retrait de 75 cm. Une maille admissible comporte au moins deux points non synthétiques de classe 6, avec un écart vertical maximal de 1,5 m et un terrain valide. Au moins 12 mailles et 70 % des mailles intérieures doivent convenir. La médiane des altitudes moyennes par maille définit la hauteur absolue de référence du toit et la médiane du terrain sa base, au décimètre. La dispersion et la compatibilité avec les niveaux OSM sont contrôlées. Les masques de terrain du jeu restent actifs.
- **Petites emprises** — 299 objets de moins de 25 m² sans nombre de niveaux utilisent les points directs après un retrait de 20 cm. Il faut au moins 20 points de classe 6, au moins 70 % des retours et une enveloppe couvrant 55 % de l’intérieur. Au moins deux bandes de vol fournissent chacune cinq points et leurs médianes diffèrent au plus de 30 cm. L’écart entre les 10ᵉ et 90ᵉ percentiles reste inférieur ou égal à 80 cm.
- **Pentes** — Le [calcul du pan](../scripts/centre_planes.py) exige 48 mailles, 90 % de couverture intérieure, une pente de 10 à 60 % et un dénivelé de 0,65 à 5 m. L’écart absolu au 95ᵉ percentile est limité à 15 cm sur les mailles utilisées et à 18 cm en retirant chacun des quatre groupes de blocs de 2 m à tour de rôle. Ces seuils mesurent la cohérence du modèle avec le nuage de 2021. Le haut des murs et le toit utilisent le même plan en Lambert-93, y compris pour les 24 objets à cheval sur plusieurs cellules. Le relevé ne certifie ni la pente réelle ni les détails de toiture.
- **Deux pans** — Le [calcul des faîtages](../scripts/centre_gables.py) retient 1 053 toits sur 110 cellules. Il exige au moins 72 mailles utiles et 90 % de couverture intérieure. Il faut au moins 15 mailles et 20 % des observations par versant. Le calcul essaie d’abord une crête horizontale, puis deux plans indépendants. Au total, 958 toits utilisent le profil symétrique et 95 le profil à deux plans indépendants. Les pentes des versants doivent être comprises entre 10 et 60 %. Le dévers longitudinal de la crête est limité à 4 %. Chaque pente transversale peut s’écarter de la moyenne des deux pentes de 35 % au maximum. Chaque réajustement exclut un des quatre groupes de blocs de 2 m. La variation des gradients des deux plans doit rester inférieure ou égale à 0,03 et les erreurs sur les mailles écartées à 18 cm au 95ᵉ percentile. Les triangles et les murs suivent la même crête, y compris pour les 82 objets répartis sur plusieurs cellules. Rue de Rome, les objets OSM 69140344, 69122284, 69137191 et 69134825 bénéficient de ces profils.
- **Second ajustement** — Si le premier ajustement est rejeté, le calcul réessaie en donnant aux écarts de plus de 10 cm un poids proportionnel à leur valeur. Il conserve toutes les mailles et limite la recherche à 12 itérations. Chaque groupe de validation reste exclu de son propre ajustement. Les critères de contrôle sont les mêmes, sans pondération. Les 1 390 profils simples ou doubles antérieurs sont inchangés.
- **Deux niveaux rue de Rome** — Le [calcul spécifique à l’objet 69141487](../scripts/rome_step.py) distingue un plan bas et un pan incliné, sur une seule emprise OSM. Les 148 et 373 retours des deux groupes couvrent par leurs enveloppes respectives 90,3 % et 95,9 % des zones intérieures après retrait de 75 cm. Les hauteurs médianes estimées sont de 1,557 m et 4,062 m au-dessus du terrain. Chacune des trois bandes doit contenir au moins 25 observations de chaque niveau. La marche est perpendiculaire à la pente ajustée. La façade commune représente uniquement le dénivelé, sans mur à la limite de cellule.
- **Incertitude de la marche** — Les deux groupes de points sont définis sur l’ensemble des bandes. Pour chaque bande de vol écartée, les deux autres servent à recalculer la hauteur, la pente et la séparation. Dans chaque bande, au moins 85 % des points des deux groupes doivent être à 30 cm ou moins du modèle. Sur l’ensemble des retours de classe bâtiment, y compris cinq points hauts isolés, il faut au moins 90 % à 30 cm ou moins. Le contrôle donne 484 sur 526 (92,02 %). La bande 102 donne 162 sur 190 (85,26 %) dans les deux groupes et 162 sur 195 (83,08 %) avec les cinq points isolés. Son erreur au 95ᵉ percentile atteint 2,27 m. La position de la marche reste incertaine. Cet objet compte une fois comme estimation LiDAR à deux niveaux, sans référence d’égout et sans certification d’exactitude.
- **Indices partiels rue de Rome** — Les [trois estimations](../scripts/rome_partial.py) restent hors couverture. Le jeu extrapole toujours le plan dominant de 69130309 à son contour (7,223 m). Sur [69141985](../scripts/rome_patch.py), un pan à 33,72 % occupe 31,58 m² sur 59,04 m². Dans la partie intérieure de ce pan, 626 des 631 retours sont classés en bâtiment. Le contrôle réajuste la pente et la limite en masquant chaque bande de vol à tour de rôle. Il donne 628 retours sur 634 à 30 cm ou moins, toutes classes confondues du côté estimé par les deux autres bandes. Le reste du toit est prolongé horizontalement à la cote de la coupure. La médiane de 24,03 m NGF concerne le groupe dominant.
- **Annexe OSM 69138504** — Les [observations de l’annexe](../scripts/rome_edge.py) proviennent de la dalle IGN 0893-6246. Sur les 2 794 retours à plus de 75 cm des bords, 1 461 sont classés en bâtiment. Le groupe haut (392 retours) se trouve à moins de 1,25 m du bord mitoyen et prolonge la pente de 69129145 sur les trois bandes de vol. Le calcul l’écarte, puis retient une voix par maille de 50 cm parmi les 1 069 retours bas. Les 219 mailles donnent une médiane à 29,00 m NGF. Le terrain médian sous ces points est à 23,736 m NGF. La hauteur affichée passe de 15,40 à 5,264 m. Lors du retrait successif des bandes, 1 037 des 1 069 retours du groupe bas sont à 1 m ou moins de la médiane des deux autres bandes. L’enveloppe convexe couvre 86,5 % du noyau, mais englobe des zones peu renseignées. L’attribution du toit et la forme réelle restent incertaines.
- **Abris du Camas** — Les quatre couvertures passent de 2,7 à 2,5 m. Les 284 retours compatibles sont classés en **végétation haute**. La planéité, l’accord entre deux bandes et l’absence de retours voisins dans la même tranche de hauteur étayent cette interprétation incertaine. L’inspecteur indique sa limite. Les 24 autres abris admissibles du centre restent schématiques à 2,7 m.
- **Repli local** — La [table de voisinage](../scripts/centre_heights.py) contient toujours 17 698 prédictions. Après priorité aux nouvelles sources, 6 846 sont utilisées. Le modèle prend la médiane de 21 références proches de même type et nombre de niveaux, ou de même classe d’aire sans niveaux déclarés. Les classes retenues comptent au moins 30 témoins et réduisent de plus de 10 % l’erreur absolue moyenne en excluant les cellules communes. Au Camas, tenu à l’écart de la sélection, elle passe de 4,779 à 2,144 m sur 372 références masquées. Ce test ne mesure pas l’erreur réelle sur les bâtiments restants.

### Reproduire les contrôles

Après préparation du jeu, lancer depuis la racine avec Python standard et Node.js.

```sh
python3 -B scripts/centre_fidelity.py
python3 -B scripts/centre_fidelity.py --compare 2bd3ae0
python3 -B scripts/centre_heights.py
python3 -B -m unittest discover -s scripts -p 'test_*.py'
node scripts/centre_render.cjs
```

Le rapport classe les secteurs selon les deux indicateurs. Pour chaque cellule prioritaire, il signale la plus grande emprise qui reste sans hauteur suffisamment documentée et sa part de la surface restante.

Avec `--compare`, le script lit les trois tables de la révision Git locale indiquée, sans modifier le répertoire de travail. Cette révision doit utiliser le même inventaire du centre. Le rapport chiffre la progression en points de pourcentage et donne les nombres d’objets ajoutés et retirés pour chaque indicateur. Il utilise le nombre de toits LiDAR propre à chaque version pour les pentes. Un changement de profil sur un même objet déjà compté ne change pas la couverture. Le rapport simple fonctionne sans Git.

Le contrôle de rendu parcourt les 168 cellules, vérifie les sources réellement utilisées et les hauteurs des fragments. Avec Playwright, Chromium et le serveur du jeu sur le port 8765, `node game/tests/v78/browser_centre.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html` vérifie vingt et une visées dans le survol natif, dont deux niveaux de cour et deux volumes du même immeuble.

Pour les contrôles géographiques optionnels, installer les [dépendances SIG](tools/metropole/requirements.txt) et `laspy==2.7.0` avec `lazrs==0.9.0` dans un environnement Python séparé. Les fichiers de cache restent en dehors du dépôt. Prévoir plus de 3,2 Go de téléchargements et plusieurs Go de mémoire pour un recalcul complet.

```sh
python3 -B -m unittest discover -s scripts/gis_tests -p 'test_*.py'
python3 -B scripts/check_centre_roofs.py
python3 -B scripts/check_camas.py --export-missing /tmp/Camas-83.geojson
python3 -B scripts/check_camas.py --cell V52-MC-E04-S02
python3 -B scripts/check_camas.py --cell V52-MC-E02-S05 --export-unresolved /tmp/Rome-15.geojson
python3 -B scripts/centre_eaves.py --cache /tmp/massilia-wfs --download
python3 -B scripts/centre_lidar.py --cache /tmp/massilia-lidar --wfs-cache /tmp/massilia-wfs --download --gable-errors /tmp/erreurs-toits.json
python3 -B scripts/rome_partial.py --cache /tmp/massilia-lidar
```

Les générateurs comparent les tables à l’octet par défaut. Retirer `--download` pour rejouer les contrôles hors ligne et utiliser `--write` pour régénérer les modules avant reconstruction. Une modification des sources distantes peut empêcher de retrouver les empreintes publiées.

L’option facultative `--gable-errors` écrit un **nouveau fichier** de comparaison. Chaque ligne par identifiant OSM contient le nombre de mailles, les sommes des écarts absolus en mètres (toit plat puis deux pans) et leurs moyennes dans le même ordre. Pour chaque groupe de blocs de 2 m, on recalcule la médiane et le profil sans ce groupe, puis on mesure les écarts sur les mailles écartées. Sur les 269 133 mailles des 1 053 toits retenus, l’écart absolu moyen pondéré par maille passe de 46,87 cm à 3,78 cm. Pour les 26 nouveaux profils à deux pans, les 8 692 mailles donnent respectivement 50,96 cm et 4,99 cm. Les contrôles ont aussi servi à sélectionner les toitures. Ce résultat mesure la cohérence avec le LiDAR de 2021 sur cette sélection. La précision actuelle de chaque bâtiment reste à vérifier indépendamment.

Le contrôle complet `check_centre_roofs.py` rassemble les fragments des 11 891 objets du centre ayant reçu une hauteur via ces compléments. Sur les 168 cellules, les 72 952 triangles supérieurs ont la cote du modèle et les 11 891 contours réunis correspondent à leur chemin OSM complet. Le rapport intersection sur union minimal vaut 0,999993948. Le contrôle porte sur la fidélité numérique de la conversion et du rendu.

Le contrôle des trois cellules totalise 1 558 comparaisons. Il compare l’union des faces supérieures rendues aux contours OSM découpés à la cellule, contrôle les chevauchements et impose un rapport intersection sur union ≥ 0,999 et une distance de Hausdorff discrète ≤ 1 mm. Ces seuils vérifient la conversion numérique. La précision réelle des sources, des façades, du faîtage et des accès reste inconnue. Les exports exigent un nom libre et conservent les contours **entiers** et l’origine du modèle. `--export-missing` inclut tous les objets estimés sans égout apparié. `--export-unresolved` écarte aussi les estimations LiDAR complètes et conserve les indices partiels. Rue de Rome, il reste ainsi 15 objets sur 33.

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

## Validation des toitures, des matières et du guidage

Après préparation, ces tests couvrent les deux rendus, les raccords, les passages et les interactions locales. Les trois derniers utilisent le serveur du jeu sur le port 8765, Chromium et Playwright.

```sh
python3 -B -m unittest discover -s game/tests/v78 -p 'test_*.py'
node --test --test-concurrency=2 game/tests/v78/*.test.cjs
node game/tests/v78/browser_guidance.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html
node game/tests/v78/browser_port.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html
node game/tests/v78/browser_centre.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html
```

Le scénario de guidage place la moto à chaque passage pour tester les indications de direction. Le [scénario de conduite du Port](tests/v78/browser_port.cjs) place la moto à l’arrêt une seule fois, à 12 m de NM-0031, après avoir sélectionné le premier point à pied. Il envoie W pour avancer puis S pour freiner et revenir en marche arrière. La simulation progresse par pas de 1/60 s. Les deux franchissements doivent garder la même moto, valider uniquement le retour et afficher le point 2/4, sans collision. Ce contrôle concerne le monde des missions et laisse le reste de la course à vérifier.

## Validation de la livraison initiale v0.78

Lire [AGENTS.md](../AGENTS.md), les propriétaires des systèmes et [VALIDATION.md](../docs/development/VALIDATION.md). Les résultats propres à cette édition sont consignés dans [FEATURE_REPORT.json](data/v78/FEATURE_REPORT.json) : **1 155 tests réussis** (725 JavaScript et 430 Python), sans échec ni saut dans les résultats finaux. Les **29 étapes navigateur** sur trois profils neufs (18 campagne, 7 survol, 4 monde ; 27 noms distincts) sont liées aux sources et scripts réels. Les quatre fichiers HTML/rapports testés sont exactement retrouvés par la préparation complète ; aucun ancien PASS n’est substitué à une exécution courante.

Les 21 builders sont reconstruits puis vérifiés. Les 160 sources parentes et 36 livrables hérités restent identiques. La vérification n’a modifié aucun des 917 fichiers surveillés ni des 148 fichiers de bytecode. Une copie isolée de 216 fichiers, sans Git ni cache world/AMP copié, vérifie 5 payloads et 27 originaux puis régénère 168 cellules/673 fichiers par le bootstrap stdlib avec les imports GIS bloqués. Les 196 entrées transitives et les deux HTML/deux rapports78 sont identiques au canonique. Le lancement HTTP depuis le reçu vérifié sert les deux HTML sans relancer de builder.

```sh
node --test game/tests/v78/*.test.cjs
python3 -B -m unittest discover -s game/tests/v78 -p 'test_*.py'
```

Les 60 cas Python de la v0.78 ont été exécutés par sous-suites (44 infrastructure et 16 fonctionnalités). Les suites historiques 71–77 utilisent leurs lanceurs exacts en mémoire, avec les références Git indiquées dans le rapport. Node 24.19.0 et Python 3.12.14 sont les versions exécutées ; le jeu conserve son minimum documenté Python 3.11+.

Les drivers facultatifs `browser_gameplay.cjs`, `browser_viewer.cjs` et `browser_world.cjs` partagent les options `--url`, `--chromium` et `--output`. Les profils de test sont jetables, les poses/ressources/états préparés déclarés. La couture positive utilise un taxi source et un portail vérifié avec pose préparée ; elle ne constitue pas une conduite continue. Les fautes de rollback sont des tests du contrat natif55/58, distincts du navigateur normal.

Captures : Playwright 1.62.1 / Chromium 154 / SwiftShader,1280 × 720. Elles ne mesurent pas un GPU joueur et ne constituent pas une campagne humaine. Le repli navigateur sans cache AMP n’est pas rejoué dans cette édition ; sa reconstruction stdlib l’est. Les preuves et diagnostics intermédiaires restent hors Git sous `/workspace/massilia-geodata-generated/validation-v78-2026-11-09`. La restauration dans une nouvelle machine cloud n’est pas indépendamment vérifiée.
