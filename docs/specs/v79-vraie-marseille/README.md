# Lot 25 — la vraie Marseille

Demande : Marseille reproduite au plus près du réel (emprises, relief, hauteurs, eau, cadastre), avec des textures
réalistes et le monde ouvert existant, puis étendue vers les Bouches-du-Rhône. Reste en v0.79.

## Ce qui est mesuré, interprété ou inventé

| Élément | Origine | Statut |
|---|---|---|
| Emprises, rues, identités | OpenStreetMap (extrait déjà livré) | source, non déplacée |
| Relief sous le joueur | IGN RGE ALTI 5 m, NGF-IGN69 | source ; 5 m devient le réglage par défaut |
| Altitude du sol, de l’égout et du faîte | IGN LiDAR HD 50 cm | mesuré par emprise, non certifié |
| Forme des toits | IGN LiDAR HD | pans plans ajustés à la surface, ressauts verticaux, cheminées ôtées ; écarts publiés dans le manifeste |
| Position, hauteur, envergure des arbres | LiDAR HD + proche infrarouge BD ORTHO | mesuré ; essence et feuillage interprétés |
| Sol et toits | IGN BD ORTHO 20 cm | photo, ombres du jour de prise de vue atténuées, arbres isolés effacés sous l’arbre 3D |
| Étages, année, usage | IGN BD TOPO | attributs source, un seul objet par emprise |
| Existence des bâtiments | DGFiP cadastre | contrôle croisé seulement |
| Commerces, terrasses, horaires | OpenStreetMap | position, métier, étage, terrasse et horaires sources ; mur choisi, largeur et dessin de vitrine interprétés |
| Bancs, corbeilles, arceaux, fontaines, boîtes aux lettres | OpenStreetMap | position source ; modèle interprété ; visuels, sans collision |
| Portes d’immeuble | jeu | interprétées, une par bâtiment, côté rue |
| Fenêtres, persiennes, enduits, génoises | jeu | interprétés (l’enduit suit l’année et l’usage) |
| Enseignes, lieux SÔMA | bible du jeu | fiction, posée sur des lieux réels masqués |

Aucune donnée n’est annoncée comme un relevé certifié « 1:1 ». Une valeur déclarée par OSM (hauteur, couleur, partie de
bâtiment) reste prioritaire. Sans mesure, le toit plat d’origine reste.

## Fabrication

Les sources brutes restent hors du dépôt. Aucun compte ni clé.

```sh
python game/tools/v79_marseille_fetch.py --cache CACHE                       # centre, 168 cellules
python game/tools/v79_marseille_build.py --cache CACHE --output game/art/marseille
python game/tools/v79_marseille_horizon.py --rasters RGEALTI --output game/art/marseille
```

Hors du centre : `metropole/import_tiles.py`, `metropole/surface_tiles.py`, `v69/terrain_tiles.py --step 5`, puis
`v79_marseille_build.py --vectors … --grid -12 12 -12 12` et `v79_marseille_pack.py`.

La fabrication demande Python avec numpy, scipy, rasterio, shapely ≥ 2.1, mapbox_earcut et Pillow ; le jeu n’en a pas besoin.

## Dans le jeu

- `marseille-core` / `marseille-runtime` : table des hauteurs, toits, arbres, photo, enduits. Toutes les règles passent
  par `heightReference` : murs, visée et collisions voient la même hauteur.
- `marseille-autour-runtime` : cellules voisines attachées quand on approche (deux rangs), retirées au-delà de trois.
  Les propriétaires existants (`v69.register`, `TERRAIN56.v69.attach`) refusent toute rupture de raccord.
- Horizon : relief IGN au pas de 100 m sur 32 × 32 km et photo associée.
- Aucun domaine de sauvegarde ajouté. Une partie enregistrée hors du centre recharge d’abord ses cellules.

## Lot 26 — la rue à hauteur d’yeux

- `marseille-rue` : 3 532 commerces et services de rez-de-chaussée lus dans les 168 cellules du centre, 3 465 posés sur une façade
  libre côté rue, 19 617 portes ; autour du centre, 1 209 sur 1 234 et 27 409 portes. Un mur mitoyen, un étage, une pente de plus de 1,3 m sur la largeur ou un mur trop bas
  annulent la vitrine. L’enseigne dit le métier ; aucun nom de commerce réel n’est repris.
- `marseille-commerce` : ces commerces servent. Manger, boire, se soigner contre des crédits, aux horaires OpenStreetMap quand la
  source les donne, sinon à des horaires habituels annoncés comme supposés. Le premier jour de la partie compte comme un lundi.
  Aucun état ajouté à la sauvegarde.
- Un lieu de la bible qui masque un immeuble masque aussi ses vitrines.
- Image : la photo aérienne ne verdit plus les voies sous les arbres ; la courbe de tons de jour garde lisible une ombre qui
  reçoit 20 % de la lumière du soleil.
- Absents : les arrêts de bus (la source ne donne que le point d’arrêt sur la chaussée), l’intérieur des commerces ordinaires.

### Reprise hors du centre (corrigé au lot 26)

La partie était parfois lue avant l'arrivée des cellules extérieures : sa position passait pour inconnue et la partie
était déclarée illisible, sans être effacée. Le chargeur v0.37 attend maintenant `__SOMA_AUTOUR79__.restored`, dans sa
propre limite de 90 s. L'import d'un fichier de partie charge aussi ses cellules avant la lecture. `browser_marseille`
retarde volontairement ces fichiers de 6 s pour rejouer le cas.
