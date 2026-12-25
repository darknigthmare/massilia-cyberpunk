# Audit de couverture et plan de production — lot 06

Audit documentaire, pas audit du code. Baseline: README 0.6.0 et annexes de la branche. Statut D = documenté prospectivement; P = partiellement spécifié; I = implémentation annoncée par README, non retestée ici. Une ligne peut cumuler I/D.

| Domaine | Statut | Référence | Manque avant production |
|---|---|---|---|
| Campagne et fins | I/D | LORE_BIBLE | scripts complets et tests |
| Combat Chair | I/D | SYSTEMS_SPEC | audit statistiques et animations |
| Cortex | I/D | SYSTEMS_SPEC | tests nouveaux ordres |
| Spectre | I/D | CYBERSPACE_DEEP_SPEC | cartes et règles détaillées |
| Syndicat | I/D | GAMEPLAY_BIBLE | simulation économique |
| Armes | D | DESIGN_CATALOGS | déduplication et assets |
| Véhicules | D | FUTURE_STYLE_TECH_SPEC | prototype pilotage |
| PNJ | D | CHARACTERS_BIBLE | dialogues individuels finaux |
| IA | D | SYSTEMS_SPEC | comportement exécutable |
| Corps et implants | I/D | CYBERPUNK_DIRECTION | mapping historique |
| Vêtements | D | EQUIPMENT_BIBLE | gabarits et sprites |
| Bestiaire | D | BESTIARY_BIBLE | statistiques et animations |
| Quartiers | I/D | WORLD_MISSIONS_BIBLE | plans détaillés |
| Mégastructures | D | CYBERPUNK_DIRECTION | plans par étage |
| Intérieurs | D | URBAN_SIMULATION_SPEC | cartes et props |
| Logements | D | URBAN_SIMULATION_SPEC | économie et UI |
| Missions secondaires | P | CORPORATE_OPERATIONS_BIBLE | scénarios complets |
| Progression | I/D | PROGRESSION_BUILDS_SPEC | migration et équilibre |
| Santé et furtivité | D | CROSS_SYSTEMS_SPEC | prototype |
| Base et logistique | I/D | CROSS_SYSTEMS_SPEC | affectations |
| Recherche | D | CROSS_SYSTEMS_SPEC | recettes détaillées |
| Médias et justice | D | CROSS_SYSTEMS_SPEC | états et dialogues |
| UI et assets | D | UI_ASSET_BIBLE | maquettes et inventaire réel |
| Audio | P | UI_ASSET_BIBLE | liste de cues et mixage |
| Accessibilité | I/D | CROSS_SYSTEMS_SPEC | matrice périphériques |
| Performance | P | GAMEPLAY_BIBLE | mesures réelles |
| Sauvegarde | I/D | GAMEPLAY_BIBLE | migration et tests |
| Localisation | P | présent document | glossaire et traduction |
| Distribution | I/P | README | validation release |
| Multijoueur | hors périmètre | README | décision explicite nécessaire |

## Localisation et audio
Langue source française; glossaire stable pour Chair, Cortex, Spectre, Syndicat, Revenant, Incarnation, tension somatique, licence. Prévoir clés de texte, variables nommées, pluriels, sous-titres, traduction anglaise ultérieure sans changer IDs. Éviter accents caricaturaux. Audio: ambiances par quartier, pas par surface, moteur par famille, interface par mode, alertes, voix, musique adaptative exploration/suspicion/combat/extraction. Transitions progressives; volume séparé; aucun morceau de licence d'inspiration repris. Chaque cue a ID, déclencheur, durée, boucle, priorité, spatialisation, provenance et alternative visuelle.

## Tranches de production et portes de validation
| Lot | Dépendances | Démonstration minimale |
|---|---|---|
| A | inventaire code/assets, déduplication | catalogues valides, zéro référence orpheline |
| B | A | une rue du port, trois PNJ, deux armes, une mission à deux voies |
| C | B | scooter et skiff, entrée/sortie, panne, sauvegarde |
| D | B | un espace Spectre profond, retour au corps, contre-IA |
| E | B | un bâtiment à trois secteurs connectés, ascenseur et secours |
| F | B/C/D/E | une opération corporatiste avec conséquences persistantes |
| G | F | compagnons, économie, logement, activités |
| H | G | extensions régionales et contenu supplémentaire |
| I | tous | accessibilité, performance, migration, QA et publication |

Chaque porte exige tests automatisés, contrôle navigateur, journal des limites et assets validés. Pas de date ni volume commercial garanti. Les lots peuvent être parallélisés uniquement si leurs dépendances sont stables.

## Règles de déduplication
Même fonction et silhouette = variante; même nom et rôle = candidat à fusion; identifiants historiques préservés; alias documentés; nouveaux IDs attribués après inventaire. Ne pas additionner mécaniquement les quantités de plusieurs annexes. Une entrée peut être concept, prototype, intégrée, testée ou publiée: statuts distincts. La bible n'est pas une preuve d'implémentation.

## Priorités encore ouvertes
Plans étage par étage, scripts de missions complets, statistiques de bestiaire, recettes individuelles, dialogues finaux, inventaire d'assets existants, mesures moteur, maquettes UI et validation des licences. Les traiter avant de multiplier les concepts. Le jeu reste solo local sauf décision explicite contraire.
