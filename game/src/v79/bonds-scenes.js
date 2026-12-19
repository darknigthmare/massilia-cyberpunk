/* SOMA v79 bonds — scènes des liens (données). Fiction proposée, non canonique avant validation.
 * Vingt personnages adultes (27 à 62 ans, CHARACTERS_BIBLE lot 03) et un protagoniste adulte.
 * Par personnage : f = cinq scènes d'amitié puis de loyauté ; r = route de romance optionnelle
 * (aveu, rendez-vous, nuit, matin) ; r.intime n'est montré que si l'option « Contenu adulte » est
 * active, sinon r.tendre le remplace ; refus / retrait / limite = réponses du personnage quand le
 * joueur dit non, retire son accord ou franchit sa limite ; adieu = lettre de départ définitif.
 * Texte seulement, aucune image. Le runtime (bonds-runtime.js) ne contient aucune de ces phrases. */
(function(root){
'use strict';
const SCENES={
P01:{
 f:[
  {t:`La pause de quatre heures`,p:[
   `Maëlle s’assoit sur une caisse déclarée, dos au quai, et vous tend la moitié d’un sandwich sans demander si vous avez faim.`,
   `« Ici on ne se dit pas bonjour, on se dit ce qu’on porte. Moi, ce matin : quarante caisses de gel somatique, deux palettes de câbles, et un registre qui dit que mon dos appartient à quelqu’un d’autre. »`,
   `Elle mâche, regarde les grues. « Toi, tu portes quoi ? Pas la peine de répondre tout de suite. Les gens qui répondent vite mentent ou s’ennuient. »`,
   `Quand la sirène de reprise sonne, elle se lève d’un bloc. « Reviens à la pause. On verra si tu sais rester assis sans vendre quelque chose. »`]},
  {t:`La cote`,p:[
   `Elle a recopié la cote du registre à l’intérieur de son poignet, au feutre de marquage, là où les autres ont un code de bail.`,
   `« Parcelle 7-B-1140. C’est moi. Trente-quatre ans que je me lève dans ce corps et il a fallu que quelqu’un m’accompagne pour que je lise son adresse. »`,
   `Elle ne dit pas merci ; elle vous montre comment arrimer une sangle pour qu’elle ne lâche jamais, patiemment, deux fois. C’est sa façon.`,
   `« Maintenant je peux contester. Avant, je ne savais même pas contre quoi je gueulais. Ça change la voix, tu sais, d’avoir une cible. »`]},
  {t:`Les noms qu’on ne donne pas`,p:[
   `La nuit, le quai sent le sel et le caoutchouc chaud. Maëlle parle bas, pour une fois.`,
   `« On m’a proposé d’effacer mon bail. Proprement. Il suffisait de dire qui, dans l’équipe, laisse passer les caisses sans licence. Trois noms. J’en connais onze. »`,
   `Elle serre et desserre les mains, de grandes mains fendillées. « J’ai dit non et j’ai vomi derrière le hangar. On croit que tenir, c’est héroïque. C’est surtout long. »`,
   `« Je te le raconte parce que tu ne m’as jamais demandé ces noms. Même quand ça t’aurait arrangé. Je l’ai remarqué. Je remarque tout ce qu’on ne me demande pas. »`]},
  {t:`Le tour de garde`,p:[
   `Elle vous fait monter dans la cabine d’une grue à l’arrêt. D’en haut, le Vieux-Port est une flaque de néons que le vent froisse.`,
   `« L’équipe a voté. Si tu as besoin de passer quelque chose, ou quelqu’un, tu passes. On ne vote pas ça pour les clients. On le vote pour les nôtres. »`,
   `Elle vous regarde bien en face. « En échange je te demande une seule chose : si un jour on te met le marché que j’ai eu, tu viens me le dire avant de répondre. Pas après. »`,
   `Vous promettez. Elle hoche la tête comme on valide un bon de livraison, et quelque chose se détend dans ses épaules.`]},
  {t:`Arrimage`,p:[
   `Elle a déposé son recours ce matin. Elle a les mains qui tremblent encore un peu et ça la fait rire.`,
   `« Ils mettront des années à répondre. Je m’en fous. Mon nom est sur un papier que j’ai signé moi, pour une fois. »`,
   `Elle détache de son cou un mousqueton d’acier usé, poli par les paumes, et le referme sur une boucle de votre veste. « Celui-là n’a jamais lâché. Mon père le portait, et il est mort de vieillesse, ce qui sur ce quai est une forme de record. »`,
   `« Tu es des nôtres. Ça ne s’efface pas, même si on se fâche. Et on se fâchera, je me connais. »`]}
 ],
 r:{
  aveu:{t:`Ce qui pèse et ce qui ne pèse pas`,p:[
   `Fin de poste. Maëlle retire ses gants doigt par doigt, plus lentement que d’habitude.`,
   `« Je vais te dire un truc et tu en fais ce que tu veux. Quand tu arrives sur le quai, je le sais avant de te voir. Ça fait des semaines. J’ai essayé de classer ça dans la fatigue ; ça ne rentre pas. »`,
   `« Je ne te dois rien et tu ne me dois rien, c’est pour ça que je peux le dire. J’ai envie de toi dans ma vie autrement qu’à la pause. Si c’est non, c’est non, et demain je te garde quand même ta moitié de sandwich. »`]},
  rdv:{t:`Le toit du hangar J`,p:[
   `Elle a monté deux bières et une couverture sur le toit du hangar, là où les caméras de SÔMA ne portent pas.`,
   `Vous parlez de rien : des bateaux qui ne viennent plus, d’une chanson que sa mère massacrait. À un moment son épaule est contre la vôtre et aucun de vous deux ne la retire.`,
   `« Je peux ? » demande-t-elle, et elle attend vraiment la réponse. Son baiser a le goût du sel et de la bière, il est plus doux que tout ce qu’elle dit dans une journée.`,
   `Elle garde ensuite le front contre le vôtre. « Voilà. Je voulais savoir si j’avais rêvé. Je n’avais pas rêvé. »`]},
  nuit:{t:`La chambre au-dessus de l’atelier des filets`,p:[
   `Sa chambre est petite, propre, avec une fenêtre qui donne sur les mâts. Elle ferme la porte et reste la main sur la poignée.`,
   `« Ce corps, sur le papier, il n’est pas à moi. Ce soir je décide qu’il l’est, et je décide aussi à qui je le confie. Je veux que tu restes. Mais dis-le, toi aussi. Je ne prends rien qu’on ne me donne pas. »`]},
  intime:[
   `Vous le dites. Elle sourit comme on pose enfin une charge, et c’est elle qui éteint la lampe, parce que la lumière du port suffit.`,
   `Elle se déshabille sans coquetterie, en ouvrière, puis s’arrête, soudain intimidée d’être regardée sans être évaluée. Vos mains apprennent ce que son registre ne dira jamais : la cicatrice d’une élingue sur la hanche, la chaleur de sa nuque, la force tranquille de ses bras quand elle vous attire contre elle.`,
   `Elle prend son temps, et elle vous le fait prendre. Chaque fois que quelque chose change, elle demande d’un mot, d’un regard, et rit tout bas quand vous répondez avant qu’elle ait fini. Il y a dans sa façon d’aimer la même attention que dans ses nœuds : rien de serré qui puisse blesser, rien de lâche qui puisse céder.`,
   `Plus tard, la marée fait cogner les coques contre le quai. Elle est étendue contre vous, lourde et chaude, une jambe en travers des vôtres, et elle dit dans votre cou, étonnée : « Je ne pensais à rien. Ça ne m’était pas arrivé depuis des années, de ne penser à rien. »`],
  tendre:[
   `Vous le dites. Elle éteint la lampe ; la lumière du port suffit. La porte reste fermée sur vous deux, et ce qui se passe ensuite n’appartient qu’à vous.`,
   `Vers le matin, elle dort contre votre épaule, une main ouverte sur votre poitrine, et la marée fait cogner les coques contre le quai.`],
  matin:{t:`Avant la sirène`,p:[
   `Elle est déjà debout, les cheveux mouillés, et vous tend un café trop fort dans un verre à moutarde.`,
   `« Je ne vais pas faire semblant sur le quai. Je ne vais pas en faire un spectacle non plus. Tu es là, je suis là, et ceux qui comptent le verront. »`,
   `Elle vous embrasse au coin de la bouche, vite, puis moins vite. « Reviens ce soir. Ou demain. Je ne compte pas les jours, je compte que tu reviennes. »`]},
  refus:`« D’accord. » Elle remet ses gants, sans raideur. « Fallait que ce soit dit, c’est dit. Demain, la pause, même caisse. Je ne t’en veux pas, et je ne te regarderai pas de travers : ce n’est pas mon genre. »`,
  retrait:`Elle écoute jusqu’au bout, les mâchoires serrées, puis elle souffle. « Tu as le droit. C’est bien pour ça que je voulais qu’on se le dise à voix haute. On reste ce qu’on était sur le quai. Ça, je n’y touche pas. »`,
  limite:`« Tu m’as demandé des noms. » Sa voix est plate. « Ce qu’il y avait entre nous, je le reprends. On pourra encore se parler de travail. Pas du reste. »`
 },
 adieu:`Maëlle Darse a rendu son badge de quai et pris un cargo pour Gênes. Sur la caisse où elle déjeunait, au feutre de marquage : « Je ne livre pas les miens. Je ne reste pas non plus à côté de quelqu’un qui me le demande. »`
},
P02:{
 f:[
  {t:`Le thé du banc d’essai`,p:[
   `Rachid essuie deux verres avec un chiffon presque propre et fait chauffer l’eau sur un bloc moteur encore tiède.`,
   `« Assieds-toi. On ne regarde pas une machine debout, on se met à sa hauteur. Les gens, pareil. »`,
   `Il vous parle d’un variateur qu’il a mis trois nuits à comprendre, avec la tendresse qu’on a pour un enfant difficile. « Il ne voulait pas tourner. En fait il avait peur de chauffer. Ça m’a rappelé quelqu’un. »`,
   `Il pousse le sucre vers vous. « Tu reviens quand tu veux. Un atelier où personne ne s’assoit, c’est une usine. »`]},
  {t:`Le rideau levé`,p:[
   `Le rideau de fer est ouvert en grand et trois gamins du quartier démontent une trottinette sous son œil.`,
   `« Tu vois ça ? Pas de licence au mur. Le premier qui vient saisir, il trouvera des mômes avec des clés de douze. Qu’il essaie d’expliquer ça à leurs mères. »`,
   `Il vous met une clé dans la main et vous montre le couple de serrage au son, pas au cadran. « Écoute. Là. Tu entends quand elle dit assez ? Tout dit assez, si on écoute. »`,
   `« Cet atelier, tu l’as ouvert autant que moi. Ta place est contre le mur du fond, là où il y a le radiateur. Je ne la donne à personne. »`]},
  {t:`La pièce qu’il n’a pas posée`,p:[
   `Il sort d’un tiroir un servomoteur de poignet, neuf, magnifique, encore sous film.`,
   `« On me l’a apporté il y a six ans. Un prix ridicule. J’ai demandé d’où il venait. D’un homme qui n’avait pas payé son terme, à la clinique. On le lui avait repris pendant qu’il dormait. »`,
   `« Je l’ai acheté quand même. Pas pour le poser : pour qu’il ne soit posé sur personne. Je cherche encore le bonhomme. » Il referme le tiroir doucement.`,
   `« Quarante-six ans et c’est la seule chose dont je sois sûr : une pièce a une mémoire. Tu montes du vol dans un corps, le corps le sait. »`]},
  {t:`Les doubles des clés`,p:[
   `Il vous tend un trousseau enroulé dans un chiffon.`,
   `« Les doubles. L’atelier, la réserve, la porte de derrière qui donne sur la cour. Si un soir tu arrives en morceaux, toi ou ce que tu conduis, tu n’attends pas que j’ouvre. »`,
   `Il lève un doigt. « Une condition. Tu ne me ramènes jamais une pièce dont tu ne peux pas me dire l’histoire. Je préfère te voir boiter que te voir marcher sur le malheur d’un autre. »`,
   `Vous acceptez. Il rit, soulagé, et vous verse un thé si sucré qu’il tient presque debout dans le verre.`]},
  {t:`L’enseigne`,p:[
   `Il a peint l’enseigne lui-même, à la main, les lettres un peu de travers : ATELIER LIBRE — ON RÉPARE, ON EXPLIQUE.`,
   `« Je voulais mettre mon nom. Et puis non. Un atelier libre avec le nom d’un seul type dessus, c’est déjà un mensonge. »`,
   `Il vous fait tenir l’échelle pendant qu’il visse, et redescend avec de la peinture sur la joue. « Tu es de la maison. Ici, ça veut dire qu’on te dira quand tu as tort et qu’on te gardera une assiette. »`,
   `« Quand je ne pourrai plus soulever une culasse, je veux que ce soit toi qui apprennes le bruit du couple aux petits. Voilà. C’est dit, c’est noté, c’est serré. »`]}
 ],
 r:{
  aveu:{t:`Ce qui tourne rond`,p:[
   `Il nettoie le même outil depuis dix minutes. Rachid ne fait jamais ça.`,
   `« Je suis veuf depuis onze ans et je croyais que cette partie-là du moteur était grippée pour de bon. Et puis tu passes la porte et ça repart, sans que j’aie rien touché. À mon âge, c’est gênant. »`,
   `Il pose enfin l’outil. « Je te le dis simplement : tu me plais, et pas comme on aime un bon apprenti. Si ça ne te va pas, tu gardes ta place près du radiateur et je n’en reparle jamais. Je sais attendre, et je sais aussi ne pas attendre. »`]},
  rdv:{t:`Le couscous du dimanche`,p:[
   `Il a fermé l’atelier un dimanche, ce qui n’arrive pas, et cuisiné dans la cour pour deux, sur un réchaud de camping.`,
   `Il vous sert d’abord, vous regarde goûter avec une inquiétude de débutant, puis parle de sa femme sans tristesse, parce qu’il veut que vous sachiez d’où il vient.`,
   `Quand il vous raccompagne au rideau, il prend votre main, la retourne, embrasse la paume. « C’est trop vieux jeu ? » Ça ne l’est pas. Vous l’embrassez, et il a un petit rire stupéfait contre votre bouche.`]},
  nuit:{t:`L’étage`,p:[
   `Au-dessus de l’atelier, il y a deux pièces qu’il ne montre à personne : des livres de mécanique, un lit fait au carré, une radio à lampes.`,
   `« Je ne suis plus un jeune homme. Je suis lent, je parle trop, et j’ai le dos qui craque. Si tu restes cette nuit, c’est tout ça que tu trouves. Je veux que tu restes. Je veux surtout que tu en aies envie, toi, pour toi. »`]},
  intime:[
   `Vous lui dites que oui, et que c’est exactement lui que vous êtes en train de choisir. Il ferme les yeux une seconde, comme quand un moteur démarre du premier coup.`,
   `Il allume la radio très bas, une vieille chanson d’Oran, et vous déshabille avec le soin qu’il met à ouvrir un mécanisme précieux : sans rien forcer, en s’arrêtant pour regarder. Ses mains sont rugueuses et d’une délicatesse qui vous coupe le souffle ; elles savent depuis toujours écouter ce qui dit oui et ce qui dit assez.`,
   `Il n’a aucune hâte. Il vous apprend la sienne en retour, guide vos doigts sur l’épaule abîmée, rit de lui-même, murmure votre nom comme une chose qu’il vérifie. Quand la chaleur vous emporte tous les deux, il ne vous lâche pas des yeux, et il y a dans son regard plus d’étonnement que de fierté.`,
   `Après, il remonte le drap sur vous et reste appuyé sur un coude, à vous regarder respirer. « Onze ans, dit-il. Je pensais avoir oublié comment on fait. On n’oublie pas. On attend, c’est tout. »`],
  tendre:[
   `Vous lui dites que oui, et que c’est lui que vous choisissez. Il allume la radio très bas, une vieille chanson d’Oran, et éteint la lampe de l’établi. Le reste de la nuit est à vous.`,
   `Au matin il dort encore, une main sur votre hanche comme sur une chose qu’il ne veut pas laisser rouler de l’établi.`],
  matin:{t:`Le premier café de l’étage`,p:[
   `Il fait le café dans une cafetière italienne cabossée, en caleçon et en maillot, parfaitement à l’aise et légèrement fier.`,
   `« Les gamins vont comprendre en dix secondes. Ils comprennent tout. Je ne me cacherai pas, sauf si toi tu préfères. »`,
   `Il vous tend la tasse, effleure votre joue du pouce. « Je ne te demande pas de promesse. Je te demande de me dire les choses avant qu’elles cassent. Le reste, je sais entretenir. »`]},
  refus:`Il hoche la tête, lentement, sans baisser les yeux. « Bien. Merci de l’avoir dit clair. » Il vous verse un thé. « Ta place n’a pas bougé. Et moi je serai le même demain, tu verras. Je ne suis pas un homme qui fait payer un non. »`,
  retrait:`« Alors on s’arrête là », dit-il doucement, et il prend le temps de respirer. « Ce n’est pas une panne, c’est un choix. Je respecte les choix. Le thé reste chaud pour toi, comme avant. »`,
  limite:`Il repousse la pièce du bout du doigt. « Tu m’as apporté ça en sachant d’où ça venait. Je ne peux pas aimer quelqu’un et fermer les yeux en même temps. Pour l’atelier, on verra. Pour nous deux, c’est fini. »`
 },
 adieu:`Rachid Sorel a baissé le rideau de l’atelier et laissé les clés aux gamins du quartier. Il est parti vers l’est avec sa caisse à outils. Sur l’établi, un mot : « Je répare ce qui casse. Pas ce qu’on casse exprès. »`
},
P03:{
 f:[
  {t:`Marée basse`,p:[
   `Lina est assise sur le plat-bord de sa navette, pieds nus, en train de recoudre une sangle avec les dents et une aiguille.`,
   `« Tu sais nager ? Non, attends, mauvaise question. Tu sais flotter ? C’est plus dur. Nager, c’est vouloir aller quelque part. Flotter, c’est accepter que l’eau te porte. »`,
   `Elle vous lance une orange. « Les gens montent à bord, ils regardent l’horizon, et pendant vingt minutes personne ne leur demande leur licence. Je fais ce métier pour ces vingt minutes-là. »`,
   `« Viens un jour sans avoir besoin de traverser. Juste pour le trajet. Ceux qui font ça, je les garde. »`]},
  {t:`La première rotation`,p:[
   `La navette rentre de sa première traversée officielle depuis deux ans. Lina saute sur le quai avant même d’avoir amarré.`,
   `« Quatorze passagers ! Une dame a pleuré en voyant le château d’If. Elle habite à six cents mètres et elle ne l’avait pas vu depuis la fermeture. »`,
   `Elle vous attrape par les épaules et vous secoue, hilare, puis s’arrête net, émue. « Chacun a signé son billet lui-même. J’ai regardé chaque main. »`,
   `« Tu as une place à vie à côté de la barre. Ce n’est pas confortable, ça mouille, et je chante faux. C’est la meilleure place du bateau. »`]},
  {t:`La cale`,p:[
   `Elle coupe le moteur au milieu de la rade. Le silence tombe, avec le clapot.`,
   `« Mon ancien patron faisait des rotations de nuit. Des gens en cale, sous contrat, qui partaient vers des chantiers. Ils avaient signé, soi-disant. Une nuit j’ai ouvert la cale. Il y en avait une qui grattait la tôle avec ses ongles. »`,
   `Elle regarde ses mains sur la barre. « J’ai fait demi-tour et je les ai débarqués. J’ai perdu ma licence, mon bateau, et je dors très bien. »`,
   `« Depuis, je demande. À chacun, à voix haute : tu veux traverser ? Ça fait rire les gens. Moi, ça me tient debout. »`]},
  {t:`La barre`,p:[
   `Elle se décale et pose vos mains sur la barre, les siennes par-dessus une seconde.`,
   `« Cap sur le feu vert. Non, ne le fixe pas, tu vas zigzaguer. Regarde plus loin que là où tu veux aller. »`,
   `Vous tenez le cap, à peu près. Elle s’assoit derrière vous, les bras croisés, pour la première fois passagère sur son propre bateau.`,
   `« Je ne laisse la barre à personne. Si un jour je ne peux pas faire une rotation et qu’il y a des gens sur le quai, c’est toi que j’appelle. Et tu leur demandes, à chacun. Promis ? »`]},
  {t:`Le nom à la proue`,p:[
   `La navette a été repeinte. À la proue, en lettres blanches encore fraîches : CONSENTANTE.`,
   `« Tout le monde trouve ça ridicule. Je m’en fiche, c’est son nom. Elle n’embarque que ça. »`,
   `Elle vous met un pinceau dans la main. « Il manque le point sur le i. Je l’ai gardé pour toi. Un bateau, c’est à ceux qui l’ont remis à l’eau. »`,
   `Vous posez le point. Elle vous regarde faire avec un sérieux inhabituel. « Voilà. Maintenant, si je coule, tu coules, et si tu coules, je plonge. C’est ça, un équipage. »`]}
 ],
 r:{
  aveu:{t:`Vent arrière`,p:[
   `Elle parle vite, comme toujours, puis plus du tout. Le moteur ronronne au ralenti.`,
   `« Bon. Je ne sais pas tourner autour. Quand tu es à bord je conduis mieux, je ris plus fort, et je regarde ta bouche quand tu parles, ce qui est dangereux dans un chenal. »`,
   `Elle se tourne vers vous, franchement. « J’ai envie de t’embrasser depuis la deuxième rotation. Je te demande, comme à tout le monde : tu veux traverser ? Tu peux dire non. Tu restes à bord de toute façon. »`]},
  rdv:{t:`Mouillage aux îles`,p:[
   `Elle a jeté l’ancre dans une crique du Frioul, sorti du pain, des tomates, une bouteille dans un seau d’eau de mer.`,
   `Vous nagez. Elle plonge du toit de la cabine en hurlant, ressort en riant, les cheveux plaqués. Sur le pont chaud, le sel sèche en dessins blancs sur vos peaux.`,
   `Elle s’approche, s’arrête à un souffle. « Toujours d’accord ? » Son baiser est salé, joyeux, impatient ; elle rit dedans, puis ne rit plus du tout.`,
   `Au retour, elle conduit d’une main et garde l’autre dans la vôtre.`]},
  nuit:{t:`La couchette avant`,p:[
   `La navette est à quai, feux éteints. La couchette avant sent le cordage et le savon ; par le hublot, les lumières de la digue dansent.`,
   `« C’est petit, ça tangue, et on entend tout le port. C’est chez moi. Je voudrais que tu dormes ici, et qu’on ne dorme pas tout de suite. Tu en as envie aussi ? Vraiment envie, pas pour me faire plaisir ? »`]},
  intime:[
   `Vous lui dites que oui, vraiment. Elle pousse un soupir de quelqu’un qui a retenu son souffle sur toute une traversée, et vous attire dans l’étroite couchette en riant de vos coudes et de vos genoux.`,
   `Il n’y a pas la place d’être maladroit et pourtant vous l’êtes, et c’est délicieux. Sa peau garde le soleil de la journée. Elle est vive, curieuse, elle parle, elle demande ce que vous aimez et vous le dit en retour sans une ombre de gêne, et quand les mots lui manquent elle guide votre main.`,
   `Le bateau bouge avec vous, doucement, tenu par ses amarres. À un moment elle cesse de plaisanter ; elle vous regarde, grave, les doigts dans vos cheveux, et tout ralentit, devient ample comme la houle du large. Elle étouffe un cri contre votre épaule, puis rit encore, émerveillée, à bout de souffle.`,
   `Vous restez emmêlés sous la couverture rêche, à écouter les drisses tinter. « Vingt minutes où personne ne demande rien, murmure-t-elle. Avec toi ça dure plus longtemps. »`],
  tendre:[
   `Vous lui dites que oui, vraiment. Elle tire le rideau du hublot, et le bateau, tenu par ses amarres, garde pour lui ce qui se passe dans la couchette avant.`,
   `Au petit jour vous êtes emmêlés sous la couverture rêche. Elle dort la bouche entrouverte, une jambe par-dessus les vôtres, et les drisses tintent.`],
  matin:{t:`Café sur le pont`,p:[
   `Elle prépare le café sur le réchaud à cardan, enroulée dans votre veste, et salue de la main un pêcheur qui fait semblant de ne rien voir.`,
   `« Tout le quai va le savoir avant huit heures. Ça te gêne ? Moi non. J’ai passé trop de temps à cacher des choses dans des cales. »`,
   `Elle s’assoit contre vous, les pieds sur le plat-bord. « Je ne t’attache pas. Je ne sais pas faire, et je ne veux pas. Mais il y a une place à bord qui est la tienne, et je sais faire demi-tour pour aller te chercher. »`]},
  refus:`« Ah. » Elle encaisse, une seconde, puis sourit pour de vrai. « Merci de ne pas m’avoir fait mariner. Tu vois, je demande, tu réponds, personne ne coule. La place à côté de la barre reste la tienne, et je ne vais pas faire la tête. »`,
  retrait:`Elle se mord la lèvre, hoche la tête. « D’accord. Tu descends à cette escale-là. C’est ton droit, c’est même tout le principe du bateau. » Elle vous serre le bras, fort. « On reste équipage. »`,
  limite:`« Tu voulais que j’embarque des gens qui n’avaient pas dit oui. » Elle ne crie pas, et c’est pire. « Je ne peux pas dormir contre quelqu’un qui pense comme ça. C’est fini, nous deux. »`
 },
 adieu:`Lina Azur a largué les amarres une nuit sans prévenir. La CONSENTANTE a été vue vers la Corse. À la capitainerie, un billet épinglé : « Je ne transporte personne de force. Je ne reste pas non plus de force. »`
},
P04:{
 f:[
  {t:`Les minutes`,p:[
   `Le cabinet de Bastien Roux tient dans une pièce : des dossiers jusqu’au plafond, une lampe verte, une bouilloire entartrée.`,
   `« Asseyez-vous où vous pouvez. Non, pas là, c’est l’affaire Brémond, elle est fragile. » Il vous tutoie à la deuxième phrase, comme s’il rendait une décision. « Tu prends du thé ? Je n’ai que du mauvais. »`,
   `« On me demande souvent pourquoi je plaide des causes perdues. Je réponds qu’une cause n’est perdue que lorsqu’elle n’a plus de dossier. Tant qu’il reste une pièce, il reste un procès. »`,
   `Il vous regarde par-dessus ses lunettes. « Tu écoutes. C’est rare. La plupart des gens attendent leur tour de parler. »`]},
  {t:`Le recours`,p:[
   `Le récépissé du dépôt est encadré, de travers, entre deux diplômes.`,
   `« Dix ans subjectifs purgés en une semaine de cuve. Le droit disait : une semaine. Mon client disait : dix ans. Pour la première fois, un greffe a accepté d’enregistrer les deux chiffres dans la même phrase. »`,
   `Il ôte ses lunettes, se frotte les yeux. « Je ne gagnerai peut-être pas. Mais c’est écrit, daté, tamponné. On ne pourra plus dire que personne n’a posé la question. »`,
   `« Sans toi, je n’avais pas le témoignage. Je te dois une plaidoirie. Garde-la en réserve ; j’espère que tu n’en auras jamais l’usage. »`]},
  {t:`La pièce antidatée`,p:[
   `Il parle debout, face à la fenêtre, les mains dans le dos.`,
   `« J’avais trente ans. Un dossier en or, une cliente innocente, et un délai dépassé de quarante-huit heures. Mon patron a changé la date du tampon. Nous avons gagné. »`,
   `« Deux ans plus tard, la partie adverse a trouvé le faux. Tout est tombé : le jugement, la cliente, quatre autres affaires du cabinet. Elle est retournée en cuve à cause d’un tampon. »`,
   `Il se retourne. « Depuis, je ne déplace pas une virgule. On me trouve rigide. Je suis seulement un homme qui a vu ce que coûte un mensonge utile. »`]},
  {t:`Le mandat`,p:[
   `Il pousse vers vous une feuille tapée à la machine.`,
   `« Un mandat général. Si l’on t’arrête, si l’on te saisit, si l’on prétend te reprendre quoi que ce soit, tu prononces mon nom et tu te tais. Je viens. De nuit s’il le faut ; j’ai l’habitude. »`,
   `« Lis avant de signer. Toutes les clauses. Je serais très déçu que tu signes sans lire, même venant de moi. Surtout venant de moi. »`,
   `Vous lisez tout. Il attend, patient, et quand vous signez il a un bref sourire de professeur. « Bien. Te voilà parmi les rares personnes que je ne facture pas. »`]},
  {t:`La robe`,p:[
   `Il a sorti sa robe d’avocat de sa housse. Le tissu est lustré aux coudes.`,
   `« Je plaide jeudi devant la Chambre civique. Je voudrais que tu sois dans la salle. Pas pour témoigner. Pour que je sache qu’il y a là quelqu’un qui connaît le dossier autrement que par ses pièces. »`,
   `Il lisse un pli. « J’ai passé ma vie à défendre des gens seuls contre des registres. Je ne m’étais pas aperçu que j’étais devenu l’un d’eux. »`,
   `« Nous sommes amis. Je le dis avec la précision qui convient : c’est un fait, il est établi, et je ne laisserai personne le contester. »`]}
 ],
 r:{
  aveu:{t:`Déclaration`,p:[
   `Il a rangé son bureau, ce qui est en soi un événement.`,
   `« Je vais être maladroit ; j’ai l’éloquence pour les autres. À cinquante et un ans, je me surprends à guetter ton pas dans l’escalier. J’ai relu trois fois la même page hier parce que tu avais dit que tu passerais. »`,
   `« Je t’aime bien au-delà de l’amitié, voilà la pièce versée au dossier. Rien ne t’engage. Si la réponse est non, je la recevrai comme une décision, sans appel et sans rancune, et le mandat reste valable. »`]},
  rdv:{t:`Le restaurant du greffier`,p:[
   `Il vous emmène dans un bouchon derrière le palais, où le patron l’appelle Maître et lui sert sans demander.`,
   `Sans robe ni dossier, il est drôle, d’une drôlerie sèche qui vous prend par surprise. Il raconte ses défaites mieux que d’autres leurs victoires.`,
   `Sur le quai, il s’arrête. « Je voudrais t’embrasser. Je te prie de me dire si cela te convient. » Vous dites oui. Il retire ses lunettes d’abord, avec soin, et son baiser est lent, attentif, bouleversé.`]},
  nuit:{t:`L’appartement de la rue Grignan`,p:[
   `Chez lui, il y a des livres, un piano désaccordé, une propreté d’homme qui vit seul depuis longtemps.`,
   `« Je n’ai rien préparé, pour ne rien présumer. Je te pose la question nettement, parce que je ne sais pas faire autrement : veux-tu rester cette nuit ? Un silence ne me suffira pas. J’ai besoin d’un oui, et tu peux le reprendre à tout moment. »`]},
  intime:[
   `Vous dites oui, à voix haute. Il rit, d’un rire jeune que vous ne lui connaissiez pas, et vous prend le visage entre ses mains.`,
   `Il est pudique et il le dit. Alors c’est vous qui défaites sa cravate, et il vous regarde faire comme on regarde quelqu’un ouvrir un dossier qu’on croyait classé. Sous la chemise, il y a un homme mince, chaud, qui tremble un peu et ne s’en cache pas.`,
   `Dans la pénombre de la chambre il retrouve des gestes, puis en invente. Il est d’une attention presque grave : il écoute votre respiration comme un témoin, s’arrête pour demander, reprend. Votre nom, dans sa bouche, perd toute solennité. Quand le plaisir vous traverse l’un et l’autre, il vous serre contre lui avec une force inattendue, le visage dans votre cou.`,
   `Longtemps après, il parle au plafond, les doigts mêlés aux vôtres. « J’ai plaidé toute ma vie que le temps vécu compte plus que le temps mesuré. Je viens d’en obtenir la preuve. »`],
  tendre:[
   `Vous dites oui, à voix haute. Il rit, d’un rire jeune que vous ne lui connaissiez pas, et referme la porte de la chambre sur vous deux. La suite ne figure dans aucun dossier.`,
   `Au matin il est encore là, ses doigts mêlés aux vôtres, les lunettes posées sur un code de procédure.`],
  matin:{t:`Le petit déjeuner de l’audience`,p:[
   `Il a mis la table : du vrai pain, du beurre, deux tasses dépareillées. Il porte déjà sa chemise d’audience.`,
   `« Je ne sais pas être discret sur ce qui est vrai. Si tu préfères que cela reste entre nous, je le respecterai. Sinon, je le dirai simplement à qui demandera. »`,
   `Il pose sa main sur la vôtre. « Je ne te promets pas la jeunesse. Je te promets l’exactitude : je ne te mentirai jamais, même pour te ménager. C’est tout ce que j’ai, et c’est à toi. »`]},
  refus:`Il incline la tête. « C’est une réponse nette, et je t’en remercie ; les réponses floues sont une cruauté. » Il remet ses lunettes. « Rien n’est retiré de ce qui existait. Jeudi, à l’audience, ta place est toujours au premier rang. »`,
  retrait:`« Tu reprends ton accord. C’est ton droit le plus strict, et celui que je défends depuis trente ans. » Il se tait un instant. « Je garderai ce qui a été. L’amitié demeure ; je la tiens pour acquise, si tu veux bien. »`,
  limite:`« Tu m’as demandé de falsifier. » Il parle très bas. « Je ne partage pas ma vie avec quelqu’un qui me demande cela. Cette partie de notre histoire est close. Je te prie de ne pas insister. »`
 },
 adieu:`Bastien Roux a fermé son cabinet et transmis ses dossiers à une consœur de Lyon. Sur la porte, une carte : « Je ne plaide plus ici. On ne m’y a demandé que des faux et des menaces. Les recours en cours seront suivis. »`
},
P05:{
 f:[
  {t:`Off`,p:[
   `Inès Calade pose son enregistreur sur la table du café, écran vers le bas, éteint.`,
   `« Voilà. Quand il est comme ça, je ne suis pas journaliste. Je suis quelqu’un qui boit un café trop cher place de la Joliette. Ça m’arrive vingt minutes par semaine. »`,
   `Elle vous observe en tournant sa cuillère. « Tu ne remplis pas les silences. C’est une technique d’interrogatoire ou un tempérament ? Ne réponds pas. Je trouverai. »`,
   `« Reviens, et je te dirai lesquels de ces immeubles appartiennent à des gens qui n’existent pas. C’est mon idée d’une conversation légère. »`]},
  {t:`La une`,p:[
   `Le journal est sur la table, plié sur son article. Six colonnes. Pas un nom de source.`,
   `« Trois démentis, deux menaces de procès, une invitation à déjeuner. Ça veut dire que tout est exact. »`,
   `Elle a des cernes violets et un sourire d’enfant. « Quarante familles ont appelé la rédaction ce matin avec leurs propres contrats. Quarante. Je ne vais pas dormir pendant un mois. »`,
   `« Tu m’as aidée sans me demander qui parlait. Tu n’imagines pas ce que ça vaut. Je te mets sur la courte liste des gens à qui je réponds à trois heures du matin. »`]},
  {t:`Celle qui a parlé`,p:[
   `Elle ne vous regarde pas ; elle regarde la tour, de l’autre côté de la place.`,
   `« Ma première grande enquête. Une secrétaire m’avait tout donné. Mon rédacteur en chef voulait un nom, pour « crédibiliser ». J’étais jeune, j’ai cédé sur un détail : son service, son étage. »`,
   `« Ils l’ont trouvée en deux jours. Elle a perdu son bail de corps. Je l’ai croisée l’an dernier ; elle ne m’a pas reconnue, ou elle a fait comme si. »`,
   `Elle retourne l’enregistreur entre ses doigts. « Depuis, je préfère perdre un article que donner une initiale. On me dit que je suis dure. Je suis juste quelqu’un qui a déjà coûté une vie à quelqu’un. »`]},
  {t:`Le double du carnet`,p:[
   `Elle glisse vers vous une enveloppe kraft, scellée.`,
   `« Mes notes sur le dossier SÔMA. Pas les sources : la méthode, les pièces, l’ordre dans lequel les sortir. S’il m’arrive quelque chose, tu portes ça à quelqu’un qui publie. »`,
   `« Je ne confie ça à personne de la rédaction. Ils sont courageux, mais ils ont des emprunts. Toi, tu n’as rien à perdre qui se négocie. »`,
   `Vous prenez l’enveloppe. Elle expire, longuement. « Bien. Ça fait six ans que je cherchais quelqu’un à qui la donner. »`]},
  {t:`La dédicace`,p:[
   `Elle a réuni ses articles en un petit volume, imprimé à compte d’auteur, encre encore grasse.`,
   `« Personne ne lira ça. C’est pour qu’il existe ailleurs que sur un serveur qu’on peut éteindre. »`,
   `Elle ouvre la page de garde, écrit sans hésiter, vous tend le livre : « À la seule personne qui ne m’a jamais demandé de qui je tenais ça. »`,
   `« Je ne suis pas facile comme amie. Je pose des questions, j’annule des dîners, je note tout. Mais je ne lâche pas les gens. Toi, je ne te lâcherai pas. »`]}
 ],
 r:{
  aveu:{t:`Sans enregistreur`,p:[
   `Elle éteint l’appareil, puis le range dans son sac, ce qu’elle ne fait jamais.`,
   `« J’ai un problème de méthode. Je vérifie toujours trois fois une information avant de la croire. J’ai vérifié trois fois : je pense à toi quand je n’ai aucune raison professionnelle de le faire. »`,
   `Elle soutient votre regard, crâne, un peu pâle. « Je te veux. Je te le dis off, sans témoin, et tu peux démentir. Je publierai le démenti sans commentaire, et on continuera à se parler à trois heures du matin. »`]},
  rdv:{t:`La rédaction, la nuit`,p:[
   `Elle vous fait visiter la rédaction déserte, les écrans en veille, l’odeur de papier chaud des rotatives au sous-sol.`,
   `Elle vous montre sa première carte de presse, ses fautes de frappe célèbres, la machine à café qu’il faut frapper à gauche. Elle parle moins vite que d’habitude.`,
   `Contre une pile de journaux, elle demande : « Je peux ? » Vous dites oui. Elle embrasse comme elle enquête : d’abord précise, puis entièrement engagée.`]},
  nuit:{t:`Le studio sous les toits`,p:[
   `Son studio est tapissé de coupures, de fils rouges, de plans. Elle décroche un panneau pour dégager le lit, gênée.`,
   `« Je ne dors presque pas, et pas avec les gens. Ce soir j’aimerais essayer. Pas pour un article sur moi-même. Parce que j’ai envie de toi. Tu veux rester ? Dis-le-moi en clair, je ne lis pas entre les lignes dans ma vie privée. »`]},
  intime:[
   `Vous le lui dites en clair. Elle a un rire nerveux, pose ses lunettes sur une pile de dossiers, et pour la première fois vous la voyez sans rien entre elle et le monde.`,
   `Elle est d’abord trop vive, comme si elle avait une échéance ; vous ralentissez, et elle vous laisse faire, surprise d’aimer ça. Ses mains, tachées d’encre au majeur, découvrent votre visage, vos épaules, avec une curiosité qui devient de la tendresse. Elle pose des questions, même là, à voix basse, et écoute les réponses.`,
   `Peu à peu elle cesse de tout observer. Elle ferme les yeux. Son corps mince s’arque contre le vôtre, elle s’agrippe, murmure quelque chose qui n’est pas une question, et la ville, pour une fois, peut bien garder ses secrets jusqu’au matin.`,
   `Ensuite elle reste contre vous, stupéfaite d’avoir sommeil. « Ne note rien », souffle-t-elle, déjà à moitié partie. Elle dort six heures d’affilée. Vous ne bougez pas, pour ne pas la réveiller.`],
  tendre:[
   `Vous le lui dites en clair. Elle pose ses lunettes sur une pile de dossiers et éteint la lampe d’architecte. Ce qui suit n’a pas de témoin et n’en aura pas.`,
   `Au matin, elle dort encore, contre vous, six heures d’affilée pour la première fois depuis des années.`],
  matin:{t:`Édition du matin`,p:[
   `Elle se réveille en sursaut, cherche l’heure, puis vous voit et se recouche.`,
   `« J’ai raté le bouclage du site. » Elle rit contre votre épaule. « Je n’ai jamais raté un bouclage. Note bien ça : tu es une information de première importance. »`,
   `Elle redevient sérieuse. « Je ne te citerai jamais nulle part. Pas par honte : par protection. C’est la plus grande preuve d’amour que je sache donner, et je te la donne. »`]},
  refus:`« Démenti reçu. » Elle sourit, un peu de travers. « Ça pique, je ne vais pas te mentir, je vérifie mes informations. Mais je préfère un non honnête à un oui poli. On ne change rien : trois heures du matin, tu appelles, je décroche. »`,
  retrait:`Elle hoche la tête plusieurs fois, vite. « D’accord. Tu rectifies. C’est le droit de réponse, je le défends tous les jours. » Elle inspire. « Je garde l’amitié. Je ne suis pas quelqu’un qui brûle ses contacts. »`,
  limite:`« Tu voulais le nom de ma source. » Elle remet ses lunettes. « Je ne peux pas m’endormir à côté de quelqu’un à qui je dois cacher mon carnet. C’est terminé pour nous. »`
 },
 adieu:`Inès Calade a quitté la rédaction de la Joliette. Son dernier billet tient en deux lignes : « Je protège mes sources. Quand on me les réclame deux fois, ou qu’on me fait peur pour les avoir, je les emmène ailleurs. »`
},
P06:{
 f:[
  {t:`Le local technique`,p:[
   `Samir vous fait entrer dans un local grand comme un placard, tapissé de câbles étiquetés à la main. Il y a une chaise. Il vous la laisse et s’assoit sur un touret.`,
   `« Bienvenue au cœur du réseau public. Quatre mille foyers, une clinique, deux écoles. Ça tient avec ça. » Il montre un rouleau d’adhésif. « Et avec moi, mais moi je suis moins fiable. »`,
   `Il parle peu, alors chaque phrase compte. « Les gens croient que le réseau, c’est de la lumière dans des fibres. C’est de la politesse. Chaque paquet attend son tour. Si seulement. »`,
   `Il vous tend un gobelet de café de thermos. « Tu peux revenir. Tu ne touches à rien de rouge. »`]},
  {t:`Voyant vert`,p:[
   `Sur la baie du relais, une rangée de voyants verts, fixes. Samir les regarde comme d’autres regardent la mer.`,
   `« Trois ans que celui-là clignotait. Je m’étais habitué. On s’habitue aux choses qui vont mal, c’est le vrai danger. »`,
   `Il sort deux barres de céréales de sa poche de poitrine, vous en donne une. C’est, chez lui, un banquet.`,
   `« La clinique a gardé sa ligne. Tu n’as pas idée du nombre de gens raisonnables qui m’ont expliqué qu’il fallait la couper. Toi, tu n’as rien expliqué. Tu as porté le module. Merci. »`]},
  {t:`La nuit du délestage`,p:[
   `Il déroule un câble entre ses doigts, machinalement, tout le long de l’histoire.`,
   `« Il y a neuf ans, le régulateur a ordonné un délestage. J’étais d’astreinte. La consigne disait : couper les lignes non prioritaires. La dialyse de quartier était classée non prioritaire. J’ai appliqué. »`,
   `« Quarante minutes. Personne n’est mort. Une femme a fait un malaise, elle s’en est remise. On m’a félicité pour la tenue du réseau. »`,
   `Il lâche le câble. « Je n’ai pas dormi pendant un mois. Depuis, il y a une ligne que je ne coupe pas. On peut me virer, me menacer, m’expliquer. Je ne la coupe pas. »`]},
  {t:`Le mot de passe`,p:[
   `Il écrit quelque chose sur un bout de gaine thermorétractable et vous le donne.`,
   `« Accès de maintenance. Pas le mien : un que j’ai créé pour toi. Il ouvre les baies, pas les données des gens. Je ne donne pas les données des gens, même à toi, ne le prends pas mal. »`,
   `« Si je ne réponds plus, tu vas au relais, tu regardes la troisième baie. Si c’est rouge, tu appelles Anaïs. Si c’est vert, c’est que je dors, et tu me laisses dormir. »`,
   `Il a un de ses rares sourires. « Je n’ai donné ça à personne. C’est une faille de sécurité. Tu es ma faille de sécurité. »`]},
  {t:`La ligne dédiée`,p:[
   `Il a tiré une fibre jusqu’à votre planque. Il termine le raccord à genoux, la lampe frontale de travers.`,
   `« Ligne dédiée. Elle ne passe par aucun opérateur. Si toute la ville tombe, celle-là reste, parce qu’elle va de toi à moi et à la clinique, et nulle part ailleurs. »`,
   `Il se relève, s’essuie les mains sur son pantalon. « Je ne sais pas dire les choses. Je sais tirer du câble. Alors voilà ce que ça veut dire : je te considère comme une ligne prioritaire. »`,
   `« On ne coupe pas les lignes prioritaires. Jamais. C’est la seule règle que j’ai. »`]}
 ],
 r:{
  aveu:{t:`Hors bande`,p:[
   `Il a éteint les écrans. Dans le local, il ne reste que le souffle des ventilateurs et les voyants.`,
   `« Je vais dire quelque chose d’imprécis, pardon. Depuis quelque temps, quand tu es là, mon attention n’est plus sur les baies. Elle est sur toi. J’ai cherché une panne. Ce n’est pas une panne. »`,
   `Il regarde ses mains. « Tu me plais beaucoup. Je ne sais pas faire la cour ; je sais être là et ne pas couper. Si tu ne veux pas, tu le dis, et je n’en ferai jamais un problème. Ta ligne reste. »`]},
  rdv:{t:`Le toit du relais`,p:[
   `Il vous emmène sur le toit, entre les antennes. Il a apporté une couverture, un thermos, et une petite radio qui capte une station de jazz d’un autre continent.`,
   `« Ça rebondit sur l’ionosphère. Personne ne sait que ça passe encore. » Il règle, patiemment, jusqu’à ce qu’un saxophone sorte du souffle.`,
   `Vous écoutez, épaule contre épaule. Il tourne la tête. « Est-ce que je peux t’embrasser ? » Il a demandé si bas que vous avez failli ne pas entendre. Son baiser est timide, puis plus du tout.`]},
  nuit:{t:`L’appartement aux étiquettes`,p:[
   `Chez lui, tout est étiqueté : les bocaux, les tiroirs, les interrupteurs. Il en rit lui-même, les oreilles rouges.`,
   `« Je vis seul depuis longtemps, ça se voit. Je voudrais que tu restes cette nuit. Je te le demande franchement, parce que je suis mauvais pour deviner. Si c’est oui, dis oui. Et si à un moment c’est non, tu dis non, et j’arrête. Tout de suite. »`]},
  intime:[
   `Vous dites oui. Il hoche la tête, sérieux, comme s’il prenait une consigne importante, et puis il sourit, et c’est un sourire que personne, au relais, n’a jamais vu.`,
   `Il est lent et précis. Ses doigts, qui dénudent des fibres plus fines qu’un cheveu, trouvent sur vous des endroits que vous ignoriez ; il s’y attarde, attentif à la moindre réponse, et il apprend vite. Il ne parle presque pas, mais il vous regarde, et ce regard dit tout ce qu’il ne sait pas formuler.`,
   `Quand vous le touchez à votre tour, il ferme les yeux et laisse échapper un souffle surpris, presque un rire. Il se laisse faire, se laisse aimer, lui qui s’occupe toujours des autres. Dans le noir, il y a le grain de sa barbe, la chaleur de son dos, sa voix cassée qui dit votre nom une fois, pas plus.`,
   `Après, il garde votre main posée à plat sur sa poitrine, là où ça bat encore vite. « Débit nominal dépassé », dit-il, et vous riez tous les deux, longtemps, dans le lit étroit.`],
  tendre:[
   `Vous dites oui. Il sourit, d’un sourire que personne au relais n’a jamais vu, et éteint une à une les lampes étiquetées. La nuit vous appartient.`,
   `Au matin, il dort sur le côté, votre main gardée contre sa poitrine.`],
  matin:{t:`Astreinte levée`,p:[
   `Son téléphone d’astreinte sonne à six heures. Il le regarde, puis vous regarde, puis décroche et dit : « Dix minutes. » C’est, pour lui, une révolution.`,
   `Il s’habille dans le noir pour ne pas vous réveiller, se rend compte que vous l’êtes, revient s’asseoir au bord du lit.`,
   `« Je ne suis pas quelqu’un de démonstratif. Mais je suis quelqu’un de constant. Tu peux compter là-dessus comme sur un voyant vert. » Il embrasse votre front. « Rendors-toi. J’ai étiqueté le café. »`]},
  refus:`Il encaisse sans bouger. « Compris. » Un temps. « Merci de l’avoir dit simplement. Je préfère un signal clair. » Il rallume un écran. « Rien ne change sur le réseau. Tu restes prioritaire. Reviens quand tu veux. »`,
  retrait:`« D’accord. » Il met un moment à trouver la suite. « Tu as le droit de te déconnecter. C’est même la base. Je ne t’en veux pas. La ligne dédiée reste en place : elle n’était pas conditionnelle. »`,
  limite:`« Tu voulais que je coupe la clinique. » Il secoue la tête. « Je ne peux pas être avec quelqu’un qui me demande ça. C’est la seule chose. Entre nous, comme ça, c’est fini. »`
 },
 adieu:`Samir Estève a remis les codes du relais à la coopérative du quartier et quitté Marseille par le train de nuit. Sur la baie trois, une étiquette : « Je ne coupe pas les soins. Je ne travaille pas sous la menace. Le réseau tient sans moi. »`
},
P07:{
 f:[
  {t:`Palier`,p:[
   `Mina rince son détendeur dans un seau d’eau douce. Elle a le visage marqué par le masque, des épaules de nageuse, une économie de gestes absolue.`,
   `« En plongée on ne remonte pas d’un coup. On fait des paliers. On attend que le corps accepte. » Elle vous regarde. « Je fais pareil avec les gens. Là, c’est le premier palier. Trois minutes. »`,
   `Elle ne dit plus rien. Vous non plus. Les vagues claquent contre la cale des Catalans. C’est étonnamment reposant.`,
   `« Bien, dit-elle au bout d’un moment. Tu sais te taire sans que ce soit une attente. La plupart des gens me demandent si j’ai vu des requins. »`]},
  {t:`La carte`,p:[
   `La carte est étalée sur le capot d’un bateau retourné : courbes de fond, flèches de courant, onze croix rouges.`,
   `« Onze sorties d’eau. Onze laboratoires qui rejettent là où personne ne regarde. Maintenant quelqu’un regarde. »`,
   `Elle passe le doigt sur une croix. « Celui-là rejette chaud. Quand tu passes devant, tu sens l’eau changer sur ton visage. C’est comme une haleine. »`,
   `« Elle n’ira qu’aux secours. Tu l’as compris sans que j’explique. Ça m’a économisé beaucoup d’air. » Dans sa bouche, c’est un très grand compliment.`]},
  {t:`Moins quarante`,p:[
   `Elle parle en regardant l’horizon, les avant-bras sur les genoux.`,
   `« J’ai travaillé pour un de ces labos. Deux ans. Je remontais des échantillons. Un jour il y a eu des « volontaires » : des gens sous bail à qui on avait dit que la plongée épongeait une partie de la dette. On testait un implant de respiration. »`,
   `« À moins quarante, un des gars a paniqué. Son implant ne s’ouvrait pas. Je lui ai donné mon embout et je l’ai remonté en faisant les paliers pour deux. Il a vécu. Le labo a noté : essai non concluant. »`,
   `Elle se tourne enfin vers vous. « Personne ne lui avait demandé. Pas vraiment. Depuis, je cartographie. Je veux que chacun sache où c’est, ce que ça fait, et puisse dire non d’en haut. »`]},
  {t:`Le binôme`,p:[
   `Elle pose devant vous un second équipement, vérifié, étiqueté à votre nom.`,
   `« On ne plonge pas seul. J’ai plongé seule pendant six ans, c’était une erreur que j’appelais de l’indépendance. »`,
   `Elle vous montre les signes : ça va, ça ne va pas, je remonte, reste avec moi. Elle vous les fait refaire jusqu’à ce que vos mains les sachent.`,
   `« Binôme, ça veut dire : je regarde ton air, tu regardes le mien. En bas comme en haut. Si tu me fais le signe ça ne va pas, je lâche tout et je viens. C’est non négociable. »`]},
  {t:`La prise d’eau`,p:[
   `Elle vous emmène au bout de la digue, à l’heure où la mer est d’huile, et vous tend un masque.`,
   `Vous descendez à peine : trois mètres, la main sur la roche. Elle vous montre une anfractuosité où vit un poulpe qu’elle appelle « le locataire ». Il vous observe, change de couleur, se détend.`,
   `En surface, elle retire son masque, et pour la première fois vous la voyez rire franchement. « Je ne l’avais jamais montré à personne. Il met des mois à accepter quelqu’un. »`,
   `« Moi aussi. C’est fait. Tu es dans ma carte, maintenant, et je n’efface rien de ma carte. »`]}
 ],
 r:{
  aveu:{t:`Le signe`,p:[
   `Elle fait, de la main, le signe des plongeurs pour « quelque chose ne va pas », puis elle le corrige en souriant à peine : « quelque chose a changé ».`,
   `« Je n’ai pas beaucoup de mots et je ne veux pas les gaspiller. Quand tu es près de moi, je respire différemment. Plus lentement. Ça ne m’arrive qu’au fond. »`,
   `« Je te désire. Et je tiens à toi, ce qui me fait plus peur. Tu as le droit de dire non. Je ne retirerai rien : ni le binôme, ni la carte. »`]},
  rdv:{t:`La crique de nuit`,p:[
   `Elle vous emmène nager de nuit dans une anse sans lumière. L’eau est noire, tiède, et chaque mouvement allume une traînée de plancton bleu.`,
   `Vous flottez côte à côte, dessinant des feux avec vos mains. Elle ne dit rien pendant longtemps, et ce silence est une confiance.`,
   `Puis elle est tout près, ses doigts sur votre joue. Elle attend. Vous hochez la tête. Son baiser a le goût de la mer, et l’eau s’illumine autour de vous deux.`]},
  nuit:{t:`La cabane des Catalans`,p:[
   `Sa cabane sent le néoprène et le thym. Un matelas, des cartes aux murs, une lampe tempête.`,
   `« Sous l’eau, tout passe par le consentement. On ne touche pas le détendeur de l’autre sans signe. » Elle vous regarde, calme et brûlante. « Je te fais le signe. Je voudrais que tu restes, et te toucher, et que tu me touches. Fais-moi le tien. Ou dis non. Les deux sont bons. »`]},
  intime:[
   `Vous lui faites le signe : ça va. Puis vous le dites, parce qu’elle mérite la voix aussi. Elle ferme les yeux une seconde, comme avant une descente.`,
   `Elle baisse la lampe. Sa peau est fraîche encore de la mer, puis chaude sous vos paumes. Elle a un corps d’apnéiste, long, dense, tranquille, et elle vous laisse le découvrir sans hâte, attentive à votre souffle plus qu’à tout le reste.`,
   `Tout se fait dans une lenteur de grand fond. Elle communique comme en bas : une pression des doigts, un regard, une main qui guide. Quand elle vous demande à mi-voix si ça va, ce n’est pas une formule. Elle retient son souffle, vous aussi, et lorsqu’elle le relâche enfin c’est contre votre bouche, dans un tremblement qui la surprend elle-même.`,
   `Ensuite elle pose l’oreille sur votre poitrine et compte, par habitude. « Soixante-dix, murmure-t-elle. Tu redescends. » Elle remonte la couverture. Dehors la mer respire, et vous respirez avec elle.`],
  tendre:[
   `Vous lui faites le signe : ça va. Puis vous le dites. Elle baisse la lampe tempête jusqu’à la braise, et la cabane garde le reste pour elle.`,
   `Au matin, elle a l’oreille posée sur votre poitrine. Dehors, la mer respire.`],
  matin:{t:`Première lumière`,p:[
   `Elle est assise sur le seuil, un bol entre les mains, et regarde le jour se lever sur l’eau. Elle se pousse pour vous faire une place.`,
   `« Je ne parlerai pas beaucoup de ça. Ce n’est pas de la froideur. Les choses importantes, chez moi, sont au fond. »`,
   `Elle glisse ses doigts entre les vôtres. « Si un jour tu as besoin de remonter, tu me fais le signe. Je ne te retiendrai pas. Mais je ferai les paliers avec toi. »`]},
  refus:`Elle incline la tête, sans surprise ni amertume. « Entendu. » Un souffle. « Merci de l’avoir dit en face. On reste binôme. Ça, c’est sous la ligne de flottaison, ça ne bouge pas. »`,
  retrait:`Elle lit votre visage avant vos mots. « Tu remontes. » Elle hoche la tête. « C’est le signe le plus important, celui-là. On le respecte toujours. » Elle vous serre l’avant-bras. « Je reste ton binôme. »`,
  limite:`« Tu voulais vendre la carte à ceux qui testent de force. » Ses yeux sont deux pierres. « Je ne peux pas te laisser près de moi comme ça. Nous deux, c’est terminé. »`
 },
 adieu:`Mina Sable a vidé la cabane des Catalans. La carte des laboratoires a été déposée, complète, au poste de secours. Sur la porte, à la craie : « Personne ne descend de force. Moi non plus, je ne reste pas de force. »`
},
P08:{
 f:[
  {t:`Le ramendage`,p:[
   `Joël Mistral répare un filet étendu sur ses genoux, l’aiguille de bois dans des doigts épais comme des cordages.`,
   `« Assieds-toi, jeunesse. Enfin, jeunesse… tu as passé l’âge, mais à cinquante-huit ans tout le monde est jeune. » Il vous tend un bout de filet. « Tiens-moi ça tendu. Voilà. Tu sers déjà à quelque chose. »`,
   `Il parle du temps, des fonds, d’un mérou qu’il connaît depuis vingt ans et qu’il ne pêchera jamais. « On ne mange pas ses voisins. »`,
   `« Tu reviendras. Ceux qui tiennent le filet sans soupirer reviennent toujours. »`]},
  {t:`La zone déclarée`,p:[
   `Il a planté lui-même les bouées. Il vous les montre du quai, alignées dans la passe, orange vif.`,
   `« Trente ans que je dis que l’eau est malade. Trente ans qu’on me répond que je suis un vieux qui radote. Maintenant c’est sur une carte, avec un tampon. Je radote officiellement. »`,
   `Il ouvre un panier, en sort deux oursins, vous en tend un avec une cuillère. « Ceux-là viennent d’au-delà du cap. Ils sont propres. Mange. »`,
   `« Tu m’as écouté comme si je savais quelque chose. À mon âge, c’est le plus beau cadeau. »`]},
  {t:`La prime`,p:[
   `Il a posé l’aiguille. Il regarde la mer, les yeux plissés.`,
   `« Quand ma femme était malade, on est venu me voir. Une cuve à vider au large, de nuit. La prime payait six mois de clinique. J’ai dit que j’allais réfléchir. »`,
   `« J’ai réfléchi toute une nuit sur ce banc. Au matin j’ai dit non. Odile est morte en mars. Je ne sais toujours pas si six mois de plus… » Il ne finit pas.`,
   `« Elle m’aurait arraché les yeux si j’avais vidé cette cuve. C’est ce que je me dis. Certains jours, ça suffit. »`]},
  {t:`Le pointu`,p:[
   `Il vous fait monter dans son pointu, bleu et blanc, repeint chaque printemps depuis quarante ans.`,
   `« Elle s’appelle Odile, comme de juste. Personne d’autre n’y monte. » Il lance le vieux moteur, qui tousse puis chante.`,
   `Au large, il coupe tout et vous montre les amers : le clocher dans l’axe de la tour, la roche en dent. « Voilà où sont mes postes. Mon père me les a donnés, je n’ai pas d’enfant. Je te les donne. »`,
   `« Ne les donne qu’à quelqu’un qui ne mangera pas ses voisins. »`]},
  {t:`La bouillabaisse`,p:[
   `Il a cuisiné pour le quai entier, dans une marmite noire, mais il vous a mis la table à part, sur son bateau.`,
   `« La vraie. Pas celle des touristes. Il faut la rascasse, il faut du temps, et il faut quelqu’un en face. Trois ans que je la faisais pour moi seul, ça n’avait pas de goût. »`,
   `Il vous sert, attend votre verdict avec une fausse indifférence, grogne de plaisir quand vous en reprenez.`,
   `« Tu es de ma famille, voilà. C’est moi qui décide, je suis le plus vieux. Quand je ne pourrai plus sortir en mer, tu viendras me dire comment est l’eau. »`]}
 ],
 r:{
  aveu:{t:`Ce que la mer rend`,p:[
   `Il tourne sa casquette entre ses mains. Vous ne l’avez jamais vu intimidé.`,
   `« Je suis un vieil homme et je vais dire une chose de jeune homme. Je croyais que tout ça était parti avec Odile. Ce n’est pas parti. Ça dormait au fond, et tu l’as remonté sans le faire exprès. »`,
   `« Tu me plais, voilà. Je ne suis ni beau ni riche, j’ai trente ans de sel dans les articulations. Si c’est non, on n’en parle plus et tu tiens toujours le filet. Je ne suis pas un homme à faire la tête. »`]},
  rdv:{t:`La pêche au lamparo`,p:[
   `Il vous emmène en mer de nuit, la lampe à la proue. Les poissons montent dans la lumière comme des pièces d’argent.`,
   `Il ne pêche presque rien ; il regarde, il vous montre. Il parle d’Odile avec douceur, et il vous dit qu’elle vous aurait trouvé de la tenue.`,
   `« Je peux t’embrasser ? Ça fait longtemps, je ne garantis rien. » Il garantit mal : c’est un baiser lent, chaud, d’une tendresse qui serre le cœur.`]},
  nuit:{t:`Le cabanon`,p:[
   `Son cabanon a une seule pièce, un poêle, un lit haut sous une fenêtre qui donne sur la passe.`,
   `« Écoute. Je ne suis plus de la première marée. Je ne te demande rien que tu ne veuilles donner. Mais si tu veux rester, moi, je le veux, et je le dis sans honte. Réponds-moi franchement, comme on répond à la météo. »`]},
  intime:[
   `Vous répondez franchement. Il rit, soulagé, ému, et ses yeux brillent un peu trop dans la lumière du poêle.`,
   `Il a pour vous des gestes qu’il croyait avoir rangés pour toujours. Ses grandes mains calleuses sont d’une douceur invraisemblable ; elles vont lentement, comme on remonte une ligne sans la casser. Il n’a honte ni de son âge ni de son corps de travail, lourd et chaud, et il s’émerveille du vôtre à voix basse, en provençal, sans traduire.`,
   `Rien ne presse. La nuit est longue et il la connaît toute. Il sait attendre le bon moment comme on attend la renverse, et quand elle vient, c’est une vague profonde, sans violence, qui vous soulève l’un et l’autre et vous repose.`,
   `Après, il vous tient contre lui, la couverture remontée jusqu’au menton, et regarde le plafond. « Elle ne m’en voudrait pas, dit-il. Je le sais. Elle détestait qu’on gâche. » Il s’endort d’un coup, comme les marins, sa main sur votre épaule.`],
  tendre:[
   `Vous répondez franchement. Il rit, soulagé, les yeux brillants, et remet une bûche dans le poêle. Ce que la nuit devient ensuite reste entre le cabanon et la passe.`,
   `Au matin, il dort contre vous, la couverture remontée jusqu’au menton, sa main sur votre épaule.`],
  matin:{t:`La sortie de six heures`,p:[
   `Il est debout avant le jour, comme toute sa vie, et vous a laissé du café chaud sur le poêle.`,
   `« Le quai va jaser. Laisse jaser. À mon âge on n’a plus de réputation, on a des habitudes. »`,
   `Il enfile son ciré, revient vous embrasser, un genou sur le lit. « Je ne te demande pas de rester toujours. Je te demande de revenir souvent. La mer m’a appris la différence. »`]},
  refus:`« Bon. » Il remet sa casquette. « Tu as bien fait de le dire droit. » Il n’y a pas d’ombre dans sa voix, seulement un peu de fatigue. « Ça ne change rien à la bouillabaisse du dimanche. Tu viens. »`,
  retrait:`Il hoche la tête longuement. « La mer reprend ce qu’elle donne, et elle a le droit. Toi aussi. » Il vous tape l’épaule. « Tu restes de la famille. Ça, c’est moi qui décide. »`,
  limite:`« Tu voulais que je ferme les yeux sur la cuve. » Il se détourne. « J’ai dit non pour Odile. Je ne dirai pas oui pour toi. C’est fini, nous deux. »`
 },
 adieu:`Joël Mistral a sorti l’Odile une dernière fois et ne l’a pas ramenée au quai des pêcheurs. On le dit à Sète, chez un cousin. Ses bouées sont toujours dans la passe. Il a laissé dire : « J’ai passé l’âge qu’on me fasse peur, et l’âge qu’on me salisse. »`
},
P09:{
 f:[
  {t:`La loge`,p:[
   `Éva Sormiou se démaquille devant une glace bordée d’ampoules. La moitié de son visage est encore celui de la scène ; l’autre moitié est fatiguée et très belle.`,
   `« Ne dis rien sur le spectacle. Tout le monde me parle du spectacle. Dis-moi ce que tu as mangé à midi. »`,
   `Vous le lui dites. Elle éclate de rire. « Merveilleux. Une information qui ne me concerne pas. Tu n’imagines pas le luxe. »`,
   `Elle essuie le reste du fard. « Voilà. Ça, c’est moi. Personne n’a de licence sur cette tête-là, à cette heure-ci. Tu peux revenir la voir. »`]},
  {t:`Les affiches arrachées`,p:[
   `Elle a gardé un lambeau d’affiche, roulé, noué d’un ruban. Son propre visage, retouché, vendant une crème.`,
   `« Je n’avais jamais posé pour ça. Jamais signé. Ils avaient pris mon visage sur scène et ils l’avaient fait sourire. Je ne souris pas comme ça. Personne ne sourit comme ça. »`,
   `Elle déroule le lambeau, le regarde, le déchire en deux, calmement. « C’est la première fois que je peux le faire sans que ce soit de la dégradation de bien d’autrui. »`,
   `« Tu m’as rendu ma figure. Je te dois un fauteuil d’orchestre à vie et la vérité quand tu me la demandes. »`]},
  {t:`La copie`,p:[
   `Elle est assise par terre, dos au miroir, pour ne pas se voir.`,
   `« À vingt-cinq ans, j’ai vendu une copie. Un an de loyer. Je me disais : c’est une image, ce n’est pas moi. »`,
   `« Un soir, dans un bar de la Corniche, je me suis vue. Sur un synth de compagnie. Mon visage, ma façon de pencher la tête. Elle disait des choses que je n’aurais jamais dites, à un homme que je n’aurais jamais regardé. Et elle avait l’air d’accord. »`,
   `« Je suis sortie vomir. Depuis, plus une copie. Ni de moi, ni d’aucune fille des loges, tant que je peux l’empêcher. On peut me regarder. On ne peut pas me dupliquer. »`]},
  {t:`Le rôle`,p:[
   `Elle vous tend un texte annoté dans tous les sens.`,
   `« Je monte quelque chose à moi. Pas pour Velours, pas pour un sponsor. Un monologue. J’ai besoin de quelqu’un qui me regarde répéter et qui me dise quand je triche. »`,
   `Elle joue, dans la loge, à un mètre de vous. C’est nu, sans effet. À la fin elle vous fixe, anxieuse. Vous dites où elle a triché. Elle note, sans se défendre.`,
   `« Personne n’ose. Ils disent tous que c’est magnifique. Toi, tu oses. Reste dans ma vie, s’il te plaît, à cette place exacte. »`]},
  {t:`La première`,p:[
   `Après la première, la loge est pleine de fleurs, et elle a mis tout le monde dehors.`,
   `« Je cherchais ton regard à la troisième réplique. Tu étais là. Après, je n’ai plus eu peur. »`,
   `Elle détache de son costume une petite broche de strass, sans valeur, et l’épingle sur vous. « Je la porte depuis ma première scène, à dix-sept ans. C’est du verre. C’est ce que j’ai de plus vrai. »`,
   `« Je joue pour des salles entières et je n’ai confiance qu’en trois personnes. Tu es la troisième. Les deux autres sont mortes, donc tu es prioritaire. »`]}
 ],
 r:{
  aveu:{t:`Sans public`,p:[
   `Elle a éteint les ampoules du miroir. Il ne reste que la veilleuse.`,
   `« On me désire toute la journée, c’est mon métier, et je sais exactement ce que ça vaut. Ce que je ressens pour toi ne ressemble pas à ça. Tu me regardes quand je n’ai pas de visage à vendre. »`,
   `« Alors je te le dis sans texte : j’ai envie de toi, et j’ai envie que ce soit toi. Tu peux refuser. Je ne jouerai pas la femme blessée, je te le promets ; je déteste ce rôle. Tu garderas ton fauteuil. »`]},
  rdv:{t:`La scène vide`,p:[
   `Elle vous emmène sur le plateau, après la fermeture. Une seule lampe, la servante, brûle au milieu de la scène.`,
   `« On ne l’éteint jamais. C’est pour les fantômes. » Elle vous fait danser, sans musique, en comptant tout bas, et rit de vos pieds avec une tendresse sans moquerie.`,
   `Puis elle s’arrête, vos mains dans les siennes. « Je voudrais t’embrasser, et ce ne sera pas du théâtre. D’accord ? » Ce n’en est pas. C’est un baiser sans technique, presque maladroit, le premier vrai depuis des années, dit-elle ensuite.`]},
  nuit:{t:`L’appartement sans miroir`,p:[
   `Chez elle, il n’y a aucun miroir. Des tissus, des livres, un grand lit bas sous une verrière.`,
   `« Ici, personne ne me regarde, et je ne me regarde pas. Tu es la première personne que j’y fais entrer. » Elle prend une inspiration. « Je veux passer la nuit avec toi. Je veux que tu me voies, moi, pas l’image. Est-ce que tu le veux aussi ? Dis-le avec tes mots, pas les miens. »`]},
  intime:[
   `Vous le dites avec vos mots, qui sont simples. Elle les écoute comme une réplique qu’elle attendait depuis longtemps, et ses yeux s’emplissent.`,
   `Elle se déshabille sans mise en scène, et c’est cela qui est bouleversant : pas une pose, pas un angle. Elle vous laisse regarder la femme réelle, la fatigue au creux des reins, le grain de beauté qu’on gomme sur les affiches. « Celui-là, personne ne l’a », dit-elle, et vous y posez les lèvres.`,
   `Elle, qui sait tout feindre, ne feint rien. Elle demande, elle guide, elle se trompe et rit, elle dit non à une chose et oui à une autre avec la même liberté. Sous la verrière, la lumière de la ville glisse sur vos deux corps, et quand le plaisir la prend elle ne ferme pas les yeux : elle veut que vous voyiez, et elle veut vous voir.`,
   `Elle reste ensuite la tête sur votre ventre, à dessiner du doigt sur votre peau. « Aucune copie ne saura jamais faire ça, murmure-t-elle. Avoir peur, et rester quand même. »`],
  tendre:[
   `Vous le dites avec vos mots, qui sont simples. Elle tire le rideau de la verrière. Il n’y a là ni public ni image : rien que vous deux, et la nuit ne se raconte pas.`,
   `Au matin, elle dort la tête sur votre ventre, sans fard, sans pose.`],
  matin:{t:`Sans fard`,p:[
   `Elle prépare du thé, les cheveux en désordre, dans une chemise trop grande. Elle surprend votre regard et, pour une fois, ne rectifie rien.`,
   `« Les loges vont parler. Elles parlent de tout. Je dirai que c’est vrai et qu’il n’y a rien à ajouter. »`,
   `Elle s’assoit en tailleur en face de vous. « Je ne t’appartiendrai pas, et tu ne m’appartiendras pas ; j’ai trop payé pour savoir ce que ça coûte, d’appartenir. Mais je te choisis. Chaque matin où je te choisirai, je te le dirai. »`]},
  refus:`Elle baisse les yeux une seconde, puis les relève, nette. « Merci de ne pas avoir joué. » Elle sourit, pour de vrai. « Pas de scène, je te l’avais promis. Ton fauteuil t’attend demain, et moi aussi, comme avant. »`,
  retrait:`Elle ferme les yeux, respire, comme avant d’entrer en scène. « Tu reprends ton oui. Tu as raison de le dire plutôt que de faire semblant ; je sais trop ce que c’est, faire semblant. » Elle prend votre main. « Reste mon regard dans la salle. »`,
  limite:`« Tu voulais que je revende mon visage. » Elle se lève. « Tu es comme eux, alors. Je ne laisse pas entrer chez moi quelqu’un qui me voit comme un stock. Pour nous deux, rideau. »`
 },
 adieu:`Éva Sormiou a résilié sa loge aux Docks de Velours et retiré son nom de l’affiche. Elle joue désormais à Barcelone, dit-on, sous un autre nom. Sur le miroir, au rouge à lèvres : « On ne me copie pas. On ne me menace pas non plus. »`
},
P10:{
 f:[
  {t:`La garde de nuit`,p:[
   `Karim Veyre range des compresses dans un casier de consigne de la gare, converti en armoire à pharmacie. Il a les yeux cernés de quelqu’un qui compte ses heures de sommeil en minutes.`,
   `« Tu ne saignes pas ? Laisse-moi vérifier quand même. Non ? Bon. Alors assieds-toi, c’est rare, quelqu’un qui vient ici sans saigner. »`,
   `Il vous sert un thé à la menthe dans un bécher propre. « Je demande toujours avant de toucher. Les gens s’étonnent. Ils ont tellement l’habitude qu’on se serve. »`,
   `« Reste un peu. Ça me repose, quelqu’un dont je n’ai pas à prendre la tension. »`]},
  {t:`La trousse`,p:[
   `Au refuge, la trousse est ouverte sur une table, et une file de gens attend, chacun avec son numéro écrit dans la main.`,
   `« Antibiotiques, sutures, deux régulateurs d’implant. De quoi tenir un mois si personne ne fait de bêtise. Les gens font toujours des bêtises, c’est même à ça qu’on reconnaît qu’ils sont vivants. »`,
   `Il examine un vieil homme, lui explique chaque geste, attend son accord, recommence à expliquer parce que l’homme est sourd.`,
   `Il se tourne vers vous, les mains gantées. « Je n’ai pas de licence et j’ai une trousse pleine. Grâce à toi. Il y a des jours où c’est une bonne définition de la médecine. »`]},
  {t:`La patiente du 4`,p:[
   `Il retire ses gants, les jette, s’assoit lourdement.`,
   `« J’étais interne à la clinique certifiée de la Corniche. Une patiente refusait un implant de régulation. Elle était sous bail ; son employeur l’exigeait. Le chef de service a dit : sédation, on pose, elle remerciera. »`,
   `« C’est moi qui tenais la seringue. Je l’ai posée sur le plateau et je suis sorti. Un autre l’a fait. Elle n’a jamais remercié personne. Elle a cessé de parler. »`,
   `Il regarde ses mains. « J’ai perdu ma licence pour avoir quitté un bloc. Je ne la regrette pas. Ce que je regrette, c’est de n’avoir fait que sortir. Depuis, je reste, et je dis non à voix haute. »`]},
  {t:`Le dossier`,p:[
   `Il ouvre un cahier d’écolier où tout est écrit à la main, d’une écriture de médecin presque lisible.`,
   `« Ton dossier. Groupe sanguin, implants, ce que tu supportes, ce que tu ne supportes pas. Et là, ce que tu refuses. Je veux que tu remplisses cette page toi-même. »`,
   `Vous écrivez. Il lit, hoche la tête, signe en dessous. « Si un jour tu arrives ici sans connaissance, c’est cette page qui parlera pour toi. Je la suivrai à la lettre, même si ça me coûte. »`,
   `« Je fais ça pour très peu de gens. Ceux à qui je tiens assez pour avoir peur de mal faire. »`]},
  {t:`La garde partagée`,p:[
   `Quatre heures du matin. Le hall de la gare est vide, les néons grésillent. Il vous a demandé de rester, et vous avez tenu la lampe pendant qu’il recousait une gamine tombée d’un toit.`,
   `Elle dort maintenant. Il s’adosse au mur à côté de vous, épuisé, heureux.`,
   `« Tu n’as pas tourné de l’œil. Tu lui as parlé pendant que je piquais. Tu ne sais pas ce que ça change, une voix calme. »`,
   `Il laisse sa tête aller contre le mur. « Je porte ça seul depuis six ans. Cette nuit, je ne l’ai pas porté seul. Je te fais confiance comme à mes propres mains, et je ne dis pas ça à la légère : ce sont mes outils de travail. »`]}
 ],
 r:{
  aveu:{t:`Hors consultation`,p:[
   `Il a retiré sa blouse, ce qui le rend soudain plus jeune et moins protégé.`,
   `« Je dois te dire quelque chose, et je le dis hors consultation, parce que je ne veux aucune ambiguïté : je ne suis pas ton médecin en ce moment. Je suis un homme de trente-neuf ans qui pense à toi beaucoup trop pour que ce soit clinique. »`,
   `« J’ai envie de toi, et j’ai de la tendresse pour toi, et les deux ensemble me rendent maladroit. Tu ne me dois rien pour les soins, jamais. Si c’est non, je te soignerai exactement pareil. C’est une promesse, et je tiens mes promesses. »`]},
  rdv:{t:`Le toit de Saint-Charles`,p:[
   `Il connaît un escalier de service qui mène sur la verrière de la gare. D’en haut, on voit toute la ville jusqu’à la mer.`,
   `Il a apporté des dattes et du thé. Il parle de son père, infirmier à Oran, de ce qu’il lisait avant de ne plus avoir le temps de lire. Il rit plus que vous ne l’auriez cru.`,
   `Puis il se tait, cherche vos yeux. « Est-ce que tu veux bien que je t’embrasse ? » Il attend le oui. Il pose une main sur votre joue comme s’il prenait soin de quelque chose, et son baiser est grave et doux.`]},
  nuit:{t:`La chambre de garde`,p:[
   `Il habite une ancienne chambre de garde, au-dessus des voies : un lit, une étagère de livres, une lucarne. On entend passer les trains de nuit.`,
   `« Toute ma vie tient dans une question : est-ce que tu es d’accord ? Je te la pose, et pas par habitude. Je voudrais que tu restes cette nuit. Je voudrais te toucher, pas pour soigner. Si tu dis oui, tu peux dire stop n’importe quand, et je m’arrêterai sans te demander pourquoi. »`]},
  intime:[
   `Vous dites oui. Il laisse échapper un souffle, sourit, et vous attire à lui avec une lenteur qui est déjà une caresse.`,
   `Ses mains connaissent les corps mieux que personne, mais ce soir elles ne cherchent ni pouls ni blessure. Elles découvrent, s’émerveillent, tremblent un peu. Il demande : « Ici ? Comme ça ? » et ce n’est plus de la prudence, c’est une façon d’aimer. Chaque oui que vous lui donnez, il le reçoit comme un cadeau.`,
   `Vous le déshabillez à votre tour ; il se laisse regarder, lui qui regarde toujours les autres. Il a le corps d’un homme qui s’oublie, et il le retrouve sous vos mains. Dans la pénombre, entre deux trains, vous vous accordez peu à peu, souffle contre souffle, jusqu’à ce que la douceur devienne autre chose, d’ample et d’irrésistible, qu’il accueille en murmurant votre nom.`,
   `Après, il garde deux doigts à votre poignet, par réflexe, puis s’en aperçoit et en rit. « Quatre-vingt-dix. Parfaitement normal dans ces circonstances. » Il embrasse l’endroit où bat le sang. Il dort, enfin, d’un sommeil profond, pour la première fois depuis des mois.`],
  tendre:[
   `Vous dites oui. Il sourit, éteint la lampe de chevet, et un train de nuit passe sous la lucarne. Ce qui suit se passe de dossier.`,
   `Au matin, il dort profondément, pour la première fois depuis des mois, deux doigts posés sur votre poignet.`],
  matin:{t:`La relève`,p:[
   `Le réveil sonne à six heures. Il l’éteint, s’étire, vous regarde avec une sorte d’incrédulité paisible.`,
   `« J’ai dormi. Cinq heures. Je devrais te prescrire. » Il se redresse, sérieux. « Je ne veux pas que tu croies que je mélange. Le médecin et l’homme sont deux, et c’est l’homme qui est là. »`,
   `Il noue ses lacets, revient vers vous. « Je ne te retiendrai jamais. Mais je serai content, chaque fois, que tu sois d’accord pour rester. Redemande-moi souvent. Je te redemanderai aussi. »`]},
  refus:`Il hoche la tête, simplement. « Merci de me l’avoir dit. » Il n’y a aucune raideur dans sa voix. « Un non, c’est sacré, tu sais ce que j’en pense. Rien ne change : ma porte, mes soins, mon amitié. Reviens quand tu veux. »`,
  retrait:`« Tu dis stop. » Il lève les mains, doucement, comme il le ferait au bloc. « Alors c’est stop. Tu n’as rien à justifier. » Un silence. « Je reste ton médecin si tu veux. Et quelqu’un sur qui compter, de toute façon. »`,
  limite:`« Tu voulais que je soigne quelqu’un de force. » Il recule d’un pas. « Je ne peux pas aimer quelqu’un qui pense qu’un oui s’arrache. Tout ce qui était entre nous deux s’arrête là. »`
 },
 adieu:`Karim Veyre a confié sa trousse au Refuge des Noms et pris un train pour Lyon, où une clinique libre l’attendait. Dans le casier de consigne, une ordonnance barrée : « Je ne soigne pas sous la contrainte. Je ne vis pas non plus sous la menace. »`
},
P11:{
 f:[
  {t:`Le banc du parvis`,p:[
   `Agnès Fanal est assise sur le muret du parvis, le visage tourné vers le vent, les yeux fermés. Elle les ouvre avant que vous ayez parlé.`,
   `« Tu marches comme quelqu’un qui cherche. Assieds-toi, ça se cherche mieux assis. J’ai soixante-deux ans et c’est à peu près tout ce que j’ai appris. »`,
   `Elle partage une orange, quartier par quartier. « Le mistral porte des voix. Les jeunes du Chœur disent que c’est le réseau. Moi je dis que c’est le vent, et que le réseau l’a seulement appris. »`,
   `« Rien ne t’oblige à y croire. Reviens écouter. On n’a jamais fait de mal à personne en écoutant. »`]},
  {t:`La voix seule`,p:[
   `Elle tient contre son oreille un petit lecteur à piles, usé, et elle pleure sans bruit, en souriant.`,
   `« Écoute. » C’est une voix d’homme, jeune, qui chante une berceuse en se trompant de couplet et qui rit. « Mon frère Paul. Il avait vingt-six ans. Trente et un ans que je ne l’avais pas entendu rire. »`,
   `Elle éteint, range l’appareil dans sa poche de poitrine, la main à plat dessus.`,
   `« On me proposait de le reconstituer, de le mêler à d’autres pour combler les trous. J’aurais eu une voix. Pas la sienne. Grâce à toi j’ai les trous et j’ai Paul. Je préfère mille fois. »`]},
  {t:`La fusion`,p:[
   `Le vent est tombé. Elle parle plus bas.`,
   `« Paul est entré au Chœur à vingt-cinq ans. Il disait qu’il allait chanter avec le monde entier. Les premiers temps, c’était vrai, je crois. »`,
   `« Puis il y a eu une cérémonie. Une fusion des voix : on ne distingue plus qui chante. On m’a dit qu’il avait consenti. J’ai vu l’enregistrement. Il disait oui, les yeux ailleurs, comme un homme qui a déjà été convaincu par trop de gens. »`,
   `« Je suis restée au Chœur pour ça. De l’intérieur. Je ne crie pas, je ne casse rien. Je me tiens devant chaque nouveau et je lui demande : est-ce toi qui veux ? Certains me détestent. Tant pis. »`]},
  {t:`La montée`,p:[
   `Elle vous fait monter avec elle par l’escalier des pèlerins, lentement, en s’arrêtant à chaque palier pour vous montrer une plaque, un ex-voto, une fissure qu’elle aime.`,
   `En haut, elle reprend son souffle, une main sur votre bras. « Je monte ici chaque matin depuis trente ans. Toujours seule. C’est la première fois que je trouve la montée courte. »`,
   `« Je voudrais te demander une chose. Le jour où je ne pourrai plus monter, viens me dire le vent qu’il fait. Rien d’autre. Force, direction. Ça me suffira. »`,
   `Vous promettez. Elle vous bénit du pouce sur le front, sans dieu précis, par pure amitié.`]},
  {t:`Le chant`,p:[
   `Au crépuscule, sur le parvis vide, elle chante. Sa voix est vieille, juste, sans un tremblement.`,
   `C’est la berceuse de Paul, avec le bon couplet. Elle vous regarde et, d’un signe, vous invite à reprendre. Vous chantez mal. Elle rayonne.`,
   `« Voilà ce que devrait être un chœur. Deux voix qu’on distingue. Jamais une seule qui a mangé les autres. »`,
   `Elle noue à votre poignet un cordon de laine bleue. « Les pèlerins se le donnent quand ils ont fait un bout de chemin ensemble. Je ne l’ai donné que deux fois dans ma vie. Tu fais partie de mes voix, maintenant. »`]}
 ],
 r:{
  aveu:{t:`À mon âge`,p:[
   `Elle a pris vos deux mains dans les siennes, sèches et chaudes.`,
   `« À mon âge, on croit que certaines portes sont murées. Et voilà qu’il y a du vent sous celle-là. Je me suis moquée de moi une semaine entière. Puis j’ai cessé de me moquer. »`,
   `« Tu me troubles. Pas comme une vieille amie : comme une femme. Je te le dis parce que je déteste les choses à moitié dites. Tu peux me répondre non sans crainte ; j’ai survécu à pire, et le cordon reste à ton poignet. »`]},
  rdv:{t:`Le jardin de la colline`,p:[
   `Elle vous emmène dans un jardin clos derrière la basilique, dont elle a la clé. Des amandiers, un banc de pierre, la mer au loin.`,
   `Elle a apporté du vin de noix et des navettes. Elle raconte sa jeunesse, ses amours, sans regret ni vantardise ; elle rit de la jeune fille qu’elle était.`,
   `« Je peux ? » demande-t-elle, la main levée vers votre visage. Vous dites oui. Son baiser est lent, savant, plein d’une joie tranquille. « Tiens, dit-elle ensuite. Ça, je ne l’avais pas oublié. »`]},
  nuit:{t:`La cellule de la montée`,p:[
   `Elle habite une ancienne cellule de gardien, blanchie à la chaux : un lit, un bouquet de thym, une fenêtre sur toute la rade.`,
   `« Je n’ai plus le corps de mes trente ans, et je ne m’en excuserai pas. J’ai celui d’une femme qui a vécu. Je voudrais que tu restes cette nuit, si tu le désires vraiment. Je te demande de me le dire sans ménagement : la gentillesse serait une insulte. »`]},
  intime:[
   `Vous le lui dites sans ménagement, parce que c’est vrai. Elle rit, un rire de gorge, ravi, et vous ouvre les bras.`,
   `Elle n’a aucune fausse pudeur. Elle se dévêt à la lueur de la bougie, simplement, et vous regarde la regarder. Sa peau est douce, fine comme du papier de soie, et chaude ; il y a dans tout son corps une liberté que la jeunesse ignore. Elle sait ce qu’elle aime et le dit, elle veut savoir ce que vous aimez et prend le temps de l’apprendre.`,
   `C’est une nuit lente, pleine de murmures et de rires étouffés. Elle vous tient le visage entre ses mains et ne vous quitte pas des yeux. Quand le plaisir vient, il la traverse comme le vent traverse les pins, longuement, et elle le laisse faire sans rien retenir, votre nom sur les lèvres.`,
   `Elle se blottit ensuite contre vous, légère. Par la fenêtre, le mistral se lève. « Écoute, dit-elle. Deux voix. On les distingue encore. C’est tout ce que j’ai jamais demandé. »`],
  tendre:[
   `Vous le lui dites sans ménagement, parce que c’est vrai. Elle rit, ravie, et mouche la bougie entre deux doigts. La cellule blanche garde votre nuit.`,
   `Au matin elle est blottie contre vous, légère, et le mistral se lève sur la rade.`],
  matin:{t:`Matines`,p:[
   `Elle est déjà à la fenêtre, enveloppée dans un châle, et regarde le jour. Elle se retourne en vous entendant bouger, et son sourire est celui d’une jeune fille.`,
   `« Je ne monterai pas ce matin. Trente ans sans manquer un jour. Le vent comprendra. »`,
   `Elle revient s’asseoir près de vous. « Je ne te demande aucune durée. À mon âge on sait que chaque matin est entier. Celui-ci l’est. S’il y en a d’autres, je les prendrai un par un, avec gratitude. »`]},
  refus:`Elle sourit, sans une ombre. « Voilà qui est dit proprement. Merci. » Elle vous tapote la main. « Ne prends pas cet air désolé, je ne suis pas en sucre. Demain je serai sur le parvis, et toi aussi, j’espère. Rien n’est perdu de ce qui était. »`,
  retrait:`Elle hoche la tête, lentement. « Tu reprends ta voix. C’est bien. C’est exactement ce que je demande à tous depuis trente ans : que personne ne reste par politesse. » Elle vous embrasse le front. « Garde le cordon. »`,
  limite:`« Tu voulais mêler sa voix à une autre. » Elle retire ses mains des vôtres. « Tu n’as donc rien entendu de ce que je suis. Je ne partagerai plus mes nuits avec toi. »`
 },
 adieu:`Agnès Fanal est descendue de la colline avec un sac et le lecteur à piles. Elle marche vers Compostelle, a-t-elle dit au gardien. Sur le muret du parvis, un cordon de laine bleue dénoué, et un mot : « Je ne chante pas avec qui force les voix. »`
},
P12:{
 f:[
  {t:`Cinq minutes d’avance`,p:[
   `Noé Arenc cale son vélo-cargo contre un mur et s’écroule sur le trottoir à côté, hors d’haleine, ravi.`,
   `« Cinq minutes d’avance sur la tournée. Cinq ! C’est comme des vacances. Tu veux une clémentine ? J’en ai trois, un client me paie en clémentines, c’est légal, je crois. »`,
   `Il parle vite, de tout, des raccourcis, des chiens, d’un escalier qu’il descend à vélo. Sous le flot, il vous observe, attentif.`,
   `« Tu ne regardes pas ta montre quand je parle. Tout le monde regarde sa montre. Reviens, je te montrerai l’escalier. »`]},
  {t:`L’échéance`,p:[
   `Il vous montre un reçu froissé, tamponné, qu’il a mis sous plastique.`,
   `« Payée. À l’heure. Sans transporter un seul colis bizarre. Tu sais depuis combien de temps je n’avais pas payé une échéance sans avoir honte de quelque chose ? Jamais. Depuis jamais. »`,
   `Il rit, puis il a les yeux qui brillent et il regarde ailleurs. « Il en reste quarante et une. Je sais. Mais c’est quarante et une, plus quarante-deux. »`,
   `« Je t’offre un café. Un vrai, assis, avec une soucoupe. Je n’ai jamais offert un café à personne. Laisse-moi faire, c’est important. »`]},
  {t:`Le colis qui pleurait`,p:[
   `Il est assis sur son vélo à l’arrêt, les mains serrées sur le guidon.`,
   `« Au début je prenais tout. Je ne demandais pas. Un soir on m’a donné une boîte isotherme, lourde, pour la Corniche. Prime triple. »`,
   `« À un feu rouge, j’ai entendu quelque chose. Pas un bruit : une espèce de voix, dans le casque, en boucle. Elle demandait où elle était. C’était une conscience stockée. Quelqu’un. Dans ma caisse, entre les pizzas. »`,
   `« Je l’ai portée à Station Zéro au lieu de la Corniche. Ça m’a coûté la prime, un doigt cassé, et six mois de dette en plus. » Il lève la main gauche, l’annulaire de travers. « Je recommencerais. Je n’ai pas grand-chose à moi. J’ai ça. »`]},
  {t:`Le double de l’antivol`,p:[
   `Il vous tend une clé minuscule au bout d’une ficelle.`,
   `« Le double de l’antivol. Ce vélo, c’est mon travail, ma maison et mon seul ami, enfin, c’était. Si un jour il faut filer vite et que je ne suis pas là, tu le prends. »`,
   `Il se gratte la nuque. « Et je voulais te demander. Quand j’aurai fini de payer, j’aurai peur. Je ne sais pas qui je suis sans la dette. Tu voudras bien être là ce jour-là ? Juste être là. »`,
   `Vous dites oui. Il souffle, comme après une côte. « Bon. Alors j’ai moins peur de la fin que de la suite, c’est un progrès. »`]},
  {t:`La tournée à deux`,p:[
   `Il vous a fait une place sur la caisse avant, un casque trop petit sur votre tête, et il dévale la Canebière en criant les noms des rues.`,
   `Il vous présente à tout le monde : la boulangère, le vieux du troisième, le chien Brutus. « C’est la personne dont je vous ai parlé. Oui, celle-là. »`,
   `À la dernière livraison, il s’assoit sur une marche, en nage. « Je voulais que tu voies ma ville. Les gens croient que je livre des colis. Je livre des nouvelles, je vérifie que les vieux sont debout. »`,
   `« Tu fais partie de ma tournée, maintenant. Ça veut dire que je passe voir si tu es debout. Tous les jours. C’est comme ça, on ne se désabonne pas. »`]}
 ],
 r:{
  aveu:{t:`Hors tournée`,p:[
   `Il a mis une chemise. Elle est mal repassée et il le sait.`,
   `« Je vais le dire d’un coup sinon je ne le dirai pas. Je pense à toi tout le temps. Dans les côtes, aux feux rouges. J’ai raté une rue hier. Moi. Une rue. »`,
   `« Tu me plais énormément et j’ai vingt-huit ans et une dette et rien à offrir à part moi. C’est peut-être pas assez, je comprendrais. Si tu dis non, je passe quand même demain voir si tu es debout. Ça, c’est pas négociable. »`]},
  rdv:{t:`L’escalier`,p:[
   `Il vous emmène enfin à son escalier : cent douze marches entre deux rues, qu’il descend à vélo. Ce soir, il les monte à pied, à côté de vous.`,
   `En haut, il y a un muret et toute la rade. Il a apporté des panisses dans du papier gras, encore chaudes.`,
   `Il s’essuie les doigts sur son pantalon, nerveux. « Est-ce que… je peux t’embrasser ? Tu peux dire non, hein. » Vous dites oui. Il embrasse comme il roule : d’abord trop vite, puis, quand il comprend que vous ne partez pas, avec une douceur étonnée.`]},
  nuit:{t:`La chambre du sixième`,p:[
   `Il habite une chambre de bonne, sixième sans ascenseur : un matelas, une plante qu’il arrose religieusement, le vélo suspendu au mur.`,
   `« C’est petit. C’est tout ce que j’ai. » Il inspire. « Je voudrais que tu restes. J’ai très envie de toi et j’ai aussi le trac, autant le dire. Si tu veux bien, dis-moi oui. Et si tu veux ralentir ou arrêter, tu le dis et on arrête, je te jure, je ne ferai pas la gueule. »`]},
  intime:[
   `Vous dites oui, et que le trac vous va très bien. Il rit, immensément soulagé, et se cogne dans le vélo en reculant vers le lit.`,
   `Il a un corps de coursier, sec et nerveux, des mollets d’acier, et une timidité soudaine qui disparaît dès que vous le touchez. Il est généreux, empressé, il veut tout bien faire ; vous lui apprenez qu’il n’y a rien à réussir, et il se détend d’un coup, comme on lâche les freins.`,
   `Alors il prend son temps, lui qui n’en a jamais. Il vous regarde avec une espèce d’éblouissement, chuchote des questions, des « c’est bien ? », écoute, recommence. Sa peau sent le savon et la ville. Quand la vague vous emporte, il s’accroche à vous, le souffle court, en riant presque, incrédule.`,
   `Vous restez serrés sur le matelas trop étroit. Par le vasistas, on voit trois étoiles. « Je ne dois rien à personne, là, tout de suite, dit-il. C’est la première fois de ma vie. » Il s’endort le nez dans votre cou.`],
  tendre:[
   `Vous dites oui, et que le trac vous va très bien. Il rit, se cogne dans le vélo, et éteint l’ampoule nue. Le sixième étage garde votre nuit pour lui.`,
   `Au matin, vous êtes serrés sur le matelas trop étroit, et il dort le nez dans votre cou.`],
  matin:{t:`Avant la tournée`,p:[
   `Il est debout à cinq heures, comme toujours, et essaie de s’habiller sans bruit. Il fait tomber une pompe à vélo.`,
   `« Pardon, pardon. Rendors-toi. » Il revient s’agenouiller près du matelas. « Il y a du pain. Et la plante, si tu pars après moi, tu peux lui dire bonjour, elle aime bien. »`,
   `Il vous embrasse, rayonnant. « Je repasse à midi. Voir si tu es debout. Enfin, maintenant, voir si tu es là. C’est mieux. C’est tellement mieux. »`]},
  refus:`« Ah. Ouais. D’accord. » Il rit, un peu trop fort, puis se calme. « Non mais vraiment, d’accord. Merci de l’avoir dit gentiment. » Il remonte en selle. « Je passe demain. Tu fais partie de la tournée, je t’ai dit, on ne se désabonne pas. »`,
  retrait:`Il avale sa salive. « OK. Tu veux arrêter. » Il hoche la tête plusieurs fois. « J’avais dit que je ferais pas la gueule, je la fais pas. T’as le droit. » Un petit sourire. « Je passe quand même voir si t’es debout. »`,
  limite:`« Tu voulais que je transporte quelqu’un en boîte. » Il recule. « J’ai cassé un doigt pour ne pas faire ça. Je peux pas être avec toi. Je peux pas. »`
 },
 adieu:`Noé Arenc a vendu son vélo-cargo pour solder ce qu’il pouvait et pris un car pour Toulouse. La boulangère a trouvé sous sa porte une clémentine et un mot : « Je livre pas ça. Et je reste pas où on me force la main. Dites à Brutus que je l’aime. »`
},
P13:{
 f:[
  {t:`Le café de dix-sept heures`,p:[
   `Clara Prado boit son café debout, au comptoir d’une brasserie d’Euroméditerranée, à dix-sept heures précises. Tailleur gris, badge retourné.`,
   `« Vous. Tu. » Elle se reprend. « Je tutoie mal, c’est une déformation. Assieds-toi si tu veux ; moi je reste debout, je réfléchis mieux. »`,
   `« J’enquête sur les gens qui signent mes fiches de paie. On m’a donné ce poste pour qu’il existe, pas pour qu’il serve. C’était une erreur de leur part. »`,
   `Elle repose sa tasse au centre exact de la soucoupe. « Tu ne m’as rien demandé d’illégal en dix minutes. C’est mon record de l’année. Reviens demain, même heure. »`]},
  {t:`Le dossier propre`,p:[
   `Le dossier est épais, relié, chaque pièce cotée. Elle le tient contre elle comme un bouclier.`,
   `« Deux cent douze pièces. Pas une que je ne puisse sourcer. J’ai refusé trois témoignages parce qu’ils étaient trop beaux. »`,
   `Elle a un sourire bref, presque douloureux. « Ils vont chercher la faille pendant des mois. Il n’y en a pas. C’est la seule arme que j’aie : être exacte. »`,
   `« Tu m’as apporté le registre sans y toucher. Je l’ai vérifié, pardonne-moi, je vérifie tout. Rien n’avait bougé. Je ne l’oublierai pas. »`]},
  {t:`L’affaire Vasseur`,p:[
   `Elle s’est assise, cette fois. Elle regarde ses mains.`,
   `« Il y a douze ans, j’avais un directeur que je savais coupable. Je le savais. Il me manquait un document. Mon chef de l’époque en a produit un. Parfait. Trop parfait. »`,
   `« Je n’ai rien dit. Vasseur est tombé. Six mois plus tard, la défense a prouvé le faux, et avec lui sont tombées toutes les charges, y compris les vraies. Il a été réintégré. Promu. Il est aujourd’hui au conseil. »`,
   `« Voilà ce que fabrique une preuve fabriquée : l’innocence du coupable. Je ne laisserai plus jamais faire, et je ne le ferai jamais. Même si cela doit me coûter mon enquête. »`]},
  {t:`La copie de sauvegarde`,p:[
   `Elle pose devant vous une clé de données, scellée dans un sachet de pièces à conviction.`,
   `« Copie intégrale du dossier. Je l’ai faite selon la procédure, avec un procès-verbal ; tu y figures comme dépositaire. C’est irrégulier de confier cela à quelqu’un d’extérieur. C’est aussi la seule façon qu’il survive à mon poste. »`,
   `« Je ne fais confiance à personne dans cette tour. J’ai mis quarante-cinq ans à trouver quelqu’un hors de la tour. »`,
   `Vous prenez la clé. Elle se redresse, soulagée d’un poids qu’elle n’avait jamais nommé. « Merci. Je ne sais pas le dire avec plus de mots. »`]},
  {t:`Le déjeuner`,p:[
   `Elle a réservé une table. Assise. À midi. Elle a éteint son terminal et l’a posé écran contre la nappe.`,
   `« Je n’ai pas déjeuné avec quelqu’un depuis… je ne sais plus. Je mange devant des écrans. On s’y habitue. »`,
   `Elle rit pour la première fois, d’un rire inattendu, clair. Elle raconte la fois où elle a fait fouiller le bureau de son propre supérieur un jour de cocktail.`,
   `« Je suis quelqu’un de difficile à aimer, on me l’a dit avec précision. Mais je suis loyale, absolument. Si l’on t’accuse un jour, je ne croirai rien que je n’aie vérifié, et je vérifierai à ta décharge. C’est une promesse d’inspectrice. »`]}
 ],
 r:{
  aveu:{t:`Conflit d’intérêts`,p:[
   `Elle a ôté son badge et l’a posé sur la table, entre vous.`,
   `« Je dois déclarer un conflit d’intérêts. » Elle ne sourit pas, mais ses oreilles sont roses. « Je ne peux plus prétendre à l’impartialité en ce qui te concerne. J’ai cherché une autre qualification. Il n’y en a pas : je suis amoureuse, ou très près de l’être. »`,
   `« C’est une information, pas une demande. Rien ne t’engage. Si tu réponds non, je classerai, proprement, et nos rendez-vous de dix-sept heures continueront. Je ne mélange pas les dossiers. »`]},
  rdv:{t:`Le musée fermé`,p:[
   `Elle a obtenu, par un moyen qu’elle refuse d’expliquer, l’accès à un musée après la fermeture. Les salles sont à vous deux.`,
   `Elle s’arrête devant chaque toile avec une attention de limier, puis se laisse simplement regarder. Elle marche plus près de vous à chaque salle.`,
   `Devant une marine, elle dit sans se tourner : « J’aimerais que tu m’embrasses. Si tu le souhaites aussi. » Vous le souhaitez. Elle garde d’abord les yeux ouverts, par habitude de tout observer, puis les ferme.`]},
  nuit:{t:`L’appartement de fonction`,p:[
   `Son appartement est impeccable et presque vide. Elle allume une seule lampe, déplace un coussin, le remet.`,
   `« Je contrôle tout, toujours. C’est épuisant, et ce soir je voudrais ne pas le faire. Je voudrais que tu restes. » Elle prend sur elle. « Je te demande ton accord explicitement, et je te préviens que tu peux le retirer à n’importe quel moment sans avoir à motiver. Je tiens à ce que ce soit dit. »`]},
  intime:[
   `Vous donnez votre accord, explicitement, et vous ajoutez que vous en avez envie depuis le musée. Elle a ce rire clair, et quelque chose en elle se dénoue.`,
   `Elle défait elle-même son chignon, ce qui semble lui coûter plus que tout le reste, et ses cheveux tombent sur ses épaules. Sans le tailleur, sans le badge, elle est une femme de quarante-cinq ans au corps mince et tendu, qui frissonne quand vous posez la main entre ses omoplates.`,
   `Elle commence par diriger, parce qu’elle ne sait pas faire autrement, puis elle renonce, et ce renoncement est la chose la plus intime qu’elle vous offre. Elle vous laisse décider du rythme, répond à voix basse à ce que vous demandez, demande à son tour. Quand le plaisir la saisit, elle se cache le visage dans votre épaule, puis le relève, et vous laisse voir.`,
   `Longtemps après, étendue contre vous, elle regarde le plafond. « Je n’ai rien vérifié depuis deux heures, constate-t-elle. C’est sans précédent. » Elle prend votre bras et le referme sur elle.`],
  tendre:[
   `Vous donnez votre accord, explicitement. Elle a ce rire clair, défait son chignon, et éteint la seule lampe. Aucun procès-verbal ne sera dressé de cette nuit.`,
   `Au matin, elle dort contre vous, les cheveux défaits, votre bras refermé sur elle.`],
  matin:{t:`Sept heures quinze`,p:[
   `Elle est habillée, coiffée, mais elle n’a pas remis son badge. Elle a préparé deux cafés et s’est assise.`,
   `« Je devrai le déclarer, si cela dure. C’est le règlement. Je le ferai sans gêne. » Un silence. « J’aimerais que cela dure. »`,
   `Elle se penche, vous embrasse, moins prudente que la veille. « Je ne sais pas faire semblant et je ne sais pas faire les choses à moitié. Te voilà au courant. Dix-sept heures, comme d’habitude ? Et ensuite, pas comme d’habitude. »`]},
  refus:`Elle reprend son badge, posément. « C’est noté. » Ses yeux ne fuient pas. « Je te remercie d’avoir été clair ; l’ambiguïté m’aurait été pénible. Rien n’est modifié par ailleurs. Dix-sept heures demain, si tu veux bien. »`,
  retrait:`« Tu retires ton accord. » Elle inspire, expire. « C’est précisément le droit que je t’avais rappelé. Je le respecte entièrement. » Elle se redresse. « Tu restes dépositaire du dossier, et la personne en qui j’ai confiance. »`,
  limite:`« Tu m’as demandé de fabriquer une preuve. » Sa voix est blanche. « J’ai déjà perdu douze ans à cause de cela. Je mets fin à ce qui existait entre nous. C’est sans recours. »`
 },
 adieu:`Clara Prado a demandé sa mutation et quitté Euroméditerranée pour l’inspection de Bruxelles. Son dossier a été transmis, complet, selon la procédure. Sur son bureau vide, une note : « Je n’enquête pas sous la menace et je ne fabrique rien. »`
},
P14:{
 f:[
  {t:`Le drapeau vert`,p:[
   `Yanis Goudes est assis sur la rambarde du poste, torse nu sous un coupe-vent ouvert, une paire de jumelles autour du cou. Il sourit avant de savoir qui vous êtes.`,
   `« Salut ! Tu te baignes ? Non ? Dommage, elle est bonne. Enfin, elle est à quinze, mais elle est bonne. »`,
   `Il vous montre comment lire la mer : la baïne, la ligne d’écume, l’endroit où il ne faut jamais nager. « Je surveille même quand je ne suis pas payé. Surtout quand je ne suis pas payé, vu que je ne suis jamais payé. »`,
   `« Reviens quand tu veux. Je parle beaucoup, je préviens. C’est pour que les gens sachent où je suis. »`]},
  {t:`La radio`,p:[
   `Le poste est rouvert : volets repeints, pharmacie garnie, et la radio qui crache une météo marine.`,
   `« Écoute-la ! Elle répond ! » Il appuie sur le bouton, dit son indicatif, et une voix lointaine le salue. Il lève les bras comme un footballeur.`,
   `Puis il s’assoit, d’un coup, et se frotte le visage. « Trois ans que ce poste était fermé. Trois étés. Je venais quand même, avec un sifflet. Tu sais ce qu’on peut faire avec un sifflet ? Rien. On peut siffler. »`,
   `« Maintenant je peux appeler. C’est grâce à toi. La prochaine personne que je sors de l’eau, elle te doit un bout de sa vie, et elle ne le saura jamais. Moi, je le saurai. »`]},
  {t:`Le quinze août`,p:[
   `Il ne sourit plus. Il regarde un point précis de l’eau, toujours le même.`,
   `« Quinze août, il y a quatre ans. Un coup de mer. J’avais cinq personnes dans le courant et un bateau du Directoire qui a appelé pour que je sécurise d’abord leur matériel. Du matériel. Une bouée de mesure. »`,
   `« J’ai dit non et j’y suis allé. J’en ai sorti quatre. » Il se tait longtemps. « Le cinquième avait onze ans. Il s’appelait Bilal. »`,
   `« On a fermé le poste le mois suivant, pour insubordination. Je n’ai jamais regretté le non. Je regrette de ne pas avoir eu six bras. Depuis, je ne laisse personne. Jamais. Même les cons. Surtout les cons, ils nagent mal. »`]},
  {t:`Le sifflet`,p:[
   `Il vous passe autour du cou un sifflet au bout d’un cordon orange.`,
   `« C’est le mien. Celui des trois étés. Si tu es dans la merde, n’importe où, tu siffles trois fois. Je connais ce son, je l’entends à travers une tempête. »`,
   `Il vous apprend à porter quelqu’un sur l’épaule, à le coucher sur le côté, à compter les compressions. Il vous fait recommencer en riant, puis sans rire.`,
   `« Voilà. Maintenant on est deux à savoir. Si un jour je suis au fond, c’est toi qui viens. Je te fais confiance pour ça, et je ne fais confiance à personne pour ça. »`]},
  {t:`La nage du soir`,p:[
   `Il vous emmène nager au coucher du soleil, jusqu’à la bouée jaune. Il nage à côté de vous, à votre rythme, sans jamais passer devant.`,
   `Accrochés à la bouée, vous regardez la côte s’allumer. Il est essoufflé et heureux.`,
   `« Je viens ici pour parler à Bilal, d’habitude. Je lui raconte la journée. Ce soir je lui ai dit que j’avais amené quelqu’un. »`,
   `« On fait équipe, toi et moi. Chez les sauveteurs, il n’y a rien de plus fort : c’est tenir la corde quand l’autre descend. Je tiens la tienne. »`]}
 ],
 r:{
  aveu:{t:`Marée montante`,p:[
   `Pour une fois, il ne parle pas. Il tripote le cordon de ses jumelles.`,
   `« Bon. Je suis nul pour ça. Je sais sortir quelqu’un de l’eau, je ne sais pas… Écoute. Quand tu arrives sur la plage, je te repère avant tout le monde. Ce n’est pas professionnel. »`,
   `Il relève la tête, franc, lumineux, inquiet. « Tu me plais. Vraiment beaucoup. J’ai envie de toi et j’ai envie de te faire rire, les deux. Si c’est non, tu dis non, et je reste ton équipier pareil. Je ne lâche pas la corde pour ça. »`]},
  rdv:{t:`Le feu sur la plage`,p:[
   `Il a fait un feu de bois flotté dans une crique, grillé des sardines, apporté une guitare dont il joue mal avec conviction.`,
   `Il vous fait rire, beaucoup. Puis le feu baisse, il se tait, et le silence entre vous est aussi facile que son bavardage.`,
   `« J’ai très envie de t’embrasser. Je peux ? » Vous dites oui. Il sourit contre votre bouche ; il a les lèvres salées, chaudes, et ses mains de sauveteur vous tiennent comme quelque chose qu’on ne laisse pas partir au large.`]},
  nuit:{t:`Le poste, la nuit`,p:[
   `Il dort souvent au poste, l’été : un lit de camp élargi, des couvertures, la porte ouverte sur le bruit des vagues.`,
   `« Je ne veux pas que tu croies que c’est léger, parce que j’ai l’air léger. Ça ne l’est pas. » Il vous regarde bien en face. « J’aimerais que tu restes cette nuit. Tu en as envie ? Dis-le-moi vraiment. Et tu peux changer d’avis en route, je ne me vexerai pas, promis. »`]},
  intime:[
   `Vous lui dites que oui, vraiment. Il vous soulève de terre dans un éclat de rire, vous repose, s’excuse, recommence à vous embrasser.`,
   `Il a un corps de nageur, large, bronzé, marqué de sel, et une délicatesse que sa force ne laissait pas deviner. Il est joueur, tendre, attentif ; il parle encore, par bribes, pour dire que vous regarder comme ça lui coupe le souffle, que là, oui, que vous lui direz si. Et puis il ne parle plus.`,
   `La mer fait tout le bruit. Il vous tient, vous porte presque, se laisse renverser en riant, et son rire se brise en souffle. Il vous regarde avec une gravité neuve quand tout s’accélère, comme s’il découvrait qu’on peut aussi se laisser sauver. Il dit votre nom contre votre gorge.`,
   `Après, il vous garde contre lui, une main lente dans votre dos, et écoute la marée. « Elle descend, dit-il. On a jusqu’à six heures avant que quelqu’un ait besoin de moi. » Pour la première fois depuis quatre ans, il ne regarde pas l’eau.`],
  tendre:[
   `Vous lui dites que oui, vraiment. Il rit, vous soulève, vous repose, et tire la porte du poste sur le bruit des vagues. La mer couvre le reste.`,
   `Au matin, il vous tient encore contre lui, et pour la première fois depuis quatre ans il ne regarde pas l’eau.`],
  matin:{t:`Six heures, drapeau vert`,p:[
   `Il hisse le drapeau, en short, pieds nus, et revient avec deux cafés du kiosque et un croissant coupé en deux.`,
   `« Les habitués vont arriver. Je vais leur dire. Enfin, je ne vais pas avoir besoin, regarde ma tête. »`,
   `Il s’assoit contre vous sur la marche. « Je ne suis pas compliqué. Je suis là, tous les jours, au même endroit. Si tu veux de ça, c’est à toi. Et si un jour tu veux nager ailleurs, tu me le dis, je ne te retiens pas. Je regarderai juste que tu arrives de l’autre côté. »`]},
  refus:`« D’accord. » Il sourit, un peu moins large, mais pour de vrai. « Merci de l’avoir dit cash. » Il vous tape l’épaule. « Ça ne change rien, hein. Équipier, c’est équipier. Tu te baignes demain ? Elle sera à seize. »`,
  retrait:`Il accuse le coup, les yeux sur le sable, puis relève la tête. « OK. Tu sors de l’eau. Tu as le droit, c’est même la règle numéro un : on ne garde personne de force dans le courant. » Il inspire. « Je tiens toujours ta corde. »`,
  limite:`« Tu voulais que je laisse des gens à l’eau. » Il ne sourit plus du tout. « Bilal avait onze ans. Je ne peux pas dormir à côté de quelqu’un qui pense comme ça. C’est fini. »`
 },
 adieu:`Yanis Goudes a laissé les clés du poste à la capitainerie et rejoint une station de sauvetage en Bretagne. Sur le tableau des marées, à la craie : « Je ne laisse personne à l’eau. Je ne reste pas non plus avec quelqu’un qui me le demande, ou qui me menace. »`
},
P15:{
 f:[
  {t:`La pause clope`,p:[
   `Lou Ferrage fume adossée à un conteneur, les manches retroussées sur des avant-bras constellés de petites brûlures. Elle vous jauge de haut en bas.`,
   `« Tu n’es pas du patronat, tu n’es pas des flics, et tu n’as pas l’air de vendre quelque chose. Ça fait de toi un mystère. Assieds-toi, mystère. »`,
   `Elle vous tend son paquet ; que vous preniez ou non, elle approuve. « Quarante ans, vingt-deux de métier. J’ai soudé la moitié de ce môle. Si ça tient, c’est moi. Si ça casse, c’est le budget. »`,
   `« Je parle fort et je dis ce que je pense. Si ça te va, reviens. Si ça ne te va pas, reviens quand même, tu t’habitueras. »`]},
  {t:`Les garde-corps`,p:[
   `Elle tape du plat de la main sur un garde-corps neuf, galvanisé, qui sonne plein.`,
   `« Écoute-moi ça. Du quarante-deux, soudé plein, pas pointé. Je l’ai contrôlé moi-même, tous les mètres. Il peut retenir un bœuf. »`,
   `Elle s’y accoude, regarde en bas les bassins. « Il y a deux ans, le petit Mathis est passé par là. Dix-neuf ans. Il n’y avait rien, juste une chaîne. Il vit. Il ne marche plus. »`,
   `« Personne ne tombera plus de cet endroit. C’est tout ce que je voulais, et je l’ai, et tu y es pour quelque chose. La bière est pour moi. La deuxième aussi. »`]},
  {t:`L’équipe de nuit`,p:[
   `Elle écrase sa cigarette, longuement.`,
   `« J’ai été cheffe d’équipe, une fois. On m’a mis vingt personnes de nuit, sous bail, sans contrat. On m’a dit : ils remboursent leur corps en heures, tu n’as qu’à pointer. »`,
   `« J’ai pointé une semaine. Ils ne parlaient pas. Ils ne pouvaient pas partir : leur bail était géolocalisé sur l’atelier. Un matin une femme s’est endormie sur une presse. Je l’ai rattrapée par le col. »`,
   `« J’ai arrêté la ligne, j’ai ouvert les portes, et j’ai dit : celui qui veut rentrer chez lui rentre. Ils m’ont dégradée. Tant mieux. Je ne commande plus personne qui n’a pas le droit de me dire merde. »`]},
  {t:`La carte syndicale`,p:[
   `Elle sort de sa poche de poitrine une carte syndicale neuve, la pose devant vous.`,
   `« Membre associé. Ça n’existe pas dans les statuts, je l’ai inventé en réunion et personne n’a osé voter contre. »`,
   `« Ça veut dire que si on te cherche des noises sur le port, tu as quatre cents personnes derrière toi. En vrai, tu m’as moi, et je compte pour une bonne trentaine. »`,
   `Elle vous regarde, sérieuse. « En retour, quand je déconne, tu me le dis. Tout le monde a peur de moi ici. C’est pratique et c’est très seul. »`]},
  {t:`La soudure`,p:[
   `Elle vous a mis un masque et un chalumeau dans les mains. Devant vous, deux plaques d’acier.`,
   `« Tu ne regardes pas la flamme, tu regardes le bain. Là. Doucement. Tu tires, tu ne pousses pas. » Sa main guide la vôtre un instant, sûre.`,
   `Votre cordon est moche. Elle l’examine, tape dessus au marteau. Il tient. « Moche et solide. Ma préférée des combinaisons. »`,
   `Elle grave au pointeau deux initiales dans l’acier, les siennes et les vôtres. « On la met dans le garde-corps du bout, celui qui prend le mistral. Comme ça tu tiens quelque chose ici, pour de bon. Tu es des nôtres, et c’est moi qui le dis. »`]}
 ],
 r:{
  aveu:{t:`Franchement`,p:[
   `Elle a éteint sa cigarette à peine allumée, ce qui chez elle est un signe de gravité exceptionnelle.`,
   `« Je ne vais pas y aller par quatre chemins, je n’en connais qu’un. Tu me plais. Pas un peu. Je me surprends à me recoiffer avant que tu arrives, et je ne me recoiffe pour personne. »`,
   `« J’ai envie de toi. J’ai aussi envie de t’engueuler et de te faire à manger, c’est un tout. Tu peux me dire non : je suis grande, je ne casse pas. Et ta carte reste valable, ça n’a rien à voir. »`]},
  rdv:{t:`Le bal du port`,p:[
   `Le syndicat donne son bal sous un hangar, avec un accordéon, une sono fatiguée et des guirlandes. Elle a mis une robe. Elle vous défie d’en dire quoi que ce soit.`,
   `Elle danse comme elle soude : sans fioriture, solidement, en menant. Puis elle vous laisse mener, étonnée d’aimer ça.`,
   `Dehors, contre un conteneur encore tiède du soleil : « Je t’embrasse, si tu es d’accord. Tu es d’accord ? » Vous l’êtes. C’est un baiser franc, entier, qui sent le tabac et le savon, et elle garde ensuite votre visage dans ses mains abîmées.`]},
  nuit:{t:`L’appartement du môle`,p:[
   `Elle habite au-dessus des bassins. Des outils dans l’entrée, une cuisine où l’on a manifestement nourri des régiments, un lit large.`,
   `« Je ne suis pas une délicate. J’ai des mains de chantier et un caractère de chantier. » Elle croise les bras, pour se donner une contenance. « Je voudrais que tu restes. Vraiment. Mais je ne veux pas d’un oui pour me faire plaisir, je veux le tien. Et si en route tu dis stop, c’est stop. Je sais ce que ça vaut, le droit de s’arrêter. »`]},
  intime:[
   `Vous lui donnez votre oui, le vôtre. Elle décroise les bras, et toute sa carrure s’adoucit d’un coup.`,
   `Elle vous attire à elle avec une force joyeuse, puis ralentit, attentive. Ses mains sont rêches, brûlées par endroits, et elles savent être d’une légèreté stupéfiante. Elle a un corps solide, généreux, sûr de lui, qu’elle vous offre sans manières ; elle rit quand vous embrassez une à une les petites cicatrices de ses avant-bras.`,
   `Elle dit ce qu’elle veut, clairement, et veut l’entendre de vous. Il n’y a entre vous ni cheffe ni exécutant ; elle y tient, même là. Vous menez tour à tour, comme au bal. Quand la chaleur monte et déborde, elle jure tout bas, émerveillée, vous serre à vous couper le souffle, et rit encore.`,
   `Après, elle allume une cigarette, se ravise, l’éteint, et pose la tête sur votre épaule. « Vingt-deux ans que je tiens debout toute seule, dit-elle. Ça fait drôle, d’être tenue. » Elle ne bouge plus. « Ça fait du bien, aussi. Ne le répète pas. »`],
  tendre:[
   `Vous lui donnez votre oui, le vôtre. Elle décroise les bras, toute sa carrure s’adoucit, et elle pousse la porte de la chambre du talon. Le reste ne regarde ni le syndicat ni le port.`,
   `Au matin, elle dort la tête sur votre épaule, une main ouverte sur votre poitrine.`],
  matin:{t:`L’embauche`,p:[
   `Elle a fait des œufs, du café, grillé du pain sur la flamme du gaz. Elle est en bleu de travail, les cheveux mouillés.`,
   `« Tout le môle va le savoir à la pause de neuf heures. Je préfère te prévenir. Ils vont te chambrer. C’est de l’affection, chez eux. »`,
   `Elle pose l’assiette devant vous, vous embrasse sur le sommet du crâne, puis sur la bouche. « Je ne te demande pas de promesses, j’ai horreur des contrats. Je te demande d’être là parce que tu en as envie. Le jour où tu n’en as plus envie, tu me le dis en face. Mange. »`]},
  refus:`« Bon. » Elle hausse une épaule, rallume sa cigarette. « C’est net, ça me va. Je préfère ça à des salades. » Elle vous donne une bourrade. « On ne change rien. Tu es des nôtres, je suis une emmerdeuse, à demain. »`,
  retrait:`Elle serre les mâchoires, puis les desserre. « Tu arrêtes. D’accord. » Elle souffle la fumée. « C’est le droit de base, celui-là : pouvoir poser l’outil. Je l’ai assez défendu. » Elle vous regarde. « La carte reste. Moi aussi. »`,
  limite:`« Tu voulais faire bosser des gens de force, la nuit, sans paie. » Elle écrase sa cigarette. « Dégage de mon lit et de ma vie privée. Pour le reste, on verra si je te parle encore. »`
 },
 adieu:`Lou Ferrage a rendu son mandat au syndicat et embarqué pour les chantiers de Saint-Nazaire. Sur le garde-corps du bout du môle, soudé à l’arc : « Je ne force personne. On ne me force pas. Tenez bon. — L.F. »`
},
P16:{
 f:[
  {t:`Hors clause`,p:[
   `Sofia Rive vous reçoit sur les terrasses du Pharo, un verre d’eau pétillante à la main, tailleur ivoire, pas un cheveu qui dépasse. Elle consulte sa montre, puis la retourne sur son poignet.`,
   `« Voilà. Les quinze prochaines minutes ne sont pas facturables. Profite, c’est un produit rare. »`,
   `« Je suis courtière chez SÔMA. Je sais ce que tu en penses, et tu as raison aux trois quarts. Le dernier quart, c’est moi : j’essaie d’écrire des contrats que les gens peuvent quitter. »`,
   `Elle vous étudie avec un demi-sourire. « Tu ne négocies pas pendant que je parle. La plupart des gens cherchent déjà leur remise. Reviens. Je t’offrirai un quart d’heure de plus. »`]},
  {t:`Corps de texte`,p:[
   `Elle fait glisser vers vous le modèle déposé : quatre pages, une police lisible, des marges larges.`,
   `« Regarde. Pas une note de bas de page. Pas un renvoi à une annexe que personne n’a. J’ai compté : un adulte fatigué le lit en neuf minutes. »`,
   `Elle perd un instant son vernis ; ses yeux brillent. « Mes collègues disent que c’est invendable. Que si les gens comprennent, ils ne signent pas. Je réponds que ceux qui signent en comprenant ne nous haïssent pas. C’est aussi un actif. »`,
   `« Tu m’as aidée à le faire exister. Je te dois quelque chose, et je déteste devoir. Disons que je te dois la vérité, à vue, sans préavis. »`]},
  {t:`La clause quatorze`,p:[
   `Elle a posé son verre. Elle fait tourner une bague à son doigt.`,
   `« Mon père a signé un bail somatique quand j’avais neuf ans. Pour payer l’école. Clause quatorze, alinéa trois, en corps six : reconduction tacite, indexée. Il ne l’a pas vue. Personne ne la voyait. »`,
   `« Il a payé vingt-deux ans. Il est mort locataire de ses propres mains. J’ai lu le contrat à l’enterrement, sur mon téléphone. C’est là que j’ai trouvé l’alinéa. »`,
   `« Alors je suis entrée chez eux. Pour apprendre où ils cachent les choses. Je ne signe rien que je n’aie lu deux fois, et je ne fais rien signer que l’on ne puisse lire une. C’est ma seule religion. »`]},
  {t:`L’avenant`,p:[
   `Elle sort un stylo plume, dévisse le capuchon, vous tend une feuille unique.`,
   `« Un avenant à notre amitié. Ne ris pas, je suis sérieuse à ma manière. Article un : chacun peut partir quand il veut. Article deux : personne ne compte les services. Article trois : si l’une des parties ment, l’autre le dit tout haut. »`,
   `« Il n’y a pas d’article quatre. C’est ce que j’ai écrit de mieux dans ma carrière. »`,
   `Vous signez. Elle signe en dessous, d’un paraphe net, et pour une fois elle ne garde pas l’original. « Il est à toi. Je n’ai pas besoin de copie. C’est tout le principe. »`]},
  {t:`Le dîner sans addition`,p:[
   `Elle vous invite chez elle, cuisine elle-même, mal, et le reconnaît avec une élégance intacte.`,
   `« Je sais négocier un bail de trente ans. Je ne sais pas cuire du riz. Chacun ses clauses abusives. »`,
   `Elle a retiré ses chaussures. Elle rit, les pieds sous elle, sur le canapé. Vous comprenez que très peu de gens l’ont vue comme ça.`,
   `« Tout le monde, dans ma vie, veut quelque chose. Je le sais, je le chiffre, c’est mon métier. Toi, je n’arrive pas à chiffrer ce que tu veux de moi. J’en ai conclu que tu ne veux rien. C’est la chose la plus précieuse que je possède, et elle ne figure sur aucun bilan. »`]}
 ],
 r:{
  aveu:{t:`Offre ferme`,p:[
   `Elle a retourné sa montre. Elle retourne aussi son téléphone.`,
   `« Je vais te faire une offre, et je vais la faire sans clause cachée, tu me connais. J’ai du désir pour toi. Beaucoup. Et quelque chose en plus, que je ne sais pas encore nommer et qui m’inquiète davantage. »`,
   `« L’offre est sans engagement, révocable à tout moment par les deux parties, et un refus n’entraîne aucune pénalité : l’avenant d’amitié reste en vigueur dans tous ses articles. Je préfère que tu répondes librement. Sinon, ça ne vaut rien. »`]},
  rdv:{t:`La terrasse après la fermeture`,p:[
   `Elle a fait ouvrir pour vous deux une terrasse du Pharo, après le départ du dernier client. Deux chaises, une bouteille, toute la rade.`,
   `Elle parle sans calculer, pour une fois : de l’enfant qu’elle était, des chiffres qui l’ont sauvée, de ce qu’elle voudrait faire quand elle aura fini de se battre.`,
   `Puis, la voix un peu moins assurée : « J’aimerais t’embrasser. Est-ce que tu l’acceptes ? » Vous acceptez. C’est un baiser d’abord parfaitement maîtrisé, et qui cesse très vite de l’être.`]},
  nuit:{t:`L’appartement de la Corniche`,p:[
   `Chez elle, tout est beau et rien n’est personnel, sauf une photo : un homme en bleu de travail, souriant.`,
   `« Je vais être précise. Je te propose de rester cette nuit. Je le désire. Je ne le conditionne à rien et je n’en tirerai aucun droit. Tu peux dire oui, tu peux dire non, tu peux dire oui puis non. » Elle lâche le ton de bureau. « J’ai très envie que ce soit oui. Dis-le-moi toi-même. »`]},
  intime:[
   `Vous dites oui, vous-même, en toutes lettres. Elle ferme les yeux, et quand elle les rouvre il n’y a plus de courtière dans la pièce.`,
   `Elle défait sa veste, ses boutons de manchette, avec des gestes de moins en moins nets. Vous l’aidez. Sous la soie, sa peau est tiède et frémit sous vos doigts. Elle, qui pèse chaque mot, n’en trouve plus ; elle les remplace par des soupirs, par vos mains qu’elle prend et qu’elle pose où elle les veut.`,
   `Elle découvre qu’on peut recevoir sans compter. Elle le dit, étonnée, la bouche contre votre tempe : « Je ne te dois rien. C’est merveilleux. » Elle s’abandonne par degrés, comme on lit un texte dont chaque ligne rassure, et lorsque le plaisir la renverse elle s’agrippe à vos épaules, toute maîtrise perdue, un rire tremblé au fond de la gorge.`,
   `Elle reste ensuite enroulée dans le drap, la tête sur votre bras, ses cheveux enfin défaits. « Aucune contrepartie, murmure-t-elle. Aucune échéance. Je ne savais pas que ça existait. » Elle s’endort en tenant votre main, sans la serrer.`],
  tendre:[
   `Vous dites oui, vous-même, en toutes lettres. Elle ferme les yeux, et quand elle les rouvre il n’y a plus de courtière dans la pièce. Elle éteint ; rien de ce qui suit n’est consigné nulle part.`,
   `Au matin, elle dort la tête sur votre bras, ses cheveux enfin défaits, votre main dans la sienne.`],
  matin:{t:`Avant l’ouverture des marchés`,p:[
   `Elle est en peignoir, pieds nus, et regarde le café couler comme un phénomène nouveau.`,
   `« Je devrais être à mon bureau depuis vingt minutes. Je constate que je n’y suis pas. Je constate aussi que cela m’est égal. »`,
   `Elle vous tend une tasse, s’assoit sur l’accoudoir. « Pas de contrat entre nous. Jamais. Je veux être avec toi sans rien signer, et que tu restes parce que tu le veux ce jour-là. Je te poserai la question souvent. Ce n’est pas du doute : c’est ma façon de dire je t’aime sans clause. »`]},
  refus:`Elle hoche la tête, parfaitement droite. « Offre déclinée. C’est clair, et c’est ton droit. » Son sourire revient, un peu plus doux. « Aucune pénalité, je te l’avais dit. L’avenant tient. Même terrasse la semaine prochaine ? »`,
  retrait:`« Tu révoques. » Elle repose son verre avec soin. « La clause était prévue, et je l’avais écrite pour être utilisée. » Un bref silence. « Je ne dirai pas que c’est indolore. Je dirai que l’article un s’applique, et les deux autres aussi. »`,
  limite:`« Tu voulais que je glisse une reconduction tacite. » Elle se lève. « Mon père en est mort. Je résilie ce qui nous liait, toi et moi. Sans préavis. »`
 },
 adieu:`Sofia Rive a démissionné de SÔMA Concessions et quitté la Corniche pour Genève. Son modèle de contrat reste déposé au greffe. Sur sa carte de visite, retournée : « Ni clause cachée, ni pression. J’ai résilié. »`
},
P17:{
 f:[
  {t:`La salle de lecture`,p:[
   `Émile Sagne porte des gants de coton blanc et un gilet tricoté. Il referme un carton avec précaution avant de vous regarder.`,
   `« Bonjour. Parlez… parle bas, s’il te plaît. Pas à cause du règlement. À cause d’elles. » Il désigne les étagères. « Elles ont été beaucoup bousculées. »`,
   `Il vous montre une mémoire : un cristal de données gros comme un ongle, dans un écrin. « Mariage, 2161. Deux heures de fête. La mariée est morte, le marié aussi. Si je ne la garde pas, ce jour-là n’a jamais eu lieu. »`,
   `« Tu regardes sans tendre la main. C’est bien. Reviens : je te ferai écouter la pluie de 2143. Elle est très belle. »`]},
  {t:`Les doubles`,p:[
   `Il a trois écrins alignés devant lui, étiquetés de sa petite écriture penchée.`,
   `« Trois copies de chaque. Une ici, une à Station Zéro, une dans un endroit que je ne dirai même pas à toi, pardonne-moi. Il faudrait désormais trois catastrophes pour les perdre. »`,
   `Il ôte ses lunettes, les essuie longuement. « On me demandait d’en effacer une. Une seule, compromettante pour quelqu’un d’important. Pour sauver les autres. C’est toujours une seule, au début. »`,
   `« Rien n’a été effacé. Tout est là. Grâce à toi, quatre cent douze personnes mortes ont encore eu lieu. Je ne sais pas remercier pour cela. Je te fais du thé. »`]},
  {t:`Le carton 77`,p:[
   `Il descend avec vous dans une réserve froide, sort un carton vide.`,
   `« Carton soixante-dix-sept. Il y avait dedans les mémoires d’un quartier de l’Estaque. Trois cents vies. J’avais trente-deux ans, j’étais jeune archiviste. On m’a ordonné un « nettoyage » : des gens gênants y apparaissaient. »`,
   `« J’ai obéi. J’ai effacé, de mes mains, avec ce tampon démagnétiseur que je garde là. Ça fait un petit bruit. Trois cents fois. »`,
   `« Dix-sept ans que je conserve ce carton vide. On me dit que c’est morbide. C’est ma conscience : elle a une cote et une étagère. Je n’effacerai plus jamais rien. On peut me briser les mains. »`]},
  {t:`Le dépôt`,p:[
   `Il vous tend un formulaire à l’ancienne, en trois exemplaires, avec du papier carbone.`,
   `« Dépôt volontaire. Je voudrais que tu me confies une mémoire. N’importe laquelle : un matin, un repas, une blague. Ce que tu veux qui reste. »`,
   `Vous choisissez. Il l’enregistre avec un soin infini, vous fait relire, cote l’écrin : il vous montre l’étagère, à hauteur d’yeux.`,
   `« Je n’accepte de dépôts que de gens en qui j’ai confiance, parce que je m’engage à les garder jusqu’à ma mort, et après. Te voilà aux archives. On ne t’effacera pas tant que je vivrai. »`]},
  {t:`La pluie de 2143`,p:[
   `Il a installé deux fauteuils dans la salle de lecture fermée, et deux paires d’écouteurs.`,
   `C’est une pluie d’été sur des tuiles, il y a cinquante-quatre ans. Quelqu’un, tout près du micro, respire et ne dit rien. Vous écoutez ensemble vingt minutes.`,
   `Quand il retire ses écouteurs, il a les yeux humides et il n’en a pas honte. « Je l’écoute seul depuis quinze ans. Je ne pensais pas qu’on pouvait la partager sans l’abîmer. »`,
   `Il vous remet une clé de laiton. « La salle de lecture. Tu peux venir quand je n’y suis pas. Je ne l’ai jamais donnée. Les archives sont l’endroit où je mets ce qui ne doit pas disparaître ; il est logique que tu en aies la clé. »`]}
 ],
 r:{
  aveu:{t:`Versement`,p:[
   `Il a retiré ses gants blancs. Ses mains nues ont l’air de ne pas savoir où se poser.`,
   `« Je vais dire une chose qui n’est pas dans mes attributions. J’ai quarante-neuf ans, je vis parmi des gens morts, et j’avais accepté que cela me suffise. Cela ne me suffit plus depuis que tu viens. »`,
   `« Je t’aime, je crois. Je te désire, j’en suis certain, et j’en suis très embarrassé. Rien ne t’oblige. Si tu refuses, la clé reste à toi, et je ne cesserai pas de garder ton dépôt. Je conserve : c’est ce que je fais de mieux. »`]},
  rdv:{t:`Les toits des archives`,p:[
   `Il connaît une trappe. Sur le toit, entre les cheminées, il a monté une lanterne, du pain, du fromage, un vieux vin dans son carton.`,
   `Il vous montre les étoiles par leur nom ancien, s’embrouille, rit de lui-même. Il est plus drôle que dans ses réserves, et plus hardi.`,
   `« Puis-je t’embrasser ? Je te le demande, car je ne sais pas lire les signes, seulement les documents. » Vous dites oui. Il vous embrasse avec une lenteur d’homme qui manipule quelque chose d’unique.`]},
  nuit:{t:`Le logement de fonction`,p:[
   `Il habite sous les combles des archives : des livres, un lit de fer, un phonographe, l’odeur du papier.`,
   `« Je ne voudrais pour rien au monde que tu te croies en dette. Je te demande donc, simplement : désires-tu rester cette nuit ? Si c’est oui, je serai heureux. Si c’est non, je le serai un peu moins, et je te ferai un thé. Et si c’est oui puis non, nous arrêterons, et je te ferai un thé aussi. »`]},
  intime:[
   `Vous dites oui. Il rit, ébloui, renverse une pile de livres, ne la ramasse pas : c’est la première fois de sa vie.`,
   `Il met un disque, très bas, un piano ancien. Il vous déshabille comme il ouvre un écrin, avec une précaution qui devient vite de la ferveur. Ses mains, habituées aux choses fragiles, ont une science de la douceur ; elles s’attardent, elles retiennent tout, comme s’il vous apprenait par cœur.`,
   `Il est timide un instant, quand c’est son tour d’être regardé ; puis vos mains le rassurent et il s’ouvre, étonné de son propre corps, du plaisir qu’il y trouve encore. Sous les combles, le piano tourne, la nuit avance. Il murmure des choses à votre oreille, belles et désordonnées, et quand la vague vient il vous serre contre lui en répétant votre nom, pour ne pas le perdre.`,
   `Après, il reste éveillé à vous regarder, la tête sur le coude. « Je ne vais pas l’enregistrer, dit-il doucement. Certaines choses, il faut accepter de les garder autrement. » Il pose la main sur votre cœur. « Là. Cote unique. Un seul exemplaire. »`],
  tendre:[
   `Vous dites oui. Il rit, ébloui, renverse une pile de livres et ne la ramasse pas. Il pose un disque de piano, très bas, et mouche la lampe. Cette nuit-là n’est versée dans aucun fonds.`,
   `Au matin, il vous regarde dormir, la tête sur le coude, la main posée sur votre cœur.`],
  matin:{t:`Ouverture au public`,p:[
   `Il a mis son gilet à l’envers. Il s’en aperçoit, rougit, le remet, vous apporte du thé sur un plateau.`,
   `« Je devrais ouvrir la salle dans dix minutes. Je vais afficher un mot. Les lecteurs attendront ; ils sont deux, et l’un des deux dort toujours. »`,
   `Il s’assoit au bord du lit. « Je ne suis pas un homme qui prend. Je garde. Si tu me confies un peu de ta vie, j’en prendrai soin sans jamais la mettre sous clé. Tu entres et tu sors comme tu veux. C’est ainsi qu’on doit traiter ce qui est vivant. »`]},
  refus:`Il remet ses gants, lentement. « Bien sûr. Je comprends. » Il sourit, timide et sincère. « Merci de me l’avoir dit avec douceur. Rien n’est retiré : la clé, le dépôt, le thé. Je serais très malheureux que tu ne viennes plus écouter la pluie. »`,
  retrait:`Il baisse les yeux, puis les relève. « Tu reprends ce que tu avais donné. C’est permis. Un dépôt volontaire se retire ; je l’ai toujours dit. » Sa voix tremble à peine. « Ce qui a été demeure. Je ne l’effacerai pas, et je ne t’en voudrai pas. »`,
  limite:`« Tu voulais que j’efface une mémoire. » Il recule jusqu’aux étagères. « J’ai un carton vide pour me rappeler ce que cela fait. Je ne peux pas t’aimer et te craindre. C’est terminé entre nous. »`
 },
 adieu:`Émile Sagne a transféré les fonds de la Maison d’If dans trois dépôts sûrs et pris sa retraite à Arles. Dans la salle de lecture, sur un carton vide coté 78 : « Je n’efface rien. Je ne reste pas où l’on m’y contraint. Les mémoires sont à l’abri. »`
},
P18:{
 f:[
  {t:`La table ronde`,p:[
   `Nadia Belvédère a une petite table ronde, deux chaises identiques, une carafe d’eau. Elle vous laisse choisir la vôtre.`,
   `« Je mets toujours les chaises à la même hauteur. Vous n’imaginez pas le nombre de conflits qui commencent par un fauteuil plus haut que l’autre. » Elle sourit. « On se tutoie ? Je préfère. »`,
   `Elle a une voix basse, égale, qui ne presse jamais. « Mon métier, c’est d’empêcher que des gens se fassent du mal pour des choses qu’ils auraient pu se dire. C’est très peu spectaculaire. »`,
   `« Tu n’as pas essayé de me mettre de ton côté. Les gens essaient toujours. Reviens ; il y a du thé, et personne ici n’a besoin de gagner. »`]},
  {t:`La chambre sûre`,p:[
   `Elle vous montre la porte, de loin : anonyme, repeinte, au fond d’un couloir des Docks.`,
   `« Elle dort. Douze heures d’affilée. Ça faisait trois semaines qu’elle ne dormait que par tranches de vingt minutes, le dos contre un mur. »`,
   `Elle ne s’approche pas. « Je ne lui ai rien demandé en échange. Pas de témoignage, pas de date. Si elle parle un jour, ce sera parce qu’elle l’aura voulu. Sinon elle aura simplement dormi, et ce sera déjà quelque chose. »`,
   `« Tu l’as escortée sans lui poser une seule question. Elle me l’a dit. Elle a dit : c’est la première personne qui ne m’a pas regardée comme une preuve. Merci, pour elle. »`]},
  {t:`Le levier`,p:[
   `Elle remplit les deux verres avant de parler, lentement.`,
   `« J’ai commencé comme négociatrice pour le Réseau. J’étais très bonne. On me donnait les dossiers des gens : leurs dettes, leurs amants, leurs enfants. On appelait ça des leviers. »`,
   `« Un homme refusait de témoigner. J’avais le dossier de sa fille. Je ne l’ai même pas menacé : j’ai juste posé la chemise sur la table, fermée. Il a compris. Il a parlé. Il s’est pendu un mois après. »`,
   `Elle soutient votre regard. « Je n’ai rien fait d’illégal. C’est bien le problème. Depuis, je n’obtiens rien de personne par ce qu’il a à perdre. Une parole arrachée ne vaut rien, et elle tue. »`]},
  {t:`Le tiers`,p:[
   `Elle pose une troisième chaise à la table, entre les deux.`,
   `« En médiation, on dit qu’il faut un tiers : quelqu’un qui n’a rien à gagner et qui tient l’espace. J’ai été le tiers de centaines de gens. Je n’ai jamais eu le mien. »`,
   `« Je voudrais te demander d’être ça. Pas souvent. Quand je doute de moi, quand je ne sais plus si j’aide ou si je manipule. Tu me diras ce que tu vois. »`,
   `Vous acceptez. Elle ferme les yeux un instant. « Merci. Tu ne sais pas ce que c’est, d’écouter tout le monde et de n’être écoutée par personne. Enfin, maintenant, tu le sais. »`]},
  {t:`La parole donnée`,p:[
   `Elle a fermé le refuge pour la soirée et dressé la table pour vous deux : une soupe, du pain, deux bols.`,
   `Le témoin a parlé. De son plein gré, un matin, sans qu’on lui demande. Nadia vous le raconte, et sa voix, pour une fois, n’est pas égale.`,
   `« Je n’y croyais plus. Qu’on puisse obtenir la vérité sans faire peur. Je le disais, je le défendais, et au fond je n’y croyais plus. »`,
   `Elle pose sa main sur la vôtre, brièvement, fermement. « Je te donne ma parole. Je sais ce que ça pèse, c’est mon métier. Quoi qu’on dise de toi, je viendrai m’asseoir à ta table, à ta hauteur, et j’écouterai ta version en premier. »`]}
 ],
 r:{
  aveu:{t:`Parler en son nom`,p:[
   `Elle a rapproché sa chaise. À la même hauteur que la vôtre, toujours.`,
   `« J’apprends aux gens à dire « je » au lieu de « tu ». Je vais m’appliquer ma méthode. Je ressens du désir pour toi. Je ressens aussi de la joie quand tu entres, et de la paix quand tu restes. »`,
   `« Je ne te demande rien. Je ne chercherai pas à te convaincre ; convaincre est exactement ce que je me suis interdit. Si ta réponse est non, elle sera entendue une fois, et je ne te la ferai jamais répéter. Tu resteras mon tiers. »`]},
  rdv:{t:`La promenade de la Major`,p:[
   `Elle vous emmène marcher sur le parvis de la Major, au crépuscule, quand la pierre rayée devient rose.`,
   `Elle parle de sa grand-mère, conteuse à Tlemcen, qui disait qu’on ne ment pas à quelqu’un qu’on a fait rire. Elle vous fait rire.`,
   `Elle s’arrête. « J’aimerais t’embrasser. Est-ce que c’est aussi ce que tu veux ? » Elle ne s’approche qu’après le oui. Son baiser est profond, calme, sans la moindre hâte, et il vous laisse le souffle court.`]},
  nuit:{t:`L’appartement du Panier`,p:[
   `Trois pièces sous les toits du Panier : des tapis, des livres en deux langues, une lampe de cuivre.`,
   `« Je ne veux rien obtenir de toi. Je veux seulement te proposer. » Elle se tient à un pas, les mains ouvertes. « Je voudrais que tu restes cette nuit avec moi. Prends le temps de savoir ce que tu veux. Si c’est oui, dis-le. Et sache que tu pourras dire non à chaque instant, que je l’entendrai tout de suite, et que tu n’auras rien à m’expliquer. »`]},
  intime:[
   `Vous prenez le temps, et c’est oui. Elle sourit, lentement, de tout son visage, et franchit le dernier pas.`,
   `Elle vous déshabille sans hâte et se laisse déshabiller. Sa peau est brune, chaude, parfumée de fleur d’oranger. Elle a une façon de vous toucher qui écoute : sa paume s’arrête, attend, reprend. Elle dit ce qu’elle aime, à voix basse, dans votre cou, et quand vous dites ce que vous aimez elle répond « oui » comme une chose précieuse.`,
   `Rien n’est pris ; tout est donné, et rendu. Elle garde les yeux ouverts, vous aussi. Le plaisir monte par longues vagues patientes, et quand il se brise elle laisse échapper un cri bas, surpris, puis votre nom, deux fois. Elle rit doucement, le front contre le vôtre.`,
   `Elle reste ensuite étendue contre vous, sa jambe sur les vôtres, à tracer des cercles lents sur votre épaule. « Personne n’a rien gagné, dit-elle. Personne n’a rien perdu. Je ne savais plus que c’était possible, entre deux personnes. » Elle remonte le drap, et s’endort en vous tenant la main.`],
  tendre:[
   `Vous prenez le temps, et c’est oui. Elle sourit de tout son visage, franchit le dernier pas, et baisse la lampe de cuivre. Ce qui se donne ensuite reste entre vous.`,
   `Au matin, elle dort contre vous, sa main dans la vôtre.`],
  matin:{t:`Le thé du matin`,p:[
   `Elle prépare le thé à la menthe en le versant de haut, comme sa grand-mère, en peignoir, les cheveux dénoués.`,
   `« Je ne le cacherai pas, et je ne l’afficherai pas. Les témoins n’ont pas besoin de connaître ma vie. Toi, tu la connaîtras toute. »`,
   `Elle s’assoit en face de vous, à la même hauteur. « Je te reposerai la question. Pas par inquiétude : parce qu’un oui d’hier n’est pas un oui d’aujourd’hui. Et je voudrais que tu me la poses aussi. C’est comme ça que je sais aimer. »`]},
  refus:`Elle incline la tête. « Merci. C’est entendu, et je ne te le ferai pas redire. » Sa voix est restée égale, et chaude. « Je suis touchée que tu aies répondu franchement. Rien ne bouge autour de cette table. Tu es toujours mon tiers. »`,
  retrait:`Elle vous écoute sans vous interrompre, jusqu’au bout. « Tu retires ton accord. Je l’entends, entièrement. » Elle pose sa main à plat sur la table. « Je ne te demanderai pas pourquoi. Je te dis seulement que la chaise en face de moi reste la tienne. »`,
  limite:`« Tu voulais que j’utilise ses dettes contre un témoin. » Elle retire sa main. « Tu sais ce que cela m’a coûté. Je ne peux pas partager ma vie avec toi. C’est fini. »`
 },
 adieu:`Nadia Belvédère a confié le refuge des témoins à Éva Sormiou et quitté le quai de la Major pour Montréal. Sur la table ronde, deux chaises à la même hauteur et une carte : « Je ne négocie pas sous la contrainte. Aucune de mes paroles n’a été arrachée. »`
},
P19:{
 f:[
  {t:`La ronde`,p:[
   `Victor Cap fait sa ronde dans le hall de la tour, les mains dans le dos. Carrure d’armoire, uniforme impeccable, un regard qui a tout vu et qui n’en dit rien.`,
   `« Vous avez un badge ? Non. Bon. » Il ne vous chasse pas. « Marche avec moi. Si tu marches avec moi, tu es avec la sécurité, donc tu es en règle. »`,
   `Il parle peu. Il vous nomme ses collègues en passant : Sélim, qui a un bébé ; Carole, qui fait des nuits doubles ; Momo, qui a peur des chiens et qui garde le chenil.`,
   `« Sept personnes. Je sais ce que chacune a dans son frigo. C’est ça, mon poste. La tour, je m’en fous. Reviens, je fais le café à quatorze heures. »`]},
  {t:`Le rapport`,p:[
   `Il a une copie du rapport dans sa poche de poitrine, pliée en quatre, usée aux plis.`,
   `« Il est remonté. Avec mon nom dessus, pas le leur. S’il y a des suites, elles sont pour moi. C’était le but. »`,
   `Il boit son café, debout. « Sélim a signé son bail pour la naissance du petit. S’il perd ce poste, il perd ses bras, au sens propre. Je ne pouvais pas le laisser signer ce rapport. »`,
   `Il vous regarde, longuement. « Tu l’as porté en main propre. Tu aurais pu le lire, le vendre. Tu ne l’as pas fait. » Il vous tend une tasse. « Je ne dis pas merci souvent. Merci. »`]},
  {t:`L’ordre de mars`,p:[
   `Il s’est assis sur un banc du hall, ce qu’il ne fait jamais en service. Il a ôté sa casquette.`,
   `« En mars, il y avait un squat dans l’aile nord. Des familles. Trente personnes, des gosses. On m’a donné l’ordre de vider, à l’aube, avec les matraques électriques. Par radio. Pas d’écrit. »`,
   `« J’ai demandé l’écrit. On m’a dit qu’il n’y en aurait pas. J’ai dit : alors il n’y a pas d’ordre. J’ai posé ma matraque sur la table. Les six autres ont posé la leur. Je ne leur avais rien demandé. »`,
   `« J’ai fait vingt ans d’armée avant ça. J’ai obéi à des choses dont je ne parlerai pas. Je sais exactement à quoi ressemble un ordre qu’on n’ose pas écrire. Je n’en exécuterai plus un seul. »`]},
  {t:`Le huitième`,p:[
   `Il sort de son casier un brassard de l’équipe, sans grade, et vous le met dans la main.`,
   `« On est sept. Tu fais le huitième. Tu n’es pas sur le planning, tu n’es pas payé, et officiellement tu n’existes pas. »`,
   `« Ça veut dire que si tu as un problème dans ce quartier, il y a sept personnes en uniforme qui regarderont ailleurs au bon moment, ou qui regarderont de très près, selon ce qu’il te faut. »`,
   `Il ajoute, plus bas : « Et ça veut dire que s’il m’arrive quelque chose, c’est toi qui vas voir Sélim, Carole, Momo et les autres. Tu leur diras que j’ai fait ce que j’avais à faire. Ils te croiront. »`]},
  {t:`Le repas de l’équipe`,p:[
   `Il vous emmène au repas de fin de mois, dans le local du sous-sol. Sept gardes, des barquettes, un gâteau de Carole. On vous fait une place sans poser de question.`,
   `Il ne parle presque pas. Il vous regarde rire avec eux, et quelque chose de son visage se défait, se repose.`,
   `En remontant, dans l’escalier de service, il s’arrête. « Je n’ai pas de famille. J’ai eux. Maintenant j’ai toi aussi. Je ne sais pas le dire mieux. »`,
   `Il vous serre l’épaule, une seule fois, d’une main énorme et précautionneuse. « Je suis de ton côté. Pas celui de la tour, pas celui du règlement. Le tien. Je ne change pas d’avis sur ces choses-là. »`]}
 ],
 r:{
  aveu:{t:`Fin de service`,p:[
   `Il s’est changé. En civil, il a l’air plus grand encore, et moins sûr de lui.`,
   `« Je ne suis pas un parleur. Je vais faire court. » Il cherche, la mâchoire serrée. « Je pense à toi. Pendant les rondes. Ça ne m’était pas arrivé depuis longtemps, de penser à quelqu’un pendant une ronde. »`,
   `« Tu me plais. J’ai du désir, et du respect, et je ne sépare pas les deux. Si c’est non, tu le dis. Je sais entendre un non, je ne suis pas de ceux qui insistent. Le brassard reste à toi. »`]},
  rdv:{t:`Le terrain de boules`,p:[
   `Il vous emmène, à votre surprise, sur un terrain de pétanque derrière la gare, où de vieux messieurs le saluent par son prénom.`,
   `Il joue admirablement et vous laisse gagner un point sur deux avec une mauvaise foi touchante. Il sourit. C’est un événement.`,
   `À la nuit, sous un platane : « J’aimerais t’embrasser. Dis-moi si tu veux. » Vous voulez. Il se penche, et cet homme taillé pour barrer des portes vous embrasse avec une retenue, une douceur, qui vous désarment complètement.`]},
  nuit:{t:`Le deux-pièces de la Belle de Mai`,p:[
   `Chez lui, tout est rangé au cordeau : un lit fait au carré, une étagère de romans policiers, une photo de sept personnes en uniforme qui font les idiots.`,
   `« Je suis grand, je suis lourd, et j’ai été entraîné à des choses dures. Je le sais. » Il garde ses distances, exprès. « Je ne ferai rien que tu ne veuilles pas. Je te demande si tu veux rester. Si tu dis oui et qu’ensuite tu dis non, j’arrête dans la seconde. Tu as ma parole, et tu sais ce qu’elle vaut. »`]},
  intime:[
   `Vous dites oui, et vous faites vous-même le pas qui vous sépare. Il laisse échapper un long souffle, comme un homme qui pose enfin son barda.`,
   `Il vous laisse mener, d’abord, attentif à ne jamais vous surplomber. Ses mains immenses sont d’une prudence bouleversante ; elles tremblent quand elles se posent sur vous. Vous lui montrez qu’il n’a pas à avoir peur de sa force, et il vous croit, peu à peu. Sous l’uniforme, il y a un corps massif, couturé de vieilles cicatrices qu’il vous laisse toucher sans les expliquer.`,
   `Il ne dit presque rien. Il vous regarde, il vérifie d’un haussement de sourcils, il attend votre signe. Et puis la retenue cède, sans jamais devenir brusque : il vous enveloppe, vous tient, et c’est comme être à l’abri au milieu d’une tempête que l’on a soi-même appelée. Quand il se laisse enfin aller, c’est avec un grondement sourd, le visage enfoui contre vous.`,
   `Il vous garde ensuite contre son torse, un bras autour de vous, immobile et chaud comme une pierre au soleil. « Je ne monte pas la garde, là, dit-il au bout d’un long moment. C’est la première nuit depuis des années. » Il s’endort, et son bras ne se desserre pas.`],
  tendre:[
   `Vous dites oui, et vous faites vous-même le pas qui vous sépare. Il laisse échapper un long souffle, comme un homme qui pose enfin son barda, et éteint le plafonnier. La suite n’est dans aucun rapport.`,
   `Au matin, il dort, un bras autour de vous, et pour la première fois depuis des années il ne monte pas la garde.`],
  matin:{t:`Prise de poste`,p:[
   `Il est levé à cinq heures, rasé, en uniforme. Il a fait du café et l’a posé près du lit, avec deux sucres, parce qu’il a remarqué.`,
   `« L’équipe va le savoir. Je ne leur cache rien. Ils ne diront rien à personne, et Carole va te faire un gâteau. »`,
   `Il s’assoit au bord du lit, qui penche. « Je ne suis pas compliqué. Je suis fidèle, je suis à l’heure, et je me mets entre les gens que j’aime et ce qui leur veut du mal. C’est tout ce que j’ai. » Il effleure votre joue du dos des doigts. « C’est à toi, si tu en veux. »`]},
  refus:`Il hoche la tête, une fois. « Reçu. » Il n’y a ni dureté ni reproche. « Merci d’avoir été net. » Il remet sa casquette. « Ça ne change rien au reste. Tu fais toujours le huitième. Café à quatorze heures. »`,
  retrait:`Il reste immobile un moment. « Tu arrêtes. » Il opine. « J’avais donné ma parole. Je la tiens. » Sa voix est un peu plus rauque. « Tu gardes le brassard. Je suis toujours de ton côté. »`,
  limite:`« Tu voulais que j’exécute cet ordre-là. Par la force, sur des familles. » Il se redresse de toute sa taille. « Je ne partage pas mon lit avec quelqu’un qui me demande ça. Terminé. »`
 },
 adieu:`Victor Cap a remis sa démission écrite, datée, signée, et quitté la tour avec son casier vidé. On le dit gardien d’un refuge de montagne dans le Queyras. Son équipe a gardé son mot au vestiaire : « Je n’obéis pas aux ordres qu’on n’ose pas écrire, ni aux menaces. Veillez les uns sur les autres. »`
},
P20:{
 f:[
  {t:`Le poteau`,p:[
   `Anaïs Crau est à six mètres du sol, accrochée à un poteau par un harnais, une pince entre les dents. Elle vous aperçoit et agite la main, ce qui la fait tourner sur elle-même.`,
   `« Bouge pas, j’arrive ! » Elle descend en trois gestes. Vingt-sept ans, des taches de rousseur, les doigts noirs de graisse. « Tu as vu ? Le transfo du haut. Je l’ai réveillé. Il boudait depuis janvier. »`,
   `Elle parle des relais comme de bêtes qu’on apprivoise. « Les gens croient que le courant appartient à celui qui envoie la facture. Le courant appartient à celui qui monte au poteau. »`,
   `Elle vous fourre une barre de nougat dans la main. « Reviens demain, je fais le toit de l’école. On voit la mer et c’est strictement interdit. »`]},
  {t:`La lumière du quartier`,p:[
   `Vingt et une heures. Elle a les deux mains sur un disjoncteur gros comme une valise, et tout le quartier retient son souffle aux fenêtres.`,
   `« Trois. Deux. Un. » Elle enclenche. Les rues s’allument, une à une, jusqu’en haut de la colline. Des gens applaudissent sur les balcons. Elle lève les deux poings.`,
   `Elle se retourne vers vous, en larmes et hilare. « Tu as vu ça ? TU AS VU ÇA ? Ce n’est à personne ! C’est à eux ! Il n’y a pas un compteur dessus ! »`,
   `« Je n’y serais pas arrivée sans toi. Ne dis pas le contraire, je suis électricienne, je sais ce qui fait passer le courant. »`]},
  {t:`L’offre`,p:[
   `Elle est assise sur le rebord du toit, les jambes dans le vide, et pour une fois elle ne gigote pas.`,
   `« L’opérateur m’a convoquée, l’an dernier. Bureau au trentième. Ils m’ont proposé un poste : cheffe de secteur. Le triple de ce que je gagne. Il fallait juste que je leur cède les plans des relais libres. Pour les « intégrer ». »`,
   `« Ma mère est sous bail. Avec ce salaire, je la rachetais en deux ans. J’ai pleuré dans l’ascenseur en redescendant. »`,
   `« J’ai dit non. Un réseau unique, c’est quelqu’un qui peut tout éteindre. Ma mère m’a dit que j’avais bien fait. Elle a dit : je préfère être locataire dans une ville allumée. Je ne sais pas si elle le pensait. Je vis avec ça. »`]},
  {t:`La clé du coffret`,p:[
   `Elle détache de son mousqueton une clé triangulaire et la lance ; vous la rattrapez.`,
   `« Clé de coffret. Ça ouvre tous les relais du quartier. Il y en a quatre en circulation : moi, Samir, la présidente de la coopé, et maintenant toi. »`,
   `« Si un soir tout tombe et que je suis coincée quelque part, tu sais où est le disjoncteur. Tu comptes jusqu’à trois, comme moi. C’est important de compter, ça laisse aux gens le temps d’espérer. »`,
   `Elle redevient sérieuse, ce qui lui va étrangement bien. « Je ne fais pas confiance facilement, j’ai juste l’air. Toi, c’est fait. »`]},
  {t:`Le toit de l’école`,p:[
   `Elle a monté des coussins, une guirlande d’ampoules branchée directement sur le relais, et deux sodas.`,
   `« Inauguration officielle du relais numéro cinq. Présents : toi, moi, et un goéland qui n’a pas été invité. »`,
   `Elle appuie sur un interrupteur. Sur la façade de l’école, des ampoules dessinent, en lettres maladroites, vos deux initiales. « J’ai mis trois nuits. Ne te moque pas, la soudure du milieu a failli me tuer. »`,
   `Elle vous donne un coup d’épaule. « Tu fais partie du réseau, voilà. Chez nous ça veut dire qu’on ne te laisse jamais dans le noir. Jamais. Je monte au poteau en pleine nuit s’il le faut. Je l’ai déjà fait pour moins que ça. »`]}
 ],
 r:{
  aveu:{t:`Court-circuit`,p:[
   `Elle ouvre la bouche, la referme, recommence. Anaïs ne manque jamais de mots.`,
   `« OK. Bon. Je vais le dire mal. Quand tu es là, je fais des erreurs de câblage. Moi ! J’ai inversé deux phases hier parce que tu avais ri. C’est dangereux, tu es un danger public. »`,
   `Elle rit, puis ne rit plus. « Tu me plais. Beaucoup. J’ai envie de toi et j’ai envie de te montrer tous mes toits. Si c’est non, c’est non, je survivrai, je suis isolée double. Et tu gardes la clé du coffret, ça n’a rien à voir. »`]},
  rdv:{t:`Le château d’eau`,p:[
   `Elle vous fait grimper, au bout de sa corde, au sommet d’un château d’eau désaffecté. C’est le point le plus haut du quartier.`,
   `De là-haut, elle vous montre ses relais un par un, des points de lumière qu’elle nomme comme des étoiles. Elle a apporté des pêches. Le jus coule sur ses poignets.`,
   `Elle se tait, ce qui est rare, et vous regarde. « Je peux t’embrasser ? Dis oui ou non, je ne devine pas. » Vous dites oui. Elle a un goût de pêche, elle rit dans le baiser, et elle vous tient par le harnais pour être sûre que vous ne tombiez pas.`]},
  nuit:{t:`L’atelier sous les toits`,p:[
   `Elle habite un atelier encombré de bobines et de plantes, avec un lit en mezzanine sous une guirlande qu’elle a soudée elle-même.`,
   `« J’ai l’air de foncer partout, mais là je ne veux pas foncer. » Elle se tord les mains, noires de graisse, les essuie sur sa salopette. « J’aimerais que tu restes. J’ai envie de toi, voilà, c’est dit. Mais seulement si toi aussi. Et tu peux dire stop quand tu veux, je coupe tout, comme un disjoncteur. Promis. »`]},
  intime:[
   `Vous dites oui. Elle pousse un cri de joie, se reprend, rougit jusqu’aux oreilles, et vous entraîne par l’échelle de la mezzanine.`,
   `Elle baisse la guirlande au plus doux : une lueur d’ambre. Elle est toute en angles vifs et en chaleur, avec des taches de rousseur jusque sur les épaules, et elle se laisse découvrir en riant, puis sans plus rire du tout. Elle est curieuse, directe, elle demande : « Comme ça ? Plus doucement ? » et s’applique avec un sérieux qui vous fait fondre.`,
   `Elle vous guide aussi, sans fausse gêne, et s’émerveille tout haut de ce qu’elle ressent. Ses mains de monteuse, fortes et précises, se font légères. Tout s’accorde, peu à peu, comme deux phases enfin en ordre, et quand le courant passe vraiment elle s’accroche à vous, le souffle coupé, les yeux grands ouverts, en murmurant votre nom comme une découverte.`,
   `Vous restez enlacés sous la guirlande. Elle a la tête sur votre poitrine et trace du doigt des schémas sur votre peau. « Ça, dit-elle, ça ne se facture pas, ça ne se coupe pas, et ça n’appartient à aucun opérateur. » Elle bâille. « Meilleur raccordement de ma vie. »`],
  tendre:[
   `Vous dites oui. Elle pousse un cri de joie, rougit jusqu’aux oreilles, vous entraîne par l’échelle de la mezzanine et baisse la guirlande jusqu’au noir. Ce courant-là ne passe par aucun compteur.`,
   `Au matin, vous êtes enlacés sous la guirlande éteinte, sa tête sur votre poitrine.`],
  matin:{t:`Remise sous tension`,p:[
   `Elle dégringole l’échelle en chaussettes, met de l’eau à chauffer sur un réchaud qu’elle a manifestement modifié, et chante faux.`,
   `« Samir va le deviner tout de suite, il lit les gens comme des schémas. Je m’en fiche. Je suis contente. Ça se voit ? Ça doit se voir du château d’eau. »`,
   `Elle remonte avec deux tasses, s’assoit en tailleur sur le lit. « Je ne te branche sur rien de permanent, hein. Pas de monopole. Tu vas, tu viens. Mais chez moi il y aura toujours de la lumière allumée pour toi. C’est ma seule spécialité, et je suis très forte. »`]},
  refus:`« Ah. OK. » Elle souffle sur sa frange. « Bon, ça pique deux secondes. Voilà, c’est passé. » Elle sourit vraiment. « Merci de pas m’avoir laissée dans le noir. On change rien : demain, toit de l’école, tu amènes les sodas. »`,
  retrait:`Elle se fige, puis hoche la tête. « Tu coupes. » Elle inspire. « D’accord. J’avais dit comme un disjoncteur, c’est valable dans les deux sens. » Elle vous donne un petit coup d’épaule. « Tu restes sur le réseau. Ça, c’est une autre ligne. »`,
  limite:`« Tu voulais que je vende la ligne à l’opérateur. » Elle recule. « J’ai refusé ça pour ma mère. Je ne peux pas être avec toi. Je coupe. »`
 },
 adieu:`Anaïs Crau a laissé la clé du coffret à la coopérative et rejoint un collectif de relais libres dans les Cévennes. Sur le toit de l’école, la guirlande dessine encore un mot : « Je ne vends pas la lumière. Je ne reste pas où l’on me menace. Rallumez sans moi. »`
}
};
if(typeof module!=='undefined'&&module.exports)module.exports=SCENES;
else root.__SOMA_BONDS79_SCENES__=SCENES;
})(typeof window!=='undefined'?window:globalThis);
