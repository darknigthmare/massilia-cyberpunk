# Bestiaire et rencontres — lot 03

Concepts originaux non implémentés. Les machines civiles ne sont pas hostiles par défaut; la faune ne constitue pas un butin obligatoire.

| ID | Nom | Nature | Habitat | Comportement | Contre-jeu |
|---|---|---|---|---|---|
| B01 | Gabian vigie | drone | port | scan et alerte | liaison |
| B02 | Mule Forge | robot | Aubagne | transport et blocage | moteur |
| B03 | Cerbère Euromed | robot | Couronne | garde mobile | optique |
| B04 | Sentinelle If | drone | If | contrôle accès | relais |
| B05 | Araignée Craie | robot | Calanques | maintenance détournée | alimentation |
| B06 | Raie réseau | drone | Calanques | observation immergée | liaison |
| B07 | Crabe de Darse | robot | Vieux-Port | manutention | articulation |
| B08 | Fanal | drone | Notre-Dame | relais mobile | énergie |
| B09 | Mistral éclaireur | drone | Garlaban | reconnaissance | météo |
| B10 | Atlas autonome | robot | Estaque | levage et protection | moteur |
| B11 | Veilleur Halo | drone | Corniche | inspection | optique |
| B12 | Suture | robot | clinique | soins et réparation | programme |
| B13 | Anguille synaptique | cyberorganique | Calanques | territorialité | signal |
| B14 | Méduse relais | cyberorganique | Calanques | perturbation réseau | isolement |
| B15 | Moule mémoire | cyberorganique | quais | filtration de données | environnement |
| B16 | Goéland augmenté | faune | port | vol et collecte | effarouchement |
| B17 | Rat de câble | faune | égouts | fuite et collecte | abri |
| B18 | Poulpe interface | cyberorganique | laboratoire | curiosité et défense | désengagement |
| B19 | Gardien de coque | robot | La Ciotat | inspection navale | liaison |
| B20 | Balise errante | drone | Cassis | secours et signal | batterie |

## État et écologie

Chaque entité possède rôle, propriétaire éventuel, état, perception, mobilité, source d'énergie et comportement de retour. Les drones civils fuient ou demandent assistance; les cyberorganiques défendent un territoire puis cessent la poursuite. Réparation, désactivation, contournement et observation doivent être possibles selon le profil. Aucun respawn devant le joueur; réapparition liée à un cycle de maintenance ou à une population agrégée.

## Rencontres composées

- Port: vigie + manutention civile; priorité à l'identification.
- Forge: Atlas + Mule; accès par autorisation ou interruption fictive de production.
- Calanques: raie + anguille; navigation et observation.
- If: sentinelle + gardiens humains; preuve et accès alternatif.
- Couronne: Cerbère + Veilleur; couverture, réseau ou dialogue.
- Garlaban: Fanal + éclaireur; météo et alimentation.

## Assets et tests

Chaque profil nécessite silhouette, échelle, directions adaptées, repos, déplacement, action, désactivation, audio, collision, icône et états de dommage. Les créatures aquatiques ont un volume de déplacement distinct. Tester sortie de territoire, perte de liaison, secours, désactivation et sauvegarde. Aucun boss ne doit remplacer une décision narrative canonique.
