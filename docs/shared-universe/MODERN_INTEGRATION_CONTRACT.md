# Contrat d'intégration de la bible moderne — lot 13

Référence: AGENTS.md, README.md, game/README_v78.md sur la branche avancée. Spécification documentaire; aucune modification de runtime.

## Invariants techniques
- WebGL 2 natif, JavaScript et préparation Python. Ne pas importer Next.js, raycaster ou sauvegarde v6 rétro.
- Préserver les producteurs 66–77 et les 27 originaux protégés; modifier les extensions courantes ou une édition suivante selon build_v78.py. Ne jamais modifier les HTML générés.
- Conserver Lambert-93, NGF-IGN69, identités OSM et masques NoData. Distinguer géométrie source, estimation et fiction.
- Les augmentations utilisent le cyberdeck existant et core.v70 selon AGENTS; vérifier le propriétaire actuel avant tout changement. Ne pas créer de seconde énergie ou sérialiseur parallèle.
- F1–F4 consommables, Maj+F1–F4 Cortex; préserver commandes, pause, transitions et import.

## Registre de raccordement
| Concept importé | Propriétaire ou référence moderne connue | Décision |
|---|---|---|
| Corps sous licence | canon moderne à inventorier | adapter sans importer sauvegarde rétro |
| Chair | campagne WebGL2 | conserver rendu 3D |
| Cortex | cyberdeck et core.v70 | étendre ordres seulement après inventaire |
| Spectre | hack existant | ajouter espaces numériques sans seconde énergie |
| Syndicat | missions et territoires à inventorier | réutiliser état existant |
| Véhicules | drive-runtime, Cigale RR | étendre modèles et contrôles existants |
| PNJ | citizens-runtime, civic-runtime | étendre routines et services |
| Missions | missions-runtime | conserver preuves, remise et récompense unique |
| Interface | visor-runtime, terminal-runtime | intégrer menus sans HUD parallèle |
| Hikari | nouveau contenu | overlay fictionnel, parcelles et accès |
| Tenues | modèle pilote Cigale, gabarits à inventorier | 3D modulaire, pas sprites rétro |
| Arcades | nouveau contenu | mode isolé avec retour sûr et état local |

Les chemins runtime ci-dessus désignent les modules recensés sur feat/centre-fidelity-report; les signatures et appels ne sont pas audités exhaustivement.

## Overlay 2197
Chaque transformation doit déclarer identifiant stable, cellule, coordonnées métriques, ancre OSM facultative, opération ajouter/masquer/modifier, provenance fictionnelle, géométrie, collision, navigation, accès, état et version. Aucun changement de source OSM/IGN. Une rue fictive n'est jamais présentée comme une rue réelle. Les entrées intérieures ont un retour sûr, et les passerelles ont un niveau vertical explicite. Le survol historique et la campagne futuriste peuvent partager le socle sans confondre leurs couches.

## Tranche Hikari
Choisir une parcelle réelle après inspection du graphe et des collisions, sans coordonnées inventées. Prévoir rue commerçante, Circuit 16, Maison Dentelle, café BD & Manga, boutique de mode, trois PNJ adultes, une quête facultative et une borne de rythme. Les activités n'interrompent pas les missions urgentes sans avertissement. Retour à la position et au mode précédents; pas de récompense double. Les modèles 3D doivent être inspectés dans le moteur, à échelle réelle. La géographie et le contenu local prévalent sur une copie d'Akihabara.

## Portes de validation
1. Réconcilier main et branche avancée; vérifier le commit manquant et les conflits avant fusion.
2. Exécuter les contrôles de préparation et de vérification du lanceur; lire les tests v78 pertinents.
3. Inventorier propriétaires de données, sauvegarde, rendu, missions et navigation.
4. Valider un overlay fictionnel isolé, sans modifier les sources géographiques.
5. Valider une entrée/sortie d'intérieur et une interaction Hikari.
6. Étendre uniquement après mesures et non-régression.

Aucun test exécuté dans ce lot documentaire. Les chiffres historiques ne sont pas des preuves nouvelles. Pas de nouvelle famille de gameplay nécessaire à ce stade.
