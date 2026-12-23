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
