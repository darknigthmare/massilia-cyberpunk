// One fictional conversation per courier route. OSM way IDs are unique
// in this edition. Geography identifies the setting, never the speakers.
// Store only the written dialogue here so replay needs no new save data.
const escaleRadioTapes={
  477118043:[ // Aix-en-Provence
    'Je rentrais à l’oreille. À Aix, chaque fontaine avait sa note.',
    'La tienne faisait un fa dièse. J’ai gardé le diapason.'],
  256155255:[ // Allauch
    'D’ici, avenue Jean Giono, je vois le moulin tourner à vide.',
    'Le cuivre a lâché. À la maison, on pédale pour lire.'],
  160515289:[ // Alleins
    'Sous les Aires, ma main neuve a cueilli six caisses.',
    'J’ai noté les six. La pince est louée, la paie est à toi.'],
  61277819:[ // Aubagne
    'Mon nez de travers ? Papa le donnait à ses santons d’Aubagne.',
    'J’ai son moule. Ils peuvent garder leurs nez droits.'],
  183060717:[ // Auriol
    'Du chemin du Clos, on entend l’Huveaune cogner sous le bois.',
    'Ça couvre la sirène. Je branche le capteur sur les lits.'],
  173620268:[ // Aurons
    'Tu as déjà vu la Voie lactée au-dessus d’Aurons, toi ?',
    'Oui. Les spots ont sauté, les grives ont filé plein sud.'],
  26453323:[ // La Barben
    'Route des Feissiniers, le portail a séparé deux faons.',
    'Pose la plaque ici. Tu verras qui revient les chercher.'],
  120169411:[ // Beaurecueil
    'À Beaurecueil, ma fille dessine la montagne avec un logo.',
    'Ma diapo a pris le soleil. Il reste toute la crête.'],
  255117245:[ // Belcodène
    'Chemin du Coulet, ma canne sonne creux sous le bitume.',
    'Arrêtez les foreuses ! Sur mon plan, c’est la salle des pompes.'],
  682902834:[ // Berre-l'Étang
    'Cette nuit à Berre, la lune était verte dans mes filets.',
    'La fiole brille encore. Regarde, j’ai coupé la lumière.'],
  482444848:[ // Bouc-Bel-Air
    'Mes poumons passent au tarif fort en pleine avenue Thiers.',
    'Avec ce filtre, ma mère monte en chantant. Faux, mais fort.'],
  87194560:[ // La Bouilladisse
    'On est neuf avenue de la Gare. Le dernier car nous a oubliés.',
    'Dix avec moi. J’ai les clés du car, il me manque le relais.'],
  156978958:[ // Cabriès
    'Avenue Marcel Pagnol, je remballe les pains encore chauds.',
    'Ceux de minuit ? Avec la clé, j’en garde pour ton équipe.'],
  156708461:[ // Cadolive
    'Papa a gardé son casque de Cadolive. Dedans, il y a ses nuits.',
    'J’ai lu la puce. La poussière est comptée grain par grain.'],
  45187186:[ // Carry-le-Rouet
    'Plus une épine sous mes doigts. Où sont les oursins de Carry ?',
    'Ma sonde en a trouvé sous la corniche. On élargit la réserve.'],
  40283879:[ // Cassis
    'Au Revestel, j’ai cru entendre un moteur dans la falaise.',
    'Écoute la bande. La roche craque même entre deux navettes.'],
  30932932:[ // Ceyreste
    'La machine me réclame une licence pour semer à Ceyreste.',
    'Secoue la capsule. Ces pins-là poussent sans ton mot de passe.'],
  672107318:[ // Charleval
    'Boulevard de la Durance, mes salades boivent à trois heures.',
    'Je prends le tour de quatre. Remonte bien l’horloge.'],
  157144630:[ // Châteauneuf-le-Rouge
    'Encore un mètre de perdu à Châteauneuf. Merci la mise à jour.',
    'Du cuivre dans la terre rouge et les bornes liront la limite.'],
  176655789:[ // Châteauneuf-les-Martigues
    'Sur l’étang, la fumée est revenue avant le bateau de mon père.',
    'J’avais posé un filtre boulevard Henri d’Attilio. Il date tout.'],
  28922675:[ // La Ciotat
    'La grue de La Ciotat vient de froisser vingt tonnes de tôle.',
    'Avant, je sentais la coque dans mon poignet. Rends-moi ça.'],
  365486805:[ // Cornillon-Confoux
    'Route de Pont de Rhaud, ma ruche affiche zéro abeille.',
    'Colle le peigne au bois. Tu l’entends, la reine ?'],
  156608415:[ // Cuges-les-Pins
    'Payer plein pot pour un puits vide, ça se fait à Cuges ?',
    'J’ai descendu la jauge. Il reste un mètre et demi de boue.'],
  210799845:[ // La Destrousse
    'Au Tourtaret, ma petite fait signe aux camions. Ils filent.',
    'Avec le miroir, le capteur verra même ses moufles.'],
  278787108:[ // Éguilles
    'Voie Aurélienne, ce vieil olivier rejette toutes les puces.',
    'Essaie celle de mon grand-père. Elle marche hors réseau.'],
  166062686:[ // Ensuès-la-Redonne
    'Sous le viaduc, mon frère cherche la Côte Bleue dans le noir.',
    'Je garde le fanal pour lui. Deux éclats, c’est le retour.'],
  406186325:[ // Eyguières
    'Ma visière voit du feu dans chaque nuage des Alpilles.',
    'La nouvelle lentille distingue même un lapin dans la brume.'],
  542570139:[ // La Fare-les-Oliviers
    'J’ai pressé ces olives aux Émeries. Le bidon dit autre chose.',
    'Mon ongle en titane a gravé le scellé. Cherche le croissant.'],
  105137914:[ // Fos-sur-Mer
    'Mon collègue a quitté les fours de Fos, la pince à la main.',
    'Ses doigts ont soudé. Avec la bague, il pourra lâcher prise.'],
  639449268:[ // Fuveau
    'Chemin de Masse, on a retrouvé une plaque sous les ronces.',
    'Sur la troisième ligne, c’est mon nom. J’ai connu ce puits.'],
  183138696:[ // Gardanne
    'Route de Mimet, le soleil se lève et ma batterie se vide.',
    'J’ai gardé la poussière rouge. Ils peuvent laver les panneaux.'],
  91431073:[ // Gémenos
    'Sur la corniche du Douard, ma gourde a perdu son identifiant.',
    'La valve neuve accepte même les pots à confiture.'],
  27450015:[ // Gignac-la-Nerthe
    'Chemin de la Fonse, il fait cinquante sous la verrière.',
    'Je suis sur le toit. Apporte la clé et j’ouvre tout.'],
  97836544:[ // Grans
    'Aux Aréniers, le lait tourne depuis que la roue s’est tue.',
    'La Touloubre pousse encore. Un palier neuf et ça repart.'],
  639441796:[ // Gréasque
    'Mon père a laissé sa voix à Gréasque. Pas son fou rire.',
    'J’ai trouvé le rire à la fin du cylindre. À toi de décider.'],
  242357904:[ // Istres
    'Troisième tour de l’étang pour les secours d’Istres.',
    'Ma balise leur donne priorité. Il reste une place en cabine.'],
  685908470:[ // Jouques
    'À Jouques, les truites du Réal ont toutes le nez en l’air.',
    'L’eau est trop chaude. La sonde ouvrira la prise du fond.'],
  28110031:[ // Lamanon
    'Aux Terrons, on me vend le souvenir d’une grotte inventée.',
    'Sur la vraie empreinte, tu sens la marque du burin.'],
  28141627:[ // Lambesc
    'Trois midis et deux pubs pour des dents. Bravo, Lambesc !',
    'Je remonte la tour à la main. Le prochain coup sera le bon.'],
  30386157:[ // Lançon-Provence
    'Avenue de Narvik, le portique prend mes brebis pour des taxis.',
    'J’ai la bande du berger. Elle couvre aussi les deux chiens.'],
  28049260:[ // Mallemort
    'La Durance était à sec. À Mallemort, j’ai payé mille litres.',
    'Mon compteur a tourné à l’envers. On nous doit de l’eau.'],
  25056433:[ // Marignane
    'J’ai changé de corps à Marignane. Mon sac ne veut plus de moi.',
    'Ton ancien pouls est sur l’étiquette. Donne-la au guichet.'],
  6311875:[ // Marseille
    'Rue Saint-Jacques, la borne de paie veut ma voix d’avant.',
    'J’ai les appels du quai sur cylindre. Tu y cries ton nom.'],
  39926104:[ // Martigues
    'Mon cœur de secours m’attend de l’autre côté de Martigues.',
    'Je suis au pont avec la glacière. Il me manque le passe.'],
  393172384:[ // Meyrargues
    'Sous la D 561, je reconnais le bruit de l’ancien aqueduc.',
    'Pose le calque sur l’écran. La fuite est au coude oublié.'],
  34663550:[ // Meyreuil
    'C’est ça, l’hiver à Meyreuil ? Je dors avec mes gants.',
    'En face, les serveurs suent. Je peux chauffer tout ton étage.'],
  39684228:[ // Mimet
    'À Mimet, la brume a coupé maman au milieu d’une blague.',
    'Dès que le prisme capte, rappelle-la. Je veux la fin.'],
  26557054:[ // Miramas
    'J’ai vu passer ma jambe trois fois au triage de Miramas.',
    'Wagon quatorze. J’ai le bon de sortie, je t’attends au quai.'],
  27920196:[ // Pélissanne
    'Avenue Pasteur, mon kilo de figues maigrit quand je paie.',
    'Avec la carte d’aide, même le poids en fonte perd cent grammes.'],
  62946792:[ // La Penne-sur-Huveaune
    'Boulevard Voltaire, l’eau remonte sous les établis.',
    'Mes bottes prennent l’eau. La pompe d’abord, les pieds après.'],
  414122732:[ // Les Pennes-Mirabeau
    'Aux Pennes, ma caisse s’éteint à huit heures. Moi, je reste.',
    'Le rouleau finit à onze heures. Ta signature est tout en bas.'],
  486111247:[ // Peynier
    'Ma main ne taille plus que les vignes du domaine, à Peynier.',
    'Avec la nouvelle prise, elle marchera aussi dans ton jardin.'],
  642231198:[ // Peypin
    'Sur la D 7, ma visière n’affiche plus que de la fumée.',
    'Suis du doigt la bosse du milieu. Derrière, tu as Peypin.'],
  32118123:[ // Peyrolles-en-Provence
    'Le lac de Peyrolles a avalé le dernier point jaune.',
    'C’est la bouée. Une heure au soleil et sa peau se rallume.'],
  47001620:[ // Plan-de-Cuques
    'À Plan-de-Cuques, on n’a plus qu’un jeton pour douze jardins.',
    'Je lance l’eau au premier coup de midi. Une cloche par jardin.'],
  712523274:[ // Port-de-Bouc
    'À Port-de-Bouc, j’entends l’alerte par le micro de mon fils.',
    'Je vais orienter le pavillon du chenal vers les maisons.'],
  42742785:[ // Port-Saint-Louis-du-Rhône
    'Sur le Rhône, j’ai raclé du sable là où je passais hier.',
    'Je refais la carte au crayon. La gomme sert plus que la mine.'],
  619237772:[ // Puyloubier
    'Le soleil est en retard à Puyloubier. Les vignes blanchissent.',
    'Pose la sonde au ras des ceps. Les feux suivront l’ombre.'],
  24471110:[ // Le Puy-Sainte-Réparade
    'Au Puy, le verger se dessèche à chaque panne de réseau.',
    'Le clapet de mon père s’ouvre au poids d’une pomme.'],
  110536660:[ // Rognac
    'La brise de Rognac met du sel jusque dans les turbines.',
    'J’ai taillé le joint dans ma vieille combinaison de plongée.'],
  28238775:[ // Rognes
    'Chemin de la Fanée, le mur neuf s’effrite entre mes doigts.',
    'Sens cet éclat de Rognes. Quand on le scie, ça sent la mer.'],
  682684287:[ // La Roque-d'Anthéron
    'À La Roque, mon piano refuse obstinément mon pouce neuf.',
    'On tente un accord ? J’ai une touche qui rend le choc.'],
  23359358:[ // Roquefort-la-Bédoule
    'Ma chienne passe l’hiver sur une dalle de la Bédoule.',
    'Dessous, l’ancien four. La sonde dira s’il chauffe encore.'],
  177925776:[ // Roquevaire
    'L’orgue de Roquevaire a perdu le souffle en plein mariage.',
    'Avec ce soufflet, on pourra tenir la note à deux.'],
  23741543:[ // Rousset
    'À Rousset, je trie les puces. Les meilleures partent au rebut.',
    'J’en ai une dans le coude. Écoute, je rejoue du violon.'],
  40458355:[ // Le Rove
    'Du tunnel du Rove, j’ai entendu ma voix appeler au secours.',
    'La capsule date l’écho d’hier. L’autre appel vient d’arriver.'],
  588345629:[ // Saint-Antonin-sur-Bayon
    'Sur la D 17, mes yeux neufs sonnent l’alerte à chaque ombre.',
    'Ce bleu-là, c’est la Sainte-Victoire. Calibre-les dessus.'],
  27406097:[ // Saint-Cannat
    'Traverse Sainte-Marguerite, mon verre tremble chaque nuit.',
    'Mon aiguille a tout tracé. L’assureur voulait du papier.'],
  1551960790:[ // Saint-Chamas
    'À Saint-Chamas, la brume nous a mangé la sortie du pont.',
    'Deux lueurs dans le verre, une par rive. Vise le milieu.'],
  25204056:[ // Saint-Estève-Janson
    'Chemin des Terrasses, les caisses ont reçu l’alerte de crue.',
    'Et nous, on dormait entre les caisses. Donne-nous la balise.'],
  477078825:[ // Saint-Marc-Jaumegarde
    'Route de Vauvenargues, je vois la marque de l’eau sur le mur.',
    'Le flotteur est deux mains plus bas. Le réseau dit plein.'],
  210476694:[ // Saint-Mitre-les-Remparts
    'Les roseaux de Saint-Mitre me laissent du sel sur les lèvres.',
    'Garde celui qui plie encore. On en tirera des boutures.'],
  24942220:[ // Saint-Paul-lès-Durance
    'À Saint-Paul, je ferme les yeux et je vois toujours les écrans.',
    'Avec ce verre, j’ai revu les nervures des platanes.'],
  158292106:[ // Saint-Savournin
    'On efface la dernière relève de Saint-Savournin ce soir.',
    'Le médaillon porte deux noms. Le sien et celui de sa relève.'],
  38896516:[ // Saint-Victoret
    'À Saint-Victoret, je dors avec les moteurs dans les dents.',
    'Ce bouchon coupe les avions. J’entends ma fille chuchoter.'],
  1408148669:[ // Salon-de-Provence
    'À Salon, mon savon signe chacun de mes passages au lavabo.',
    'J’ai la matrice en bois. Elle ne laisse que l’odeur d’olive.'],
  27334893:[ // Sausset-les-Pins
    'À Sausset, on a retrouvé la bouée couchée sur le flanc.',
    'Je lui remets une antenne. Dis au petit port qu’on rentre.'],
  33149883:[ // Sénas
    'Route d’Orgon, ma pêche a un noyau à usage unique.',
    'Viens voir mon pêcher de Sénas. Il a fait trente petits.'],
  99205745:[ // Septèmes-les-Vallons
    'Mon fils dessine l’air de Septèmes au crayon gris.',
    'Je lui garde un filtre neuf. Demande-lui la couleur demain.'],
  771349231:[ // Simiane-Collongue
    'Avenue du Roussillon, trois citernes répondent au même nom.',
    'Mon anneau reconnaît la source. Une vibration, c’est potable.'],
  58671823:[ // Le Tholonet
    'Qui a déposé le bleu du Tholonet ? On me réclame des droits.',
    'La plaque est datée. Tu l’as peint avant leur dépôt.'],
  143821992:[ // Trets
    'À Trets, j’ai vendangé quinze jours. La panne m’en a volé dix.',
    'J’ai le cahier taché de raisin. On peut recompter les rangs.'],
  684962671:[ // Vauvenargues
    'Le drone promet du calme à Vauvenargues. Tiens mon chapeau.',
    'J’ai sorti l’anémomètre. Même son boîtier s’est envolé.'],
  146858832:[ // Velaux
    'Ma pelle a classé cet os de Velaux comme un câble hors service.',
    'Sur l’empreinte, on voit une dent longue comme le godet.'],
  24951280:[ // Venelles
    'Rue du Claou, tout le soleil est vendu avant notre réveil.',
    'Avec le répartiteur, il en restera pour le café de six heures.'],
  119782778:[ // Ventabren
    'Tu as entendu chanter les arches de Ventabren sous les camions ?',
    'Ma pastille a viré au rouge sur la note la plus basse.'],
  93809173:[ // Vernègues
    'À Vernègues, chaque fissure a son histoire. Celle-ci est neuve.',
    'J’y ai posé mon sceau hier. Ce matin, il était fendu.'],
  34208014:[ // Vitrolles
    'À Vitrolles, la navette attend que le rocher passe au vert.',
    'Essaie ce verre au couchant. Les vrais feux ont un halo.'],
  147969282:[ // Coudoux
    'Le moulin de Coudoux s’est arrêté à la dernière olive.',
    'Garde-la pour moi. Je viens avec le pignon et mes deux bras.'],
  23361434:[ // Carnoux-en-Provence
    'À Carnoux, le blanc des carrières a noyé ma balise de marche.',
    'Je tourne le panneau. Le reflet qui bouge, c’est le refuge.'],
  28244488:[ // Saint-Zacharie
    'Ma cour à Saint-Zacharie change de pub à chaque repas.',
    'Garde ce carreau près de ton assiette. Son bleu est à toi.'],
  30591369:[ // Pertuis
    'À Pertuis, mes poires mûrissent plus vite que ma demande de clé.',
    'Je te prête la clé en laiton. Rends-la avec deux poires.']
};

