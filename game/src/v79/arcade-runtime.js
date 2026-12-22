/* SOMA v79 arcade — shell des bornes du Passage Hikari et API window.__SOMA_ARCADE79__.
 * Catalogue dédoublonné des bibles Hikari (lots 08 à 11), mode borne plein écran isolé,
 * pause native du jeu (openModal/closeModals), aucune échéance n'avance pendant la borne,
 * records locaux bornés dans state.flags['arcade79.records'] (sérialiseur v37 natif, aucune clé localStorage).
 * Pas de jeton payant, pas de pari, pas de récompense aléatoire : jetons de démo gratuits et fictifs.
 *
 * Dédoublonnage (consignes des bibles) :
 *  - A01 Mistral Drift + AR05 Calade Velocity + MA11 Calanques Rally + A09 Retro Rally -> AR05 « Mistral Drift » (jouable).
 *  - A02 Circuit NULL = AR07 (jouable) · A03 = AR08 Gabian Squadron · A04 = AR10 Pixel Darse · A05 = AR09 Neon Blocks (jouable)
 *    · A10 = AR12 Memory Maze · A06 Hikari Beat -> moteur de rythme commun (RH01) · A07 Mecha Workshop -> LO09 Studio Mecha
 *    · A12 Avatar Arena -> CA07 Avatar League. A08 Calanque Dive et A11 Port Defender restent des fiches propres.
 *  - AR11 Capsule Atelier -> PR01 (PR01–05 approfondissent AR11 ; non compté en double).
 *  - AR06 Darse Skiff GP + MA12 Skiff du Vieux-Port -> AR06.
 *  - MA01 Tambours du Mistral : borne propre sur le contrôleur tambour RH01, thème et charts provençaux (jouable).
 *  - MA02 -> RH02 (thème guitare), MA03 -> RH05 (thème tapis), MA04 -> RH06 (thème cercle), MA05 -> RH07 (thème DJ),
 *    MA06 -> RH08 (clavier / soufflet) : thèmes des contrôleurs RH, pas de machines nouvelles.
 *  - MA08 Boules du Mistral -> MA07 Pétanque 2197 (le vent fictif de MA08 est intégré, jouable). */
