# Réaudit moderne — 15 décembre 2026

Main 22af993ffbdd1c60a421804adc04b3c27cc99df9, branche avancée feat/centre-fidelity-report fdd0fab51c63ab97bfc4a8e64c05bc2f203e4efb: 12 commits en avance, 1 en retard, divergence. 14 PR historiques toutes fusionnées. Branche d'import fondée sur la branche avancée; fusion de main et QA à effectuer avant publication. Ne pas écraser les producteurs historiques.

| Domaine | Existant documenté | Raccordement |
|---|---|---|
| Moteur | WebGL2, Python reconstruction, JS | conserver, pas de raycaster rétro |
| Géographie | 168 cellules 250m, 10,5 km² campagne | étendre cellules existantes |
| Métropole | survol 92 communes, 51809 cellules vectorielles, 52020 secteurs relief IGN 5m | cache hors Git; distinguer survol et jeu physique |
| Projection | Lambert-93, NGF-IGN69 | conserver |
| Bâti | branche avancée 26163/34986 objets avec égout ou estimation LiDAR | couverture de sources, pas fidélité 1:1; survol distinct de campagne |
| Mobilité | véhicules terrestres, GPS, Cigale RR 3D sur branche avancée | étendre flotte, pas réimplémenter conduite |
| IA | perception, radio, contre-jeu, citoyens sur branche avancée | étendre routines et économie |
| Combat | armes, enrayage, recharge, Cortex, cyberdeck | adapter concepts aux propriétaires existants |
| Missions | histoires, contrats, Acte III, preuves et remises | mapper IDs et canon avant ajout |
| Présentation | matériaux, ciel, visière, terminal, atelier moto sur branche avancée | conserver pipeline 3D |
| Hikari | bible importée, intégration non attestée | géoréférencer parcelles, commerces et activités |
| Sauvegarde | continuité moderne propre | ne pas importer schéma v6 rétro |

Priorité: réconcilier main et branche avancée, vérifier build et tests modernes, inventaire des systèmes historiques et IDs, overlay fictionnel géoréférencé, tranche Hikari et raccordement narratif. Ne pas importer les prototypes rétro. Les sept factions/cinq fins et concepts de la bible commune doivent être rapprochés du canon moderne avant migration. Les sources OSM/IGN et licences existantes sont conservées; aucun téléchargement massif ni nouvelle donnée géographique effectué. Audit README, guide v78 et liste de fichiers comparés; pas de tests relancés ni audit exhaustif des sources.
