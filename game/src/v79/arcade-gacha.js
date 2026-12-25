/* SOMA v79 arcade — étage capture du Circuit 16, machines « maison » ajoutées au catalogue de la bible (codes GC) :
 * GC01 Mur de Gacha (distributeurs à manivelle), GC02 Coupe-Ficelle, GC03 Panisse Catcher (balle et alvéoles),
 * GC04 Navette Scoop (pelle et poussoir), GC05 Grand Gabian (pince géante à deux boutons).
 * Jetons fictifs et gratuits, lots cosmétiques : aucun achat, aucune mise, aucune valeur d'échange en argent.
 * Le gacha tire au hasard dans un stock fini et affiché, sans remise : la chance montrée est la chance réelle.
 * Les autres machines suivent une règle fixe affichée ; seule la mise en place dérive de la graine. */
(function(root){
  'use strict';
  const C={cyan:'#59d9d2',magenta:'#df5ca4',amber:'#e7ba74',ink:'#071016',paper:'#eee9dd',dim:'#8b9a9f',panel:'#0d1c22',red:'#d77161',green:'#7bd88f',blue:'#6f8cff'};
  const DIFFS=['initiation','normal','expert','master'];
  const dIndex=d=>Math.max(0,DIFFS.indexOf(d));
  function hash(text){let h=2166136261>>>0;for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
  function rng(seed){let a=hash(seed);
    return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2,LIMIT=330;
  const rankOf=(score,table)=>table.find(([min])=>score>=min)?.[1]||'D';
  const pct=v=>(Math.round(v*1000)/10).toString().replace('.',',')+' %';
  function text(g,s,x,y,{size=16,color=C.paper,align='left',weight=400}={}){g.font=`${weight} ${size}px monospace`;g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y);}
  function disc(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,Math.max(0,r),0,TAU);g.fill();}
  function oval(g,x,y,rx,ry,col){g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();}
  function line(g,x,y,u,v,col,w=3){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();}
  function box(g,x,y,w,h,fill,stroke,lw=2){if(fill){g.fillStyle=fill;g.fillRect(x,y,w,h);}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.strokeRect(x,y,w,h);}}
  /* Peluche dessinée : corps, ventre, tête, yeux ; l'espèce change oreilles, bec ou tentacules. */
  function plush(g,kind,x,y,s,col){
    if(kind==='poulpe')for(let i=-2;i<=2;i++)oval(g,x+i*s*.34,y+s*.75,s*.17,s*.42,col);
    oval(g,x,y+s*.3,s*.78,s*.72,col);oval(g,x,y+s*.42,s*.46,s*.44,'#ffffff55');
    if(kind==='gabian'){oval(g,x-s*.8,y+s*.3,s*.24,s*.5,'#9fb0b8');oval(g,x+s*.8,y+s*.3,s*.24,s*.5,'#9fb0b8');}
    if(kind==='chat'||kind==='renard')for(const k of [-1,1]){g.fillStyle=col;g.beginPath();g.moveTo(x+k*s*.18,y-s*.8);g.lineTo(x+k*s*.58,y-s*1.2);g.lineTo(x+k*s*.62,y-s*.5);g.fill();}
    disc(g,x,y-s*.42,s*.6,col);
    for(const k of [-1,1]){disc(g,x+k*s*.22,y-s*.48,s*.1,C.ink);disc(g,x+k*s*.19,y-s*.52,s*.035,'#fff');}
    if(kind==='gabian'){g.fillStyle=C.amber;g.beginPath();g.moveTo(x-s*.13,y-s*.34);g.lineTo(x+s*.13,y-s*.34);g.lineTo(x,y-s*.06);g.fill();}
    else{g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.arc(x,y-s*.34,s*.12,.2,Math.PI-.2);g.stroke();}
  }
  const HUES=[C.cyan,C.magenta,C.amber,C.green,C.blue,C.red,'#f2f0e8','#b18cff'];

  // =====================================================================
  // Séries du mur : 5 communes (×4), 1 rare (×3), 1 secrète (×1) = 24 capsules par machine.
  const SERIES=Object.freeze([
    ['santons','Santons néon',['Ravi lumineux','Poissonnière holo','Tambourinaire LED','Ange à réacteur','Berger au drone','Meunier chromé','Santon d’or']],
    ['chats','Chats des toits',['Chat pêcheur','Chat électricien','Chat DJ','Chat facteur','Chat cuisinier','Chat astronaute','Chat fantôme argenté']],
    ['gabians','Gabians déguisés',['Gabian marin','Gabian docker','Gabian plagiste','Gabian pétanqueur','Gabian capitaine','Gabian cyborg','Gabian impérial']],
    ['mechas','Mechas de la Darse',['Mecha grue','Mecha remorqueur','Mecha plongeur','Mecha soudeur','Mecha conteneur','Mecha phare','Prototype noir et or']],
    ['calanques','Faune des Calanques',['Poulpe des roches','Mérou veilleur','Oursin lumineux','Hippocampe dansant','Murène timide','Méduse lune','Baleine du large']],
    ['gourmandises','Gourmandises',['Navette souriante','Panisse croustillante','Chichi torsadé','Calisson sage','Pan bagnat costaud','Bouillabaisse volcan','Aïoli couronné']],
    ['monuments','Marseille miniature',['Fort miniature','Phare miniature','Grand escalier miniature','Tram suspendu miniature','Cabanon miniature','Pont transbordeur miniature','Basilique dorée miniature']],
    ['bornes','Mini bornes',['Mini borne tambour','Mini borne danse','Mini borne course','Mini borne pince','Mini flipper','Mini cabine mecha','Mini borne dorée']]
  ].map(([id,name,items])=>Object.freeze({id,name,items:Object.freeze(items)})));
  const COPIES=Object.freeze([4,4,4,4,4,3,1]),STOCK=COPIES.reduce((a,b)=>a+b,0),RARITY=i=>i===6?'secrète':i===5?'rare':'commune';
  const PLUSH=[['gabian-marin','Peluche Gabian marin','gabian','#e9eef0'],['poulpe-rose','Peluche Poulpe rose','poulpe',C.magenta],['chat-ambre','Peluche Chat ambre','chat',C.amber]];
  const lot=(engine,id,name)=>[engine+'-'+id,Object.freeze({name,engine})];
  const PRIZES=Object.freeze(Object.fromEntries([
    ...SERIES.flatMap(s=>s.items.map((n,i)=>lot('gacha-wall',s.id+'-'+(i+1),n))),
    ...PLUSH.map(([id,n])=>lot('barber-cut',id,n)),
    lot('panisse-drop','peluche-panisse','Peluche Panisse dorée'),lot('panisse-drop','coussin-panisse','Coussin Panisse géant'),
    lot('navette-scoop','sachet-navettes','Sachet de navettes néon'),lot('navette-scoop','bocal-berlingots','Bocal de berlingots'),lot('navette-scoop','tour-calissons','Tour de calissons'),
    lot('grand-gabian','geant','Grand Gabian, peluche géante')
  ]));

  class Base{
    constructor(env,kind){this.env=env||{};this.kind=kind;this.d=dIndex(this.env.difficulty);this.training=!!this.env.training;
      this.finished=false;this.reason='';this.score=0;this.won=[];this.msg='';this.clock=0;this.held={};}
    get hc(){return !!this.env.settings?.highContrast;}
    get still(){return !!this.env.settings?.reduceMotion;}
    tick(dt){if(this.finished)return false;this.clock+=dt;if(this.clock>=LIMIT){this.end('temps maximal');return false;}return true;}
    end(reason){if(!this.finished){this.finished=true;this.reason=reason;}}
    grant(id){if(PRIZES[id]&&!this.won.includes(id))this.won.push(id);}
    pointer(type){if(type==='down')this.key('Space',true,{repeat:false});else if(type==='up')this.key('Space',false,{});}
    pause(){this.held={};} resume(){} stop(){this.held={};}
    pack(score,table,completed,detail){score=Math.max(0,Math.round(score));
      return {score,rank:rankOf(score,table),completed:!!completed&&!this.training,prizes:this.training?[]:this.won.slice(),
        detail:detail+(this.training?' · entraînement (aucun lot conservé)':''),outcome:completed?'win':'end'};}
    bg(g){box(g,0,0,1280,720,this.hc?'#000':'#0d0b18');if(!this.hc)for(let i=0;i<14;i++)box(g,i*96,74,46,570,'#ffffff05');}
    hud(g,code,title,stats,goal,help){const dim=this.hc?C.paper:C.dim;
      box(g,0,0,1280,74,this.hc?'#000':C.panel);line(g,0,74,1280,74,C.cyan,2);
      text(g,`${code} · ${title}`,24,32,{size:22,weight:700,color:C.cyan});text(g,stats,1256,32,{size:16,align:'right',color:C.amber,weight:700});
      text(g,goal,24,60,{size:13});text(g,this.training?'ENTRAÎNEMENT · aucun lot conservé':'Jetons gratuits · lots cosmétiques fictifs',1256,60,{size:12,align:'right',color:dim});
      if(this.msg)text(g,this.msg,640,676,{size:17,align:'center',weight:700});text(g,help,640,706,{size:13,align:'center',color:dim});}
  }
  const GO=['Space','Enter','KeyF','KeyK'],isGo=(c,down,ev)=>down&&!ev?.repeat&&GO.includes(c);

  // =====================================================================
  // GC01 — Mur de Gacha.
  const WALL=Object.freeze({tokens:[12,10,8,7],crank:3,fall:.9,swap:2,goal:[4,4,5,5]});
  /* Stock d'une machine : 24 capsules mélangées par la graine ; on tire toujours la suivante, sans remise. */
  function wallStock(seed,serie){const r=rng('gacha|'+seed+'|'+serie),a=COPIES.flatMap((n,i)=>Array(n).fill(i));
    for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  const wallOdds=stock=>COPIES.map((_,i)=>stock.length?stock.filter(x=>x===i).length/stock.length:0);
  let cards={};
  function card(id){ // carte d'exposition illustrée, si le navigateur sait la charger
    if(typeof Image==='undefined')return null;
    if(!cards[id]){const im=new Image();im.src=`art/illustrations/gacha-${id}.webp`;cards[id]=im;}
    return cards[id].complete&&cards[id].naturalWidth>0?cards[id]:null;}
  class WallGame extends Base{
    constructor(env){super(env,'gacha-wall');this.m=Math.max(0,SERIES.findIndex(s=>s.id===this.env.options?.serie));
      this.stock=SERIES.map(s=>wallStock(this.env.seed,s.id));this.own=SERIES.map(()=>Array(7).fill(0));this.tokens=WALL.tokens[this.d];
      this.phase='choose';this.t=0;this.turn=0;this.last=null;this.drawn=0;this.swaps=0;this.idle=0;}
    key(code,down,ev){
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyD','KeyL',...GO].includes(code))return false;
      if(!down||ev?.repeat)return true;this.idle=0;
      if(this.phase==='choose'){
        if(code==='ArrowLeft')this.m=(this.m+7)%8;else if(code==='ArrowRight')this.m=(this.m+1)%8;
        else if(code==='ArrowUp'||code==='ArrowDown')this.m=(this.m+4)%8;
        else if(code==='KeyD')this.swap();
        else if(code==='KeyL'){if(this.drawn)this.end('collection rangée');else this.msg='Tournez au moins une manivelle avant de partir.';}
        else if(this.tokens<=0)this.end('plus de jetons');
        else if(!this.stock[this.m].length)this.msg='Machine vide : choisissez-en une autre.';
        else{this.tokens--;this.phase='crank';this.turn=0;this.msg='Clic… tournez la manivelle.';}
      }else if(this.phase==='crank'&&(GO.includes(code)||code==='ArrowRight')){
        this.turn++;if(this.turn>=WALL.crank){this.phase='fall';this.t=0;this.last=this.stock[this.m].shift();this.msg='Clac ! Une capsule tombe.';}
      }else if(this.phase==='capsule'&&GO.includes(code)){this.reveal();}
      else if(this.phase==='open'&&GO.includes(code)){this.phase='choose';if(this.tokens<=0&&!this.canSwap())this.end('plus de jetons');}
      return true;
    }
    reveal(){const i=this.last,s=SERIES[this.m],dup=this.own[this.m][i]>0;this.own[this.m][i]++;this.drawn++;this.grant(`gacha-wall-${s.id}-${i+1}`);
      this.score+=dup?20:i===6?1000:i===5?400:150;if(!dup&&this.own[this.m].every(n=>n>0))this.score+=1500;
      this.msg=`${s.items[i]} · ${RARITY(i)}${dup?' · doublon':' · nouvelle figurine !'}`;this.phase='open';}
    dups(){return this.own[this.m].reduce((a,n)=>a+Math.max(0,n-1),0);}
    canSwap(){return this.own.some(o=>o.reduce((a,n)=>a+Math.max(0,n-1),0)>=WALL.swap);}
    swap(){if(this.dups()<WALL.swap){this.msg=`Il faut ${WALL.swap} doublons de cette série pour un jeton.`;return;}
      let n=WALL.swap;for(let i=0;i<7&&n;i++)while(this.own[this.m][i]>1&&n){this.own[this.m][i]--;n--;}
      this.tokens++;this.swaps++;this.msg=`${WALL.swap} doublons échangés contre 1 jeton.`;}
    update(dt){if(!this.tick(dt))return;this.t+=dt;this.idle+=dt;
      if(this.phase==='fall'&&this.t>=WALL.fall){this.phase='capsule';this.t=0;this.msg='Ouvrez la capsule.';}
      if(this.idle>=60)this.end('machine quittée');}
    distinct(){return this.own.flat().filter(n=>n>0).length;}
    result(){const n=this.won.length;return this.pack(this.score,[[2200,'S'],[1300,'A'],[700,'B'],[1,'C']],n>=WALL.goal[this.d],
      `${this.drawn} capsule(s) · ${n} figurine(s) différente(s) · ${this.swaps} échange(s) · tirage sans remise dans un stock affiché`);}
    inspect(){return {kind:'gacha-wall',phase:this.phase,machine:SERIES[this.m].id,tokens:this.tokens,left:this.stock[this.m].length,odds:wallOdds(this.stock[this.m]),
      own:this.own.map(o=>o.slice()),last:this.last,turn:this.turn,won:this.won.slice(),finished:this.finished};}
    draw(g){this.bg(g);const s=SERIES[this.m],still=this.still;
      SERIES.forEach((q,i)=>{const x=24+(i%4)*158,y=92+(i/4|0)*272,on=i===this.m,col=HUES[i];
        box(g,x,y,148,260,this.hc?'#000':col+(on?'44':'1c'),on?C.amber:col,on?5:2);box(g,x+12,y+34,124,112,'#0a1418',col+'88');
        const r=rng('vitrine|'+i),n=Math.min(18,this.stock[i].length);for(let k=0;k<n;k++){const cx=x+24+(k%6)*20,cy=y+134-(k/6|0)*18-(r()*4),h=HUES[(k*3+i)%8];disc(g,cx,cy,9,h);g.fillStyle='#ffffff66';g.fillRect(cx-9,cy-1,18,2);}
        text(g,q.name,x+74,y+23,{size:12,align:'center',weight:700,color:on?C.amber:C.paper});
        const a=on&&this.phase==='crank'?this.turn*TAU/3+.4:.4;disc(g,x+74,y+182,24,'#c9d3d6');line(g,x+74-Math.cos(a)*18,y+182-Math.sin(a)*18,x+74+Math.cos(a)*18,y+182+Math.sin(a)*18,C.ink,8);
        box(g,x+44,y+218,60,28,'#05090b',col);text(g,`${this.stock[i].length}/${STOCK}`,x+140,y+252,{size:11,align:'right',color:C.dim});
        if(on&&this.phase==='fall'){const k=Math.min(1,this.t/WALL.fall),b=still?1:1-Math.abs(Math.cos(k*Math.PI*2.5))*(1-k);disc(g,x+74,y+206+b*26,12,HUES[this.last]);}
        if(on&&this.phase==='capsule')disc(g,x+74,y+232,12,HUES[this.last]);});
      // carte de la série : illustration et chances réelles
      const X=680;box(g,X,92,576,554,this.hc?'#000':C.panel,HUES[this.m]);text(g,`Série « ${s.name} »`,X+20,122,{size:20,weight:700,color:C.amber});
      const im=card(s.id);if(im)g.drawImage(im,X+20,138,250,250);else s.items.forEach((_,i)=>plush(g,['gabian','chat','poulpe','renard'][i%4],X+50+(i%4)*62,190+(i/4|0)*100,24,HUES[i]));
      const odds=wallOdds(this.stock[this.m]);
      s.items.forEach((n,i)=>{const y=160+i*33,o=this.own[this.m][i];text(g,`${o?'◆':'◇'} ${n}`,X+286,y,{size:13,color:o?C.amber:C.paper,weight:o?700:400});
        text(g,`${RARITY(i)} · chance ${pct(odds[i])}${o>1?` · ×${o}`:''}`,X+302,y+14,{size:11,color:i===6?C.magenta:i===5?C.cyan:C.dim});});
      if(this.phase==='capsule'||this.phase==='open'){const cx=X+145,cy=510,col=HUES[this.last],up=this.phase==='open'?46:0;
        g.fillStyle=col;g.beginPath();g.arc(cx,cy+up*.5,62,0,Math.PI);g.fill();g.fillStyle='#e8f4f544';g.beginPath();g.arc(cx,cy-up,62,Math.PI,TAU);g.fill();g.strokeStyle=C.paper;g.lineWidth=2;g.stroke();
        if(up){for(let k=0;k<10;k++){const a=k/10*TAU+(still?0:this.t);line(g,cx+Math.cos(a)*74,cy+Math.sin(a)*74,cx+Math.cos(a)*94,cy+Math.sin(a)*94,this.last>=5?C.amber:C.cyan,4);}
          // La figurine tirée est découpée dans la carte de la série : quatre en haut, trois en bas.
          if(im){const W=im.naturalWidth,k=this.last,fx=[.135,.37,.61,.855,.22,.5,.77][k];g.drawImage(im,Math.max(0,fx-.125)*W,(k<4?.1:.5)*W,.25*W,.42*W,cx-52,cy-104,104,175);}
          else plush(g,['gabian','chat','poulpe','renard'][(this.last+this.m)%4],cx,cy-8,34,col);text(g,s.items[this.last],X+286,500,{size:18,weight:700,color:C.amber});text(g,RARITY(this.last).toUpperCase(),X+286,526,{size:14,color:this.last>=5?C.magenta:C.cyan});}
      }else text(g,this.phase==='crank'?`Manivelle : ${this.turn}/${WALL.crank}`:`Doublons de la série : ${this.dups()}`,X+20,500,{size:16});
      text(g,'Tirage au hasard, sans remise : la chance affichée est celle du stock restant.',X+20,630,{size:11,color:C.dim});
      this.hud(g,'GC01','Mur de Gacha',`Jetons ${this.tokens} · ${this.won.length} figurine(s) · ${this.score} pts`,
        `Objectif : ${WALL.goal[this.d]} figurines différentes. Jetons gratuits, stock et chances affichés.`,
        this.phase==='choose'?'← → ↑ ↓ choisir la machine · Espace jeton · D échanger 2 doublons · L terminer':this.phase==='crank'?'Espace ou → : tourner la manivelle (3 crans)':'Espace : ouvrir, puis continuer');}
  }
  function botWall(game){const k=c=>game.key(c,true,{repeat:false});
    if(game.phase!=='choose'){if(game.phase!=='fall')k('Space');return;}
    if(game.dups()>=WALL.swap)k('KeyD');else if(game.tokens<=0)k(game.canSwap()?'ArrowRight':'Space');else k('Space');}

  // =====================================================================
  // GC02 — Coupe-Ficelle : arrêter les ciseaux en face de la ficelle. Coupe = 60 % × (1 − écart / 46 px).
  const CUT=Object.freeze({reach:46,max:.6,speed:[230,320,420,540],tries:[12,10,9,8],aim:12});
  const cutPower=dx=>Math.max(0,CUT.max*(1-Math.abs(dx)/CUT.reach));
  class CutGame extends Base{
    constructor(env){super(env,'barber-cut');const r=rng('cut|'+this.env.seed);this.strings=PLUSH.map((p,i)=>({x:300+i*330+Math.round((r()-.5)*150),left:1,fall:0,won:false}));
      this.i=0;this.x=140;this.dir=1;this.phase='slide';this.t=0;this.wait=0;this.tries=CUT.tries[this.d];this.used=0;this.cut=0;}
    key(code,down,ev){if(!GO.includes(code))return false;if(isGo(code,down,ev)&&this.phase==='slide')this.snip();return true;}
    snip(){const s=this.strings[this.i],dx=this.x-s.x;this.cut=cutPower(dx);this.phase='snip';this.t=0;this.used++;
      this.msg=this.cut>0?`Écart ${Math.round(Math.abs(dx))} px : ficelle coupée de ${Math.round(this.cut*100)} %.`:`Raté : ${Math.round(Math.abs(dx))} px d’écart.`;}
    update(dt){if(!this.tick(dt))return;const s=this.strings[this.i];
      if(this.phase==='slide'){this.x+=this.dir*CUT.speed[this.d]*dt;if(this.x>1140){this.x=1140;this.dir=-1;}if(this.x<140){this.x=140;this.dir=1;}
        this.wait+=dt;if(this.wait>=CUT.aim)this.snip();return;}
      this.t+=dt;
      if(this.phase==='snip'&&this.t>=.55){s.left=Math.max(0,s.left-this.cut);this.score+=Math.round(this.cut*300);this.t=0;this.wait=0;
        if(s.left<=.001){s.won=true;this.grant('barber-cut-'+PLUSH[this.i][0]);this.score+=700;this.msg=`${PLUSH[this.i][1]} tombe !`;this.phase='fall';}
        else this.next();}
      else if(this.phase==='fall'){s.fall=Math.min(1,this.t/.7);if(this.t>=1){this.i++;this.next();}}}
    next(){if(this.i>=PLUSH.length)this.end('toutes les ficelles coupées');else if(this.used>=this.tries)this.end('essais épuisés');else{this.phase='slide';this.t=0;this.wait=0;}}
    result(){return this.pack(this.score+(this.i>=3?(this.tries-this.used)*100:0),[[2700,'S'],[1900,'A'],[900,'B'],[1,'C']],this.won.length>0,`${this.won.length}/3 peluche(s) en ${this.used}/${this.tries} coup(s)`);}
    inspect(){return {kind:'barber-cut',phase:this.phase,x:this.x,dir:this.dir,target:this.strings[Math.min(2,this.i)].x,strings:this.strings.map(s=>({x:s.x,left:+s.left.toFixed(3),won:s.won})),used:this.used,tries:this.tries,won:this.won.slice(),finished:this.finished};}
    draw(g){this.bg(g);box(g,110,110,1060,500,this.hc?'#000':'#16233a',C.magenta,4);box(g,110,560,1060,50,'#05090b',C.amber);text(g,'TRAPPE',640,592,{align:'center',color:C.amber,weight:700});
      this.strings.forEach((s,i)=>{const y=400+s.fall*170,on=i===this.i;if(!s.won)line(g,s.x,112,s.x,250,on?C.amber:C.dim,2+s.left*6);line(g,s.x,250,s.x,y-60,s.won?C.dim:C.paper,2);
        if(s.fall<1)plush(g,PLUSH[i][2],s.x,y,52,PLUSH[i][3]);
        text(g,s.won?'GAGNÉE':`ficelle ${Math.round(s.left*100)} %`,s.x,540,{align:'center',size:14,color:s.won?C.green:on?C.amber:C.dim,weight:700});});
      const y=this.phase==='snip'?225:300,o=this.phase==='snip'&&this.t>.25?2:12;line(g,100,330,1180,330,C.dim,4);line(g,this.x,330,this.x,y,C.cyan,8);line(g,this.x,y,this.x-o,y-46,C.paper,6);line(g,this.x,y,this.x+o,y-46,C.paper,6);disc(g,this.x-9,y+8,9,C.red);disc(g,this.x+9,y+8,9,C.red);
      this.hud(g,'GC02','Coupe-Ficelle',`Coup ${Math.min(this.used+1,this.tries)}/${this.tries} · ${this.score} pts`,'Règle : coupe = 60 % × (1 − écart / 46 px). La ficelle garde ses entailles.','Espace : arrêter les ciseaux en face de la ficelle orange');}
  }
  function botCut(game,dt){if(game.phase!=='slide')return;const dx=game.strings[game.i].x-game.x;if(Math.abs(dx)<=CUT.speed[game.d]*dt*.75+2)game.key('Space',true,{repeat:false});}

  // =====================================================================
  // GC03 — Panisse Catcher : viser X puis Y, la balle rebondit deux fois et se loge dans l'alvéole la plus proche.
  const DROP=Object.freeze({n:7,cell:62,x0:640-3*62,y0:180,balls:[10,9,8,7],speed:[210,290,380,480],gold:[7,5,4,3],aim:14});
  /* Rebond affiché : la balle part dans le sens du dernier mouvement, d'une alvéole. */
  function dropCell(x,y,dirY){const c=clamp(Math.round((x-DROP.x0)/DROP.cell),0,6),r=clamp(Math.round((y-DROP.y0)/DROP.cell)+Math.sign(dirY),0,6);return r*7+c;}
  function goldCells(seed,n){const r=rng('drop|'+seed),a=[...Array(49).keys()].filter(i=>{const x=i%7,y=i/7|0;return x>0&&x<6&&y>0&&y<6;});
    for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a.slice(0,n);}
  class DropGame extends Base{
    constructor(env){super(env,'panisse-drop');this.gold=goldCells(this.env.seed,DROP.gold[this.d]);this.balls=DROP.balls[this.d];this.used=0;this.hits=0;this.land=[];
      this.x=DROP.x0;this.y=DROP.y0;this.dx=1;this.dy=1;this.phase='x';this.t=0;this.wait=0;this.to=0;}
    key(code,down,ev){if(!GO.includes(code))return false;if(isGo(code,down,ev))this.press();return true;}
    press(){this.wait=0;if(this.phase==='x'){this.phase='y';this.msg='Largeur fixée. Fixez la profondeur.';}
      else if(this.phase==='y'){this.to=dropCell(this.x,this.y,this.dy);this.phase='ball';this.t=0;this.used++;this.msg='';}}
    update(dt){if(!this.tick(dt))return;const v=DROP.speed[this.d]*dt,max=6*DROP.cell;
      if(this.phase==='x'){this.x+=this.dx*v;if(this.x>DROP.x0+max){this.x=DROP.x0+max;this.dx=-1;}if(this.x<DROP.x0){this.x=DROP.x0;this.dx=1;}}
      else if(this.phase==='y'){this.y+=this.dy*v;if(this.y>DROP.y0+max){this.y=DROP.y0+max;this.dy=-1;}if(this.y<DROP.y0){this.y=DROP.y0;this.dy=1;}}
      else{this.t+=dt;if(this.t>=1.1){const ok=this.gold.includes(this.to);this.land.push(this.to);
        if(ok){this.hits++;this.gold=this.gold.filter(i=>i!==this.to);this.score+=500;if(this.hits===1)this.grant('panisse-drop-peluche-panisse');if(this.hits===3)this.grant('panisse-drop-coussin-panisse');}else this.score+=20;
        this.msg=ok?'Alvéole dorée !':'Alvéole simple.';
        if(this.hits>=3||!this.gold.length||this.used>=this.balls)this.end(this.hits>=3?'trois alvéoles dorées':'plus de balles');else{this.phase='x';this.x=DROP.x0;this.y=DROP.y0;this.dx=this.dy=1;}}return;}
      this.wait+=dt;if(this.wait>=DROP.aim)this.press();}
    result(){return this.pack(this.score+(this.hits>=3?(this.balls-this.used)*150:0),[[1900,'S'],[1400,'A'],[500,'B'],[1,'C']],this.hits>0,`${this.hits} alvéole(s) dorée(s) en ${this.used}/${this.balls} balle(s)`);}
    inspect(){return {kind:'panisse-drop',phase:this.phase,x:this.x,y:this.y,dirY:this.dy,gold:this.gold.slice(),hits:this.hits,used:this.used,balls:this.balls,won:this.won.slice(),finished:this.finished};}
    draw(g){this.bg(g);const S=DROP.cell,at=i=>[DROP.x0+(i%7)*S,DROP.y0+(i/7|0)*S];box(g,DROP.x0-S*.7,DROP.y0-S*.7,S*7.4,S*7.4,this.hc?'#000':'#3a2417',C.amber,4);
      for(let i=0;i<49;i++){const [x,y]=at(i),au=this.gold.includes(i);disc(g,x,y,24,au?C.amber:'#120b07');disc(g,x,y,18,au?'#7a4d12':'#050302');if(au)text(g,'★',x,y+7,{align:'center',size:20,color:C.amber,weight:700});}
      for(const i of this.land){const [x,y]=at(i);disc(g,x,y,15,'#c98b3c99');}
      if(this.phase!=='ball'){line(g,this.x,DROP.y0-S*.7,this.x,DROP.y0+S*6.7,C.cyan,2);if(this.phase==='y')line(g,DROP.x0-S*.7,this.y,DROP.x0+S*6.7,this.y,C.cyan,2);
        for(let k=0;k<3;k++){const a=k*TAU/3-Math.PI/2;line(g,this.x,this.y,this.x+Math.cos(a)*30,this.y+Math.sin(a)*30,C.paper,5);}disc(g,this.x,this.y,14,C.amber);}
      else{const k=Math.min(1,this.t/.9),[u,v]=at(this.to),h=this.still?0:Math.abs(Math.sin(k*Math.PI*3))*(1-k)*70;oval(g,this.x+(u-this.x)*k,this.y+(v-this.y)*k+6,14,7,'#0008');disc(g,this.x+(u-this.x)*k,this.y+(v-this.y)*k-h,16,C.amber);}
      text(g,'1 alvéole dorée : peluche Panisse',60,220,{size:15,color:this.hits>0?C.green:C.paper});text(g,'3 alvéoles dorées : coussin géant',60,250,{size:15,color:this.hits>2?C.green:C.paper});
      text(g,'Rebond : une alvéole plus loin,',60,320,{size:14,color:C.cyan});text(g,`dans le sens de la pince (${this.dy>0?'↓':'↑'}).`,60,342,{size:14,color:C.cyan});
      this.hud(g,'GC03','Panisse Catcher',`Balle ${Math.min(this.used+1,this.balls)}/${this.balls} · dorées ${this.hits}/3 · ${this.score} pts`,'Objectif : loger la balle dans une alvéole dorée. Trajet de la balle fixe, règle affichée.','Espace : fixer la largeur, puis la profondeur');}
  }
  function botDrop(game,dt){if(game.phase==='ball')return;const v=DROP.speed[game.d]*dt*.75+2,t=game.gold[0],tx=DROP.x0+(t%7)*DROP.cell,ty=DROP.y0+((t/7|0)-Math.sign(game.dy))*DROP.cell;
    if(game.phase==='x'?Math.abs(game.x-tx)<=v:Math.abs(game.y-ty)<=v)game.key('Space',true,{repeat:false});}

  // =====================================================================
  // GC04 — Navette Scoop : pelle au-dessus d'un tambour tournant, puis dépôt devant le poussoir.
  const SCOOP=Object.freeze({omega:[.7,1,1.35,1.7],scoops:[11,10,9,8],push:1.15,cap:12,aim:12,steps:[18,40,62]});
  const LOOT=['sachet-navettes','bocal-berlingots','tour-calissons'];
  /* Tas du tambour : huit secteurs, de 1 à 8 friandises. */
  function drumHeaps(seed){const r=rng('scoop|'+seed),a=[1,2,3,4,5,6,7,8];for(let i=7;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  const sectorAt=theta=>Math.floor((((theta%TAU)+TAU)%TAU)/(TAU/8))%8;
  /* Poussoir : la récolte tombe devant lui ; fond (k = 0) = tout avance, avant (k = 1) = la moitié. */
  const pushGain=(n,k)=>Math.round(n*(1-.5*clamp(k,0,1)));
  class ScoopGame extends Base{
    constructor(env){super(env,'navette-scoop');this.heaps=drumHeaps(this.env.seed);this.theta=0;this.phase='scoop';this.t=0;this.load=0;this.pile=0;this.used=0;this.n=SCOOP.scoops[this.d];this.wait=0;this.push=0;}
    key(code,down,ev){if(!GO.includes(code))return false;if(isGo(code,down,ev))this.press();return true;}
    front(){return sectorAt(-this.theta);}
    slide(){return .5-.5*Math.cos(this.push*TAU/SCOOP.push);}
    press(){this.wait=0;if(this.phase==='scoop'){const i=this.front();this.load=this.heaps[i];this.heaps[i]=1;this.phase='carry';this.t=0;this.used++;this.msg=`${this.load} friandise(s) dans la pelle.`;}
      else if(this.phase==='dump'){const k=this.slide(),got=pushGain(this.load,k);this.pile+=got;this.score+=got*20;this.msg=`Poussoir ${k<.3?'au fond':k>.7?'devant':'au milieu'} : +${got} sur ${this.load}.`;this.load=0;
        SCOOP.steps.forEach((s,i)=>{if(this.pile>=s&&!this.won.includes('navette-scoop-'+LOOT[i])){this.grant('navette-scoop-'+LOOT[i]);this.score+=400;this.msg+=` ${PRIZES['navette-scoop-'+LOOT[i]].name} tombe !`;}});
        this.phase='settle';this.t=0;}}
    update(dt){if(!this.tick(dt))return;this.push+=dt;this.t+=dt;if(this.phase==='scoop'||this.phase==='settle'||this.phase==='carry')this.theta+=SCOOP.omega[this.d]*dt;
      if(this.phase==='carry'){if(this.t>=.7){this.phase='dump';this.wait=0;}return;}
      if(this.phase==='settle'){if(this.t>=.6){for(let i=0;i<8;i++)this.heaps[i]=Math.min(8,this.heaps[i]+1);if(this.pile>=SCOOP.steps[2])this.end('plateau vidé');else if(this.used>=this.n)this.end('pelletées épuisées');else{this.phase='scoop';this.wait=0;}}return;}
      this.wait+=dt;if(this.wait>=SCOOP.aim)this.press();}
    result(){return this.pack(this.score,[[2100,'S'],[1500,'A'],[700,'B'],[1,'C']],this.won.length>0,`${this.pile} friandise(s) poussée(s) · ${this.won.length}/3 lot(s) · ${this.used}/${this.n} pelletée(s)`);}
    inspect(){return {kind:'navette-scoop',phase:this.phase,front:this.front(),heaps:this.heaps.slice(),slide:+this.slide().toFixed(3),load:this.load,pile:this.pile,used:this.used,scoops:this.n,won:this.won.slice(),finished:this.finished};}
    draw(g){this.bg(g);const cx=330,cy=380,R=200;disc(g,cx,cy,R+16,'#1c2f3f');disc(g,cx,cy,R,this.hc?'#000':'#10202b');
      for(let i=0;i<8;i++){const a=this.theta+(i+.5)*TAU/8-Math.PI/2,r=rng('tas'+i);line(g,cx,cy,cx+Math.cos(a-TAU/16)*R,cy+Math.sin(a-TAU/16)*R,'#2b4353',2);
        for(let k=0;k<this.heaps[i];k++){const b=a+(r()-.5)*.55,d=80+r()*95;oval(g,cx+Math.cos(b)*d,cy+Math.sin(b)*d,14,9,HUES[(k+i)%8]);}
        text(g,String(this.heaps[i]),cx+Math.cos(a)*50,cy+Math.sin(a)*50+6,{align:'center',size:18,weight:700});}
      const down=this.phase==='scoop'?0:this.phase==='carry'&&this.t<.35?1:0;line(g,cx,100,cx,150+down*70,C.paper,8);g.fillStyle=C.cyan;g.beginPath();g.arc(cx,165+down*70,30,0,Math.PI);g.fill();
      text(g,'pelle ici ▼',cx+46,140,{size:14,color:C.cyan});
      const X=640,s=this.slide();box(g,X,300,560,230,this.hc?'#000':'#16233a',C.magenta,3);box(g,X+20,320,60+s*120,190,'#59d9d255',C.cyan,3);text(g,'poussoir',X+30,345,{size:13});
      const r=rng('plateau'),n=Math.min(70,this.pile+this.load);for(let k=0;k<n;k++)oval(g,X+230+r()*300,350+r()*150,14,9,HUES[k%8]);
      line(g,X+545,300,X+545,530,C.amber,5);
      SCOOP.steps.forEach((q,i)=>{const w=this.pile>=q;text(g,`${w?'◆':'◇'} ${q} : ${PRIZES['navette-scoop-'+LOOT[i]].name}`,X,170+i*30,{size:16,color:w?C.green:C.paper,weight:700});});
      box(g,X,560,560,20,C.ink,C.dim);box(g,X,560,560*Math.min(1,this.pile/SCOOP.steps[2]),20,C.amber);
      this.hud(g,'GC04','Navette Scoop',`Pelletée ${Math.min(this.used+1,this.n)}/${this.n} · avancée ${this.pile}/${SCOOP.steps[2]} · ${this.score} pts`,'Règle : tout avance si le poussoir est au fond, la moitié s’il est devant.',
        this.phase==='dump'?'Espace : verser quand le poussoir est au fond (à gauche)':'Espace : plonger la pelle sur un gros tas');}
  }
  function botScoop(game){if(game.phase==='scoop'){const best=Math.max(...game.heaps);if(game.heaps[game.front()]>=best)game.key('Space',true,{repeat:false});}
    else if(game.phase==='dump'&&game.slide()<.12)game.key('Space',true,{repeat:false});}

  // =====================================================================
  // GC05 — Grand Gabian : deux boutons à maintenir, chacun une seule fois ; on traîne la peluche vers la trappe.
  const GIANT=Object.freeze({tries:[9,8,7,7],speed:[190,240,300,360],w:330,edge:300,start:860,drag:150,reach:[.5,.95],hold:14});
  /* Prise à deux bras : le bras gauche doit passer sous l'aile (écart de 50 à 95 % de la demi-largeur, à droite du centre).
   * Traction = 150 px × profondeur × justesse ; poser la pince au centre ne fait que soulever puis reposer. */
  function giantPull(claw,center,depth){const u=(claw-center)/(GIANT.w/2),mid=.72,ok=u>=GIANT.reach[0]&&u<=GIANT.reach[1];
    const just=ok?1-Math.abs(u-mid)/.45:Math.abs(u)<GIANT.reach[0]?.12:0,deep=1-Math.abs(depth-.5)*1.4;return Math.max(0,Math.round(GIANT.drag*just*Math.max(0,deep)));}
  class GiantGame extends Base{
    constructor(env){super(env,'grand-gabian');const r=rng('giant|'+this.env.seed);this.c=GIANT.start+Math.round((r()-.5)*80);this.tries=GIANT.tries[this.d];this.used=0;this.reset();}
    reset(){this.x=380;this.z=0;this.phase='x';this.on=false;this.t=0;this.wait=0;this.from=this.c;this.pull=0;}
    key(code,down,ev){const step={ArrowRight:'x',ArrowUp:'z'}[code]||(GO.includes(code)?this.phase:null);
      if(!step&&!['ArrowLeft','ArrowDown'].includes(code))return false;if(ev?.repeat||!step)return true;
      if(down&&step===this.phase&&!this.on)this.on=true;else if(!down&&step===this.phase&&this.on)this.release();return true;}
    release(){this.on=false;this.wait=0;if(this.phase==='x')this.phase='z';else if(this.phase==='z')this.drop();}
    drop(){this.phase='grab';this.t=0;this.used++;this.from=this.c;this.pull=giantPull(this.x,this.c,this.z);
      this.msg=this.pull>=70?`Belle prise : traînée de ${this.pull} px.`:this.pull>0?`Prise faible : ${this.pull} px.`:'Les bras glissent.';}
    pause(){super.pause();if(this.on)this.release();}
    update(dt){if(!this.tick(dt))return;
      if(this.phase==='x'||this.phase==='z'){if(this.on){if(this.phase==='x'){this.x+=GIANT.speed[this.d]*dt;if(this.x>=1130){this.x=1130;this.release();}}else{this.z+=GIANT.speed[this.d]/480*dt;if(this.z>=1){this.z=1;this.release();}}}
        else{this.wait+=dt;if(this.wait>=GIANT.hold){this.wait=0;this.phase==='x'?this.phase='z':this.drop();}}return;}
      this.t+=dt;if(this.phase==='grab'){const k=clamp((this.t-.8)/1,0,1);this.c=this.from-this.pull*k;
        if(this.t>=2.1){this.c=this.from-this.pull;this.score+=this.pull*2;
          if(this.c<=GIANT.edge+GIANT.w*.35){this.phase='fall';this.t=0;this.grant('grand-gabian-geant');this.score+=2000+(this.tries-this.used)*250;this.msg='Il bascule dans la trappe !';}
          else if(this.used>=this.tries)this.end('essais épuisés');else this.reset();}}
      else if(this.phase==='fall'&&this.t>=1.3)this.end('Grand Gabian gagné');}
    result(){return this.pack(this.score,[[3600,'S'],[3100,'A'],[2000,'B'],[1,'C']],this.won.length>0,`${this.won.length?'Grand Gabian gagné':'Grand Gabian resté en vitrine'} · ${this.used}/${this.tries} essai(s)`);}
    inspect(){return {kind:'grand-gabian',phase:this.phase,x:this.x,z:this.z,holding:this.on,center:this.c,used:this.used,tries:this.tries,pull:this.pull,won:this.won.slice(),finished:this.finished};}
    draw(g){this.bg(g);box(g,150,100,1040,510,this.hc?'#000':'#16233a',C.magenta,4);box(g,150,520,GIANT.edge-150,90,'#030506',C.amber,3);text(g,'TRAPPE',225,572,{align:'center',color:C.amber,weight:700});box(g,GIANT.edge,520,1190-GIANT.edge,90,'#24384d');
      const fall=this.phase==='fall'?this.t:0,gx=this.c-fall*70,s=GIANT.w/2.4,lift=this.phase==='grab'&&this.t>.8&&this.t<2?Math.sin((this.t-.8)/1.2*Math.PI)*24*(this.pull>0?1:0):0,gy=520-s*1.02-lift+fall*fall*220;
      if(gy<760)plush(g,'gabian',gx,gy,s,'#eef2f3');
      const down=this.phase==='grab'?(this.t<.6?this.t/.6:this.t<1.9?1:Math.max(0,(2.1-this.t)*5)):0,cx=this.phase==='grab'?this.x-(this.from-this.c):this.x,cy=140+down*170,o=this.phase==='grab'&&this.t>.6?46:74;
      line(g,cx,102,cx,cy,C.paper,6);box(g,cx-34,cy-10,68,30,C.cyan);for(const k of [-1,1]){line(g,cx+k*28,cy+16,cx+k*o,cy+72,C.amber,9);line(g,cx+k*o,cy+72,cx+k*(o-26),cy+112,C.amber,9);}
      const a=this.c+GIANT.w/2*GIANT.reach[0],b=this.c+GIANT.w/2*GIANT.reach[1];if(this.phase==='x'){box(g,a,508,b-a,12,C.green);text(g,'bonne prise',(a+b)/2,502,{align:'center',size:12,color:C.green});}
      box(g,1214,150,24,400,C.ink,C.dim);box(g,1214,150+400*.36,24,400*.28,'#7bd88f66');box(g,1210,546-this.z*396,32,8,C.amber);text(g,'prof.',1226,140,{align:'center',size:12});
      this.hud(g,'GC05','Grand Gabian',`Essai ${Math.min(this.used+1,this.tries)}/${this.tries} · ${this.score} pts`,'Règle : visez la zone verte, à droite du centre, et la profondeur verte. Chaque prise traîne le gabian vers la trappe.',
        this.phase==='z'?'Maintenir ↑ (ou Espace) pour la profondeur, relâcher : la pince descend':'Maintenir → (ou Espace), relâcher : chaque bouton ne sert qu’une fois');}
  }
  function botGiant(game,dt){const v=GIANT.speed[game.d]*dt;
    if(game.phase==='x'){const t=Math.min(1125,game.c+GIANT.w/2*.72);game.key('ArrowRight',game.x+v*.5<t,{repeat:false});}
    else if(game.phase==='z')game.key('ArrowUp',game.z+v/960<.5,{repeat:false});}

  const mod=(id,Game,controls,options,bot)=>Object.freeze({id,kind:'arcade',controls,options:options||(()=>[]),create:env=>new Game(env),bot});
  const MODULES=Object.freeze({
    'gacha-wall':mod('gacha-wall',WallGame,['← → ↑ ↓ choisir une machine, Espace glisser un jeton gratuit','Espace trois fois : tourner la manivelle ; Espace : ouvrir la capsule','Tirage au hasard sans remise, chances affichées ; D : 2 doublons contre 1 jeton'],
      ()=>[{id:'serie',label:'Machine de départ',values:SERIES.map(s=>({id:s.id,label:s.name}))}],botWall),
    'barber-cut':mod('barber-cut',CutGame,['Les ciseaux glissent tout seuls','Espace : les arrêter en face de la ficelle orange','La ficelle garde ses entailles : trois peluches à faire tomber'],null,botCut),
    'panisse-drop':mod('panisse-drop',DropGame,['Espace : fixer la largeur, puis la profondeur','La balle rebondit d’une alvéole dans le sens de la pince','1 alvéole dorée : peluche ; 3 alvéoles dorées : coussin géant'],null,botDrop),
    'navette-scoop':mod('navette-scoop',ScoopGame,['Espace : plonger la pelle sur un gros tas du tambour','Espace : verser quand le poussoir est au fond','Trois lots tombent à 18, 40 et 62 friandises poussées'],null,botScoop),
    'grand-gabian':mod('grand-gabian',GiantGame,['Maintenir → puis relâcher : largeur de la pince','Maintenir ↑ puis relâcher : profondeur, la pince descend','Traîner la peluche géante jusqu’à la trappe en plusieurs prises'],null,botGiant)
  });
  const API=Object.freeze({version:'0.79.0',MODULES,PRIZES,SERIES,LIMIT,
    wall:{WALL,COPIES,STOCK,wallStock,wallOdds,WallGame},cut:{CUT,cutPower,CutGame},drop:{DROP,dropCell,goldCells,DropGame},
    scoop:{SCOOP,drumHeaps,sectorAt,pushGain,ScoopGame},giant:{GIANT,giantPull,GiantGame}});
  root.__SOMA_ARCADE79_GACHA__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
