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

## Escale

Dans l’accueil, **Escale** ouvre la rue Saint-Jacques à Marseille, au guidon de la Cigale RR. Depuis la campagne en pause, **Atlas • 92 communes → Escale au sol** permet de partir de la commune sélectionnée. L’exploration libre est possible avant et après le contrat. Les trois modes de déplacement utilisent le même terrain et les mêmes emprises de collision.

- Appuyer sur **E** à l’arrêt près de la personne qui porte le colis. Suivre la ligne cyan et franchir les balises dans l’ordre, dans un rayon de 4 m. À la balise orange, freiner près du destinataire et appuyer sur **E** pour livrer. Une paroi entre le contact et le joueur empêche la remise. Le délai est indicatif.
- Conduire avec **ZQSD**, **WASD** ou les **flèches**. **Maj** donne la pleine accélération ou permet de courir. **Espace** freine. Faire glisser la vue pour regarder autour de soi. En véhicule, maintenir **C** pour regarder derrière soi. Relâcher **C** pour retrouver la vue de conduite. Les commandes et le radar conservent leur orientation. **Son** active le moteur, le roulage, les pas et les confirmations sonores.
- À l’arrêt, **V** alterne entre la Cigale, le coupé et la marche si le gabarit passe. Un changement pendant une livraison classe le temps en mode mixte. **R** relance le trajet. **M** ou **Échap** ouvre la carte et suspend les déplacements, y compris ceux des passants et des voitures.
- Dans la carte, **A** indique la prise en charge et **B** la remise. Choisir une commune pour prévisualiser son parcours. Un repère personnel rose permet de retrouver un lieu sur le radar. Sa distance est mesurée à vol d’oiseau. Le repère disparaît au prochain départ.
- **H** salue à pied et klaxonne en véhicule. Les personnes à proximité peuvent réagir. Pour décrocher **Sans accroc**, respecter les feux et éviter les chocs, les contrôles de vitesse et les coups de klaxon pendant le transport. Le salut à pied reste permis.
- Les meilleurs temps utilisent uniquement la clé locale `massilia.escale78.scores.v1` si le navigateur autorise le stockage. La position et le colis disparaissent en quittant Escale. La sauvegarde de campagne reste indépendante.

Chaque [contrat](src/v78/escale-delivery.js) a son propre récit, contact et colis fictifs. Chaque [trajet](data/v78/escale-routes.json) suit un tronçon d’une voie OpenStreetMap nommée. Les 92 départs totalisent **46,236 km** en plan, de 289 à 799 m. Les 2 522 segments gardent une bande libre de 2,20 m de chaque côté dans le modèle de collision. Les trajets évitent notamment les autoroutes, ponts et tunnels signalés, et respectent le sens unique du tronçon retenu. Il ne s’agit pas d’un service de navigation.

### Profil du sol

Sur **M → Livraison**, faites glisser le curseur sous la carte ou utilisez les touches de direction après avoir sélectionné le profil au clavier. **Début** et **Fin** lisent les deux extrémités. À l’ouverture, le curseur se place sur la projection du joueur sur la ligne de livraison si elle est proche. Pour comparer une autre commune, le profil démarre en A. Le sélecteur n’agit ni sur le véhicule ni sur l’avancement du contrat.

L’indicateur **Sol IGN** du tableau de bord donne l’altitude du terrain sur la ligne en mètres NGF et sa variation 40 m plus loin. La variation disparaît près de B. L’indicateur est masqué pendant les marches de reconnaissance, sur petit écran et hors du couloir du contrat. La mention « modèle » correspond à la hauteur simulée par la grille régionale.

Les [92 profils](data/v78/escale-altitude.json) couvrent 46,236 km, avec 10 031 points à 5 m d’intervalle au maximum. Ils gardent les 2 614 sommets des parcours. La source est le modèle numérique de terrain RGE ALTI de l’IGN, en Lambert-93 et NGF-IGN69. Les réponses du service WMS ont été demandées avec un pas de 1 m. La résolution effective et la précision d’un levé à 1 m ne sont pas garanties. Sur les 10 031 valeurs, 1 354 correspondent à des centres de pixels du service et 8 677 sont interpolées. Aucune valeur manquante sur cette livraison. Le profil de terrain nu peut diverger de la chaussée, notamment sur les ponts ou dans les tunnels. La grille de surface 3D Copernicus, les pentes physiques et les collisions conservent leurs données propres.

### Radio libre

Après la prise du colis, deux habitants peuvent confier à la radio locale les deux volets d’un récit fictif. La participation est facultative. Les volontaires sont des passants ordinaires, distincts des contacts de livraison. Les [92 récits](src/v78/escale-voices.js) comportent 184 répliques distinctes, à raison de deux par commune. À Marseille, une borne de paie exige la voix d’avant l’implant. À Aix, une fontaine a perdu sa note.

- Approchez un passant signalé en violet, à pied ou à bord d’un véhicule. À **8 m au maximum**, arrêtez-vous et appuyez une fois sur **F** ou sur le bouton **Écouter**. Le passant s’immobilise, se tourne et lève son terminal.
- Restez à l’arrêt pendant **1,6 seconde**. Une perte de portée, une voiture entre vous, un mur, un mouvement ou un contrôle de police interrompent la prise en cours. Les témoignages déjà recueillis restent disponibles pendant ce contrat.
- Après deux prises auprès de personnes différentes, remettez le colis avec **E**. La remise valide une seule transmission. La carte conserve la mention **Radio libre** par commune et le compteur des communes servies. Après une transmission, ouvrez **M → Livraison** et choisissez **Relire les deux témoignages** dans cette commune. Un ancien record Radio libre permet de lire la version actuelle du récit. Le texte et les prénoms ne sont pas ajoutés à la sauvegarde. Le meilleur temps avec les deux prises reste dans la clé de records d’Escale. Les dialogues sont affichés en texte et accompagnés de signaux sonores si le son est activé.

### Balises à pied

Dans **M → Balise à pied**, sélectionnez une commune puis **Agrandir la station S**. Le [plan rapproché](src/v78/escale-chart.js) montre les derniers mètres du trajet en cyan. Le disque rose S marque la station de jeu. Le losange ambre indique les coordonnées du lieu dans les données OSM. Les pointillés indiquent la distance directe, même quand un mur sépare les deux points. **Voir tout le trajet** rétablit le parcours depuis B. À l’étape du relevé, **M** ouvre directement le plan rapproché.

L’écart en mètres est calculé à partir du modèle puis arrondi au centimètre. La précision géographique des sources est moindre. Le tracé surligne les emprises qui contiennent le nœud du lieu, dans **66 communes sur 92**. Cette coïncidence ne prouve ni l’identité du bâtiment ni l’emplacement d’une porte. Le [contrôle des six stations au-delà de 5 m](ADRESSES_v78.md) confronte huit positions de la Base Adresse Nationale au cadastre et à des sources institutionnelles. Les six stations gardent leur position.

Dans **M → Balise à pied**, choisissez une commune puis **Partir à pied depuis B**. On peut aussi livrer le colis puis appuyer de nouveau sur **E** à l’arrêt au point B. Ce deuxième départ conserve la circulation, la position du joueur et le résultat de la livraison. Le départ direct ne donne aucun crédit de livraison.

- Suivez le ruban rose dans le sens des chevrons. Le radar indique le prochain jalon. Pour laisser passer une voiture qui vient en face, écartez-vous de sa trajectoire et attendez avant de rejoindre le tracé.
- Franchissez les jalons à moins de 1,40 m dans l’ordre. À la station **S**, arrêtez-vous à découvert et faites le relevé avec **E**. Faites demi-tour et suivez le ruban turquoise. À **B**, immobilisez-vous puis transmettez avec **E**. Un mur ou une vitesse supérieure à 0,12 m/s empêche les deux interactions.
- **R** relance la marche depuis B. **V** reste indisponible pendant le relevé. **M → Livraison** permet de repartir avec un nouveau contrat. Le temps par commune n’est enregistré qu’après transmission. **◇** signale un relevé terminé dans la liste des communes, **✓** une livraison.
- Pour commencer, essayez **Mallemort** sur environ 100 m aller-retour. Ouvrez la carte pour lire le nom du lieu, la distance aller-retour et l’écart entre le point OSM et la station.

