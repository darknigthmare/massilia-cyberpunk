# SOMA//MASSILIA — Massilia Cyberpunk · Bible du jeu

Version documentaire 1.0 · 13 décembre 2026.

> Cette bible consolide le concept et les règles décrits par les sources citées. Une fonction documentée n’est pas une nouvelle validation en jeu. Les pistes ajoutées pour la production sont signalées comme propositions ou critères.

## 1. Idée fondatrice et promesse

Le brief du 26 août 2026 demande un **jeu cyberpunk 3D avec sprites 2D**, inspiré de **Syndicate, Cyberpunk 2077 et E.Y.E: Divine Cybermancy**, avec thèmes adultes, hypersexualisation et transhumanisme. L’utilisateur demande ensuite un projet jouable ainsi qu’un texte conservant lore et tâches de suivi.

La proposition narrative associée est **SOMA//MASSILIA** : un FPS/RPG tactique à approches multiples dans une Marseille cyberpunk, où le corps, la conscience et les systèmes de contrôle deviennent des enjeux politiques et personnels. Cette bible concerne **massilia-cyberpunk** ; le dépôt voisin **soma-massilia** possède sa propre documentation et ne constitue pas automatiquement l’état de cette branche. [S1]

## 2. Piliers

- **Une ville méditerranéenne reconnaissable** : architecture, relief et circulation participent au jeu.
- **Plusieurs approches d’un problème** : combat, furtivité, piratage et usage des augmentations.
- **Un transhumanisme à conséquences** : le corps et les ressources neurales ne sont pas des bonus sans coût.
- **Des adversaires informés par leurs perceptions** : vue, bruit, mémoire et communication locale.
- **Des missions fondées sur des actes réels** : atteindre, obtenir, livrer ou interrompre doit être vérifiable.
- **Une continuité explicite** : les différences entre fiction, géographie source et formes interprétées restent lisibles. [S1–S2]

## 3. Cadre narratif

Le concept historique situe **Néo-Massilia en 2197**, dans une société de corps licenciés et de consciences administrées. **Vénus**, la **Cellule NULL** et **Station Zéro** appartiennent à la proposition de lore issue du brief. Les arbres proposés — Exécuteur, Fantôme, Interface, Soma et Cybermancie — expriment des façons de jouer ; leur couverture exacte doit être vérifiée dans les systèmes actuels avant d’en garantir tous les contenus.

Les thèmes adultes concernent marchandisation du corps, pouvoir, désir, dépendance et identité. **Direction éditoriale proposée** : les faire apparaître dans les choix, lieux, dialogues et conséquences ; ne pas les réduire à une décoration sexualisée sans rôle narratif.

## 4. Boucle de jeu

Depuis le centre d’opérations, choisir une histoire ou un contrat ; préparer arsenal, ressources et augmentations ; rejoindre physiquement le lieu ; observer les accès et la sécurité ; choisir une approche ; accomplir les preuves requises ; revenir ou livrer ; recevoir la conséquence et la récompense ; améliorer le personnage.

La documentation des actes et contrats insiste sur les **preuves physiques**, les remises locales et la rémunération une seule fois. Un marqueur GPS sert à guider ; il ne valide pas à lui seul une mission. Les rencontres sauvegardées doivent conserver leur résultat. [S1–S2]

## 5. Combat, Cortex et furtivité

Le Cortex tactique comprend **Écho de trame, Rempart cortical et Ancrage réflexe**. Ces augmentations utilisent les ressources, délais et charge neurale du cyberdeck existant. Elles ne doivent pas contourner les canaux de piratage ou de neutralisation déjà engagés. [S1]

La furtivité s’appuie sur accroupissement, pas, tirs, ligne de vue et dernière position connue. Les unités compatibles partagent une observation locale par radio ; cette communication autorise une recherche, pas une vision à travers les murs.

Les attaques préparées offrent du contre-jeu : surcharge de netrunner, tir de sniper, soin de médecin et salve lourde peuvent être interrompus selon leurs règles. **Critère de lisibilité** : le joueur comprend ce qui se prépare, sa fenêtre d’action et pourquoi une interruption réussit.

Recharges, enrayage et changement d’arme conservent leur état cohérent. Un transfert de zone ne doit pas terminer une action devenue incompatible ni reconstituer des munitions.

## 6. Déplacements et portée géographique

La campagne physique documentée couvre **168 cellules de 250 mètres**, soit **10,5 km² du centre de Marseille**. Le **survol indépendant** vise les **92 communes de la métropole**, avec un cache lourd séparé du dépôt ; une copie Git seule utilise le centre partiel annoncé. [S1–S2]

Le survol ne constitue pas une campagne jouable sur toute la métropole et n’utilise pas sa sauvegarde. Façades, toitures et dimensions inconnues restent interprétées ; la fidélité architecturale complète à 1:1 et la traversée physique de tout le territoire restent des objectifs.

Véhicules, relief, routes, obstacles et accès piétons doivent former un espace cohérent. Un itinéraire calculé ne prouve pas qu’un passage est physiquement traversable. Les missions du monde conceptuel peuvent adapter un parcours sans déplacer silencieusement une rue réelle.

## 7. Progression et contenu

La progression doit associer compétences, équipement, options d’approche et conséquences narratives. L’inventaire courant des histoires, contrats, personnages et lieux doit rester dans les données de leur version ; cette bible n’ajoute pas de chiffres de campagne non vérifiés.

**Proposition de fiche de mission** : situation, lieu, objectifs, preuve de réussite, trois approches compatibles si le contenu les permet, réactions ennemies, état après retour, récompense et reprise. Cette fiche doit préciser les alternatives réellement prises en charge.

Les éditions v0.66–v0.77 sont des parents historiques conservés. Une amélioration documentaire ne réécrit pas ces sources et ne prétend pas que tous les systèmes historiques sont homogènes.

