# Bible gameplay et systèmes — SOMA//MASSILIA

Extension de conception prospective de la version 0.6.0. Le [lore canonique](LORE_BIBLE.md), le [postulat](POSTULAT_SOURCE.md) et les limites du [README](README.md) prévalent sur les propositions. Tout élément nouveau ci-dessous est une cible non implémentée sauf mention explicite. Aucun changement de code ni de canon narratif.

## 1. Piliers et boucle

Préparer à Station Zéro → choisir corps, équipement, équipe et insertion → explorer → enquêter/combattre/pirater → arbitrer → extraire → traiter conséquences. Chaque contrat propose au moins deux voies réellement distinctes; les missions sociales conservent leurs restrictions. Aucun gain avant validation de l'objectif. Échec partiel: perte de preuve, dette ou blessure plutôt que blocage systématique. Les quatre modes partagent une horloge et un état du monde; Cortex ralentit sans rendre invulnérable, Spectre expose le corps abandonné.

## 2. Chair et combat

Étendre les quatre armes existantes avec posture, couverture, pénétration abstraite, dégâts localisés sur systèmes, bruit, chaleur et récupération. Types de dégâts: cinétique, thermique, électrique, disruption, contondant. Une cible neutralisée peut être sécurisée ou secourue; les civils ne sont pas des sources de butin. Télégraphier les attaques lourdes et permettre esquive, interruption ou retraite. Difficulté par coordination et ressources plutôt que sacs à PV. Prototype: 100 intégrité, blindage absorbant 30 %, endurance 100; valeurs à calibrer.

## 3. Arsenal

Chaque ligne représente une famille cible, pas une arme déjà disponible. Variantes de faction: fiabilité, ergonomie, signature, licence; éviter les simples recolorations.

| Famille | Rôle | Contrepartie |
|---|---|---|
| Pistolet | secondaire polyvalent | portée |
| Revolver magnétique | impact précis | cadence |
| Mitraillette | mobilité rapprochée | dispersion |
| Fusil d'assaut | polyvalence | encombrement |
| Fusil à pompe | brèche | distance |
| Carabine | précision mobile | chargeur |
| Fusil de précision | observation et tir distant | signature |
| Mitrailleuse | suppression | chaleur |
| Lanceur EMP | désactivation robotique | charge rare |
| Projecteur à impulsion | rupture de blindage | surchauffe |
| Lame monofilament | furtivité | contact |
| Matraque électrique | non-létal | contact |
| Filet de contention | capture | cibles lourdes résistantes |
| Outil industriel Forge | improvisation | lenteur |
| Drone utilitaire | reconnaissance et soutien | batterie |
| Brouilleur | rupture de liaison | zone limitée |
Modules: optique, alimentation, canon, poignée, logiciel, identification; compromis explicites. Munitions et énergie séparées. Maintenance à l'armurerie. Chaque arme exige sprite monde, viewmodel, animations, sons, icône et tests.

## 4. Véhicules et mobilité

Conserver les insertions existantes; pilotage futur. Modèle arcade à inertie, collisions, énergie, intégrité, sièges, cargaison, signature et propriétaire. Garage: achat, récupération légitime, réparation, assurance, peinture, modules. Pas de conduite dans les zones piétonnes fermées.

| Type | Usage | Limite |
|---|---|---|
| Scooter électrique | ruelles | fragile |
| Moto Mistral | liaisons rapides | exposée |
| Microcar | ville dense | peu de charge |
| Berline corporatiste | couverture sociale | contrôles |
| Fourgon atelier | transport équipe | lent |
| Blindé Euromed | escorte | très visible |
| Camion Forge | fret | gabarit |
| Taxi autonome | transport payant | traçable |
| Tram suspendu | transport collectif | itinéraire fixe |
| Skiff | Vieux-Port et Calanques | météo |
| Vedette | liaisons maritimes | carburant |
| Submersible | laboratoires | pression |
| Drone cargo | livraison | batterie |
| Navette aérienne | toitures | couloirs autorisés |
Prototype prioritaire: scooter et skiff, entrée/sortie, sauvegarde de position, panne, récupération à pied, caméra et contrôle manette. Les autres restent des cibles.

## 5. PNJ et population