Les [92 tracés](data/v78/escale-survey.json) totalisent **44,532 km à l’aller** et **89,065 km avec le retour**, de 100 m à 4,25 km aller-retour. Les stations sont placées à **3,50 m en moyenne** des nœuds OSM visés, au plus à **8,70 m**. Pour **86 communes sur 92**, l’écart exact en plan ne dépasse pas 5 m. La carte et l’iris indiquent une station fictive à proximité d’un lieu nommé. L’algorithme privilégie les voies du modèle et contrôle les obstacles et les pentes. Certains tronçons traversent des espaces hors voirie. L’eau, les chemins privés, les entrées et les droits de passage ne sont pas vérifiés sur le terrain.

Vigie rapproche les stations d’Aix-en-Provence, Gardanne, Lambesc, Pélissanne, Roquefort-la-Bédoule et Simiane-Collongue en conservant les six nœuds de référence. Sur le dernier segment à Pélissanne et Roquefort-la-Bédoule, le planificateur garde respectivement 49 et 42 cm de rayon devant les façades, au lieu de 55 cm. Le piéton conserve son rayon de collision de 29 cm. Aucune porte OSM explicite n’a été identifiée pour les neuf stations examinées.

À Gardanne et Vauvenargues, la pharmacie Caselles Cohen et l’Hôtel Sainte Victoire remplacent deux cibles trop éloignées d’une approche praticable. Les précédents repères restent consultables. À Saint-Zacharie, le tracé passe à 3,07 m de l’axe OSM du Riu de Savar. Cet écart ne donne pas la largeur de la berge. La simplification des emprises et de l’hydrographie ne permet pas de déduire un accès piéton réel.

### La vie des rues

Chaque départ charge les acteurs d’un seul parcours. Sur les 92 départs, on compte **184 contacts, 1 194 passants, 92 voitures en mouvement et 51 déjà garées**. Les voitures suivent le trajet, freinent et cherchent à se garer en laissant l’arrivée libre. Six modèles circulent, dont des taxis et des voitures de patrouille. Piétons et voitures ont une emprise de collision. Les trajets des personnages et les places de stationnement sont simulés.

L’[alerte de proximité](src/v78/escale-proximity.js) estime les rapprochements à partir des dimensions, vitesses et orientations actuelles, à 36 m au plus, sur un horizon de 2,2 secondes. Elle indique le côté, la distance et la nature de l’obstacle sur le HUD, avec un cercle orange sur le radar. Une perte de contact supprime l’indication. L’estimation suppose une vitesse et une direction constantes. L’alerte n’actionne pas le frein.

Les passants portent six coiffures et quatre types de veste civile. Les contacts gardent une tenue identifiable. Le regard et les gestes suivent l’échange pendant Radio libre. L’animation de la bouche est rythmée, sans doublage. Les voitures proches reçoivent des jantes, des optiques, des conducteurs et des détails d’habitacle. Le roulis et le tangage de la suspension sont visuels. Les détails proches sont retirés au-delà de 42 m. Dans l’atelier et sur les voitures stationnées, la place du conducteur reste libre.

### Carrefours et contrôles

Pour observer un feu dès le départ, ouvrir **M**, choisir **Mallemort**, puis partir à moto ou en coupé. Le premier trait d’arrêt se trouve à environ 20 m sur l’avenue de Craponne. Le compteur indique la couleur, la distance entre l’avant du véhicule et la ligne, et les secondes avant le prochain changement. Le radar reprend la couleur. La carte de pause signale les lignes qui s’appliquent au parcours. Le son reste facultatif.

- Les [64 signaux relevés](data/v78/escale-streets.json) se répartissent dans 16 communes. Les voitures suivent **14 lignes d’arrêt sur 11 parcours**. Les autres signaux concernent une voie voisine (43), le sens opposé (4) ou le départ sans distance d’approche (3). Les cycles, les orientations manquantes, les lignes et les supports sont interprétés. Les 58 potences sont implantées hors chaussée. Pour 6 points sans place disponible, le jeu projette le signal au-dessus du nœud. Les 14 feux régissant un parcours disposent tous d’une potence.
- La [simulation](src/v78/escale-lights.js) compte le passage du nez du véhicule au rouge en marche avant. Faire marche arrière ou passer à pied ne déclenche aucune infraction. Le chronomètre continue pendant une attente au feu et s’arrête en pause. Le conducteur conserve la commande du frein.
- Sur 16 trajets, le véhicule de tête est une [patrouille](src/v78/escale-patrol.js). Elle intervient si elle voit le joueur motorisé franchir un rouge, heurter une personne ou une autre voiture, ou dépasser 54 km/h pendant une seconde continue. Le seuil de vitesse est une règle fictive du jeu. La ligne de visée tient compte du bâti et de l’autre voiture. Les véhicules de fond garés ne déclenchent aucun contrôle.
- **Interception** indique que la patrouille freine devant vous. En **poursuite**, elle adapte son allure aux feux, aux virages et aux obstacles. **Bifurcation** signale que la patrouille suit une sortie latérale. La décision repose sur la dernière position et la direction observées. La rampe et les répétiteurs bleu et rouge s’activent pendant l’intervention. Les couleurs restent fixes en mouvement réduit. Avec le son activé, la sirène est localisée. Sur le radar, le triangle bleu disparaît à la perte de vue.
- À la demande de contrôle, restez immobile trois secondes sans interruption en vue de la patrouille. Les transferts et les prises de témoignage restent suspendus pendant le contrôle. Si la patrouille perd le contact, elle ne connaît que votre dernière position observée. La recherche expire après huit secondes sans nouvelle observation. La campagne et les autres communes ne reçoivent aucune sanction.

Le [générateur des bifurcations](../scripts/escale_turns.py) repère 64 directions candidates à 56 nœuds OSM communs à deux voies. Il contrôle sens et accès, et exclut les restrictions ou obstacles identifiés. Le modèle simplifié doit retrouver la jonction dans la tolérance de 3 m. Les règles de circulation représentées restent partielles. Les [trajectoires](src/v78/escale-turns.js) utilisent le gabarit et le rayon de braquage de la berline. Si les roues sortent de la chaussée aux points contrôlés ou si le véhicule risque de traverser un bâtiment, le plan est écarté. Une unité peut quitter son itinéraire une fois, puis se garer en aval du virage. Elle ne planifie pas de traversée de plusieurs quartiers.

### Repères et décor

La première couche des 92 communes comprend **445 lieux nommés**, dont 367 à 200 m ou moins de la ligne du contrat. Pour les 34 communes absentes de la première sélection, le générateur conserve jusqu’à trois repères publics nommés de la commune dans un rayon de 1 200 m. Les 87 ajouts comprennent 9 lieux à 200 m ou moins et 78 au-delà. La carte classe les repères par distance à vol d’oiseau depuis le joueur ou depuis le départ prévisualisé. La présence d’un repère ne garantit aucun accès au bâtiment.

La [couche complémentaire](data/v78/escale-nearby.json) ajoute 14 entités nommées et une jonction à La Fare-les-Oliviers. Ces 460 repères OSM, plus les deux nœuds de reconnaissance, sont sélectionnables sur la carte. Pour le comptage de proximité, on cherche dans les 200 m autour du tracé de livraison un repère ou un objet de rue retenu par le jeu. La couverture passe de **77 à 91 communes sur 92** hors jonction et à **92 sur 92** avec la jonction. Les coordonnées d’une voie désignent un sommet OSM vérifié. Elles ne décrivent ni sa surface ni son apparence en 3D. Le canal enterré à Grans illustre cette distinction.