## 8. Direction artistique, son et interface

L’identité courante est une **architecture méditerranéenne avec fenêtres éclairées et accents cyan, magenta et ambre**. Le brief associe volume 3D et sprites 2D ; le contenu actuel utilise un pipeline WebGL maison. Les références servent de direction de système et d’ambiance, sans imposer une copie de leurs lieux ou personnages.

Le HUD doit séparer intégrité, munitions, charge neurale, objectif et état de détection. Les repères du Cortex ne doivent pas donner une information que le personnage ne possède pas. Le GPS personnel reste distinct du guidage automatique d’une mission.

**Propositions d’accessibilité** : texte ajustable, signaux d’attaque doublés, contraste configurable et réduction du mouvement ; leur prise en charge complète doit être contrôlée avant annonce.

## 9. Sauvegarde et continuité

Les systèmes ont des domaines de sauvegarde et des propriétaires distincts. Un import ou transfert doit préserver les acquis compatibles, annuler les actions temporaires invalides et éviter les récompenses doubles. La pause normale conserve les attentes prévues.

Le survol, les données géographiques installées et la progression de campagne restent distingués. Une donnée absente ne doit pas devenir une géométrie prétendument relevée. Les échecs de transfert demandent une restauration cohérente de la scène, dans les limites documentées des écritures persistantes. [S2]

## 10. Feuille de route et critères

1. Consolider le canon narratif de cette branche et les fiches de mission.
2. Parcourir une mission par combat, furtivité et piratage quand ces voies sont prévues.
3. Vérifier recherche ennemie, radio et interruption des attaques préparées.
4. Conduire les parcours nécessaires avec obstacles et relief réels.
5. Reprendre histoires et contrats sans perte ni double paiement.
6. Distinguer visuellement données source, interprétation et secteurs non disponibles.
7. Mesurer l’expérience sur matériel joueur et campagne humaine complète avant toute annonce de finition.

Les rapports de versions restent attachés à leurs révisions et scénarios. La présente bible n’est ni une nouvelle validation du moteur, ni une certification de fidélité géographique.

## Intégration en jeu v0.79

Ce qui est réellement porté dans l’édition v0.79 par l’extension `game/tools/v79_bible.py` (`game/src/v79/bible-runtime.js`). Les observations ci-dessous viennent d’un test navigateur automatisé (`game/tests/v79/browser_bible.cjs`, WebGL logiciel, profil neuf), pas d’une partie humaine.

- **Canon (§1–3)** : le Codex (Pause › Ville & contacts) gagne un onglet « Canon » au-dessus des factions : promesse, piliers, cadre (Néo-Massilia 2197, Vénus, Cellule NULL, Station Zéro), « Deux Marseille » (Marseille réelle et cyberespace de Néo-Massilia simulée) et les cinq voies avec leurs correspondances dans les systèmes actuels. Chaque entrée porte « En jeu » ou « Proposition » : Vénus (au-delà de ses traces), la Cybermancie et le lien narratif entre les deux Marseille restent des propositions.
- **Boucle (§4)** : un onglet « Guide de l’opérateur » du Codex décrit la boucle en sept étapes avec les commandes existantes. Le jeu n’avait pas d’écran d’aide dédié.
- **HUD (§8)** : intégrité, munitions, charge neurale, objectif et alerte de préparation d’attaque existaient déjà ; l’état de détection n’était lisible qu’en pourcentage de suspicion. Le Cortex tactique affiche maintenant une ligne « Détection » (discret, suspect, contact rompu, repéré), sans compte ni position d’ennemis. « Contact rompu » n’apparaît que dans les 30 s qui suivent un engagement.
- **Accessibilité (§8)** : dans Options, taille du texte de l’interface (100, 115 ou 130 %, appliquée aux panneaux, au Codex et aux éléments textuels du HUD), signaux d’attaque doublés (cadre d’écran et mention écrite en miroir de l’alerte native, sans pulsation si « Réduire les flashs » ou « Réduire les mouvements » est actif). « Réduire les mouvements » coupe aussi le voile de balayage du cyberespace et les animations CSS v0.79 ; « Contraste renforcé » rend aussi opaques les fonds des panneaux et du HUD. Les réglages restent dans `state.settings` (deux clés ajoutées : `uiTextScale`, `attackCues`, avec valeurs par défaut pour une ancienne sauvegarde) et sont conservés après rechargement.
- **Fiche de mission (§7)** : `window.__SOMA_BIBLE79__.missionSheet(spec)` valide les champs `situation`, `lieu`, `objectifs` (1–8), `preuve`, `approches` (1–3, chacune avec `supported` explicite, au moins une prise en charge), `reactions`, `etatApresRetour`, `recompense`, `reprise`. Les cartes de l’Acte III du centre de commandement affichent une « Fiche de mission » dérivée de leurs propres données ; furtivité et piratage n’y sont marqués « pris en charge » que si une étape les déclare comme alternative réelle (`step.approaches`, cas prévu pour l’Acte IV) ; sinon ils restent « non pris en charge ».

Non vérifié en jeu : déclenchement réel d’une attaque préparée avec le cadre doublé (contrôlé par le nœud DOM de l’alerte), états « suspect », « contact rompu » et « repéré » en combat (tests unitaires seulement), lisibilité sur matériel joueur.

## Sources

- [S1 — README et portée du projet](https://github.com/darknigthmare/massilia-cyberpunk/blob/main/README.md).
- [S2 — Parcours, actions et monde v0.78](https://github.com/darknigthmare/massilia-cyberpunk/blob/main/game/README_v78.md).
- Brief du 26 août 2026 et proposition de lore associée ; les éléments historiques et les systèmes courants sont distingués dans ce document.