Identité persistante distincte du corps: métier, faction, domicile, horaires, besoins, mémoire des interactions, relations dirigées, contrat et consentement. Types: docker, pêcheur, vendeur de marché, réparateur, chauffeur, livreur, artiste Velours, infirmier, chirurgien, courtier de licences, huissier, avocat de conscience, journaliste, pèlerin, cybermancien, ouvrier Forge, technicien réseau, plongeur, détenu, gardien, agent Euromed, mercenaire, contrebandier, réfugié, médiateur, recruteur, pilote, mécanicien. Chaque rôle a routine travail/repos/déplacement, réaction à alarme, dialogue et service éventuel. Les personnages nommés ne sont jamais remplacés par des clones génériques; les foules anonymes utilisent une simulation agrégée.

## 6. IA et comportements

Architecture hybride machine à états + score d'utilité. Perception locale: visibilité, bruit, témoignages, réseau; aucune connaissance omnisciente. États: routine, curiosité, investigation, alerte, engagement, recherche, retraite, reddition, secours, retour. Mémoire avec source, confiance, expiration. Archétypes: civil fuyant, civil témoin, garde patrouilleur, vigile contrôleur, éclaireur, tireur de couverture, lourd, flanqueur, médecin, hacker, drone sentinelle, drone réparateur, collecteur à ancres, chef tactique, cyberorganique territorial. Les groupes partagent les observations uniquement via communication disponible. Cortex: ordre explicite > sécurité immédiate > formation > initiative selon règle d'engagement. VÉNUS propose et influence sans retirer le contrôle du joueur. Tests: obstacle coupe vision, bruit attire sans révéler position exacte, reddition respectée, perte radio isole, agent ne traverse pas mur.

## 7. Spectre et cyberspace

Réseau de nœuds locaux: terminal, caméra, serrure, drone, relais, serveur de licence, archive de conscience, pare-feu, leurre. Programmes: scan, authentification, dérivation, brouillage, isolation, réparation, extraction, possession. Ressources charge, bande passante, trace et durée. Contre-IA: sentinelle, quarantaine, leurre, restauration, traque de session. Possession limitée aux cibles autorisées par les règles du jeu; sortie forcée en cas de perte de liaison. Prévoir voies physiques alternatives et conséquences de trace. Mécaniques fictives, sans dépendance à des systèmes réels.

## 8. Corps et implants

Familles de châssis cibles: civil économique, social premium, industriel, médical, infiltration, sécurité, militaire lourd, amphibie. Attributs mobilité, force, perception, résistance, capacité, dissipation, compatibilité, coût. Les huit familles existantes restent canoniques; extension par modules optiques, moteurs, peau, mémoire, réseau, énergie, respiration, interfaces. Transfert: vérifier destination, intégrité, licence, consentement et coût; transaction atomique; conserver inventaire selon emplacement physique. Tension somatique, fatigue et dette sont distinctes. Customisation: silhouette, peau, prothèses, vêtements, voix, accessoires; identité indépendante de l'apparence.

## 9. Ville et level design

Huit quartiers canoniques, chacun avec hub, zone hostile, raccourci, activité civile et objectif territorial. Vieux-Port: quais et marchés; Corniche: cliniques et terrasses; Velours: clubs et coulisses; Aubagne: ateliers et fret; Calanques: grottes et laboratoires; Notre-Dame: antennes et pèlerins; If: détention et archives; Couronne: sièges et licences. Extensions proposées: Estaque industriel, Joliette logistique, Garlaban énergétique, Cassis littoral, La Ciotat navale. Ne pas remplacer les huit cartes existantes. Verticalité par niveaux connectés, ascenseurs, escaliers, toitures; transitions lisibles. Mistral, embruns, chaleur, panne et marée modifient routes et perception sans bloquer toute progression.

## 10. Économie, factions et police

Prix = base × rareté × tension × réputation, bornés et annoncés. Ressources: crédits, pièces, énergie, preuves, licences, soins. Marchands spécialisés, stocks renouvelés par cycle, réparations, dette négociable. Éviter boucle de dette insoluble: missions sans coût initial et refuge. Sept factions canoniques; réputation individuelle distincte du contrôle territorial. Alerte locale à cinq états: calme, suspicion, recherche, intervention, verrouillage; décroissance selon preuves et témoins, pas par simple changement de vêtement. Les décisions affectent services, patrouilles, tarifs et dialogues. Aucune récompense répétée pour un relais déjà acquis.

## 11. Quêtes et activités