La [toponymie IGN](data/v78/escale-toponymy.json) ajoute **37 noms dans 14 communes**, dont 18 au statut « Validé » et 19 au statut « Collecté ». À La Fare-les-Oliviers, cinq noms ont été retenus. Suchier et Les Émeries, à 50,07 et 124,98 m du parcours, ont le statut « Validé » dans la source. Les places Jean Henri Fabre, de la Picholine et du 15 août 1979 ont le statut « Collecté ». Il s’agit du statut du nom, sans validation d’une entrée ou d’une adresse. Les identifiants CLEABS restent distincts des numéros OSM.

Au total, **499 repères** sont sélectionnables. En excluant la jonction, **92/92 parcours** ont un nom à 200 m ou moins du tracé. Sans les noms au statut « Collecté », la couverture de proximité atteint **90/92**. À Roquevaire et Venelles, [les sources locales et les registres publics](REPERES_v78.md) corroborent les noms sans changer leur statut IGN. Vénaqua Club est un repère historique. Ces indicateurs décrivent le voisinage des livraisons. Chaque station de reconnaissance est associée à un nœud OSM, y compris les deux nouvelles cibles de Gardanne et de Vauvenargues.

Le jeu utilise **683 des 929 points OSM** de mobilier, végétation et signalisation à 80 m au plus du parcours. Outre les 64 signaux, il conserve 399 arbres, 151 arrêts, 51 bancs et 18 lampadaires. Les 246 autres points sont écartés pour éviter les chevauchements. Ces éléments restent décoratifs pour les collisions. Deux plaques fictives par parcours portent le nom réel de la voie. Les ombres de contact, enduits, dalles, caniveaux, traces de roues et reflets de vitrines sont des effets graphiques.

La carte d’éclairage locale de 512 × 512 texels réutilise les toits visibles pour approcher les zones d’ombre au sol. Elle est réactualisée par pas de 16 m et occupe environ 1,33 Mio avec ses niveaux de détail. Les trottoirs, granulats, reflets des vitrines, pièces en profondeur et lueurs des enseignes sont simulés. Ils ne modifient pas les collisions.

Le terrain régional a une maille de 100 m. En dehors des parcours vérifiés, le modèle simplifie les talus, les niveaux superposés et le littoral. La voirie est un sous-ensemble simplifié à 2 m. Les vitrines, ouvertures, balcons et lampadaires sont interprétés. La circulation locale d’Escale reste distincte des PNJ, combats et sauvegardes de la campagne dans ses 168 cellules. Les 92 contrats n’ajoutent aucune cellule haute résolution.

### Reproduire et vérifier Escale

L’export HTML autonome embarque les quatre flux, l’atelier et les crédits. Une page ouverte directement depuis un fichier peut être bloquée par les paramètres de l’appareil. Le jeu principal utilise le serveur local. Les commandes suivantes partent de la racine du dépôt.

```sh
python3 -B game/tools/export_escale.py ../Massilia-Escale.html
node --test game/tests/v78/escale-*.test.cjs
ESCALE_DRIVE=1 node --test --test-concurrency=1 game/tests/v78/escale-drive.test.cjs game/tests/v78/escale-traffic.test.cjs
ESCALE_SURVEY=1 node --test game/tests/v78/escale-survey-drive.test.cjs
ESCALE_VOICES=1 node --test game/tests/v78/escale-voices-drive.test.cjs
ESCALE_TURNS=1 node --test game/tests/v78/escale-patrol-drive.test.cjs
python3 -B -m unittest scripts.test_escale_turns
python3 -B -m unittest scripts.test_escale_heights scripts.test_escale_altitude
```

Le [test des patrouilles](tests/v78/escale-patrol-drive.test.cjs) place un signalement fictif à proximité immédiate des 16 unités et mesure leur freinage, le contrôle et le redémarrage. Un scénario distinct à Marseille fait accélérer et freiner la moto depuis la rue Saint-Jacques pour déclencher un contrôle de vitesse dans la simulation. Un autre conduit la moto de la rue Saint-Jacques à la rue Paradis, avec dépassement, poursuite, virage et contrôle à l’arrêt. Seuls les contrôles physiques du joueur changent sa position.

L’essai **ESCALE_TURNS** présente une cible simulée à 3 m dans chaque rue puis à 20 m dès qu’un virage est retenu. Sur 64 essais, la patrouille perçoit 61 signalements, engage 37 bifurcations et dépasse 11 m dans la rue latérale dans 36 cas, dont les six rues de Marseille. Un virage conduit à 8,43 m. Les autres résultats ne prouvent pas que la rue est inaccessible. La pose du témoin et le moment du signalement sont propres à ce scénario.

Le [test Radio libre](tests/v78/escale-voices-drive.test.cjs) pilote les 92 livraisons à pied avec deux enregistrements à l’arrêt avant la remise. Le [test de marche](tests/v78/escale-survey-drive.test.cjs) pilote les deux départs dans les 92 communes, en direct et après une livraison à pied. Il contrôle les arrêts, le relevé, le retour et la transmission. Le test complet des livraisons pilote les trois modes dans chaque commune en actionnant accélérateur, frein et direction. Le pilote d’essai adapte sa vitesse à la voiture devant lui et doit livrer à l’arrêt auprès du destinataire, sans choc, feu rouge franchi ni balise manquée. Un essai négatif distinct vérifie que le passage au rouge est bien enregistré une seule fois à Mallemort. Pour l’essai sur le jeu assemblé, lancer le serveur puis, dans un second terminal avec Playwright, utiliser `node game/tests/v78/browser_escale.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html --timeout 450000` en adaptant le port à celui annoncé par le serveur.

Le [test navigateur de Radio libre](tests/v78/browser_escale_voices.cjs) part du menu de la campagne assemblée, suit le parcours de Marseille à pied au clavier et vérifie que seul le stockage local d’Escale change après la remise. Il pilote l’horloge d’Escale et masque la vue 3D pendant les déplacements. La vue est affichée et contrôlée pendant la première prise et à la remise. Ces mesures ne permettent pas d’évaluer la fluidité. Avec le serveur sur le port 8790 et Playwright installé, lancer la commande suivante.

```sh
node game/tests/v78/browser_escale_voices.cjs --url http://127.0.0.1:8790/SOMA_MASSILIA_URBAIN_v0_78.html --timeout 450000
```

Pour recalculer les données, consulter les [sources de la région](data/v78/rade-sources.txt) et le [manifeste des hauteurs](data/v78/escale-heights.json). Le traitement de la voirie utilise osmium 4.3.2 et le même extrait PACA que les voies embarquées. Les points de rue utilisent également pyproj 3.7.2 et Shapely 2.1.2. Le script de rue se base sur les parcours installés dans le dépôt. Les calculs de recouvrement utilisent Python 3.11+, g++, GEOS C et ogr2ogr. Extraire les fichiers du CSTB sous les noms `13.csv`, `83.csv` et `84.csv` et conserver les cinq fichiers BATIMENT par département dans les sous-dossiers IGN `013`, `083`, `084`.

```sh
python3 scripts/escale_altitude.py /tmp/rge-escale --download --output /tmp/escale-altitude.json
python3 scripts/escale_altitude.py /tmp/rge-escale --check
python3 scripts/escale_ways.py extrait.osm.pbf > /tmp/voies.json
node game/tools/escale_routes.cjs /tmp/voies.json /tmp/escale-routes.json
python3 scripts/escale_streets.py extrait.osm.pbf /tmp/voies.json --output /tmp/escale-streets.json
python3 scripts/escale_nearby.py extrait.osm.pbf --output /tmp/escale-nearby.json
python3 scripts/escale_toponymy.py --output /tmp/escale-toponymy.json
node game/tools/escale_survey.cjs /tmp/escale-survey.json
python3 scripts/escale_heights.py dossier-cstb --ign-dir dossier-ign --output /tmp/hauteurs --jobs 3
```

Pour une paire individuelle, le rapprochement en Lambert-93 requiert au moins 80 % de recouvrement de chaque polygone et écarte les ambiguïtés. 5 986 fragments OSM adjacents sans hauteur ni étage reprennent la hauteur de 2 477 bâtiments parents IGN. L’union doit être contiguë sans chevauchement. Le recouvrement minimum de 90 % s’applique aux fragments et à la couverture du parent. Ces hauteurs communes ne décrivent pas les décrochements de toiture entre fragments. Les valeurs explicites d’OSM sont prioritaires, suivies de la BDNB puis de la BD TOPO de septembre 2026. La [couche complémentaire](data/v78/escale-heights.bin) contient un entier non signé de 16 bits en petit-boutiste par emprise, en décimètres. Zéro indique une absence de correspondance. Les fichiers sources de la campagne et du survol régional restent inchangés.