(function(root){
  'use strict';
  const RECORD_KEY='arcade79.records';
  const DIFFICULTIES=['initiation','normal','expert','master'];
  const DIFF_LABELS={initiation:'Initiation',normal:'Normal',expert:'Expert',master:'Master'};
  const RANKS=['S','A','B','C','D'];
  const MAX_PLAYS=1e6,MAX_SCORE=1e7;

  // [code, id, titre, japonais, genre, contrôleur, lieu, jouable, illustration, résumé, alias, moteur]
  const RAW=[
    ['RH01','doko-mistral','Doko Mistral','ドコ・ミストラル','rythme · tambour','deux grands tambours (centre et bord)','circuit-16',true,'borne-doko-mistral','Frappez le centre ou le bord, enchaînez doubles frappes et roulements sur quatre morceaux originaux.',['A06'],'doko'],
    ['RH02','riff-forge','Riff Forge','リフ・フォージ','rythme · guitare','guitare à frettes et médiator','circuit-16',true,null,'Accords, notes tenues et grattage sur un manche lumineux ; thème rock de la Joliette (MA02).',['MA02'],'frets'],
    ['RH03','pulse-canvas','Pulse Canvas','パルス・キャンバス','rythme · commandes multiples','cinq disques rotatifs lumineux','circuit-16',true,null,'Frapper, tourner et maintenir cinq disques au rythme.',[],'discs'],
    ['RH04','air-hikari','Air Hikari','エア・ヒカリ','rythme · gestes aériens','bande tactile et capteurs','circuit-16',true,null,'Glisser, maintenir et lever les mains au-dessus d’une bande tactile.',[],'air'],
    ['RH05','step-phocee','Step Phocée','ステップ・フォセ','rythme · danse','tapis lumineux quatre flèches','circuit-16',true,'borne-step-phocee','Quatre flèches, doubles et tenues sur le tapis ; le thème Bal des Deux Rives (MA03) y est intégré.',['MA03'],'step'],
    ['RH06','orbit-beat','Orbit Beat','オービット・ビート','rythme · écran circulaire','anneau de boutons et dalle ronde','circuit-16',true,'borne-orbit-beat','Touchez les huit boutons de l’anneau et suivez les arcs ; thème Cercle du Soleil (MA04).',['MA04'],'orbit'],
    ['RH07','twin-vinyl','Twin Vinyl','ツイン・ヴァイナル','rythme · DJ','deux platines et touches','scene-frequence',true,null,'Scratch, accords et mix ; thème Fréquence 13 (MA05).',['MA05'],'decks'],
    ['RH08','key-cascade','Key Cascade','キー・カスケード','rythme · clavier','sept touches lumineuses','circuit-16',true,null,'Notes, accords et tenues ; thème Accordéon Photon et soufflet simulé (MA06).',['MA06'],'keys7'],
    ['RH09','drum-darse','Drum Darse','ドラム・ダルス','rythme · batterie','pads et pédale','circuit-16',true,null,'Rythmes, fills et coordination pieds-mains.',[],'drums'],
    ['RH10','prism-touch','Prism Touch','プリズム・タッチ','rythme · dalle tactile','grille lumineuse','circuit-16',true,null,'Toucher les cases, suivre les motifs et les glissés.',[],'grid9'],
    ['RH11','rail-pulse','Rail Pulse','レール・パルス','rythme · curseurs','deux curseurs et boutons','circuit-16',true,null,'Trajectoires et frappes synchrones sur deux rails.',[],'sliders'],
    ['RH12','voice-circuit','Voice Circuit','ボイス・サーキット','rythme · chant','micro (option sans micro)','scene-frequence',true,null,'Hauteur et durée de la voix ; mode sans micro prévu.',[],'voice'],
    ['RH13','duo-motion','Duo Motion','デュオ・モーション','rythme · danse gestuelle','capteurs de mouvement (mode assis)','circuit-16',true,null,'Poses et mouvements à deux, avec un mode assis.',[],'duo'],
    ['RH14','pop-signal','Pop Signal','ポップ・シグナル','rythme · boutons','neuf gros boutons colorés','circuit-16',true,null,'Séquences et accords sur neuf boutons.',[],'pop9'],
    ['MA01','tambours-du-mistral','Tambours du Mistral','ミストラルの太鼓','rythme · tambour provençal','tambour (contrôleur RH01) en habillage tambourin','circuit-16',true,null,'Le contrôleur tambour de RH01 en thème provençal : tambourin, galoubet et percussions portuaires.',[],'doko-provence'],
    ['AR01','euromed-zero','Euromed Zero','ユーロメッド・ゼロ','tir sur rails SF','pistolet optique fictif','circuit-16',true,null,'Cibles robotiques fictives, couverture et score ; aucun entraînement réel.',[],'rail-euromed'],
    ['AR02','neree-rescue','Nérée Rescue','ネレ・レスキュー','tir sur rails sous-marin','contrôleur à deux mains','circuit-16',true,null,'Drones hostiles fictifs, secours et précision sous la mer.',[],'rail-neree'],
    ['AR03','mistral-pursuit','Mistral Pursuit','ミストラル・パースート','tir sur rails véhicule','viseur et pédale','circuit-16',true,null,'Escorte virtuelle, cibles identifiées.',[],'rail-pursuit'],
    ['AR04','mecha-horizon','Mecha Horizon','メカ・ホライズン','cockpit robot','doubles joysticks','hall-mecha',true,null,'Pilotage et combat simulé dans un cockpit.',[],'mecha'],
    ['AR05','mistral-drift','Mistral Drift','ミストラル・ドリフト','course chrono','volant et pédales','circuit-16',true,'borne-mistral-drift','Trois tours de la Corniche fictive contre trois pilotes IA ; glisse au frein à main. (Concept Calade Velocity fusionné.)',['A01','MA11','A09'],'drift'],
    ['AR06','darse-skiff-gp','Darse Skiff GP','ダルス・スキフGP','course maritime','guidon','circuit-16',true,null,'Bouées, vagues et chrono dans la darse (fusion de MA12).',['MA12'],'skiff'],
    ['AR07','circuit-null','Circuit NULL','サーキット・ヌル','combat 2D','stick et boutons','dome-versus',true,'borne-circuit-null','Duel au meilleur des trois manches contre une IA locale ; l’égalité est possible.',['A02'],'duel'],
    ['AR08','gabian-squadron','Gabian Squadron','ガビアン・スクワドロン','shoot’em up','stick et boutons','pixel-de-sel',true,null,'Vagues et score dans le ciel du port.',['A03'],'shmup'],
    ['AR09','neon-blocks','Neon Blocks','ネオン・ブロックス','puzzle','boutons','pixel-de-sel',true,'borne-neon-blocks','Assemblez les blocs néon et complétez des lignes avant la fin du chrono.',['A05'],'blocks'],
    ['AR10','pixel-darse','Pixel Darse','ピクセル・ダルス','plateforme','stick','pixel-de-sel',true,null,'Parcours, collecte et sortie dans les quais pixelisés.',['A04'],'platform-darse'],
    ['AR12','memory-maze','Memory Maze','メモリー・メイズ','labyrinthe','stick','pixel-de-sel',true,null,'Mémoire et navigation.',['A10'],'maze'],
    ['A08','calanque-dive','Calanque Dive','カランク・ダイブ','exploration','stick et bouton','circuit-16',true,null,'Parcours sous-marin dans des calanques fictives.',[],'dive'],
    ['A11','port-defender','Port Defender','ポート・ディフェンダー','défense','stick et boutons','pixel-de-sel',true,null,'Protéger des installations portuaires fictives.',[],'defender'],
    ['PR01','gabian-catch','Gabian Catch','ガビアン・キャッチ','capture · UFO catcher','pince à deux branches','circuit-16',true,'borne-gabian-catch','Pince à physique transparente : force constante affichée, entraînement gratuit, un exemplaire de chaque lot au plus.',['AR11'],'claw'],
    ['PR02','hikari-claw','Hikari Claw','ヒカリ・クロー','capture','pince trois branches','circuit-16',true,null,'Saisir une figurine légère.',[],'claw3'],
    ['PR03','bridge-drop','Bridge Drop','ブリッジ・ドロップ','capture','pont de barres','circuit-16',true,null,'Déplacer une boîte vers l’ouverture.',[],'bridge'],
    ['PR04','ring-lift','Ring Lift','リング・リフト','capture','anneau et crochet','circuit-16',true,null,'Aligner le crochet dans l’anneau.',[],'ring'],
    ['PR05','push-parade','Push Parade','プッシュ・パレード','capture','poussoir','circuit-16',true,null,'Déplacer un objet sur le plateau.',[],'pusher'],
    ['PR06','capsule-hikari','Capsule Hikari','カプセル・ヒカリ','collection · capsules','distributeur gratuit','circuit-16',true,null,'Capsule cosmétique gratuite par cycle, catalogue visible, choix direct.',[],'capsule-hikari'],
    ['PR07','mini-mecha-capsule','Mini Mecha Capsule','ミニメカ・カプセル','collection','distributeur gratuit','hall-mecha',true,null,'Choisir une série, collectionner les pièces, échanger les doublons.',[],'capsule-mecha'],
    ['PR08','memory-capsule','Memory Capsule','メモリー・カプセル','collection','distributeur gratuit','pixel-de-sel',true,null,'Miniatures de souvenirs rétro.',[],'capsule-memory'],
    ['PR09','ticket-lab','Ticket Lab','チケット・ラボ','adresse · tickets','boutons','circuit-16',true,null,'Défis d’adresse, échange déterministe, tickets non convertibles.',[],'ticketlab'],
    ['PR10','stack-light','Stack Light','スタック・ライト','adresse','bouton unique','circuit-16',true,null,'Synchroniser l’empilement des blocs.',[],'stacker'],
    ['PR11','lucky-route','Lucky Route','ラッキー・ルート','adresse','commandes de bille','circuit-16',true,null,'Guider une bille par commandes, sans hasard payant.',[],'marble'],
    ['PR12','prize-workshop','Prize Workshop','プライズ・ワークショップ','assemblage','établi','atelier-hikari',true,null,'Compléter une figurine avec les pièces obtenues.',[],'assembly'],
    ['CA01','mecha-deck','Mecha Deck','メカ・デッキ','cartes · robots','lecteur de cartes virtuel','circuit-16',true,null,'Poser des cartes unités sur le lecteur.',[],'mecha-deck'],
    ['CA02','phocee-tactics','Phocée Tactics','フォセ・タクティクス','cartes · stratégie','plateau de cartes','circuit-16',true,null,'Déplacer les cartes sur un plateau.',[],'phocee-tactics'],
    ['CA03','hikari-idols','Hikari Idols','ヒカリ・アイドルズ','cartes · performance','lecteur de cartes et boutons','circuit-16',true,null,'Composer équipe et tenue, puis jouer un chart.',[],'idol'],
    ['CA04','mythes-du-mistral','Mythes du Mistral','ミストラル神話','cartes · duel fantasy','lecteur de cartes virtuel','circuit-16',true,'borne-mythes-du-mistral','Duel de cartes : deck 20, main 4, énergie 1 à 5, intégrité 15, 20 tours maximum ; decks de départ gratuits.',[],'cards'],
    ['CA05','circuit-racers','Circuit Racers','サーキット・レーサーズ','cartes · course','lecteur de cartes','circuit-16',true,null,'Cartes véhicules et modules.',[],'circuit-racers'],
    ['CA06','abyss-archive','Abyss Archive','アビス・アーカイブ','cartes · exploration','lecteur de cartes','circuit-16',true,null,'Cartes outils et événements.',[],'abyss-archive'],
    ['CA07','avatar-league','Avatar League','アバター・リーグ','cartes · tactique','lecteur de cartes','dome-versus',true,null,'Cartes avatars et capacités (fusion d’Avatar Arena A12).',['A12'],'avatar-league'],
    ['CA08','atelier-chronicle','Atelier Chronicle','アトリエ・クロニクル','cartes · création','lecteur de cartes','atelier-hikari',true,null,'Cartes patrons et matériaux.',[],'atelier-chronicle'],
    ['MA07','petanque-2197','Pétanque 2197','ペタンク2197','adresse · sport','boule capteur et piste','bar-des-boulistes',true,'borne-petanque-2197','Pointer ou tirer sous le mistral fictif : simulation sportive, sans pari.',['MA08'],'petanque'],
    ['MA09','stade-phoceen','Stade Phocéen','スタッド・フォセアン','football arcade','stick et boutons','circuit-16',true,null,'Tirs, passes et défi IA avec des clubs fictifs.',[],'football'],
    ['MA10','baby-foot-holo','Baby-Foot Holo','ホロ・ベビーフット','sport de table','barres holographiques','cafe-des-deux-rives',true,null,'Contrôle des barres du baby-foot de café.',[],'babyfoot'],
    ['MA13','tram-express-2197','Tram Express 2197','トラム・エクスプレス2197','simulation','manipulateur de tram','gare-hikari',true,null,'Arrêts, ponctualité et confort.',[],'tram'],
    ['MA14','ferry-des-iles','Ferry des Îles','フェリー・デ・ジル','simulation','barre et manettes','circuit-16',true,null,'Accostage fictif et secours.',[],'ferry'],
    ['MA15','garlaban-rescue','Garlaban Rescue','ガルラバン・レスキュー','tir sur rails SF','pistolet optique fictif','circuit-16',true,null,'Drones fictifs, protection de balises.',[],'rail-garlaban'],
    ['MA16','if-spectral','If Spectral','イフ・スペクトラル','tir sur rails','pistolet optique fictif','circuit-16',true,null,'Cibles virtuelles et archives d’un fort réinventé.',[],'rail-if'],
    ['MA17','savon-factory','Savon Factory','サボン・ファクトリー','puzzle','boutons','pixel-de-sel',true,null,'Assembler lots et couleurs de savons.',[],'savon'],
    ['MA18','santons-synthetiques','Santons Synthétiques','シンセ・サントン','collection','table tactile','marche-des-cartouches',true,null,'Composer un village miniature.',[],'santons'],
    ['MA19','marche-du-soleil','Marché du Soleil','太陽の市場','gestion','boutons','pixel-de-sel',true,null,'Stock, commandes et service.',[],'marche'],
    ['MA20','le-panier-vertical','Le Panier Vertical','パニエ・ヴェルティカル','plateforme','stick','pixel-de-sel',true,null,'Parcours et collecte dans escaliers et ruelles.',[],'platform-panier'],
    ['MA21','criee-des-donnees','Criée des Données','データの競り','cartes arcade','lecteur de cartes','circuit-16',true,null,'Deck logistique et échanges.',[],'criee'],
    ['MA22','belote-holo','Belote Holo','ホロ・ブロット','cartes · belote','table holographique','cafe-des-deux-rives',true,null,'Règles classiques contre IA.',[],'belote'],
    ['MA23','tarot-des-relais','Tarot des Relais','リレーのタロット','cartes · tarot','table holographique','cafe-des-deux-rives',true,null,'Plis et stratégie contre IA.',[],'tarot'],
    ['MA24','flipper-bonne-mere','Flipper Bonne Mère','ボンヌ・メール・ピンボール','flipper','flippers et lanceur','cafe-des-deux-rives',true,null,'Rampes, cibles et score.',[],'pinball'],
    ['LO01','purikura-prisma','Purikura Prisma','プリクラ・プリズマ','cabine photo','écran tactile','studio-avatar',true,null,'Cadres, stickers et poses avec un avatar dessiné ; aucune caméra ni micro.',[],'purikura'],
    ['LO02','karaoke-hikari','Karaoke Hikari','カラオケ・ヒカリ','karaoké','micro facultatif','scene-frequence',true,null,'Box privé et chansons originales.',[],'karaoke'],
    ['LO03','table-nova','Table Nova','テーブル・ノヴァ','jeux de société','table','cafe-des-inventeurs',true,null,'Jeux de société et de cartes.',[],'table-nova'],
    ['LO04','mini-circuit','Mini Circuit','ミニ・サーキット','voitures miniatures','télécommande','hall-mecha',true,null,'Voitures miniatures sur piste.',[],'rc-circuit'],
    ['LO05','dome-vr','Dôme VR','ドームVR','expériences virtuelles','dôme (sans casque réel)','dome-versus',true,null,'Expériences virtuelles courtes.',[],'dome-vr'],
    ['LO06','batting-mistral','Batting Mistral','バッティング・ミストラル','sport virtuel','batte capteur','circuit-16',true,null,'Frappe sportive virtuelle.',[],'batting'],
    ['LO07','bowling-orbit','Bowling Orbit','ボウリング・オービット','bowling','boule capteur','circuit-16',true,null,'Bowling futuriste.',[],'bowling'],
    ['LO08','darts-pixel','Darts Pixel','ダーツ・ピクセル','fléchettes','fléchettes sportives virtuelles','cafe-des-deux-rives',true,null,'Fléchettes sportives virtuelles.',[],'darts'],
    ['LO09','studio-mecha','Studio Mecha','スタジオ・メカ','modélisme','établi','hall-mecha',true,null,'Assemblage et peinture (fusion de Mecha Workshop A07).',['A07'],'studio-mecha'],
    ['LO10','retro-repair','Retro Repair','レトロ・リペア','restauration','établi','pixel-de-sel',true,null,'Restauration de consoles fictives.',[],'retro-repair'],
    ['LO11','manga-lounge','Manga Lounge','マンガ・ラウンジ','lecture','liseuse','cafe-bd-manga',true,null,'Lecture de récits originaux.',[],'manga-lounge'],
    ['LO12','capsule-rest','Capsule Rest','カプセル・レスト','repos','cabines','gare-hikari',true,null,'Espace repos et cabines.',[],'capsule-rest'],
    // Lot 15 : machines « maison » de l'étage capture, hors codes de la bible.
    ['GC01','mur-de-gacha','Mur de Gacha','ガチャの壁','capsules · gacha','manivelle','circuit-16',true,null,'Huit distributeurs à manivelle, 56 figurines, stock et chances affichés, jetons gratuits.',[],'gacha-wall'],
    ['GC02','coupe-ficelle','Coupe-Ficelle','ストリングカット','capture','un bouton','circuit-16',true,null,'Couper la ficelle d’une peluche suspendue, entaille après entaille.',[],'barber-cut'],
    ['GC03','panisse-catcher','Panisse Catcher','パニス・キャッチャー','capture','deux boutons','circuit-16',true,null,'Lâcher une balle dans les alvéoles dorées d’un plateau.',[],'panisse-drop'],
    ['GC04','navette-scoop','Navette Scoop','ナヴェット・スクープ','médailles et lots','un bouton','circuit-16',true,null,'Pelle, tambour tournant et poussoir pleins de friandises.',[],'navette-scoop'],
    ['GC05','grand-gabian','Grand Gabian','ジャンボ・ガビアン','capture géante','deux boutons fléchés','circuit-16',true,null,'Traîner une peluche géante jusqu’à la trappe avec une pince à deux bras.',[],'grand-gabian']
  ];
  const CATALOG=Object.freeze(RAW.map(([code,id,title,jp,genre,controller,venue,playable,art,summary,aliases,engine])=>Object.freeze({
    id,code,title,jp,genre,controller,venue,playable,art:art||'borne-'+id,summary,aliases:Object.freeze(aliases.slice()),engine:engine||null,
    status:playable?'jouable':code.startsWith('LO')?'prochainement':'en restauration'})));
  const BY_ID=Object.freeze(Object.fromEntries(CATALOG.flatMap(e=>[[e.id,e],[e.code,e],...e.aliases.map(a=>[a,e])])));
  const PLAYABLE=Object.freeze(CATALOG.filter(e=>e.playable).map(e=>e.id));
  const DEDUP=Object.freeze(Object.fromEntries(CATALOG.flatMap(e=>e.aliases.map(a=>[a,e.code]))));

  // --------------------------------------------------------------------------
  // Records : normalisation bornée et validation.
  const RH=()=>root.__SOMA_ARCADE79_RHYTHM__||(typeof require==='function'?require('./arcade-rhythm.js'):null);
  const GM=()=>root.__SOMA_ARCADE79_GAMES__||(typeof require==='function'?require('./arcade-games.js'):null);
  // Lot 13 : familles de bornes supplémentaires, un script autonome chacune (globale → fichier Node).
  const FAMILIES=Object.freeze([['__SOMA_ARCADE79_RAIL__','arcade-rail'],['__SOMA_ARCADE79_RETRO__','arcade-retro'],['__SOMA_ARCADE79_PRIZE__','arcade-prize'],
    ['__SOMA_ARCADE79_CARDS2__','arcade-cards2'],['__SOMA_ARCADE79_TABLE__','arcade-table'],['__SOMA_ARCADE79_SPORT__','arcade-sport'],
    ['__SOMA_ARCADE79_SIM__','arcade-sim'],['__SOMA_ARCADE79_LEISURE__','arcade-leisure'],['__SOMA_ARCADE79_GACHA__','arcade-gacha']]);
  const FAM=()=>FAMILIES.map(([g,f])=>root[g]||(typeof require==='function'?require('./'+f+'.js'):null)).filter(Boolean);
  const allPrizes=()=>new Set([...Object.keys(GM()?.claw.PRIZES||{}),...FAM().flatMap(a=>Object.keys(a.PRIZES||{}))]);
  const int=(v,min,max,def=0)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):def;
  const iso=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v)&&v.length<=30?v:null;
  function cleanBest(b){
    if(!b||typeof b!=='object')return null;
    const score=int(b.score,0,MAX_SCORE,0);if(score<=0)return null;
    return {score,rank:RANKS.includes(b.rank)?b.rank:'D',combo:int(b.combo,0,1e5,0),accuracy:Math.max(0,Math.min(1,Number(b.accuracy)||0)),at:iso(b.at)};
  }
  function emptyRecords(){return {v:1,settings:{offsetMs:0,speed:3},games:{}};}
  function normalizeRecords(raw){
    const out=emptyRecords();if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
    const s=raw.settings&&typeof raw.settings==='object'?raw.settings:{};
    out.settings.offsetMs=int(s.offsetMs,-200,200,0);
    out.settings.speed=Math.max(1,Math.min(8,Math.round((Number(s.speed)||3)*2)/2));
    const songs=new Set((RH()?.SONGS||[]).map(x=>x.id)),prizes=allPrizes();
    const games=raw.games&&typeof raw.games==='object'?raw.games:{};
    for(const id of PLAYABLE){
      const g=games[id];if(!g||typeof g!=='object')continue;
      const r={plays:int(g.plays,0,MAX_PLAYS,0),cleared:g.cleared===true,firstClearAt:iso(g.firstClearAt),best:{},charts:{},prizes:[]};
      for(const d of DIFFICULTIES){const b=cleanBest(g.best?.[d]);if(b)r.best[d]=b;}
      for(const [k,v] of Object.entries(g.charts&&typeof g.charts==='object'?g.charts:{})){
        const [song,d]=k.split('/');if(!songs.has(song)||!DIFFICULTIES.includes(d))continue;const b=cleanBest(v);if(b)r.charts[k]=b;}
      if(Array.isArray(g.prizes))r.prizes=[...new Set(g.prizes.filter(p=>prizes.has(p)))].slice(0,prizes.size);
      if(r.cleared&&!r.firstClearAt)r.firstClearAt=null;
      out.games[id]=r;
    }
    return out;
  }
  // Applique un résultat de partie ; firstClear n'est vrai qu'une fois par jeu.
  function commitResult(raw,id,difficulty,res,now=new Date().toISOString()){
    const rec=normalizeRecords(raw);
    if(!PLAYABLE.includes(id)||!DIFFICULTIES.includes(difficulty))return {records:rec,newRecord:false,firstClear:false};
    const g=rec.games[id]||(rec.games[id]={plays:0,cleared:false,firstClearAt:null,best:{},charts:{},prizes:[]});
    g.plays=Math.min(MAX_PLAYS,g.plays+1);
    const score=int(res.score,0,MAX_SCORE,0),entry={score,rank:RANKS.includes(res.rank)?res.rank:'D',combo:int(res.combo,0,1e5,0),accuracy:Math.max(0,Math.min(1,Number(res.accuracy)||0)),at:iso(now)};
    const newRecord=score>0&&score>(g.best[difficulty]?.score||0);
    if(newRecord)g.best[difficulty]=entry;
    if(res.chartKey){const k=res.chartKey+'/'+difficulty;if(score>0&&score>(g.charts[k]?.score||0))g.charts[k]=entry;}
    const firstClear=res.completed===true&&!g.cleared;
    if(firstClear){g.cleared=true;g.firstClearAt=iso(now);}
    if(Array.isArray(res.prizes))g.prizes=[...new Set([...g.prizes,...res.prizes])];
    return {records:normalizeRecords(rec),newRecord,firstClear};
  }
  function refusal(c){
    if(!c.known)return 'Borne inconnue du catalogue.';
    if(!c.playable)return 'Cette borne est en restauration : fiche consultable, pas encore jouable.';
    if(c.open)return 'Une borne est déjà ouverte.';
    if(c.booting||!c.zone)return 'La partie n’a pas commencé.';
    if(!c.alive)return 'Borne indisponible dans cet état.';
    if(c.cyberspace)return 'Les bornes du Passage Hikari sont dans Marseille réelle, pas dans le cyberespace.';
    if(c.driving)return 'Garez-vous et descendez du véhicule pour jouer.';
    if(c.combat)return 'Combat en cours : la borne attendra.';
    if(c.menu)return 'Fermez d’abord le menu ouvert.';
    return '';
  }

  // --------------------------------------------------------------------------
  // Retour sonore commun : les moteurs restent muets et déterministes, la borne écoute leur état public.
  const VITALS=['lives','hp','php','hull'];
  const vitalOf=game=>{for(const k of VITALS)if(typeof game?.[k]==='number')return game[k];return null;};
  /* 'gain' au front montant du score (un score continu ne sonne qu'une fois), 'perte' quand une vie ou la coque baisse. */
  function createFeedback(game){
    let score=game.result().score,vital=vitalOf(game),rising=false;
    return ()=>{
      const out=[],s=game.result().score,v=vitalOf(game);
      if(s>score&&!rising)out.push('gain');
      if(v!==null&&vital!==null&&v<vital)out.push('perte');
      rising=s>score;score=s;vital=v;return out;
    };
  }
  const JINGLES={
    touche:[['rim',60,0,.3]],decompte:[['lead',72,0,.6]],depart:[['lead',84,0,.8]],
    gain:[['perc',62,0,.7],['lead',79,.05,.6]],perte:[['snare',50,0,.7],['kick',40,0,.8]],
    reussite:[['lead',72,0,.9],['lead',76,.12,.9],['lead',79,.24,.9],['lead',84,.36,1]],
    echec:[['lead',67,0,.7],['lead',63,.16,.7],['lead',60,.32,.7]]
  };
  // --------------------------------------------------------------------------
  // Shell navigateur.
  const CSS=`
#arcade79.modal{position:fixed!important;inset:0!important;z-index:9000!important;display:none!important;background:#03080c!important;padding:0!important;margin:0!important;
 color:#eee9dd;font:15px/1.45 system-ui,sans-serif;--a79s:1;overflow:hidden}
#arcade79.modal.open{display:flex!important;flex-direction:column;align-items:stretch!important;justify-content:flex-start!important}
#arcade79>*{width:100%;box-sizing:border-box}
#arcade79 .a79-marquee{display:flex;align-items:center;gap:18px;padding:10px 24px;border-bottom:2px solid #59d9d2;background:linear-gradient(90deg,#0b1a20,#1a0d1a 60%,#1b140b)}
#arcade79 .a79-marquee b{font:700 calc(22px*var(--a79s)) monospace;letter-spacing:.12em;color:#59d9d2}
#arcade79 .a79-marquee i{font-style:normal;color:#df5ca4;font-size:calc(16px*var(--a79s))}
#arcade79 .a79-marquee small{margin-left:auto;color:#e7ba74;font:600 calc(12px*var(--a79s)) monospace;letter-spacing:.08em}
#arcade79 .a79-stage{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
#arcade79 canvas{display:block;touch-action:none;background:#071016;box-shadow:0 0 0 2px #59d9d233,0 0 40px #df5ca422}
#arcade79 .a79-panel{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none}
#arcade79 .a79-card{pointer-events:auto;max-width:min(960px,92vw);max-height:86%;overflow:auto;background:#071016ee;border:2px solid #59d9d2;padding:22px 28px;box-shadow:0 0 0 6px #df5ca422}
#arcade79 .a79-card[hidden],#arcade79 .a79-panel[hidden]{display:none}
#arcade79 h2{margin:0 0 4px;font:700 calc(30px*var(--a79s)) monospace;letter-spacing:.06em;color:#59d9d2}
#arcade79 h3{margin:14px 0 6px;font:700 calc(14px*var(--a79s)) monospace;color:#e7ba74;letter-spacing:.1em;text-transform:uppercase}
#arcade79 p,#arcade79 li{font-size:calc(15px*var(--a79s))}
#arcade79 .a79-jp{color:#df5ca4;font-size:calc(17px*var(--a79s))}
#arcade79 .a79-title{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:24px;align-items:center}
#arcade79 .a79-art{width:100%;aspect-ratio:3/4;object-fit:cover;border:2px solid #df5ca4;background:#0d1c22}
#arcade79 .a79-row{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
#arcade79 button{font:600 calc(15px*var(--a79s)) monospace;padding:9px 16px;background:#0d1c22;color:#eee9dd;border:2px solid #3b4749;cursor:pointer}
#arcade79 button[aria-pressed="true"]{border-color:#e7ba74;color:#e7ba74;background:#1b140b}
#arcade79 button[aria-pressed="true"]::before{content:'◆ '}
#arcade79 button.primary{border-color:#59d9d2;color:#59d9d2}
#arcade79 button:focus-visible,#arcade79 button:focus{outline:3px solid #e7ba74;outline-offset:3px}
#arcade79 .a79-foot{display:flex;gap:18px;padding:7px 24px;border-top:1px solid #3b4749;color:#a9b5b7;font:calc(12px*var(--a79s)) monospace;flex-wrap:wrap}
#arcade79 .a79-foot b{color:#e7ba74}
#arcade79 .a79-big{font:700 calc(46px*var(--a79s)) monospace;color:#e7ba74}
#arcade79 .a79-badge{display:inline-block;padding:2px 10px;border:2px solid #e7ba74;color:#e7ba74;font:700 calc(13px*var(--a79s)) monospace;margin:4px 6px 0 0}
#arcade79 .a79-ambient{position:absolute;inset:-6%;z-index:-1;pointer-events:none;overflow:hidden;filter:blur(46px) saturate(1.6) brightness(.8)}
#arcade79 .a79-ambient canvas{width:100%!important;height:100%!important;box-shadow:none;background:none}
#arcade79 .a79-stage{isolation:isolate;overflow:hidden}
#arcade79 .a79-stage>canvas{border-radius:14px;box-shadow:0 0 0 2px #59d9d255,0 0 0 12px #080b12,0 0 0 13px #ffffff1c,0 26px 70px #000c}
#arcade79 .a79-card{border-radius:12px;border-width:1px;background:#071016e0;backdrop-filter:blur(14px);box-shadow:0 24px 80px #000a,0 0 0 1px #df5ca433,inset 0 1px 0 #ffffff1f}
#arcade79 .a79-marquee{box-shadow:0 0 26px #59d9d244;position:relative;z-index:1}
#arcade79 .a79-marquee b{text-shadow:0 0 18px #59d9d2aa}#arcade79 .a79-marquee i{text-shadow:0 0 16px #df5ca4aa}
#arcade79 button{border-radius:7px;transition:background .15s,border-color .15s,box-shadow .15s}#arcade79 button.primary{box-shadow:0 0 20px #59d9d233}#arcade79 button:hover{background:#14303a}
#arcade79 .a79-art{border-radius:8px;border-width:1px;box-shadow:0 12px 40px #000a}#arcade79 .a79-big{text-shadow:0 0 28px #e7ba7499}
@media (prefers-reduced-motion:no-preference){#arcade79:not(.a79-still) .a79-card{animation:a79in .28s cubic-bezier(.2,.8,.2,1)}@keyframes a79in{from{opacity:0;transform:translateY(14px) scale(.985)}}}
#arcade79.a79-hc .a79-ambient{display:none}
#arcade79.a79-hc .a79-card{background:#000;border-color:#fff}
#arcade79.a79-hc button{border-color:#fff;background:#000}`;

  const GAMEPAD_GAME={0:'Space',1:'KeyD',2:'KeyF',3:'KeyK',4:'KeyD',5:'KeyL',9:'KeyP',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'};
  const GAMEPAD_MENU={0:'Enter',1:'Backspace',9:'KeyP',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'};
  const W=1280,H=720;
  let session=null,closing=false,installed=false,audioCtx=null,lastHurt=-1e9,lastHealth=null,sessionCount=0;
  let modal,canvas,g,panel,card,marquee,foot,glow;
  const handled=typeof WeakSet!=='undefined'?new WeakSet():null;

  const soma=()=>root.__SOMA__;
  const settings=()=>soma()?.state?.settings||{};
  function records(){return normalizeRecords(soma()?.state?.flags?.[RECORD_KEY]);}
  function writeRecords(rec){const s=soma()?.state;if(!s)return false;s.flags=s.flags||{};s.flags[RECORD_KEY]=normalizeRecords(rec);try{root.save?.();}catch{}return true;}
  function bootOpen(){const b=document.getElementById('boot');return !!b&&(b.classList.contains('open')||(getComputedStyle(b).display!=='none'&&!b.classList.contains('hidden')));}
  function inCombat(){
    const z=soma()?.zone,cam=soma()?.camera;if(!z||!cam)return false;
    if(performance.now()-lastHurt<6000)return true;
    return (z.robots||[]).some(r=>r&&r.health>0&&r.hostile&&Math.hypot(r.x-cam.x,r.z-cam.z)<22);
  }
  function context(entry){
    const s=soma()?.state,z=soma()?.zone;
    return {known:!!entry,playable:!!entry?.playable,open:!!session,booting:!!root.__SOMA_BOOTING__||bootOpen(),zone:!!z,
      alive:(s?.health||0)>0&&!s?.recovery?.pending,cyberspace:!!z&&!z.v52District&&!(z.v51Interior&&/^V52-/.test(String(z.v51ParentCellId||''))),driving:!!s?.driving,combat:inCombat(),
      menu:!!document.querySelector('.modal.open,#v30-panel.open,#v31-panel.open,#v32-panel.open,#v33-panel.open')};
  }
  // Le contexte audio n'est relancé que hors partie en cours : la pause d'un jeu de rythme suspend son horloge maîtresse.
  function audio(){
    try{audioCtx??=new (root.AudioContext||root.webkitAudioContext)();}catch{audioCtx=null;}
    const idle=!session||!session.game||!['play','pause','countdown'].includes(session.screen);
    if(audioCtx&&audioCtx.state==='suspended'&&idle)audioCtx.resume?.().catch?.(()=>{});
    return audioCtx;
  }
  function moduleFor(entry){
    if(!entry?.engine)return null;
    return RH()?.MODULES?.[entry.engine]||GM()?.MODULES?.[entry.engine]||FAM().map(a=>a.MODULES?.[entry.engine]).find(Boolean)||null;
  }

  // ---------------- son de borne : effets et musique de fond pour les moteurs sans bande-son propre
  let sound=null;
  // ---------------- image de borne (arcade-fx.js) : même événement que le son, aucune règle touchée
  const FX=()=>root.__SOMA_ARCADE79_FX__;
  function fxEvent(kind){if(session?.fx)session.fx.event(kind,{still:!!settings().reduceMotion});}
  const OWN_AUDIO=new Set(['capsule-rest']);
  const ownSound=()=>!!RH()?.MODULES?.[session.entry.engine]||OWN_AUDIO.has(session.entry.engine);
  function volume(){const v=settings().volume;return Number.isFinite(v)?Math.max(0,Math.min(1,v)):.55;}
  function sfx(kind){
    fxEvent(kind);
    if(!audioCtx||audioCtx.state!=='running'||!RH()?.createSynth)return;
    if(!sound){const gain=audioCtx.createGain();gain.connect(audioCtx.destination);sound={gain,play:RH().createSynth(audioCtx,gain),count:{},music:null};}
    sound.gain.gain.value=volume()*.8;const t=audioCtx.currentTime+.005;
    for(const [inst,pitch,at,vel] of JINGLES[kind])sound.play({inst,pitch,vel,durSec:.14},t+at);
    sound.count[kind]=(sound.count[kind]||0)+1;
  }
  function stopMusic(){if(sound?.music){sound.music.player.stop();sound.music=null;}}
  function startMusic(){
    stopMusic();if(!sound||audioCtx.state!=='running'||ownSound())return;
    const songs=RH().SONGS,song=songs[RH().hash(session.entry.id)%songs.length].id,player=RH().createPlayer(audioCtx,song,volume()*.3);
    player.start(audioCtx.currentTime+.05);sound.music={player,song,until:audioCtx.currentTime+RH().composeSong(song).duration+1};
  }
  function listen(dt){
    session.hear??=createFeedback(session.game);session.hearT=(session.hearT||0)+dt;const own=ownSound();
    if(session.hearT>=.1){session.hearT=0;for(const e of session.hear())(own?fxEvent:sfx)(e);}
    if(own)return;
    if(sound?.music&&audioCtx.currentTime>sound.music.until)startMusic();
  }

  // ---------------- DOM
  function build(){
    if(modal)return;
    const style=document.createElement('style');style.id='soma-v79-arcade-style';style.textContent=CSS;document.head.appendChild(style);
    modal=document.createElement('div');modal.className='modal';modal.id='arcade79';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');
    modal.innerHTML='<div class="a79-marquee"></div><div class="a79-stage"><canvas width="1280" height="720" aria-label="Écran de la borne"></canvas><div class="a79-ambient" aria-hidden="true"><canvas width="32" height="18"></canvas></div>'+
      '<div class="a79-panel"><div class="a79-card" role="document"></div></div></div><div class="a79-foot"></div>';
    document.body.appendChild(modal);
    marquee=modal.querySelector('.a79-marquee');canvas=modal.querySelector('.a79-stage>canvas');glow=modal.querySelector('.a79-ambient canvas');g=canvas.getContext('2d');panel=modal.querySelector('.a79-panel');card=modal.querySelector('.a79-card');foot=modal.querySelector('.a79-foot');
    const toVirtual=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];};
    canvas.addEventListener('pointerdown',e=>{if(session?.screen==='calibrate'){calibrateTap(e);return;}if(session?.screen!=='play'||session.paused)return;e.preventDefault();canvas.setPointerCapture?.(e.pointerId);session.fx?.aim(...toVirtual(e));session.game?.pointer?.('down',...toVirtual(e));if(!ownSound())sfx('touche');});
    canvas.addEventListener('pointermove',e=>{if(session?.screen==='play'&&!session.paused&&e.buttons)session.game?.pointer?.('move',...toVirtual(e));});
    canvas.addEventListener('pointerup',e=>{if(session?.screen==='play'&&!session.paused)session.game?.pointer?.('up',...toVirtual(e));});
    card.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b&&session){e.preventDefault();audio();act(b.dataset.act,b.dataset.arg);}});
    resize();addEventListener('resize',resize);
  }
  function resize(){
    if(!canvas)return;const stage=canvas.parentElement,r=stage.getBoundingClientRect();
    const scale=Math.max(.2,Math.min(r.width/W,r.height/H));canvas.style.width=Math.floor(W*scale)+'px';canvas.style.height=Math.floor(H*scale)+'px';
    const dpr=Math.min(2,root.devicePixelRatio||1),pw=Math.floor(W*scale*dpr),ph=Math.floor(H*scale*dpr);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const VENUES={'circuit-16':'Circuit 16 Grand Hall','pixel-de-sel':'Salle Pixel de Sel','dome-versus':'Dôme Versus','bar-des-boulistes':'Bar des Boulistes 2197',
    'cafe-des-deux-rives':'Café des Deux Rives','hall-mecha':'Hall Mecha','scene-frequence':'Scène Fréquence','gare-hikari':'Gare Hikari','atelier-hikari':'Atelier Hikari',
    'marche-des-cartouches':'Marché des Cartouches','studio-avatar':'Studio Avatar','cafe-des-inventeurs':'Café des Inventeurs','cafe-bd-manga':'Café BD & Manga'};
  function chrome(){
    const e=session.entry,s=settings();
    modal.style.setProperty('--a79s',String([1,1.15,1.3].includes(Number(s.uiTextScale))?Number(s.uiTextScale):1));
    modal.classList.toggle('a79-hc',!!s.highContrast);modal.classList.toggle('a79-still',!!s.reduceMotion);
    marquee.innerHTML=`<b>${esc(e.title.toUpperCase())}</b><i>${esc(e.jp)}</i><span>${esc(e.code)} · ${esc(e.genre)}</span><small>${esc(VENUES[e.venue]||e.venue)} · JETONS DE DÉMO GRATUITS · AUCUN PAIEMENT</small>`;
    foot.innerHTML=`<span><b>Échap / P</b> pause</span><span><b>Retour arrière</b> ${session.screen==='play'?'pause':'retour / quitter'}</span><span><b>Entrée</b> valider</span><span>Manette et souris acceptées</span><span>Le temps du jeu est suspendu</span>`;
  }
  function bestLine(){
    const r=records().games[session.entry.id];if(!r)return '<p>Aucun record local pour l’instant.</p>';
    const rows=DIFFICULTIES.filter(d=>r.best[d]).map(d=>`${DIFF_LABELS[d]} : <b>${r.best[d].score.toLocaleString('fr-FR')}</b> (${r.best[d].rank})`);
    return `<p>${rows.join(' · ')||'Aucun record'} · parties : ${r.plays}${r.cleared?' · <span class="a79-badge">TERMINÉ</span>':''}${r.prizes?.length?' · lots : '+r.prizes.length:''}</p>`;
  }
  function render(){
    if(!session)return;chrome();const e=session.entry,m=session.module,scr=session.screen;
    panel.hidden=scr==='play'||scr==='countdown'||scr==='calibrate';card.hidden=panel.hidden;
    if(scr==='title'){
      card.innerHTML=`<div class="a79-title"><div>${e.art?`<img class="a79-art" alt="Façade de la borne ${esc(e.title)}" src="art/illustrations/${esc(e.art)}.webp">`:'<div class="a79-art" aria-hidden="true"></div>'}</div>
        <div><h2>${esc(e.title)}</h2><div class="a79-jp">${esc(e.jp)}</div><p>${esc(e.summary)}</p>
        <p><span class="a79-badge">${esc(e.controller)}</span></p>${bestLine()}
        <p>Jetons de démo gratuits et fictifs : rejouez autant que vous voulez.</p>
        <div class="a79-row"><button class="primary" data-act="setup">Jouer</button><button data-act="rules">Règles</button><button data-act="quit">Quitter la borne</button></div></div></div>`;
      const img=card.querySelector('img.a79-art');if(img)img.onerror=()=>{img.replaceWith(Object.assign(document.createElement('div'),{className:'a79-art',title:'Illustration en cours de génération'}));};
    }else if(scr==='rules'){
      card.innerHTML=`<h2>Règles · ${esc(e.title)}</h2><p>${esc(e.summary)}</p><h3>Commandes</h3><ul>${(m.controls||[]).map(c=>`<li>${esc(c)}</li>`).join('')}</ul>
        ${m.kind==='rhythm'?'<h3>Jugement</h3><p>◆ Parfait ±35 ms · ● Super ±75 ms · ▲ Bien ±120 ms · ✕ Raté au-delà. Score sur 1 000 000 (Parfait 1, Super 0,7, Bien 0,3). Le combo est affiché à part. Une note tenue, glissée ou un roulement ne compte qu’une fois.</p>':''}
        <h3>Accessibilité</h3><p>Aucun flash. Chaque note a une forme en plus de sa couleur. « Réduire les mouvements » et « Contraste renforcé » des options du jeu s’appliquent ici. Vitesse visuelle et calibration réglables.</p>
        <div class="a79-row"><button class="primary" data-act="setup">Continuer</button><button data-act="title">Retour</button></div>`;
    }else if(scr==='setup'){
      const rec=records(),opts=(m.options?.(e)||[]);
      card.innerHTML=`<h2>Réglages</h2>${session.calibMessage?`<p>${esc(session.calibMessage)}</p>`:''}<h3>Difficulté</h3><div class="a79-row">${DIFFICULTIES.map(d=>`<button data-act="diff" data-arg="${d}" aria-pressed="${session.difficulty===d}">${DIFF_LABELS[d]}</button>`).join('')}</div>
        ${opts.map(o=>`<h3>${esc(o.label)}</h3><div class="a79-row">${o.values.map(v=>`<button data-act="opt" data-arg="${esc(o.id)}:${esc(v.id)}" aria-pressed="${session.options[o.id]===v.id}" title="${esc(v.hint||'')}">${esc(v.label)}</button>`).join('')}</div>`).join('')}
        ${m.kind==='rhythm'?`<h3>Vitesse visuelle · calibration</h3><div class="a79-row"><button data-act="speed" data-arg="-0.5">Vitesse −</button><button disabled>×${rec.settings.speed}</button><button data-act="speed" data-arg="0.5">Vitesse +</button>
          <button data-act="offset" data-arg="-5">Décalage −5 ms</button><button disabled>${rec.settings.offsetMs} ms</button><button data-act="offset" data-arg="5">+5 ms</button><button data-act="calibrate">Calibrer</button></div>`:''}
        <h3>Mode</h3><div class="a79-row"><button data-act="training" aria-pressed="${!session.training}" data-arg="0">Partie classée</button><button data-act="training" data-arg="1" aria-pressed="${session.training&&!session.demo}">Entraînement (sans record ni lot)</button>${m.bot?`<button data-act="training" data-arg="2" aria-pressed="${!!session.demo}">Démo : la borne joue seule (sans record ni lot)</button>`:''}</div>
        <div class="a79-row"><button class="primary" data-act="start">Lancer</button><button data-act="title">Retour</button></div>`;
    }else if(scr==='pause'){
      card.innerHTML=`<h2>Pause</h2><p>La partie est figée. Reprise après un compte à rebours de 3 secondes.</p><ul>${(m.controls||[]).map(c=>`<li>${esc(c)}</li>`).join('')}</ul>
        <div class="a79-row"><button class="primary" data-act="resume">Reprendre</button><button data-act="restart">Recommencer</button><button data-act="setup">Réglages</button><button data-act="quit">Quitter la borne</button></div>`;
    }else if(scr==='results'){
      const r=session.lastResult;
      card.innerHTML=`<h2>Résultat</h2><div class="a79-big">${r.score.toLocaleString('fr-FR')} · ${esc(r.rank)}</div><p>${esc(r.detail||'')}</p>
        <p>${r.demo?'<span class="a79-badge">DÉMO AUTOMATIQUE · non enregistré</span>':r.training?'<span class="a79-badge">ENTRAÎNEMENT · non enregistré</span>':''}${r.newRecord?'<span class="a79-badge">NOUVEAU RECORD</span>':''}${r.firstClear?'<span class="a79-badge">PREMIÈRE RÉUSSITE</span>':''}${r.completed?'<span class="a79-badge">RÉUSSI</span>':''}</p>
        ${bestLine()}<div class="a79-row"><button class="primary" data-act="restart">Rejouer</button><button data-act="setup">Réglages</button><button data-act="quit">Quitter la borne</button></div>`;
    }
    focusFirst();
  }
  function buttons(){return [...card.querySelectorAll('button:not([disabled])')];}
  function focusFirst(){if(panel.hidden)return;const b=card.querySelector('button.primary')||buttons()[0];b?.focus({preventScroll:true});}

  // ---------------- actions
  function act(name,arg){
    if(!session)return;
    switch(name){
      case 'title':session.screen='title';break;
      case 'rules':session.screen='rules';break;
      case 'setup':stopGame();session.screen='setup';break;
      case 'diff':if(DIFFICULTIES.includes(arg))session.difficulty=arg;break;
      case 'opt':{const [k,v]=String(arg).split(':');session.options[k]=v;break;}
      case 'training':session.training=arg!=='0';session.demo=arg==='2'&&!!session.module.bot;break;
      case 'speed':{const r=records();r.settings.speed=Math.max(1,Math.min(8,r.settings.speed+Number(arg)));writeRecords(r);break;}
      case 'offset':{const r=records();r.settings.offsetMs=Math.max(-200,Math.min(200,r.settings.offsetMs+Number(arg)));writeRecords(r);break;}
      case 'calibrate':startCalibration();return;
      case 'start':case 'restart':startGame();return;
      case 'resume':beginCountdown();return;
      case 'quit':close();return;
    }
    render();
  }
  function startGame(){
    stopGame();
    const rec=records(),s=settings();sessionCount++;
    const seed=`C16-${session.entry.code}-${(rec.games[session.entry.id]?.plays||0)+1}-${sessionCount}`;
    session.env={difficulty:session.difficulty,seed,training:session.training,options:{...session.options},audio:audio(),
      settings:{reduceMotion:!!s.reduceMotion,highContrast:!!s.highContrast,volume:Number.isFinite(s.volume)?s.volume:.55,speed:rec.settings.speed,offsetMs:rec.settings.offsetMs}};
    session.fx?.clear();session.fx?.enter();session.game=session.module.create(session.env);session.hear=null;session.paused=false;session.started=false;
    beginCountdown();
  }
  function stopGame(){stopMusic();if(session?.game){try{session.game.stop?.();}catch{}session.game=null;}}
  function beginCountdown(){session.screen='countdown';session.countdown={t:3};render();}
  function pauseGame(){
    if(!session||session.screen!=='play'&&session.screen!=='countdown')return;
    stopMusic();if(session.screen==='play')session.game?.pause?.();
    session.screen='pause';session.paused=true;session.countdown=null;render();
  }
  function finishGame(){
    const game=session.game,res=game.result();game.stop?.();stopMusic();sfx(res.completed===true?'reussite':'echec');
    let newRecord=false,firstClear=false;
    if(!session.training){const c=commitResult(soma().state.flags?.[RECORD_KEY],session.entry.id,session.difficulty,res);writeRecords(c.records);newRecord=c.newRecord;firstClear=c.firstClear;}
    const out={id:session.entry.id,code:session.entry.code,difficulty:session.difficulty,score:res.score,rank:res.rank,completed:!session.training&&res.completed===true,
      newRecord,firstClear,training:session.training,demo:!!session.demo,detail:res.detail,chart:res.chart||null,outcome:res.outcome||null};
    session.lastResult=out;session.played++;session.anyNewRecord||=newRecord;session.anyFirstClear||=firstClear;
    session.game=null;session.screen='results';render();
  }

  // ---------------- calibration (métronome 120 BPM, 8 temps)
  function startCalibration(){
    const ctx=audio(),now=performance.now()/1000,start=now+1.2,beats=[];
    for(let i=0;i<8;i++)beats.push(start+i*.5);
    if(ctx&&ctx.state==='running'){const t0=ctx.currentTime+1.2;for(let i=0;i<8;i++){const o=ctx.createOscillator(),gn=ctx.createGain();o.frequency.value=i%4?880:1320;gn.gain.setValueAtTime(.0001,t0+i*.5);gn.gain.exponentialRampToValueAtTime(.3,t0+i*.5+.005);gn.gain.exponentialRampToValueAtTime(.0001,t0+i*.5+.08);o.connect(gn);gn.connect(ctx.destination);o.start(t0+i*.5);o.stop(t0+i*.5+.1);}}
    session.calib={beats,taps:[],done:false};session.screen='calibrate';render();
  }
  function calibrateTap(ev){
    const c=session?.calib;if(!c||c.done)return;const t=(ev?.timeStamp>0?ev.timeStamp:performance.now())/1000;
    const nearest=c.beats.reduce((a,b)=>Math.abs(b-t)<Math.abs(a-t)?b:a);if(Math.abs(nearest-t)<.25)c.taps.push(t-nearest);
  }
  function finishCalibration(){
    const c=session.calib;c.done=true;
    if(c.taps.length>=4){const sorted=c.taps.slice().sort((a,b)=>a-b),med=sorted[sorted.length>>1];const r=records();r.settings.offsetMs=Math.max(-200,Math.min(200,Math.round(med*1000)));writeRecords(r);
      c.message=`Décalage mesuré : ${r.settings.offsetMs} ms (${c.taps.length} frappes).`;}
    else c.message='Pas assez de frappes : décalage inchangé.';
    session.calibMessage=c.message;session.screen='setup';render();
  }

  // ---------------- boucle et dessin
  let last=0,raf=0;
  function frame(t){
    raf=0;if(!session)return;
    const dt=Math.min(.05,Math.max(0,(t-last)/1000||0));last=t;
    if(!guard())return;
    pollGamepad();
    if(session.screen==='countdown'&&session.countdown){const n=Math.ceil(session.countdown.t);if(session.countdown.beep!==n&&n>0){session.countdown.beep=n;sfx('decompte');}
      session.countdown.t-=dt;if(session.countdown.t<=0){session.countdown=null;session.screen='play';session.paused=false;render();
      if(!session.started){session.started=true;session.game?.start?.();}else session.game?.resume?.();sfx('depart');startMusic();}}
    else if(session.screen==='play'&&session.game){
      // Mode démo (attract) : le pilote automatique du module n'utilise que key()/pointer(), comme un joueur.
      if(session.demo&&session.module.bot){try{session.module.bot(session.game,dt);}catch(err){session.demo=false;console.warn('Démo arcade interrompue',err);}}
      session.game.update(dt);if(session.game.finished)finishGame();else listen(dt);}
    else if(session.screen==='calibrate'&&performance.now()/1000>session.calib.beats.at(-1)+.6)finishCalibration();
    session.fx?.update(dt);draw(t/1000);
    raf=requestAnimationFrame(frame);
  }
  function draw(time){
    const k=canvas.width/W;g.setTransform(k,0,0,k,0,0);
    const s=settings(),game=session.game,[ox,oy]=s.reduceMotion?[0,0]:session.fx?.offset()||[0,0];
    if(ox||oy)g.translate(ox,oy);
    if(game&&['play','countdown','pause'].includes(session.screen)){
      const skin=session.fx&&!s.highContrast?FX().dress(g):null;skin?.on();
      try{game.draw(g,W,H);}finally{skin?.off();}
      if(skin){g.setTransform(k,0,0,k,0,0);g.globalAlpha=1;g.shadowBlur=0;FX().backdrop(g,session.art,time,{still:!!s.reduceMotion});}
    }
    else attract(time,!!s.reduceMotion);
    if(session.screen==='countdown'&&session.countdown){g.fillStyle='#000000aa';g.fillRect(0,0,W,H);g.fillStyle='#e7ba74';g.font='700 140px monospace';g.textAlign='center';
      g.fillText(String(Math.ceil(session.countdown.t)),W/2,H/2+48);g.font='18px monospace';g.fillStyle='#eee9dd';g.fillText('Prêt ?',W/2,H/2+110);g.textAlign='left';}
    if(session.screen==='calibrate'){const c=session.calib,now=performance.now()/1000;g.fillStyle='#071016';g.fillRect(0,0,W,H);g.textAlign='center';g.fillStyle='#eee9dd';g.font='22px monospace';
      g.fillText('Calibration : frappez Espace (ou touchez l’écran) sur chaque bip',W/2,160);
      c.beats.forEach((b,i)=>{const d=b-now,on=Math.abs(d)<.08;g.fillStyle=on?'#e7ba74':d<0?'#3b4749':'#59d9d2';g.beginPath();g.arc(W/2-280+i*80,H/2,on?30:20,0,7);g.fill();});
      g.fillStyle='#a9b5b7';g.font='16px monospace';g.fillText(`${c.taps.length} frappe(s) mesurée(s)`,W/2,H/2+90);g.textAlign='left';}
    if(session.screen==='pause'&&game){g.fillStyle='#000000aa';g.fillRect(0,0,W,H);}
    if(session.fx){g.globalAlpha=1;g.globalCompositeOperation='source-over';g.shadowBlur=0;FX().grade(g,session.fx,{still:!!s.reduceMotion,contrast:!!s.highContrast});
      if(!s.highContrast&&(session.glowAt||0)<=time){session.glowAt=time+.1;FX().ambient(glow,canvas);}}
  }
  function attract(time,still){
    const e=session.entry;g.fillStyle=settings().highContrast?'#000':'#071016';g.fillRect(0,0,W,H);
    const t=still?0:time;
    if(session.art&&!settings().highContrast){ // illustration de la borne, en travelling lent derrière les fiches
      const im=session.art,z=1.1+.05*Math.sin(t*.12),k=Math.max(W/im.width,H/im.height)*z,w=im.width*k,h=im.height*k;
      g.drawImage(im,(W-w)/2+Math.sin(t*.09)*(w-W)*.4,(H-h)/2+Math.cos(t*.07)*(h-H)*.4,w,h);g.fillStyle='#04060c8c';g.fillRect(0,0,W,H);}
    for(let i=0;i<24;i++){const x=(i*97+t*60*(1+i%3))%(W+200)-100,y=80+((i*131)%560);g.fillStyle=['#59d9d2','#df5ca4','#e7ba74'][i%3]+'44';
      if(i%3===0){g.beginPath();g.arc(x,y,14,0,7);g.fill();}else if(i%3===1){g.fillRect(x-12,y-12,24,24);}else{g.beginPath();g.moveTo(x,y-14);g.lineTo(x+14,y+12);g.lineTo(x-14,y+12);g.fill();}}
    g.fillStyle='#59d9d2';g.font='700 64px monospace';g.textAlign='center';g.fillText(e.title.toUpperCase(),W/2,H-120);
    g.fillStyle='#df5ca4';g.font='28px sans-serif';g.fillText(e.jp,W/2,H-76);g.textAlign='left';
  }
  function guard(){
    const s=soma();
    if(!s||s.state!==session.stateRef){finalize('chargement');return false;}
    if(s.zone?.id!==session.zoneId){finalize('changement de zone');return false;}
    if(bootOpen()){finalize('accueil');return false;}
    if(!modal.classList.contains('open')){finalize('écran remplacé');return false;}
    return true;
  }

  // ---------------- entrées
  function route(code,down,ev){
    if(!session)return;
    const scr=session.screen;
    if(down&&(code==='Escape'||code==='KeyP'||(code==='Backspace'&&scr==='play'))){if(ev?.repeat)return;escapeAction();return;}
    if(scr==='play'){session.game?.key?.(code,down,ev);if(down&&!ev?.repeat&&!ownSound())sfx('touche');return;}
    if(scr==='countdown')return;
    if(scr==='calibrate'){if(down&&!ev?.repeat&&['Space','Enter','KeyF','KeyK','KeyD','KeyL'].includes(code))calibrateTap(ev);return;}
    if(!down)return;
    if(code==='Backspace'){act(scr==='title'?'quit':scr==='results'||scr==='pause'?'quit':'title');return;}
    const list=buttons();if(!list.length)return;
    let i=list.indexOf(document.activeElement);
    if(['ArrowDown','ArrowRight','KeyS','KeyD','Tab'].includes(code)){i=(i+1)%list.length;list[i].focus();}
    else if(['ArrowUp','ArrowLeft','KeyW','KeyA'].includes(code)){i=(i-1+list.length)%list.length;list[i].focus();}
    else if((code==='Enter'||code==='Space')&&!ev?.repeat){(i>=0?list[i]:list[0]).click();}
  }
  function escapeAction(){
    const scr=session.screen;
    if(scr==='play'||scr==='countdown')pauseGame();
    else if(scr==='pause')act('resume');
    else if(scr==='title')close();
    else if(scr==='calibrate')finishCalibration();
    else if(scr==='results')close();
    else {session.screen='title';render();}
  }
  function onKey(e){
    if(!session)return;
    if(handled){if(handled.has(e))return;handled.add(e);}
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    e.preventDefault();e.stopImmediatePropagation();
    audio();route(e.code,e.type==='keydown',e);
  }
  const padState=new Map();
  function pollGamepad(){
    if(settings().gamepadEnabled===false||!navigator.getGamepads)return;
    let pads=[];try{pads=[...navigator.getGamepads()].filter(Boolean);}catch{return;}
    const map=session.screen==='play'?GAMEPAD_GAME:GAMEPAD_MENU;
    for(const p of pads){
      const axes=p.axes||[],pressed={};
      for(const [i,code] of Object.entries(map))if(p.buttons?.[i]?.pressed)pressed[code]=true;
      if(axes[0]<-.6)pressed.ArrowLeft=true;if(axes[0]>.6)pressed.ArrowRight=true;if(axes[1]<-.6)pressed.ArrowUp=true;if(axes[1]>.6)pressed.ArrowDown=true;
      const prev=padState.get(p.index)||{};
      for(const code of new Set([...Object.keys(prev),...Object.keys(pressed)]))
        if(!!prev[code]!==!!pressed[code])route(code,!!pressed[code],{timeStamp:performance.now(),repeat:false,gamepad:true});
      padState.set(p.index,pressed);
    }
  }

  // ---------------- ouverture / fermeture
  // Réglages de départ : premier choix de chaque option, sauf valeur connue demandée par la machine de la salle.
  const presetOptions=(list,want)=>Object.fromEntries(list.map(o=>[o.id,(o.values.find(v=>v.id===want?.[o.id])||o.values[0]).id]));
  function open(id,opts={}){
    const entry=BY_ID[id]||null;
    if(opts.closeMenus&&!session&&document.querySelector('.modal.open'))root.closeModals?.();
    const why=refusal(context(entry));
    if(why)return {refusal:why};
    const module=moduleFor(entry);if(!module)return {refusal:'Moteur de borne indisponible.'};
    build();
    const s=soma(),cam=s.camera;
    session={entry,module,screen:'title',difficulty:DIFFICULTIES.includes(opts.difficulty)?opts.difficulty:'normal',
      options:presetOptions(module.options?.(entry)||[],opts.options),training:false,
      onClose:typeof opts.onClose==='function'?opts.onClose:null,stateRef:s.state,zoneId:s.zone.id,
      pose:{x:cam.x,z:cam.z,yaw:cam.yaw,pitch:cam.pitch,y:cam.y},played:0,anyNewRecord:false,anyFirstClear:false,lastResult:null,paused:false,fx:FX()?.create(RH().hash(entry.id))||null,art:null};
    if(entry.art&&root.Image){const im=new root.Image();im.onload=()=>{session&&session.entry===entry&&(session.art=im);};im.src='art/illustrations/'+entry.art+'.webp';}
    opening=true;
    try{root.openModal('arcade79');}finally{opening=false;}
    if(!modal.classList.contains('open')){session=null;return {refusal:'Le jeu a refusé l’ouverture de la borne.'};}
    audio();render();resize();last=performance.now();if(!raf)raf=requestAnimationFrame(frame);
    return true;
  }
  let opening=false;
  function finalize(reason){
    if(!session)return null;
    const sess=session;session=null;stopMusic();stopGameOf(sess);
    if(raf){cancelAnimationFrame(raf);raf=0;}
    try{audioCtx?.state==='running'&&audioCtx.suspend?.();}catch{}
    modal?.classList.remove('open');
    const s=soma();
    if(s&&s.state===sess.stateRef&&s.zone?.id===sess.zoneId&&s.camera&&!s.state.driving){
      const cam=s.camera;cam.x=sess.pose.x;cam.z=sess.pose.z;cam.yaw=sess.pose.yaw;cam.pitch=sess.pose.pitch;if(Number.isFinite(sess.pose.y))cam.y=sess.pose.y;}
    const r=sess.lastResult;
    const result=Object.freeze({id:sess.entry.id,code:sess.entry.code,score:r?r.score:0,rank:r?r.rank:null,completed:!!r?.completed,
      newRecord:sess.anyNewRecord,firstClear:sess.anyFirstClear,difficulty:r?.difficulty||sess.difficulty,plays:sess.played,aborted:!r,reason});
    lastClosed=result;
    try{document.dispatchEvent(new CustomEvent('soma:arcade79',{detail:result,bubbles:true}));}catch{}
    try{sess.onClose?.(result);}catch(err){console.warn('[arcade79] onClose',err);}
    return result;
  }
  function stopGameOf(sess){if(sess.game){try{sess.game.stop?.();}catch{}sess.game=null;}}
  let lastClosed=null;
  function close(){
    if(!session)return false;
    finalize('sortie');
    closing=true;try{root.closeModals?.();}finally{closing=false;}
    return true;
  }

  function install(){
    if(installed)return;installed=true;
    const baseClose=root.closeModals,baseOpen=root.openModal,baseRestore=root.restoreContinuity;
    root.closeModals=function(...args){
      if(session&&!closing){
        const ev=root.event;
        if(ev&&ev.type==='keydown'&&(ev.code==='Escape'||ev.key==='Escape')){if(!handled||!handled.has(ev)){handled?.add(ev);escapeAction();}return false;}
        finalize('menu');
      }
      return baseClose.apply(this,args);
    };
    root.openModal=function(id,...args){
      if(session&&!opening&&id!=='arcade79'){
        const ev=root.event;
        if(ev&&/^key/.test(ev.type))return false; // raccourci clavier du jeu pendant la borne : ignoré
        finalize('écran du jeu');
      }
      return baseOpen.call(this,id,...args);
    };
    if(typeof baseRestore==='function')root.restoreContinuity=function(...args){if(session)finalize('chargement');return baseRestore.apply(this,args);};
    addEventListener('keydown',onKey,true);addEventListener('keyup',onKey,true);
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&session?.screen==='play')pauseGame();});
    setInterval(()=>{const h=soma()?.state?.health;if(Number.isFinite(h)){if(lastHealth!=null&&h<lastHealth-.01)lastHurt=performance.now();lastHealth=h;}},400);
  }

  function inspect(){
    if(!session)return {open:false,last:lastClosed};
    return {open:true,id:session.entry.id,screen:session.screen,difficulty:session.difficulty,options:{...session.options},training:session.training,
      paused:!!session.paused,countdown:session.countdown?.t??null,game:session.game?.inspect?.()||null,lastResult:session.lastResult,
      fx:session.fx?{count:{...session.fx.count},parts:session.fx.parts.length,fade:session.fx.fade}:null,
      sound:sound?{ctx:audioCtx.state,music:sound.music?.song||null,count:{...sound.count}}:null,
      focus:document.activeElement?.dataset?.act||null,buttons:buttons().map(b=>b.dataset.act+(b.dataset.arg?':'+b.dataset.arg:''))};
  }
  function chartNotes(){return session?.game?.notesForBot?.()||null;}
  function deepFreeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(deepFreeze);Object.freeze(o);}return o;}

  const API={version:'0.79.0',ready:false,moduleOf:id=>moduleFor(BY_ID[id]),RECORD_KEY,DIFFICULTIES,CATALOG,DEDUP,PLAYABLE,presetOptions,
    catalog:()=>CATALOG.slice(),get:id=>BY_ID[id]||null,open,close,isOpen:()=>!!session,
    records:()=>deepFreeze(records()),inspect,chartNotes,
    normalizeRecords,commitResult,refusal,emptyRecords,createFeedback,
    snapshot:()=>({owner:'soma-v79-arcade',persistence:"state.flags['arcade79.records']",newPersistenceDomain:false,localStorage:false,
      catalog:CATALOG.length,playable:PLAYABLE.slice(),open:!!session,pauseOwner:'openModal/closeModals natifs (paused)'})};

  function setup(){
    if(!root.__SOMA__?.state||typeof root.openModal!=='function'||typeof root.closeModals!=='function'||!document.body||
       !root.__SOMA_ARCADE79_RHYTHM__||!root.__SOMA_ARCADE79_GAMES__||FAMILIES.some(([g])=>!root[g])){setTimeout(setup,120);return;}
    install();API.ready=true;
  }
  root.__SOMA_ARCADE79__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
  else setup();
})(typeof window!=='undefined'?window:globalThis);
