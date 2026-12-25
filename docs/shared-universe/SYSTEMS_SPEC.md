# IA, progression et systèmes — spécifications lot 02

Cibles à prototyper; valeurs initiales non testées. Les règles existantes de la campagne prévalent.

## IA : profils et paramètres

| Profil | Vision m | Mémoire s | Moral initial | Priorité |
|---|---:|---:|---:|---|
| Civil fuyant | 12 | 15 | 25 | abri |
| Civil témoin | 15 | 40 | 45 | signalement |
| Patrouilleur | 22 | 30 | 65 | contrôle |
| Vigile | 18 | 40 | 60 | accès |
| Éclaireur | 30 | 45 | 55 | observation |
| Soutien | 25 | 35 | 70 | couverture |
| Lourd | 18 | 30 | 85 | protection |
| Flanqueur | 24 | 35 | 65 | mobilité |
| Médecin | 16 | 20 | 55 | secours |
| Hacker | 15 | 50 | 45 | réseau |
| Drone sentinelle | 28 | 25 | 100 | alerte |
| Drone réparateur | 12 | 15 | 100 | maintenance |
| Collecteur | 24 | 60 | 90 | ancres |
| Chef tactique | 26 | 60 | 80 | coordination |
| Cyberorganique | 14 | 20 | 50 | territoire |

Perception: cône, obstacle, éclairage, bruit et identité connue. Confiance d'observation entre 0 et 1; décroissance temporelle. Une suspicion n'est pas une identification. Score d'action = besoin + menace + ordre + opportunité - risque - coût, termes normalisés; départage déterministe. Une action en cours conserve une priorité minimale pour éviter les oscillations. Les drones ignorent le moral mais peuvent perdre leur liaison. Réévaluation cible 5 Hz proche, 1 Hz lointain, simulation agrégée hors zone.

## Combat, dégâts et états

Intégrité 0–100 par corps standard, résistance par type bornée entre 0 et 0,75. Dégâts appliqués = dégâts nominaux × (1 - résistance) × coefficient de zone. Coefficients initiaux torse 1, moteur 0,8, optique 0,6, arme 0,5. Les systèmes possèdent une intégrité indépendante; leur panne réduit la capacité correspondante sans rendre toute cible invulnérable. Jauge de contention séparée 0–100; seuil de neutralisation 100; récupération hors danger. États: opérationnel, perturbé, blessé, incapable, contenu, détruit. Les règles non létales interdisent les attaques létales automatiques. Le tir allié doit être bloqué si la trajectoire traverse un civil ou allié identifié.

## Cortex

Ordres individuels avec cible, position, condition de début, délai maximum, politique d'annulation. File existante de trois ordres conservée. Ajouter secours, interaction, protection et observation après validation des ordres historiques. Formation avec places réservées; chemin impossible déclenche attente et retour explicite. Synchronisation: tous les agents prêts ou expiration avec choix du joueur. Aucun ordre exécuté deux fois après chargement.

## Corps : valeurs cibles

| Châssis | Intégrité | Mobilité relative | Slots | Coût/cycle |
|---|---:|---:|---:|---:|
| Civil | 80 | 1,0 | 4 | 20 |
| Social | 85 | 1,0 | 5 | 65 |
| Industriel | 140 | 0,75 | 6 | 45 |
| Médical | 90 | 0,95 | 6 | 50 |
| Infiltration | 75 | 1,2 | 5 | 80 |
| Sécurité | 120 | 0,95 | 6 | 70 |
| Militaire lourd | 180 | 0,65 | 8 | 110 |
| Amphibie | 110 | 0,85 | 6 | 85 |

Les trois châssis existants ne sont pas renommés ni remplacés automatiquement. Correspondance à auditer dans le code. MÔLE-9 demeure le corps de transfert du prologue. Slots et coût sont des valeurs de prototype, pas des changements de sauvegarde.

## Implants : 24 concepts

Optiques: basse lumière, analyse thermique, lecture de licence.
Moteurs: tendon renforcé, amortisseur, assistance de franchissement.
Peau: isolation, protection légère, régulation thermique.
Mémoire: tampon, stabilisateur, index de preuves.
Réseau: antenne, relais local, pare-feu.
Énergie: cellule haute capacité, récupération, dissipateur.
Respiration: filtre, réserve, membrane amphibie.
Interfaces: diagnostic, commande drone, traduction sensorielle.

Chaque implant a niveau, emplacement, coût, énergie, effet, incompatibilités et représentation visuelle. Un implant ne peut être équipé deux fois dans un emplacement exclusif. Désinstallation avec aperçu des conséquences.

## Progression

Cinq axes proposés, six capacités chacun: combat (stabilité, recharge, couverture, précision, maîtrise thermique, neutralisation); tactique (observation, coordination, formation, secours, synchronisation, repli); réseau (scan, charge, isolation, relais, possession, récupération); corps (endurance, dissipation, réparation, capacité, stabilisation, adaptation); influence (écoute, négociation, preuve, médiation, réputation, recours). Réutiliser le budget existant et mapper les quinze compétences avant toute migration. Pas de cumul multiplicatif non borné.

## Économie et fabrication

Crédits, pièces mécaniques, composants électroniques, biomatériaux, cellules énergétiques, licences, preuves. Recettes cibles: réparation légère 2 pièces; cellule 1 électronique + 1 énergie; filtre 1 biomatériau + 1 pièce; module optique 2 électroniques + 1 pièce. Les preuves ne sont pas des matériaux consommables ordinaires. Prix bornés à 0,7–1,5 fois le prix de base hors exceptions scénarisées. Transaction achat/fabrication atomique; annulation sans perte si inventaire plein. Récompenses de contrats initiales 80–350 crédits selon durée et risque, à calibrer.

## Boss et rencontres

Collecteur (existant): ancres et enveloppe; conserver la mécanique narrative. Concepts supplémentaires: Bastion Euromed (protection et relais), Archiviste d'If (copies et preuve), Hydre des Calanques (systèmes amphibies), Régisseur Velours (confrontation sociale sans armes), Veilleur du Garlaban (énergie et drones), Incarnation (choix final, pas nécessairement combat). Chaque rencontre a signal lisible, contre-jeu, sortie et état de sauvegarde; aucune nouvelle rencontre ne remplace un choix canonique.

## Critères d'acceptation

Perception sans traversée des murs; mémoire expirée; communication coupée; ordres persistants; neutralisation non létale; transfert atomique; incompatibilités d'implants; absence de duplication de crédits; récupération après panne; fins terminales respectées. Tests unitaires déterministes puis scénarios navigateur et manette. Les seuils doivent être mesurés avant promotion en production.