## La Cigale RR et sa pilote

Dans l’accueil, **Atelier 3D** ouvre l’atelier. Faites glisser la vue pour tourner et changer la hauteur de la caméra. La molette et les touches **+** et **−** règlent le zoom. Les flèches **←** et **→** permettent de tourner au clavier. Sélectionnez **En selle**, **Portrait** ou **Moto seule** pour retrouver un cadrage initial. **Échap** revient à l’accueil.

Pour rouler depuis une partie neuve, choisissez **Explorer Marseille réelle**. À pied, ouvrez **Échap → Moto du port**. Vous pouvez encore annuler. **Rejoindre la moto** déplace le personnage au dépôt des Remorqueurs, dans le port fictif de la campagne, et y sauvegarde sa position. Le trajet exige une moto disponible et un endroit sûr. Terminez une activité en cours avant de partir.

| Commande | Effet en selle |
| --- | --- |
| **Z** ou **W** | Accélérer |
| **Q** ou **A**, **D** | Braquer |
| **S** | Ralentir, puis reculer |
| **Espace** | Freiner |
| **T** | Allumer ou couper le phare |
| **V** | Passer de la poursuite au cockpit, puis à la vue de trois quarts nommée « capot » dans les réglages |
| **E** | Descendre à l’arrêt si le passage est libre |

Le [modèle de la moto](src/v78/cigale-bike.js) compte 32 448 triangles avec ses [roues](src/v78/cigale-wheels.js). La [pilote](src/v78/cigale-rider.js), son [blouson](src/v78/cigale-jacket.js), son [visage et sa coiffure](src/v78/cigale-head.js) en ajoutent 52 684. L’atelier et les deux vues extérieures de la moto urbaine pilotée partagent les mêmes 85 132 triangles et les mêmes [matériaux](src/v78/cigale-render.js). Le cockpit conserve la vue subjective. À pied, la moto pilotable proche reste visible sans pilote. Le rendu détaillé s’applique au véhicule piloté en vue extérieure et à trois véhicules proches au maximum. La distance minimale de bascule est de 16 m et augmente pour les grands gabarits. Les modèles lointains conservent le rendu simplifié.

Le phare suit le guidon et éclaire les surfaces de la scène, y compris en vue subjective. Le jeu calcule son faisceau à partir de la position de chaque point visible et de son orientation. Il ne simule pas les ombres portées de chaque obstacle éclairé.

Les [articulations](src/v78/cigale-pose.js) suivent la distance parcourue, le braquage, l’inclinaison et les accélérations physiques. Le diamètre des pneus est de 66 cm, l’empattement de 1,46 m. La vitesse infléchit le buste et la queue de cheval. Ce mouvement est procédural. Les poses restent en mémoire le temps de la simulation. Les paramètres du véhicule et les collisions gardent les dimensions du jeu.

Le [panorama du soir](data/v78/cigale-dusk.webp) a été généré pour ce jeu avec le générateur d’images d’OpenAI. Cette image fixe du port fictif fournit le fond et une partie des reflets dans l’atelier. Le [rendu WebGL 2](src/v78/cigale-studio.js) calcule la perspective du quai et les ombres de contact. En conduite, le modèle est éclairé dans le monde de la campagne. Les deux vues sont des interprétations stylisées de l’illustration d’accueil.

## Atelier et équipement

Le catalogue reprend les identifiants, les noms et les caractéristiques de la campagne. Les flèches du sélecteur changent de modèle. Les vues changent selon la famille. Consulter une fiche conserve votre inventaire et votre position.

| Famille | Modèles | Détail en jeu |
| --- | ---: | --- |
| [Motos et trike](src/v78/rade-moto.js) | 6 | Pilote articulée, fourches et pneus adaptés à chaque empattement, deux roues arrière pour le trike |
| [Routiers](src/v78/rade-road.js) | 20 | Habitacles, vitrages translucides, jantes, carrosseries et équipements de métier |
| [Aéronefs et bateaux](src/v78/rade-marine.js) | 5 + 3 | Turbines, hélices, radars et aménagements sur 29 axes mobiles |
| [Armes](src/v78/rade-arsenal.js) | 14 | Gant et manche en vue subjective, visée, mouvement de chargeur, recul ou balayage de la lame |

Ces modèles procéduraux partagent un passage d’éclairage et un cache WebGL par contexte. L’atelier indique les triangles du modèle exposé. La campagne ajoute le bras en première personne. La caméra, le catalogue des véhicules pilotables, les munitions, les déblocages et les dégâts restent sous le contrôle du jeu. Les pneus de la moto tout-terrain mesurent 2,36 m d’une extrémité à l’autre (1,56 m + deux rayons de 40 cm). La fiche et les collisions gardent les 2,34 m d’origine.

Les [décors de campagne](src/v78/rade-scenery.js) donnent aux baies existantes du centre des persiennes, impostes, appuis et éclairages. Les façades hautes restent limitées aux six rangées de baies du parent. Les lieux fictifs reçoivent aussi des devantures, des balcons et des garde-corps. Ces détails artistiques ne modifient ni le cadastre ni les collisions.

**F6 → Histoires et mandats** ouvre les [fiches de terrain](src/v78/rade-briefing.js). Les six histoires et seize mandats préexistants y reprennent leurs conditions d’accès, contacts, étapes, preuves, risques et récompenses. La jauge réserve le dernier point à la remise payée. Une simple consultation ne signe aucun contrat et ne crée aucune rencontre.

## Survol régional embarqué

Ouvrir **Échap → Atlas • 92 communes**, chercher une commune par nom ou code INSEE puis choisir **Relief en 3D**. Le même atlas est accessible depuis le survol indépendant. Les flèches ou **ZQSD** déplacent la vue. La molette ou **+ / −** règle l’échelle. **A / E** change l’orientation et **R / F** l’inclinaison. Le glisser gauche déplace la carte et le glisser droit l’oriente. Le retour conserve la position de campagne.

| Donnée | Couverture et interprétation |
| --- | --- |
| Limites AMP | 92 contours. Les repères utilisent 91 localités OSM et un point intérieur calculé pour la commune 13099. |
| Surface | 881 × 691 points à 100 m, dont 315 155 dans les contours. Modèle de surface Copernicus GLO-30, altitude EGM2008. Exagération verticale progressive en vue générale jusqu’à ×3,2. |
| Voirie | 73 432 sections, 302 182 sommets. Sélection de routes principales et résidentielles découpées sur le périmètre puis simplifiées à 2 m. |
| Bâti | 982 543 emprises fermées simples. 1 239 hauteurs OSM déclarées, 465 653 issues de la BDNB et 44 483 de la BD TOPO IGN. Parmi ces dernières, 13 092 sont interpolées par l’IGN. Restent 3 783 hauteurs déduites à 3 m par niveau et 467 385 volumes par défaut de 8 m. |
| Campagne | 168 cellules physiques inchangées. Ce survol ne crée aucun déplacement de personnage, aucune collision et aucun nouveau point de sauvegarde. |

Les objets proches sont construits en mémoire par secteurs. Les façades, ouvertures et couleurs du survol sont des conventions visuelles. Les routes suivent la surface échantillonnée, y compris aux ponts et tunnels. Les zones basses et planes peuvent prendre une teinte d’eau. Les volumes ne reconstituent ni relations multipolygones ni cours intérieures et peuvent inclure des dépendances. Les lignes ne forment pas un graphe navigable. Aucune certification architecturale 1:1 ne découle de ces décomptes.

### Sources et reproduction

