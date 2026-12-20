// Fictional dispatches keyed by the exact commune names in the regional atlas.
// The route supplies the only coordinates. Contacts and recipients are fictional.
function createEscaleDelivery(name,route) {
  const dispatches={
    'Aix-en-Provence':['La dernière fontaine','Naïma Sorel','Diapason de quartz','Les fontaines murmurent la même heure depuis trois nuits. Portez ce diapason au fontainier pour rendre sa voix à chacune.'],
    'Allauch':['L’ombre du moulin','Lino Astier','Bobine de cuivre','Le mistral tourne pour les tours privées. Livrez la bobine au moulin pour que les maisons du versant retrouvent la lumière.'],
    'Alleins':['Les mains de la récolte','Awa Brun','Registre de cueillette','Le moulin paie les machines et oublie les saisonniers. Remettez au syndicat les empreintes des mains qui ont cueilli les olives.'],
    'Aubagne':['Le visage dans l’argile','Mireille Saïd','Moule de terre rouge','Une fonderie imprime des visages sous licence. Confiez au santonnier le dernier moule libre du quartier.'],
    'Auriol':['Le pouls de l’Huveaune','Elio Brémond','Capteur de berge','L’Huveaune monte sous les passerelles. Apportez au veilleur le capteur qui réveillera les maisons basses.'],
    'Aurons':['Une nuit sans veille','Sacha Valette','Obturateur optique','Les projecteurs du sommet effacent les étoiles. Portez à la vigie cet obturateur pour rendre une heure de nuit aux oiseaux.'],
    'La Barben':['Un pont pour les bêtes','Iris Salvi','Plaque thermique','Les barrières autonomes prennent les animaux pour des intrus. Livrez au refuge une plaque qui ouvrira leur passage.'],
    'Beaurecueil':['La montagne absente','Farid Vidal','Diapositive argentique','Le ciel publicitaire masque la Sainte-Victoire. Portez à la classe du matin une vue du massif prise avant les écrans.'],
    'Belcodène':['Les lampes sous terre','Toni Arnaud','Carte des galeries','Le cadastre a oublié les anciennes galeries. Remettez le relevé au géomètre avant que les foreuses du lotissement ne descendent.'],
    "Berre-l'Étang":['La marée de verre','Sofia Borel','Fiole de saumure','Les balises de l’étang annoncent une eau parfaite. Apportez au laboratoire la fiole où brillent encore les rejets de la nuit.'],
    'Bouc-Bel-Air':['Le prix de l’air','Lila Maurin','Membrane respiratoire','Les poumons loués du quartier viennent de passer au tarif de pointe. Livrez au dispensaire une membrane lavable sans abonnement.'],
    'La Bouilladisse':['Le dernier car','Nora Aubert','Relais de desserte','Le réseau a rayé la tournée du soir. Apportez au conducteur ce relais pour que les équipes de nuit puissent rentrer.'],
    'Cabriès':['Après la fermeture','Malo Kader','Clé de réserve','Les vitrines jettent leurs repas à minuit. Remettez la clé au collectif qui les redistribue aux employés des centres commerciaux.'],
    'Cadolive':['La poussière noire','Ada Fabre','Mémoire de casque','Le bassin minier a perdu la liste des malades. Portez au médecin les relevés d’air gardés dans ce casque.'],
    'Carry-le-Rouet':['La ligne des oursins','Rita Rossi','Sonde des fonds','Les pêcheurs voient blanchir les rochers de la Côte Bleue. Confiez la sonde au plongeur pour délimiter le refuge.'],
    'Cassis':['Le silence des falaises','Enzo Melki','Enregistreur de roche','Les navettes couvrent le bruit des fissures. Portez au poste de veille l’enregistrement de la falaise avant le prochain départ.'],
    'Ceyreste':['Les pins de secours','Alma Simon','Capsule de graines','Une pépinière veut breveter les pins du versant. Livrez les graines sauvages à la banque commune.'],
    'Charleval':['Un tour d’eau','Mina Ricard','Horloge de vanne','Le canal distribue toute l’eau au premier abonné. Apportez aux maraîchers une horloge qui partage la nuit entre les parcelles.'],
    'Châteauneuf-le-Rouge':['Les terres rouges','Yanis Ferri','Pigment conducteur','Les bornes ne lisent plus les limites des terres communes. Livrez au géomètre la peinture qui les rend visibles aux machines.'],
    'Châteauneuf-les-Martigues':['La part du vent','Clara Boyer','Filtre témoin','Le vent a tourné sur les ateliers de l’étang. Portez à la permanence de santé le filtre posé cette nuit sous les cheminées.'],
    'La Ciotat':['Les bras du chantier','Zohra Caron','Limiteur de couple','Une grue serre trop fort les coques depuis sa dernière mise à jour. Livrez la pièce au chantier avant la relève.'],
    'Cornillon-Confoux':['La voix des ruches','Gaël Roux','Peigne acoustique','Les ruches de la colline ont cessé de chanter sur le réseau. Confiez ce peigne à l’apicultrice pour écouter les essaims sur place.'],
    'Cuges-les-Pins':['Le fond de la plaine','Luz Marin','Jauge souterraine','Sous les pins, les puits se vident et les compteurs restent verts. Apportez cette jauge à la coopérative de la plaine.'],
    'La Destrousse':['Le virage oublié','Dario Blanc','Miroir de guidage','Les convois sans pilote ignorent la traversée des écoliers. Livrez au cantonnier le miroir qui leur renverra le signal.'],
    'Éguilles':['Le dernier rang','Omar Pons','Puce de greffe','Les oliviers du plateau refusent une greffe sous licence. Remettez à la pépinière une puce compatible avec les arbres anciens.'],
    'Ensuès-la-Redonne':['À flanc de mer','Tess Collet','Batterie de fanal','Sous le viaduc, le dernier fanal a perdu sa charge. Apportez sa batterie à la vigie pour guider les petites barques.'],
    'Eyguières':['Les yeux des Alpilles','Jade Mistral','Lentille infrarouge','La vigie des Alpilles ne distingue plus la fumée de la brume. Livrez sa nouvelle lentille au guetteur.'],
    'La Fare-les-Oliviers':['Huile de minuit','Moussa Durand','Scellé de pressoir','Les bidons du moulin changent de provenance pendant le transport. Portez au maître huilier un scellé gravé par les récoltants.'],
    'Fos-sur-Mer':['Le quart de fonte','Binta Lopez','Bague réfractaire','La chaleur des fours a soudé la main artificielle d’un ouvrier. Remettez au réparateur la bague qui libérera ses doigts.'],
    'Fuveau':['Les noms du fond','Maé Navarro','Plaque de mine','Des familles réclament les noms effacés d’un ancien puits. Portez à l’archiviste la plaque sauvée de la fonte.'],
    'Gardanne':['La preuve rouge','Nabil Chauvet','Cartouche de poussière','Une pluie rouge a couvert les panneaux solaires. Livrez au collectif de riverains la cartouche prélevée avant le nettoyage.'],
    'Gémenos':['L’eau de la vallée','Ilyes Girard','Valve de source','La source ne reconnaît plus les gourdes ordinaires. Confiez au fontainier une valve qui ne demande aucun identifiant.'],
    'Gignac-la-Nerthe':['Les jardins sous verre','Anna Barthès','Clé de verrière','Le soleil frappe et les serres restent fermées faute de crédit. Apportez aux ouvriers la commande manuelle des verrières.'],
    'Grans':['La roue de la Touloubre','Léna Perrin','Palier en céramique','La roue qui alimente les chambres froides s’est grippée. Livrez son palier au meunier avant la tournée des laitiers.'],
    'Gréasque':['Le souffle du puits','Tao Rey','Cylindre sonore','Le musée a perdu la voix du dernier mineur. Portez ce cylindre à sa fille pour qu’elle choisisse ce qui sera diffusé.'],
    'Istres':['Le ciel loué','Inès Valon','Balise civile','Les couloirs aériens privés repoussent les secours autour de l’étang. Livrez leur balise à l’équipe médicale.'],
    'Jouques':['Au bord du Réal','Yuna Petit','Sonde de fraîcheur','Le Réal chauffe derrière les moulins. Apportez à la piscicultrice la sonde qui déclenche l’arrivée d’eau fraîche.'],
    'Lamanon':['Les mémoires de pierre','Samir Millet','Empreinte minérale','Des visiteurs augmentés ont recouvert la roche de faux souvenirs. Confiez l’empreinte originale au gardien du site.'],
    'Lambesc':['L’heure des cloches','Anouk Bertrand','Échappement mécanique','La tour sonne au rythme des annonces payantes. Portez à l’horloger la pièce qui rendra midi aux habitants.'],
    'Lançon-Provence':['La piste des bergers','Luca Vial','Bande de passage','Les péages mobiles barrent le passage du troupeau. Livrez au berger la bande qui rend sa route visible aux portiques.'],
    'Mallemort':['La dette du barrage','Maya Pélissier','Compteur de débit','Les pompes de la Durance facturent même les jours de coupure. Apportez au conseil des irrigants leur compteur indépendant.'],
    'Marignane':['Les bagages sans corps','Rami Roche','Étiquette biométrique','Un voyageur a changé de corps en escale. Portez au guichet l’étiquette qui lui rendra sa valise et son ancien nom.'],
    'Marseille':['Les voix du quai','Leïla Costa','Cylindre de voix','Le port exige une voix certifiée pour toucher sa paie. Livrez au syndicat les voix des dockers dont les implants ont lâché.'],
    'Martigues':['Le passage des deux rives','Jo Vezzoli','Passe de pont','Le canal coupe une équipe de soins de ses patients. Apportez au passeur le laissez-passer commun aux deux rives.'],
    'Meyrargues':['L’aqueduc fantôme','Rania Lacroix','Calque hydraulique','Les cartes neuves ont effacé les vieux conduits. Portez au service des eaux le calque qui révèle la fuite sous la chaussée.'],
    'Meyreuil':['La chaleur perdue','Éva Rolland','Échangeur miniature','Les serveurs rejettent de la chaleur pendant que les logements gèlent. Remettez cet échangeur à la régie de quartier.'],
    'Mimet':['La neige des écrans','Sami Bastide','Prisme de relais','Sur les hauteurs, la brume coupe les appels des hameaux. Portez ce prisme au technicien du relais optique.'],
    'Miramas':['Le wagon de trop','Malik Fournier','Bordereau de triage','Un wagon de prothèses tourne sans destinataire. Livrez au chef de triage le bordereau signé par la clinique.'],
    'Pélissanne':['Les poids du marché','Anaïs Michel','Masse étalon','Les balances du marché retirent quelques grammes à chaque retrait social. Apportez la masse étalon aux marchands.'],
    'La Penne-sur-Huveaune':['Le courant du soir','Zoé Brunet','Relais de pompe','Les eaux usées remontent vers les ateliers de la vallée. Portez le relais au mécanicien de la station de pompage.'],
    'Les Pennes-Mirabeau':['Le dernier ticket','Kamel Jourdan','Rouleau de reçus','Les caisses automatiques nient les heures supplémentaires. Remettez aux employés les reçus de la dernière fermeture.'],
    'Peynier':['Les circuits de la vigne','Milo Vernet','Connecteur de sécateur','Les mains agricoles sont verrouillées sur le matériel du domaine. Livrez un connecteur universel à l’équipe de taille.'],
    'Peypin':['Le revers de la colline','Aïcha Maurel','Carte en relief','La fumée brouille les visières. Apportez aux volontaires une carte qu’ils pourront lire du bout des doigts.'],
    'Peyrolles-en-Provence':['La peau du lac','Noé Legrand','Pellicule solaire','La bouée de secours dérive sans lumière sur le lac. Livrez au sauveteur une pellicule qui se recharge au soleil.'],
    'Plan-de-Cuques':['Le jardin partagé','Elisa Dumas','Jeton de bassin','Les jardins n’ont plus qu’un seul tour d’eau. Remettez le jeton à la gardienne pour qu’elle le partage entre les familles.'],
    'Port-de-Bouc':['La sirène muette','Idris Vidal','Pavillon de sirène','Les ateliers ont gardé leurs sirènes, les maisons ont perdu la leur. Portez ce pavillon à la vigie du chenal.'],
    'Port-Saint-Louis-du-Rhône':['La bouche du fleuve','Nina Carmona','Carte des bancs de sable','Le Rhône a déplacé ses bancs pendant la nuit. Livrez aux pilotes le relevé des pêcheurs avant le retour des barges.'],
    'Puyloubier':['La vigne des ombres','Tina Aubry','Capteur de gel','La Sainte-Victoire coupe le premier soleil. Portez au vigneron le capteur qui réveillera les chaufferettes au gel.'],
    'Le Puy-Sainte-Réparade':['Les eaux de reprise','Yacine Faure','Clapet de canal','La vanne du verger se referme dès que le réseau tombe. Livrez au garde du canal un clapet mécanique.'],
    'Rognac':['Le sel des turbines','Pia Laurent','Joint anticorrosion','La brise de l’étang ronge les turbines du quartier. Remettez ce joint à la maintenance pour préserver le courant de nuit.'],
    'Rognes':['La carrière des échos','Hugo Valès','Éclat de pierre blonde','Un atelier remplace la pierre locale par une résine friable. Confiez au tailleur le fragment qui servira de témoin.'],
    "La Roque-d'Anthéron":['La touche sensible','Mona Ferrer','Touche à retour tactile','Le piano refuse la main synthétique du soliste. Portez à l’accordeur la dernière touche sensible avant le concert.'],
    'Roquefort-la-Bédoule':['Le four endormi','Léo Pastor','Thermocouple','Un ancien four garde une poche de chaleur sous les ateliers. Apportez au surveillant la sonde qui donnera l’alerte.'],
    'Roquevaire':['Les notes de l’orgue','Alix Bonnet','Soufflet souple','L’orgue ne respire plus que par un compresseur payant. Livrez au facteur d’orgues un soufflet indépendant.'],
    'Rousset':['Le grain de silicium','Sonia Leroy','Plaquette de silicium','La chaîne de contrôle écarte les puces destinées aux prothèses libres. Apportez cet échantillon à l’atelier coopératif.'],
    'Le Rove':['Le tunnel des voix','Bilal Perez','Capsule acoustique','Le tunnel renvoie des appels sans date. Livrez au veilleur la capsule qui sépare un appel vivant de son écho.'],
    'Saint-Antonin-sur-Bayon':['Le bleu du massif','Paul Cévenol','Nuancier optique','Les yeux artificiels confondent le bleu des ombres et celui de la fumée. Portez le nuancier aux guetteurs du massif.'],
    'Saint-Cannat':['Le sol en veille','Aya Moreau','Aiguille sismique','Le réseau filtre les secousses trop faibles pour les assureurs. Confiez au poste de veille une aiguille qui garde chaque trace.'],
    'Saint-Chamas':['Un pont de lumière','Giulia Mas','Verre de lanterne','Les brumes de l’étang avalent le passage du soir. Livrez au gardien le verre qui dédouble la lumière du pont.'],
    'Saint-Estève-Janson':['Le lit de la Durance','Amel Picard','Balise de crue','Les capteurs du fleuve ne préviennent que les entrepôts assurés. Portez cette balise au camp des saisonniers.'],
    'Saint-Marc-Jaumegarde':['Le niveau des eaux','Joan Chabert','Flotteur témoin','Le réservoir perd de l’eau depuis le dernier orage. Apportez le flotteur à la vigie pour contrôler les chiffres du réseau.'],
    'Saint-Mitre-les-Remparts':['Le rempart de sel','Lucie Garcia','Échantillon de roseau','Le sel gagne les roselières. Livrez au laboratoire le dernier roseau qui résiste sans traitement industriel.'],
    'Saint-Paul-lès-Durance':['Le soleil captif','Nadim Aubert','Verre polarisant','Les opérateurs des salles de lumière ont les yeux brûlés par leurs affichages. Remettez ce verre au service de santé.'],
    'Saint-Savournin':['Le grisou des archives','Maud Roussel','Médaillon de relève','Une veuve cherche la dernière relève de la mine. Portez son médaillon aux archivistes avant l’effacement des anciens registres.'],
    'Saint-Victoret':['Le sommeil des pistes','Ali Masson','Bouchon adaptatif','Le trafic de nuit traverse les murs antibruit. Livrez au foyer un prototype qui laisse passer les alarmes et les voix.'],
    'Salon-de-Provence':['La mémoire du savon','Dina Vidal','Matrice de savon','Les savonneries doivent désormais marquer les acheteurs au lavage. Portez à la coopérative la dernière matrice sans traceur.'],
    'Sausset-les-Pins':['Au ras des vagues','Esther Vidal','Antenne de bouée','La houle a couché le relais des pêcheurs. Confiez l’antenne à l’équipe du petit port avant la sortie du soir.'],
    'Sénas':['Un fruit sans code','Paco Giraud','Noyau de pêche','Les vergers louent jusqu’aux graines de la récolte. Portez à la pépinière le noyau d’un arbre qui se reproduit encore librement.'],
    'Septèmes-les-Vallons':['Les poumons des vallons','Maria Dahan','Cassette filtrante','Les particules s’accumulent au creux des vallons. Apportez la cassette au centre de soins pour les enfants qui rentrent à pied.'],
    'Simiane-Collongue':['Le collier des sources','Jules Kaci','Anneau de mesure','Les citernes partagent le même numéro sur le réseau. Portez au puisatier la bague qui identifiera la source potable.'],
    'Le Tholonet':['La lumière empruntée','Nadia Bertrand','Plaque photosensible','Des peintres revendiquent la couleur que leurs yeux augmentés ont enregistrée. Remettez la plaque originale à leur avocate.'],
    'Trets':['Le droit de vendange','Jean Camus','Cahier de rangs','Le domaine a perdu les contrats des vendangeurs après une panne. Portez aux délégués le double manuscrit du cahier.'],
    'Vauvenargues':['La chambre du vent','Léna Salem','Anémomètre pliant','Les drones du versant volent sur des prévisions achetées en ville. Apportez à la vigie un capteur pour lire les rafales sur place.'],
    'Velaux':['Le fossile des machines','Eden Martin','Empreinte de fouille','Une pelleteuse a trouvé un os que son logiciel ne reconnaît pas. Confiez l’empreinte au musée avant la reprise du chantier.'],
    'Venelles':['L’aube en partage','Tom Ayoub','Répartiteur solaire','Les toits revendent tout le soleil du matin aux tours. Livrez au foyer des anciens un répartiteur qui réserve leur part.'],
    'Ventabren':['Sous les arches','Inès Jourdan','Pastille de contrainte','Les arches de l’aqueduc vibrent au passage des convois. Portez au contrôleur la pastille qui enregistre les tensions de la pierre.'],
    'Vernègues':['Les murs qui parlent','Ariane Cohen','Sceau de fissure','Le village reconstruit garde en mémoire les secousses passées. Remettez au maçon un sceau qui signale les fissures nouvelles.'],
    'Vitrolles':['Le rouge des pistes','Émile Castro','Visière de piste','Au soleil couchant, les visières confondent le rocher rouge et les feux de position. Livrez le nouveau verre à la navette.'],
    'Coudoux':['Le moulin à crédit','Sara Bernard','Pignon de rechange','Le pressoir s’arrête quand le compte de la coopérative tombe à zéro. Portez au moulin la pièce de sa commande manuelle.'],
    'Carnoux-en-Provence':['Le refuge de craie','Rachid Noël','Panneau réflecteur','Les carrières éblouissent les guides automatiques. Livrez au refuge le panneau qui signalera son entrée aux marcheurs.'],
    'Saint-Zacharie':['Le dernier carreau','Lucia Dufour','Carreau de céramique','Les façades changent de couleur au gré des annonceurs. Remettez à la faïencerie le carreau qui garde le bleu du village.'],
    'Pertuis':['La clé du verger','Saïd Pujol','Clé de chambre froide','La récolte attend sous le soleil de la Durance. Portez au gardien la clé mécanique qui ouvrira les chambres froides.']
  };
  const [title,client,cargo,story]=Object.hasOwn(dispatches,name)?dispatches[name]:
    ['Le courrier de garde','Lila Neri','Mémoire de relève','Livrez les consignes à la nouvelle équipe de garde.'];
  const points=route.map(([x,z])=>[x,z]);
  const last=points.length-1,metres=[0];
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(last<1||points.some(p=>!p.every(Number.isFinite)))throw Error('Trajet incomplet');
  for(let i=1;i<=last;i++)metres.push(metres[i-1]+gap(points[i],points[i-1]));
  const total=metres[last];
  if(!total)throw Error('Trajet sans distance');
  const state={title,client,cargo,brief:name+' · '+story,index:0,target:points[0],phase:'ready',
    elapsed:0,total,distance:0,progress:0,remaining:total,par:Math.ceil(total/4+10),
    range:0,missed:false,hint:'Arrêtez-vous au départ.'};
  let previous,next=0,rejoin=false;
  const valid=p=>p&&[p.x,p.z,p.speed].every(Number.isFinite);
  function guide(p){
    const i=rejoin?next-1:next,t=points[i],a=points[i-1];
    state.index=i;state.target=t;state.range=gap(p,t);
    state.missed=rejoin||!!(a&&state.range>4&&(p[0]-t[0])*(t[0]-a[0])+(p[1]-t[1])*(t[1]-a[1])>0);
    state.distance=metres[Math.max(0,next-1)];
    state.progress=state.distance/total;state.remaining=total-state.distance;
    state.hint=rejoin?'Revenez au dernier point validé.':state.missed?'Revenez au passage manqué.':
      i===0?'Arrêtez-vous au départ.':i===last?'Arrêtez-vous pour livrer.':'Passage '+i+' sur '+last;
  }
  function step(dt,player){
    if(state.phase==='done'||!valid(player)||!Number.isFinite(dt)||dt<=0)return;
    const p=[player.x,player.z];
    if(!next)return guide(p);
    state.elapsed+=dt;
    const length=gap(previous,p);
    // A GPS relocation is never a continuous crossing.
    if(length>1+Math.min(dt,1)*(player.kind==='foot'?12:70))rejoin=true;
    if(rejoin){
      if(gap(p,points[next-1])<=4)rejoin=false;
    }else if(length>0){
      const dx=p[0]-previous[0],dz=p[1]-previous[1];
      let cursor=0;
      while(next<last){
        const t=points[next];
        const u=Math.max(cursor,Math.min(1,((t[0]-previous[0])*dx+(t[1]-previous[1])*dz)/(length*length)));
        if(Math.hypot(previous[0]+u*dx-t[0],previous[1]+u*dz-t[1])>4)break;
        cursor=u;next++;
      }
    }
    previous=p;guide(p);
  }
  function interact(player){
    if(state.phase==='done')return 'Livraison déjà effectuée.';
    if(!valid(player))return 'Position indisponible.';
    const p=[player.x,player.z];
    guide(p);
    if(rejoin||next>0&&next<last)return state.hint;
    if(state.range>4)return 'Approchez-vous du point de rendez-vous.';
    if(Math.abs(player.speed)>.45)return 'Immobilisez-vous pour le transfert.';
    if(!next){
      previous=p;next=1;state.phase='active';
      state.par=Math.ceil(total/(player.kind==='foot'?3.5:12)+12);
      guide(p);
      return 'Fret confié · '+cargo;
    }
    if(gap(previous,p)>1)return 'Position à confirmer sur place.';
    Object.assign(state,{phase:'done',target:null,distance:total,remaining:0,progress:1,missed:false,
      hint:state.elapsed<=state.par?'Livraison dans les temps.':'Livraison effectuée après le délai indicatif.'});
    return state.hint;
  }
  return {state,step,interact};
}
