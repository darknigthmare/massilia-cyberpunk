# Cap · Contrôle des adresses des six balises à plus de cinq mètres

**Aucune des huit positions examinées ne permet de désigner la porte du lieu avec une confiance suffisante.** Les six balises de jeu restent inchangées. Parmi les lieux étudiés, l’adresse BAN la plus proche d’un nœud de lieu se trouve à Simiane-Collongue, à 7,22 m.

Les [stations jouables](data/v78/escale-survey.json) conservent leurs positions et les identifiants des nœuds OSM. Les distances directes sont exprimées en mètres à partir des coordonnées de jeu en Lambert-93. Les valeurs sont arrondies au centimètre pour comparer les calculs. La précision des sources est moindre.

| Commune | Parcelle du lieu | Station au nœud OSM | Adresse BAN la plus proche du nœud | Écart au nœud |
| --- | --- | ---: | --- | ---: |
| La Fare-les-Oliviers | 13037000AA0007 | 6,70 m | 1 Impasse Magali | 10,24 m |
| Gardanne | 13041000BE0026 | 7,41 m | 251 Boulevard Pont de Peton | 21,45 m |
| Lambesc | 13050000AK0011 | 7,84 m | 34 Avenue Jean Monnet | 119,44 m |
| Mallemort | 130530000F1176 | 6,30 m | 340 Avenue de Craponne | 47,07 m |
| Peypin | 13073000AP0015 | 8,70 m | 115 Avenue de la République | 18,30 m |
| Simiane-Collongue | 13107000AD0168 | 5,31 m | 1 Place l'Hôtel de Ville | 7,22 m |

Une adresse proche peut désigner un autre lieu. Le type « entrée » dans la Base Adresse Nationale peut correspondre à un accès partagé depuis la voie publique. La certification communale porte sur l’adresse.

| Commune | Identifiant BAN examiné | Adresse | Position | Certifiée | Distance au nœud OSM | Distance à la station |
| --- | --- | --- | --- | --- | ---: | ---: |
| La Fare-les-Oliviers | 13037_5250_00001 | 1 Impasse Magali | segment | Oui | 10,24 m | 8,06 m |
| La Fare-les-Oliviers | 13037_1050_00001 | 1 Place Camille Pelletan | entrée | Oui | 24,57 m | 19,27 m |
| Gardanne | 13041_0922_00251 | 251 Boulevard Pont de Peton | entrée | Oui | 21,45 m | 17,73 m |
| Mallemort | 13053_0105_00384 | 384 Avenue de Craponne | entrée | Oui | 52,77 m | 47,22 m |
| Peypin | 13073_pm8lhi_00115 | 115 Avenue de la République | entrée | Oui | 18,30 m | 9,97 m |
| Peypin | 13073_0081_00020 | 20 Rue du Collet | entrée | Oui | 32,76 m | 33,87 m |
| Simiane-Collongue | 13107_3408_00001 | 1 Place l'Hôtel de Ville | entrée | Non | 7,22 m | 11,15 m |
| Simiane-Collongue | 13107_3350_00183 | 183 Cours des Héros | entrée | Non | 24,41 m | 27,75 m |

## Justification des rapprochements

