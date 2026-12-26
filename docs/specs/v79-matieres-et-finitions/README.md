# Lot 28 — matières, finitions, armes alternatives

Demande : skins spéciaux, armes alternatives, image relevée partout où elle restait pauvre (normales, creux, bruit procédural,
ombres douces, diffusion sous la peau, reflet plan, caustiques, brume volumétrique, Fresnel, ACES, bloom).

## Ce qui existait et ce qui a été ajouté

| Demande | Avant | Lot 28 |
| --- | --- | --- |
| ACES, bloom, Fresnel, brume volumétrique, bruit procédural | présents | inchangés ; plus denses en Ultra |
| Normales, creux, rugosité par matière | bruit de surface seul | neuf matières générées, voir `city-matter.LAYERS` |
| Ombres douces | flou fixe | pénombre liée à la distance de l'obstacle, Haute et Ultra |
| Peau | teinte enveloppante | diffusion selon la courbure, oreilles traversées par le soleil |
| Caustiques | absentes | fond de l'eau, quais et coques, même champ de vagues que la surface |
| Reflet plan | miroirs des salles d'arcade seulement | la ville dans l'eau, Ultra seulement |

## Choix

- Une seule texture en tableau sur la dernière unité libre du nuanceur de ville. Une couche est calculée par image ; il n'y a ni fichier ni téléchargement.
- La couleur d'un sol ou d'un mur reste celle de la source (photo aérienne, données). La matière n'y ajoute que du relief.
- La carte d'ombres ne rend que des comparaisons. La distance de l'obstacle est donc estimée par trois comparaisons décalées : c'est une approximation, pas une mesure.
- « Ultra » n'est jamais choisi par le réglage automatique.
- Une finition est un motif (18 formules) et quatre couleurs. Elle est lue par le rendu et par rien d'autre. Les faits qui en débloquent dix sont relus dans l'état des modules concernés, jamais recopiés.
- Les armes alternatives ont leur propre liste, pour que « 21 armes de la bible » reste vrai.

## Limites

- Aucune mesure sur une vraie carte graphique. Les temps relevés viennent d'un rendu logiciel.
- Le reflet plan ne contient pas les personnages lointains ni les effets.
- En rendu d'origine et en « Basse », ni matières ni pénombre ; les finitions gardent leurs couleurs en « Basse » et disparaissent en rendu d'origine.
