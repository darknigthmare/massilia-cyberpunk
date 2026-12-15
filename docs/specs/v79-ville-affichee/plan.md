# v0.79 — Plan et tâches

Une seule édition, livrée par lots internes vérifiés dans l'ordre. Chaque lot ajoute une extension `game/tools/v79_*.py` et ses sources `game/src/v79/*.js`, selon le contrat de `build_v78.py`.

| Lot | Contenu | Extension | Dépend de |
| --- | --- | --- | --- |
| 0 | Socle de l'édition : `build_v79.py` (parent 0.78 gelé), visualiseur, serveur, cache de lancement, `lancer.py`, hébergement, copie des assets illustrés | `v79_edition` | — |
| 1 | F2 écran de chargement, F3 Codex des factions | `v79_codex` | 0 |
| 2 | F1 panneaux 3D par district | `v79_billboards` | 0 |
| 3 | F7 réputation de faction (vue sur la réputation par district existante) | `v79_factions` | 1 |
| 4 | F4 piratage d'affiche, F8 caméras et drones (programmes du cyberdeck) | `v79_netrun` | 2, 3 |
| 5 | F5 scan menant à une mission, F6 bail somatique (dette et recouvreurs) | `v79_soma` | 3, 4 |
| 6 | F10 origine du protagoniste | `v79_origin` | 3 |
| 7 | F9 Acte IV, SÔMA antagoniste | `v79_act4` | 3–6 |
| 8 | Rapport `FEATURE_REPORT.json`, `README_v79.md`, README racine | — | tous |

## Tâches du lot 0

1. Lire `build_v78.py`, `tools/build_metropole_viewer_v78.py`, `serve_v78.py`, `launch_cache_v78.py` et les tests `game/tests/v78/test_build_v78.py`.
2. Exécuter `python3 lancer.py --prepare-only` pour obtenir la sortie 0.78 et son SHA, qui deviendra `PARENT_SHA256`.
3. Créer les fichiers 0.79 en gelant les sources 0.78 dans `FROZEN_PARENT_SOURCES`.
4. Servir `game/art/illustrations/` avec le jeu (serveur local et hébergement Vercel).
5. Tests : reconstruction, vérification, refus d'une source gelée modifiée.

## Risques

- Taille : 7 systèmes dans une seule édition. Chaque lot doit rester vérifiable seul.
- Panneaux 3D : intégration au rendu WebGL maison (textures, budget, libération) à étudier avant toute estimation.
- Persistance : F4, F6, F7 et F10 touchent la sauvegarde. Identifier pour chacun le propriétaire existant avant d'ajouter de l'état.
