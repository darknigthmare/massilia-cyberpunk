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

## Limites

- Aucune mesure sur une vraie carte graphique. Le paquet des véhicules et celui des armes pèsent plusieurs fois les anciens.
- Vitres opaques sans habitacle ; l'étrier de frein ne braque pas avec la roue avant.
- Vêtements et cheveux suivent les os, sans simulation.
- Le mobilier des anciens intérieurs reste en volumes simples.
