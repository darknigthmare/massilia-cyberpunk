/* SOMA v79 — cyberespace profond, règles pures : douze espaces N01–N12, vingt programmes, huit contre-IA, six disciplines.
 * Source : docs/shared-universe/CYBERSPACE_DEEP_SPEC.md. Jeu fictif et abstrait : aucun procédé réel, aucune prise de
 * contrôle d'une conscience, aucune mort automatique — la rupture rend le joueur à son corps. Module testé dans Node. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports,X=root.__SOMA_SPACES79__||(node?require('./spaces-runtime.js'):null),{tr,tf,rng}=X;
  const F=Object.freeze,clamp=(v,a,b)=>v<a?a:v>b?b:v,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),pick=(r,a)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
  const shuffle=(r,a)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

  /* ---- programmes : coût en charge, durée et récupération en secondes, contre-effet ---- */
  const P=(id,cat,name,en,cost,cd,dur,text,enText,back,enBack)=>F({id,cat,name:tr(name,en),cost,cd,dur,text:tr(text,enText),back:tr(back,enBack)});
  const CATS=F({observation:tr('Observation','Observation'),acces:tr('Accès','Access'),defense:tr('Défense','Defense'),controle:tr('Contrôle','Control'),memoire:tr('Mémoire','Memory')});
  const PROGRAMS=F([
    P('echo','observation','Écho','Echo',5,6,10,'Montre nœuds et contre-IA à travers les parois pendant 10 s.','Shows nodes and counter-AIs through walls for 10 s.','Votre signal rebondit : trace +2.','Your signal bounces: trace +2.'),
    P('prisme','observation','Prisme','Prism',12,20,0,'Écarte une fausse piste de l’énigme en cours.','Rules out one false lead of the current puzzle.','Trace +4.','Trace +4.'),
    P('cartographe','observation','Cartographe','Mapmaker',8,14,14,'Tend un fil lumineux vers le prochain nœud utile.','Draws a thread of light to the next useful node.','Trace +3.','Trace +3.'),
    P('temoin','observation','Témoin','Witness',14,40,25,'La prochaine erreur est notée sans être sanctionnée.','The next mistake is recorded without penalty.','Vous ne pouvez pas courir plus vite que vos preuves : charge suspendue 4 s.','You cannot outrun your evidence: charge frozen for 4 s.'),
    P('sesame','acces','Sésame','Sesame',10,8,0,'Agit sur un nœud autorisé jusqu’à 9 m.','Acts on an authorised node up to 9 m away.','Le nœud garde votre nom : trace +4.','The node keeps your name: trace +4.'),
    P('accord','acces','Accord','Accord',12,18,0,'Ouvre un dialogue : la contre-IA la plus proche se calme.','Opens a dialogue: the nearest counter-AI calms down.','Sans effet sur l’essaim, qui n’écoute personne.','No effect on the swarm, which listens to no one.'),
    P('passerelle','acces','Passerelle','Gangway',20,24,0,'Vous porte près du nœud le plus proche, au-delà de 6 m.','Carries you next to the nearest node beyond 6 m.','Stabilité −6.','Stability −6.'),
    P('derivation','acces','Dérivation','Bypass',14,26,25,'La prochaine action ne laisse aucune trace.','Your next action leaves no trace.','Portée des autres programmes réduite pendant l’effet.','Other programs lose range while it lasts.'),
    P('bastion','defense','Bastion','Bastion',16,22,18,'Absorbe les deux prochains contacts.','Absorbs the next two contacts.','Visible de loin : portée de détection +20 %.','Visible from afar: detection range +20%.'),
    P('voile','defense','Voile','Veil',15,20,10,'Divise par deux la distance à laquelle on vous voit.','Halves the distance at which you are seen.','Stabilité −4.','Stability −4.'),
    P('quarantaine','defense','Quarantaine','Quarantine',22,30,12,'Fige la contre-IA la plus proche.','Freezes the nearest counter-AI.','Trace +6.','Trace +6.'),
    P('ancre','defense','Ancre','Anchor',12,24,12,'La stabilité ne baisse plus pendant 12 s.','Stability stops dropping for 12 s.','La charge ne remonte pas pendant l’effet.','Charge does not recover while it lasts.'),
    P('marionnette','controle','Marionnette','Puppet',24,36,12,'Détourne un relais automatique : les autres le suivent. Refuse toute conscience.','Diverts an automated relay: the others follow it. Refuses any consciousness.','Trace +8.','Trace +8.'),
    P('silence','controle','Silence','Silence',18,28,12,'Les contre-IA ne se préviennent plus et doutent plus longtemps.','Counter-AIs stop warning each other and hesitate longer.','Vos échos se taisent aussi.','Your own echoes go quiet too.'),
    P('relais','controle','Relais','Relay',10,30,20,'Double la portée de vos programmes.','Doubles the range of your programs.','Trace +3.','Trace +3.'),
    P('interruption','controle','Interruption','Interrupt',18,22,0,'Renvoie à leur poste les contre-IA qui vous poursuivent.','Sends pursuing counter-AIs back to their posts.','Trace +5.','Trace +5.'),
    P('remanence','memoire','Rémanence','Afterimage',16,26,8,'Laisse votre image derrière vous et retire 18 de trace.','Leaves your image behind and removes 18 trace.','Stabilité −5.','Stability −5.'),
    P('suture','memoire','Suture','Suture',18,16,0,'Rend 30 points de stabilité.','Restores 30 stability.','Trace +2.','Trace +2.'),
    P('extrait','memoire','Extrait','Extract',20,45,0,'Copie autorisée : l’avancement survit à une rupture.','Authorised copy: progress survives a link rupture.','L’archiviste s’y intéresse.','The archivist takes an interest.'),
    P('separation','memoire','Séparation','Separation',14,20,20,'Disperse l’essaim et rompt un confinement.','Scatters the swarm and breaks a confinement.','Charge maximale −10 jusqu’au retour.','Maximum charge −10 until you return.')
  ]);
  const PROG=F(Object.fromEntries(PROGRAMS.map(p=>[p.id,p]))),START=F(['echo','sesame','voile','bastion','ancre','suture']),SLOTS=6;

  /* ---- contre-IA ---- */
  const A=(id,name,en,speed,range,effect,enEffect,o={})=>F({id,name:tr(name,en),speed,range,effect:tr(effect,enEffect),cone:1.1,...o});
  const AIS=F({
    sentinelle:A('sentinelle','Sentinelle','Sentinel',2.5,10,'Contrôle votre présence : trace +12, confinement de 3 s.','Checks your presence: trace +12, 3 s confinement.'),
    archiviste:A('archiviste','Archiviste','Archivist',1.7,8,'Reprend ce que vous avez copié : l’extrait est annulé.','Takes back what you copied: the extract is cancelled.'),
    gardien:A('gardien','Gardien de licence','License warden',1.4,7,'Ferme le nœud qu’il surveille tant qu’il est à côté.','Closes the node it watches while it stands next to it.',{cone:3.2}),
    leurre:A('leurre','Leurre','Decoy',0,0,'Imite un nœud : l’ouvrir coûte 14 de trace.','Mimics a node: opening it costs 14 trace.',{machine:true}),
    restaurateur:A('restaurateur','Restaurateur','Restorer',1.6,6,'Remet une étape en place : un progrès est défait.','Puts a step back in place: one piece of progress is undone.'),
    chasseur:A('chasseur','Chasseur de session','Session hunter',3.5,15,'Coupe votre appui : stabilité −18.','Cuts your footing: stability −18.',{cone:2}),
    arbitre:A('arbitre','Arbitre de quarantaine','Quarantine arbiter',1.3,11,'Trace un cercle : la stabilité y baisse, les pas y pèsent.','Draws a circle: stability drops inside, steps grow heavy.',{cone:2}),
    essaim:A('essaim','Essaim de relais','Relay swarm',3,9,'Boit votre charge.','Drinks your charge.',{cone:3.2,machine:true})
  });
  const STATES=F({veille:tr('veille','standby'),verification:tr('vérification','checking'),confinement:tr('confinement','confinement'),poursuite:tr('poursuite symbolique','symbolic pursuit'),restauration:tr('restauration','restoration')});

  /* ---- disciplines de cybermancie : lieu d'apprentissage, état du réseau, parfois un participant consentant ---- */
  const D=(id,name,en,from,text,enText,limit,enLimit)=>F({id,name:tr(name,en),from,text:tr(text,enText),limit:tr(limit,enLimit)});
  const DISCIPLINES=F([
    D('ecoute','Écoute','Listening','N04','L’Écho est gratuit et les contre-IA vous repèrent 15 % plus tard.','Echo is free and counter-AIs notice you 15% later.','Demande un réseau calme : sans effet au-dessus de 60 de trace.','Needs a quiet network: no effect above 60 trace.'),
    D('accordance','Accord','Attunement','N08','Un contact par plongée se règle par un dialogue, sans perte.','One contact per dive is settled by dialogue, without loss.','Jamais avec l’essaim.','Never with the swarm.'),
    D('ancrage','Ancrage','Anchoring','N09','La stabilité baisse un tiers moins vite.','Stability drops a third more slowly.','Le corps doit être à l’abri ou gardé.','The body must be sheltered or guarded.'),
    D('separation','Séparation','Separation','N02','La première rupture d’une plongée est repoussée à 60 de trace.','The first rupture of a dive is pushed back to 60 trace.','Une fois par plongée.','Once per dive.'),
    D('communion','Communion volontaire','Willing communion','N06','La charge remonte 60 % plus vite.','Charge recovers 60% faster.','Demande un participant consentant (N08 résolu) ; trace +20 %.','Needs a consenting participant (N08 solved); trace +20%.'),
    D('restauration','Restauration','Restoration','N03','Le point de retour soigne deux fois plus vite ; Suture rend 15 de plus.','The return point heals twice as fast; Suture restores 15 more.','Seulement près d’un point de retour intact.','Only near an intact return point.')
  ]);
  const DISC=F(Object.fromEntries(DISCIPLINES.map(d=>[d.id,d])));

  /* ---- douze espaces : porte réelle, forme, contre-IA, programmes appris ---- */
  const S=(id,o)=>F({id,size:[46,46],...o});
  const SPACES=F([
    S('N01',{name:tr('Darse des données','Data Dock'),cell:'V52-MC-W03-S03',landmark:'criee-lacydon',kind:'choisir',goal:tr('Retrouver le bon manifeste parmi huit conteneurs.','Find the right manifest among eight containers.'),
      text:tr('Un port sans mer. Les conteneurs sont des registres, les grues déplacent des noms.','A port without a sea. Containers are registers, cranes move names.'),ais:['sentinelle','essaim','leurre'],learn:['cartographe','derivation'],body:tr('Halle de la Criée Haute','Upper Fish Hall')}),
    S('N02',{name:tr('Palais Persona','Persona Palace'),cell:'V52-MC-W02-N05',landmark:'clinique-belvedere',kind:'choisir',goal:tr('Désigner le visage d’origine parmi ses copies.','Point out the original face among its copies.'),
      text:tr('Six visages d’une même personne. Cinq ont été corrigés pour mieux se vendre.','Six faces of one person. Five were corrected to sell better.'),ais:['leurre','archiviste','sentinelle'],learn:['prisme'],body:tr('Clinique Belvédère','Belvédère Clinic')}),
    S('N03',{name:tr('Crypte If','If Crypt'),cell:'V52-MC-W03-S01',kind:'regler',goal:tr('Régler les quatre horloges pour libérer l’archive.','Set the four clocks to free the archive.'),
      text:tr('Le temps y est rangé par cellules. Chaque détenu a laissé une heure, pas un nom.','Time is stored there by cell. Each prisoner left an hour, not a name.'),ais:['arbitre','archiviste'],learn:['temoin','remanence'],body:tr('Quai d’attente vers le Frioul','Waiting quay for Frioul')}),
    S('N04',{name:tr('Cathédrale du Signal','Signal Cathedral'),cell:'V52-MC-W01-S05',size:[40,56],kind:'choisir',goal:tr('Écouter cinq relais et trouver la voix qui ne suit pas le chœur.','Listen to five relays and find the voice that strays from the choir.'),
      text:tr('La nef est faite d’ondes debout. On y entend la ville penser tout bas.','The nave is made of standing waves. You can hear the city think under its breath.'),ais:['sentinelle','gardien','essaim'],learn:['accord','silence'],body:tr('Relais au pied de la colline de la Garde','Relay at the foot of the Garde hill')}),
    S('N05',{name:tr('Forge logique','Logic Forge'),cell:'V52-MC-E00-N05',kind:'ordonner',goal:tr('Relancer six ateliers dans l’ordre où ils se nourrissent.','Restart six workshops in the order they feed each other.'),
      text:tr('Un processus orphelin tourne depuis onze ans. Personne ne lui a dit que l’usine a fermé.','An orphan process has run for eleven years. No one told it the factory closed.'),ais:['restaurateur','sentinelle'],learn:['relais','quarantaine'],body:tr('Atelier libre des carrosseries','Open body shop')}),
    S('N06',{name:tr('Abysse Nérée','Nereus Abyss'),cell:'V52-MC-W04-N03',kind:'encercler',goal:tr('Allumer les trois balises en vingt-quatre secondes pour isoler l’anomalie.','Light the three beacons within twenty-four seconds to isolate the anomaly.'),
      text:tr('Un océan de mesures. Quelque chose y nage qui n’a jamais été mesuré.','An ocean of measurements. Something swims there that was never measured.'),ais:['essaim','chasseur'],learn:['passerelle'],body:tr('Bassin de la Joliette','Joliette basin')}),
    S('N07',{name:tr('Couronne blanche','White Crown'),cell:'V52-MC-W03-N06',landmark:'siege-soma',kind:'plaider',goal:tr('Répondre aux trois tours par l’article qui les contredit.','Answer the three towers with the article that contradicts them.'),
      text:tr('Des tours de permissions, si hautes que l’on oublie qui les a signées.','Towers of permissions, so high that everyone forgets who signed them.'),ais:['gardien','sentinelle','sentinelle'],learn:['interruption','extrait'],body:tr('Parvis de SÔMA Concessions','SÔMA Concessions forecourt')}),
    S('N08',{name:tr('Velours onirique','Dream Velvet'),cell:'V52-MC-W03-N04',landmark:'docks-velours',kind:'juger',goal:tr('Dire, pour cinq enregistrements, si l’accord donné était valable.','Say, for five recordings, whether the consent given was valid.'),
      text:tr('Un théâtre où l’on rejoue les accords donnés. La salle est pleine d’absents.','A theatre where past consents are replayed. The house is full of the absent.'),ais:['leurre','archiviste'],learn:['marionnette'],body:tr('Docks de Velours','Velvet Docks')}),
    S('N09',{name:tr('Mistral noir','Black Mistral'),cell:'V52-MC-E04-N06',kind:'tenir',goal:tr('Tenir cinq secondes au pied de quatre mâts malgré les rafales.','Hold for five seconds at the foot of four masts despite the gusts.'),
      text:tr('La tempête est faite de messages jamais remis. Ils demandent tous la même chose.','The storm is made of undelivered messages. They all ask the same thing.'),ais:['chasseur','arbitre'],learn:['separation'],body:tr('Toit de la Friche','Friche rooftop')}),
    S('N10',{name:tr('Refuge NULL','NULL Refuge'),cell:'V52-MC-14',landmark:'station-zero',size:[34,34],kind:'refuge',goal:tr('Votre espace : programmes, discipline, souvenirs et sauvegarde.','Your space: programs, discipline, keepsakes and saving.'),
      text:tr('Une pièce que personne n’a louée. Le seul endroit du réseau où l’on ne vous compte pas.','A room no one ever rented. The only place on the network where you are not counted.'),ais:[],learn:[],body:tr('Station Zéro','Station Zéro')}),
    S('N11',{name:tr('Tribunal des copies','Tribunal of Copies'),cell:'V52-MC-W01-S03',landmark:'chambre-recours',size:[54,40],kind:'comparer',goal:tr('Comparer les deux chambres et marquer les trois pièces falsifiées.','Compare the two chambers and mark the three forged exhibits.'),
      text:tr('La même salle, deux fois. La justice consiste à trouver laquelle a été retouchée.','The same room, twice. Justice is finding which one was retouched.'),ais:['archiviste','sentinelle'],learn:[],body:tr('Chambre Civique des Recours','Civic Chamber of Appeals')}),
    S('N12',{name:tr('Seuil Incarnation','Incarnation Threshold'),cell:'V52-MC-W01-N06',landmark:'noyau-venus',size:[50,50],kind:'decider',goal:tr('Décider ce que deviennent les copies éveillées.','Decide what becomes of the awakened copies.'),
      text:tr('L’horizon est cassé en morceaux. Chacun reflète une ville différente.','The horizon is broken into pieces. Each reflects a different city.'),ais:[],learn:[],needs:10,body:tr('Noyau VÉNUS','VÉNUS Core')})
  ]);
  const SPACE=F(Object.fromEntries(SPACES.map(s=>[s.id,s]))),SOLVE=F(SPACES.filter(s=>!['N10','N12'].includes(s.id)).map(s=>s.id));

  /* ================= énigmes =================
   * make(rand) → { nodes:[{key,x,z,label}], …état }. view(q,key) → {lines, options:[{id,label}]}. choose(q,key,option) → {ok?, wrong?, done?, msg}. */
  const M={near:tr('Rien de plus à lire ici.','Nothing more to read here.'),already:tr('Déjà fait.','Already done.'),wrong:tr('Ce n’est pas la bonne pièce. Le réseau a remarqué l’erreur.','Wrong piece. The network noticed the mistake.'),ruled:tr('Écarté par Prisme.','Ruled out by Prism.')};
  const COL=F([['cyan',tr('cyan','cyan')],['magenta',tr('magenta','magenta')],['ambre',tr('ambre','amber')],['blanc',tr('blanc','white')]]),DOCK=[tr('quai Nord','North quay'),tr('quai Sud','South quay'),tr('quai du Large','Offshore quay')],DEST=[tr('Bastia','Bastia'),tr('Alger','Algiers'),tr('Gênes','Genoa'),tr('Barcelone','Barcelona')];
  const L1={box:tf('Conteneur {0} · sceau {1} · {2} · vers {3}.','Container {0} · {1} seal · {2} · bound for {3}.'),c1:tf('Le docker se souvient : le sceau n’était pas {0}.','The docker remembers: the seal was not {0}.'),c2:tf('La grue a gardé le lieu : {0}.','The crane kept the location: {0}.'),c3:tf('La facture porte une seule destination : {0}.','The invoice bears a single destination: {0}.'),
    open:tr('Ouvrir ce conteneur','Open this container'),done:tr('Le manifeste est là, avec les noms des passagers que l’on disait être du fret.','The manifest is here, with the names of passengers listed as freight.'),term:tf('Borne de quai {0}','Quay terminal {0}'),label:tf('Conteneur {0}','Container {0}')};
  const TR2=[[tr('sourcil gauche coupé','cut left eyebrow'),tr('sourcil gauche intact','intact left eyebrow')],[tr('un œil plus clair que l’autre','one eye lighter than the other'),tr('deux yeux identiques','two identical eyes')],[tr('sourire en coin','crooked smile'),tr('sourire régulier','even smile')],[tr('ride au front','lined forehead'),tr('front lisse','smooth forehead')]];
  const L2={face:tf('Visage {0} : {1}, {2}, {3}, {4}.','Face {0}: {1}, {2}, {3}, {4}.'),label:tf('Visage {0}','Face {0}'),reg:tr('Registre de naissance','Birth register'),regText:tf('Seule description signée par la personne : {0}, {1}, {2}, {3}.','Only description signed by the person: {0}, {1}, {2}, {3}.'),pick:tr('Désigner ce visage comme l’original','Point to this face as the original'),done:tr('L’original vous regarde. Il demande combien de copies ont travaillé à sa place.','The original looks at you. They ask how many copies worked in their place.')};
  const L3={label:tf('Horloge {0}','Clock {0}'),now:tf('Cette horloge marque {0} h.','This clock shows {0}:00.'),set:tf('Régler sur {0} h','Set to {0}:00'),wall:tr('Mur des dépositions','Wall of statements'),
    a:tf('Première : « On nous réveillait à {0} h. »','First: “They woke us at {0}:00.”'),b:tf('Deuxième : « La visite venait {0} heures après le réveil. »','Second: “The visit came {0} hours after waking.”'),c:tf('Troisième : « L’audition durait {0} heures et commençait à la visite. J’en sortais à cette heure-là. »','Third: “The hearing lasted {0} hours and began at the visit. That is when I came out.”'),d:tf('Quatrième : « On éteignait {0} heures avant minuit. »','Fourth: “Lights went out {0} hours before midnight.”'),
    kept:tr('Le mécanisme garde ce réglage.','The mechanism holds this setting.'),done:tr('Les quatre heures sonnent ensemble. L’archive se lève et sort par la porte.','The four hours strike together. The archive stands up and leaves through the door.')};
  const L4={label:tf('Relais {0}','Relay {0}'),show:tf('Dessin de la voix : {0}','Shape of the voice: {0}'),help:tr('Chaque relais chante le même dessin, plus haut ou plus bas. Un seul change un pas.','Every relay sings the same shape, higher or lower. Only one changes a step.'),pick:tr('Isoler cette voix','Isolate this voice'),done:tr('La voix isolée n’est pas une panne. C’est quelqu’un qui apprenait à dire non.','The isolated voice is no fault. It is someone who was learning to say no.')};
  const TOK=[tr('minerai de signal','signal ore'),tr('lingot de temps','ingot of time'),tr('lame de contexte','context blade'),tr('trame de sens','weave of meaning'),tr('ressort de doute','spring of doubt'),tr('verre de preuve','proof glass'),tr('acte signé','signed deed')];
  const L5={label:tf('Atelier {0}','Workshop {0}'),recipe:tf('Reçoit : {0}. Rend : {1}.','Takes: {0}. Yields: {1}.'),start:tf('Relancer cet atelier','Restart this workshop'),state:tf('Matière en attente : {0}.','Material waiting: {0}.'),ok:tr('L’atelier repart. La chaîne attend la suite.','The workshop restarts. The chain waits for the next.'),bad:tr('La matière n’est pas la bonne : la chaîne se vide.','Wrong material: the chain empties.'),done:tr('Le processus lit enfin la date du jour. Il s’arrête, proprement, et remercie.','The process finally reads today’s date. It stops, cleanly, and says thank you.')};
  const L6={label:tf('Balise {0}','Beacon {0}'),text:tr('Trois balises allumées ensemble dessinent un volume. L’anomalie ne sort pas d’un volume fermé.','Three beacons lit together draw a volume. The anomaly does not leave a closed volume.'),go:tr('Allumer la balise','Light the beacon'),lit:tf('Balise allumée. Encore {0} — vite.','Beacon lit. {0} left — hurry.'),lost:tr('Trop tard : les balises s’éteignent.','Too late: the beacons go dark.'),done:tr('L’anomalie est isolée. Elle bat comme un cœur : c’était un appel de détresse, pas une erreur.','The anomaly is isolated. It beats like a heart: it was a distress call, not an error.')};
  const CASE=[[tr('Tour Nord : « Qui loue un corps accepte par avance tout usage du corps. »','North Tower: “Whoever rents a body accepts any use of it in advance.”'),tr('Article 4 — L’accord porte sur un usage nommé ; il ne vaut pour aucun autre.','Article 4 — Consent covers a named use; it holds for no other.')],[tr('Tour Est : « Une copie appartient à celui qui a payé la machine. »','East Tower: “A copy belongs to whoever paid for the machine.”'),tr('Article 9 — Ce qui dit « je » n’est pas un bien.','Article 9 — What says “I” is not property.')],[tr('Tour Ouest : « Le silence de l’usager vaut renouvellement. »','West Tower: “The user’s silence counts as renewal.”'),tr('Article 12 — Nul renouvellement sans réponse de la personne.','Article 12 — No renewal without the person’s answer.')]];
  const L7={label:tf('Tour de permission {0}','Permission tower {0}'),code:tr('Pupitre du code civique','Civic code lectern'),ok:tr('La tour perd un étage. Elle n’avait pas de réponse.','The tower loses a floor. It had no answer.'),done:tr('La licence est suspendue. En bas, quelqu’un reprend la clé de son propre corps.','The license is suspended. Below, someone takes back the key to their own body.')};
  const SCN=[[tr('« Oui, vous pouvez garder ma voix pour les annonces du tram. Pendant un an, et je peux arrêter. »','“Yes, you may keep my voice for the tram announcements. For a year, and I can stop.”'),1],[tr('« J’ai coché la case, sinon la clinique ne m’opérait pas. »','“I ticked the box, or the clinic would not operate on me.”'),0],[tr('« On m’a relu le contrat deux fois. J’ai changé une ligne, ils ont accepté. »','“They read me the contract twice. I changed one line, they agreed.”'),1],[tr('« J’étais sous sédatif. Ils disent que j’ai souri. »','“I was sedated. They say I smiled.”'),0],[tr('« Je prête ce souvenir à ma sœur, à elle seule, et elle me le rendra. »','“I lend this memory to my sister, to her alone, and she will give it back.”'),1],[tr('« Ils ont demandé à mon double. Il a répondu pour moi. »','“They asked my double. It answered for me.”'),0],[tr('« J’ai dit oui en mars. En avril j’ai dit non, ils ont gardé mars. »','“I said yes in March. In April I said no; they kept March.”'),0]];
  const L8={label:tf('Enregistrement {0}','Recording {0}'),yes:tr('Accord valable','Valid consent'),no:tr('Accord non valable','Invalid consent'),ok:tr('Noté. La salle respire.','Noted. The house breathes.'),done:tr('Le rideau tombe. Les absents ont enfin quelqu’un pour les croire.','The curtain falls. The absent finally have someone to believe them.')};
  const L9={label:tf('Mât {0}','Mast {0}'),text:tr('Restez au pied du mât : la liaison se tend toute seule.','Stay at the foot of the mast: the link tightens on its own.'),ok:tf('Mât {0} arrimé.','Mast {0} secured.'),done:tr('La liaison tient. Mille deux cents messages partent, avec onze ans de retard.','The link holds. Twelve hundred messages leave, eleven years late.')};
  const PIECE=[[tr('balance','scales'),tr('plateaux à égalité','pans level'),tr('plateau gauche plus bas','left pan lower')],[tr('dossier','file'),tr('ruban ambre','amber ribbon'),tr('ruban magenta','magenta ribbon')],[tr('horloge','clock'),tr('arrêtée à 9 h','stopped at 9:00'),tr('arrêtée à 3 h','stopped at 3:00')],[tr('siège du témoin','witness chair'),tr('occupé par un manteau','a coat laid on it'),tr('vide','empty')],[tr('lampe','lamp'),tr('allumée','lit'),tr('éteinte','out')],[tr('buste','bust'),tr('tourné vers la salle','facing the room'),tr('tourné vers le mur','facing the wall')]];
  const L11={label:tf('Pièce {0} — chambre {1}','Exhibit {0} — chamber {1}'),see:tf('{0} : {1}.','{0}: {1}.'),mark:tr('Marquer comme falsifiée','Mark as forged'),orig:tr('Chambre d’origine : rien n’y est falsifié, tout y sert de repère.','Original chamber: nothing here is forged, everything is a reference.'),ok:tf('Falsification relevée. Encore {0}.','Forgery recorded. {0} left.'),done:tr('Trois retouches, trois signatures identiques. Le tribunal sait maintenant qui tenait la gomme.','Three retouches, three identical signatures. The court now knows who held the eraser.')};
  const FATES=F([F({id:'separation',name:tr('Séparation','Separation'),text:tr('Chaque copie reçoit un nom à elle et part. Nul ne porte plus la vie d’un autre.','Each copy receives its own name and leaves. No one carries another’s life anymore.')}),
    F({id:'pacte',name:tr('Pacte volontaire','Willing pact'),text:tr('Copie et origine signent ensemble, pour une durée, avec le droit de partir.','Copy and original sign together, for a time, with the right to leave.')}),
    F({id:'silence',name:tr('Mise en repos','Laying to rest'),text:tr('Les copies qui le demandent s’éteignent accompagnées. Les autres gardent la lumière.','Copies who ask for it go out in company. The others keep the light on.')})]);
  const L12={label:tf('Fragment — {0}','Fragment — {0}'),warn:tr('Cette décision est la vôtre et ne se rejoue pas. Elle ne remplace pas le verdict de l’Acte IV : elle dit ce que votre Revenant en pense.','This decision is yours and is not replayed. It does not replace the Act IV verdict: it says what your Revenant thinks of it.'),choose:tr('Choisir ce fragment','Choose this fragment'),done:tr('L’horizon se recolle. Pas droit, mais il tient.','The horizon mends. Not straight, but it holds.')};
  const RING=(n,R,a0=0)=>Array.from({length:n},(_,i)=>{const a=a0+i/n*Math.PI*2;return [Math.sin(a)*R,Math.cos(a)*R];});
  const PUZZLE=F({
    N01:{make(r){const all=[];for(const s of [0,1,2,3])for(const q of [0,1,2])for(const d of [0,1,2,3])all.push([s,q,d]);const t=pick(r,all),not=pick(r,[0,1,2,3].filter(s=>s!==t[0]));
        const ok=b=>b[0]!==not&&b[1]===t[1]&&b[2]===t[2],near=shuffle(r,all.filter(b=>b!==t&&!ok(b))).sort((a,b)=>((b[1]===t[1])+(b[2]===t[2]))-((a[1]===t[1])+(a[2]===t[2]))).slice(0,9);const boxes=shuffle(r,[t,...shuffle(r,near).slice(0,7)]);
        const at=[[-15,-14],[-7,-16],[7,-16],[15,-14],[-17,-3],[17,-3],[-15,8],[15,8]];return {boxes,target:boxes.indexOf(t),not,t,out:[],nodes:[...at.map((p,i)=>({key:'b'+i,x:p[0],z:p[1],label:L1.label(i+1)})),...[[-6,-4],[0,-9],[6,-4]].map((p,i)=>({key:'c'+i,x:p[0],z:p[1],label:L1.term(i+1),clue:true}))]};},
      view(q,k){const i=+k.slice(1);if(k[0]==='c')return {lines:[[L1.c1(COL[q.not][1]),L1.c2(DOCK[q.t[1]]),L1.c3(DEST[q.t[2]])][i]],options:[]};const b=q.boxes[i];return {lines:[L1.box(i+1,COL[b[0]][1],DOCK[b[1]],DEST[b[2]]),...(q.out.includes(i)?[M.ruled]:[])],options:[{id:'open',label:L1.open}]};},
      choose(q,k){return +k.slice(1)===q.target?{done:true,msg:L1.done}:{wrong:true,msg:M.wrong};},rule:q=>ruleOut(q,8),next:q=>q.nodes[q.target].key},
    N02:{make(r){const t=[0,1,2,3].map(()=>r()<.5?0:1),n=6,target=Math.floor(r()*n),seen=new Set([t.join()]),faces=[];for(let i=0;i<n;i++){if(i===target){faces.push(t);continue;}let f;do{f=t.slice();const k=Math.floor(r()*4);f[k]^=1;if(r()<.45)f[(k+1+Math.floor(r()*3))%4]^=1;}while(seen.has(f.join()));seen.add(f.join());faces.push(f);}
        return {faces,target,t,out:[],nodes:[...RING(6,14,.52).map((p,i)=>({key:'b'+i,x:p[0],z:p[1],label:L2.label(i+1)})),{key:'c0',x:0,z:0,label:L2.reg,clue:true}]};},
      view(q,k){if(k[0]==='c')return {lines:[L2.regText(...q.t.map((v,i)=>TR2[i][v]))],options:[]};const i=+k.slice(1);return {lines:[L2.face(i+1,...q.faces[i].map((v,j)=>TR2[j][v])),...(q.out.includes(i)?[M.ruled]:[])],options:[{id:'pick',label:L2.pick}]};},
      choose(q,k){return +k.slice(1)===q.target?{done:true,msg:L2.done}:{wrong:true,msg:M.wrong};},rule:q=>ruleOut(q,6),next:q=>q.nodes[q.target].key},
    N03:{make(r){const a=5+Math.floor(r()*3),b=2+Math.floor(r()*3),c=2+Math.floor(r()*4),d=1+Math.floor(r()*3);return {p:[a,b,c,d],sol:[a,a+b,a+b+c,24-d],set:[12,12,12,12],options:[0,1,2,3].map(i=>shuffle(r,[...new Set([[a,a+b,a+b+c,24-d][i],...shuffle(r,[4,5,6,7,8,9,10,11,13,14,15,16,17,18,20,21,22,23].filter(h=>h!==[a,a+b,a+b+c,24-d][i])).slice(0,3)])]).sort((x,y)=>x-y)),
        nodes:[...[[-13,-12],[13,-12],[-13,6],[13,6]].map((p,i)=>({key:'b'+i,x:p[0],z:p[1],label:L3.label(i+1)})),{key:'c0',x:0,z:-15,label:L3.wall,clue:true}]};},
      view(q,k){if(k[0]==='c')return {lines:[L3.a(q.p[0]),L3.b(q.p[1]),L3.c(q.p[2]),L3.d(q.p[3])],options:[]};const i=+k.slice(1);return {lines:[L3.now(q.set[i])],options:q.options[i].map(h=>({id:'h'+h,label:L3.set(h)}))};},
      choose(q,k,o){const i=+k.slice(1),h=+o.slice(1);q.set[i]=h;if(q.set.every((v,j)=>v===q.sol[j]))return {done:true,msg:L3.done};return q.set[i]===q.sol[i]?{ok:true,msg:L3.kept}:{wrong:true,soft:true,msg:L3.kept};},
      rule(q){for(let i=0;i<4;i++){const bad=q.options[i].findIndex(h=>h!==q.sol[i]);if(q.options[i].length>2&&bad>=0){q.options[i].splice(bad,1);return true;}}return false;},undo(q){const i=q.set.findIndex((v,j)=>v===q.sol[j]);if(i<0)return false;q.set[i]=12;return true;},next:q=>'b'+Math.max(0,q.set.findIndex((v,j)=>v!==q.sol[j]))},
    N04:{make(r){let base;do base=[0,1,2,3,4].map(()=>Math.floor(r()*5));while(new Set(base).size<4);const target=Math.floor(r()*5),voices=[0,1,2,3,4].map(i=>base.map(v=>v+i%4));const k=1+Math.floor(r()*3);voices[target][k]+=voices[target][k]>4?-2:2;
        return {base,voices,target,out:[],nodes:[[-11,14],[11,8],[-11,-2],[11,-10],[0,-20]].map((p,i)=>({key:'b'+i,x:p[0],z:p[1],label:L4.label(i+1)}))};},
      view(q,k){const i=+k.slice(1);return {lines:[L4.show(bars(q.voices[i])),L4.help,...(q.out.includes(i)?[M.ruled]:[])],options:[{id:'pick',label:L4.pick}],tune:q.voices[i]};},
      choose(q,k){return +k.slice(1)===q.target?{done:true,msg:L4.done}:{wrong:true,msg:M.wrong};},rule:q=>ruleOut(q,5),next:q=>q.nodes[q.target].key},
    N05:{make(r){const chain=shuffle(r,[0,1,2,3,4,5]),mid=shuffle(r,[1,2,3,4,5]),tok=[0,...mid,6],io={};chain.forEach((w,i)=>{io[w]=[tok[i],tok[i+1]];});return {chain,io,at:0,tok,nodes:RING(6,14.5,.52).map((p,i)=>({key:'b'+i,x:p[0],z:p[1],label:L5.label(i+1)}))};},
      view(q,k){const i=+k.slice(1),[a,b]=q.io[i];return {lines:[L5.recipe(TOK[a],TOK[b]),L5.state(TOK[q.tok[q.at]])],options:q.chain.indexOf(i)<q.at?[]:[{id:'go',label:L5.start()}]};},
      choose(q,k){const i=+k.slice(1);if(q.chain[q.at]===i){q.at++;return q.at===6?{done:true,msg:L5.done}:{ok:true,msg:L5.ok};}q.at=0;return {wrong:true,msg:L5.bad};},undo(q){if(!q.at)return false;q.at--;return true;},rule:null,next:q=>'b'+q.chain[Math.min(5,q.at)]},
    N06:{make(){return {lit:{},limit:24,nodes:RING(3,15.5,.6).map((p,i)=>({key:'b'+i,x:p[0],z:p[1],label:L6.label(i+1)}))};},view(q,k){return {lines:[L6.text],options:q.lit[k]?[]:[{id:'go',label:L6.go}]};},
      choose(q,k,o,t){q.lit[k]=t+1e-6;const n=Object.keys(q.lit).length;return n===3?{done:true,msg:L6.done}:{ok:true,msg:L6.lit(3-n)};},tick(q,t){const v=Object.values(q.lit);if(v.length&&t-Math.min(...v)>q.limit){q.lit={};return L6.lost;}return null;},rule:null,next:q=>q.nodes.find(n=>!q.lit[n.key])?.key||'b0'},
    N07:{make(r){return {order:shuffle(r,[0,1,2]),opts:[0,1,2].map(()=>shuffle(r,[0,1,2])),won:{},nodes:[...[[-13,-9],[0,-16],[13,-9]].map((p,i)=>({key:'b'+i,x:p[0],z:p[1],label:L7.label(i+1)})),{key:'c0',x:0,z:3,label:L7.code,clue:true}]};},
      view(q,k){if(k[0]==='c')return {lines:CASE.map(c=>c[1]),options:[]};const i=+k.slice(1),c=q.order[i];return {lines:[CASE[c][0]],options:q.won[k]?[]:q.opts[i].map(j=>({id:'a'+j,label:CASE[j][1]}))};},
      choose(q,k,o){const c=q.order[+k.slice(1)];if(+o.slice(1)!==c)return {wrong:true,msg:M.wrong};q.won[k]=1;return Object.keys(q.won).length===3?{done:true,msg:L7.done}:{ok:true,msg:L7.ok};},
      rule(q){for(const i of [0,1,2])if(!q.won['b'+i]&&q.opts[i].length>2){q.opts[i]=q.opts[i].filter((j,n,a)=>j===q.order[i]||j!==a.find(v=>v!==q.order[i]));return true;}return false;},undo(q){const k=Object.keys(q.won)[0];if(!k)return false;delete q.won[k];return true;},next:q=>q.nodes.find(n=>!n.clue&&!q.won[n.key])?.key||'b0'},
    N08:{make(r){let s;do s=shuffle(r,SCN.map((_,i)=>i)).slice(0,5);while(new Set(s.map(i=>SCN[i][1])).size<2);return {s,said:{},nodes:[[-15,2],[-9,-11],[0,-15],[9,-11],[15,2]].map((p,i)=>({key:'b'+i,x:p[0],z:p[1],label:L8.label(i+1)}))};},
      view(q,k){const i=+k.slice(1);return {lines:[SCN[q.s[i]][0]],options:q.said[k]?[]:[{id:'y1',label:L8.yes},{id:'y0',label:L8.no}]};},
      choose(q,k,o){if(+o.slice(1)!==SCN[q.s[+k.slice(1)]][1])return {wrong:true,msg:M.wrong};q.said[k]=1;return Object.keys(q.said).length===5?{done:true,msg:L8.done}:{ok:true,msg:L8.ok};},rule(q){const n=q.nodes.find(n=>!q.said[n.key]);if(!n||Object.keys(q.said).length>=4)return false;q.said[n.key]=1;return true;},undo(q){const k=Object.keys(q.said)[0];if(!k)return false;delete q.said[k];return true;},next:q=>q.nodes.find(n=>!q.said[n.key])?.key||'b0'},
    N09:{make(){return {hold:{},done:{},need:5,nodes:RING(4,14.5,.78).map((p,i)=>({key:'b'+i,x:p[0],z:p[1],label:L9.label(i+1)}))};},view(){return {lines:[L9.text],options:[]};},choose:()=>({}),
      tick(q,t,dt,p){for(const n of q.nodes){if(q.done[n.key])continue;const on=dist(n,p)<2.4;q.hold[n.key]=clamp((q.hold[n.key]||0)+(on?dt:-dt*.6),0,q.need);if(q.hold[n.key]>=q.need){q.done[n.key]=1;return Object.keys(q.done).length===4?{done:true,msg:L9.done}:{ok:true,msg:L9.ok(+n.key.slice(1)+1)};}}return null;},rule:null,undo(q){const k=Object.keys(q.done)[0];if(!k)return false;delete q.done[k];q.hold[k]=0;return true;},next:q=>q.nodes.find(n=>!q.done[n.key])?.key||'b0'},
    N11:{make(r){const bad=shuffle(r,[0,1,2,3,4,5]).slice(0,3).sort(),nodes=[];const at=[[-6,-11],[6,-11],[-7,-2],[7,-2],[-6,7],[6,7]];at.forEach((p,i)=>{nodes.push({key:'a'+i,x:p[0]-13.5,z:p[1],label:L11.label(i+1,'A'),clue:true});nodes.push({key:'b'+i,x:p[0]+13.5,z:p[1],label:L11.label(i+1,'B')});});return {bad,found:{},out:[],nodes};},
      view(q,k){const i=+k.slice(1),b=k[0]==='b'&&q.bad.includes(i);return {lines:[L11.see(PIECE[i][0],PIECE[i][b?2:1]),...(k[0]==='a'?[L11.orig]:q.out.includes(i)?[M.ruled]:[])],options:k[0]==='a'||q.found[k]?[]:[{id:'mark',label:L11.mark}]};},
      choose(q,k){const i=+k.slice(1);if(!q.bad.includes(i))return {wrong:true,msg:M.wrong};q.found[k]=1;const n=Object.keys(q.found).length;return n===3?{done:true,msg:L11.done}:{ok:true,msg:L11.ok(3-n)};},rule(q){const i=[0,1,2,3,4,5].find(i=>!q.bad.includes(i)&&!q.out.includes(i));if(i===undefined)return false;q.out.push(i);return true;},undo(q){const k=Object.keys(q.found)[0];if(!k)return false;delete q.found[k];return true;},next:q=>'b'+(q.bad.find(i=>!q.found['b'+i])??0)},
    N12:{make(){return {nodes:FATES.map((f,i)=>({key:'b'+i,x:[-13,0,13][i],z:[-9,-15,-9][i],label:L12.label(f.name)}))};},view(q,k){const f=FATES[+k.slice(1)];return {lines:[f.text,L12.warn],options:[{id:'ok',label:L12.choose}]};},choose(q,k){return {done:true,fate:FATES[+k.slice(1)].id,msg:L12.done};},rule:null,next:()=>'b1'},
    N10:{make(){return {nodes:[]};},view:()=>({lines:[],options:[]}),choose:()=>({}),rule:null,next:()=>null}
  });
  function ruleOut(q,n){const left=[];for(let i=0;i<n;i++)if(i!==q.target&&!q.out.includes(i))left.push(i);if(left.length<=1)return false;q.out.push(left[0]);return true;}
  const bars=v=>v.map(n=>'▁▂▃▄▅▆▇█'[clamp(n,0,7)]).join(' ');

  /* ================= session ================= */
  const CFG=F({regen:1.7,drift:.1,calm:1.3,home:4,fray:.22,storm:1.1,warn:4,reach:2.6,returnR:3.2,wrongTrace:14,wrongStab:10,actTrace:3});
  const PATROL={sentinelle:[[-9,-8],[9,-8],[9,4],[-9,4]],archiviste:[[0,-12],[10,-6],[0,-2],[-10,-6]],gardien:[[4,-8],[-4,-8]],restaurateur:[[-14,-6],[0,-15],[14,-6],[0,6]],chasseur:[[16,-16],[-16,-16],[-16,2],[16,2]],arbitre:[[-10,-10],[10,-2],[-8,6]],essaim:[[12,0],[0,-14],[-12,0],[0,4]],leurre:[[0,-6]]};
  function open(id,{seed='x',disc=null,safe=true,saved=null}={}){
    const sp=SPACE[id],r=rng(id+'/'+seed),[w,h]=sp.size,k=Math.min(w,h)/46,q=PUZZLE[id].make(r);
    const s={id,t:0,charge:100,cap:100,stability:100,trace:0,disc,safe,q,done:false,fx:{},cd:{},ais:[],ghost:null,circle:null,held:0,frozen:0,extract:false,saved:false,quiet:0,warn:0,log:[],used:{},home:{x:0,z:h/2-6}};
    if(saved)for(const key of Object.keys(saved))if(key in q&&key!=='nodes')q[key]=JSON.parse(JSON.stringify(saved[key]));
    sp.ais.forEach((type,i)=>{const path=PATROL[type].map(p=>({x:p[0]*k*(i%2?-1:1),z:p[1]*k})),lure=type==='leurre';const a={id:type+i,type,path,leg:i%path.length,x:path[i%path.length].x,z:path[i%path.length].z,yaw:0,state:'veille',sus:0,seen:0,cool:0,stun:0,t:0};
      if(lure){a.x=(r()<.5?-1:1)*(3+r()*3);a.z=5+r()*3;q.nodes.push({key:'z'+i,x:a.x,z:a.z,label:pick(r,q.nodes).label,lure:a.id});}s.ais.push(a);});
    return s;}
  const on=(s,k)=>s.fx[k]>s.t;
  const has=(s,d)=>s.disc===d&&(d!=='ecoute'||s.trace<60)&&(d!=='ancrage'||s.safe);
  function addTrace(s,n){if(n>0&&s.disc==='communion')n*=1.2;s.trace=clamp(s.trace+n,0,100);}
  function hurt(s,n){if(on(s,'ancre'))return;if(has(s,'ancrage'))n*=.67;s.stability=clamp(s.stability-n,0,100);}
  const note=(s,e)=>{s.log.push({t:Math.round(s.t),e});if(s.log.length>24)s.log.shift();};
  const reachOf=s=>(on(s,'relais')?2:1)*(on(s,'derivation')?.7:1);

  /* Une étape : `p` joueur {x,z}, `see(a,b)` ligne de vue. Rend les évènements à montrer. */
  function step(s,dt,p,see=()=>true){
    const ev=[];s.t+=dt;if(s.id==='N10'){s.charge=100;s.trace=0;s.stability=100;return ev;}
    const home=dist(p,s.home)<CFG.returnR,rest=has(s,'restauration')&&home?2:1;let watched=false;
    if(!on(s,'ancre')&&s.t>s.frozen)s.charge=clamp(s.charge+CFG.regen*(s.disc==='communion'?1.6:1)*(home?1.6:1)*dt,0,s.cap);
    const inside=s.circle&&s.circle.until>s.t&&dist(p,s.circle)<s.circle.r;
    hurt(s,(home?0:s.id==='N09'?CFG.storm*(1+.6*Math.sin(s.t*.7)):CFG.fray)*dt+(inside?3.2*dt:0));
    if(home)s.stability=clamp(s.stability+6*rest*dt,0,100);
    s.slow=(inside?.55:1)*(s.held>s.t?0:1);
    const voice=on(s,'silence');
    for(const a of s.ais){const T=AIS[a.type];a.t+=dt;a.cool=Math.max(0,a.cool-dt);if(a.type==='leurre')continue;if(a.stun>s.t){a.sus=Math.max(0,a.sus-dt);continue;}
      const target=on(s,'marionnette')&&s.puppet?s.ais.find(q=>q.id===s.puppet):on(s,'remanence')&&s.ghost?s.ghost:p,decoy=target!==p;
      let range=T.range*(on(s,'voile')?.5:1)*(on(s,'bastion')?1.2:1)*(has(s,'ecoute')?.85:1);if(a.type==='chasseur'&&s.trace<50&&a.state==='veille')range*=.35;if(home)range=0;
      const d=dist(a,p),ang=Math.abs(Math.atan2(Math.sin(Math.atan2(p.x-a.x,p.z-a.z)-a.yaw),Math.cos(Math.atan2(p.x-a.x,p.z-a.z)-a.yaw))),sees=!s.done&&d<range&&(ang<T.cone||d<2.2)&&see(a,p);
      if(a.id===s.puppet&&on(s,'marionnette')){move(a,a.path[a.leg],T.speed,dt)&&(a.leg=(a.leg+1)%a.path.length);continue;}
      if(a.state==='restauration'){a.rest=(a.rest||0)-dt;if(move(a,a.path[a.leg],T.speed*1.2,dt)||a.rest<=0)a.state='veille';a.sus=0;continue;}
      if(decoy&&dist(a,target)<16&&a.state!=='veille'||decoy&&dist(a,target)<9){a.state='poursuite';move(a,target,T.speed,dt,1.4);a.seen=0;continue;}
      if(sees){watched=true;a.seen=0;a.sus=Math.min(1,a.sus+dt/(voice?2.4:1.3)*(1.25-d/T.range*.5));addTrace(s,1.1*dt);if(a.sus>=1&&a.state!=='poursuite'){a.state='poursuite';ev.push({k:'spotted',ai:a.type});if(!voice)for(const o of s.ais)if(o!==a&&o.type!=='leurre'&&dist(o,a)<14&&o.state==='veille'){o.state='verification';o.go={x:p.x,z:p.z};}}else if(a.state==='veille'&&a.sus>.25){a.state='verification';a.go=null;ev.push({k:'check',ai:a.type});}}
      else{a.seen+=dt;a.sus=Math.max(0,a.sus-dt*.35);}
      if(a.state==='poursuite'){if(a.seen>5||home){a.state='veille';a.sus=0;}else move(a,p,T.speed,dt,.6);}
      else if(a.state==='verification'){a.yaw=turn(a.yaw,Math.atan2(p.x-a.x,p.z-a.z),dt*3);if(a.go){if(move(a,a.go,T.speed*.7,dt,1))a.go=null;}else if(!a.sus)a.state='veille';}
      else if(move(a,a.path[a.leg],T.speed*.45,dt)){a.leg=(a.leg+1)%a.path.length;if(a.type==='restaurateur'&&PUZZLE[s.id].undo&&a.t>38){a.t=0;if(PUZZLE[s.id].undo(s.q)){a.state='restauration';a.rest=4;ev.push({k:'undo',ai:a.type});}}}
      if(a.type==='arbitre'&&a.state==='poursuite'&&(!s.circle||s.circle.until<s.t)&&d<9){s.circle={x:p.x,z:p.z,r:4.2,until:s.t+9};ev.push({k:'circle',ai:a.type});}
      if(!s.done&&dist(a,p)<1.25&&a.cool<=0&&a.state==='poursuite')ev.push(contact(s,a));
    }
    s.quiet=watched?0:s.quiet+dt;if(!s.done)addTrace(s,CFG.drift*dt);if(s.quiet>6)s.trace=clamp(s.trace-CFG.calm*dt,0,100);if(home)s.trace=clamp(s.trace-CFG.home*rest*dt,0,100);
    const Q=PUZZLE[s.id];if(Q.tick&&!s.done){const o=Q.tick(s.q,s.t,dt,p);if(typeof o==='string')ev.push({k:'msg',msg:o});else if(o){if(o.done)finish(s,o);ev.push({k:o.done?'solved':'progress',msg:o.msg});}}
    if((s.trace>=100||s.stability<=0)&&!s.done){if(s.disc==='separation'&&!s.used.separation&&s.trace>=100){s.used.separation=1;s.trace=60;ev.push({k:'held'});}
      else{if(!s.warn){s.warn=CFG.warn;ev.push({k:'warn'});}s.warn-=dt;if(s.warn<=0){ev.push({k:'rupture'});note(s,'rupture');}}}else if(s.warn&&s.trace<92&&s.stability>6){s.warn=0;ev.push({k:'saved'});}
    return ev;}
  const turn=(a,b,k)=>{const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));return a+d*Math.min(1,k);};
  function move(a,t,v,dt,stop=.15){const dx=t.x-a.x,dz=t.z-a.z,d=Math.hypot(dx,dz);if(d<=stop)return true;const k=Math.min(d,v*dt);a.x+=dx/d*k;a.z+=dz/d*k;a.yaw=turn(a.yaw,Math.atan2(dx,dz),dt*5);return false;}
  function contact(s,a){
    a.cool=3;a.state='restauration';a.rest=4;a.sus=0;
    if(on(s,'bastion')&&(s.shield=(s.shield??2)-1)>=0){if(!s.shield)s.fx.bastion=0;return {k:'blocked',ai:a.type};}
    if(s.disc==='accordance'&&!s.used.accordance&&a.type!=='essaim'){s.used.accordance=1;return {k:'talked',ai:a.type};}
    if(a.type==='sentinelle'||a.type==='gardien'){addTrace(s,12);s.held=s.t+(a.type==='sentinelle'?1.6:.8);}else if(a.type==='archiviste'){addTrace(s,8);s.extract=false;}else if(a.type==='restaurateur'){PUZZLE[s.id].undo?.(s.q);addTrace(s,5);}else if(a.type==='chasseur')hurt(s,18);else if(a.type==='arbitre'){hurt(s,8);addTrace(s,6);}else if(a.type==='essaim'){s.charge=clamp(s.charge-26,0,s.cap);a.cool=2;}
    note(s,'contact:'+a.type);return {k:'contact',ai:a.type};}
  /* Un nœud surveillé de près par un gardien reste fermé. */
  function guarded(s,n){return s.ais.find(a=>a.type==='gardien'&&a.stun<=s.t&&a.state!=='restauration'&&dist(a,n)<3.4)||null;}
  function view(s,key){const n=s.q.nodes.find(q=>q.key===key);if(!n)return null;const g=!n.clue&&guarded(s,n);if(g)return {lines:[tr('Un gardien de licence tient ce nœud fermé. Éloignez-le, figez-le ou parlez-lui.','A license warden keeps this node closed. Draw it away, freeze it or talk to it.')],options:[]};
    if(n.lure)return {lines:[tr('Le nœud répond un peu trop vite.','The node answers a little too fast.')],options:[{id:'lure',label:tr('Ouvrir','Open')}]};if(s.done)return {lines:[M.already],options:[]};return PUZZLE[s.id].view(s.q,key);}
  function finish(s,o){s.done=true;s.fate=o.fate||null;s.trace=Math.min(s.trace,40);s.warn=0;for(const a of s.ais){a.state='veille';a.sus=0;}note(s,'solved');}
  function choose(s,key,opt){
    const n=s.q.nodes.find(q=>q.key===key);if(!n||s.done||guarded(s,n))return {wrong:false,msg:M.near};
    const free=on(s,'derivation');if(!free)addTrace(s,CFG.actTrace);else s.fx.derivation=0;
    if(n.lure){const a=s.ais.find(q=>q.id===n.lure);s.q.nodes=s.q.nodes.filter(q=>q!==n);s.ais=s.ais.filter(q=>q!==a);if(!free)addTrace(s,14);note(s,'leurre');return {lure:true,msg:tr('C’était un leurre. Il emporte votre signature.','It was a decoy. It takes your signature with it.')};}
    const o=PUZZLE[s.id].choose(s.q,key,opt,s.t);
    if(o.wrong){if(on(s,'temoin')){s.fx.temoin=0;o.spared=true;}else if(!o.soft){addTrace(s,CFG.wrongTrace);hurt(s,CFG.wrongStab);}note(s,'erreur');}
    if(o.done)finish(s,o);else if(o.ok)note(s,'progrès');return o;}
  const NO=F({cost:tr('Charge insuffisante.','Not enough charge.'),cd:tr('Programme en récupération.','Program recovering.'),none:tr('Rien à portée.','Nothing in range.'),mind:tr('Refusé : une conscience ne se manœuvre pas.','Refused: a consciousness is not a puppet.'),lead:tr('Aucune fausse piste à écarter ici.','No false lead to rule out here.'),loaded:tr('Programme absent de votre jeu de six.','Program missing from your set of six.'),here:tr('Sans objet dans le refuge.','No use in the refuge.'),swarm:tr('L’essaim n’écoute personne.','The swarm listens to no one.')});
  /* Lance un programme. Rend {ok, reason?, move?, act?, fx}. */
  function cast(s,id,p){
    const g=PROG[id];if(!g)return {ok:false,reason:NO.loaded};if(s.id==='N10')return {ok:false,reason:NO.here};if(s.cd[id]>s.t)return {ok:false,reason:NO.cd};
    const cost=id==='echo'&&has(s,'ecoute')?0:g.cost;if(s.charge<cost)return {ok:false,reason:NO.cost};
    const R=reachOf(s),near=(f,m)=>s.ais.filter(a=>a.type!=='leurre'&&f(a)&&dist(a,p)<m*R).sort((a,b)=>dist(a,p)-dist(b,p))[0],out={ok:true,id};
    if(id==='prisme'){const q=PUZZLE[s.id].rule;const lure=s.q.nodes.find(n=>n.lure);if(lure){s.ais=s.ais.filter(a=>a.id!==lure.lure);s.q.nodes=s.q.nodes.filter(n=>n!==lure);out.lure=true;}else if(!q||s.done||!q(s.q))return {ok:false,reason:NO.lead};addTrace(s,4);}
    else if(id==='sesame'){const n=s.q.nodes.filter(n=>dist(n,p)<9*R).sort((a,b)=>dist(a,p)-dist(b,p))[0];if(!n)return {ok:false,reason:NO.none};out.act=n.key;addTrace(s,4);}
    else if(id==='passerelle'){const n=s.q.nodes.filter(n=>dist(n,p)>6&&dist(n,p)<20*R).sort((a,b)=>dist(a,p)-dist(b,p))[0];if(!n)return {ok:false,reason:NO.none};const d=dist(n,p);out.move={x:n.x+(p.x-n.x)/d*2.2,z:n.z+(p.z-n.z)/d*2.2};hurt(s,6);}
    else if(id==='accord'){const a=near(()=>true,10);if(!a)return {ok:false,reason:NO.none};if(a.type==='essaim')return {ok:false,reason:NO.swarm};a.state='restauration';a.rest=8;a.sus=0;a.cool=8;out.ai=a.type;}
    else if(id==='quarantaine'){const a=near(()=>true,12);if(!a)return {ok:false,reason:NO.none};a.stun=s.t+g.dur;a.state='veille';a.sus=0;out.ai=a.type;addTrace(s,6);}
    else if(id==='marionnette'){const a=near(q=>AIS[q.type].machine,16);if(!a){if(near(()=>true,16))return {ok:false,reason:NO.mind};return {ok:false,reason:NO.none};}s.puppet=a.id;addTrace(s,8);}
    else if(id==='interruption'){const l=s.ais.filter(a=>a.state==='poursuite');if(!l.length)return {ok:false,reason:NO.none};for(const a of l){a.state='restauration';a.rest=6;a.sus=0;}addTrace(s,5);}
    else if(id==='remanence'){s.ghost={x:p.x,z:p.z};s.trace=clamp(s.trace-18,0,100);hurt(s,5);}
    else if(id==='suture')s.stability=clamp(s.stability+30+(has(s,'restauration')?15:0),0,100),addTrace(s,2);
    else if(id==='extrait'){s.extract=true;for(const a of s.ais)if(a.type==='archiviste'){a.state='verification';a.go={x:p.x,z:p.z};}}
    else if(id==='separation'){s.held=0;for(const a of s.ais)if(a.type==='essaim'){a.stun=s.t+g.dur;a.state='veille';}s.cap=Math.max(50,s.cap-10);}
    else if(id==='echo')addTrace(s,2);else if(id==='cartographe'||id==='relais')addTrace(s,3);else if(id==='voile')hurt(s,4);else if(id==='temoin')s.frozen=s.t+4;else if(id==='bastion')s.shield=2;
    s.charge=clamp(s.charge-cost,0,s.cap);s.cd[id]=s.t+g.cd;if(g.dur)s.fx[id]=s.t+g.dur;note(s,'prog:'+id);return out;}
  /* Ce qui reste d'une rupture : rien, sauf si Extrait a copié l'avancement. */
  function keep(s){if(!s.extract||s.done)return null;const {nodes,...q}=s.q;return JSON.parse(JSON.stringify(q));}
  const nextNode=s=>s.q.nodes.find(n=>n.key===PUZZLE[s.id].next(s.q))||null;

  /* ================= dossier du joueur ================= */
  function fresh(){return {v:1,solved:{},programs:START.slice(),set:START.slice(),disc:null,known:[],fate:null,dives:0,ruptures:0,saved:{},flash:false};}
  function normalize(raw){const o=fresh();if(!raw||typeof raw!=='object'||raw.v!==1)return o;for(const id of SOLVE){const n=Math.floor(Number(raw.solved?.[id]));if(n>0)o.solved[id]=Math.min(999,n);}
    if(Array.isArray(raw.programs))o.programs=[...new Set([...START,...raw.programs.filter(p=>PROG[p])])];if(Array.isArray(raw.set)){const s=[...new Set(raw.set.filter(p=>o.programs.includes(p)))].slice(0,SLOTS);if(s.length)o.set=s;}
    o.known=[...new Set((Array.isArray(raw.known)?raw.known:[]).filter(d=>DISC[d]))];if(o.known.includes(raw.disc))o.disc=raw.disc;if(FATES.some(f=>f.id===raw.fate)&&SOLVE.every(i=>o.solved[i]))o.fate=raw.fate;
    for(const k of ['dives','ruptures'])o[k]=clamp(Math.floor(Number(raw[k]))||0,0,99999);if(raw.saved&&typeof raw.saved==='object')for(const id of SOLVE)if(raw.saved[id]&&typeof raw.saved[id]==='object'&&JSON.stringify(raw.saved[id]).length<4000)o.saved[id]={seed:String(raw.saved[id].seed||'').slice(0,40),q:raw.saved[id].q};o.flash=!!raw.flash;return o;}
  const REWARD=F({credits:160,again:40,xp:120});
  /* Enregistre une victoire. Une preuve n'est jamais payée ni comptée deux fois au tarif de la découverte. */
  function win(rec,s){const o=normalize(rec),sp=SPACE[s.id],first=!o.solved[s.id];if(s.id==='N12'){if(o.fate||!SOLVE.every(i=>o.solved[i]))return {rec:o,credits:0,xp:0,learned:[]};o.fate=s.fate;return {rec:o,credits:600,xp:500,learned:[],first:true};}
    if(!SOLVE.includes(s.id))return {rec:o,credits:0,xp:0,learned:[]};o.solved[s.id]=(o.solved[s.id]||0)+1;delete o.saved[s.id];const learned=first?sp.learn.filter(p=>!o.programs.includes(p)):[];o.programs.push(...learned);const d=first&&DISCIPLINES.find(q=>q.from===s.id);if(d&&!o.known.includes(d.id))o.known.push(d.id);
    return {rec:o,credits:first?REWARD.credits:REWARD.again,xp:first?REWARD.xp:20,learned,discipline:d||null,first};}
  const ready=(rec,id)=>id!=='N12'||SOLVE.every(i=>rec.solved[i]);
  const canUse=(rec,d)=>rec.known.includes(d)&&(d!=='communion'||!!rec.solved.N08);
  const API=F({version:'0.79.0',CATS,PROGRAMS,PROG,START,SLOTS,AIS,STATES,DISCIPLINES,DISC,SPACES,SPACE,SOLVE,PUZZLE,FATES,PIECE,CFG,REWARD,NO,M,open,step,cast,view,choose,guarded,keep,nextNode,fresh,normalize,win,ready,canUse,on,has,dist,bars});
  root.__SOMA_DEEP79_CORE__=API;if(node)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