Campagne existante inchangée dans ses sept étapes et cinq conclusions. Contrats secondaires: escorte, sauvetage, récupération de mémoire, enquête, livraison, réparation, sabotage fictif, négociation, infiltration, capture, course, exploration submergée. Activités: marché, pêche technologique, arène non létale, courses de skiff, atelier, collecte de témoignages, dépannage réseau. Structure: commanditaire, prérequis, objectifs, alternatives, complication, extraction, conséquences, état d'échec. Génération par combinaisons validées de lieu/rôle/objectif; pas de contradiction avec morts, refus ou fins terminales.

## 12. Compagnons et Station Zéro

Conserver Nara, Idris, Salomé et leurs relations dirigées. Ajouter rôles recrutables proposés: pilote, mécanicien, éclaireur, médecin, analyste réseau, négociateur. Confiance, fatigue, convictions, compétences, blessures, disponibilité et droit de refus. Ordres: suivre, tenir, couvrir, déplacer, synchroniser, replier, capturer, secourir. Les treize installations existantes restent la base; garage, armurerie et laboratoire reçoivent des interfaces de gestion. Assignations hors mission avec durée, coût, résultat et risque annoncé. Pas de recrutement automatique d'un témoin.

## 13. Progression et équilibre

Cinq branches existantes à étendre sans double budget: combat, tactique, réseau, corps, influence (noms de travail à rapprocher du code). Déblocages horizontaux avant bonus multiplicatifs. Trois profils de difficulté: exploration, standard, exigeant; ajuster perception, coordination, économie et fenêtres de réaction, pas les conséquences narratives. Récompenses par objectif et découverte. Tutoriels intégrés au prologue, entraînement à Station Zéro. Aucun verrou de campagne exigeant du grind.

## 14. Présentation et production

Direction artistique: béton méditerranéen, calcaire, rouille maritime, azur, orange sodium, néons de licences, signalétique française et provençale originale. Sprites huit directions avec pivots cohérents; couches corps, vêtements, implants, armes; cycles repos, marche, course, tir, recharge, interaction, incapacité, contention. Véhicules: directions, roues, dégâts, feux, intérieur selon besoin. HUD distinct Chair/Cortex/Spectre/Syndicat, lisible sans couleur seule. Audio: mistral, port, tram, ateliers, radio, signatures de factions; sous-titres et indices visuels. Réduire mouvements/flashs, remappage et navigation manette.

## 15. Architecture et validation

Catalogues data-driven avec identifiants stables, références de sprites, statistiques, faction, statut et provenance. Entités: Consciousness, Body, NPC, Vehicle, Weapon, Implant, NetworkNode, Quest, District, Faction, Relation, WorldEvent. Simulation active locale, agrégée hors zone; budget initial 30 acteurs actifs et 60 figurants à mesurer. Sauvegarde versionnée, migration v6, transactions atomiques pour transfert, achat et extraction. Tests déterministes, lint, build, contrôle navigateur, tactile, manette et hors ligne. Ne jamais présenter une cible comme implémentée sans preuve. Critères: aucun doublon de récompense, aucune référence orpheline, reprise après interruption, routes alternatives, cohérence des fins.

## 16. Feuille de route

P0: catalogues, états IA, sauvegarde et tests de non-régression. P1: arsenal et combat, animations, PNJ routines, perception, Cortex. P2: scooter/skiff, garage, routes et collisions. P3: Spectre enrichi, économie, alertes et conséquences territoriales. P4: verticalité, extensions régionales, compagnons, activités et contrats. P5: équilibrage, accessibilité, performance, validation complète. Chaque lot exige une tranche jouable, assets intégrés, tests et mise à jour README/AUDIT/VALIDATION. Les volumes et paramètres sont des propositions, non des engagements de livraison.

## 17. Annexes de production — lot 02

- [Catalogues détaillés](DESIGN_CATALOGS.md) : 24 équipements, 18 véhicules, 36 rôles PNJ.
- [Atlas et missions](WORLD_MISSIONS_BIBLE.md) : 13 secteurs, 78 sous-zones, 13 contrats signatures, 20 missions secondaires.
- [Spécifications systémiques](SYSTEMS_SPEC.md) : IA, combat, Cortex, corps, implants, progression, économie et boss.

Les annexes sont des cibles de conception à valider et non des fonctionnalités livrées.

## 18. Annexes de production — lot 03

