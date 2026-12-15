# Interfaces et production des assets — lot 03

Cibles de production, non implémentées. Préserver la vue raycastée et les quatre modes actuels; ne pas imposer un changement de moteur.

## Écrans

| ID | Écran | Informations | Actions principales |
|---|---|---|---|
| UI01 | Accueil | version, sauvegarde | continuer, nouvelle partie |
| UI02 | Création | identité, corps, contrat | aperçu, confirmer |
| UI03 | Chair | intégrité, arme, charge, objectif | combat, interaction |
| UI04 | Cortex | agents, carte, ordres | sélectionner, planifier |
| UI05 | Spectre | nœuds, trace, charge | scan, programme, sortie |
| UI06 | Syndicat | quartiers, factions, missions | préparer, voyager |
| UI07 | Inventaire | volume, équipement | comparer, déplacer |
| UI08 | Armurerie | armes, modules | réparer, équiper |
| UI09 | Morphologie | corps, slots, dette | personnaliser, transférer |
| UI10 | Garage | véhicules, état, énergie | réparer, sélectionner |
| UI11 | Atelier | recettes, composants | fabriquer, démonter |
| UI12 | Marchand | stock, prix, licence | acheter, vendre |
| UI13 | Compagnons | confiance, fatigue, rôle | recruter, assigner |
| UI14 | Dialogue | locuteur, options | choisir, quitter |
| UI15 | Journal | objectifs, preuves | suivre, consulter |
| UI16 | Carte | niveaux, routes, services | repère, filtre |
| UI17 | Conduite | vitesse, énergie, intégrité | piloter, sortir |
| UI18 | Factions | réputation, contrôle | consulter, médiation |
| UI19 | Progression | points, prérequis | apprendre |
| UI20 | Paramètres | audio, vidéo, accès | remapper, appliquer |
| UI21 | Sauvegarde | version, état | exporter, importer |
| UI22 | Extraction | résultats, conséquences | confirmer, retour |

Navigation clavier, souris, manette et tactile; focus visible, retour cohérent, confirmation des transactions irréversibles, absence de dépendance à la couleur seule. Les menus ne doivent pas faire progresser une échéance cachée. HUD compact sur mobile; textes lisibles à 200 % lorsque possible. Les alertes sonores ont un équivalent visuel.

## Direction visuelle

Architecture méditerranéenne reconnaissable: calcaire, volets, béton, escaliers, quais, ferronnerie, relief, lumière solaire dure et ombres profondes. Les néons sont des signes de commerce et de contrôle, pas un filtre uniforme. Palette par quartier: port azur/rouille, Corniche ivoire/or, Forge graphite/orange, Calanques turquoise/noir, If gris froid, Notre-Dame pierre/ambre, Velours violet/cuivre, Couronne blanc/bleu. Signalétique originale française, touches provençales, sans logos réels non autorisés.

## Matrice de production

| Groupe | Quantité cible du lot | Livrables |
|---|---:|---|
| Personnages nommés | 20 | portrait, sprite 8 directions, animations, voix ou texte |
| Rôles PNJ | 36 | silhouettes modulaires, variantes, interactions |
| Armes et outils | 24 | icône, sprite monde, viewmodel, action, audio |
| Véhicules | 18 | sprite monde, directions, collision, états, interface |
| Vêtements | 40 | couches compatibles, icône, variantes |
| Bestiaire | 20 | silhouette, mouvement, action, désactivation |
| Implants | 24 | icône, effet, couche visible si pertinente |
| Sous-zones | 78 | plan, tiles, props, accès, éclairage, audio |
| Interfaces | 22 | états normal, vide, erreur, chargement, focus |

Les quantités ne s'additionnent pas comme nombre de fichiers: un personnage peut partager un gabarit et plusieurs animations. Les assets existants doivent être inventoriés avant génération.

## Animation et VFX

Acteurs: repos, marche, course, rotation, accroupissement, interaction, attaque, recharge, impact, incapacité, contention, secours. Armes: repos, tir, recharge, changement, inspection, surchauffe. Véhicules: entrée, sortie, déplacement, freinage, panne, feux. Effets: impact, étincelles, disruption, transfert, pluie, embruns, poussière, signal réseau, alerte, soins. Chaque effet a durée, ancrage, intensité, alternative sans flash et budget de particules. Audio: ambiances par zone, pas par surface, moteur par famille, interface, voix, signal de danger; mixage indépendant et sous-titres.

## Format et contrôle

Identifiants stables, manifestes versionnés, source et licence, pivot, dimensions, alpha, palette, gabarit, état de validation. Réutiliser le pipeline WebP existant et ses contrôles alpha. Prototypes acteurs 768×768 et viewmodels 512×512 selon pipeline actuel; toute nouvelle résolution doit être justifiée par mesure. Pas de sprite décoratif présenté comme animation complète. Contrôle visuel sur fonds clairs et sombres, directions, alignement, occlusion, lisibilité et performance.

## Ordre de livraison

1. Audit des assets présents et correspondances de catalogues.
2. Tranche verticale: port, un scooter, deux armes, trois rôles PNJ, une rencontre et un contrat.
3. Intégration des autres familles par lots, avec tests et manifeste.
4. Extension des zones et variantes seulement après validation des fondations.
