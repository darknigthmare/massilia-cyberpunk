# Simulation urbaine, intérieurs et infrastructures — lot 05

Cibles prospectives. Les cartes raycastées actuelles restent le socle; verticalité par secteurs connectés.

## Intérieurs visitables (30 types)
| Catégorie | Intérieurs | Interactions |
|---|---|---|
| Résidentiel | studio capsule, appartement populaire, loft Corniche, résidence collective, refuge | repos, rangement, visite autorisée |
| Commerce | supérette autonome, armurerie, boutique techwear, marché d'implants, concessionnaire | achat, vente, comparaison |
| Services | clinique, garage, atelier, banque de licences, tribunal | soins, réparation, recours |
| Culture | club Velours, bar, arcade, galerie sensorielle, sanctuaire | dialogue, activités, témoignages |
| Infrastructure | gare, station ferry, centrale, data center, usine | transport, maintenance, réseau |
| Sécurité | poste Euromed, caserne, hangar blindé, prison, centre de contrôle | accès conditionnel, enquête, mission |

Chaque intérieur possède entrée, sortie, niveau d'accès, horaire, occupants, services, alimentation, réseau, éclairage, collision et point de sauvegarde logique. Les appartements privés exigent autorisation ou contexte de mission; pas de récompense automatique à l'intrusion.

## Habitation du Revenant
Six types cibles: capsule, chambre refuge, appartement populaire, loft, atelier-logement, cabine de navire. Station Zéro reste le hub canonique. Achat ou location, coût annoncé, rangement, repos, personnalisation, terminal et exposition de souvenirs. Pas de perte d'objet unique lors d'expulsion; récupération au refuge. Le mobilier ne procure pas de bonus cumulatif illimité.

## Vie quotidienne et trafic
Horaires par métier, destination et itinéraire. Les véhicules suivent graphe routier, feux, passages piétons, arrêts, priorité de secours. Simulation locale cible: 12 véhicules actifs, 30 acteurs, 60 figurants, à mesurer; hors zone, flux agrégés. Embouteillage temporaire avec détour. Un véhicule bloqué tente une résolution puis est retiré hors champ seulement s'il n'est pas lié au joueur ou à une mission. Les transports collectifs disposent de départs annoncés et d'une alternative accessible.

## Infrastructures interactives (24)
| Réseau | Éléments |
|---|---|
| Énergie | tableau fictif, cellule, relais, alimentation de secours |
| Mobilité | ascenseur, escalier mécanique, tram, ferry |
| Sécurité | portique, caméra, sas, interphone |
| Environnement | ventilation, pompe, éclairage, volet |
| Services | distributeur, terminal médical, borne de recharge, casier |
| Communication | antenne, écran public, terminal AR, balise |

Chaque élément a états disponible, occupé, hors service, réparé; interaction manuelle ou Spectre fictive selon autorisation. Une panne ne bloque jamais toutes les sorties. Les interactions ne décrivent pas de sabotage réel.

## Météo et atmosphère
Six conditions: soleil sec, canicule, mistral, pluie méditerranéenne, brouillard marin, tempête. Effets bornés sur visibilité, énergie, navigation et foule; options de réduction des effets visuels. Cycle temporel déjà proposé de 48 minutes, configurable. Les missions critiques annoncent leurs contraintes.

## Services et activités
Courses de moto/skiff, livraison, arcade fictive, entraînement tactique, diagnostic d'implants, réparation, exploration photographique, médiation, collecte de mémoire, plongée, pêche technologique, visite de galerie. Récompenses limitées, aucune activité obligatoire pour terminer la campagne. Les jeux d'arcade sont originaux et non des reproductions de licences.

## Contrats de simulation
WorldClock, Building, Interior, Service, Schedule, TrafficAgent, InfrastructureNode, WeatherEvent, HousingContract. Identifiants stables, état sérialisable, événements idempotents. Les services essentiels ont une alternative. Tests: changement de jour, fermeture, panne, sortie, sauvegarde dans ascenseur, véhicule stationné, reprise après interruption, accessibilité.
