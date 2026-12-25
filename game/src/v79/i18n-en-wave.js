/* SOMA v79 i18n — English dictionary: bonds (friendship, loyalty, optional romance interface, companion), combat
 * (damage types, non-lethal, prices, difficulty), garage and transport (dealership, battery, summon, Tram Phocéen,
 * Taxi Azur) and the living world (beacons, sector banner, territories, corporate squads, guards, aquatic bestiary).
 * French source strings are the keys. The first register() call holds the fixed strings and their patterns; the second one holds the
 * lines the runtimes assemble (a role inside a sentence, a bestiary name inside a notice…), composed with the
 * entries the other dictionaries already own so that one French name never gets two English names.
 * Scene titles and bodies of bonds-scenes.js belong to i18n-en-scenes.js and are not repeated here. */
(function(root){
  'use strict';
  const I=root.__SOMA_I18N79__;if(!I)return;
  const T=s=>I.translate(s,'en');
  const rx=s=>s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');
  const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
  /* Pattern helper: the French side is written as shown, with {n} an integer, {d} a decimal number, {p} a sign,
   * {s} a name (never across a « · », « — » or « | » separator: a segmented line stays segmented) and {x} free text. */
  const GROUP={n:'(\\d+)',d:'([\\d.,]+)',p:'([+−])',s:'([^·—|\\n]+?)',x:'(.*?)'};
  const re=fr=>'^'+fr.split(/(\{[ndpsx]\})/).map(part=>/^\{[ndpsx]\}$/.test(part)?GROUP[part[1]]:rx(part)).join('')+'$';
  const shift=(en,by)=>en.replace(/\$(\d)/g,(m,k)=>'$'+(+k+by));

  /* ================= fixed strings ================= */
  const rules=[];
  const pat=(fr,en)=>rules.push([re(fr),en]);
  const FIXED={
    /* ---------- bonds: interface ---------- */
    'LIEN':'BOND',
    'À DEUX':'JUST THE TWO OF YOU',
    'DÉPART DÉFINITIF':'GONE FOR GOOD',
    'amitié':'friendship',
    'loyauté':'loyalty',
    'loyauté scellée':'sealed loyalty',
    '— amitié':'— friendship',
    '— loyauté':'— loyalty',
    '— loyauté scellée':'— sealed loyalty',
    'lien':'bond',
    'à deux':'just the two of you',
    'compagnon':'companion',
    'accord':'consent',
    'Loyauté scellée. Ce lien ne dépend plus d’aucun service.':'Loyalty sealed. This bond no longer depends on any favor.',
    'A quitté Marseille.':'Has left Marseille.',
    'Absent aujourd’hui.':'Away today.',
    'Trop de peur entre vous.':'Too much fear between you.',
    'Après sa mission personnelle.':'After their personal mission.',
    'Revenez un autre jour (heure de jeu).':'Come back another day (game time).',
    'Arc d’amitié complet.':'Friendship arc complete.',
    'Route fermée : sa limite a été franchie.':'Route closed: their limit was crossed.',
    'Route fermée.':'Route closed.',
    'Option « Contenu adulte » désactivée.':'“Adult content” option off.',
    'Oui — je le veux aussi':'Yes — I want this too',
    'Non — restons amis':'No — let’s stay friends',
    'Continuer cette relation':'Continue this relationship',
    'Oui — rester cette nuit':'Yes — stay tonight',
    'Pas ce soir':'Not tonight',
    'Retirer votre accord — rester amis':'Withdraw your consent — stay friends',
    'Votre refus est respecté : l’amitié et la confiance ne changent pas.':'Your refusal is respected: friendship and trust do not change.',
    'Votre accord est retiré : la relation s’arrête, l’amitié et la confiance ne changent pas.':'Your consent is withdrawn: the relationship ends; friendship and trust do not change.',
    'Rien ne presse. La question reste ouverte, sans conséquence.':'There is no rush. The question stays open, with no consequence.',
    'Option « Contenu adulte » désactivée : la scène s’arrête au seuil.':'“Adult content” option off: the scene stops at the threshold.',
    'Un seul compagnon à la fois. Il suit à pied dans Marseille réelle, attend quand vous conduisez ou parlez, et vous rejoint si vous le distancez. L’escouade historique (Nara, Idris, Salomé) reste inchangée.':'Only one companion at a time. They follow on foot through real Marseille, wait while you drive or talk, and catch up if you outpace them. The original squad (Nara, Idris, Salomé) is unchanged.',
    'Attends-moi ici':'Wait for me here',
    'Suis-moi':'Follow me',
    'Tu peux rentrer (congédier)':'You can head home (dismiss)',
    'Son service et son arc sont clos. Personne n’est mort.':'Their service and their arc are closed. No one has died.',
    'Contenu adulte':'Adult content',
    'Romance et scènes intimes en texte (personnages et protagoniste adultes)':'Romance and intimate scenes in text (adult characters and protagonist)',
    'Désactivé par défaut. Sans cette option, aucune route de romance n’est proposée ; une route déjà ouverte se termine sur une scène tendre, sans passage intime. L’option native « contenu mature réduit » la désactive aussi. Aucune image.':'Off by default. Without this option, no romance route is offered; a route already open ends on a tender scene, with no intimate passage. The native “reduced mature content” option also turns it off. No images.',
    'Liens':'Bonds',
    'Liens · amitié, loyauté, compagnon':'Bonds · friendship, loyalty, companion',
    'Chaque personnage a un arc de cinq scènes (amitié, puis loyauté) débloqué par la confiance, sa mission personnelle et les jours de jeu. Fiction proposée, non canonique avant validation.':'Each character has an arc of five scenes (friendship, then loyalty) unlocked by trust, their personal mission and game days. Proposed fiction, not canon until validated.',
    'Route de romance optionnelle (option « Contenu adulte » active) : toujours un choix explicite du personnage et du vôtre, révocable ; un refus ne coûte rien ; franchir la limite du personnage ferme la route.':'Optional romance route (“Adult content” option on): always an explicit choice by the character and by you, revocable; a refusal costs nothing; crossing the character’s limit closes the route.',
    'Prochaine scène':'Next scene',
    'Compagnon':'Companion',
    'Aucun compagnon ne vous suit. Demandez-le à un allié (Rachid, Lina, Mina, Karim, Samir ou Nadia) dans son dialogue, après sa proposition acceptée.':'No companion is following you. Ask an ally (Rachid, Lina, Mina, Karim, Samir or Nadia) in their dialogue, once you have accepted their offer.',
    'Bonus par rôle (renforcés de moitié à la loyauté scellée)':'Bonuses by role (increased by half at sealed loyalty)',
    'Bonus par rôle (renforcés de moitié à la loyauté scellée) :':'Bonuses by role (increased by half at sealed loyalty):',
    'Romance : vous avez dit non (amitié intacte)':'Romance: you said no (friendship intact)',
    'Romance : ensemble':'Romance: together',
    'Romance : accord retiré (amitié intacte)':'Romance: consent withdrawn (friendship intact)',
    'Romance : route fermée par le personnage':'Romance: route closed by the character',
    'Romance : une conversation est possible':'Romance: a conversation is possible',
    'Romance : —':'Romance: —',
    'Liens, compagnon et départs (décisions du 19 décembre 2026)':'Bonds, companion and departures (decisions of December 19, 2026)',
    'Amitié, loyauté et romance optionnelle avec les vingt personnages de la bible ; un compagnon qui suit à pied ; des départs définitifs.':'Friendship, loyalty and optional romance with the twenty characters of the bible; a companion who follows on foot; departures for good.',
    'Source : docs/specs/v79-ville-affichee/decisions-30-questions.md (9, 10, 11, 29) et CHARACTERS_BIBLE lot 03. Fiction proposée, non canonique avant validation.':'Source: docs/specs/v79-ville-affichee/decisions-30-questions.md (9, 10, 11, 29) and CHARACTERS_BIBLE batch 03. Proposed fiction, not canon until validated.',
    'Compagnon qui suit':'A companion who follows',
    'Un allié à la fois (Rachid, Lina, Mina, Karim, Samir ou Nadia) suit le joueur à pied dans les cellules réelles, s’abrite aux coups de feu, ne combat pas, et applique un bonus passif réel selon son rôle. L’escouade historique v26 n’est pas modifiée.':'One ally at a time (Rachid, Lina, Mina, Karim, Samir or Nadia) follows the player on foot through the real cells, takes cover when shots are fired, does not fight, and applies a real passive bonus according to their role. The original v26 squad is not modified.',
    'Arcs d’amitié et de loyauté':'Friendship and loyalty arcs',
    'Cinq scènes par personnage, débloquées par la confiance, la mission personnelle et les jours de jeu ; chaque scène augmente la confiance et le respect de people79 une seule fois.':'Five scenes per character, unlocked by trust, the personal mission and game days; each scene raises the people79 trust and respect once only.',
    'Romance optionnelle':'Optional romance',
    'Quatre étapes en texte par personnage, derrière l’option « Contenu adulte » désactivée par défaut ; accord explicite et révocable des deux côtés ; un refus ne coûte rien ; franchir la limite du personnage ferme la route.':'Four text steps per character, behind the “Adult content” option, off by default; explicit and revocable consent on both sides; a refusal costs nothing; crossing the character’s limit closes the route.',
    'Départ définitif':'Departure for good',
    'Limite franchie deux fois ou trois menaces : le personnage quitte la ville pour de bon, son service et son arc se ferment. Personne ne meurt ; les armes du joueur ne tuent pas ces personnages.':'Limit crossed twice or three threats: the character leaves the city for good; their service and their arc close. No one dies; the player’s weapons do not kill these characters.',
    'Voix, cadeaux, vie commune':'Voices, gifts, life together',
    'Aucune scène n’est doublée ni illustrée ; il n’y a ni cadeaux, ni jalousie, ni logement partagé, ni compagnon en combat.':'No scene is voiced or illustrated; there are no gifts, no jealousy, no shared housing and no companion in combat.',

    /* ---------- combat ---------- */
    'balistique':'ballistic',
    'électrique':'electric',
    'Récit':'Story',
    'Dégâts reçus −30 %, adversaires qui voient et entendent 15 % moins loin, dette contractée −25 %.':'Damage taken −30%, enemies see and hear 15% less far, debt incurred −25%.',
    'Réglage d’origine du jeu : aucun facteur appliqué.':'The game’s original tuning: no factor applied.',
    'Dégâts reçus +30 %, adversaires qui voient et entendent 15 % plus loin, dette contractée +25 %.':'Damage taken +30%, enemies see and hear 15% farther, debt incurred +25%.',
    'Niveau de difficulté':'Difficulty level',
    'Modifiable à tout moment ; enregistré avec la partie. Le niveau ne change ni les récompenses ni les fins.':'Can be changed at any time; saved with the game. The level changes neither the rewards nor the endings.',
    'Cible neutralisée sans la tuer.':'Target neutralized without killing it.',
    'Neutralisation sans mort':'Neutralized without a kill',
    'neutralisation sans mort':'neutralized without a kill',
    'Type efficace contre cette cible':'Damage type effective against this target',
    'Type peu efficace contre cette cible':'Damage type weak against this target',
    'Prix ajustés aux revenus du jeu ; prix de la bible au Codex › Combat.':'Prices adjusted to in-game income; bible prices in Codex › Combat.',
    'Types, non létal, prix, difficulté':'Types, non-lethal, prices, difficulty',
    'Combat : types de dégâts, non létal, prix et difficulté':'Combat: damage types, non-lethal, prices and difficulty',
    'Règles de jeu ajoutées par l’édition 0.79 sur les systèmes de combat existants. Fiction ; valeurs = hypothèses de jeu.':'Game rules added by edition 0.79 on top of the existing combat systems. Fiction; values = game assumptions.',
    'Types de dégâts':'Damage types',
    'Chaque arme inflige un seul type. Les armes à projectiles et les lames sont balistiques ; les autres sont indiquées ci-dessous et dans l’armurerie.':'Each weapon deals a single type. Projectile weapons and blades are ballistic; the others are listed below and in the armory.',
    'Arme':'Weapon',
    'Cible':'Target',
    'Réduit':'Reduces',
    'Cibles':'Targets',
    'Multiplicateur appliqué aux dégâts de l’arme, borné entre 0,8 et 1,35. Le balistique vaut toujours 1.':'Multiplier applied to the weapon’s damage, bounded between 0.8 and 1.35. Ballistic is always 1.',
    'Machine (drone, tourelle, sentinelle, caméra)':'Machine (drone, turret, sentinel, camera)',
    'Cible blindée (blindage 25 % ou plus)':'Armored target (armor 25% or more)',
    'Cible organique':'Organic target',
    'Une protection réduit surtout un type de dégâts reçus. Les réductions portées s’additionnent jusqu’au plafond commun, puis le total reste borné par le jeu (0,35 à 1,75).':'A protection mostly reduces one type of damage taken. The reductions you wear add up to the shared cap, then the total stays bounded by the game (0.35 to 1.75).',
    'Dégâts reçus selon l’adversaire':'Damage taken, by enemy',
    'Lanciers, tireurs, tourelles et lames : balistique. Mouches de combat et drones de police : électrique. Tisseurs de trace et impulsions : EMP. Faisceaux : thermique.':'Lancers, shooters, turrets and blades: ballistic. Combat flies and police drones: electric. Trace weavers and pulses: EMP. Beams: thermal.',
    'Armes non létales':'Non-lethal weapons',
    'Prix ajustés aux revenus':'Prices adjusted to income',
    'Objet':'Item',
    'Prix bible':'Bible price',
    'Prix en jeu':'In-game price',
    'Tenues : 60 % du prix de la bible, 80 % pour les pièces qui ont un effet, arrondi à 5 CR.':'Outfits: 60% of the bible price, 80% for pieces that have an effect, rounded to 5 CR.',
    'Trois niveaux, dans Options › Difficulté. Le niveau Standard est le jeu d’origine.':'Three levels, in Options › Difficulty. The Standard level is the original game.',
    'Niveau':'Level',
    'Dégâts reçus':'Damage taken',
    'Portée de détection':'Detection range',
    'Dette contractée':'Debt incurred',
    'La vitesse de la jauge de détection appartient au noyau d’infiltration et ne change pas : le niveau règle la distance à laquelle on vous voit et vous entend.':'The speed of the detection gauge belongs to the stealth core and does not change: the level sets the distance at which you are seen and heard.',
    'Quatre types de dégâts, des armes non létales qui épargnent, des prix alignés sur les revenus et trois niveaux de difficulté.':'Four damage types, non-lethal weapons that spare lives, prices aligned with income and three difficulty levels.',
    'Source : décisions 1, 2, 3, 4 et 22 du 19 décembre 2026 ; DESIGN_CATALOGS.md et EQUIPMENT_BIBLE.md pour les valeurs de départ.':'Source: decisions 1, 2, 3, 4 and 22 of December 19, 2026; DESIGN_CATALOGS.md and EQUIPMENT_BIBLE.md for the starting values.',
    'Une silhouette par arme':'One silhouette per weapon',
    'Les vingt et une armes de la bible ont chacune leur forme en vue subjective.':'Each of the twenty-one bible weapons has its own shape in first-person view.',
    'Quatre types de dégâts':'Four damage types',
    'Balistique, thermique, électrique, EMP : l’arme a un type, la protection réduit surtout un type, les machines craignent l’EMP.':'Ballistic, thermal, electric, EMP: the weapon has a type, the protection mostly reduces one type, machines fear EMP.',
    'Neutraliser sans tuer':'Neutralize without killing',
    'Une arme non létale neutralise : moins d’alerte de police, +1 de réputation du district une fois par jour.':'A non-lethal weapon neutralizes: less police alert, +1 district reputation once a day.',
    'Les prix de la bible sont ramenés à l’échelle des revenus du jeu ; le prix de la bible reste lisible au Codex.':'Bible prices are brought down to the scale of in-game income; the bible price stays readable in the Codex.',
    'Trois niveaux de difficulté':'Three difficulty levels',
    'Récit, Standard, Revenant : dégâts reçus, portée de détection et dette contractée.':'Story, Standard, Revenant: damage taken, detection range and debt incurred.',

    /* ---------- garage and transport ---------- */
    'Fiction 2197 : service de jeu, sans lien avec le commerce réel relevé à cet endroit.':'Fiction 2197: a game service, unrelated to the real business recorded at this spot.',
    'Garage-concession Azur':'Azur Garage-Dealership',
    'Garage-concession Azur (fiction) — achat, recharge':'Azur Garage-Dealership (fiction) — purchase, recharging',
    '[E] Garage-concession Azur (fiction) — achat, recharge':'[E] Azur Garage-Dealership (fiction) — purchase, recharging',
    'Concession · recharge':'Dealership · recharging',
    'Dépôt simulé de Néo-Massilia : le terminal de flotte natif (révision, peinture, améliorations) reste disponible.':'Simulated depot of Néo-Massilia: the native fleet terminal (overhaul, paint, upgrades) remains available.',
    'Terminal de flotte (révision, peinture, améliorations)':'Fleet terminal (overhaul, paint, upgrades)',
    'Concession — acheter un véhicule':'Dealership — buy a vehicle',
    'Batterie déjà pleine.':'Battery already full.',
    'Ce véhicule n’est pas garé ici : amenez-le au garage ou demandez un dépannage depuis le menu Pause.':'This vehicle is not parked here: bring it to the garage or request roadside assistance from the Pause menu.',
    'Suite':'Next',
    'vente':'sale',
    'flotte':'fleet',
    'possédé':'owned',
    'Livraison sur un plan d’eau navigable : ce modèle attend au dépôt jusqu’à votre appel depuis un quai desservi.':'Delivery on navigable water: this model waits at the depot until you summon it from a served quay.',
    'Livraison sur une aire d’atterrissage : ce modèle attend au dépôt jusqu’à votre appel depuis une aire.':'Delivery on a landing pad: this model waits at the depot until you summon it from a pad.',
    'enregistré dans la flotte':'added to the fleet',
    'au dépôt : appelez-le depuis le menu Pause':'at the depot: summon it from the Pause menu',
    'Ce modèle n’est pas en vente.':'This model is not for sale.',
    'Vous possédez déjà ce modèle.':'You already own this model.',
    'Aucun garage-concession à portée.':'No garage-dealership within reach.',
    'Descendez du véhicule d’abord.':'Get out of the vehicle first.',
    'MODE DÉGRADÉ':'LIMP MODE',
    'BATTERIE VIDE':'BATTERY EMPTY',
    'Garage et transports':'Garage and transport',
    'Flotte de la bible':'Bible fleet',
    'Garages-concessions':'Garage-dealerships',
    'Aucun véhicule de la bible. Les garages-concessions en vendent ; « Tracer » en indique un.':'No bible vehicle. Garage-dealerships sell them; “Plot route” points you to one.',
    'garé dans cette zone':'parked in this area',
    'au dépôt':'at the depot',
    'en cours de conduite':'being driven',
    'en approche':'on its way',
    'Appeler':'Summon',
    'Annuler l’appel':'Cancel the summon',
    'Une opération est déjà en cours.':'Another action is already in progress.',
    'Impossible dans cet état.':'Impossible in this state.',
    'Impossible en conduisant.':'Impossible while driving.',
    'Refusé : combat en cours.':'Refused: combat in progress.',
    'Refusé : alerte de police en cours.':'Refused: police alert in progress.',
    'Refusé : une étape de mission en cours ne peut pas être quittée.':'Refused: a mission step in progress cannot be left.',
    'Refusé : aucun accès véhicule depuis un intérieur.':'Refused: no vehicle access from an interior.',
    'Aucune voie carrossable libre à proximité.':'No free drivable road nearby.',
    'Aucun plan d’eau navigable ici.':'No navigable water here.',
    'Aucune aire d’atterrissage libre ici.':'No free landing pad here.',
    'Un véhicule est déjà en approche.':'A vehicle is already on its way.',
    'Batterie vide : demandez un dépannage.':'Battery empty: request roadside assistance.',
    'Ce véhicule est déjà à côté de vous.':'This vehicle is already next to you.',
    'Vous ne possédez pas ce véhicule.':'You do not own this vehicle.',
    'Service disponible dans Marseille réelle seulement.':'Service available in real Marseille only.',
    'Destination inconnue.':'Unknown destination.',
    'Vous êtes déjà dans ce secteur.':'You are already in this sector.',
    'Destination jamais visitée : le voyage rapide ne dessert que les cellules déjà parcourues.':'Destination never visited: fast travel only serves cells you have already been through.',
    'Aucun arrêt de tram dans ce secteur.':'No tram stop in this sector.',
    'Le trajet n’a pas pu être effectué. Rien n’a été débité.':'The trip could not be made. Nothing was charged.',
    'Aucune autre cellule visitée pour l’instant.':'No other visited cell yet.',
    'Aucun autre arrêt dans une cellule déjà visitée.':'No other stop in a cell already visited.',
    'Tracer':'Plot route',
    'Itinéraire indisponible.':'Route unavailable.',
    'Achat, appel, batterie, tram, taxi':'Purchase, summon, battery, tram, taxi',
    'Garage, flotte et transports':'Garage, fleet and transport',
    'Proposition de jeu. Les modèles pilotables de la bible s’achètent dans un garage-concession, rejoignent la flotte native (révision, peinture, améliorations) et se garent là où vous les laissez.':'Game proposal. The pilotable bible models are bought at a garage-dealership, join the native fleet (overhaul, paint, upgrades) and stay parked where you leave them.',
    'Achat : un exemplaire par modèle, crédits débités une seule fois, prix de la bible ajusté par la réputation du district.':'Purchase: one unit per model, credits charged once only, bible price adjusted by the district’s reputation.',
    'Appel : depuis le menu Pause, arrivée après un délai sur une voie libre ; refusé en combat, sous alerte de police, en conduisant ou depuis un intérieur.':'Summon: from the Pause menu, arrival after a delay on a free road; refused in combat, under police alert, while driving or from an interior.',
    'Autonomie : minutes de la bible, consommées seulement en roulant. À 0 %, le véhicule s’immobilise ; pendant une mission, un contrat ou une opération, il passe en mode dégradé au lieu de s’arrêter.':'Range: the bible’s minutes, used up only while driving. At 0%, the vehicle comes to a stop; during a mission, a contract or an operation, it switches to limp mode instead of stopping.',
    'Recharge : payante au garage-concession pour les véhicules garés sur place ; dépannage à distance plus cher.':'Recharging: paid at the garage-dealership for vehicles parked on site; remote roadside assistance costs more.',
    'Tram Phocéen : arrêts sur les quais réels du tramway ; Taxi Azur : appel depuis le menu Pause. Trajets immédiats, payants, vers des cellules déjà visitées seulement.':'Tram Phocéen: stops on the real tram platforms; Taxi Azur: called from the Pause menu. Immediate, paid trips, to cells already visited only.',
    'Hors vente : Taxi Azur et Tram Phocéen (services), Nautile et Gabian Cargo (non pilotables dans cette édition).':'Not for sale: Taxi Azur and Tram Phocéen (services), Nautile and Gabian Cargo (not pilotable in this edition).',
    'livraison sur plan d’eau':'delivery on water',
    'livraison sur aire d’atterrissage':'delivery on a landing pad',
    'livraison sur voirie':'delivery on the road',
    'Modèle':'Model',
    'Type natif':'Native type',
    'Autonomie':'Range',
    'Prix':'Price',
    'Flotte':'Fleet',
    'Tram Phocéen : —':'Tram Phocéen: —',

    /* ---------- living world ---------- */
    'Balise':'Beacon',
    'SECTEUR':'SECTOR',
    'Prix des comptoirs : normaux':'Vendor prices: normal',
    'Pas de comptoir dans ce secteur':'No vendor in this sector',
    'normaux':'normal',
    'Territoire':'Territory',
    'point d’intervention':'intervention point',
    'Mission personnelle':'Personal mission',
    'ESCOUADE':'SQUAD',
    'ENGAGEMENT':'ENGAGED',
    'Proposition de jeu : unités de sécurité autonomes, opérateurs à distance. Non hostiles par défaut.':'Game proposal: autonomous security units, remote operators. Not hostile by default.',
    'L’escouade a été attaquée : elle applique ses règles d’engagement jusqu’à la fin du jour.':'The squad was attacked: it applies its rules of engagement until the end of the day.',
    'Amende payée : l’escouade reprend sa patrouille.':'Fine paid: the squad resumes its patrol.',
    'Déjà fait aujourd’hui (jour de jeu).':'Already done today (game day).',
    'Présenter sa licence':'Show your license',
    'Licence en règle.':'License in order.',
    'Licence en règle':'License in order',
    'Laissez-passer d’escorte reconnu : contrôle sans suite.':'Escort pass recognized: check closed with no further action.',
    'Aucun soin nécessaire.':'No treatment needed.',
    'Aucun événement annoncé dans le secteur.':'No event announced in the sector.',
    'Laissez-passer d’escorte valable aujourd’hui : contrôles de licence et sommations des gardes sans suite.':'Escort pass valid today: license checks and guards’ warnings are closed with no further action.',
    'Laissez-passer déjà valable aujourd’hui.':'Pass already valid today.',
    'Dossier régularisé auprès de l’escouade d’intervention.':'Record cleared with the response squad.',
    'Aucun dossier à régulariser.':'No record to clear.',
    'Alerte trop élevée : l’escouade ne peut pas régulariser.':'Alert too high: the squad cannot clear your record.',
    'contrôle de licence défavorable':'failed license check',
    'GARDE':'GUARD',
    'Siège de SÔMA Concessions':'SÔMA Concessions headquarters',
    'poste : Siège de SÔMA Concessions (fiction).':'post: SÔMA Concessions headquarters (fiction).',
    'poste : Chambre Civique des Recours (fiction).':'post: Chambre Civique des Recours (fiction).',
    'Présenter son identité':'Show your ID',
    'Identité relevée : accès au périmètre pour la journée.':'Identity recorded: access to the perimeter for the day.',
    'Signalement au registre : identité refusée. Reculez.':'Flagged in the register: identity refused. Step back.',
    'Le garde est en engagement. Reculez hors de sa vue ; il se replie quand vous quittez le périmètre.':'The guard is engaged. Step back out of its sight; it stands down when you leave the perimeter.',
    'Scanner':'Scan',
    'Fiche déjà complétée.':'Entry already completed.',
    'FAUNE CYBERORGANIQUE':'CYBER-ORGANIC FAUNA',
    'DRONE IMMERGÉ':'SUBMERGED DRONE',
    'Défensif : observe et remonte en surface ; n’agit jamais sur le joueur.':'Defensive: observes and surfaces; never acts on the player.',
    'Défensif : territoriale : elle s’écarte quand on approche du bord.':'Defensive: territorial; it moves away when you approach the edge.',
    'Défensif : colonie immobile : elle se referme et n’agit jamais.':'Defensive: immobile colony; it closes up and never acts.',
    'colonie immobile : elle se referme et n’agit jamais.':'immobile colony; it closes up and never acts.',
    'Défensif : curieux : il s’approche du quai, puis se désengage.':'Defensive: curious; it comes up to the quay, then disengages.',
    'Non observé : scannez depuis le quai pour compléter la fiche du bestiaire.':'Not observed: scan from the quay to complete the bestiary entry.',
    'Territoires':'Territories',
    'influence des factions par secteur':'faction influence by sector',
    'influence des factions':'faction influence',
    'Faction dominante':'Dominant faction',
    'Cellules':'Cells',
    'Prix des comptoirs':'Vendor prices',
    'Escouades':'Squads',
    'Escouades corporatistes en patrouille':'Corporate squads on patrol',
    'Chef':'Leader',
    'Interaction réelle':'Actual interaction',
    'Règle d’engagement':'Rule of engagement',
    'Gardes et bestiaire aquatique':'Guards and aquatic bestiary',
    'aucune (contrôle bas)':'none (low control)',
    'reddition':'surrender',
    'identité':'identity',
    'contrôle de licence':'license check',
    'régularisation d’un dossier d’alerte 1':'clearing a level 1 alert record',
    'diagnostic du cyberdeck (charge)':'cyberdeck diagnostic (charge)',
    'soins payants':'paid treatment',
    'mise à l’abri (tension)':'shelter (tension)',
    'laissez-passer du jour':'day pass',
    'vérifier, consigner, ne jamais poursuivre.':'check, record, never pursue.',
    'tenir le site ; riposte seulement si l’unité est attaquée.':'hold the site; return fire only if the unit is attacked.',
    'diagnostiquer ; aucune saisie de matériel.':'diagnose; no seizure of equipment.',
    'soigner quiconque le demande ; ne jamais engager en premier.':'treat anyone who asks; never engage first.',
    'porter secours ; les quais d’abord.':'bring help; the quays first.',
    'protéger le convoi ; s’écarter plutôt que tirer.':'protect the convoy; step aside rather than shoot.',
    'Monde vivant : balises, territoires, escouades, gardes':'Living world: beacons, territories, squads, guards',
    'Décisions 13, 14, 16, 17 et 21 : la ville réelle montre ses objectifs, ses secteurs et ses forces.':'Decisions 13, 14, 16, 17 and 21: the real city shows its objectives, its sectors and its forces.',
    'Source : décisions de l’utilisateur du 19 décembre 2026 ; CORPORATE_OPERATIONS_BIBLE.md (escouades, guerre économique), BESTIARY_BIBLE.md.':'Source: the user’s decisions of December 19, 2026; CORPORATE_OPERATIONS_BIBLE.md (squads, economic warfare), BESTIARY_BIBLE.md.',
    'Balises d’objectif':'Objective beacons',
    'Colonne lumineuse sans collision au point d’intervention actif d’une cellule réelle (opérations, missions personnelles, Passage Hikari, événements) et distance au HUD.':'A column of light with no collision at the active intervention point of a real cell (operations, personal missions, Passage Hikari, events) and the distance on the HUD.',
    'Bandeau de secteur':'Sector banner',
    'À l’entrée d’un secteur : faction dominante, cinq indices économiques et effet sur les prix des comptoirs.':'On entering a sector: dominant faction, five economic indices and effect on vendor prices.',
    'La faction dominante de chaque secteur évolue par pas bornés (jour de jeu, opération close) ; elle choisit les affiches des panneaux fictifs et modifie légèrement les prix.':'The dominant faction of each sector shifts in bounded steps (game day, closed operation); it chooses the posters on the fictional billboards and slightly changes prices.',
    'Six escouades en patrouille selon le contrôle du secteur, non hostiles par défaut, chacune avec une interaction réelle ; jamais des unités de police.':'Six squads on patrol depending on sector control, not hostile by default, each with a real interaction; never police units.',
    'Gardes et faune aquatique':'Guards and aquatic fauna',
    'Rattachement des cellules':'Cell assignment',
    'Les 168 cellules réelles sont rattachées au secteur de la bible le plus proche ; ce découpage n’est pas un relevé administratif.':'The 168 real cells are attached to the nearest bible sector; this division is not an administrative survey.'
  };

  /* ---- bonds: interpolated lines ---- */
  pat('scène {n}/5','scene $1/5');
  pat('scènes {n}/5','scenes $1/5');
  pat('étape {n}/4','step $1/4');
  pat('menaces : {n}/3','threats: $1/3');
  pat('Confiance {n} requise.','Trust $1 required.');
  pat('Respect {n} requis.','Respect $1 required.');
  pat('Après la scène d’amitié {n}.','After friendship scene $1.');
  pat('Réputation {s} +1 (une seule fois).','$1 reputation +1 (once only).');
  pat('Romance : en cours ({n}/4)','Romance: in progress ($1/4)');
  pat('Écouter ce que {s} veut vous dire','Hear what $1 wants to tell you');
  pat('Revenir sur votre réponse — dire à {s} que vos sentiments ont changé','Go back on your answer — tell $1 your feelings have changed');
  pat('Mettre fin à la relation avec {s} (retirer votre accord)','End the relationship with $1 (withdraw your consent)');
  pat('Vous et {s} l’avez choisi tous les deux. Rien n’est dû ; chacun peut y mettre fin.','You and $1 have both chosen this. Nothing is owed; either of you can end it.');
  pat('Vous êtes ensemble, {s} et vous.','You and $1 are together.');
  pat('{s} met fin à la relation : sa limite a été franchie.','$1 ends the relationship: their limit was crossed.');
  pat('{s} met fin à la relation : trop de peur entre vous.','$1 ends the relationship: too much fear between you.');
  pat('{s} vous attend ici.','$1 is waiting for you here.');
  pat('{s} vous suit.','$1 is following you.');
  pat('{s} rentre ({x}). Vous pourrez lui redemander de venir.','$1 heads home ($2). You can ask them to come along again.');
  pat('{s} se met à l’abri.','$1 takes cover.');
  pat('{s} vous rejoint.','$1 catches up with you.');
  pat('{s} ne vous accompagne plus : trop de peur entre vous.','$1 no longer comes with you: too much fear between you.');
  pat('{s} ne peut pas vous accompagner pour l’instant.','$1 cannot come with you right now.');
  pat('{s} vous prévient : une menace de plus, et ce sera un départ définitif.','$1 warns you: one more threat and they will leave for good.');
  pat('{s} quitte Marseille pour de bon : sa limite a été franchie deux fois.','$1 leaves Marseille for good: their limit was crossed twice.');
  pat('{s} quitte Marseille pour de bon : trop de menaces.','$1 leaves Marseille for good: too many threats.');
  pat('A quitté Marseille pour de bon (jour {n} · limite franchie deux fois).','Has left Marseille for good (day $1 · limit crossed twice).');
  pat('A quitté Marseille pour de bon (jour {n} · menaces répétées).','Has left Marseille for good (day $1 · repeated threats).');

  /* ---- combat: interpolated lines ---- */
  pat('Plafond commun des résistances : −{n} %.','Shared resistance cap: −$1%.');
  pat('Une protection réduit surtout un type de dégâts reçus. Les réductions portées s’additionnent jusqu’au plafond commun, puis le total reste borné par le jeu (0,35 à 1,75). Plafond commun des résistances : −{n} %.',
    'A protection mostly reduces one type of damage taken. The reductions you wear add up to the shared cap, then the total stays bounded by the game (0.35 to 1.75). Shared resistance cap: −$1%.');
  pat('réputation +1 ({x})','reputation +1 ($1)');
  pat('Une cible abattue par une arme non létale est neutralisée, pas tuée. Le tir déclenche {n} % de l’alerte de police d’un tir létal, et la première neutralisation du jour dans un district lui apporte +1 de réputation. Armes : {x}. Le convertisseur pacificateur rend non létale l’arme qui le porte.',
    'A target brought down by a non-lethal weapon is neutralized, not killed. The shot triggers $1% of the police alert of a lethal shot, and the first neutralization of the day in a district earns it +1 reputation. Weapons: $2. The pacifier converter makes the weapon that carries it non-lethal.');
  pat('Revenus relevés dans le jeu : {n} CR au départ, contrats de quartier 120 à 145 CR, opérations 190 à 270 CR (moitié en échec partiel), caches 55 CR, finale 1 350 CR. Étalon : une opération médiane = {n} CR. Une arme de poing coûte moins d’une opération, une arme principale deux à trois, la meilleure un peu plus de trois, comme les armes d’origine (110 à 760 CR).',
    'Income measured in the game: $1 CR at the start, district contracts 120 to 145 CR, operations 190 to 270 CR (half on a partial failure), caches 55 CR, finale 1,350 CR. Yardstick: one median operation = $2 CR. A handgun costs less than one operation, a primary weapon two to three, the best one a little over three, like the original weapons (110 to 760 CR).');
  pat('Les {n} armes de la bible ont chacune leur silhouette en vue subjective. Pas de sprite à huit directions.','Each of the $1 bible weapons has its own silhouette in first-person view. No eight-direction sprite.');

  /* ---- garage and transport: interpolated lines ---- */
  pat('Concession des modèles de la bible : {n} modèles pilotables, livrés sur la voie la plus proche. Recharge payante des véhicules garés ici.','Dealership for the bible models: $1 pilotable models, delivered to the nearest road. Paid recharging for the vehicles parked here.');
  pat('Emplacement : un commerce automobile est relevé ici par OpenStreetMap ({x}). Le garage, lui, est une fiction.','Location: OpenStreetMap records a motor trade here ($1). The garage itself is fiction.');
  pat('Recharger {s}','Recharge $1');
  pat('Dépannage effectué : {s} rechargé à 100 %','Roadside assistance done: $1 recharged to 100%');
  pat('{s} rechargé à 100 %','$1 recharged to 100%');
  pat('Dépannage {s}','Roadside assistance for $1');
  pat('Suite ({n}/{n})','Next ($1/$2)');
  pat('{s} acheté','$1 purchased');
  pat('Crédits insuffisants ({n} CR).','Not enough credits ($1 CR).');
  pat('BATTERIE {n} %','BATTERY $1%');
  pat('batterie {n} %','battery $1%');
  pat('{s} : batterie à {n} %. Recharge au garage-concession.','$1: battery at $2%. Recharge at the garage-dealership.');
  pat('{s} : batterie vide. Mode dégradé — vitesse réduite jusqu’à la fin de la mission.','$1: battery empty. Limp mode — reduced speed until the end of the mission.');
  pat('{s} : batterie vide, véhicule immobilisé. Dépannage depuis le menu Pause ou recharge au garage.','$1: battery empty, vehicle immobilized. Roadside assistance from the Pause menu, or recharge at the garage.');
  pat('garé : {x}','parked: $1');
  pat('{s} appelé','$1 summoned');
  pat('arrivée dans {n} s','arriving in $1 s');
  pat('{s} est arrivé : garé à {n} m, sur la voie libre la plus proche.','$1 has arrived: parked $2 m away, on the nearest free road.');
  pat('Appel de {s} annulé.','Summon of $1 cancelled.');
  pat('Appel depuis le menu Pause : course immédiate vers une cellule déjà visitée. {n} CR de prise en charge + {n} CR par cellule.','Called from the Pause menu: an immediate ride to a cell already visited. $1 CR pick-up fee + $2 CR per cell.');
  pat('[E] Tram Phocéen — arrêt {x}','[E] Tram Phocéen — $1 stop');
  pat('Tram Phocéen — arrêt {x}','Tram Phocéen — $1 stop');
  pat('arrêt {s}','$1 stop');
  pat('Arrêt {x}. Ticket {n} CR, trajet immédiat vers un arrêt d’une cellule déjà visitée.','$1 stop. Ticket $2 CR, an immediate trip to a stop in a cell already visited.');
  pat('Quai réel du tramway relevé par OpenStreetMap ({x}). Le Tram Phocéen et son tarif sont une fiction.','Real tram platform recorded by OpenStreetMap ($1). The Tram Phocéen and its fare are fiction.');
  pat('{n} arrêt(s) desservi(s) sur {n} : montez depuis un arrêt (E).','$1 of $2 stop(s) served: board from a stop (E).');
  pat('Itinéraire tracé : {x}','Route plotted: $1');
  pat('{n} cellule(s)','$1 cell(s)');
  rules.push(['^Cellule (\\d\\d|[WE]\\d\\d-[NS]\\d\\d)$','Cell $1']);
  pat('{n} garage(s)-concession(s) et {n} arrêt(s) de tram dans les cellules installées. Garages : emplacements de commerces automobiles relevés par OpenStreetMap, noms réels non repris ; le service est une fiction.',
    '$1 garage-dealership(s) and $2 tram stop(s) in the installed cells. Garages: locations of motor trades recorded by OpenStreetMap, real names not used; the service is fiction.');
  pat('Tram Phocéen : {s}','Tram Phocéen: $1');

  /* ---- living world: interpolated lines ---- */
  pat('{s} domine','$1 dominates');
  pat('{s} domine (secteur disputé à {s})','$1 dominates (sector contested with $2)');
  pat('Contrôle {n}','Control $1');
  pat('Accès {n}','Access $1');
  pat('Disponibilité {n}','Availability $1');
  pat('Prix des comptoirs : {p}{n} %','Vendor prices: $1$2%');
  pat('Territoire {s} ({s}) : prix normaux','$1 territory ($2): prices normal');
  pat('Territoire {s} ({s}) : prix {p}{n} %','$1 territory ($2): prices $3$4%');
  pat('{s} : {s} prend l’ascendant','$1: $2 gains the upper hand');
  pat('Vous êtes recherché (alerte {n}/5) : l’escouade ne discute pas. Régularisez votre dossier ou quittez le secteur.','You are wanted (alert $1/5): the squad is not talking. Clear your record or leave the sector.');
  pat('Déposer les armes et payer l’amende ({n} CR)','Lay down your weapons and pay the fine ($1 CR)');
  pat('signalement allégé (chaleur −{n}).','report eased (heat −$1).');
  pat('Contrôle défavorable : chaleur +{n}.','Check failed: heat +$1.');
  pat('Licence insuffisante (score {n}/{n}) : la tenue ne convainc pas. Contrôle défavorable : chaleur +{n}.','Insufficient license (score $1/$2): the outfit is not convincing. Check failed: heat +$3.');
  pat('Se faire soigner ({n} CR · intégrité +{n})','Get treated ($1 CR · integrity +$2)');
  pat('Soins de l’escouade médicale : intégrité +{n} (−{n} CR).','Treatment by the medical squad: integrity +$1 (−$2 CR).');
  pat('Diagnostic réseau ({n} CR · charge +{n})','Network diagnostic ($1 CR · charge +$2)');
  pat('Se mettre à l’abri au poste de sauvetage (tension −{n})','Take shelter at the rescue post (tension −$1)');
  pat('Poste de sauvetage : tension −{n}.','Rescue post: tension −$1.');
  pat('Demander un laissez-passer d’escorte ({n} CR, jour de jeu)','Ask for an escort pass ($1 CR, game day)');
  pat('Régulariser son dossier ({n} CR)','Clear your record ($1 CR)');
  pat('Fiche complétée : intégrité {d}','Entry completed: integrity $1');
  pat('dégâts {d}.','damage $1.');
  pat('vitesse {d}.','speed $1.');
  pat('Défensif : perturbe le réseau à moins de {n} m seulement (charge du cyberdeck), jamais au-delà.','Defensive: disrupts the network within $1 m only (cyberdeck charge), never beyond.');
  pat('Proposition de jeu. Chaque cellule réelle est rattachée au secteur de la bible dont le lieu documenté est le plus proche. Dans chaque secteur, la faction dominante dépend des indices économiques des opérations, de vos réputations et de son ancrage ; elle évolue d’au plus {n} points par jour de jeu ou par opération close. Elle choisit les affiches et publicités des panneaux fictifs du secteur et modifie légèrement les prix des comptoirs.',
    'Game proposal. Each real cell is attached to the bible sector whose documented place is closest. In each sector, the dominant faction depends on the economic indices of the operations, on your reputations and on its home base; it shifts by at most $1 points per game day or per closed operation. It chooses the posters and ads on the sector’s fictional billboards and slightly changes vendor prices.');
  pat('ancrage : {x}','home faction: $1');
  pat('Prix : quand une autre faction que celle d’ancrage domine, ±{n} % selon votre réputation auprès d’elle ; le total avec les indices économiques reste dans ±{n} %.',
    'Prices: when a faction other than the home faction dominates, ±$1% depending on your reputation with it; the total with the economic indices stays within ±$2%.');
  pat('Présence et effectif suivent l’indice de contrôle du secteur (un jour donné, une cellule a une escouade avec une probabilité égale au contrôle ; trois unités à partir de {n}). Elles ne sont jamais des unités de police : aucune n’apparaît tant que la police native est déployée, et aucune n’arrête le joueur. Hostiles seulement si on les attaque ou si vous êtes recherché (alerte ≥ {n}).',
    'Presence and strength follow the sector’s control index (on a given day, a cell has a squad with a probability equal to control; three units from $1 up). They are never police units: none appears while the native police is deployed, and none arrests the player. Hostile only if attacked or if you are wanted (alert ≥ $2).');
  pat('{n} % des cellules','$1% of cells');
  pat('{n} unité(s)','$1 unit(s)');
  pat('liaison : {s}.','liaison: $1.');
  rules.push(['^Chef(?:fe)? ([A-ZÀ-Ý][^·—|\\n]*)$','Chief $1']);
  I.register('en',FIXED,rules.splice(0));

  /* ================= composed lines =================
   * Assembled with the runtime's own template; the inner word (role, bestiary name, event, place) is translated by
   * the entry that already owns it. */
  const dict={};
  const put=(k,v)=>{if(k!==v)dict[k]=v;};

  /* ---- bonds: reasons shown behind « Prochaine scène : » and « Romance : » in the Codex ---- */
  const REASONS=['A quitté Marseille.','Rencontrez d’abord ce personnage.','Absent aujourd’hui.','Trop de peur entre vous.','Après sa mission personnelle.',
    'Revenez un autre jour (heure de jeu).','Arc d’amitié complet.','Route fermée : sa limite a été franchie.','Route fermée.','Option « Contenu adulte » désactivée.'];
  for(const r of REASONS){put('Prochaine scène : '+r,'Next scene: '+T(r));put('Romance : '+r,'Romance: '+T(r));}
  for(const [fr,en] of [['Confiance {n} requise.','Trust $1 required.'],['Respect {n} requis.','Respect $1 required.'],['Après la scène d’amitié {n}.','After friendship scene $1.']]){
    pat('Prochaine scène : '+fr,'Next scene: '+en);pat('Romance : '+fr,'Romance: '+en);}

  /* ---- bonds: companion roles and their passive bonus ---- */
  const ROLES=['maintenance','pilotage','reconnaissance','soins','réseau','médiation'];
  const BONUS={
    maintenance:['blindage maximal +{n}','max armor +$1'],
    pilotage:['vitesse maximale du véhicule conduit +{n} % (guidage radio)','top speed of the vehicle you drive +$1% (radio guidance)'],
    reconnaissance:['bruit de vos tirs −{n} %','noise of your shots −$1%'],
    soins:['intégrité +{d} par seconde hors des tirs','integrity +$1 per second when no shots are fired'],
    'réseau':['énergie du cyberdeck +{d} par seconde, trace −{n} %','cyberdeck energy +$1 per second, trace −$2%'],
    'médiation':['remise de {n} % chez les vendeurs','$1% discount at vendors']};
  const STATES={'vous suit':'is following you','vous attend':'is waiting for you','à l’abri':'has taken cover',
    'vous attend dehors (lieu non réel)':'is waiting for you outside (not a real place)','vous rejoint':'is catching up with you'};
  for(const role of ROLES){
    const en=T(role),[bf,be]=BONUS[role];
    put(`Loyauté scellée : son bonus de compagnon (${role}) est renforcé de moitié.`,`Loyalty sealed: their companion bonus (${en}) is increased by half.`);
    put(`« Je te suis. Côté ${role}, tu peux compter sur moi. Je ne me bats pas : aux coups de feu, je me mets à l’abri. »`,
      `“I’m with you. For ${en}, you can count on me. I don’t fight: when shots are fired, I take cover.”`);
    put(`Viens avec moi (compagnon : ${role})`,`Come with me (companion: ${en})`);
    pat(`Viens avec moi (compagnon : ${role}) — remplace {s}`,`Come with me (companion: ${en}) — replaces $1`);
    pat(bf,be);
    pat(`{s} vous accompagne. ${cap(role)} : ${bf}.`,`$1 is coming with you. ${cap(en)}: ${shift(be,1)}.`);
    pat(`(${role}) : ${bf}`,`(${en}): ${be}`);
    for(const [lf,le] of [['',''],[', loyauté',', loyalty']]){
      pat(`Bonus actif (${role}${lf}) : ${bf}.`,`Active bonus (${en}${le}): ${be}.`);
      for(const [sf,se] of Object.entries(STATES))
        pat(`{s} — ${sf}. Bonus actif (${role}${lf}) : ${bf}.`,`$1 — ${se}. Active bonus (${en}${le}): ${shift(be,1)}.`);
    }
  }
  // « X rentre (lieu). » with the ally's own place, when the people runtime is loaded.
  try{const P=root.__SOMA_PEOPLE79__;
    for(const id of P?.COMPANION_IDS||[]){const c=P.CHARS.find(x=>x.id===id);
      if(c)put(`${c.name} rentre (${c.where}). Vous pourrez lui redemander de venir.`,`${c.name} heads home (${T(c.where)}). You can ask them to come along again.`);}
  }catch{}

  /* ---- combat: types, resistances, levels ---- */
  const TYPES=['balistique','thermique','électrique','EMP'],LEVELS=['Récit','Standard','Revenant'];
  for(const t of TYPES)put('Type de dégâts : '+t,'Damage type: '+T(t));
  for(const a of TYPES){
    pat(`Résistance : ${a} −{n} %`,`Resistance: ${T(a)} −$1%`);pat(`${a} −{n} %`,`${T(a)} −$1%`);
    for(const b of TYPES){pat(`Résistance : ${a} −{n} %, ${b} −{n} %`,`Resistance: ${T(a)} −$1%, ${T(b)} −$2%`);pat(`${a} −{n} %, ${b} −{n} %`,`${T(a)} −$1%, ${T(b)} −$2%`);}
  }
  for(const l of LEVELS){put('Difficulté : '+l,'Difficulty: '+T(l));put(`Niveau actuel : ${l}.`,`Current level: ${T(l)}.`);}

  /* ---- garage: vehicle traits with the full stop of the model sheet, native type labels, refusals ---- */
  try{for(const v of root.__SOMA_ARSENAL79__?.BIBLE_VEHICLES||[])if(v.special)put(v.special+'.',T(v.special)+'.');}catch{}
  const NATIVE_TYPES={'moto de coursier':'courier motorbike','moto urbaine':'street motorbike','micro-citadine':'micro city car','berline':'sedan',
    'navette médicale':'medical shuttle','intercepteur de sécurité':'security interceptor','camion cargo':'cargo truck','taxi autonome':'autonomous taxi',
    'vedette':'launch','aéro-fourgon':'aero van','moto grand tourisme':'touring motorbike','véhicule de service':'service vehicle','rover technique':'technical rover'};
  for(const [fr,own] of Object.entries(NATIVE_TYPES)){const en=T(fr)!==fr?T(fr):own;
    if(T(fr)===fr)put(fr,en);
    put(`En jeu : ${fr}, physique native de ce type. Autonomie simulée : la batterie ne baisse qu’en roulant.`,`In game: ${en}, native physics of that type. Simulated range: the battery only drains while driving.`);}
  pat('En jeu : {x}, physique native de ce type. Autonomie simulée : la batterie ne baisse qu’en roulant.','In game: $1, native physics of that type. Simulated range: the battery only drains while driving.');
  const REFUSALS=['Vous ne possédez pas ce véhicule.','Une opération est déjà en cours.','Impossible dans cet état.','Impossible en conduisant.','Refusé : alerte de police en cours.',
    'Refusé : combat en cours.','Un véhicule est déjà en approche.','Refusé : aucun accès véhicule depuis un intérieur.','Ce véhicule est déjà à côté de vous.',
    'Batterie vide : demandez un dépannage.','Aucune voie carrossable libre à proximité.','Aucun plan d’eau navigable ici.','Aucune aire d’atterrissage libre ici.'];
  for(const r of REFUSALS){pat(`{s} attend : ${r}`,`$1 is waiting: ${T(r)}`);pat(`Appel de {s} abandonné : ${r}`,`Summon of $1 dropped: ${T(r)}`);}
  pat('{s} attend : {x}','$1 is waiting: $2');
  pat('Appel de {s} abandonné : {x}','Summon of $1 dropped: $2');

  /* ---- living world: squads ---- */
  const SQUADS=[
    ['Patrouille','contrôle','Présence visible, vérification des licences.','vérifier, consigner, ne jamais poursuivre.'],
    ['Intervention','protection','Protéger un site ou une personne désignée.','tenir le site ; riposte seulement si l’unité est attaquée.'],
    ['Réseau','diagnostic','Diagnostiquer une panne ou une intrusion.','diagnostiquer ; aucune saisie de matériel.'],
    ['Médicale','secours','Stabiliser et évacuer des blessés.','soigner quiconque le demande ; ne jamais engager en premier.'],
    ['Amphibie','sauvetage','Sauvetage en mer et sur les quais immergés.','porter secours ; les quais d’abord.'],
    ['Escorte','transport','Escorter un convoi ou une navette.','protéger le convoi ; s’écarter plutôt que tirer.']];
  for(const [name,role,goal,roe] of SQUADS){const en=T(name);
    put(`Parler — escouade ${name}`,`Talk — ${en} squad`);put(`[E] Parler — escouade ${name}`,`[E] Talk — ${en} squad`);
    put(`Escouade ${name}`,`${en} squad`);
    put(`Escouade ${name} attaquée : elle devient hostile.`,`${en} squad attacked: it turns hostile.`);
    put(`rôle : ${role}`,`role: ${T(role)}`);
    put(`Objectif : ${goal} Règle d’engagement : ${roe}`,`Objective: ${T(goal)} Rule of engagement: ${T(roe)}`);
  }
  for(const [fr,en] of [['bas','low'],['ferme','steady'],['élevé','high']])
    pat(`Moral : ${fr} (contrôle du secteur {n}). Unités : {n}/{n}.`,`Morale: ${en} (sector control $1). Units: $2/$3.`);

  /* ---- living world: squad diagnostic with the current event ---- */
  const events=['Aucun événement annoncé dans le secteur.'],eventsEn=['No event announced in the sector.'];
  try{for(const e of root.__SOMA_ARSENAL79__?.EVENTS||[]){events.push(`Événement en cours ou annoncé : ${e.name}.`);eventsEn.push(`Event under way or announced: ${T(e.name)}.`);}}catch{}
  events.forEach((fr,i)=>{
    put(fr,eventsEn[i]);
    put('Cyberdeck déjà chargé. '+fr,'Cyberdeck already charged. '+eventsEn[i]);
    pat(`Diagnostic : charge du cyberdeck +{n} (−{n} CR). ${fr}`,`Diagnostic: cyberdeck charge +$1 (−$2 CR). ${eventsEn[i]}`);
  });
  pat('Événement en cours ou annoncé : {x}.','Event under way or announced: $1.');
  pat('Cyberdeck déjà chargé. Événement en cours ou annoncé : {x}.','Cyberdeck already charged. Event under way or announced: $1.');
  pat('Diagnostic : charge du cyberdeck +{n} (−{n} CR). Événement en cours ou annoncé : {x}.','Diagnostic: cyberdeck charge +$1 (−$2 CR). Event under way or announced: $3.');

  /* ---- living world: guards and aquatic bestiary (names as the bestiary dictionary gives them) ---- */
  const B={B03:'Cerbère Euromed',B04:'Sentinelle If',B06:'Raie réseau',B13:'Anguille synaptique',B14:'Méduse relais',B15:'Moule mémoire',B18:'Poulpe interface'};
  const N=id=>T(B[id]);
  let beasts=[];try{beasts=root.__SOMA_WORKSHOP79__?.BEASTS||[];}catch{}
  const sheet=id=>beasts.find(b=>b.id===id)||null;
  for(const id of ['B03','B04']){const fr=rx(B[id]),en=N(id).replace(/\$/g,'$$$$'),b=sheet(id);
    rules.push([`^${fr} : périmètre gardé\\. Présentez-vous ou reculez \\((\\d+) s\\)\\.$`,`${en}: guarded perimeter. Identify yourself or step back ($1 s).`]);
    put(`${B[id]} : intrusion constatée. Le garde engage.`,`${N(id)}: trespass recorded. The guard engages.`);
    put(`Examiner — ${B[id]}`,`Examine — ${N(id)}`);put(`[E] Examiner — ${B[id]}`,`[E] Examine — ${N(id)}`);
    put(`${B[id]} attaqué : il engage.`,`${N(id)} attacked: it engages.`);
    put(`${B[id]} : repli, retour au poste.`,`${N(id)}: standing down, back to its post.`);
    if(b)put(`Défensif : il n’engage qu’en cas d’intrusion après sommation, ou d’attaque. Contre-jeu : ${b.counter} ; secours : ${b.fallback}.`,
      `Defensive: it only engages on trespass after a warning, or when attacked. Counterplay: ${T(b.counter)}; fallback: ${T(b.fallback)}.`);
  }
  pat('{s} : périmètre gardé. Présentez-vous ou reculez ({n} s).','$1: guarded perimeter. Identify yourself or step back ($2 s).');
  pat('{s} : intrusion constatée. Le garde engage.','$1: trespass recorded. The guard engages.');
  pat('[E] Examiner — {x}','[E] Examine — $1');
  pat('Examiner — {x}','Examine — $1');
  pat('{s} attaqué : il engage.','$1 attacked: it engages.');
  pat('{s} : repli, retour au poste.','$1: standing down, back to its post.');
  pat('Défensif : il n’engage qu’en cas d’intrusion après sommation, ou d’attaque. Contre-jeu : {x} ; secours : {x}.','Defensive: it only engages on trespass after a warning, or when attacked. Counterplay: $1; fallback: $2.');
  for(const id of ['B06','B13','B14','B15','B18']){const b=sheet(id);
    put(`Scanner — ${B[id]} (dans l’eau)`,`Scan — ${N(id)} (in the water)`);put(`[E] Scanner — ${B[id]} (dans l’eau)`,`[E] Scan — ${N(id)} (in the water)`);
    if(b)pat(`${b.behaviour}. Dans l’eau, à {n} m du quai : hors d’atteinte, sans collision.`,`${T(b.behaviour)}. In the water, $1 m from the quay: out of reach, no collision.`);
  }
  pat('[E] Scanner — {x} (dans l’eau)','[E] Scan — $1 (in the water)');
  pat('Scanner — {x} (dans l’eau)','Scan — $1 (in the water)');
  pat('{s}. Dans l’eau, à {n} m du quai : hors d’atteinte, sans collision.','$1. In the water, $2 m from the quay: out of reach, no collision.');
  pat(`${B.B14} : perturbation réseau à courte portée (charge du cyberdeck −{n}). Éloignez-vous du bord.`,`${N('B14')}: short-range network disruption (cyberdeck charge −$1). Move away from the edge.`);
  put('Cerbère Euromed garde le Siège de SÔMA Concessions ; Sentinelle If garde la Chambre Civique des Recours (palais de justice). Sommation, puis engagement en cas d’intrusion ou d’attaque seulement. Raie réseau, Anguille synaptique, Méduse relais et Poulpe interface nagent dans le Vieux-Port, une colonie de Moules mémoire tient sous le quai : on les scanne depuis un poste d’observation du quai.',
    `${N('B03')} guards the SÔMA Concessions headquarters; ${N('B04')} guards the Chambre Civique des Recours (Palais de justice). A warning, then engagement only on trespass or attack. ${N('B06')}, ${N('B13')}, ${N('B14')} and ${N('B18')} swim in the Vieux-Port, and a colony of ${N('B15')} clings under the quay: they are scanned from an observation post on the quay.`);
  put('Cerbère Euromed et Sentinelle If gardent un siège et le palais de justice (sommation, puis engagement) ; raie, anguille, méduse, moules et poulpe se scannent depuis les quais.',
    `${N('B03')} and ${N('B04')} guard a headquarters and the Palais de justice (a warning, then engagement); ray, eel, jellyfish, mussels and octopus are scanned from the quays.`);
  // Where each one is met: Codex › Territoires (« — lieu », with a tick once observed) and the bestiary sheet of the workshop.
  const WHERE={
    'Siège de SÔMA Concessions (fiction · tour La Marseillaise) : garde défensif':'SÔMA Concessions headquarters (fiction · Tour La Marseillaise): defensive guard',
    'Chambre Civique des Recours (fiction · palais de justice) : contrôle d’accès défensif':'Chambre Civique des Recours (fiction · Palais de justice): defensive access control',
    'Vieux-Port, quai des Belges : dans l’eau, scan depuis le quai':'Vieux-Port, quai des Belges: in the water, scanned from the quay',
    'Vieux-Port, Rive-Neuve : dans l’eau, scan depuis le quai':'Vieux-Port, Rive-Neuve: in the water, scanned from the quay',
    'Vieux-Port, quai de l’Hôtel de Ville : colonie fixée sous le quai, scan depuis le bord':'Vieux-Port, quai de l’Hôtel de Ville: colony fixed under the quay, scanned from the edge',
    'Vieux-Port, quai de l’Hôtel de Ville : dans l’eau, scan depuis le quai':'Vieux-Port, quai de l’Hôtel de Ville: in the water, scanned from the quay',
    'Vieux-Port, quai de Rive-Neuve (place aux Huiles) : dans l’eau, scan depuis le quai':'Vieux-Port, quai de Rive-Neuve (place aux Huiles): in the water, scanned from the quay'};
  for(const [fr,en] of Object.entries(WHERE)){
    put(fr,en);put('— '+fr,'— '+en);put('— '+fr+' ✓','— '+en+' ✓');
    put(`Rencontre en jeu : ${fr} · scanner`,`In-game encounter: ${en} · scan`);
  }
  /* ---- billboards (art wave, December 2026): titles of the new standalone ads and « … détournée » notices of the
   * new counter-ads. Brand names (Tram Phocéen, Taxi Azur, Le Zinc du Lacydon…) keep their French form. ---- */
  const AD_NAMES={'Euromed recrute':'Euromed Is Hiring','Neutralisation Euromed Défense':'Euromed Défense Neutralization',
    'Sodium recharge':'Sodium Recharge','Permanence des recours':'Appeals Duty Desk'};
  for(const [fr,en] of Object.entries(AD_NAMES)){put(fr,en);put(fr+' détournée',en+' hijacked');}
  for(const fr of ['Sôma recouvrement','Cellule neurale','Corps disponibles','Assurance continuité','Citoyenneté premium','Trame sécurité',
    'Voisins vigilants 2.0',"Location d'émotions"])put(fr+' détournée',T(fr)+' hijacked');
  I.register('en',dict,rules);
})(typeof window!=='undefined'?window:globalThis);
