# Cohérence globale et monde géographique réel — décision de conception lot 12

Audit documentaire ciblé, non audit du code. Le brief utilisateur établit désormais OpenStreetMap et sources géographiques compatibles comme fondation de la ville réelle, remaniée pour 2197. Les sept factions et cinq fins historiques restent canoniques; KŌSA est une extension candidate. Le moteur raycasté actuel n'est pas automatiquement remplacé.

## Hiérarchie des documents
1. POSTULAT_SOURCE et LORE_BIBLE pour le canon historique, sous réserve de décisions utilisateur ultérieures explicites.
2. Présente décision: fondation géographique réelle et règles de raccordement.
3. GAMEPLAY_BIBLE pour les systèmes généraux.
4. Annexes pour concepts et paramètres provisoires.
5. README/AUDIT/VALIDATION pour l'état réellement implémenté.
Les prototypes Hikari ne sont pas la direction finale. Les catalogues ne s'additionnent pas mécaniquement; alias et doublons à résoudre avant IDs définitifs. KŌSA doit être validée comme faction ou réseau culturel avant migration des sept réputations existantes.

## Architecture géographique en couches
- G0: snapshot daté des données géographiques réelles, provenance et licence par source; coordonnées originales conservées.
- G1: normalisation des routes, bâtiments, eau, relief, voies ferrées et points d'intérêt; projection métrique locale (Lambert-93 ou UTM 31N à choisir après prototype), identifiants internes stables.
- G2: transformation fictionnelle 2197: digues, quais déplacés, rues fermées, passerelles, tours, rails suspendus, zones immergées; opérations explicites ajouter/modifier/masquer, jamais écrasement du snapshot.
- G3: secteurs de gameplay, collision, navigation piétonne/terrestre/maritime/aérienne, accès et niveaux verticaux.
- G4: simulation persistante: trafic, PNJ, missions, factions, météo, économie, services.
- G5: présentation et streaming par cellules; intérieurs chargés séparément si nécessaire.

OSM fournit une base de géométrie et de tags, pas des textures, intérieurs, hauteurs complètes ni un état futur. Relief et orthophotos éventuels exigent sources distinctes et vérification de licence. Attribution OpenStreetMap et obligations ODbL à traiter pour la base dérivée; vérifier les conditions exactes de chaque fournisseur avant distribution. Ne pas utiliser les serveurs publics de tuiles comme backend de streaming massif; préparer des données locales ou un service autorisé. Ne pas supposer que Google Maps ou autres fonds propriétaires sont réutilisables. Les données réelles ne doivent pas être présentées comme des lieux privés visitables fidèlement.

## Fidélité et transformation
Conserver les axes structurants, orientation, relief, silhouette du littoral et monuments reconnaissables lorsque cohérent. Transformer les parcelles et infrastructures selon besoins narratifs. Les zones de gameplay ne sont pas des communes administratives: Hikari est une superposition fictionnelle Joliette/Vieux-Port; Velours et Couronne sont des districts fictifs à géoréférencer. Les 13 secteurs antérieurs et Hikari doivent recevoir limites et ancres, sans prétendre qu'ils correspondent à des frontières OSM. Les 110 secteurs intérieurs sont des cartes fonctionnelles, pas des étages réels. If et Calanques exigent routes maritimes et relief; Aubagne et Garlaban exigent connexions régionales.

## Échelle et streaming
Ne pas promettre la totalité de la métropole à l'échelle 1:1 jouable dès le départ. Préserver une base géographique à échelle réelle, choisir la densité et les zones accessibles. Prototype: extrait continu Vieux-Port–Joliette, avec une rue réelle, un carrefour, un quai, une transformation 2197, une entrée Hikari et un intérieur. Mesurer mémoire, chargement, navigation et collision avant extension. Cartes distantes via transitions ou streaming selon résultats. Les véhicules nécessitent graphe routier distinct du piéton; niveaux verticaux reliés par portails. Aucun téléport involontaire ni route vers secteur non chargé.

## Contrats de raccordement
| Système | Entrée commune | Conséquence |
|---|---|---|
| Corps | identité, licence, état, énergie | accès, mobilité, soin |
| Combat | perception, bruit, dégâts | témoins, alerte, maintenance |
| Spectre | nœud, portée, alimentation | accès, trace, état physique |
| Cortex | agents, navgraph, ordres | coordination, fatigue |
| Syndicat | secteur, faction, preuves | prix, services, patrouilles |
| Véhicules | graphe, propriétaire, énergie | insertion, transport, garage |
| Loisirs | lieu, horaire, réputation | cosmétiques, repos, contacts |
| Quêtes | objectifs, choix, preuve | état du monde persistant |

Exemple: licence révoquée -> accès tram refusé -> alternative à pied ou médiation -> passage Hikari -> contact volontaire -> preuve -> extraction -> réputation et service mis à jour. Le loisir reste facultatif et ne bloque pas la campagne.

## Points de cohérence à résoudre avant production
- Distinguer identité, corps, licence, inventaire et position; transaction atomique lors du transfert.
- Unifier catalogues armes, véhicules, implants, tenues, bornes et missions; variantes séparées des modèles.
- Fixer limites géographiques et modes de déplacement, temps réel et temps fictif, horloge commune et pause arcade.
- Préserver les cinq fins terminales et restrictions sociales; les extensions ne contournent pas le canon.
- Définir un seul registre de réputation avec extension compatible; éviter doublons KŌSA/Velours/Phocée Libre.
- Relier économie de dette aux soins, transports et services sans boucle punitive.
- Fixer budget de performance par mesure, pas par promesse; le raycasting actuel peut nécessiter adaptation majeure pour verticalité et géométrie irrégulière.
- Préserver licences, provenance et attribution des données géographiques et assets.

## Priorité raisonnable
P0: prototype géographique, registre canonique et catalogues dédupliqués. P1: tranche jouable avec les quatre modes, une mission à deux voies, un véhicule, une rue Hikari, une borne et un café. P2: densité et conséquences persistantes. P3: extension régionale et contenus spécialisés. Ne pas ajouter de nouvelles familles sans besoin démontré. Les lacunes restantes sont des détails de production: plans géométriques, scripts, dialogues, statistiques, assets, tests et équilibrage. Le présent document n'est pas une validation technique ou juridique.
