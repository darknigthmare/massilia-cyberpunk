# v0.79 — La ville affichée : spécification

Statut : cadrage validé par l'utilisateur le 15 décembre 2026 (questions/réponses de session). Aucun élément n'est encore implémenté ni vérifié en jeu.

## Décisions de l'utilisateur

| Sujet | Décision |
| --- | --- |
| Emplacement des visuels | Panneaux 3D en ville, écran de chargement, Codex des factions |
| Interaction avec les affiches | Piratage via le Cortex, scan menant à une mission, et affiches de simple décor |
| Mécaniques prioritaires | Toutes en parallèle : bail somatique SÔMA, réputation de faction, netrunning, missions/Acte IV |
| Ton | Mélange : publicités satiriques, histoire principale grave |
| Protagoniste | Personnalisable (origine au choix) |
| Antagoniste de l'Acte IV | SÔMA Concessions |
| Visuels supplémentaires | Portraits des PNJ, logos de faction, contre-pubs piratées, écrans de chargement |
| Livraison | Une seule édition v0.79 |

## Assets

Source unique : `game/art/prompts.json` → `game/tools/generate_illustrations.py` → `game/art/illustrations/*.webp` et `manifest.json` (SHA-256, modèle, provenance « générée par IA, interprétée »). Les images sont des interprétations artistiques ; elles ne décrivent aucune façade ou enseigne réelle.

## Propriétaires existants à réutiliser (constatés dans la baseline v0.66)

- **Réputation** : réputation par district (`reputation:{port:2}`, `station`, …) dans les effets de dialogue, et talents `presence-reputation`. La réputation de faction lit et écrit ce propriétaire ; elle ne crée pas de seconde réserve.
- **Dette SÔMA** : `state.debt`, `debtGain` (puce `chip-soma-lease`), paiement `debtPay`/`debtCost` et prérequis `debtMin`/`debtMax`. Le bail somatique prolonge cette dette.
- **Cortex/cyberdeck** : ressources, délais et charge neurale du cyberdeck v42 et domaine `core.v70`. Le piratage d'affiche est un programme de ce cyberdeck, pas une seconde énergie.
- **Missions** : contrats/histoires avec preuves physiques et rémunération unique (v0.74–v0.77).
- **Affiches existantes** : `NARRATIVE.posters` (textes par district), objets `poster` posés par `narrativeKiosk` (boîtes colorées dans la géométrie de zone), découverte via `discoverPoster` vers l'onglet Archives « Affiches ». Les panneaux 3D (F1) et le piratage (F4) partent de ces objets.
- **Passe d'enseignes** : le rendu WebGL dessine `zone.signs` dans un atlas canvas posé sur des quads orientés. C'est le point d'accroche des textures d'affiches.
- **Archétypes** : `ARCHETYPES` (acte II) ; l'origine du protagoniste s'y rattache si leur rôle correspond.

## Fonctionnalités et comportements observables

### F1 — Panneaux 3D en ville
Des affiches et publicités apparaissent sur des façades et des panneaux de la campagne, choisies selon le district (affiches SÔMA en Couronne Phocéenne, tracts NULL près de Station Zéro…). Critères : à l'échelle réelle, non bloquantes pour la navigation et les collisions, sans géométrie inventée présentée comme relevée ; budget de textures GPU borné et libéré au changement de scène.

### F2 — Écran de chargement
L'écran natif « Préparation de l'accès » de la carte (`#v62-loading`) affiche l'illustration du district courant et une astuce. La destination est une cellule réelle sans district conceptuel : c'est donc le district de départ qui est illustré. L'écran ne change ni la pause ni la transition.

### F3 — Codex des factions
Un panneau, ouvert depuis le menu Pause (section « Ville & contacts »), présente les 8 factions : logo, affiche, district, contact (portrait), texte de lore et réputation courante lue depuis le propriétaire existant. Échap reste géré par la pause native (capture sur `window`) : il revient au jeu et ferme aussi le Codex. « Fermer » ramène au menu Pause.

### F4 — Piratage d'affiche (Cortex)
Sur une publicité ciblée à portée et à vue, un programme du cyberdeck la remplace par sa contre-pub. Il coûte et respecte le délai du cyberdeck. Il modifie la réputation (gain auprès de NULL ou de Phocée Libre, perte auprès de SÔMA) et peut augmenter l'alerte locale. L'état piraté est éphémère ou persisté chez un propriétaire existant ; à décider au plan, sans créer de domaine `core.v79` sans justification.

### F5 — Scan menant à une mission
Le QR d'un tract NULL révèle un contrat existant ou nouveau et un tracé GPS. La mission garde ses preuves physiques et paie une seule fois.

### F6 — Bail somatique
Les augmentations SÔMA alimentent `state.debt`. Au-delà d'un seuil, des recouvreurs SÔMA traquent le joueur selon les règles de perception existantes. Le paiement, la renégociation ou la fuite vers Station Zéro sont des issues. Aucune reprise de membre n'est appliquée sans avertissement lisible.

### F7 — Réputation de faction
Les 8 factions sont reliées aux districts. Des seuils débloquent ou ferment des services, contrats et dialogues. Certaines rivalités sont exclusives (SÔMA contre NULL).

### F8 — Netrunning étendu
Extension du piratage aux caméras et drones avec les mêmes règles de coût, de délai, de portée et de ligne de vue. Pas de vision à travers les murs.

### F9 — Acte IV : SÔMA antagoniste
Suite de « Les rues se souviennent » : enquête sur la Couronne Phocéenne et confrontation avec la direction de SÔMA. Choix finaux selon les réputations. Ton grave ; satire réservée aux publicités.

### F10 — Protagoniste personnalisable
Au début d'une nouvelle partie, choix d'une origine parmi les districts : contact de départ, réputation initiale et dette initiale. Une sauvegarde existante conserve son état ; une origine absente prend une valeur par défaut explicite.

### F11 — Marseille réelle d'abord, cyberespace (demande du 15 décembre 2026)
L'utilisateur demande que le jeu ouvre la vraie carte et que l'ancienne zone soit conservée comme cyberespace d'un univers virtuel. Les boutons de démarrage mènent à une cellule réelle ; le menu Pause permet de plonger dans la ville conceptuelle et d'en revenir. Les histoires restent dans le cyberespace tant que leur portage vers la carte réelle n'est pas décidé.

## Hors périmètre

Refonte des parents gelés v0.66–v0.78, modification des données géographiques, extension physique de la campagne hors des 168 cellules.

## Validation attendue

Tests unitaires Node et Python par extension, reconstruction complète `build_v79.py`, étapes navigateur pour F1–F5 et F10, contrôle du sérialiseur réel pour F4, F6, F7 et F10. Voir [VALIDATION.md](../../development/VALIDATION.md).