- Les [limites administratives](data/v69/acquisition/amp-communes-2026-10-25.geojson) et [repères](data/v69/settlement-anchors.json) sont les références locales du projet. Les positions horizontales utilisent le Lambert-93, EPSG:2154.
- Voirie, emprises et densité dérivées de [© contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright). Base dérivée mise à disposition sous [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Extrait Geofabrik PACA du 19 décembre 2026](https://download.geofabrik.de/europe/france/provence-alpes-cote-d-azur-261219.osm.pbf).
- Surface adaptée des tuiles N43 E004 et E005 du [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/). Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.

Le [descriptif des flux](data/v78/rade-region.json) indique les coordonnées, le nombre de points et les empreintes des trois sources et des trois fichiers compressés. Les fichiers `.bin` sont des flux gzip indépendants et se chargent à l’ouverture du relief. Le [générateur de référence](tools/rade_region.py) est facultatif. Pour le lancer depuis la racine, réunir les trois sources brutes sous les noms de ce descriptif dans un dossier et utiliser un environnement Python séparé.

```sh
python3 -m pip install numpy osmium==4.3.2 pyproj==3.7.2 shapely==2.1.2 rasterio==1.4.3 mapbox-earcut==2.0.0
python3 game/tools/rade_region.py dossier-des-sources --output dossier-de-controle
python3 -B game/tests/v78/test_rade_region.py -v
```

Le test lit les fichiers livrés dans le jeu, sans dépendance géographique. Il vérifie les enregistrements, les indices des toits, les hauteurs, le masque communal et les sommes de contrôle. Les temps de traitement et les octets compressés peuvent varier avec les bibliothèques.

## Vie de quartier et commandes

Sur les écrans de 740 pixels de haut ou moins, la visière compacte à pied garde l’objectif et réduit les raccourcis aux pictogrammes et quantités pour dégager l’arme. Quand la barre est visible, un survol ou le focus clavier affiche les noms. **Fin** ou **Détails** rétablit les lectures techniques et les intitulés.

Au démarrage, les flèches parcourent les neuf commandes de l’accueil. **Entrée** valide la sélection. Choisissez **Explorer Marseille réelle** pour rejoindre le centre ou **Reprendre** pour retrouver la campagne. Le survol reste une vue indépendante.

| En jeu | Commande | Effet |
| --- | --- | --- |
| À pied | **Fin** ou **Détails** | Alterner entre la visière allégée et toutes les lectures. Le guidage actif reste visible. |
| Inventaire | **I** | Lire le poids et le volume occupés, le contenu du sac et les équipements portés. |
| Conversation | **E**, puis **Demander son chemin** | Un passant disponible désigne un repère proche pendant quatre secondes. Les distances sont à vol d’oiseau. |
| Police municipale | **Échap → Objets trouvés**, ou **J → Terrain** | Accepter un dossier à pied, dans une rue dégagée. |
| Véhicule routier | **↑** à partir de 10 km/h, instruments affichés | Mémoriser la vitesse actuelle. Chaque pression suivante sur **↑** ou **↓** ajuste la consigne de 5 km/h. |

**La tournée des objets trouvés.** Rejoignez la balise turquoise et utilisez **E**. Revenez à la borne ambre au départ. Comparez les témoignages avec l’indice trouvé sur l’objet. Une erreur laisse la possibilité de reprendre la comparaison. Si un autre personnage est plus proche, rouvrez **Objets trouvés** à proximité de la balise. L’itinéraire GPS existant reste prioritaire. L’appareil photo, la mallette et le carnet ont chacun leur propriétaire. La progression du bureau dure le temps de la session. Quitter le secteur rend le dossier actif au bureau.

**Sur la route.** Le régulateur agit sur l’accélération et laisse la priorité au conducteur. Il laisse ralentir le véhicule sur son élan quand on réduit la consigne. Freiner, mettre le jeu en pause, changer de secteur, quitter le véhicule ou masquer les instruments coupe la consigne. La fonction est réservée aux trajets routiers.

**Dans la rue.** Jusqu’à trois duos de passants ordinaires se rapprochent sur les trottoirs proches. Les conversations s’interrompent sous une pluie soutenue. Les voitures civiles ont des vitres inclinées, des roues animées par le déplacement et des feux qui varient avec l’heure. Les véhicules éloignés conservent leurs modèles simplifiés. Le ciel de la campagne suit la perspective de la caméra, l’heure et la brume. Il s’agit d’une interprétation artistique.

L’[illustration d’accueil](data/v78/harbour.webp) a été générée pour ce jeu avec le générateur d’images d’OpenAI. Elle représente un Vieux-Port fictif. Le titre vectoriel, les commandes et les indicateurs sont dessinés par le jeu. Le fichier WebP et la [feuille de style](data/v78/terminal.css) sont intégrés dans la campagne hors ligne. Cette mise à jour conserve les données géographiques du centre et le domaine de sauvegarde existant.

## Portée

La campagne physique conserve 168 cellules et 10,5 km² du centre. Le survol indépendant utilise les données installées des 92 communes ; une copie Git seule annonce le centre partiel. Le cache métropolitain lourd reste hors Git. La restitution architecturale complète à 1:1 et la traversée physique de toute la métropole restent à réaliser.

Les changements de parcours des missions du monde conceptuel sont du level design ; ils ne déplacent pas les coordonnées ou les routes réelles. Les formes interprétées restent identifiées comme telles et les inconnues ne deviennent pas des relevés.

## Guidage en campagne

Dans le panneau **Itinéraire**, la flèche indique la direction du passage menant au prochain secteur. Les huit directions suivent l’orientation de la caméra. La distance en ligne directe est calculée depuis le véhicule en conduite ou depuis la position du joueur à pied. Elle ne tient pas compte des obstacles ni des détours. La flèche disparaît si les coordonnées sont indisponibles.

Une fois sur place, le panneau **Objectif** indique l’interaction de l’appel ou de l’opération suivie, y compris le retour à la console. Ce guidage local concerne les interactions à pied. Il respecte la destination manuelle, le réglage du GPS et le suivi d’opération. Désactiver le planificateur masque le guidage. Aucun itinéraire ni état de mission supplémentaire n’est enregistré.

### Étapes en véhicule

Lorsqu’une livraison, une étape de conduite ou un point de course suivi doit être atteint au volant, l’arrivée à pied conserve la destination. Le GPS indique un véhicule routier disponible dans le secteur, puis propose une sortie autorisée dans les deux sens pour revenir au volant. Il compare les distances directes, sans garantir le chemin jusqu’au véhicule. Le changement de secteur en véhicule reste nécessaire pour valider l’étape. Les transitions désactivées et l’absence de passage confirmé sont signalées. Une destination saisie manuellement reste prioritaire.

Dans le rayon du passage suivi, le GPS compare l’axe de sortie au sens de déplacement du véhicule, marche arrière comprise. Il propose de tourner, de faire demi-tour ou de continuer. En cas de retour immédiat par le même passage, un compte à rebours reprend le délai du moteur. À proximité de la sortie, le GPS distingue le freinage, l’attente à l’arrêt et la reprise en marche avant ou arrière. Dans le monde des missions, le bras de la caméra de poursuite raccourcit si la caméra risque de passer derrière la porte. La vue se redresse à mesure que le véhicule s’éloigne. Le moteur de conduite reste responsable de la transition et de la validation de l’étape.

En conduite, l’affichage routier rassemble la vitesse, le rapport, l’adhérence et la limite. Les informations de flotte restent visibles. L’affichage d’origine reprend la main si les instruments routiers sont désactivés ou en vol. À la descente, les indicateurs de conduite disparaissent. Lorsque le GPS est visible et que la fenêtre mesure au plus 800 pixels de haut, l’espace libre entre les rangées de l’interface se réduit. À 1 280 × 720, le contrôle du retour à pied vérifie aussi la marge basse de 8 pixels.

## Textures de Marseille

- **Campagne** — Les [matières de campagne](src/v78/campaign-materials.js) différencient enrobé, pavage, trottoirs, chemins, espaces verts, enduits et soubassements. Les soubassements imitent trois rangs de calcaire en blocs de 68 × 26 cm avec joints et arêtes chanfreinées. Une moulure sépare ce pied de mur de l’enduit ocré, marqué par des traces verticales de ruissellement. Un octet par sommet statique identifie le traitement. Le champ de bruit partagé occupe 87 381 octets avec ses niveaux de détail. Le relief visuel s’atténue entre 15 et 70 m. Le shader évite certains calculs de grain, de pluie et de joints lorsque leur contribution est nulle. Les dérivées des coordonnées restent calculées avant les branchements qui dépendent de la hauteur. Sous la pluie, les flaques restent ancrées au sol sur l’enrobé, les pavés et les trottoirs. Les reflets cyan et ambre dépendent de l’angle de vue et simulent un environnement urbain. La géométrie dynamique, les enseignes, les marquages routiers et les collisions gardent leurs traitements propres.
- **Survol** — Les [textures procédurales](src/v78/viewer-materials.js) sont calculées localement au démarrage. Le tableau de huit couches RG8 de 256 × 256 texels occupe 1 398 096 octets avec ses neuf niveaux de détail. L’envoi WebGL garde 36 octets par sommet en comprimant les normales. Les positions, les couleurs sources et les triangles d’inspection restent intacts. Les cellules entièrement hors du champ de vision ne sont pas dessinées.
- **Interprétation** — La cadence des volets et des encadrements reprend celle des fenêtres du modèle. Les 1 508 profils estimés par LiDAR orientent les rangs de tuiles selon la pente de chaque pan. Le motif utilise les distances mesurées sur la surface dans deux directions, parallèle et perpendiculaire à la crête en plan. Les deux pans partent du même faîtage, y compris quand celui-ci traverse plusieurs cellules. Une rangée de faîtières arrondies couvre la jonction sur les toits en tuiles. Le motif graphique répète 16 rouleaux et 12 rangs sur 4 m de côté. Les faîtières ont une largeur représentée de 26 cm et des joints tous les 40 cm. Les dimensions des tuiles, les enduits, les ouvertures décoratives, la lumière et le ciel sont des choix graphiques. Ils n’attestent ni les matériaux réels ni le nombre d’étages. Les textures augmentent le travail de rendu, notamment en émulation logicielle.

Sur trois vues fixes de façades en campagne (960 × 540), les six comparaisons à sec et sous la pluie avec 758299c ne relèvent aucun changement hors des murs. Sur 60 rendus par version sous la pluie avec lecture d’un pixel, le temps moyen passe de 328 à 361 ms et le 95ᵉ percentile de 726 à 715 ms. L’écart médian apparié est de +9,55 %. Ces mesures sur SwiftShader en environnement partagé ne prédisent pas la cadence sur une carte graphique. Le nombre de lectures de texture et la taille du champ de bruit sont inchangés.

## Survol du centre et hauteurs estimées

Dans le **survol indépendant du centre embarqué**, la touche **I** indique l’origine de la hauteur et de l’altitude de base du bâtiment visé. Les 168 cellules couvrent 10,5 km². Les tables sont intégrées au survol, sans téléchargement au démarrage. La campagne, les collisions, le relief affiché, les routes, les sauvegardes et le cache des 92 communes restent inchangés.

### Couverture des sources

Les 34 986 identités OSM comprennent les parties de bâtiments. Chaque objet compte une fois dans le centre et une fois dans chaque cellule qu’il traverse. La colonne « avec LiDAR » ajoute aux appariements à l’égout les **estimations** fondées sur des retours classés en bâtiment. Elle exclut les quatre abris sous les arbres. La dernière colonne pondère ces mêmes objets par la surface des emprises découpées à la cellule.

| Périmètre | Égout IGN | Avec LiDAR au [commit 32de127](https://github.com/darknigthmare/massilia-cyberpunk/commit/32de1273ccde7923117d3604ab8ea1df4bd0ca76) | Avec LiDAR maintenant | Surface avec ces sources |
|---|---:|---:|---:|---:|
| Centre | 17 920 / 34 986 · 51,22 % | 25 657 / 34 986 · 73,34 % | 26 163 / 34 986 · 74,78 % | 69,91 % |
| Rue de Rome · E02-S05 | 345 / 378 · 91,27 % | 356 / 378 · 94,18 % | 363 / 378 · 96,03 % | 99,43 % |
| Le Camas · E05-S01 | 465 / 548 · 84,85 % | 513 / 548 · 93,61 % | 514 / 548 · 93,80 % | 99,33 % |
| Rue Saint-Pierre · E04-S02 | 571 / 632 · 90,35 % | 584 / 632 · 92,41 % | 588 / 632 · 93,04 % | 99,26 % |

Par rapport à [758299c](https://github.com/darknigthmare/massilia-cyberpunk/commit/758299cfe33e4f373e0545c51dc22ab8b92a6271), le centre gagne **83 toits à deux pans sur 38 cellules**, dont six sur plusieurs cellules. Les 83 avaient déjà une hauteur estimée. La part des toitures LiDAR avec pente passe de 1 425 sur 8 242 à **1 508 sur 8 243** (de 17,29 % à 18,29 %). On compte 371 toits à un pan, 1 136 à deux pans et une toiture à deux niveaux avec un pan incliné. L’immeuble à deux ailes du Camas ajoute une estimation de hauteur et aucune pente. Il réduit de 52,64 % la surface restant à documenter dans la cellule.

**Rue de Rome** conserve 363 objets couverts. Parmi les 18 estimations LiDAR, une cour présente deux niveaux distincts et quatre toits ont des profils à deux pans. Les 15 objets restants occupent 215,64 m² dans la cellule. Onze utilisent une estimation par surface, trois exploitent une partie du toit et un kiosque reprend la hauteur relative d’un voisin.

Ces pourcentages décrivent les sources disponibles. Le calcul des surfaces additionne les aires des fragments de chaque objet. Une superposition de deux objets OSM distincts contribue aux deux aires. Les hauteurs à l’égout indiquent le sommet des murs. Les toits plats à cette cote restent une approximation. Une référence IGN ancienne sans preuve d’égout est conservée et exclue des 17 920. Le compteur général du rendu inclut cette référence. Les hauteurs totales explicites OSM restent prioritaires.

Au Camas, 53 correspondances simples et un immeuble à six volumes complètent les 411 appariements existants. Parmi les 83 autres objets, 49 utilisent des estimations LiDAR, 30 une estimation locale par surface et quatre une estimation d’abri. Parmi les 5 111 couvertures ouvertes `wall=no` du centre, 65 se trouvent au Camas. Les supports, l’accès et les collisions ne se déduisent pas de cette indication.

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
- **Deux pans** — Le [calcul des faîtages](../scripts/centre_gables.py) retient 1 136 toits sur 112 cellules. Il exige au moins 72 mailles utiles et 90 % de couverture intérieure. Il faut au moins 15 mailles et 20 % des observations par versant. Le calcul essaie d’abord une crête horizontale, puis deux plans indépendants. Au total, 1 028 toits utilisent le profil symétrique et 108 le profil à deux plans indépendants. Les pentes des versants doivent être comprises entre 10 et 60 %. Le dévers longitudinal de la crête est limité à 4 %. Chaque pente transversale peut s’écarter de la moyenne des deux pentes de 35 % au maximum. Chaque réajustement exclut un des quatre groupes de blocs de 2 m. La variation des gradients des deux plans doit rester inférieure ou égale à 0,03 et les erreurs sur les mailles écartées à 18 cm au 95ᵉ percentile. Les triangles et les murs suivent la même crête, y compris pour les 88 objets répartis sur plusieurs cellules. Rue de Rome, les objets OSM 69140344, 69122284, 69137191 et 69134825 bénéficient de ces profils.
- **Orientation du faîtage** — Si la courbure quadratique ne fournit pas de solution, une seconde orientation est calculée à partir des variations de pente sur la grille. Elle exige au moins 20 triplets de mailles voisines (centre, est et nord), couvrant au moins 20 % des mailles d’entraînement. La variance secondaire ne peut dépasser 40 % de la principale. Les seuils de validation restent ceux du calcul initial.
- **Second ajustement** — Si le premier ajustement est rejeté, le calcul réessaie en donnant aux écarts de plus de 10 cm un poids proportionnel à leur valeur. Il conserve toutes les mailles et limite la recherche à 12 itérations. Chaque groupe de validation reste exclu de son propre ajustement. Les critères de contrôle sont les mêmes, sans pondération. Les 1 424 profils simples ou doubles antérieurs sont inchangés.
- **Deux ailes au Camas** — Le [calcul de la séparation](../scripts/camas_wings.py) prolonge le mur du décroché de l’[emprise OSM 68991485](https://www.openstreetmap.org/way/68991485). Le corps principal de 144,84 m² et l’aile basse de 72,12 m² ont chacun leur médiane. Après retrait de 75 cm de chaque côté, 396 mailles sur 418 et 162 sur 178 sont retenues. Les altitudes respectives de 45,6 et 39,5 m NGF donnent des hauteurs de 11,8 et 6,4 m au-dessus du terrain. Le bord de toiture vu par le LiDAR peut dépasser le mur d’environ 40 cm. La jonction reste une interprétation. La touche **I** distingue les deux parties. Le moteur dessine une seule paroi entre les deux toits.
- **Deux niveaux rue de Rome** — Le [calcul spécifique à l’objet 69141487](../scripts/rome_step.py) distingue un plan bas et un pan incliné, sur une seule emprise OSM. Les 148 et 373 retours des deux groupes couvrent par leurs enveloppes respectives 90,3 % et 95,9 % des zones intérieures après retrait de 75 cm. Les hauteurs médianes estimées sont de 1,557 m et 4,062 m au-dessus du terrain. Chacune des trois bandes doit contenir au moins 25 observations de chaque niveau. La marche est perpendiculaire à la pente ajustée. La façade commune représente uniquement le dénivelé, sans mur à la limite de cellule.
- **Incertitude de la marche** — Les deux groupes de points sont définis sur l’ensemble des bandes. Pour chaque bande de vol écartée, les deux autres servent à recalculer la hauteur, la pente et la séparation. Dans chaque bande, au moins 85 % des points des deux groupes doivent être à 30 cm ou moins du modèle. Sur l’ensemble des retours de classe bâtiment, y compris cinq points hauts isolés, il faut au moins 90 % à 30 cm ou moins. Le contrôle donne 484 sur 526 (92,02 %). La bande 102 donne 162 sur 190 (85,26 %) dans les deux groupes et 162 sur 195 (83,08 %) avec les cinq points isolés. Son erreur au 95ᵉ percentile atteint 2,27 m. La position de la marche reste incertaine. Cet objet compte une fois comme estimation LiDAR à deux niveaux, sans référence d’égout et sans certification d’exactitude.
- **Indices partiels rue de Rome** — Les [trois estimations](../scripts/rome_partial.py) restent hors couverture. Le jeu extrapole toujours le plan dominant de 69130309 à son contour (7,223 m). Sur [69141985](../scripts/rome_patch.py), un pan à 33,72 % occupe 31,58 m² sur 59,04 m². Dans la partie intérieure de ce pan, 626 des 631 retours sont classés en bâtiment. Le contrôle réajuste la pente et la limite en masquant chaque bande de vol à tour de rôle. Il donne 628 retours sur 634 à 30 cm ou moins, toutes classes confondues du côté estimé par les deux autres bandes. Le reste du toit est prolongé horizontalement à la cote de la coupure. La médiane de 24,03 m NGF concerne le groupe dominant.
- **Annexe OSM 69138504** — Les [observations de l’annexe](../scripts/rome_edge.py) proviennent de la dalle IGN 0893-6246. Sur les 2 794 retours à plus de 75 cm des bords, 1 461 sont classés en bâtiment. Le groupe haut (392 retours) se trouve à moins de 1,25 m du bord mitoyen et prolonge la pente de 69129145 sur les trois bandes de vol. Le calcul l’écarte, puis retient une voix par maille de 50 cm parmi les 1 069 retours bas. Les 219 mailles donnent une médiane à 29,00 m NGF. Le terrain médian sous ces points est à 23,736 m NGF. La hauteur affichée passe de 15,40 à 5,264 m. Lors du retrait successif des bandes, 1 037 des 1 069 retours du groupe bas sont à 1 m ou moins de la médiane des deux autres bandes. L’enveloppe convexe couvre 86,5 % du noyau, mais englobe des zones peu renseignées. L’attribution du toit et la forme réelle restent incertaines.
- **Abris du Camas** — Les quatre couvertures passent de 2,7 à 2,5 m. Les 284 retours compatibles sont classés en **végétation haute**. La planéité, l’accord entre deux bandes et l’absence de retours voisins dans la même tranche de hauteur étayent cette interprétation incertaine. L’inspecteur indique sa limite. Les 24 autres abris admissibles du centre restent schématiques à 2,7 m.
- **Repli local** — La [table de voisinage](../scripts/centre_heights.py) contient toujours 17 698 prédictions. Après priorité aux nouvelles sources, 6 845 sont utilisées. Le modèle prend la médiane de 21 références proches de même type et nombre de niveaux, ou de même classe d’aire sans niveaux déclarés. Les classes retenues comptent au moins 30 témoins et réduisent de plus de 10 % l’erreur absolue moyenne en excluant les cellules communes. Au Camas, tenu à l’écart de la sélection, elle passe de 4,779 à 2,144 m sur 372 références masquées. Ce test ne mesure pas l’erreur réelle sur les bâtiments restants.

### Reproduire les contrôles

Après préparation du jeu, lancer depuis la racine avec Python standard et Node.js.

```sh
python3 -B scripts/centre_fidelity.py
python3 -B scripts/centre_fidelity.py --compare 758299c
python3 -B scripts/centre_heights.py
python3 -B -m unittest discover -s scripts -p 'test_*.py'
node scripts/centre_render.cjs
```

Le rapport classe les secteurs selon les deux indicateurs. Pour chaque cellule prioritaire, il signale la plus grande emprise qui reste sans hauteur suffisamment documentée et sa part de la surface restante.

Avec `--compare`, le script lit les trois tables de la révision Git locale indiquée, sans modifier le répertoire de travail. Cette révision doit utiliser le même inventaire du centre. Le rapport chiffre la progression en points de pourcentage et donne les nombres d’objets ajoutés et retirés pour chaque indicateur. Il indique aussi le gain ou la perte de surface et les mètres carrés restant à documenter. Les variations inférieures à 0,005 point sont affichées avec quatre décimales. Le calcul des pentes utilise le nombre de toits LiDAR propre à chaque version. Un changement de profil sur un même objet déjà compté ne change pas la couverture. Le rapport simple fonctionne sans Git.

Le contrôle de rendu parcourt les 168 cellules, vérifie les sources réellement utilisées et les hauteurs des fragments. Avec Playwright, Chromium et le serveur du jeu sur le port 8765, `node game/tests/v78/browser_centre.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html` vérifie vingt et une visées dans le survol natif, dont deux niveaux de cour et deux volumes du même immeuble.

Pour les contrôles géographiques optionnels, installer les [dépendances SIG](tools/metropole/requirements.txt) et `laspy==2.7.0` avec `lazrs==0.9.0` dans un environnement Python séparé. Les fichiers de cache restent en dehors du dépôt. Prévoir plus de 3,2 Go de téléchargements et plusieurs Go de mémoire pour un recalcul complet.

```sh
python3 -B -m unittest discover -s scripts/gis_tests -p 'test_*.py'
python3 -B scripts/check_centre_roofs.py
python3 -B scripts/check_camas.py --export-missing /tmp/Camas-83.geojson
python3 -B scripts/check_camas.py --export-unresolved /tmp/Camas-34.geojson
python3 -B scripts/check_camas.py --cell V52-MC-E04-S02
python3 -B scripts/check_camas.py --cell V52-MC-E02-S05 --export-unresolved /tmp/Rome-15.geojson
python3 -B scripts/centre_eaves.py --cache /tmp/massilia-wfs --download
python3 -B scripts/centre_lidar.py --cache /tmp/massilia-lidar --wfs-cache /tmp/massilia-wfs --download --gable-errors /tmp/erreurs-toits.json
python3 -B scripts/rome_partial.py --cache /tmp/massilia-lidar
```

Les générateurs comparent les tables à l’octet par défaut. Retirer `--download` pour rejouer les contrôles hors ligne et utiliser `--write` pour régénérer les modules avant reconstruction. Une modification des sources distantes peut empêcher de retrouver les empreintes publiées.

L’option facultative `--gable-errors` écrit un **nouveau fichier** de comparaison. Chaque ligne par identifiant OSM contient le nombre de mailles, les sommes des écarts absolus en mètres (toit plat puis deux pans) et leurs moyennes dans le même ordre. Pour chaque groupe de blocs de 2 m, on recalcule la médiane et le profil sans ce groupe, puis on mesure les écarts sur les mailles écartées. Sur les 288 461 mailles des 1 136 toits retenus, l’écart absolu moyen pondéré par maille passe de 47,31 cm à 3,83 cm. Pour les 83 nouveaux profils à deux pans, les 19 328 mailles donnent respectivement 53,43 cm et 4,55 cm. Les contrôles ont aussi servi à sélectionner les toitures. Ce résultat mesure la cohérence avec le LiDAR de 2021 sur cette sélection. La précision actuelle de chaque bâtiment reste à vérifier indépendamment.

Le contrôle complet `check_centre_roofs.py` rassemble les fragments des 11 892 objets du centre ayant reçu une hauteur via ces compléments. Sur les 168 cellules, les 73 468 triangles supérieurs ont la cote du modèle et les 11 892 contours réunis correspondent à leur chemin OSM complet. Le rapport intersection sur union minimal vaut 0,999993948. Le contrôle porte sur la fidélité numérique de la conversion et du rendu.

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

## Validation de la campagne, des matières et du guidage

Après préparation, ces tests couvrent les deux rendus, les raccords, les passages et les interactions locales. Les sept derniers utilisent le serveur du jeu sur le port 8765, Chromium et Playwright.

```sh
python3 -B -m unittest discover -s game/tests/v78 -p 'test_*.py'
node --test --test-concurrency=2 game/tests/v78/*.test.cjs
node game/tests/v78/browser_cigale.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html --timeout 200000
node game/tests/v78/browser_harbour.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html --timeout 200000
node game/tests/v78/browser_neighbourhood.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html --timeout 200000
node game/tests/v78/browser_return.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html --timeout 200000
node game/tests/v78/browser_guidance.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html
node game/tests/v78/browser_port.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html
node game/tests/v78/browser_centre.cjs --url http://127.0.0.1:8765/SOMA_MASSILIA_URBAIN_v0_78.html
```

Le [contrôle de la Cigale](tests/v78/browser_cigale.cjs) vérifie le passage de l’atelier à la campagne, l’annulation du trajet et la montée en selle au dépôt. Il compare le nombre de triangles dans les deux contextes WebGL. Pendant une courte manœuvre pilotée au clavier, il compare aussi la rotation rendue des roues à la distance enregistrée par le jeu.

Le [contrôle de l’accueil](tests/v78/browser_harbour.cjs) utilise quatre formats d’écran, ouvre la campagne au clavier, contrôle la visière, l’inventaire et les trois restitutions, puis compare des échantillons WebGL du ciel. Les marches utilisent le déplacement du moteur avec orientation automatique vers la balise. Le [contrôle de quartier](tests/v78/browser_neighbourhood.cjs) place la caméra près d’un passant puis sur une moto à l’arrêt pour isoler les interactions et les consignes de vitesse. Le [contrôle de reprise](tests/v78/browser_return.cjs) vérifie que le jeu conserve la progression de la campagne sans enregistrer la consigne de conduite, le mode de visière ou le dossier temporaire. Ces essais utilisent des profils locaux jetables.

Le scénario de guidage place la moto à chaque passage pour tester les indications de direction. Le [scénario de conduite du Port](tests/v78/browser_port.cjs) sélectionne le premier point à pied puis démarre la moto à 12 m de NM-0031. Il enchaîne trois passages avec les touches W, S, Espace et W par pas de 1/60 s. Après le retour en marche arrière, le freinage couvre les 1,1 s de délai avant la reprise. La moto rejoint ensuite NM-0048 et NM-0041 avec les commandes de direction, d’accélération et de freinage par pas de 1/30 s. Les coordonnées intermédiaires servent de cibles de pilotage. La position et la vitesse restent sous le contrôle du moteur. Le test vérifie les quatre points, l’absence de choc, le gain de 280 crédits, la victoire et l’arrêt du guidage. Il distingue l’usure environnementale de la Corniche des dégâts par collision. Le chronomètre mesure le temps simulé depuis un départ préparé dans le garage.

### Contrôles de la Cigale RR

La campagne reconstruite fait 68 529 042 octets, soit 560 017 octets de plus que la révision `27a559e` (+0,82 %). Le survol conserve son empreinte et la carte du centre garde les mêmes 168 cellules. Les contrôles Python ont réussi dans 81 cas sur 81. En JavaScript, 130 tests ont réussi sur 131. Le test des six toitures nécessite le cache optionnel des 92 communes, absent de cette installation.

| Scénario Chromium | Étapes réussies | Observation |
| --- | --- | --- |
| Cigale RR | 10/10 | Trois cadrages, rotation, zoom, annulation et départ au dépôt, éclairage, conduite et retour à pied |
| Accueil et objets trouvés | 7/7 | Neuf commandes sur quatre formats d’écran et trois restitutions |
| Vie de quartier | 4/4 | Dialogue avec les passants et réglage du régulateur |
| Sauvegarde | 4/4 | Reprise de la partie avec le même secteur et les mêmes crédits |
| Guidage | 12/12 | Changements de secteur dans les deux sens et compteur de vitesse unique |
| Course du Port | 3/3 | Quatre points de contrôle, cinq franchissements sans choc et 280 crédits en 39,58 secondes simulées |

Le stockage des sommets de la Cigale représente 16 345 344 octets par contexte WebGL. Le jeu y envoie le maillage complet une fois à la première apparition. Le premier affichage peut donc marquer une pause. Les images suivantes utilisent les matrices des articulations. Fermer l’atelier libère ses ressources graphiques. Le contrôle compare aussi les surfaces fixes avant, pendant et après l’extinction du phare avec **T**. Ces essais sous Chromium avec WebGL logiciel évaluent des fonctions précises. Une mesure de fluidité sur GPU de joueur et une comparaison artistique à l’échelle 1:1 restent distinctes de ces résultats.

### Résultats de la mise à jour des rues (révision `27a559e`)

La campagne vérifiée fait 67 969 025 octets, soit 604 385 octets de plus que la révision `eccac78` (+0,90 %). L’empreinte SHA-256 du survol est inchangée. Les 27 fichiers d’origine et les 168 cellules du centre ont été conservés.

| Contrôle | Résultat observé |
| --- | --- |
| Python | 79 réussites sur 79 |
| JavaScript | 120 réussites sur 121, un test de six toitures ignoré en l’absence du cache métropolitain complet |
| Accueil, inventaire et service municipal | 7 étapes sur 7, huit commandes sur quatre formats d’écran et trois objets restitués |
| Quartier et conduite | 4 étapes sur 4, trois repères proposés, consignes de 18, 23 puis 18 km/h et désactivation au freinage |
| Reprise de la partie | 4 étapes sur 4, même secteur et mêmes crédits après rechargement, dossier temporaire remis à zéro |
| Guidage | 12 étapes sur 12, un seul compteur de vitesse |
| Boucle du Port | 3 étapes sur 3, quatre points de contrôle, cinq franchissements sans collision et 280 crédits en 39,58 secondes simulées |

Ces cinq scénarios utilisent Chromium 156 et WebGL logiciel. Ils contrôlent des séquences précises. Ils ne mesurent ni la fréquence d’images sur un GPU de joueur ni l’achèvement de toute la campagne. Le scénario géographique séparé `browser_centre.cjs` n’a pas été relancé pour cette mise à jour de la campagne.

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