- [Personnages et relations](CHARACTERS_BIBLE.md) : 20 personnages originaux, six compagnons candidats.
- [Équipements et fabricants](EQUIPMENT_BIBLE.md) : dix fabricants, 40 pièces vestimentaires, inventaire et atelier.
- [Bestiaire](BESTIARY_BIBLE.md) : 20 profils de machines, faune et cyberorganiques.
- [Interfaces et assets](UI_ASSET_BIBLE.md) : 22 écrans, matrice de production et contrôles visuels.

Les dialogues sont des ébauches structurées, pas des scènes finales. Les catalogues sont prospectifs et nécessitent audit des assets existants, équilibrage et validation avant implémentation.

## Extension cyberpunk approfondie

- [Direction cyberpunk et transhumanisme](CYBERPUNK_DIRECTION.md) : corporations, mégastructures, dilemmes, augmentations.
- [Cyberspace profond](CYBERSPACE_DEEP_SPEC.md) : douze environnements, vingt programmes fictifs, huit contre-IA et six disciplines cybermanciennes.
- [Technologies et styles futuristes](FUTURE_STYLE_TECH_SPEC.md) : douze véhicules SF, seize armes/outils, douze styles et six ensembles militaires.

Les catalogues se recoupent potentiellement avec les lots précédents; dédupliquer avant attribution des identifiants définitifs. Toutes les extensions sont prospectives.

## Lot 05 — opérations et simulation

- [Opérations corporatistes](CORPORATE_OPERATIONS_BIBLE.md) : 24 synopsis, trois séquences détaillées, escouades et guerre économique.
- [Simulation urbaine](URBAN_SIMULATION_SPEC.md) : 30 types d'intérieurs, six logements, trafic, 24 infrastructures, météo et activités.
- [Progression et builds](PROGRESSION_BUILDS_SPEC.md) : 30 compétences à trois rangs, douze spécialisations de référence.

Les valeurs sont prospectives; mapper aux systèmes historiques avant migration. Les synopsis peuvent recouper les contrats précédents et doivent être dédupliqués. Aucun changement de code.

## Lot 06 — couverture transversale et audit

- [Systèmes transversaux](CROSS_SYSTEMS_SPEC.md) : santé, furtivité, exploration, logistique, recherche, médias, justice, accessibilité et rejouabilité.
- [Audit de couverture](COVERAGE_PRODUCTION_AUDIT.md) : matrice de 30 domaines, lacunes, localisation, audio, déduplication et neuf portes de production.

Audit documentaire uniquement; aucun test de code ni de navigateur exécuté. Les lacunes restantes sont explicites dans la matrice.

## Lot 07 — approfondissement des lacunes

- [Level design des mégastructures](MEGASTRUCTURE_LEVEL_DESIGN.md) : 16 bâtiments, 110 secteurs fonctionnels et liaisons.
- [Données de production](PRODUCTION_DATA_SPEC.md) : statistiques initiales des 20 profils de bestiaire existants, 24 recettes et 32 cues audio.
- [Missions scénarisées](MISSION_SCENARIOS_SPEC.md) : six opérations existantes détaillées, dialogues de travail, alternatives, conséquences et tests.

Les entrées existantes sont approfondies, pas comptées comme nouveaux modèles. Plans non géométriques, valeurs non testées, scripts non exécutables.

## Lot 08 — culture japonaise, modes alternatives et arcades

[ KŌSA et Passage Hikari](KOSA_HIKARI_CULTURE_BIBLE.md) : faction culturelle candidate, quartier Akihabara méditerranéen, 16 lieux, 22 styles vestimentaires, 88 concepts de tenues, cosplay, 12 mini-jeux arcade, huit personnages adultes, douze quêtes et événements. Les sept factions historiques restent intactes jusqu'à validation de la nouvelle faction; les catalogues sont à dédupliquer. Les mini-jeux sont des objectifs de développement, non des fonctionnalités déjà jouables.

## Lot 12 — fondation géographique et cohérence globale

[Spécification OSM et cohérence](WORLD_OSM_COHERENCE_SPEC.md) : décision utilisateur de fonder la ville sur les données géographiques réelles, couches de transformation 2197, streaming, contrats inter-systèmes, hiérarchie documentaire et priorités. Cette décision complète les cartes compactes historiques sans prétendre les avoir remplacées. Audit documentaire uniquement; licences et faisabilité technique à vérifier avant distribution.