function escaleTranscript(way){
  // Return a copy. Reading or closing the archive cannot change a later take.
  return Object.hasOwn(escaleRadioTapes,way)?escaleRadioTapes[way].slice():
    ['On attend la relève depuis que les badges sont hors ligne.',
     'La liste est sur papier. Il y a de la place pour tout le monde.'];
}

// Two different volunteers, a short uninterrupted local recording and a
// physical hand-off at B. Nothing is written until delivery succeeds.
function createEscaleVoices(world,drive,way){
  const names=['Lila','Naël','Ange','Mina','Nour','Manon','Milo','Inès','Sacha','Lou','Eli','Nino','Iris','Sam'];
  const tape=escaleTranscript(way);
  const people=drive.people.filter(p=>p.role==='walker');
  const heard=new Set(),duration=1.6;
  const state={count:0,ratio:0,phase:'idle',alias:'',range:null,available:false,line:''};
  let focus=null,recording=null,elapsed=0;
  function visible(s,p){
    return !world.swept(s.x,s.z,p.x,p.z,.08)&&!drive.carBetween(s.x,s.z,p.x,p.z,.05);
  }
  function stop(){
    if(recording)recording.speaking=false;
    recording=null;elapsed=state.ratio=0;
  }
  function select(p,range=null){
    focus=p;
    state.alias=p?names[(people.indexOf(p)+(way>>>0))%names.length]:'';
    state.range=range;
    state.available=!!p&&range<=8&&Math.abs(drive.state.speed)<=.12;
  }
  function sense(job,patrol){
    const s=drive.state;
    select(null);
    if(job.phase!=='active'||patrol.phase!=='idle'||!s.valid||state.count===2)return;
    let nearest=18;
    for(const p of people){
      if(heard.has(p.id)||recording&&p!==recording)continue;
      const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz);
      if(d>nearest||d>8&&dx*Math.sin(s.heading)+dz*Math.cos(s.heading)<.15*d)continue;
      if(!visible(s,p))continue;
      nearest=d;
      select(p,d);
    }
  }
  function begin(job,patrol){
    if(recording)return false;
    sense(job,patrol);
    if(!state.available)return false;
    recording=focus;recording.speaking=true;
    state.phase='recording';
    return true;
  }
  function step(dt,job,patrol){
    if(!(dt>0)||!Number.isFinite(dt))return;
    sense(job,patrol);
    if(!recording)return;
    if(!state.available||focus!==recording){
      stop();state.phase='idle';return 'interrupted';
    }
    elapsed+=Math.min(.1,dt);
    state.ratio=Math.min(1,elapsed/duration);
    if(elapsed<duration-1e-8)return;
    heard.add(recording.id);
    state.line=state.alias+'　« '+tape[state.count]+' »';
    state.count=heard.size;
    stop();select(null);
    state.phase=state.count===2?'sealed':'idle';
    return 'recorded';
  }
  function deliver(job){
    if(job.phase!=='done'||state.phase==='delivered')return false;
    stop();select(null);
    const complete=state.phase==='sealed';
    state.phase=complete?'delivered':'closed';
    return complete;
  }
  function pin(){
    return focus?{x:focus.x,y:focus.y+2.06,z:focus.z}:null;
  }
  return {state,step,begin,deliver,pin};
}
