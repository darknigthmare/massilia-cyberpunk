/* SOMA v79 arcade — loisirs du Passage Hikari : LO01 Purikura Prisma (cabine photo dessinée, sans caméra),
 * LO05 Dôme VR (wingsuit, plongée, toits), LO09 Studio Mecha (modélisme), LO10 Retro Repair (restauration de consoles fictives),
 * LO11 Manga Lounge (récit original en 3 chapitres + quiz), LO12 Capsule Rest (respiration guidée).
 * Aucun accès caméra/micro, aucun fichier externe, aucun paiement : tout hasard est un PRNG déterministe (graine).
 * Coordonnées virtuelles 1280×720 ; les cœurs de règles sont purs et exportés pour Node. */
(function(root){
  'use strict';
  const C={cyan:'#59d9d2',magenta:'#df5ca4',amber:'#e7ba74',ink:'#071016',paper:'#eee9dd',dim:'#5d6b70',panel:'#0d1c22',red:'#d77161'};
  const DIFFS=['initiation','normal','expert','master'];
  const dIndex=d=>Math.max(0,DIFFS.indexOf(d));
  function hash(text){let h=2166136261>>>0;for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,16777619)>>>0;}return h>>>0;}
  function rng(seed){let a=(typeof seed==='number'?seed:hash(seed))>>>0;
    return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rankOf=(score,table)=>table.find(([min])=>score>=min)?.[1]||'D';
  function text(g,s,x,y,{size=16,color=C.paper,align='left',weight=400}={}){g.font=`${weight} ${size}px monospace`;g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y);}
  function bg(g,W,H,env,col='#071016'){g.fillStyle=env?.settings?.highContrast?'#000':col;g.fillRect(0,0,W,H);}
  const HC=env=>!!env?.settings?.highContrast;
  function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  // Flèches : 0 haut, 1 droite, 2 bas, 3 gauche (sens horaire).
  const ARROW=Object.freeze({ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3});
  const ARROW_CODES=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
  const GLYPH=['↑','→','↓','←'];
  const DIRV=[[0,-1],[1,0],[0,1],[-1,0]];
  function hud(g,W,H,env,title,right,help,sub=''){
    g.fillStyle=HC(env)?'#000':C.panel;g.fillRect(0,0,W,58);g.strokeStyle=C.cyan;g.lineWidth=HC(env)?3:1;g.beginPath();g.moveTo(0,58);g.lineTo(W,58);g.stroke();
    text(g,title,24,38,{size:22,weight:700,color:C.cyan});text(g,right,W-24,38,{align:'right',size:17,weight:700,color:C.amber});
    if(sub)text(g,sub,W/2,82,{align:'center',size:15,color:C.paper});
    text(g,help,W/2,H-12,{align:'center',size:13,color:HC(env)?C.paper:'#93a3a8'});
  }
  function bar(g,x,y,w,h,f,col,env){g.fillStyle=HC(env)?'#000':'#14262d';g.fillRect(x,y,w,h);g.fillStyle=col;g.fillRect(x,y,w*clamp(f,0,1),h);g.strokeStyle=C.paper;g.lineWidth=HC(env)?2:1;g.strokeRect(x,y,w,h);}
  function wrap(g,s,maxW,size){g.font=`400 ${size}px monospace`;const out=[];let line='';
    for(const w of String(s).split(' ')){const t=line?line+' '+w:w;if(line&&g.measureText(t).width>maxW){out.push(line);line=w;}else line=t;}if(line)out.push(line);return out;}

  // Mémoire des bots (propre au bot, jamais écrite dans l'état du jeu).
  const BOTMEM=new WeakMap();
  const mem=g=>{let m=BOTMEM.get(g);if(!m){m={cd:0,held:{}};BOTMEM.set(g,m);}return m;};
  const tap=(g,code)=>{g.key(code,true,{repeat:false});g.key(code,false,{repeat:false});};
  function hold(g,m,code,on){if(!!m.held[code]!==on){m.held[code]=on;g.key(code,on,{repeat:false});}}
  function ready(m,dt,cd=.1){m.cd-=dt;if(m.cd>0)return false;m.cd=cd;return true;}
  function navGrid(g,cx,cy,tx,ty){if(cx<tx)tap(g,'ArrowRight');else if(cx>tx)tap(g,'ArrowLeft');else if(cy<ty)tap(g,'ArrowDown');else if(cy>ty)tap(g,'ArrowUp');else return true;return false;}
  function steer(g,m,dx,dy,dead=8){hold(g,m,'ArrowRight',dx>dead);hold(g,m,'ArrowLeft',dx<-dead);hold(g,m,'ArrowDown',dy>dead);hold(g,m,'ArrowUp',dy<-dead);}
  const releaseAll=(g,m)=>{for(const k of Object.keys(m.held))hold(g,m,k,false);};

  // Silhouette vectorielle (avatars, coureurs) : pose -1 neutre, 0 bras levés, 1 droite, 2 accroupi, 3 gauche.
  function figure(g,x,y,s,{pose=-1,hair=0,color=C.cyan,lw=3}={}){
    g.strokeStyle=color;g.fillStyle=color;g.lineWidth=lw;const hy=y-s*1.55,sh=y-s*1.2,hip=pose===2?y-s*.45:y-s*.6;
    g.beginPath();g.arc(x,hy,s*.28,0,7);g.stroke();
    if(hair===0){g.beginPath();g.arc(x,hy,s*.3,3.3,6.1);g.stroke();}
    else if(hair===1){g.beginPath();g.arc(x,hy-s*.38,s*.12,0,7);g.fill();}
    else if(hair===2){g.beginPath();g.moveTo(x-s*.1,hy-s*.26);g.lineTo(x,hy-s*.55);g.lineTo(x+s*.1,hy-s*.26);g.fill();}
    else{g.fillRect(x-s*.3,hy-s*.08,s*.6,s*.12);}
    g.beginPath();g.moveTo(x,hy+s*.28);g.lineTo(x,hip);g.stroke();
    const arms={'-1':[[-.35,-.55],[.35,-.55]],0:[[-.4,-1.95],[.4,-1.95]],1:[[.6,-1.25],[.65,-1.0]],2:[[.5,-.95],[.55,-.85]],3:[[-.6,-1.25],[-.65,-1.0]]}[pose];
    for(const [ax,ay] of arms){g.beginPath();g.moveTo(x,sh);g.lineTo(x+ax*s,y+ay*s);g.stroke();}
    const legs=pose===2?[[-.4,-.25,-.3,0],[.4,-.25,.3,0]]:[[-.15,-.3,-.25,0],[.15,-.3,.25,0]];
    for(const [kx,ky,fx,fy] of legs){g.beginPath();g.moveTo(x,hip);g.lineTo(x+kx*s,y+ky*s);g.lineTo(x+fx*s,y+fy*s);g.stroke();}
  }

  // =====================================================================
  // LO01 — Purikura Prisma : avatar dessiné, 4 séances × 4 poses, décoration notée, planche finale.
  const PURI=Object.freeze({sessions:4,poses:4,window:[1.8,1.4,1.1,.85],gap:.55,shot:1.2,avatarTime:20,decoTime:[80,65,55,45],need:[8,11,12,13],
    compMin:200,cols:8,rows:6,face:Object.freeze([[3,1],[4,1],[3,2],[4,2],[3,3],[4,3]]),
    items:Object.freeze([{id:'gabian',label:'Gabian',w:1},{id:'etoile',label:'Étoile',w:1},{id:'coeur',label:'Cœur',w:1},{id:'texte',label:'MASSILIA 2197',w:3}]),
    hair:Object.freeze(['Courte','Chignon','Crête','Visière']),colors:Object.freeze([C.cyan,C.magenta,C.amber,C.paper]),frames:Object.freeze(['Néon','Vague','Tuiles','Pixel']),sheet:5});
  const POSE_POINTS=Object.freeze({parfait:100,bien:60,rate:0});
  function poseJudge(expected,pressed,elapsed,win){if(pressed!==expected||elapsed>win)return 'rate';return elapsed<=win*.45?'parfait':'bien';}
  function itemCells(it){const w=PURI.items.find(i=>i.id===it.id)?.w||1;return Array.from({length:w},(_,k)=>[it.x+k,it.y]);}
  function compositionScore(items){
    const seen=new Set();let overlaps=0,face=0,sx=0,sy=0,n=0;
    for(const it of items)for(const [x,y] of itemCells(it)){const k=x+','+y;if(seen.has(k))overlaps++;seen.add(k);
      if(PURI.face.some(([fx,fy])=>fx===x&&fy===y))face++;sx+=x;sy+=y;n++;}
    if(!n)return {score:0,overlaps,face,balance:0};
    const dx=sx/n-(PURI.cols-1)/2,dy=sy/n-(PURI.rows-1)/2,balance=Math.max(0,1-Math.hypot(dx,dy)/2.5);
    return {score:clamp(Math.round(400*balance-100*overlaps-80*face),0,400),overlaps,face,balance:Math.round(balance*100)/100};
  }
  class PurikuraGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);const r=rng(env.seed+'|purikura');
      this.seq=Array.from({length:PURI.sessions},()=>Array.from({length:PURI.poses},()=>Math.floor(r()*4)));
      this.phase='avatar';this.t=PURI.avatarTime;this.hair=0;this.color=0;this.frame=0;this.session=0;this.idx=0;this.sub='gap';this.gapT=1.2;this.cueT=0;this.expected=-1;
      this.judges=[];this.photos=[];this.items=[];this.cx=0;this.cy=0;this.comp=null;this.pose=-1;this.msg='Compose ton avatar dessiné';this.finished=false;this.reason='';}
    key(code,down,ev){
      const a=ARROW[code],known=a!=null||['Space','Enter','KeyD'].includes(code);if(!down||ev?.repeat)return known;
      if(this.phase==='avatar'){if(a===1||a===3)this.hair=(this.hair+(a===1?1:3))%4;else if(a===0||a===2)this.color=(this.color+(a===2?1:3))%4;
        else if(code==='Space'||code==='Enter')this.toPoses();else return false;return true;}
      if(this.phase==='pose'){if(a!=null&&this.sub==='cue')this.judge(a);return a!=null;}
      if(this.phase==='deco'){const it=PURI.items[this.items.length];
        if(a!=null){this.cx=clamp(this.cx+DIRV[a][0],0,PURI.cols-it.w);this.cy=clamp(this.cy+DIRV[a][1],0,PURI.rows-1);return true;}
        if(code==='KeyD'){this.frame=(this.frame+1)%4;return true;}
        if(code==='Space'||code==='Enter'){this.place();return true;}}
      return known;
    }
    pointer(type,x,y){if(type!=='down'||this.phase!=='deco')return;const cx=Math.floor((x-PX)/PC),cy=Math.floor((y-PY)/PC);
      if(cx>=0&&cy>=0&&cx<PURI.cols&&cy<PURI.rows){this.cx=clamp(cx,0,PURI.cols-PURI.items[this.items.length].w);this.cy=cy;this.place();}}
    toPoses(){this.phase='pose';this.sub='gap';this.gapT=1.2;this.msg='Prends la pose demandée avant la fin du décompte';}
    judge(a){const j=poseJudge(this.expected,a,this.cueT,PURI.window[this.d]);this.judges.push(j);this.pose=j==='rate'?-1:a;
      this.msg=j==='parfait'?'Pose parfaite !':j==='bien'?'Bonne pose':a<0?'Trop tard…':'Mauvaise pose';
      this.idx++;if(this.idx>=PURI.poses){this.sub='shot';this.gapT=PURI.shot;
        this.photos.push({pose:this.pose,ok:this.judges.slice(-PURI.poses).filter(x=>x!=='rate').length});}else{this.sub='gap';this.gapT=PURI.gap;}}
    place(){if(this.phase!=='deco')return;const it=PURI.items[this.items.length];this.items.push({id:it.id,x:clamp(this.cx,0,PURI.cols-it.w),y:this.cy});
      if(this.items.length>=PURI.items.length){this.comp=compositionScore(this.items);this.phase='sheet';this.t=PURI.sheet;this.msg='Planche imprimée';}
      else this.cx=clamp(this.cx,0,PURI.cols-PURI.items[this.items.length].w);}
    update(dt){if(this.finished)return;
      if(this.phase==='avatar'){this.t-=dt;if(this.t<=0)this.toPoses();}
      else if(this.phase==='pose'){
        if(this.sub==='gap'){this.gapT-=dt;if(this.gapT<=0){this.sub='cue';this.cueT=0;this.expected=this.seq[this.session][this.idx];}}
        else if(this.sub==='cue'){this.cueT+=dt;if(this.cueT>PURI.window[this.d])this.judge(-1);}
        else if(this.sub==='shot'){this.gapT-=dt;if(this.gapT<=0){this.session++;this.idx=0;
          if(this.session>=PURI.sessions){this.phase='deco';this.t=PURI.decoTime[this.d];this.msg='Décore la photo : équilibre, sans chevauchement, visage dégagé';}
          else{this.sub='gap';this.gapT=PURI.gap+.6;}}}}
      else if(this.phase==='deco'){this.t-=dt;if(this.t<=0)while(this.phase==='deco')this.place();}
      else if(this.phase==='sheet'){this.t-=dt;if(this.t<=0){this.finished=true;this.reason='Planche de 4 photos imprimée';}}}
    okCount(){return this.judges.filter(j=>j!=='rate').length;}
    result(){const posePts=this.judges.reduce((s,j)=>s+POSE_POINTS[j],0),comp=this.comp?.score||0,score=posePts+comp,ok=this.okCount();
      return {score,rank:rankOf(score,[[1800,'S'],[1500,'A'],[1100,'B'],[1,'C']]),completed:this.phase==='sheet'&&ok>=PURI.need[this.d]&&comp>=PURI.compMin,
        detail:`${ok}/16 poses réussies (objectif ${PURI.need[this.d]}) · composition ${comp}/400${this.comp?` (équilibre ${Math.round(this.comp.balance*100)} %, chevauchements ${this.comp.overlaps}, visage ${this.comp.face})`:''}`};}
    inspect(){return {kind:'purikura',phase:this.phase,sub:this.sub,session:this.session,idx:this.idx,expected:this.expected,judges:this.judges.slice(),
      items:this.items.map(i=>({...i})),cursor:[this.cx,this.cy],comp:this.comp,photos:this.photos.length,finished:this.finished};}
    drawPhoto(g,x,y,w,h,photo,items){const s=w/PURI.cols,hc=HC(this.env);
      g.fillStyle=hc?'#000':'#1b1530';g.fillRect(x,y,w,h);const fc=[C.cyan,C.magenta,C.amber,C.paper][this.frame];g.strokeStyle=fc;g.lineWidth=Math.max(2,s/8);
      if(this.frame===1){g.beginPath();for(let i=0;i<=16;i++){g.lineTo(x+w*i/16,y+(i%2?4:-4));}g.stroke();g.strokeRect(x,y,w,h);}
      else if(this.frame===2){for(let i=0;i<PURI.cols;i++){g.strokeRect(x+i*s,y,s,s/4);g.strokeRect(x+i*s,y+h-s/4,s,s/4);}g.strokeRect(x,y,w,h);}
      else if(this.frame===3){g.setLineDash([s/4,s/4]);g.strokeRect(x,y,w,h);g.setLineDash([]);}else g.strokeRect(x,y,w,h);
      figure(g,x+w/2,y+h*.9,h*.42,{pose:photo?photo.pose:-1,hair:this.hair,color:PURI.colors[this.color],lw:Math.max(2,s/14)});
      for(const it of items||[])this.drawItem(g,it.id,x+it.x*s,y+it.y*s,s);}
    drawItem(g,id,x,y,s){const cx=x+s/2,cy=y+s/2;
      if(id==='gabian'){g.fillStyle=C.paper;g.beginPath();g.ellipse(cx,cy,s*.32,s*.18,0,0,7);g.fill();g.fillStyle=C.amber;g.beginPath();g.moveTo(cx+s*.3,cy-s*.05);g.lineTo(cx+s*.45,cy);g.lineTo(cx+s*.3,cy+s*.05);g.fill();}
      else if(id==='etoile'){g.fillStyle=C.amber;g.beginPath();for(let i=0;i<10;i++){const r=i%2?s*.17:s*.4,a=-Math.PI/2+i*Math.PI/5;g.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a));}g.fill();}
      else if(id==='coeur'){g.fillStyle=C.magenta;g.beginPath();g.arc(cx-s*.14,cy-s*.08,s*.16,0,7);g.arc(cx+s*.14,cy-s*.08,s*.16,0,7);g.fill();g.beginPath();g.moveTo(cx-s*.3,cy-s*.02);g.lineTo(cx,cy+s*.34);g.lineTo(cx+s*.3,cy-s*.02);g.fill();}
      else{g.fillStyle=C.ink;g.fillRect(x+2,y+s*.2,s*3-4,s*.6);g.strokeStyle=C.cyan;g.lineWidth=2;g.strokeRect(x+2,y+s*.2,s*3-4,s*.6);text(g,'MASSILIA 2197',x+s*1.5,cy+s*.12,{align:'center',size:Math.max(6,Math.round(s*.3)),weight:700,color:C.cyan});}}
    draw(g,W,H){bg(g,W,H,this.env,'#120d1c');const ok=this.okCount();
      const help=this.phase==='avatar'?'← → coiffure · ↑ ↓ couleur · Espace valider':this.phase==='pose'?'Flèche demandée avant la fin du décompte':this.phase==='deco'?'Flèches placer · Espace poser · D changer de cadre · souris : cliquer une case':'Planche finale';
      hud(g,W,H,this.env,'LO01 PURIKURA PRISMA',`Poses ${ok}/16 · objectif ${PURI.need[this.d]}`,help,this.msg);
      if(this.phase==='avatar'){this.drawPhoto(g,440,120,400,300,null,[]);
        text(g,`Coiffure : ${PURI.hair[this.hair]}  ·  Couleur ${this.color+1}/4`,640,470,{align:'center',size:18});
        text(g,`Cabine sans caméra : avatar dessiné uniquement · ${Math.ceil(this.t)} s`,640,505,{align:'center',size:14,color:C.dim});return;}
      if(this.phase==='pose'){this.drawPhoto(g,390,110,500,375,{pose:this.sub==='cue'?-1:this.pose},[]);
        text(g,`Séance ${Math.min(this.session+1,4)}/4 · pose ${Math.min(this.idx+1,4)}/4`,640,520,{align:'center',size:18,color:C.amber});
        if(this.sub==='cue'){const w=PURI.window[this.d],f=1-this.cueT/w;g.fillStyle=C.ink;g.fillRect(560,540,160,110);g.strokeStyle=C.magenta;g.lineWidth=4;g.strokeRect(560,540,160,110);
          text(g,GLYPH[this.expected],640,625,{align:'center',size:72,weight:700,color:C.magenta});bar(g,500,665,280,12,f,f>.55?C.cyan:C.amber,this.env);
          text(g,['Bras levés','Vers la droite','Accroupi','Vers la gauche'][this.expected],800,600,{size:16});}
        if(this.sub==='shot'){g.strokeStyle=C.amber;g.lineWidth=6;g.beginPath();g.arc(640,600,40,0,7);g.stroke();text(g,'CLIC — photo enregistrée',640,672,{align:'center',size:16,color:C.amber});}
        for(let i=0;i<this.photos.length;i++)this.drawPhoto(g,40,110+i*140,160,120,this.photos[i],[]);return;}
      if(this.phase==='deco'){this.drawPhoto(g,PX,PY,PC*PURI.cols,PC*PURI.rows,this.photos[3]||null,this.items);
        g.strokeStyle='#ffffff22';g.lineWidth=1;for(let i=1;i<PURI.cols;i++){g.beginPath();g.moveTo(PX+i*PC,PY);g.lineTo(PX+i*PC,PY+PC*PURI.rows);g.stroke();}
        for(let j=1;j<PURI.rows;j++){g.beginPath();g.moveTo(PX,PY+j*PC);g.lineTo(PX+PC*PURI.cols,PY+j*PC);g.stroke();}
        g.setLineDash([5,5]);g.strokeStyle=C.red;g.lineWidth=2;g.strokeRect(PX+3*PC,PY+PC,2*PC,3*PC);g.setLineDash([]);
        const it=PURI.items[this.items.length];if(it){g.globalAlpha=.6;this.drawItem(g,it.id,PX+this.cx*PC,PY+this.cy*PC,PC);g.globalAlpha=1;
          g.strokeStyle=C.cyan;g.lineWidth=3;g.strokeRect(PX+this.cx*PC,PY+this.cy*PC,PC*it.w,PC);}
        const c=compositionScore(this.items);
        text(g,'RÈGLES DE COMPOSITION',900,140,{size:16,weight:700,color:C.amber});
        ['Équilibre : centre des décors','près du centre de la photo (400 pts)','Chevauchement : −100 par case','Visage (zone pointillée) : −80'].forEach((s,i)=>text(g,s,900,170+i*24,{size:14}));
        text(g,`Décor ${Math.min(this.items.length+1,4)}/4 : ${it?.label||'—'}`,900,300,{size:16,color:C.cyan});
        text(g,`Composition actuelle ${c.score}/400`,900,330,{size:16});text(g,`Cadre : ${PURI.frames[this.frame]}`,900,360,{size:16});
        text(g,`${Math.ceil(this.t)} s`,900,400,{size:22,weight:700,color:C.amber});return;}
      const pos=[[180,100],[660,100],[180,400],[660,400]];
      for(let i=0;i<4;i++)this.drawPhoto(g,pos[i][0],pos[i][1],400,280,this.photos[i]||null,this.items);
      text(g,`Composition ${this.comp?.score||0}/400`,640,700-18,{align:'center',size:15,color:C.amber});
    }
  }
  const PX=200,PY=110,PC=72;

  // =====================================================================
  // LO05 — Dôme VR : wingsuit (anneaux), plongée (suivre la raie), toits (QTE lisibles). Aucun flash.
  const DOME=Object.freeze({speed:520,rings:12,spacing:[3.6,3.2,2.8,2.5],radius:[95,80,65,55],wind:[0,25,45,65],
    dive:40,follow:[150,120,95,80],raySpeed:[.6,.8,1,1.15],qte:14,qteWin:[1.6,1.25,1,.8],qteGap:.7,intro:3,outro:4,
    pts:Object.freeze({ring:50,dive:600,qte:50}),threshold:[600,800,950,1100],
    stages:Object.freeze(['wing','dive','roof']),titles:Object.freeze({wing:'Wingsuit des Calanques',dive:'Plongée vers l’épave du Frioul',roof:'Course sur les toits du Panier'})});
  const QTE_KEYS=Object.freeze(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','Space']);
  function ringPlan(seed,d){const r=rng(seed+'|dome|rings');let x=640,y=360;const sp=DOME.spacing[d],reach=DOME.speed*sp*.5;
    return Array.from({length:DOME.rings},(_,i)=>{x=clamp(x+(r()*2-1)*reach,140,1140);y=clamp(y+(r()*2-1)*reach*.6,160,580);return {x:Math.round(x),y:Math.round(y),t:2.5+i*sp,hit:null};});}
  const ringHit=(px,py,ring,R)=>Math.hypot(px-ring.x,py-ring.y)<=R;
  function rayParams(seed,d){const r=rng(seed+'|dome|ray'),s=DOME.raySpeed[d];return {ax:300+r()*150,ay:120+r()*80,wx:(.35+r()*.15)*s,wy:(.5+r()*.2)*s,px:r()*6.28,py:r()*6.28};}
  const rayAt=(t,k)=>({x:640+k.ax*Math.sin(k.wx*t+k.px),y:370+k.ay*Math.sin(k.wy*t+k.py)});
  function qtePlan(seed){const r=rng(seed+'|dome|qte');return Array.from({length:DOME.qte},()=>QTE_KEYS[Math.floor(r()*5)]);}
  const domeTotal=s=>s.wing+s.dive+s.roof;
  class DomeGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.rings=ringPlan(env.seed,this.d);this.ray=rayParams(env.seed,this.d);this.qte=qtePlan(env.seed);
      this.stage=0;this.sub='intro';this.t=DOME.intro;this.st=0;this.px=640;this.py=380;this.input={};this.parts={wing:0,dive:0,roof:0};
      this.inTime=0;this.q=0;this.qsub='gap';this.qT=1;this.qRes=[];this.msg='';this.finished=false;this.reason='';}
    get name(){return DOME.stages[this.stage];}
    key(code,down,ev){const a=ARROW[code];
      if(a!=null){this.input[a]=down;if(down&&!ev?.repeat&&this.name==='roof'&&this.sub==='play'&&this.qsub==='cue')this.answer(code);return true;}
      if(code==='Space'){if(down&&!ev?.repeat){if(this.sub==='intro')this.t=0;else if(this.name==='roof'&&this.sub==='play'&&this.qsub==='cue')this.answer(code);}return true;}
      return false;}
    pointer(){}
    answer(code){const ok=code===this.qte[this.q]&&this.qT<=DOME.qteWin[this.d];this.qRes.push(ok);if(ok)this.parts.roof+=DOME.pts.qte;
      this.msg=ok?'Saut réussi !':'Glissade…';this.q++;this.qsub='gap';this.qT=DOME.qteGap;}
    move(dt,wind=0){const sp=DOME.speed*dt;this.px=clamp(this.px+((this.input[1]?1:0)-(this.input[3]?1:0))*sp+wind*dt,60,1220);
      this.py=clamp(this.py+((this.input[2]?1:0)-(this.input[0]?1:0))*sp,110,640);}
    nextStage(){this.stage++;this.st=0;this.px=640;this.py=380;if(this.stage>=DOME.stages.length){this.sub='outro';this.t=DOME.outro;}else{this.sub='intro';this.t=DOME.intro;}}
    update(dt){if(this.finished)return;
      if(this.sub==='intro'){this.t-=dt;if(this.t<=0)this.sub='play';return;}
      if(this.sub==='outro'){this.t-=dt;if(this.t<=0){this.finished=true;this.reason=this.won()?'Seuil atteint':'Seuil manqué';}return;}
      this.st+=dt;const n=this.name;
      if(n==='wing'){this.move(dt,DOME.wind[this.d]*Math.sin(this.st*.7));
        for(const r of this.rings)if(r.hit===null&&r.t<=this.st){r.hit=ringHit(this.px,this.py,r,DOME.radius[this.d]);if(r.hit)this.parts.wing+=DOME.pts.ring;this.msg=r.hit?'Anneau franchi':'Anneau manqué';}
        if(this.st>this.rings[this.rings.length-1].t+1.5)this.nextStage();}
      else if(n==='dive'){this.move(dt);const p=rayAt(this.st,this.ray);if(Math.hypot(p.x-this.px,p.y-this.py)<=DOME.follow[this.d])this.inTime+=dt;
        this.parts.dive=Math.round(DOME.pts.dive*this.inTime/DOME.dive);if(this.st>=DOME.dive)this.nextStage();}
      else{this.qT+=this.qsub==='cue'?dt:-dt;
        if(this.qsub==='gap'&&this.qT<=0){if(this.q>=DOME.qte){this.nextStage();return;}this.qsub='cue';this.qT=0;}
        else if(this.qsub==='cue'&&this.qT>DOME.qteWin[this.d])this.answer(null);}}
    won(){return domeTotal(this.parts)>=DOME.threshold[this.d];}
    result(){const score=domeTotal(this.parts),hits=this.rings.filter(r=>r.hit).length;
      return {score,rank:rankOf(score,[[1650,'S'],[1350,'A'],[1000,'B'],[1,'C']]),completed:this.finished&&this.won(),
        detail:`Anneaux ${hits}/${DOME.rings} · raie suivie ${Math.round(100*this.inTime/DOME.dive)} % · sauts ${this.qRes.filter(Boolean).length}/${DOME.qte} · seuil ${DOME.threshold[this.d]}`};}
    inspect(){return {kind:'dome-vr',stage:this.name||'fin',sub:this.sub,time:this.st,player:[this.px,this.py],parts:{...this.parts},q:this.q,qsub:this.qsub,
      rings:this.rings.map(r=>({x:r.x,y:r.y,t:r.t,hit:r.hit})),threshold:DOME.threshold[this.d],finished:this.finished};}
    draw(g,W,H){const hc=HC(this.env),rm=!!this.env.settings?.reduceMotion,n=this.name,total=domeTotal(this.parts);
      bg(g,W,H,this.env,n==='dive'?'#04182a':n==='roof'?'#1a1020':'#0b1e30');
      // dôme : arc de projection
      g.strokeStyle=hc?C.paper:'#2a4656';g.lineWidth=2;g.beginPath();g.ellipse(640,720,700,640,0,Math.PI,2*Math.PI);g.stroke();
      const help=n==='roof'?'Appuie sur la touche affichée avant la fin de la barre':'Flèches : se diriger · Espace : passer l’intro';
      hud(g,W,H,this.env,'LO05 DÔME VR',`Score ${total} / seuil ${DOME.threshold[this.d]}`,help,n?`${this.stage+1}/3 · ${DOME.titles[n]}`:'Fin de séance');
      if(this.sub==='outro'||!n){text(g,this.won()?'SÉANCE RÉUSSIE':'SEUIL NON ATTEINT',640,300,{align:'center',size:40,weight:700,color:this.won()?C.cyan:C.amber});
        text(g,`Wingsuit ${this.parts.wing} · Plongée ${this.parts.dive} · Toits ${this.parts.roof}`,640,360,{align:'center',size:20});return;}
      if(this.sub==='intro'){text(g,DOME.titles[n],640,300,{align:'center',size:34,weight:700,color:C.cyan});
        text(g,{wing:'Passe dans les anneaux (cercles cyan). Le mistral te pousse.',dive:'Reste dans le halo de la raie lumineuse jusqu’à l’épave.',roof:'Touches lisibles : flèche ou Espace avant la fin de la barre.'}[n],640,350,{align:'center',size:18});
        text(g,`Départ dans ${Math.ceil(this.t)} s`,640,400,{align:'center',size:16,color:C.amber});return;}
      if(n==='wing'){g.fillStyle=hc?'#000':'#2c2a33';g.beginPath();g.moveTo(0,720);for(let i=0;i<=12;i++)g.lineTo(i*110,640-((i*53)%90)-(rm?0:20*Math.sin(this.st*.3+i)));g.lineTo(1280,720);g.fill();
        for(const r of this.rings){const k=r.t-this.st;if(r.hit!==null||k>4.5)continue;const s=clamp(1-k/4.5,.15,1),R=DOME.radius[this.d]*s;
          g.strokeStyle=k<.6?C.amber:C.cyan;g.lineWidth=hc?5:3;g.beginPath();g.arc(r.x,r.y,R,0,7);g.stroke();if(k<.6)text(g,'◎',r.x,r.y+6,{align:'center',size:18,color:C.amber});}
        g.fillStyle=C.magenta;g.beginPath();g.moveTo(this.px,this.py-14);g.lineTo(this.px+34,this.py+10);g.lineTo(this.px,this.py+2);g.lineTo(this.px-34,this.py+10);g.fill();
        text(g,`Anneaux ${this.rings.filter(r=>r.hit).length}/${DOME.rings}`,40,100,{size:16});}
      else if(n==='dive'){const p=rayAt(this.st,this.ray),R=DOME.follow[this.d];
        g.fillStyle=hc?'#000':'#0a2c40';g.fillRect(0,600+40*(1-this.st/DOME.dive),1280,200);text(g,'ÉPAVE',640,690,{align:'center',size:14,color:C.amber});
        g.setLineDash([8,8]);g.strokeStyle=C.cyan+'aa';g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,R,0,7);g.stroke();g.setLineDash([]);
        g.fillStyle=C.cyan;g.beginPath();g.moveTo(p.x-60,p.y);g.lineTo(p.x,p.y-22);g.lineTo(p.x+60,p.y);g.lineTo(p.x,p.y+22);g.fill();g.strokeStyle=C.cyan;g.beginPath();g.moveTo(p.x,p.y+22);g.lineTo(p.x,p.y+60);g.stroke();
        g.fillStyle=C.amber;g.beginPath();g.arc(this.px,this.py,14,0,7);g.fill();g.strokeStyle=C.ink;g.lineWidth=2;g.strokeRect(this.px-6,this.py-6,12,12);
        bar(g,40,90,300,12,this.st/DOME.dive,C.amber,this.env);text(g,`Profondeur · halo ${Math.round(100*this.inTime/Math.max(.01,this.st))} %`,40,122,{size:14});}
      else{const off=rm?0:(this.st*120)%160;g.fillStyle=hc?'#000':'#3a2430';for(let i=-1;i<10;i++){const x=i*160-off;g.fillRect(x,480,140,240);g.beginPath();g.moveTo(x-10,480);g.lineTo(x+70,440);g.lineTo(x+150,480);g.fill();}
        figure(g,300,470,60,{pose:this.qsub==='cue'?1:2,color:C.paper});
        if(this.qsub==='cue'){const k=this.qte[this.q],f=1-this.qT/DOME.qteWin[this.d];g.fillStyle=C.ink;g.strokeStyle=k==='Space'?C.amber:C.magenta;g.lineWidth=5;
          if(k==='Space'){g.fillRect(500,180,280,120);g.strokeRect(500,180,280,120);text(g,'ESPACE',640,255,{align:'center',size:40,weight:700,color:C.amber});}
          else{g.beginPath();g.moveTo(640,150);g.lineTo(760,320);g.lineTo(520,320);g.closePath();g.fill();g.stroke();text(g,GLYPH[ARROW[k]],640,290,{align:'center',size:72,weight:700,color:C.magenta});}
          bar(g,500,340,280,14,f,f>.4?C.cyan:C.amber,this.env);}
        text(g,`Saut ${Math.min(this.q+1,DOME.qte)}/${DOME.qte}`,40,100,{size:16});}
      text(g,this.msg,640,H-40,{align:'center',size:15,color:C.amber});
    }
  }

  // =====================================================================
  // LO09 — Studio Mecha : découpe ordonnée, assemblage (case + rotation), peinture par zones avec masques, juge.
  const MECHA=Object.freeze({parts:Object.freeze(['Torse','Tête','Bras G','Bras D','Jambe G','Jambe D']),
    slots:Object.freeze([[1,1],[1,0],[0,1],[2,1],[0,2],[2,2]]),models:Object.freeze(['Gardien du Frioul','Tarasque-07']),
    time:[160,140,120,105],speed:[5,7,9,11],masks:[4,3,2,1],pass:[400,500,600,700],strip:16,brush:2,zones:4,judge:4,
    palette:Object.freeze([{name:'Cyan',c:C.cyan,shape:'●'},{name:'Magenta',c:C.magenta,shape:'■'},{name:'Ambre',c:C.amber,shape:'▲'},{name:'Papier',c:C.paper,shape:'◆'},{name:'Rouille',c:C.red,shape:'✚'}])});
  function mechaModel(seed,m){const r=rng(seed+'|mecha|'+m);
    return {sprue:shuffle([0,1,2,3,4,5],r),rot:[0,1,2,3,4,5].map(()=>1+Math.floor(r()*3)),
      zones:[0,1,2+Math.floor(r()*2),4+Math.floor(r()*2)].map(p=>{const a=1+Math.floor(r()*5),len=5+Math.floor(r()*5);return {part:p,color:Math.floor(r()*5),a,b:a+len-1};})};}
  function paintStroke(cells,x,w,color,zone,masked){const out=cells.slice();
    for(let c=x;c<x+w&&c<out.length;c++){if(masked&&(c<zone.a||c>zone.b))continue;out[c]=color;}return out;}
  function zoneStats(cells,zone){let good=0,over=0;cells.forEach((v,c)=>{const inside=c>=zone.a&&c<=zone.b;if(inside&&v===zone.color)good++;else if(!inside&&v>=0)over++;});
    return {coverage:good/(zone.b-zone.a+1),overflow:over};}
  function judgeModel({cutErr=0,fitErr=0,coverage=0,overflow=0,timeLeft=0,timeMax=1,stage=0}){
    const ordre=stage>=1?Math.max(0,200-60*cutErr):0,ajust=stage>=2?Math.max(0,250-60*fitErr):0,peinture=Math.max(0,Math.round(400*coverage)-15*overflow),
      temps=stage>=3?Math.round(150*clamp(timeLeft/timeMax,0,1)):0;return {ordre,ajust,peinture,temps,total:ordre+ajust+peinture+temps};}
  class MechaGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.m=0;this.models=MECHA.models.map((_,i)=>mechaModel(env.seed,i));this.reports=[];
      this.input={};this.finished=false;this.reason='';this.startModel();}
    startModel(){this.phase='detach';this.t=MECHA.time[this.d];this.cut=[];this.cx=0;this.cy=0;this.cutErr=0;this.fitErr=0;this.placed=[];this.hand=0;this.rot=0;this.ax=1;this.ay=1;
      this.z=0;this.color=0;this.bx=0;this.masks=MECHA.masks[this.d];this.masked=[false,false,false,false];this.cells=Array.from({length:MECHA.zones},()=>new Array(MECHA.strip).fill(-1));this.doneT=0;
      this.msg=`Maquette ${this.m+1}/2 : détache les pièces dans l’ordre de la notice`;}
    get model(){return this.models[this.m];}
    key(code,down,ev){const a=ARROW[code];
      if(this.phase==='paint'){if(a!=null){this.input[a]=down;if(down&&!ev?.repeat&&(a===0||a===2))this.color=(this.color+(a===2?1:4))%5;return true;}
        if(code==='Space'){this.input.paint=down;return true;}}
      if(!down||ev?.repeat)return a!=null||['Space','Enter','KeyD','KeyF','KeyK'].includes(code);
      if(this.phase==='detach'){if(a!=null){this.cx=clamp(this.cx+DIRV[a][0],0,2);this.cy=clamp(this.cy+DIRV[a][1],0,1);return true;}
        if(code==='Space'||code==='Enter'){this.cutAt(this.cy*3+this.cx);return true;}}
      else if(this.phase==='assemble'){if(a!=null){this.ax=clamp(this.ax+DIRV[a][0],0,2);this.ay=clamp(this.ay+DIRV[a][1],0,2);return true;}
        if(code==='KeyD'){this.rot=(this.rot+3)%4;return true;}if(code==='KeyF'){this.rot=(this.rot+1)%4;return true;}
        if(code==='Space'||code==='Enter'){this.fit();return true;}}
      else if(this.phase==='paint'){if(code==='KeyK'){if(this.masks>0&&!this.masked[this.z]){this.masks--;this.masked[this.z]=true;this.msg='Masque posé : hors zone protégé';}return true;}
        if(code==='KeyF'||code==='Enter'){this.nextZone();return true;}}
      return false;}
    pointer(type,x,y){if(type!=='down')return;if(this.phase==='detach'){const cx=Math.floor((x-220)/200),cy=Math.floor((y-200)/160);if(cx>=0&&cx<3&&cy>=0&&cy<2){this.cx=cx;this.cy=cy;this.cutAt(cy*3+cx);}}}
    cutAt(slot){const p=this.model.sprue[slot];if(this.cut.includes(p))return;
      if(p===this.cut.length){this.cut.push(p);this.msg=`Pièce ${p+1} détachée : ${MECHA.parts[p]}`;if(this.cut.length===6){this.phase='assemble';this.hand=0;this.rot=this.model.rot[0];this.msg='Assemble : bonne case et repère ▲ vers le haut';}}
      else{this.cutErr++;this.msg=`Ordre non respecté : la notice demande la pièce ${this.cut.length+1}`;}}
    fit(){const s=MECHA.slots[this.hand];
      if(this.ax===s[0]&&this.ay===s[1]&&this.rot===0){this.placed.push(this.hand);this.hand++;this.msg='Clipsé !';
        if(this.hand>=6){this.phase='paint';this.z=0;this.bx=0;this.msg='Peinture : choisis la couleur, maintiens Espace pour peindre';}else this.rot=this.model.rot[this.hand];}
      else{this.fitErr++;this.msg=this.rot!==0?'Le repère ▲ doit pointer vers le haut':'Ce n’est pas le bon emplacement';}}
    nextZone(){this.z++;this.doneT=0;this.bx=0;if(this.z>=MECHA.zones)this.toJudge();}
    paintStats(){let cov=0,over=0;this.model.zones.forEach((zone,i)=>{const s=zoneStats(this.cells[i],zone);cov+=s.coverage;over+=s.overflow;});return {coverage:cov/MECHA.zones,overflow:over};}
    toJudge(){const ps=this.paintStats(),stage=this.phase==='detach'?0:this.phase==='assemble'?1:this.phase==='paint'&&this.z<MECHA.zones?2:3;
      const j=judgeModel({cutErr:this.cutErr,fitErr:this.fitErr,coverage:ps.coverage,overflow:ps.overflow,timeLeft:this.t,timeMax:MECHA.time[this.d],stage});
      this.reports.push({...j,cutErr:this.cutErr,fitErr:this.fitErr,overflow:ps.overflow,coverage:Math.round(ps.coverage*100)/100,pass:j.total>=MECHA.pass[this.d]});
      this.phase='judge';this.jt=MECHA.judge;this.input={};}
    update(dt){if(this.finished)return;
      if(this.phase==='judge'){this.jt-=dt;if(this.jt<=0){this.m++;if(this.m>=MECHA.models.length){this.finished=true;this.reason='Juge final rendu';}else this.startModel();}return;}
      this.t-=dt;if(this.t<=0){this.t=0;this.msg='Temps écoulé : le juge note l’état actuel';this.toJudge();return;}
      if(this.phase==='paint'){const zone=this.model.zones[this.z];
        this.bx=clamp(this.bx+((this.input[1]?1:0)-(this.input[3]?1:0))*MECHA.speed[this.d]*dt,0,MECHA.strip-MECHA.brush);
        if(this.input.paint)this.cells[this.z]=paintStroke(this.cells[this.z],Math.floor(this.bx),MECHA.brush,this.color,zone,this.masked[this.z]);
        if(zoneStats(this.cells[this.z],zone).coverage>=1){this.doneT+=dt;if(this.doneT>=.4)this.nextZone();}}}
    result(){const score=this.reports.reduce((s,r)=>s+r.total,0),passed=this.reports.filter(r=>r.pass).length;
      return {score,rank:rankOf(score,[[1750,'S'],[1450,'A'],[1100,'B'],[1,'C']]),completed:this.finished&&passed===MECHA.models.length,
        detail:this.reports.map((r,i)=>`${MECHA.models[i]} ${r.total}/1000${r.pass?' ✓':' ✗'}`).join(' · ')+` · seuil ${MECHA.pass[this.d]}`};}
    inspect(){return {kind:'studio-mecha',model:this.m,phase:this.phase,time:this.t,cut:this.cut.slice(),cursor:[this.cx,this.cy],hand:this.hand,rot:this.rot,slot:[this.ax,this.ay],
      zone:this.z,color:this.color,brush:this.bx,masks:this.masks,reports:this.reports.map(r=>({...r})),finished:this.finished};}
    drawPart(g,p,x,y,s,rot,col){g.save();g.translate(x,y);g.rotate(rot*Math.PI/2);g.fillStyle=col;g.strokeStyle=C.ink;g.lineWidth=2;
      const sz={0:[.9,1],1:[.6,.6],2:[.4,1],3:[.4,1],4:[.45,1.1],5:[.45,1.1]}[p];g.fillRect(-s*sz[0]/2,-s*sz[1]/2,s*sz[0],s*sz[1]);g.strokeRect(-s*sz[0]/2,-s*sz[1]/2,s*sz[0],s*sz[1]);
      g.fillStyle=C.ink;g.beginPath();g.moveTo(0,-s*sz[1]/2+2);g.lineTo(8,-s*sz[1]/2+14);g.lineTo(-8,-s*sz[1]/2+14);g.fill();g.restore();}
    draw(g,W,H){const hc=HC(this.env);bg(g,W,H,this.env,'#10161c');
      const help={detach:'Flèches choisir · Espace couper (ordre de la notice)',assemble:'Flèches case · D/F tourner · Espace clipser',paint:'← → pinceau · ↑ ↓ couleur · Espace maintenu peindre · K masque · F zone suivante',judge:'Le juge annonce les critères'}[this.phase];
      hud(g,W,H,this.env,'LO09 STUDIO MECHA',`${MECHA.models[Math.min(this.m,1)]} ${Math.min(this.m+1,2)}/2 · ${Math.ceil(this.t)} s`,help,this.msg);
      if(this.phase==='detach'){g.strokeStyle=C.dim;g.lineWidth=6;g.strokeRect(210,190,620,340);
        for(let i=0;i<6;i++){const x=220+(i%3)*200,y=200+Math.floor(i/3)*160,p=this.model.sprue[i];g.strokeStyle=C.dim;g.lineWidth=3;g.beginPath();g.moveTo(x,y+70);g.lineTo(x+190,y+70);g.stroke();
          if(!this.cut.includes(p)){this.drawPart(g,p,x+95,y+70,90,0,'#8a9aa0');text(g,String(p+1),x+20,y+30,{size:22,weight:700,color:C.amber});}
          if(i===this.cy*3+this.cx){g.strokeStyle=C.cyan;g.lineWidth=4;g.strokeRect(x+4,y+4,182,142);}}
        text(g,'NOTICE',900,200,{size:18,weight:700,color:C.amber});MECHA.parts.forEach((n,i)=>text(g,`${i+1}. ${n}${this.cut.includes(i)?' ✓':''}`,900,234+i*26,{size:16,color:this.cut.length===i?C.cyan:C.paper}));
        text(g,`Erreurs d’ordre : ${this.cutErr}`,900,420,{size:16,color:C.red});}
      else if(this.phase==='assemble'){for(let i=0;i<6;i++){const [sx,sy]=MECHA.slots[i];const x=420+sx*130,y=170+sy*150;g.setLineDash([6,6]);g.strokeStyle=C.dim;g.lineWidth=2;g.strokeRect(x-55,y-60,110,120);g.setLineDash([]);
          if(this.placed.includes(i))this.drawPart(g,i,x,y,100,0,C.paper);}
        g.strokeStyle=C.cyan;g.lineWidth=4;g.strokeRect(420+this.ax*130-58,170+this.ay*150-63,116,126);
        if(this.hand<6){text(g,`En main : ${MECHA.parts[this.hand]}`,1000,200,{align:'center',size:18,color:C.cyan});this.drawPart(g,this.hand,1000,320,110,this.rot,C.amber);
          text(g,this.rot===0?'Repère ▲ en haut ✓':'Tourne : repère ▲ vers le haut',1000,430,{align:'center',size:15,color:this.rot===0?C.cyan:C.amber});}
        text(g,`Erreurs d’ajustement : ${this.fitErr}`,1000,480,{align:'center',size:16,color:C.red});}
      else if(this.phase==='paint'){const CW=52,X0=224;
        this.model.zones.forEach((zone,i)=>{const y=150+i*110,pal=MECHA.palette[zone.color];text(g,`${MECHA.parts[zone.part]} → ${pal.shape} ${pal.name}${this.masked[i]?' · masqué':''}`,X0,y-8,{size:15,color:i===this.z?C.cyan:C.dim});
          for(let c=0;c<MECHA.strip;c++){const v=this.cells[i][c],inside=c>=zone.a&&c<=zone.b;g.fillStyle=v>=0?MECHA.palette[v].c:inside?'#2a3a40':(hc?'#000':'#161d22');g.fillRect(X0+c*CW,y,CW-2,44);
            if(!inside&&this.masked[i]){g.strokeStyle=C.dim;g.beginPath();g.moveTo(X0+c*CW,y);g.lineTo(X0+c*CW+CW-2,y+44);g.stroke();}
            if(v>=0)text(g,MECHA.palette[v].shape,X0+c*CW+CW/2-1,y+28,{align:'center',size:14,color:C.ink});}
          g.strokeStyle=C.amber;g.lineWidth=hc?4:2;g.strokeRect(X0+zone.a*CW-2,y-2,(zone.b-zone.a+1)*CW+2,48);});
        if(this.z<MECHA.zones){const y=150+this.z*110;g.strokeStyle=C.paper;g.lineWidth=4;g.strokeRect(X0+Math.floor(this.bx)*CW,y-6,CW*MECHA.brush-2,56);}
        MECHA.palette.forEach((p,i)=>{g.fillStyle=p.c;g.fillRect(60,150+i*60,50,40);text(g,p.shape,85,177+i*60,{align:'center',size:18,color:C.ink});if(i===this.color){g.strokeStyle=C.paper;g.lineWidth=4;g.strokeRect(56,146+i*60,58,48);}});
        const ps=this.paintStats();text(g,`Masques : ${this.masks} · débordements : ${ps.overflow} · couverture ${Math.round(ps.coverage*100)} %`,640,630,{align:'center',size:16});}
      else{const r=this.reports[this.reports.length-1];text(g,'JUGE DU STUDIO',640,170,{align:'center',size:30,weight:700,color:C.amber});
        [['Ordre de découpe (200, −60/erreur)',r.ordre],['Ajustement (250, −60/erreur)',r.ajust],['Peinture (400 × couverture, −15/débordement)',r.peinture],['Temps restant (150)',r.temps]]
          .forEach(([k,v],i)=>{text(g,k,330,240+i*44,{size:18});text(g,String(v),950,240+i*44,{align:'right',size:18,weight:700,color:C.cyan});});
        text(g,`TOTAL ${r.total}/1000 — ${r.pass?'MAQUETTE VALIDÉE':'À RETRAVAILLER'} (seuil ${MECHA.pass[this.d]})`,640,450,{align:'center',size:22,weight:700,color:r.pass?C.cyan:C.red});}
    }
  }

  // =====================================================================
  // LO10 — Retro Repair : diagnostic au multimètre, remplacement, puzzle de pistes, test écran ; chrono global.
  const RETRO=Object.freeze({consoles:Object.freeze(['Gabian Pocket','Frioul FX-16','Panier 64']),
    comps:Object.freeze([{id:'C1',name:'Condensateur',v:47,u:'µF'},{id:'R2',name:'Résistance',v:220,u:'Ω'},{id:'D3',name:'Diode',v:.62,u:'V'},{id:'Q4',name:'Transistor',v:.68,u:'V'},{id:'L5',name:'Bobine',v:10,u:'µH'}]),
    tol:.1,probe:.8,penalty:10,test:2.5,outro:4,time:[330,300,270,240],grid:[[5,4],[6,4],[7,5],[7,5]],decoy:[0,0,.08,.09],fault:[.6,.45,.3,.22],mult:Object.freeze([1,2.2,.47,10])});
  const isFaulty=(m,e,tol=RETRO.tol)=>Math.abs(m-e)/e>tol;
  const fmtV=(v,u)=>(v<1?v.toFixed(2):v<10?v.toFixed(1):String(Math.round(v))).replace('.',',')+' '+u;
  const TILES=Object.freeze({I:[0,2],L:[0,1],T:[0,1,2]});
  const tileOpen=(type,rot)=>TILES[type].map(d=>(d+rot)%4);
  function pipeConnected(grid,W,H,inRow,outRow){const seen=new Set(),q=[[0,inRow]];if(!tileOpen(grid[inRow][0].type,grid[inRow][0].rot).includes(3))return false;seen.add('0,'+inRow);
    while(q.length){const [x,y]=q.shift(),o=tileOpen(grid[y][x].type,grid[y][x].rot);if(x===W-1&&y===outRow&&o.includes(1))return true;
      for(const d of o){const nx=x+DIRV[d][0],ny=y+DIRV[d][1];if(nx<0||ny<0||nx>=W||ny>=H||seen.has(nx+','+ny))continue;
        if(tileOpen(grid[ny][nx].type,grid[ny][nx].rot).includes((d+2)%4)){seen.add(nx+','+ny);q.push([nx,ny]);}}}
    return false;}
  function dirTo(a,b){return b[0]>a[0]?1:b[0]<a[0]?3:b[1]>a[1]?2:0;}
  function pipePuzzle(seed,k,d){const r=rng(seed+'|retro|pipe|'+k),[W,H]=RETRO.grid[d],inRow=Math.floor(r()*H),outRow=Math.floor(r()*H);
    const path=[[0,inRow]];let y=inRow;
    for(let x=0;x<W;x++){const ty=x===W-1?outRow:Math.floor(r()*H);while(y!==ty){y+=Math.sign(ty-y);path.push([x,y]);}if(x<W-1)path.push([x+1,y]);}
    const types=['I','L','T'],grid=Array.from({length:H},()=>Array.from({length:W},()=>({type:types[Math.floor(r()*3)],rot:Math.floor(r()*4),sol:null})));
    path.forEach((p,i)=>{const a=i?dirTo(p,path[i-1]):3,b=i<path.length-1?dirTo(p,path[i+1]):1;let type,rot;
      if((a+2)%4===b){type='I';rot=a%2===0?0:1;}else{type='L';rot=(a+1)%4===b?a:b;}grid[p[1]][p[0]]={type,rot:Math.floor(r()*4),sol:rot};});
    for(let i=0;i<8&&pipeConnected(grid,W,H,inRow,outRow);i++){const c=grid[path[0][1]][path[0][0]];c.rot=(c.rot+1)%4;}
    return {W,H,inRow,outRow,grid,path};}
  const tileSolved=c=>c.sol===null||tileOpen(c.type,c.rot).sort().join()===tileOpen(c.type,c.sol).sort().join();
  function retroConsole(seed,k,d){const r=rng(seed+'|retro|'+k),faulty=Math.floor(r()*5),decoy=(faulty+1+Math.floor(r()*4))%5;
    const measured=RETRO.comps.map((c,i)=>{const s=r()<.5?-1:1;
      if(i===faulty)return c.v*(1+s*RETRO.fault[d]*(.8+.4*r()));if(i===decoy&&RETRO.decoy[d])return c.v*(1+s*RETRO.decoy[d]);return c.v*(1+(r()*2-1)*.03);});
    const cands=shuffle(RETRO.mult.map(m=>RETRO.comps[faulty].v*m),r);return {faulty,measured,cands};}
  class RetroGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.k=0;this.t=RETRO.time[this.d];this.errors=0;this.restored=0;this.finished=false;this.reason='';this.startConsole();}
    startConsole(){this.cons=retroConsole(this.env.seed,this.k,this.d);this.puz=pipePuzzle(this.env.seed,this.k,this.d);this.phase='diag';this.sel=0;this.known=[null,null,null,null,null];
      this.probeT=0;this.cand=0;this.px=0;this.py=this.puz.inRow;this.msg=`${RETRO.consoles[this.k]} : mesure les composants, marque le défectueux (F)`;}
    key(code,down,ev){const a=ARROW[code],known=a!=null||['Space','Enter','KeyD','KeyF'].includes(code);if(!down||ev?.repeat)return known;
      if(this.phase==='diag'&&this.probeT<=0){if(a===1||a===3){this.sel=(this.sel+(a===1?1:4))%5;return true;}
        if(code==='Space'||code==='Enter'){this.probeT=RETRO.probe;return true;}
        if(code==='KeyF'){if(this.sel===this.cons.faulty){this.phase='replace';this.msg='Choisis la pièce de remplacement à la valeur attendue';}else{this.errors++;this.t-=RETRO.penalty;this.msg=`${RETRO.comps[this.sel].id} n’est pas en cause (−${RETRO.penalty} s)`;}return true;}}
      else if(this.phase==='replace'){if(a===0||a===2){this.cand=(this.cand+(a===2?1:3))%4;return true;}
        if(code==='Space'||code==='Enter'){const e=RETRO.comps[this.cons.faulty].v;if(Math.abs(this.cons.cands[this.cand]-e)<1e-9){this.phase='puzzle';this.msg='Relie l’alimentation (gauche) à l’écran (droite) : Espace/D tournent';}
          else{this.errors++;this.t-=RETRO.penalty;this.msg=`Valeur incorrecte (−${RETRO.penalty} s)`;}return true;}}
      else if(this.phase==='puzzle'){if(a!=null){this.px=clamp(this.px+DIRV[a][0],0,this.puz.W-1);this.py=clamp(this.py+DIRV[a][1],0,this.puz.H-1);return true;}
        if(code==='Space'||code==='Enter'||code==='KeyD'){const c=this.puz.grid[this.py][this.px];c.rot=(c.rot+(code==='KeyD'?3:1))%4;this.check();return true;}}
      return known;}
    pointer(type,x,y){if(type!=='down'||this.phase!=='puzzle')return;const s=this.cell(),gx=Math.floor((x-this.ox(s))/s),gy=Math.floor((y-180)/s);
      if(gx>=0&&gy>=0&&gx<this.puz.W&&gy<this.puz.H){this.px=gx;this.py=gy;const c=this.puz.grid[gy][gx];c.rot=(c.rot+1)%4;this.check();}}
    cell(){return Math.min(100,Math.floor(440/this.puz.H));}
    ox(s){return 640-s*this.puz.W/2;}
    check(){const p=this.puz;if(pipeConnected(p.grid,p.W,p.H,p.inRow,p.outRow)){this.phase='test';this.testT=RETRO.test;this.msg='Test final : l’écran s’allume !';}}
    update(dt){if(this.finished)return;
      if(this.phase==='done'){this.outT-=dt;if(this.outT<=0)this.finished=true;return;}
      this.t-=dt;if(this.t<=0){this.t=0;this.end('Chrono écoulé');return;}
      if(this.phase==='diag'&&this.probeT>0){this.probeT-=dt;if(this.probeT<=0)this.known[this.sel]=this.cons.measured[this.sel];}
      if(this.phase==='test'){this.testT-=dt;if(this.testT<=0){this.restored++;this.k++;if(this.k>=RETRO.consoles.length)this.end('Trois consoles restaurées');else this.startConsole();}}}
    end(reason){this.phase='done';this.outT=RETRO.outro;this.reason=reason;this.msg=reason;}
    score(){return Math.max(0,this.restored*300+(this.restored===3?Math.round(this.t*2):0)-this.errors*40);}
    result(){const score=this.score();
      return {score,rank:rankOf(score,[[1300,'S'],[1150,'A'],[900,'B'],[1,'C']]),completed:this.restored===RETRO.consoles.length,
        detail:`${this.restored}/3 consoles restaurées · ${this.errors} erreur(s) · ${Math.round(this.t)} s restantes`};}
    inspect(){return {kind:'retro-repair',console:this.k,phase:this.phase,time:this.t,sel:this.sel,known:this.known.slice(),cand:this.cand,cursor:[this.px,this.py],
      grid:this.puz.grid.map(r=>r.map(c=>({type:c.type,rot:c.rot,path:c.sol!==null}))),restored:this.restored,errors:this.errors,finished:this.finished};}
    draw(g,W,H){const hc=HC(this.env);bg(g,W,H,this.env,'#0e1512');
      const help={diag:'← → composant · Espace mesurer · F marquer défectueux',replace:'↑ ↓ choisir · Espace installer',puzzle:'Flèches tuile · Espace/D tourner · souris : cliquer',test:'Test en cours',done:'Bilan'}[this.phase];
      hud(g,W,H,this.env,'LO10 RETRO REPAIR',`Console ${Math.min(this.k+1,3)}/3 · ${Math.ceil(this.t)} s`,help,this.msg);
      if(this.phase==='diag'||this.phase==='replace'){g.fillStyle=hc?'#000':'#123b2a';g.fillRect(140,130,700,420);g.strokeStyle=C.cyan;g.lineWidth=2;g.strokeRect(140,130,700,420);
        RETRO.comps.forEach((c,i)=>{const x=200+i*130,y=300,sel=i===this.sel&&this.phase==='diag';g.fillStyle=C.panel;g.fillRect(x,y-40,90,80);g.strokeStyle=sel?C.amber:C.paper;g.lineWidth=sel?4:1;g.strokeRect(x,y-40,90,80);
          text(g,c.id,x+45,y+8,{align:'center',size:22,weight:700,color:C.paper});text(g,c.name,x+45,y+64,{align:'center',size:12,color:C.dim});
          text(g,`att. ${fmtV(c.v,c.u)}`,x+45,y-56,{align:'center',size:12,color:C.paper});
          const m=this.known[i];if(m!=null){const bad=isFaulty(m,c.v);text(g,fmtV(m,c.u),x+45,y+92,{align:'center',size:15,weight:700,color:bad?C.red:C.cyan});text(g,bad?'✗ hors tolérance':'✓',x+45,y+112,{align:'center',size:12,color:bad?C.red:C.cyan});}});
        g.fillStyle=C.ink;g.fillRect(900,140,320,200);g.strokeStyle=C.amber;g.strokeRect(900,140,320,200);text(g,'MULTIMÈTRE',1060,170,{align:'center',size:16,color:C.amber});
        const m=this.known[this.sel];text(g,this.probeT>0?'…':m!=null?fmtV(m,RETRO.comps[this.sel].u):'---',1060,250,{align:'center',size:36,weight:700,color:C.cyan});
        text(g,`Tolérance ±${RETRO.tol*100} %`,1060,310,{align:'center',size:14});
        if(this.phase==='replace')this.cons.cands.forEach((v,i)=>{const y=400+i*50;g.strokeStyle=i===this.cand?C.amber:C.dim;g.lineWidth=i===this.cand?4:1;g.strokeRect(900,y,320,40);
          text(g,`${RETRO.comps[this.cons.faulty].id} · ${fmtV(v,RETRO.comps[this.cons.faulty].u)}`,1060,y+27,{align:'center',size:16});});}
      else if(this.phase==='puzzle'||this.phase==='test'){const p=this.puz,s=this.cell(),ox=this.ox(s);
        for(let y=0;y<p.H;y++)for(let x=0;x<p.W;x++){const c=p.grid[y][x],cx=ox+x*s+s/2,cy=180+y*s+s/2;g.fillStyle=hc?'#000':'#123b2a';g.fillRect(ox+x*s+2,180+y*s+2,s-4,s-4);
          g.strokeStyle=this.phase==='test'?C.cyan:C.amber;g.lineWidth=hc?10:7;for(const d of tileOpen(c.type,c.rot)){g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+DIRV[d][0]*s/2,cy+DIRV[d][1]*s/2);g.stroke();}
          g.fillStyle=C.amber;g.fillRect(cx-5,cy-5,10,10);}
        g.strokeStyle=C.paper;g.lineWidth=4;g.strokeRect(ox+this.px*s,180+this.py*s,s,s);
        text(g,'⚡ ALIM',ox-12,180+p.inRow*s+s/2+6,{align:'right',size:16,color:C.amber});text(g,'ÉCRAN ▣',ox+p.W*s+12,180+p.outRow*s+s/2+6,{size:16,color:C.cyan});
        if(this.phase==='test'){g.fillStyle=C.cyan;g.fillRect(1060,560,160,100);text(g,RETRO.consoles[this.k],1140,618,{align:'center',size:13,weight:700,color:C.ink});}}
      else{text(g,this.reason,640,300,{align:'center',size:34,weight:700,color:this.restored===3?C.cyan:C.amber});text(g,`Score ${this.score()} · erreurs ${this.errors}`,640,350,{align:'center',size:20});}
    }
  }

  // =====================================================================
  // LO11 — Manga Lounge : « L’encre de minuit », récit original (3 chapitres, 24 cases), quiz de 5 questions.
  const A='A',K='K';
  const STORY=Object.freeze([
    {ch:1,title:'L’encre de minuit',panels:[
      {bg:'ville',cap:'Marseille, 2197. Cours Julien, 22 h 40.',sfx:'BZZZ'},
      {bg:'atelier',cast:[A],say:[[A,'Plus qu’une planche et le chapitre est fini !']]},
      {bg:'atelier',cast:[A,K],say:[[K,'Aïko, l’éditeur attend la planche à minuit.']]},
      {bg:'atelier',cast:[K],sfx:'CLONK !',cap:'Krayo bute contre l’étagère…'},
      {bg:'atelier',cast:[A],say:[[A,'Mon encre ! Le flacon est renversé !']]},
      {bg:'atelier',cast:[K],say:[[K,'Analyse : il reste 0,3 ml. Insuffisant.']]},
      {bg:'nuit',cast:[A,K],sfx:'TCHAK',cap:'Et soudain… panne de courant.'},
      {bg:'nuit',cast:[A,K],say:[[A,'On descend au marché de nuit de Noailles !'],[K,'J’allume mes yeux-lampes.']]}]},
    {ch:2,title:'Le vent des escaliers',panels:[
      {bg:'escalier',cast:[A,K],cap:'Les escaliers du Cours Julien, dans le noir.'},
      {bg:'escalier',cast:[A],sfx:'FWOOOSH',cap:'Le mistral se lève.'},
      {bg:'escalier',cast:[A],say:[[A,'Mes planches ! Elles s’envolent !']]},
      {bg:'toits',cast:['G'],sfx:'KRÂÂ !',cap:'Un gabian attrape la page 12.'},
      {bg:'toits',cast:[K,'G'],say:[[K,'Mode poursuite activé.']]},
      {bg:'toits',cast:[K,'G'],say:[[K,'Échange : une frite contre la page ?']],sfx:'KRÂ'},
      {bg:'marche',cast:[A],cap:'Marché de nuit de Noailles.',say:[[A,'Une encre de seiche, s’il vous plaît !']]},
      {bg:'marche',cast:[A,K],say:[[A,'Plus que quarante minutes…'],[K,'Raccourci : par le Vieux-Port.']]}]},
    {ch:3,title:'Minuit au Vieux-Port',panels:[
      {bg:'port',cast:[A,K],cap:'Sous l’ombrière du Vieux-Port.',say:[[A,'On dessine ici.']]},
      {bg:'port',cast:[K],say:[[K,'Je projette la lumière. Ne bouge pas.']]},
      {bg:'port',cast:[A],sfx:'SKRITCH',cap:'La plume court sur la page.'},
      {bg:'port',cast:[A],say:[[A,'Ma main tremble… la dernière case…']]},
      {bg:'port',cast:[A,K],say:[[K,'Puis-je essayer ? J’ai observé ton trait mille fois.']]},
      {bg:'port',cast:[K],sfx:'TIC… TIC…',cap:'Krayo dessine la dernière case.'},
      {bg:'port',cast:[A,K],sfx:'BIP !',cap:'23 h 59. Envoyé.'},
      {bg:'ville',cast:[A,K],say:[[A,'Le prochain chapitre, on le signe à deux.'],[K,'Aïko & Krayo.']]}]}]);
  const PANELS=Object.freeze(STORY.flatMap(c=>c.panels.map(p=>({...p,ch:c.ch}))));
  const QUIZ=Object.freeze([
    {q:'Comment s’appelle le robot-assistant ?',a:['Krayo','Pixel','Tarasque','Mistral']},
    {q:'À quelle heure l’éditeur attend-il la planche ?',a:['Minuit','22 h 40','6 h du matin','Midi']},
    {q:'Qui attrape la page 12 ?',a:['Un gabian','Le mistral','Un chat','L’éditeur']},
    {q:'Où Aïko achète-t-elle l’encre ?',a:['Au marché de Noailles','Au Frioul','À la Bonne Mère','Au Cours Julien']},
    {q:'Qui dessine la dernière case ?',a:['Krayo','Aïko','L’éditeur','Le gabian']}]);
  const MANGA=Object.freeze({perPage:4,readTime:2.5,readLimit:210,qTime:[25,20,15,12],choices:[3,3,4,4],pts:Object.freeze({page:50,answer:150})});
  const pageCount=()=>Math.ceil(PANELS.length/MANGA.perPage);
  // Ordre d’affichage des 4 cases d’une page : gauche→droite, ou droite→gauche (lecture japonaise).
  const panelSlots=rtl=>rtl?[[1,0],[0,0],[1,1],[0,1]]:[[0,0],[1,0],[0,1],[1,1]];
  function quizDeck(seed,d){const r=rng(seed+'|manga|quiz');return QUIZ.map(x=>{const opts=shuffle(x.a.slice(0,MANGA.choices[d]).map((s,i)=>({s,ok:i===0})),r);return {q:x.q,opts:opts.map(o=>o.s),answer:opts.findIndex(o=>o.ok)};});}
  class MangaGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.rtl=env.options?.sens==='rtl';this.page=0;this.pageT=0;this.read=new Array(pageCount()).fill(false);
      this.phase='read';this.t=0;this.quiz=quizDeck(env.seed,this.d);this.qi=0;this.choice=0;this.qT=0;this.answers=[];this.finished=false;this.reason='';this.msg='';}
    key(code,down,ev){const a=ARROW[code],known=a!=null||code==='Space'||code==='Enter';if(!down||ev?.repeat)return known;
      if(this.phase==='read'){const next=this.rtl?3:1,prev=this.rtl?1:3;if(a===next||code==='Space')this.turn(1);else if(a===prev)this.turn(-1);return known;}
      if(this.phase==='quiz'){if(a===0||a===2){const n=this.quiz[this.qi].opts.length;this.choice=(this.choice+(a===2?1:n-1))%n;}else if(code==='Space'||code==='Enter')this.answer(this.choice);return known;}
      return known;}
    pointer(type,x){if(type!=='down'||this.phase!=='read')return;const right=x>640;this.turn(right!==this.rtl?1:-1);}
    turn(s){if(s>0&&this.page===pageCount()-1){this.toQuiz();return;}this.page=clamp(this.page+s,0,pageCount()-1);this.pageT=0;}
    toQuiz(){this.phase='quiz';this.qi=0;this.qT=0;this.choice=0;}
    answer(i){const q=this.quiz[this.qi];this.answers.push(i===q.answer);this.qi++;this.qT=0;this.choice=0;if(this.qi>=this.quiz.length){this.finished=true;this.reason='Quiz terminé';}}
    update(dt){if(this.finished)return;
      if(this.phase==='read'){this.t+=dt;this.pageT+=dt;if(this.pageT>=MANGA.readTime)this.read[this.page]=true;if(this.t>=MANGA.readLimit){this.msg='Fermeture du salon de lecture : place au quiz';this.toQuiz();}}
      else{this.qT+=dt;if(this.qT>=MANGA.qTime[this.d])this.answer(-1);}}
    readAll(){return this.read.every(Boolean);}
    result(){const pages=this.read.filter(Boolean).length,good=this.answers.filter(Boolean).length,score=pages*MANGA.pts.page+good*MANGA.pts.answer;
      return {score,rank:rankOf(score,[[1050,'S'],[900,'A'],[600,'B'],[1,'C']]),completed:this.readAll()&&this.answers.length===QUIZ.length,
        detail:`${pages}/${pageCount()} pages lues (${this.rtl?'sens japonais':'sens occidental'}) · quiz ${good}/5`};}
    inspect(){return {kind:'manga-lounge',phase:this.phase,page:this.page,pages:pageCount(),read:this.read.slice(),rtl:this.rtl,qi:this.qi,choice:this.choice,
      answer:this.phase==='quiz'&&this.qi<this.quiz.length?this.quiz[this.qi].answer:null,answers:this.answers.slice(),finished:this.finished};}
    drawChar(g,who,x,y,s){if(who===A){g.fillStyle=C.paper;g.beginPath();g.arc(x,y-s*.9,s*.32,0,7);g.fill();g.fillStyle=C.ink;g.beginPath();g.arc(x,y-s*1.3,s*.14,0,7);g.fill();
        g.beginPath();g.arc(x-s*.1,y-s*.92,s*.04,0,7);g.arc(x+s*.1,y-s*.92,s*.04,0,7);g.fill();g.fillStyle=C.magenta;g.fillRect(x-s*.35,y-s*.6,s*.7,s*.14);g.fillStyle=C.paper;g.fillRect(x-s*.3,y-s*.46,s*.6,s*.46);}
      else if(who===K){g.fillStyle='#8a9aa0';g.fillRect(x-s*.32,y-s*1.2,s*.64,s*.5);g.fillStyle=C.cyan;g.fillRect(x-s*.2,y-s*1.02,s*.12,s*.12);g.fillRect(x+s*.08,y-s*1.02,s*.12,s*.12);
        g.strokeStyle='#8a9aa0';g.lineWidth=3;g.beginPath();g.moveTo(x,y-s*1.2);g.lineTo(x,y-s*1.42);g.stroke();g.fillStyle='#8a9aa0';g.fillRect(x-s*.26,y-s*.62,s*.52,s*.62);}
      else{g.fillStyle=C.paper;g.beginPath();g.ellipse(x,y-s*1.2,s*.35,s*.18,0,0,7);g.fill();g.fillStyle=C.amber;g.beginPath();g.moveTo(x+s*.33,y-s*1.25);g.lineTo(x+s*.55,y-s*1.2);g.lineTo(x+s*.33,y-s*1.15);g.fill();
        g.strokeStyle=C.paper;g.lineWidth=3;g.beginPath();g.moveTo(x-s*.1,y-s*1.25);g.lineTo(x-s*.4,y-s*1.55);g.stroke();}}
    drawPanel(g,x,y,w,h,p,n){const hc=HC(this.env),night=p.bg==='nuit'||p.bg==='port'||p.bg==='escalier';g.fillStyle=hc?'#000':night?'#1a2030':'#e9e3d4';g.fillRect(x,y,w,h);
      const line=hc||night?C.paper:C.ink;g.strokeStyle=line;g.lineWidth=2;
      if(p.bg==='ville'){for(let i=0;i<8;i++){const bh=40+((i*37)%70);g.strokeRect(x+i*w/8+4,y+h-bh,w/8-8,bh);}g.fillStyle=C.magenta;g.fillRect(x+w*.6,y+h*.3,w*.2,8);}
      else if(p.bg==='atelier'||p.bg==='nuit'){g.beginPath();g.moveTo(x,y+h*.75);g.lineTo(x+w,y+h*.75);g.stroke();g.strokeRect(x+w*.7,y+h*.15,w*.25,h*.3);}
      else if(p.bg==='escalier'){g.beginPath();for(let i=0;i<7;i++){g.lineTo(x+i*w/7,y+h-i*h/12);g.lineTo(x+(i+1)*w/7,y+h-i*h/12);}g.stroke();}
      else if(p.bg==='toits'){for(let i=0;i<5;i++){g.beginPath();g.moveTo(x+i*w/5,y+h*.8);g.lineTo(x+i*w/5+w/10,y+h*.65);g.lineTo(x+(i+1)*w/5,y+h*.8);g.stroke();}}
      else if(p.bg==='marche'){for(let i=0;i<3;i++){g.fillStyle=i%2?C.amber:C.cyan;g.fillRect(x+10+i*w/3,y+h*.2,w/3-20,14);}}
      else if(p.bg==='port'){g.strokeRect(x+w*.1,y+h*.12,w*.8,6);for(let i=0;i<4;i++){g.beginPath();g.moveTo(x+10,y+h*.82+i*8);g.lineTo(x+w-10,y+h*.82+i*8);g.stroke();}}
      const cast=p.cast||[];cast.forEach((c,i)=>this.drawChar(g,c,x+w*(cast.length===1?.5:i?.72:.28),y+h*.95,h*.42));
      if(p.cap){g.fillStyle=C.paper;g.fillRect(x+6,y+6,w-12,24);g.strokeStyle=C.ink;g.strokeRect(x+6,y+6,w-12,24);text(g,p.cap,x+12,y+23,{size:12,color:C.ink});}
      (p.say||[]).forEach(([who,s],i)=>{const lines=wrap(g,s,w*.5,13),bw=w*.54,bh=lines.length*16+12,bx=clamp(x+w*(cast.indexOf(who)>0?.44:.04),x+4,x+w-bw-4),by=y+(p.cap?36:8)+i*(bh+6);
        g.fillStyle='#fff';g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.ellipse(bx+bw/2,by+bh/2,bw/2,bh/2+4,0,0,7);g.fill();g.stroke();
        lines.forEach((l,j)=>text(g,l,bx+bw/2,by+18+j*16,{align:'center',size:13,color:C.ink}));});
      if(p.sfx)text(g,p.sfx,x+w*.95,y+h*.55,{align:'right',size:26,weight:700,color:C.magenta});
      g.strokeStyle=hc?C.paper:C.ink;g.lineWidth=hc?4:3;g.strokeRect(x,y,w,h);text(g,String(n+1),x+w-8,y+h-6,{align:'right',size:10,color:C.dim});}
    draw(g,W,H){bg(g,W,H,this.env,'#15120f');
      if(this.phase==='read'){const first=this.page*MANGA.perPage,ch=STORY[PANELS[first].ch-1];
        hud(g,W,H,this.env,'LO11 MANGA LOUNGE',`Page ${this.page+1}/${pageCount()} · lues ${this.read.filter(Boolean).length}`,
          this.rtl?'← page suivante · → page précédente (sens japonais) · Espace suivante':'→ page suivante · ← page précédente · Espace suivante',`Chapitre ${ch.ch} — ${ch.title}`);
        const slots=panelSlots(this.rtl);
        for(let i=0;i<MANGA.perPage;i++){const p=PANELS[first+i];if(!p)continue;const [sx,sy]=slots[i];this.drawPanel(g,250+sx*395,100+sy*290,385,280,p,first+i);}
        text(g,this.read[this.page]?'✓ page lue':'lecture…',640,H-36,{align:'center',size:13,color:this.read[this.page]?C.cyan:C.dim});
        text(g,`Salon ouvert encore ${Math.ceil(MANGA.readLimit-this.t)} s`,1240,H-36,{align:'right',size:12,color:C.dim});return;}
      hud(g,W,H,this.env,'LO11 MANGA LOUNGE · QUIZ',`Question ${Math.min(this.qi+1,5)}/5 · ${this.answers.filter(Boolean).length} bonne(s)`,'↑ ↓ choisir · Espace valider',this.msg);
      const q=this.quiz[this.qi];if(!q)return;text(g,q.q,640,200,{align:'center',size:24,weight:700,color:C.paper});
      q.opts.forEach((o,i)=>{const y=260+i*70;g.strokeStyle=i===this.choice?C.amber:C.dim;g.lineWidth=i===this.choice?4:2;g.strokeRect(390,y,500,54);text(g,(i===this.choice?'▶ ':'')+o,640,y+35,{align:'center',size:20});});
      bar(g,390,560,500,12,1-this.qT/MANGA.qTime[this.d],C.cyan,this.env);
    }
  }

  // =====================================================================
  // LO12 — Capsule Rest : respiration guidée 3 cycles × 4 phases ; Espace maintenu = inspiration/rétention.
  const REST=Object.freeze({phases:Object.freeze([{id:'inspire',label:'Inspire',hold:true,t:8},{id:'plein',label:'Retiens',hold:true,t:8},{id:'expire',label:'Expire',hold:false,t:12},{id:'vide',label:'Pause',hold:false,t:8}]),
    cycles:3,intro:6,outro:5,grace:[.9,.6,.4,.25],pass:[.55,.65,.75,.82]});
  const cycleLen=()=>REST.phases.reduce((s,p)=>s+p.t,0);
  function phaseAt(t){if(t<0)return null;let c=Math.floor(t/cycleLen());if(c>=REST.cycles)return null;let l=t-c*cycleLen();
    for(let i=0;i<REST.phases.length;i++){if(l<REST.phases[i].t)return {cycle:c,index:i,phase:REST.phases[i],local:l};l-=REST.phases[i].t;}return null;}
  const breathMatch=(expected,held,local,grace)=>local<grace||expected===held;
  function breathLevel(p){if(!p)return 0;const f=p.local/p.phase.t;return p.phase.id==='inspire'?f:p.phase.id==='plein'?1:p.phase.id==='expire'?1-f:0;}
  class CapsuleGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.t=-REST.intro;this.held=false;this.match=new Array(REST.cycles*REST.phases.length).fill(0);this.phase='intro';
      this.finished=false;this.reason='';this.sound=env.options?.ambiance!=='off';this.nodes=null;this.paused=false;}
    start(){const ac=this.env.audio;if(!ac||!this.sound)return;try{const gain=ac.createGain();gain.gain.value=0;gain.connect(ac.destination);
        const o1=ac.createOscillator(),o2=ac.createOscillator();o1.type='sine';o2.type='sine';o1.frequency.value=110;o2.frequency.value=164.8;o1.connect(gain);o2.connect(gain);o1.start();o2.start();this.nodes={gain,o1,o2};}catch{this.nodes=null;}}
    stop(){const n=this.nodes;this.nodes=null;if(!n)return;try{n.gain.gain.value=0;n.o1.stop();n.o2.stop();n.o1.disconnect();n.o2.disconnect();n.gain.disconnect();}catch{}}
    pause(){this.paused=true;if(this.nodes)this.nodes.gain.gain.value=0;}
    resume(){this.paused=false;}
    key(code,down){if(code==='Space'){this.held=!!down;return true;}return false;}
    pointer(type){if(type==='down')this.held=true;else if(type==='up')this.held=false;}
    update(dt){if(this.finished)return;this.t+=dt;const p=phaseAt(this.t);
      if(this.t<0)this.phase='intro';else if(p){this.phase='breath';const i=p.cycle*REST.phases.length+p.index;
        if(breathMatch(p.phase.hold,this.held,p.local,REST.grace[this.d]))this.match[i]+=dt/p.phase.t;}
      else{this.phase='outro';if(this.t>=REST.cycles*cycleLen()+REST.outro){this.finished=true;this.reason='Séance terminée';this.stop();}}
      if(this.nodes&&!this.paused){const lv=breathLevel(p),v=clamp(Number(this.env.settings?.volume??.6),0,1);
        this.nodes.gain.gain.value=v*.05*(.35+.65*lv);this.nodes.o1.frequency.value=110+18*lv;}}
    regularity(){return this.match.reduce((s,v)=>s+Math.min(1,v),0)/this.match.length;}
    result(){const reg=this.regularity(),score=Math.round(1000*reg);
      return {score,rank:rankOf(score,[[950,'S'],[850,'A'],[700,'B'],[1,'C']]),completed:this.finished&&reg>=REST.pass[this.d],
        detail:`Régularité ${Math.round(reg*100)} % (objectif ${Math.round(REST.pass[this.d]*100)} %) · tolérance de transition ${String(REST.grace[this.d]).replace(".",",")} s`};}
    inspect(){const p=phaseAt(this.t);return {kind:'capsule-rest',phase:this.phase,time:this.t,step:p?p.phase.id:null,expectHold:p?p.phase.hold:false,held:this.held,
      cycle:p?p.cycle:null,regularity:Math.round(this.regularity()*1000)/1000,audio:!!this.nodes,finished:this.finished};}
    draw(g,W,H){const hc=HC(this.env),p=phaseAt(this.t),lv=breathLevel(p);bg(g,W,H,this.env,'#0a1220');
      hud(g,W,H,this.env,'LO12 CAPSULE REST',`Régularité ${Math.round(this.regularity()*100)} % · objectif ${Math.round(REST.pass[this.d]*100)} %`,
        'Maintiens Espace pendant Inspire et Retiens · relâche pendant Expire et Pause',this.phase==='intro'?`La séance commence dans ${Math.ceil(-this.t)} s`:this.phase==='outro'?'Séance terminée. Prends ton temps.':`Cycle ${p.cycle+1}/3`);
      const R=90+170*lv;g.fillStyle=hc?'#000':'#12304a';g.beginPath();g.arc(640,380,R,0,7);g.fill();g.strokeStyle=p&&p.phase.hold?C.cyan:C.amber;g.lineWidth=hc?6:3;g.beginPath();g.arc(640,380,R,0,7);g.stroke();
      g.setLineDash([4,8]);g.strokeStyle=C.dim;g.beginPath();g.arc(640,380,260,0,7);g.stroke();g.beginPath();g.arc(640,380,90,0,7);g.stroke();g.setLineDash([]);
      if(p){text(g,p.phase.label.toUpperCase(),640,375,{align:'center',size:34,weight:700,color:p.phase.hold?C.cyan:C.amber});text(g,`${Math.ceil(p.phase.t-p.local)} s`,640,415,{align:'center',size:20});
        text(g,p.phase.hold?'■ Espace maintenu':'□ Espace relâché',640,660,{align:'center',size:16,color:p.phase.hold?C.cyan:C.amber});}
      g.strokeStyle=C.paper;g.lineWidth=2;g.fillStyle=this.held?C.cyan:'transparent';g.fillRect(1120,120,40,40);g.strokeRect(1120,120,40,40);text(g,this.held?'tenu':'libre',1140,182,{align:'center',size:13});
      this.match.forEach((m,i)=>{const x=340+i*50,f=Math.min(1,m);g.strokeStyle=C.dim;g.lineWidth=1;g.strokeRect(x,90+10,40,10);g.fillStyle=f>.8?C.cyan:C.amber;g.fillRect(x,100,40*f,10);});
    }
  }

  const mod=(id,Game,controls,options,bot)=>Object.freeze({id,kind:'arcade',controls,options:options||(()=>[]),create:env=>new Game(env),bot});

  // ---------------- bots (démo et tests) : uniquement des appels key/pointer ----------------
  const PURI_BOT=[[0,0],[7,0],[5,0],[2,5]];
  function purikuraBot(g,dt){const m=mem(g);if(!ready(m,dt,.08))return;
    if(g.phase==='avatar'){if(g.t<PURI.avatarTime-1)tap(g,'Space');}
    else if(g.phase==='pose'){if(g.sub==='cue'&&g.cueT>=.25)tap(g,ARROW_CODES[g.expected]);}
    else if(g.phase==='deco'){const [tx,ty]=PURI_BOT[g.items.length];if(navGrid(g,g.cx,g.cy,tx,ty))tap(g,'Space');}}
  function domeBot(g,dt){const m=mem(g);
    if(g.sub!=='play'){releaseAll(g,m);return;}
    if(g.name==='wing'){const r=g.rings.find(x=>x.hit===null);if(r)steer(g,m,r.x-g.px,r.y-g.py);else releaseAll(g,m);}
    else if(g.name==='dive'){const p=rayAt(g.st,g.ray);steer(g,m,p.x-g.px,p.y-g.py,20);}
    else{releaseAll(g,m);if(g.qsub==='cue'&&g.qT>=.3&&m.q!==g.q){m.q=g.q;tap(g,g.qte[g.q]);}}}
  function mechaBot(g,dt){const m=mem(g);
    if(g.phase==='paint'){const zone=g.model.zones[g.z];m.cd-=dt;
      if(g.color!==zone.color){releaseAll(g,m);if(m.cd<=0){m.cd=.08;tap(g,'ArrowDown');}return;}
      if(g.masks>0&&!g.masked[g.z]&&m.cd<=0){m.cd=.08;tap(g,'KeyK');return;}
      const x=Math.floor(g.bx),end=zone.b-MECHA.brush+1;
      if(m.zone!==g.z+'|'+g.m){m.zone=g.z+'|'+g.m;m.stage='go';}
      if(m.stage==='go'){hold(g,m,'Space',false);if(x<zone.a){hold(g,m,'ArrowRight',true);hold(g,m,'ArrowLeft',false);}else if(x>zone.a){hold(g,m,'ArrowLeft',true);hold(g,m,'ArrowRight',false);}
        else{hold(g,m,'ArrowLeft',false);hold(g,m,'ArrowRight',false);m.stage='paint';}}
      else{hold(g,m,'Space',true);hold(g,m,'ArrowRight',x<end);}
      return;}
    releaseAll(g,m);if(!ready(m,dt,.09))return;
    if(g.phase==='detach'){const slot=g.model.sprue.indexOf(g.cut.length);if(navGrid(g,g.cx,g.cy,slot%3,Math.floor(slot/3)))tap(g,'Space');}
    else if(g.phase==='assemble'){if(g.rot!==0){tap(g,'KeyF');return;}const [sx,sy]=MECHA.slots[g.hand];if(navGrid(g,g.ax,g.ay,sx,sy))tap(g,'Space');}}
  function retroBot(g,dt){const m=mem(g);if(!ready(m,dt,.1))return;
    if(g.phase==='diag'){if(g.probeT>0)return;const f=g.known.findIndex((v,i)=>v!=null&&isFaulty(v,RETRO.comps[i].v));
      const target=f>=0?f:g.known.findIndex(v=>v==null);if(g.sel!==target){tap(g,'ArrowRight');return;}tap(g,f>=0?'KeyF':'Space');}
    else if(g.phase==='replace'){const e=RETRO.comps[g.cons.faulty].v;if(Math.abs(g.cons.cands[g.cand]-e)<1e-9)tap(g,'Space');else tap(g,'ArrowDown');}
    else if(g.phase==='puzzle'){const c=g.puz.path.find(([x,y])=>!tileSolved(g.puz.grid[y][x]));if(!c)return;if(navGrid(g,g.px,g.py,c[0],c[1]))tap(g,'Space');}}
  function mangaBot(g,dt){const m=mem(g);if(!ready(m,dt,.2))return;
    if(g.phase==='read'){if(g.read[g.page])tap(g,g.rtl?'ArrowLeft':'ArrowRight');}
    else if(g.qT>=1){if(g.choice!==g.quiz[g.qi].answer)tap(g,'ArrowDown');else tap(g,'Space');}}
  function capsuleBot(g){const m=mem(g),p=phaseAt(g.t+1/30);hold(g,m,'Space',!!(p&&p.phase.hold));}

  const MODULES=Object.freeze({
    purikura:mod('purikura',PurikuraGame,['Avatar : ← → coiffure, ↑ ↓ couleur, Espace valider (aucune caméra)','Poses : la flèche demandée avant la fin du décompte, 4 séances × 4 poses','Décor : flèches placer, Espace poser, D cadre ; équilibre, sans chevauchement, visage dégagé'],null,purikuraBot),
    'dome-vr':mod('dome-vr',DomeGame,['Flèches : se diriger (wingsuit et plongée)','Toits : la touche affichée (flèche ou Espace) avant la fin de la barre','3 expériences, score cumulé ; victoire au seuil affiché'],null,domeBot),
    'studio-mecha':mod('studio-mecha',MechaGame,['Découpe : flèches + Espace, dans l’ordre de la notice','Assemblage : flèches case, D/F tourner, Espace clipser','Peinture : ← → pinceau, ↑ ↓ couleur, Espace maintenu, K masque ; 2 maquettes jugées'],null,mechaBot),
    'retro-repair':mod('retro-repair',RetroGame,['Diagnostic : ← → composant, Espace mesurer, F marquer le défectueux','Remplacement : ↑ ↓ + Espace ; pistes : flèches + Espace/D tourner les tuiles','3 consoles avant la fin du chrono ; chaque erreur coûte 10 s'],null,retroBot),
    'manga-lounge':mod('manga-lounge',MangaGame,['→ / ← tourner les pages (inversé en lecture japonaise), Espace page suivante','Lis les 6 pages des 3 chapitres','Quiz final : ↑ ↓ choisir, Espace valider (5 questions)'],
      ()=>[{id:'sens',label:'Sens de lecture',values:[{id:'ltr',label:'Gauche → droite'},{id:'rtl',label:'Japonais : droite → gauche'}]}],mangaBot),
    'capsule-rest':mod('capsule-rest',CapsuleGame,['Maintiens Espace pendant Inspire et Retiens','Relâche pendant Expire et Pause','3 cycles × 4 phases (≈ 2 min) ; score de régularité'],
      ()=>[{id:'ambiance',label:'Ambiance sonore',values:[{id:'on',label:'Douce (synthèse)'},{id:'off',label:'Silence'}]}],capsuleBot)
  });

  const API=Object.freeze({version:'0.79.0',MODULES,rng,hash,
    purikura:{PURI,POSE_POINTS,poseJudge,itemCells,compositionScore,PurikuraGame},
    dome:{DOME,ringPlan,ringHit,rayParams,rayAt,qtePlan,domeTotal,DomeGame},
    mecha:{MECHA,mechaModel,paintStroke,zoneStats,judgeModel,MechaGame},
    retro:{RETRO,isFaulty,fmtV,TILES,tileOpen,pipeConnected,pipePuzzle,tileSolved,retroConsole,RetroGame},
    manga:{STORY,PANELS,QUIZ,MANGA,pageCount,panelSlots,quizDeck,MangaGame},
    capsule:{REST,cycleLen,phaseAt,breathMatch,breathLevel,CapsuleGame}});
  root.__SOMA_ARCADE79_LEISURE__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
