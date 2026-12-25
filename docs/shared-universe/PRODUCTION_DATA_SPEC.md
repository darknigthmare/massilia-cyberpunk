# Bestiaire, fabrication et audio — données de prototype lot 07

Valeurs initiales fictives à tester; correspondance aux IDs B01–B20 de BESTIARY_BIBLE, sans nouveaux modèles. Intégrité et énergie en unités de jeu, vitesse en unités moteur/s. Dégâts nominaux par action; zéro = pas d'attaque offensive par défaut.

| ID | Intégrité | Énergie | Vitesse | Dégâts | Comportement de secours |
|---|---:|---:|---:|---:|---|
| B01 | 45 | 60 | 3.2 | 0 | retour station |
| B02 | 130 | 100 | 1.5 | 0 | arrêt sécurisé |
| B03 | 120 | 90 | 2.4 | 24 | repli |
| B04 | 65 | 80 | 2.8 | 12 | retour relais |
| B05 | 55 | 60 | 2.0 | 0 | maintenance |
| B06 | 50 | 70 | 3.0 | 0 | remontée |
| B07 | 100 | 90 | 1.6 | 0 | arrêt |
| B08 | 40 | 100 | 1.8 | 0 | balise |
| B09 | 45 | 75 | 3.8 | 0 | abri météo |
| B10 | 220 | 150 | 1.0 | 0 | verrouillage charge |
| B11 | 55 | 80 | 3.0 | 0 | retour base |
| B12 | 70 | 90 | 1.8 | 0 | secours |
| B13 | 85 | 70 | 3.5 | 18 | fuite territoriale |
| B14 | 60 | 80 | 1.4 | 10 | isolement |
| B15 | 30 | 40 | 0 | 0 | fermeture |
| B16 | 20 | 40 | 4.0 | 0 | envol |
| B17 | 15 | 30 | 2.8 | 0 | abri |
| B18 | 90 | 80 | 2.2 | 15 | désengagement |
| B19 | 110 | 100 | 1.8 | 0 | arrêt |
| B20 | 35 | 50 | 2.0 | 0 | signal secours |

Les robots civils ne deviennent pas hostiles par défaut. Les dégâts des cyberorganiques sont défensifs et cessent hors territoire. Les valeurs d'énergie de la faune représentent endurance, pas batterie. Les vitesses doivent être converties après audit du moteur.

## Recettes de fabrication (24)
M = pièce mécanique, E = composant électronique, B = biomatériau, C = cellule énergétique. Les quantités sont des unités abstraites de jeu, pas des instructions physiques.

| ID | Produit | M | E | B | C | Installation |
|---|---|---:|---:|---:|---:|---|
| R01 | Kit réparation légère | 2 | 0 | 0 | 0 | atelier |
| R02 | Kit réparation avancée | 3 | 1 | 0 | 0 | atelier |
| R03 | Filtre respiratoire | 1 | 0 | 1 | 0 | laboratoire |
| R04 | Cellule auxiliaire | 0 | 1 | 0 | 1 | atelier |
| R05 | Module optique | 1 | 2 | 0 | 0 | laboratoire |
| R06 | Stabilisateur somatique | 0 | 1 | 2 | 1 | laboratoire |
| R07 | Pansement synthétique | 0 | 0 | 2 | 0 | soins |
| R08 | Gel thermique | 0 | 0 | 1 | 1 | atelier |
| R09 | Relais personnel | 1 | 2 | 0 | 1 | drones |
| R10 | Batterie drone | 1 | 1 | 0 | 1 | drones |
| R11 | Capteur météo | 1 | 2 | 0 | 0 | atelier |
| R12 | Joint amphibie | 2 | 0 | 1 | 0 | garage |
| R13 | Réserve oxygène | 2 | 0 | 1 | 1 | laboratoire |
| R14 | Plaque protection | 3 | 0 | 0 | 0 | armurerie |
| R15 | Isolant électrique | 1 | 0 | 2 | 0 | atelier |
| R16 | Module mémoire | 0 | 3 | 0 | 1 | laboratoire |
| R17 | Balise secours | 1 | 1 | 0 | 1 | drones |
| R18 | Kit moteur | 3 | 1 | 0 | 0 | garage |
| R19 | Kit coque | 4 | 0 | 1 | 0 | garage |
| R20 | Éclairage véhicule | 1 | 1 | 0 | 0 | garage |
| R21 | Textile adaptatif | 1 | 0 | 2 | 0 | atelier |
| R22 | Interface diagnostic | 1 | 2 | 0 | 0 | laboratoire |
| R23 | Dissipateur | 2 | 1 | 0 | 0 | atelier |
| R24 | Module rangement | 2 | 0 | 0 | 0 | garage |

Mapper les produits aux IDs existants avant intégration; les recettes R01/R03/R05 reprennent des concepts antérieurs. Aucun objet narratif consommé. Temps cible 10–60 secondes hors mission, annulable avant validation. Les coûts sont à calibrer avec les revenus.

## Banque audio initiale (32 cues)
| Groupe | Cues |
|---|---|
| Ambiances | port, Corniche, Velours, Forge, Calanques, Notre-Dame, If, Couronne |
| Déplacements | pas pierre, métal, eau, tissu, moteur léger, moteur lourd, skiff, tram |
| Interfaces | Chair, Cortex, Spectre, Syndicat, confirmation, erreur, alerte, retour |
| Événements | transfert, panne, soin, extraction, mistral, pluie, secours, relais |

Chaque cue possède ID, déclencheur, durée, boucle, priorité, spatialisation, provenance et alternative visuelle. Musique originale en quatre états: exploration, suspicion, engagement, extraction. Aucun morceau repris des licences d'inspiration. Les sons ne sont pas générés par ce document.
