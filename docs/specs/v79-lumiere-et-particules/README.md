# Lot 30 — lumière, air et particules

Demande : ajouter, si absent et applicable, albédo, instancing GPU, shadow mapping, diffusion atmosphérique, diffusion sous la surface,
particules d'embruns, rayons du soleil, tone mapping filmique.

## Ce qui existait et ce qui a été ajouté

| Demande | Avant | Lot 30 |
| --- | --- | --- |
| Tone mapping filmique | ACES et exposition automatique | inchangé |
| Shadow mapping | une ou deux cascades, pénombre en Haute et Ultra | inchangé |
| Diffusion sous la surface | peau et feuillage | le feuillage ne s'éclaire plus à travers une ombre ou un nuage |
| Diffusion atmosphérique | ciel physique, brume grise au loin | la distance éteint le bleu plus que le rouge (coefficients de Rayleigh) ; visibilité réglée inchangée |
| Albédo | matières et photo aérienne IGN | réflectances bornées à des valeurs plausibles ; pelouse ramenée d'un bleu-vert à un vert d'herbe |
| Rayons du soleil | brume volumétrique à 110 m, absente en Basse | rayons calculés dans l'image, toutes qualités, selon la clarté de l'air et les nuages |
| Particules d'eau | absentes | rives par vent fort, étraves, pneus sur sol mouillé, impacts de pluie, plongeon |
| Instancing GPU | mer et ombres de contact | herbe en volume et particules, un appel de dessin chacune |

## Choix

- **Herbe** : seulement sur les surfaces végétales déjà déclarées et dessinées, jamais sur l'allée posée dessus. L'emprise vient d'OpenStreetMap ; les brins sont une mise en scène. Rayon : 15 m en Moyenne, 24 m en Haute, 32 m en Ultra, rien en Basse. Deux carreaux de 8 m au plus sont semés par image.
- **Particules** : réserve fixe de 1 400, plus 160 bouffées de fumée. Elles naissent d'états réels (vent, pluie, sol mouillé, vitesse des véhicules). Aucune collision, aucun effet sur la visée ou la sauvegarde. Arrêtées en pause, absentes en mouvements réduits.
- **Fumée, vapeur, brume de grenade** : elles étaient faites de cubes ou d'une trame de points ; elles passent par les particules douces. Sans le moteur de ville, ou en mouvements réduits, les anciens volumes restent : la brume de grenade cache la vue et doit rester visible.
- **Pluie** : un trait n'est jamais plus fin qu'un pixel, sinon il se pointille.
- Regrouper personnages et véhicules en instances n'a pas été retenu : une quarantaine d'objets à l'écran, tous de pose et de couleurs différentes.

## Mesure

Rendu logiciel, 960×540, même parc (V52-MC-E06-N03), même heure, médiane de 9 à 21 images. Ces temps ne disent rien d'une vraie carte graphique.

| Qualité | Avant | Après |
| --- | --- | --- |
| Basse | 891 ms | 988 ms |
| Moyenne | 1 267 ms | 1 458 ms (13 053 touffes) |
| Haute | 1 833 ms | 2 024 ms (35 187 touffes) |

## Limites

- Les rayons du soleil disparaissent quand le soleil est loin hors de l'image.
- La photo aérienne contient ses propres ombres ; elles ne sont pas retirées.
- L'herbe s'arrête net à la limite des données d'OpenStreetMap et ne porte pas d'ombre.
