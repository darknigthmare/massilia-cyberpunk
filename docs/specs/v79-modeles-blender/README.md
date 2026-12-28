# Lot 29 — modèles refaits sous Blender

Demande : que les humains, les véhicules, les armes et le reste cessent de ressembler à des jouets en blocs.

## Causes constatées

- **Silhouettes en blocs** : affichées pendant le chargement des modèles et dans tous les lieux que le moteur de la ville ne couvrait pas.
- **Formes trop lisses** : les modèles du lot 18 venaient de champs de distance, sans arêtes nettes ni détails fins.
- **Visages** : les têtes générées portaient des taches de cheveux sur les joues à courte distance.

## Choix

- Géométrie écrite en code, exécutée par Blender en module Python : reproductible, versionnée, sans service payant.
- Pas de fichier de texture. Le relief fin vient de la géométrie ; le grain du tissu, du cuir, de la peau et du métal est calculé par le nuanceur. Le tissage s'efface avant de produire un moiré.
- Les noms, emplacements de matière, articulations, points d'attache et cotes restent ceux des anciens paquets : ni collision, ni visée, ni dégât ne changent.
- Un habitant se compose d'un gabarit, d'un visage, d'une coupe, d'une tenue et d'accessoires. Le maquillage, l'iris et les sourcils s'accordent au teint et à la coloration.
- Anciens lieux : le même moteur, avec un éclairage intérieur. Le plafond et les murs ajoutés sont un décor, sans collision.

## Provenance

- « Human Base Meshes » 1.4.1, Blender Studio, CC0 : corps, mains et tête de départ, remodelés. Ces corps ne servent qu'à porter des vêtements.
- Tout le reste est original. Aucune marque, aucun modèle existant, aucun visage de personne réelle.

## Lot 31 — mobilier, vitres, habitacles

- **Mobilier** (`meuble-runtime.js`, `city-furniture.s79`, 76 modèles) : l'ancien constructeur en blocs est écouté, chaque meuble posé reçoit son modèle à la même place et à la même échelle. Les 17 380 poses de meubles des 473 lieux sont couvertes, plus 6 168 volumes anonymes. Collisions inchangées.
- **Vitres et habitacles** (`city-cabins.s79`) : 28 véhicules fermés. Vitres transparentes teintées, sièges, planche de bord, volant qui tourne. Conducteur assis si l'engin roule. Au volant, l'habitacle suit la caméra. Portée 28 m en Moyenne, 44 m au-dessus ; en Basse, vitres opaques et fichier non chargé.
- **Caméras de conduite** : « capot » et « poursuite » (touche V) filmaient depuis le siège, car la v0.44 gardait sa caméra pour elle. Corrigé ; la poursuite se rapproche au lieu d'entrer dans un mur.
- **Coût** (rendu logiciel, indicatif) : rue à 8 véhicules, 248 puis 293 tracés ; planque, 23 puis 47 tracés et 35 000 puis 80 000 triangles. Plafond des modèles relevé de 136 à 144 Mio.
- Si un véhicule fermé est réempaqueté, relancer `vehicles_cabins.py` puis `v79_cabins.cjs`.

## Limites

- Aucune mesure sur une vraie carte graphique. Le paquet des véhicules et celui des armes pèsent plusieurs fois les anciens.
- L'étrier de frein ne braque pas avec la roue avant.
- Vêtements et cheveux suivent les os, sans simulation.
- Quais, plinthes, poteaux fins, panneaux lumineux du club et de la zone rouge restent simples. Filets et barrières se voient à travers mais arrêtent toujours.
- Porte de véhicule ouverte : un battant ajouté, la caisse derrière reste fermée. Dans les engins volants à toit bas, le pilote est réduit. Doigts non articulés sur le volant.
