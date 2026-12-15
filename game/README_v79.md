# v0.79 — La ville affichée (en cours)

Cette édition construit la v0.79 sur la v0.78 gelée. Elle est livrée par lots ([spécification](../docs/specs/v79-ville-affichee/spec.md), [plan](../docs/specs/v79-ville-affichee/plan.md)). Les producteurs 66–78 restent gelés.

## Lancer

```sh
python3 lancer.py --prepare-only
python3 lancer.py --no-browser
python3 game/tools/serve_v79.py --no-browser --port 8790
```

## Illustrations

Les 43 illustrations de `game/art/illustrations/` (affiches, publicités, contre-pubs, logos, portraits, écrans de chargement, key art) sont générées par IA à partir de `game/art/prompts.json` avec `game/tools/generate_illustrations.py`. Ce sont des interprétations artistiques ; elles ne représentent aucune façade, enseigne ou personne réelle. Le build vérifie chaque fichier contre le SHA-256 de `manifest.json`, et l'hébergement les copie à côté du HTML.

## Lot 0 — socle de l'édition

`build_v79.py`, `tools/build_metropole_viewer_v79.py`, `tools/serve_v79.py` et `tools/launch_cache_v79.py` reprennent le contrat de la v0.78 : parent 0.78 reconstruit et contrôlé par SHA-256, sources 0.78 gelées et entrées inchangées pendant la reconstruction. Le lanceur et l'hébergement visent la 0.79.

## Lot 1 — Codex des factions et écran de chargement

- **Codex des factions** : le menu Pause, section « Ville & contacts », ouvre un Codex des 8 factions avec logo, affiche, district, contact (portrait) et lore. La réputation affichée est lue dans `state.reputation[district]` ; aucun état ni domaine de sauvegarde n'est ajouté. « Fermer » ramène au menu Pause. Échap reste géré par la pause native : il revient au jeu et ferme aussi le Codex.
- **Écran de chargement** : l'écran natif « Préparation de l'accès » de la carte (`#v62-loading`) affiche l'illustration du district courant et une astuce. Un district sans illustration reçoit une image stable choisie parmi les 8. L'habillage disparaît quand l'écran natif se masque. La pause et la transition restent celles du jeu.

## Marseille réelle d'abord, cyberespace ensuite

Le jeu démarre désormais dans la vraie carte : les cellules OSM/IGN du centre de Marseille.

- **Accueil** : « Entrer dans Marseille » devient le premier bouton, mis en avant. « Reprendre » et « Nouvelle continuité » gardent leur logique de sauvegarde native, puis amènent le joueur dans la cellule réelle mémorisée par l'Atlas : `selected`, sinon la dernière visitée, sinon `V52-MC-33`. Un démarrage refusé ou en échec garde son panneau et ses messages.
- **Cyberespace** : l'ancienne ville conceptuelle (Station Zéro, Hall Saint-Charles Zéro, districts de l'histoire) est conservée telle quelle comme *Néo-Massilia simulée*. Le menu Pause, section « Carte & exploration », propose « Plonger dans le cyberespace », qui rejoint le dernier lieu conceptuel enregistré par l'Atlas (`lastHistorical`), puis « Revenir à Marseille réelle ».
- **Signalétique** : dans le cyberespace, un bandeau « CYBERESPACE · NÉO-MASSILIA SIMULÉE » et une trame visuelle légère s'affichent. Ils ne changent ni la visée, ni les collisions, ni la pause.
- **Refus** : la transition est refusée en conduite, pendant une autre transition ou en état de récupération. Aucun état ni domaine de sauvegarde n'est ajouté ; les propriétaires restent `__SOMA_V54__.enter` (cellule réelle) et `enterZone` (zone conceptuelle).

Les histoires, contrats et contacts existants restent attachés aux zones conceptuelles : ils se jouent donc aujourd'hui dans le cyberespace.

## Validation

```sh
node --test game/tests/v79/*.test.cjs
python3 -B -m unittest discover -s game/tests/v79 -p 'test_*.py'
python3 -B game/tools/serve_v79.py --port 8829 --no-browser &
node game/tests/v79/browser_codex.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
node game/tests/v79/browser_cyberspace.cjs --url http://127.0.0.1:8829/SOMA_MASSILIA_URBAIN_v0_79.html
```

Le test navigateur utilise un profil neuf, Chromium et SwiftShader. Il ouvre le Codex depuis le menu Pause et contrôle les 8 factions et le chargement de toutes les images, puis la fermeture par le bouton et par Échap. Il affiche l'écran de chargement dans la carte ouverte, contrôle l'image servie et vérifie l'absence d'erreurs. L'écran de chargement est déclenché au niveau du DOM : le voyage réel vers une cellule n'est pas rejoué. Ce n'est pas une campagne humaine.

`browser_cyberspace.cjs` accepte `--start continueGame|newGame|v54-explore`. Un profil neuf sauvegarde dès le chargement : « Nouvelle continuité » affiche alors la confirmation native, que le test accepte. Si cette confirmation est refusée, le démarrage est annulé et l'accueil reste affiché.

## Lots restants

Panneaux 3D par district (lot 2), réputation de faction (3), piratage d'affiches et netrunning (4), scan menant à une mission et bail somatique (5), origine du protagoniste (6), Acte IV avec SÔMA comme antagoniste (7). Rien de ces lots n'est encore implémenté.
