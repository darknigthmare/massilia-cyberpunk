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
| Parcelles (section, numéro, contenance, limites) | DGFiP, plan cadastral, format Etalab du 2026-09-01 | affichées à la demande ; limites indicatives, jamais un mur ni un propriétaire |
| Commerces, terrasses, horaires | OpenStreetMap | position, métier, étage, terrasse et horaires sources ; mur choisi, largeur et dessin de vitrine interprétés |
| Profondeur de la mer | EMODnet Bathymetry (CC-BY 4.0) | source, maille d'environ 100 m rééchantillonnée ; elle ignore les ports et les criques étroites |
| Plages de sable | OpenStreetMap (`natural=beach`) | contour source ; grain interprété |
| Paroi calcaire | jeu | grain interprété sur relief et teinte mesurés |
| Intérieur des commerces | jeu | fiction, à une adresse, un métier et des horaires sources |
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

## Lot 27 — littoral, intérieurs, toute la commune

- **Régions** : `art/marseille/regions.json` liste les régions livrées (`autour`, `prado`), `local/regions.json` celles préparées sur la machine (ignorées par Git et par l'hébergement). La première région qui contient une cellule la garde. Une cellule est retenue si son relief est complet et si elle porte une voie, un sentier, un quai ou une plage.
- **Outil** `v79_marseille_commune.py` : enchaîne les étapes existantes par blocs de 12 × 12 cellules. Socle commun (rues, voirie, relief) réutilisé ; relevé terminé réutilisé après un arrêt. Marseille lit l'extrait OSM déjà installé ; une commune qu'il ne couvre pas lit l'extrait départemental d'OpenStreetMap France et le contour de geo.api.gouv.fr. Mesuré ici : socle de la commune 26 min, bloc « Prado » (145 cellules neuves) 8 min sur 3 processus, données brutes déjà présentes ; Aix 16 cellules, 1 min après son socle.
- **Mer** : `v79_marseille_mer.py` produit `mer.json.gz` (321 × 321 à 100 m, décimètres). `marseille-core.openSea` distingue la mer d'un bassin de port ; la nage et l'eau dessinée lisent la même source.
- **Commerces** : `shop-runtime` compose la salle à partir de l'adresse (toujours la même), avec des rayonnages par métier. Aucun nom réel. Les clients suivent l'horloge du jeu ; un commerce qui ferme laisse finir sa visite.
- **Sol** : seules la chaussée et les trottoirs gardent leur dessin ; pelouse, terre et esplanade suivent la photo. En cellule bâtie, le vert hors pelouse déclarée est traité comme une couronne d'arbre photographiée.
- Limites : la rade fine (roches, digues sous l'eau) n'est pas mesurée ; pas de raccord garanti entre deux extraits OSM (voir lot 31 pour les communes voisines).

## Lot 31 — cadastre, commune entière, communes voisines

- **Cadastre** : `v79_marseille_cadastre.py` lit les parcelles du plan cadastral (DGFiP, format Etalab, édition datée) et les range par cellule dans une couche à part, `art/marseille/cadastre/`. Une parcelle à cheval figure dans chaque cellule touchée. Médiane de l'écart entre surface dessinée et contenance déclarée, dans la cellule centrale : moins de 5 % (essai automatique).
- **Dans le jeu** (`marseille-cadastre.js`) : la touche `,` affiche les limites, posées sur le relief, la parcelle sous les pieds, sa section, sa contenance déclarée et un plan de 90 m orienté au nord. Le plan cadastral n'est pas un bornage : aucun mur, obstacle ou nom de propriétaire n'en est déduit. L'affichage est éphémère, rien n'est sauvegardé.
- **Outil de commune corrigé** : un bloc sans aucune cellule praticable (pleine mer) arrêtait toute la fabrication ; il est maintenant noté vide et la suite continue.
- **Communes voisines** : l'extrait OSM déjà installé couvre en entier Allauch, Aubagne, Cassis, Carnoux, La Ciotat, Gémenos, La Penne-sur-Huveaune, Plan-de-Cuques, Roquefort-la-Bédoule et Septèmes. L'outil le choisit quand il couvre au moins la moitié de la commune : même source que Marseille, donc les raccords stricts existants s'appliquent et l'on passe à pied. `--departement` force l'autre extrait ; entre les deux sources, la limite reste fermée.
- **Produit et parcouru** : 3 282 cellules de la commune (205 km²), 652 Mo ; laissées de côté : 68 au relief IGN incomplet, 252 sans aucune voie, 3 hors de l'extrait OSM. Voisines : La Penne-sur-Huveaune 59 cellules, Plan-de-Cuques 143, Septèmes-les-Vallons 291 (31 km², 108 Mo). Vus dans le jeu : L'Estaque, Luminy, les bords de Saint-Menet et La Penne ; les trois communes voisines rejointes à pied depuis Marseille, écart métrique nul.
- **Remise des données** : `v79_marseille_publish.py` fait des archives d'environ 160 Mo et inscrit leurs empreintes dans `data/v79/marseille-packs.json` ; `v79_marseille_install.py` les télécharge depuis la version GitHub `marseille-donnees-2026.12`, ou les prend à la racine du jeu.
- **Sauvegarde au loin** : le contrôle de sauvegarde ne connaissait que les cellules chargées. Une cellule réelle déchargée reste maintenant un lieu connu pour les véhicules et objets ; la position du joueur exige toujours une cellule présente.