1. **La Fare-les-Oliviers.** Le [nœud OSM](https://www.openstreetmap.org/node/11295992516) indique le 1 impasse Magali. Cette position de type segment se trouve dans l’emprise du bâtiment, à 0,80 m de son contour. Le [site municipal](https://www.lafarelesoliviers.com/) et le [SIRET 21130037100013](https://recherche-entreprises.api.gouv.fr/search?q=21130037100013) indiquent la place Camille Pelletan sans numéro. Le n° 1 de cette place est seulement une hypothèse.
2. **Gardanne.** Le [nœud de la pharmacie](https://www.openstreetmap.org/node/5774628809) porte le FINESS 130012065. La [fiche 52313329600013](https://recherche-entreprises.api.gouv.fr/search?q=52313329600013) associe ce même FINESS à Pharmacie Sud, boulevard Pont de Peton. Le n° 251 est relié à la parcelle BE 26 et à deux autres parcelles. Le nom du commerce diffère du libellé OSM. Aucune porte de pharmacie n’est attestée.
3. **Lambesc.** Le [nœud OSM](https://www.openstreetmap.org/node/690066380) mentionne le Domaine des Clarines et le n° 8, avec la graphie « Avenue du 8 Mail 1945 ». Le [SIRET 31032572500037](https://recherche-entreprises.api.gouv.fr/search?q=31032572500037) situe l’activité de traiteur au domaine des Clarines, avenue du 8 Mai 1945, sans ce numéro. L’archive BAN ne donne pas de n° 8 sur cette voie. Aucune adresse de substitution n’a été retenue.
4. **Mallemort.** L’adresse du [nœud de La Rose Pistache](https://www.openstreetmap.org/node/6169166868) correspond au 384 avenue de Craponne. Le [SIRET 81067735100019](https://recherche-entreprises.api.gouv.fr/search?q=81067735100019) mentionne la voie sans numéro et [plusieurs établissements](https://recherche-entreprises.api.gouv.fr/search?q=384%20Avenue%20de%20Craponne%20Mallemort) utilisent le n° 384. La position BAN est sur la parcelle du lieu, à 22,51 m du contour de son bâtiment.
5. **Peypin.** Le [site de la mairie](https://www.peypin.fr/) indique rue de la République. La [fiche SIRET 21130073600017](https://recherche-entreprises.api.gouv.fr/search?q=21130073600017) indique rue du Collet. La BAN rattache à la parcelle AP 15 deux entrées, le 115 avenue de la République et le 20 rue du Collet. La différence entre rue et avenue et l’absence de numéros dans les sources institutionnelles empêchent de trancher.
6. **Simiane-Collongue.** Le [bureau de La Poste](https://localiser.laposte.fr/bouches-du-rhone/simiane-collongue/simiane-collongue-131070) indique place de l’Hôtel de Ville sans numéro. Le [SIRET 35600000056758](https://recherche-entreprises.api.gouv.fr/search?q=35600000056758) indique le n° 6086, absent de cette place dans l’archive BAN. Le n° 1 est compatible avec la voie et la parcelle. La BAN rattache aussi à cette parcelle le 183 cours des Héros. Les deux positions sont non certifiées par la commune.

Les coordonnées BAN en Lambert-93 sont converties en coordonnées locales du jeu par X = Est − 840000 et Z = 6300000 − Nord. Les tests de parcelle utilisent les longitudes et latitudes de la BAN et d’OSM en degrés.

## Provenance et droits

- [Base Adresse Nationale, Bouches-du-Rhône](https://adresse.data.gouv.fr/data/ban/adresses/latest/csv/adresses-13.csv.gz), archive publiée le 18 décembre 2026 selon l’en-tête du fichier, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Le lien public pointe vers la dernière version. Le fichier contrôlé a pour empreinte SHA-256 7c14e62443c33f7631a27dc04b15fbe88ec1bb7e1977d088871e8f45555e0df9.
- [Cadastre ouvert, DGFiP et Etalab](https://cadastre.data.gouv.fr/), parcelles du 1er septembre 2026, Licence Ouverte 2.0.
- [© contributeurs OpenStreetMap](https://www.openstreetmap.org/copyright), licence ODbL 1.0, [extrait PACA Geofabrik](https://download.geofabrik.de/europe/france/provence-alpes-cote-d-azur-261219.osm.pbf) utilisé pour les nœuds et les emprises de Massilia. Les contours du jeu sont simplifiés.
- [API Recherche d’entreprises](https://recherche-entreprises.api.gouv.fr/), SIRENE et FINESS. Adresses et identifiants consultés le 20 décembre 2026, avec les sites officiels liés ci-dessus.

Ce rapprochement sert à évaluer la localisation dans le jeu. Il ne valide aucun itinéraire réel ni droit de passage.
