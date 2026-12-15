/* SOMA v79 arcade — bornes non musicales jouables du Passage Hikari.
 * AR09 Neon Blocks (puzzle), AR05 Mistral Drift (course chrono contre IA), AR07 Circuit NULL (duel 2D),
 * PR01 Gabian Catch (pince à physique transparente), CA04 Mythes du Mistral (règles exactes de la bible lot 10),
 * MA07 Pétanque 2197 (simulation sportive, vent fictif de MA08).
 * Tout hasard est un PRNG déterministe affiché (graine) : aucun taux caché, aucun pari, aucun paiement.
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

  // =====================================================================
  // AR09 / A05 — Neon Blocks
  const PIECES=Object.freeze({
    I:{name:'Barre néon',color:C.cyan,cells:[[0,1],[1,1],[2,1],[3,1]],size:4},
    O:{name:'Carreau',color:C.amber,cells:[[1,0],[2,0],[1,1],[2,1]],size:4},
    T:{name:'Té',color:C.magenta,cells:[[1,0],[0,1],[1,1],[2,1]],size:3},
    S:{name:'Escalier',color:'#7bd88f',cells:[[1,0],[2,0],[0,1],[1,1]],size:3},
    Z:{name:'Contre-escalier',color:C.red,cells:[[0,0],[1,0],[1,1],[2,1]],size:3},
    J:{name:'Crochet',color:'#6f8cff',cells:[[0,0],[0,1],[1,1],[2,1]],size:3},
    L:{name:'Équerre',color:'#ffb35c',cells:[[2,0],[0,1],[1,1],[2,1]],size:3}
  });
  const BW=10,BH=20;
  function pieceCells(type,rot){
    const p=PIECES[type];let cells=p.cells.map(c=>c.slice());
    if(type==='O')return cells;
    for(let i=0;i<((rot%4)+4)%4;i++)cells=cells.map(([x,y])=>[p.size-1-y,x]);
    return cells;
  }
  function blocksBag(seed){const r=rng('blocks|'+seed);let bag=[];return ()=>{if(!bag.length){bag=Object.keys(PIECES);for(let i=bag.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}}return bag.shift();};}
  function collides(board,type,rot,x,y){
    for(const [cx,cy] of pieceCells(type,rot)){const bx=x+cx,by=y+cy;if(bx<0||bx>=BW||by>=BH)return true;if(by>=0&&board[by][bx])return true;}
    return false;
  }
  function lockPiece(board,type,rot,x,y){
    const b=board.map(r=>r.slice());let over=false;
    for(const [cx,cy] of pieceCells(type,rot)){const by=y+cy;if(by<0){over=true;continue;}b[by][x+cx]=type;}
    const kept=b.filter(r=>r.some(c=>!c));const lines=BH-kept.length;
    while(kept.length<BH)kept.unshift(new Array(BW).fill(null));
    return {board:kept,lines,over};
  }
  const LINE_POINTS=[0,100,300,500,800];
  function emptyBoard(){return Array.from({length:BH},()=>new Array(BW).fill(null));}
  const BLOCKS_RULES={gravity:[.8,.55,.32,.18],target:[4,8,12,16],time:120};

  class BlocksGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.seed=env.seed;this.next=blocksBag(env.seed);
      this.board=emptyBoard();this.queue=[this.next(),this.next(),this.next()];this.score=0;this.lines=0;this.time=0;this.fall=0;
      this.finished=false;this.reason='';this.spawn();this.pieces=0;}
    spawn(){this.type=this.queue.shift();this.queue.push(this.next());this.rot=0;this.x=3;this.y=-1;
      if(collides(this.board,this.type,this.rot,this.x,this.y)){this.finished=true;this.reason='Grille saturée';}}
    level(){return Math.floor(this.lines/10);}
    gravity(){return Math.max(.05,BLOCKS_RULES.gravity[this.d]*Math.pow(.85,this.level()));}
    move(dx){if(!collides(this.board,this.type,this.rot,this.x+dx,this.y)){this.x+=dx;return true;}return false;}
    rotate(dir){const r=this.rot+dir;for(const k of [0,-1,1,-2,2])if(!collides(this.board,this.type,r,this.x+k,this.y)){this.rot=((r%4)+4)%4;this.x+=k;return true;}return false;}
    drop(){if(!collides(this.board,this.type,this.rot,this.x,this.y+1)){this.y++;return true;}this.lock();return false;}
    hard(){let n=0;while(!collides(this.board,this.type,this.rot,this.x,this.y+1)){this.y++;n++;}this.score+=2*n;this.lock();}
    lock(){const r=lockPiece(this.board,this.type,this.rot,this.x,this.y);this.board=r.board;this.pieces++;
      if(r.lines){this.lines+=r.lines;this.score+=LINE_POINTS[r.lines]*(1+this.level());}
      if(r.over){this.finished=true;this.reason='Grille saturée';return;}
      if(this.lines>=BLOCKS_RULES.target[this.d]){this.finished=true;this.reason='Objectif atteint';return;}
      this.spawn();this.fall=0;}
    key(code,down,ev){
      if(!down)return ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyX','KeyZ','KeyA','KeyD','KeyW','KeyS'].includes(code);
      if(this.finished)return true;
      if(code==='ArrowLeft'||code==='KeyA')this.move(-1);
      else if(code==='ArrowRight'||code==='KeyD')this.move(1);
      else if((code==='ArrowUp'||code==='KeyX'||code==='KeyW')&&!ev?.repeat)this.rotate(1);
      else if(code==='KeyZ'&&!ev?.repeat)this.rotate(-1);
      else if(code==='ArrowDown'||code==='KeyS'){if(this.drop())this.score+=1;this.fall=0;}
      else if(code==='Space'&&!ev?.repeat)this.hard();
      else return false;
      return true;
    }
    pointer(type,x,y){if(type!=='down'||this.finished)return;if(y>600)return this.hard();if(x<540)this.move(-1);else if(x>740)this.move(1);else this.rotate(1);}
    update(dt){if(this.finished)return;this.time+=dt;if(this.time>=BLOCKS_RULES.time){this.finished=true;this.reason='Temps écoulé';return;}
      this.fall+=dt;while(this.fall>=this.gravity()&&!this.finished){this.fall-=this.gravity();this.drop();}}
    result(){const target=BLOCKS_RULES.target[this.d],completed=this.lines>=target;
      return {score:this.score,rank:rankOf(this.score,[[6000,'S'],[3500,'A'],[2000,'B'],[900,'C']]),completed,
        detail:`${this.lines} lignes / objectif ${target} · ${this.pieces} pièces · ${this.reason}`};}
    inspect(){return {kind:'blocks',board:this.board.map(r=>r.map(c=>c?1:0)),type:this.type,rot:this.rot,x:this.x,y:this.y,
      queue:this.queue.slice(),score:this.score,lines:this.lines,time:+this.time.toFixed(2),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env);const cs=30,ox=490,oy=60,hc=this.env.settings?.highContrast;
      g.fillStyle=hc?'#111':C.panel;g.fillRect(ox-4,oy-4,BW*cs+8,BH*cs+8);g.strokeStyle=C.cyan;g.lineWidth=2;g.strokeRect(ox-4,oy-4,BW*cs+8,BH*cs+8);
      const cell=(x,y,type,ghost)=>{if(y<0)return;const p=PIECES[type];g.fillStyle=ghost?'transparent':p.color;
        if(!ghost){g.fillRect(ox+x*cs+1,oy+y*cs+1,cs-2,cs-2);g.fillStyle=C.ink;g.globalAlpha=.35;
          // motif par pièce (forme en plus de la couleur)
          const k=Object.keys(PIECES).indexOf(type);g.fillRect(ox+x*cs+8+(k%3)*3,oy+y*cs+8+(k%2)*4,cs-16-(k%3)*6,4+(k%4)*2);g.globalAlpha=1;}
        else{g.strokeStyle=p.color;g.strokeRect(ox+x*cs+3,oy+y*cs+3,cs-6,cs-6);}};
      for(let y=0;y<BH;y++)for(let x=0;x<BW;x++)if(this.board[y][x])cell(x,y,this.board[y][x]);
      if(!this.finished){let gy=this.y;while(!collides(this.board,this.type,this.rot,this.x,gy+1))gy++;
        for(const [cx,cy] of pieceCells(this.type,this.rot))cell(this.x+cx,gy+cy,this.type,true);
        for(const [cx,cy] of pieceCells(this.type,this.rot))cell(this.x+cx,this.y+cy,this.type);}
      text(g,'SUIVANTES',830,90,{color:C.cyan,weight:700});
      this.queue.forEach((t,i)=>{for(const [cx,cy] of pieceCells(t,0)){g.fillStyle=PIECES[t].color;g.fillRect(840+cx*18,110+i*80+cy*18,16,16);}text(g,PIECES[t].name,920,130+i*80,{size:12,color:C.dim});});
      const target=BLOCKS_RULES.target[this.d];
      text(g,'SCORE',150,120,{color:C.cyan,weight:700});text(g,String(this.score),150,150,{size:28,weight:700});
      text(g,`LIGNES ${this.lines} / ${target}`,150,200,{color:C.amber,weight:700});
      text(g,`TEMPS ${Math.max(0,BLOCKS_RULES.time-this.time).toFixed(0)} s`,150,235);
      text(g,`Graine ${this.seed}`,150,270,{size:12,color:C.dim});
      text(g,'← → déplacer · ↑/X tourner · Z sens inverse',150,600,{size:13,color:C.dim});
      text(g,'↓ descendre · Espace poser',150,622,{size:13,color:C.dim});
    }
  }

  // =====================================================================
  // AR05 / A01 — Mistral Drift (vue de dessus, circuit de la Corniche fictive)
  const TRACK_POINTS=[[200,560],[180,380],[260,200],[470,130],[700,170],[820,300],[960,200],[1110,240],[1120,460],[980,600],[720,620],[520,520],[380,610]];
  function catmull(points,per=14){
    const out=[],n=points.length;
    for(let i=0;i<n;i++){const p0=points[(i-1+n)%n],p1=points[i],p2=points[(i+1)%n],p3=points[(i+2)%n];
      for(let k=0;k<per;k++){const t=k/per,t2=t*t,t3=t2*t;
        out.push([0,1].map(j=>.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3)));}}
    return out;
  }
  const TRACK=Object.freeze(catmull(TRACK_POINTS));
  const TRACK_WIDTH=78,LAPS=3;
  function nearestIndex(x,y,hint=-1){
    let best=0,bd=Infinity;const n=TRACK.length;
    const range=hint<0?[...Array(n).keys()]:Array.from({length:41},(_,k)=>(hint-12+k+n)%n);
    for(const i of range){const d=(TRACK[i][0]-x)**2+(TRACK[i][1]-y)**2;if(d<bd){bd=d;best=i;}}
    return {i:best,dist:Math.sqrt(bd)};
  }
  const CAR={accel:420,brake:600,max:430,drag:.55,turn:2.9,grip:7,driftGrip:2.2,offMax:170};
  function stepCar(c,input,dt){
    const fx=Math.cos(c.h),fy=Math.sin(c.h);
    let fwd=c.vx*fx+c.vy*fy,lat=-c.vx*fy+c.vy*fx;
    const near=nearestIndex(c.x,c.y,c.idx);c.idx=near.i;c.off=near.dist>TRACK_WIDTH/2;
    if(input.up)fwd+=CAR.accel*dt;
    if(input.down)fwd-=(fwd>0?CAR.brake:CAR.accel*.5)*dt;
    fwd-=fwd*CAR.drag*dt;
    const max=c.off?CAR.offMax:CAR.max*(c.maxFactor||1);
    if(fwd>max)fwd+=(max-fwd)*Math.min(1,4*dt);
    fwd=clamp(fwd,-140,CAR.max);
    const steer=(input.right?1:0)-(input.left?1:0);
    c.h+=steer*CAR.turn*dt*clamp(Math.abs(fwd)/220,0,1)*Math.sign(fwd||1);
    lat*=Math.exp(-(input.drift?CAR.driftGrip:CAR.grip)*dt);
    const nfx=Math.cos(c.h),nfy=Math.sin(c.h);
    c.vx=nfx*fwd-nfy*lat;c.vy=nfy*fwd+nfx*lat;c.x+=c.vx*dt;c.y+=c.vy*dt;
    c.x=clamp(c.x,20,1260);c.y=clamp(c.y,20,700);
    c.speed=Math.hypot(c.vx,c.vy);c.drifting=Math.abs(lat)>60;
    // progression : tours et points de contrôle (quarts du circuit)
    const n=TRACK.length,q=Math.floor(c.idx/(n/4));
    if(q===(c.cp+1)%4){c.cp=q;if(q===0){c.lap++;c.lapTimes.push(c.clock);}}
    c.progress=c.lap*n+(c.lap===0&&c.cp===0&&c.idx>n*.75?c.idx-n:c.idx);
    return c;
  }
  function newCar(id,lane,color,name){const p=TRACK[0],q=TRACK[2],h=Math.atan2(q[1]-p[1],q[0]-p[0]);
    const nx=-Math.sin(h),ny=Math.cos(h),back=lane>1?-34:0,side=(lane%2?1:-1)*16;
    return {id,name,color,x:p[0]+nx*side+Math.cos(h)*back,y:p[1]+ny*side+Math.sin(h)*back,h,vx:0,vy:0,idx:0,cp:0,lap:0,lapTimes:[],clock:0,progress:0,finished:null,speed:0,off:false};}
  function aiInput(c,diff,offset){
    const n=TRACK.length,look=(c.idx+7)%n,[tx,ty]=TRACK[look],[ax,ay]=TRACK[(c.idx+14)%n];
    const nx=-(ty-TRACK[(look+n-1)%n][1]),ny=(tx-TRACK[(look+n-1)%n][0]),nl=Math.hypot(nx,ny)||1;
    const gx=tx+nx/nl*offset,gy=ty+ny/nl*offset;
    let want=Math.atan2(gy-c.y,gx-c.x)-c.h;want=Math.atan2(Math.sin(want),Math.cos(want));
    const bend=Math.abs(Math.atan2(Math.sin(Math.atan2(ay-ty,ax-tx)-Math.atan2(ty-c.y,tx-c.x)),Math.cos(Math.atan2(ay-ty,ax-tx)-Math.atan2(ty-c.y,tx-c.x))));
    const target=CAR.max*[.66,.76,.86,.94][diff]*(1-.45*clamp(bend/1.2,0,1));
    return {up:c.speed<target,down:c.speed>target+60,left:want<-.05,right:want>.05};
  }
  class DriftGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);const r=rng('drift|'+env.seed);
      this.player=newCar('player',0,C.cyan,'Vous');
      this.ai=[newCar('ai1',1,C.magenta,'Calade'),newCar('ai2',2,C.amber,'Gabian'),newCar('ai3',3,'#7bd88f','Sirocco')];
      this.ai.forEach(a=>{a.offset=(r()-.5)*30;});
      this.cars=[this.player,...this.ai];this.time=0;this.input={};this.finished=false;this.limit=180;this.countdown=0;}
    key(code,down){
      const map={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'drift'};
      if(!map[code])return false;this.input[map[code]]=down;return true;
    }
    pointer(type,x,y){if(type==='up'){this.input={};return;}if(type==='down'||type==='move'){this.input.up=true;this.input.left=x<480;this.input.right=x>800;}}
    update(dt){
      if(this.finished)return;this.time+=dt;
      for(const c of this.cars){if(c.finished!=null)continue;c.clock=this.time;
        stepCar(c,c===this.player?this.input:aiInput(c,this.d,c.offset),dt);
        if(c.lap>=LAPS&&c.finished==null)c.finished=this.time;}
      // contacts entre voitures (cercles)
      for(let i=0;i<this.cars.length;i++)for(let j=i+1;j<this.cars.length;j++){const a=this.cars[i],b=this.cars[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
        if(d>0&&d<22){const push=(22-d)/2,ux=dx/d,uy=dy/d;a.x-=ux*push;a.y-=uy*push;b.x+=ux*push;b.y+=uy*push;a.vx*=.97;a.vy*=.97;b.vx*=.97;b.vy*=.97;}}
      if(this.player.finished!=null||this.time>=this.limit)this.finished=true;
    }
    standing(){return this.cars.slice().sort((a,b)=>(a.finished??1e9)-(b.finished??1e9)||b.progress-a.progress);}
    position(){return this.standing().indexOf(this.player)+1;}
    result(){const done=this.player.finished!=null,pos=this.position(),t=done?this.player.finished:this.time;
      const score=done?Math.round(Math.max(0,180000-t*1000)+(4-pos)*20000):Math.round(this.player.lap*8000+this.player.cp*1500);
      return {score,rank:rankOf(score,[[170000,'S'],[150000,'A'],[130000,'B'],[100000,'C']]),completed:done,
        detail:done?`Arrivée ${pos}ᵉ sur 4 · ${t.toFixed(2)} s · tours ${this.player.lapTimes.map((x,i)=>(x-(this.player.lapTimes[i-1]||0)).toFixed(1)).join(' / ')}`:`Course non terminée · tour ${this.player.lap+1}`};}
    inspect(){const p=this.player,n=TRACK.length;return {kind:'drift',car:{x:p.x,y:p.y,h:p.h,speed:p.speed,lap:p.lap,cp:p.cp,idx:p.idx,off:p.off},
      aim:TRACK[(p.idx+6)%n],aimFar:TRACK[(p.idx+12)%n],position:this.position(),time:this.time,finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0a1410');
      g.lineJoin='round';g.lineCap='round';
      const path=()=>{g.beginPath();TRACK.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();};
      g.strokeStyle='#26333a';g.lineWidth=TRACK_WIDTH+14;path();g.stroke();
      g.strokeStyle='#1a2428';g.lineWidth=TRACK_WIDTH;path();g.stroke();
      g.setLineDash([14,16]);g.strokeStyle=C.dim;g.lineWidth=2;path();g.stroke();g.setLineDash([]);
      // ligne de départ et points de contrôle
      for(let q=0;q<4;q++){const i=Math.floor(q*TRACK.length/4),[x,y]=TRACK[i],[x2,y2]=TRACK[(i+1)%TRACK.length],h=Math.atan2(y2-y,x2-x);
        g.strokeStyle=q===0?C.paper:C.amber+'88';g.lineWidth=q===0?6:3;g.beginPath();g.moveTo(x-Math.sin(h)*TRACK_WIDTH/2,y+Math.cos(h)*TRACK_WIDTH/2);g.lineTo(x+Math.sin(h)*TRACK_WIDTH/2,y-Math.cos(h)*TRACK_WIDTH/2);g.stroke();}
      for(const c of this.cars){g.save();g.translate(c.x,c.y);g.rotate(c.h);g.fillStyle=c.color;g.fillRect(-13,-7,26,14);g.fillStyle=C.ink;g.fillRect(2,-5,7,10);
        if(c===this.player){g.strokeStyle=C.paper;g.lineWidth=2;g.strokeRect(-15,-9,30,18);}
        g.restore();if(c.drifting&&!this.env.settings?.reduceMotion){g.fillStyle='#ffffff22';g.beginPath();g.arc(c.x-Math.cos(c.h)*16,c.y-Math.sin(c.h)*16,6,0,7);g.fill();}}
      const p=this.player;
      text(g,`TOUR ${Math.min(LAPS,p.lap+1)}/${LAPS}`,40,50,{size:22,weight:700,color:C.cyan});
      text(g,`POSITION ${this.position()}/4`,40,80,{size:18,color:C.amber,weight:700});
      text(g,`${this.time.toFixed(2)} s`,40,108,{size:18});
      text(g,`${Math.round(p.speed*.5)} km/h${p.off?' · hors piste':''}${p.drifting?' · glisse':''}`,40,134,{size:14,color:C.dim});
      text(g,'↑ accélérer · ↓ freiner · ← → braquer · Espace glisse',640,705,{size:13,color:C.dim,align:'center'});
      this.standing().forEach((c,i)=>text(g,`${i+1}. ${c.name}`,1130,50+i*20,{size:13,color:c===p?C.cyan:C.paper}));
    }
  }

  // =====================================================================
  // AR07 / A02 — Circuit NULL (duel 2D contre IA locale)
  const MOVES=Object.freeze({light:{startup:.08,active:.08,recover:.16,dmg:6,range:92,push:120,stun:.22},
    heavy:{startup:.22,active:.1,recover:.34,dmg:14,range:112,push:300,stun:.4}});
  const GROUND=600,STAGE=[80,1200],ROUND_TIME=45,MAX_ROUNDS=3;
  function fighter(x,facing,name,color){return {x,y:GROUND,vx:0,vy:0,facing,hp:100,name,color,act:null,t:0,stun:0,guard:false,hitDone:false};}
  function stepFighter(f,input,dt,other){
    if(f.stun>0){f.stun-=dt;f.act=null;f.guard=false;}
    else if(f.act){f.t+=dt;const m=MOVES[f.act];if(f.t>m.startup+m.active+m.recover){f.act=null;}}
    else{
      f.guard=!!input.guard&&f.y>=GROUND;
      if(input.attack&&!f.guard){f.act=input.attack;f.t=0;f.hitDone=false;}
      else if(!f.guard){const dir=(input.right?1:0)-(input.left?1:0);f.vx=dir*260;if(input.jump&&f.y>=GROUND)f.vy=-620;}
      else f.vx=0;
    }
    if(f.act&&f.y>=GROUND)f.vx*=.8;
    f.vy+=1600*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.y>=GROUND){f.y=GROUND;f.vy=0;}
    f.x=clamp(f.x,STAGE[0],STAGE[1]);f.facing=other.x>f.x?1:-1;
    if(Math.abs(other.x-f.x)<50&&Math.abs(other.y-f.y)<80){const s=Math.sign(f.x-other.x)||-f.facing;f.x=clamp(f.x+s*2,STAGE[0],STAGE[1]);}
  }
  function resolveHit(a,b){
    if(!a.act||a.hitDone)return 0;const m=MOVES[a.act];
    if(a.t<m.startup||a.t>m.startup+m.active)return 0;
    const dx=(b.x-a.x)*a.facing;if(dx<0||dx>m.range||Math.abs(b.y-a.y)>110)return 0;
    a.hitDone=true;const blocked=b.guard&&b.facing===-a.facing;
    const dmg=blocked?Math.ceil(m.dmg*.15):m.dmg;b.hp=Math.max(0,b.hp-dmg);
    b.stun=blocked?m.stun*.4:m.stun;b.act=null;b.vx=a.facing*(blocked?m.push*.4:m.push);
    return dmg;
  }
  function roundOutcome(p,a,timeUp){
    if(p.hp<=0&&a.hp<=0)return 'draw';if(a.hp<=0)return 'player';if(p.hp<=0)return 'ai';
    if(timeUp)return p.hp>a.hp?'player':a.hp>p.hp?'ai':'draw';return null;
  }
  function matchOutcome(wins,rounds){
    const need=2;if(wins.player>=need)return 'player';if(wins.ai>=need)return 'ai';
    if(rounds>=MAX_ROUNDS)return wins.player>wins.ai?'player':wins.ai>wins.player?'ai':'draw';return null;
  }
  class DuelGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.r=rng('duel|'+env.seed);this.input={};this.wins={player:0,ai:0};
      this.round=0;this.dealt=0;this.finished=false;this.log=[];this.newRound();}
    newRound(){this.round++;this.p=fighter(360,1,'Lame Cyan',C.cyan);this.a=fighter(920,-1,'Écho Magenta',C.magenta);this.clock=ROUND_TIME;
      this.aiT=0;this.aiIn={};this.banner={text:'MANCHE '+this.round,t:1.2};this.between=0;}
    key(code,down){
      const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',ArrowUp:'jump',KeyW:'jump',ArrowDown:'guard',KeyS:'guard'};
      if(map[code]){this.input[map[code]]=down;return true;}
      if(code==='KeyF'||code==='Space'){if(down)this.input.attack='light';return true;}
      if(code==='KeyD'||code==='KeyK'){if(down)this.input.attack='heavy';return true;}
      return false;
    }
    pointer(type,x){if(type==='down'){if(Math.abs(x-this.p.x)<140)this.input.attack='light';else{this.input.left=x<this.p.x;this.input.right=x>this.p.x;}}if(type==='up'){this.input.left=this.input.right=false;}}
    think(dt){
      const D=[{react:.5,guard:.15,heavy:.2,aggr:.45},{react:.34,guard:.35,heavy:.3,aggr:.6},{react:.22,guard:.55,heavy:.35,aggr:.75},{react:.14,guard:.75,heavy:.4,aggr:.85}][this.d];
      this.aiT-=dt;if(this.aiT>0)return this.aiIn;this.aiT=D.react;
      const a=this.a,p=this.p,dist=Math.abs(p.x-a.x),r=this.r(),toward=p.x>a.x?'right':'left',away=toward==='right'?'left':'right';
      const inp={};
      if(p.act&&dist<130&&r<D.guard)inp.guard=true;
      else if(dist<MOVES.light.range-6&&r<D.aggr)inp.attack=this.r()<D.heavy?'heavy':'light';
      else if(dist<MOVES.heavy.range&&r<D.aggr*.6)inp.attack='heavy';
      else if(dist>MOVES.light.range-10)inp[toward]=true;
      else if(r>.85)inp[away]=true;
      if(this.r()<.04)inp.jump=true;
      this.aiIn=inp;return inp;
    }
    update(dt){
      if(this.finished)return;
      if(this.banner){this.banner.t-=dt;if(this.banner.t<=0)this.banner=null;else return;}
      if(this.between>0){this.between-=dt;if(this.between<=0){const m=matchOutcome(this.wins,this.round);if(m){this.finished=true;this.outcome=m;}else this.newRound();}return;}
      this.clock-=dt;
      stepFighter(this.p,this.input,dt,this.a);this.input.attack=null;this.input.jump=false;
      const ai=this.think(dt);stepFighter(this.a,ai,dt,this.p);ai.attack=null;ai.jump=false;
      this.dealt+=resolveHit(this.p,this.a);resolveHit(this.a,this.p);
      const o=roundOutcome(this.p,this.a,this.clock<=0);
      if(o){if(o!=='draw')this.wins[o]++;this.log.push(o);this.between=1.6;this.banner={text:o==='player'?'MANCHE GAGNÉE':o==='ai'?'MANCHE PERDUE':'MANCHE NULLE',t:1.4};}
    }
    result(){const o=this.outcome||'abandon',score=this.dealt*100+this.wins.player*5000+(o==='player'?10000:o==='draw'?5000:0);
      return {score,rank:rankOf(score,[[30000,'S'],[24000,'A'],[16000,'B'],[8000,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · manches ${this.wins.player}–${this.wins.ai} (${this.log.map(x=>x==='player'?'V':x==='ai'?'D':'N').join(' ')}) · ${this.dealt} dégâts infligés`};}
    inspect(){return {kind:'duel',player:{x:this.p.x,hp:this.p.hp,act:this.p.act,stun:this.p.stun},ai:{x:this.a.x,hp:this.a.hp,act:this.a.act},
      round:this.round,wins:{...this.wins},clock:this.clock,finished:this.finished,banner:!!this.banner||this.between>0};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0b0a16');
      g.fillStyle='#141a2a';g.fillRect(0,GROUND+40,W,H-GROUND-40);g.strokeStyle=C.cyan+'66';g.beginPath();g.moveTo(0,GROUND+40);g.lineTo(W,GROUND+40);g.stroke();
      if(!this.env.settings?.reduceMotion){g.globalAlpha=.12;for(let i=0;i<9;i++){g.fillStyle=i%2?C.magenta:C.cyan;g.fillRect(100+i*130,180+((i*53)%120),60,GROUND-180-((i*53)%120)+40);}g.globalAlpha=1;}
      const fig=(f)=>{const x=f.x,y=f.y;g.save();g.translate(x,y);g.scale(f.facing,1);
        g.fillStyle=f.color;g.fillRect(-18,-110,36,70);g.beginPath();g.arc(0,-128,16,0,7);g.fill();
        g.fillRect(-16,-40,12,40);g.fillRect(4,-40,12,40);
        if(f.act){const m=MOVES[f.act],on=f.t>=m.startup&&f.t<=m.startup+m.active;g.fillStyle=on?C.amber:f.color;
          const reach=on?m.range-20:30;g.fillRect(14,-98,reach,f.act==='heavy'?16:10);
          if(on&&f.act==='heavy'){g.beginPath();g.moveTo(14+reach,-106);g.lineTo(30+reach,-90);g.lineTo(14+reach,-74);g.fill();}}
        if(f.guard){g.strokeStyle=C.paper;g.lineWidth=4;g.strokeRect(18,-120,10,80);}
        g.restore();};
      fig(this.p);fig(this.a);
      const bar=(x,f,flip)=>{g.fillStyle=C.dim;g.fillRect(x,40,440,22);g.fillStyle=f.color;const w=440*f.hp/100;g.fillRect(flip?x+440-w:x,40,w,22);
        text(g,f.name,flip?x+440:x,84,{align:flip?'right':'left',weight:700,color:f.color});};
      bar(60,this.p,false);bar(780,this.a,true);
      text(g,String(Math.max(0,Math.ceil(this.clock))),640,62,{size:32,align:'center',weight:700,color:C.amber});
      text(g,`${'◆'.repeat(this.wins.player)}${'◇'.repeat(2-this.wins.player)}   ${'◆'.repeat(this.wins.ai)}${'◇'.repeat(2-this.wins.ai)}`,640,92,{align:'center',color:C.paper});
      if(this.banner)text(g,this.banner.text,640,300,{size:48,align:'center',weight:700,color:C.amber});
      text(g,'← → bouger · ↑ sauter · ↓ garder · F/Espace coup rapide · D coup lourd',640,705,{size:13,color:C.dim,align:'center'});
    }
  }

  // =====================================================================
  // PR01 — Gabian Catch : pince à deux branches, physique déterministe affichée.
  const PRIZES=Object.freeze({
    gabian:{name:'Gabian en peluche',weight:.45,w:84,h:62,color:'#e9e4d8'},
    tram:{name:'Tram miniature',weight:.55,w:112,h:52,color:C.cyan},
    santon:{name:'Santon mecha',weight:.6,w:60,h:86,color:C.amber},
    robot:{name:'Robot portuaire',weight:.7,w:96,h:92,color:C.magenta}
  });
  const CLAW={grip:.62,speed:220,drop:260,floor:600,top:150,chute:[150,300],pit:[330,1110],moveTime:12,tries:5};
  function clawLayout(seed){
    const r=rng('claw|'+seed),types=['gabian','tram','santon','robot','gabian','santon','tram'];
    for(let i=types.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[types[i],types[j]]=[types[j],types[i]];}
    let x=CLAW.pit[0]+20;return types.map((t,i)=>{const p=PRIZES[t],gap=10+Math.floor(r()*14);const cx=x+p.w/2;x+=p.w+gap;
      return {id:'p'+i,type:t,cx,w:p.w,h:p.h,weight:p.weight,y:CLAW.floor,won:false};}).filter(p=>p.cx+p.w/2<=CLAW.pit[1]);
  }
  // Résolution transparente d'une descente : renvoie ce qui arrive, sans aucun tirage.
  function clawResolve(prizes,x){
    const span=34,under=prizes.filter(p=>!p.won&&Math.abs(p.cx-x)<p.w/2+span*.4);
    if(!under.length)return {kind:'empty'};
    under.sort((a,b)=>Math.abs(a.cx-x)-Math.abs(b.cx-x));const p=under[0];
    const offset=clamp(Math.abs(p.cx-x)/(p.w/2),0,1.4),hold=CLAW.grip*(1-offset);
    if(offset<1&&p.weight<=hold)return {kind:'hold',prize:p.id,offset,hold};
    const push=offset<1.4?Math.round((p.cx>x?1:-1)*(18+30*(1-Math.min(1,offset)))):0;
    return {kind:'slip',prize:p.id,offset,hold,push};
  }
  class ClawGame{
    constructor(env){this.env=env;this.training=!!env.training;this.layout=clawLayout(env.seed);this.x=(CLAW.pit[0]+CLAW.pit[1])/2;this.y=CLAW.top;
      this.phase='move';this.timer=CLAW.moveTime;this.tries=this.training?Infinity:CLAW.tries;this.used=0;this.won=[];this.score=0;this.input={};this.finished=false;this.carry=null;this.msg='';this.history=[];}
    key(code,down,ev){
      const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
      if(map[code]){this.input[map[code]]=down;return true;}
      if((code==='Space'||code==='Enter'||code==='ArrowDown'||code==='KeyS')&&down&&!ev?.repeat){if(this.phase==='move')this.startDrop();return true;}
      return false;
    }
    pointer(type,x){if(this.phase!=='move')return;if(type==='down'||type==='move'){this.target=clamp(x,CLAW.pit[0],CLAW.pit[1]);}if(type==='up'&&this.target!=null){this.drag=true;}}
    startDrop(){this.phase='drop';this.res=clawResolve(this.layout,this.x);const p=this.layout.find(q=>q.id===this.res.prize);
      this.stopY=p?CLAW.floor-p.h-8:CLAW.floor-20;}
    update(dt){
      if(this.finished)return;
      if(this.phase==='move'){
        const dir=(this.input.right?1:0)-(this.input.left?1:0);
        if(this.target!=null&&!dir){const d=this.target-this.x;this.x+=clamp(d,-CLAW.speed*dt,CLAW.speed*dt);if(Math.abs(d)<1&&this.drag){this.drag=false;this.target=null;this.startDrop();}}
        this.x=clamp(this.x+dir*CLAW.speed*dt,CLAW.pit[0],CLAW.pit[1]);this.timer-=dt;if(this.timer<=0)this.startDrop();
      }else if(this.phase==='drop'){this.y+=CLAW.drop*dt;if(this.y>=this.stopY){this.y=this.stopY;this.phase='grab';this.t=.45;}}
      else if(this.phase==='grab'){this.t-=dt;if(this.t<=0){this.phase='lift';const r=this.res;
          if(r.kind==='hold')this.carry=this.layout.find(p=>p.id===r.prize);
          this.msg=r.kind==='hold'?`Prise : force ${(r.hold*100).toFixed(0)} % ≥ poids ${(this.carry.weight*100).toFixed(0)} %`:
            r.kind==='slip'?`Glisse : force ${(Math.max(0,r.hold)*100).toFixed(0)} % < poids · décalage ${(r.offset*100).toFixed(0)} %`:'Pince vide';}}
      else if(this.phase==='lift'){this.y-=CLAW.drop*dt;
        if(this.res.kind==='slip'&&!this.slipped&&this.y<CLAW.floor-150){this.slipped=true;const p=this.layout.find(q=>q.id===this.res.prize);p.cx+=this.res.push;
          if(p.cx-p.w/2<CLAW.pit[0]-10){p.won=true;this.win(p,'poussé dans la trappe');}else p.cx=Math.min(CLAW.pit[1]-p.w/2,p.cx);}
        if(this.y<=CLAW.top){this.y=CLAW.top;this.phase=this.carry?'carry':'reset';this.t=.4;}}
      else if(this.phase==='carry'){const tx=(CLAW.chute[0]+CLAW.chute[1])/2;this.x+=clamp(tx-this.x,-CLAW.speed*dt,CLAW.speed*dt);
        if(Math.abs(tx-this.x)<1){this.carry.won=true;this.win(this.carry,'déposé dans la trappe');this.carry=null;this.phase='reset';this.t=.6;}}
      else if(this.phase==='reset'){this.t-=dt;if(this.t<=0){this.used++;this.slipped=false;this.history.push(this.res.kind);
        if(this.used>=this.tries||this.layout.every(p=>p.won)){this.finished=true;return;}
        this.phase='move';this.timer=CLAW.moveTime;this.y=CLAW.top;}}
    }
    win(p,how){this.won.push(p.type);this.score+=1000+Math.round(100*(1-Math.min(1,this.res.offset||0)));this.msg=`${PRIZES[p.type].name} ${how} !`;}
    result(){const prizes=[...new Set(this.won)];
      return {score:this.score,rank:rankOf(this.score,[[3000,'S'],[2000,'A'],[1000,'B'],[1,'C']]),completed:this.won.length>0&&!this.training,
        prizes:this.training?[]:prizes,detail:`${this.won.length} lot(s) en ${this.used} essai(s) · force de prise constante ${CLAW.grip*100} %${this.training?' · entraînement (aucun lot conservé)':''}`};}
    inspect(){return {kind:'claw',x:this.x,phase:this.phase,timer:this.timer,used:this.used,tries:this.tries===Infinity?null:this.tries,
      grip:CLAW.grip,prizes:this.layout.map(p=>({id:p.id,type:p.type,cx:p.cx,w:p.w,weight:p.weight,won:p.won})),won:this.won.slice(),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0d0b18');
      g.fillStyle='#16233a';g.fillRect(120,120,1020,520);g.strokeStyle=C.magenta;g.lineWidth=3;g.strokeRect(120,120,1020,520);
      g.fillStyle=C.ink;g.fillRect(CLAW.chute[0],CLAW.floor-6,CLAW.chute[1]-CLAW.chute[0],46);g.strokeStyle=C.amber;g.strokeRect(CLAW.chute[0],CLAW.floor-6,CLAW.chute[1]-CLAW.chute[0],46);
      text(g,'TRAPPE',(CLAW.chute[0]+CLAW.chute[1])/2,CLAW.floor+26,{align:'center',color:C.amber,weight:700});
      g.fillStyle='#22304a';g.fillRect(CLAW.pit[0]-10,CLAW.floor,CLAW.pit[1]-CLAW.pit[0]+20,40);
      for(const p of this.layout){if(p.won||p===this.carry)continue;this.drawPrize(g,p,p.cx,CLAW.floor);}
      // pince
      g.strokeStyle=C.paper;g.lineWidth=3;g.beginPath();g.moveTo(this.x,120);g.lineTo(this.x,this.y);g.stroke();
      const open=this.phase==='move'||this.phase==='drop'?1:0;g.fillStyle=C.cyan;g.fillRect(this.x-18,this.y-12,36,14);
      g.beginPath();g.moveTo(this.x-14,this.y);g.lineTo(this.x-26-open*10,this.y+30);g.lineTo(this.x-16,this.y+36);g.stroke();
      g.beginPath();g.moveTo(this.x+14,this.y);g.lineTo(this.x+26+open*10,this.y+30);g.lineTo(this.x+16,this.y+36);g.stroke();
      if(this.carry)this.drawPrize(g,this.carry,this.x,this.y+this.carry.h+30);
      if(this.phase==='move'){g.setLineDash([6,8]);g.strokeStyle=C.cyan+'88';g.beginPath();g.moveTo(this.x,this.y+40);g.lineTo(this.x,CLAW.floor);g.stroke();g.setLineDash([]);}
      text(g,`Force de prise : ${CLAW.grip*100} % (constante)  ·  tient si poids ≤ force × (1 − décalage)`,640,96,{align:'center',size:14,color:C.cyan});
      text(g,this.training?'ENTRAÎNEMENT GRATUIT · essais illimités':`JETONS DE DÉMO GRATUITS : ${Math.max(0,this.tries-this.used)} / ${CLAW.tries}`,140,680,{color:C.amber,weight:700});
      if(this.phase==='move')text(g,`${Math.max(0,this.timer).toFixed(1)} s`,1120,680,{align:'right',size:18});
      text(g,this.msg,640,690,{align:'center',size:15});
      text(g,`Lots gagnés : ${this.won.map(t=>PRIZES[t].name).join(', ')||'aucun'}`,140,40,{size:14});
      text(g,'← → déplacer · Espace descendre · souris : cliquer au-dessus du lot',1140,40,{align:'right',size:13,color:C.dim});
    }
    drawPrize(g,p,cx,bottom){const P=PRIZES[p.type];g.fillStyle=P.color;
      if(p.type==='gabian'){g.beginPath();g.ellipse(cx,bottom-p.h/2,p.w/2,p.h/2,0,0,7);g.fill();g.fillStyle=C.amber;g.beginPath();g.moveTo(cx+p.w/2-6,bottom-p.h/2-6);g.lineTo(cx+p.w/2+14,bottom-p.h/2);g.lineTo(cx+p.w/2-6,bottom-p.h/2+4);g.fill();}
      else if(p.type==='tram'){g.fillRect(cx-p.w/2,bottom-p.h,p.w,p.h);g.fillStyle=C.ink;for(let i=0;i<4;i++)g.fillRect(cx-p.w/2+8+i*26,bottom-p.h+10,18,16);}
      else if(p.type==='santon'){g.beginPath();g.moveTo(cx-p.w/2,bottom);g.lineTo(cx,bottom-p.h+18);g.lineTo(cx+p.w/2,bottom);g.fill();g.beginPath();g.arc(cx,bottom-p.h+16,16,0,7);g.fill();}
      else{g.fillRect(cx-p.w/2,bottom-p.h+20,p.w,p.h-20);g.fillRect(cx-20,bottom-p.h,40,24);g.fillStyle=C.ink;g.fillRect(cx-12,bottom-p.h+6,8,8);g.fillRect(cx+4,bottom-p.h+6,8,8);}
      text(g,(p.weight*100).toFixed(0)+' %',cx,bottom+18,{align:'center',size:12,color:C.paper});}
  }

  // =====================================================================
  // CA04 — Mythes du Mistral : deck 20, main 4, énergie 1→5, intégrité 15, 20 tours max, IA locale, égalité possible.
  const CARD_RULES=Object.freeze({deck:20,hand:4,energyMax:5,integrity:15,maxTurns:20,lanes:3});
  const CARDS=Object.freeze({
    'gabian-sentinelle':{name:'Gabian Sentinelle',kind:'unit',cost:1,atk:1,hp:2,text:'Veille sur le port.'},
    'cigale-neon':{name:'Cigale Néon',kind:'unit',cost:1,atk:2,hp:1,text:'Chante plus fort que les sirènes.'},
    'santon-gardien':{name:'Santon Gardien',kind:'unit',cost:2,atk:1,hp:4,text:'Immobile, inébranlable.'},
    'esprit-mistral':{name:'Esprit du Mistral',kind:'unit',cost:3,atk:3,hp:2,rush:true,text:'Rafale : attaque dès son arrivée.'},
    'sirene-darse':{name:'Sirène de la Darse',kind:'unit',cost:3,atk:2,hp:3,onPlay:{heal:2},text:'Arrivée : rend 2 intégrité.'},
    'golem-calcaire':{name:'Golem de Calcaire',kind:'unit',cost:4,atk:2,hp:6,text:'Taillé dans les calanques.'},
    'tarasque-ecume':{name:'Tarasque d’Écume',kind:'unit',cost:5,atk:5,hp:5,text:'Monstre des légendes du Rhône.'},
    'bourrasque':{name:'Bourrasque',kind:'spell',cost:2,target:'enemy',effect:{damage:3},text:'3 dégâts à une unité adverse.'},
    'brume-calanques':{name:'Brume des Calanques',kind:'spell',cost:1,target:'ally',effect:{buffHp:2},text:'+2 PV à une unité alliée.'},
    'phare-planier':{name:'Phare de Planier',kind:'spell',cost:3,target:'none',effect:{draw:2},text:'Piochez 2 cartes (main max 4).'},
    'galoubet-ancien':{name:'Galoubet Ancien',kind:'spell',cost:2,target:'none',effect:{heal:3},text:'Rend 3 intégrité.'},
    'embruns':{name:'Embruns',kind:'spell',cost:4,target:'none',effect:{sweep:2},text:'2 dégâts à chaque unité adverse.'}
  });
  const DECKS=Object.freeze({
    mistral:{name:'Deck Mistral (vent)',list:{'gabian-sentinelle':3,'cigale-neon':3,'esprit-mistral':3,'sirene-darse':2,'tarasque-ecume':1,'bourrasque':3,'phare-planier':2,'embruns':1,'galoubet-ancien':2}},
    calanques:{name:'Deck Calanques (pierre)',list:{'gabian-sentinelle':3,'santon-gardien':3,'golem-calcaire':2,'sirene-darse':2,'tarasque-ecume':1,'cigale-neon':2,'brume-calanques':3,'galoubet-ancien':2,'bourrasque':2}}
  });
  function deckList(id){return Object.entries(DECKS[id].list).flatMap(([c,n])=>Array(n).fill(c));}
  function newDuel(seed,playerDeck='mistral',aiDeck=null){
    aiDeck=aiDeck||(playerDeck==='mistral'?'calanques':'mistral');const r=rng('cards|'+seed);
    const side=(deck)=>{const d=deckList(deck);for(let i=d.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[d[i],d[j]]=[d[j],d[i]];}
      return {deckId:deck,deck:d,hand:[],board:new Array(CARD_RULES.lanes).fill(null),integrity:CARD_RULES.integrity,energy:0,turns:0,dealt:0,kills:0,played:0};};
    const duel={seed,sides:{player:side(playerDeck),ai:side(aiDeck)},active:'player',round:1,over:null,log:[]};
    startTurn(duel);return duel;
  }
  function draw(s,n){for(let i=0;i<n&&s.deck.length&&s.hand.length<CARD_RULES.hand;i++)s.hand.push(s.deck.shift());}
  function startTurn(duel){const s=duel.sides[duel.active];s.turns++;s.energy=Math.min(s.turns,CARD_RULES.energyMax);draw(s,CARD_RULES.hand);}
  const other=side=>side==='player'?'ai':'player';
  function targets(duel,side,handIndex){
    const s=duel.sides[side],id=s.hand[handIndex],c=CARDS[id];if(!c)return [];
    if(c.kind==='unit')return s.board.map((u,i)=>u?null:i).filter(i=>i!=null);
    if(c.target==='enemy')return duel.sides[other(side)].board.map((u,i)=>u?i:null).filter(i=>i!=null);
    if(c.target==='ally')return s.board.map((u,i)=>u?i:null).filter(i=>i!=null);
    return [-1];
  }
  function canPlay(duel,side,handIndex,lane){
    if(duel.over||duel.active!==side)return false;const s=duel.sides[side],c=CARDS[s.hand[handIndex]];
    return !!c&&c.cost<=s.energy&&targets(duel,side,handIndex).includes(lane);
  }
  function playCard(duel,side,handIndex,lane){
    if(!canPlay(duel,side,handIndex,lane))return false;
    const s=duel.sides[side],o=duel.sides[other(side)],id=s.hand.splice(handIndex,1)[0],c=CARDS[id];s.energy-=c.cost;
    if(c.kind==='unit'){s.board[lane]={id,atk:c.atk,hp:c.hp,ready:!!c.rush};if(c.onPlay?.heal)s.integrity=Math.min(CARD_RULES.integrity,s.integrity+c.onPlay.heal);}
    else{const e=c.effect;
      if(e.damage){const u=o.board[lane];u.hp-=e.damage;if(u.hp<=0){o.board[lane]=null;s.kills++;}}
      if(e.buffHp)s.board[lane].hp+=e.buffHp;
      if(e.draw)draw(s,e.draw);
      if(e.heal)s.integrity=Math.min(CARD_RULES.integrity,s.integrity+e.heal);
      if(e.sweep)o.board.forEach((u,i)=>{if(u){u.hp-=e.sweep;if(u.hp<=0){o.board[i]=null;s.kills++;}}});}
    s.played++;
    duel.log.push(`${side==='player'?'Vous':'IA'} : ${c.name}`);if(duel.log.length>8)duel.log.shift();
    return true;
  }
  function combat(duel,side){
    const s=duel.sides[side],o=duel.sides[other(side)];
    for(let i=0;i<CARD_RULES.lanes;i++){const u=s.board[i];if(!u||!u.ready)continue;const v=o.board[i];
      if(v){v.hp-=u.atk;u.hp-=v.atk;if(v.hp<=0){o.board[i]=null;s.kills++;}if(u.hp<=0){s.board[i]=null;o.kills++;}}
      else{o.integrity-=u.atk;s.dealt+=u.atk;}}
    s.board.forEach(u=>{if(u)u.ready=true;});
  }
  function outcome(duel){
    const p=duel.sides.player.integrity,a=duel.sides.ai.integrity;
    if(p<=0&&a<=0)return 'draw';if(a<=0)return 'player';if(p<=0)return 'ai';
    if(duel.round>CARD_RULES.maxTurns)return p>a?'player':a>p?'ai':'draw';
    return null;
  }
  function endTurn(duel){
    if(duel.over)return duel.over;
    combat(duel,duel.active);
    if(duel.active==='ai')duel.round++;
    duel.over=outcome(duel);if(duel.over)return duel.over;
    duel.active=other(duel.active);startTurn(duel);return null;
  }
  function aiChoose(duel,side='ai'){
    const s=duel.sides[side],o=duel.sides[other(side)];let best=null;
    s.hand.forEach((id,hi)=>{const c=CARDS[id];if(c.cost>s.energy)return;
      for(const lane of targets(duel,side,hi)){let v=c.cost;
        if(c.kind==='unit'){v+=c.atk+c.hp*.5;const opp=o.board[lane];if(opp&&c.atk>=opp.hp)v+=2;if(!opp)v+=.5;}
        else if(c.effect.damage){const u=o.board[lane];v+=u.atk*1.5+(u.hp<=c.effect.damage?3:0);}
        else if(c.effect.buffHp)v+=s.board[lane].atk>1?1.5:.5;
        else if(c.effect.heal)v+=s.integrity<9?4:-3;
        else if(c.effect.draw)v+=s.hand.length<=2?2:-2;
        else if(c.effect.sweep)v+=o.board.filter(Boolean).length*2.5-2;
        if(v>0&&(!best||v>best.v))best={hi,lane,v};}});
    return best;
  }
  class CardsGame{
    constructor(env){this.env=env;this.deck=DECKS[env.options?.deck]?env.options.deck:'mistral';
      this.duel=newDuel(env.seed,this.deck);this.cursor=0;this.pick=null;this.laneCursor=0;this.aiT=0;this.finished=false;this.d=dIndex(env.difficulty);}
    playable(){const s=this.duel.sides.player;return s.hand.map((id,i)=>CARDS[id].cost<=s.energy&&targets(this.duel,'player',i).length>0);}
    key(code,down,ev){
      if(!down)return ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Space','KeyA','KeyD'].includes(code);
      const d=this.duel;if(d.over||d.active!=='player')return true;
      const s=d.sides.player;
      if(this.pick==null){
        if(code==='ArrowLeft'||code==='KeyA')this.cursor=(this.cursor+s.hand.length)%(s.hand.length+1);
        else if(code==='ArrowRight'||code==='KeyD')this.cursor=(this.cursor+1)%(s.hand.length+1);
        else if(code==='Enter'||code==='ArrowUp'){if(this.cursor>=s.hand.length){this.end();return true;}
          const t=targets(d,'player',this.cursor);if(CARDS[s.hand[this.cursor]].cost<=s.energy&&t.length){this.pick=this.cursor;this.laneCursor=0;
            if(t[0]===-1){playCard(d,'player',this.pick,-1);this.pick=null;this.cursor=Math.min(this.cursor,s.hand.length);}}}
        else if(code==='Space'&&!ev?.repeat)this.end();
        else return false;
      }else{
        const t=targets(d,'player',this.pick);
        if(code==='ArrowLeft'||code==='KeyA')this.laneCursor=(this.laneCursor+t.length-1)%t.length;
        else if(code==='ArrowRight'||code==='KeyD')this.laneCursor=(this.laneCursor+1)%t.length;
        else if(code==='Enter'||code==='ArrowUp'||code==='Space'){playCard(d,'player',this.pick,t[this.laneCursor]);this.pick=null;this.cursor=Math.min(this.cursor,s.hand.length);}
        else if(code==='ArrowDown')this.pick=null;
        else return false;
      }
      return true;
    }
    pointer(type,x,y){
      if(type!=='down')return;const d=this.duel;if(d.over||d.active!=='player')return;const s=d.sides.player;
      if(x>1080&&y>560)return this.end();
      if(y>540){const i=Math.floor((x-200)/170);if(i>=0&&i<s.hand.length){this.cursor=i;this.pick=null;this.key('Enter',true);}return;}
      if(this.pick!=null){const lane=Math.floor((x-300)/230),t=targets(d,'player',this.pick);if(t.includes(lane)){playCard(d,'player',this.pick,lane);this.pick=null;}}
    }
    end(){this.pick=null;endTurn(this.duel);this.cursor=0;this.aiT=.8;if(this.duel.over)this.finish();}
    finish(){this.finished=true;}
    update(dt){
      const d=this.duel;if(this.finished)return;
      if(d.active==='ai'&&!d.over){this.aiT-=dt;if(this.aiT>0)return;this.aiT=.55;
        const c=aiChoose(d),cap=[1,2,9,9][this.d];if(c&&(this.aiPlays||0)<cap){playCard(d,'ai',c.hi,c.lane);this.aiPlays=(this.aiPlays||0)+1;}else{endTurn(d);this.aiPlays=0;this.cursor=0;if(d.over)this.finish();}}
    }
    result(){const d=this.duel,o=d.over||'abandon',p=d.sides.player,a=d.sides.ai;
      const score=p.dealt*1000+p.kills*300+p.played*50+(o==='player'?10000:o==='draw'?5000:0);
      return {score,rank:rankOf(score,[[24000,'S'],[20000,'A'],[14000,'B'],[8000,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · intégrité ${Math.max(0,p.integrity)} contre ${Math.max(0,a.integrity)} · ${p.kills} unité(s) détruite(s) · tour ${Math.min(d.round,CARD_RULES.maxTurns)}/${CARD_RULES.maxTurns} · ${DECKS[this.deck].name}`};}
    inspect(){const d=this.duel,s=d.sides.player;return {kind:'cards',active:d.active,round:d.round,over:d.over,energy:s.energy,
      hand:s.hand.map((id,i)=>({id,cost:CARDS[id].cost,kind:CARDS[id].kind,targets:targets(d,'player',i)})),cursor:this.cursor,pick:this.pick,laneCursor:this.laneCursor,
      board:{player:s.board.map(u=>u&&{...u}),ai:d.sides.ai.board.map(u=>u&&{...u})},integrity:{player:s.integrity,ai:d.sides.ai.integrity},finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#0c0f14');const d=this.duel,P=d.sides.player,A=d.sides.ai;
      text(g,`IA · intégrité ${Math.max(0,A.integrity)}/15 · main ${A.hand.length} · pioche ${A.deck.length}`,40,40,{color:C.magenta,weight:700});
      text(g,`Vous · intégrité ${Math.max(0,P.integrity)}/15 · énergie ${P.energy}/${Math.min(P.turns,5)} · pioche ${P.deck.length}`,40,520,{color:C.cyan,weight:700});
      text(g,`Tour ${Math.min(d.round,20)}/20 · ${d.active==='player'?'À vous':'L’IA joue…'}`,1240,40,{align:'right',color:C.amber,weight:700});
      const tPick=this.pick!=null?targets(d,'player',this.pick):[];
      const unit=(u,x,y,mine,lane)=>{g.fillStyle=C.panel;g.fillRect(x,y,200,150);
        const hl=this.pick!=null&&tPick[this.laneCursor]===lane&&((CARDS[P.hand[this.pick]].kind==='unit'||CARDS[P.hand[this.pick]].target==='ally')?mine:!mine);
        g.strokeStyle=hl?C.amber:(mine?C.cyan:C.magenta);g.lineWidth=hl?4:2;g.strokeRect(x,y,200,150);
        if(!u){text(g,'— voie '+(lane+1)+' —',x+100,y+80,{align:'center',color:C.dim});return;}
        const c=CARDS[u.id];text(g,c.name,x+10,y+28,{size:15,weight:700});
        text(g,`⚔ ${u.atk}`,x+14,y+130,{size:22,color:C.amber,weight:700});text(g,`♥ ${u.hp}`,x+186,y+130,{size:22,align:'right',color:C.cyan,weight:700});
        if(!u.ready)text(g,'en attente',x+100,y+80,{align:'center',size:12,color:C.dim});};
      for(let i=0;i<3;i++){unit(A.board[i],300+i*230,70,false,i);unit(P.board[i],300+i*230,340,true,i);}
      text(g,'Les unités prêtes frappent la voie d’en face à la fin du tour ; voie vide = dégâts à l’intégrité.',640,318,{align:'center',size:13,color:C.dim});
      P.hand.forEach((id,i)=>{const c=CARDS[id],x=200+i*170,y=550,sel=this.cursor===i,ok=c.cost<=P.energy&&targets(d,'player',i).length>0;
        g.fillStyle=sel?'#1d3340':C.panel;g.fillRect(x,y,155,160);g.strokeStyle=this.pick===i?C.amber:sel?C.paper:(ok?C.cyan:C.dim);g.lineWidth=sel?3:1.5;g.strokeRect(x,y,155,160);
        text(g,String(c.cost),x+12,y+26,{size:20,weight:700,color:C.amber});text(g,c.kind==='unit'?'◆ unité':'✦ souffle',x+145,y+24,{size:11,align:'right',color:C.dim});
        text(g,c.name,x+10,y+52,{size:13,weight:700});
        const words=c.text.split(' ');let line='',ly=y+76;for(const w of words){if((line+w).length>19){text(g,line,x+10,ly,{size:11,color:C.dim});ly+=15;line='';}line+=w+' ';}text(g,line,x+10,ly,{size:11,color:C.dim});
        if(c.kind==='unit')text(g,`⚔ ${c.atk}  ♥ ${c.hp}`,x+10,y+148,{size:14,color:C.paper});});
      const endSel=this.cursor>=P.hand.length;g.fillStyle=endSel?C.amber:C.panel;g.fillRect(1080,600,170,60);g.strokeStyle=C.amber;g.strokeRect(1080,600,170,60);
      text(g,'FIN DU TOUR',1165,636,{align:'center',weight:700,color:endSel?C.ink:C.amber});
      d.log.slice(-4).forEach((l,i)=>text(g,l,40,260+i*18,{size:12,color:C.dim}));
      text(g,'← → choisir · Entrée jouer',1250,686,{size:12,color:C.dim,align:'right'});text(g,'↓ annuler · Espace fin du tour',1250,704,{size:12,color:C.dim,align:'right'});
    }
  }

  // =====================================================================
  // MA07 (+ MA08 vent) — Pétanque 2197 : pointer ou tirer, sans pari.
  const PX=50,CIRCLE={x:640,y:640},BOULE_R=.0375,JACK_R=.015,MU=1.7,G=9.81;
  const PETANQUE_RULES=Object.freeze({boules:3,target:5,maxMenes:3});
  function meneSetup(seed,mene){const r=rng(`petanque|${seed}|${mene}`);
    return {jack:{x:(r()-.5)*1.6,y:6+r()*3.5},wind:{x:+((r()-.5)*1.4).toFixed(2)}};}
  // Lancer : renvoie le point d'atterrissage et la vitesse résiduelle (unités en mètres, y vers le jeu).
  function throwBall(aim,dist,mode,wind){
    const flight=mode==='tirer'?1.05:.55,landFrac=mode==='tirer'?.97:.5;
    const land={x:Math.sin(aim)*dist*landFrac+wind.x*flight*(mode==='tirer'?.35:.6),y:Math.cos(aim)*dist*landFrac};
    const rest=dist*(1-landFrac),v=mode==='tirer'?Math.sqrt(2*MU*G*Math.max(.05,rest))*1.0+1.2:Math.sqrt(2*MU*G*rest);
    const ux=Math.sin(aim),uy=Math.cos(aim);return {x:land.x,y:land.y,vx:ux*v,vy:uy*v};
  }
  function physicsStep(balls,dt){
    let moving=false;const live=balls.filter(b=>!b.dead);
    for(const b of live){const sp=Math.hypot(b.vx,b.vy);if(sp>0){moving=true;const k=Math.max(0,sp-MU*G*dt)/sp;b.vx*=k;b.vy*=k;b.x+=b.vx*dt;b.y+=b.vy*dt;}
      if(Math.abs(b.x)>3||b.y<-.5||b.y>14)b.dead=true;}
    for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],b=live[j];if(a.dead||b.dead)continue;
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),min=a.r+b.r;
      if(d>0&&d<min){const nx=dx/d,ny=dy/d,rel=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
        if(rel>0){const m1=a.m,m2=b.m,imp=2*rel/(m1+m2);a.vx-=imp*m2*nx;a.vy-=imp*m2*ny;b.vx+=imp*m1*nx;b.vy+=imp*m1*ny;a.vx*=.92;a.vy*=.92;b.vx*=.92;b.vy*=.92;}
        const push=(min-d)/2;a.x-=nx*push;a.y-=ny*push;b.x+=nx*push;b.y+=ny*push;}}
    return moving;
  }
  function simulate(balls,dt=1/240,maxT=12){for(let t=0;t<maxT;t+=dt)if(!physicsStep(balls,dt))break;return balls;}
  function meneScore(balls){
    const jack=balls.find(b=>b.jack&&!b.dead);if(!jack)return {team:null,points:0,nul:true};
    const dist=b=>Math.hypot(b.x-jack.x,b.y-jack.y);
    const P=balls.filter(b=>!b.jack&&!b.dead&&b.team==='player').map(dist).sort((a,b)=>a-b);
    const A=balls.filter(b=>!b.jack&&!b.dead&&b.team==='ai').map(dist).sort((a,b)=>a-b);
    if(!P.length&&!A.length)return {team:null,points:0};
    if(!A.length)return {team:'player',points:P.length};if(!P.length)return {team:'ai',points:A.length};
    if(Math.abs(P[0]-A[0])<1e-9)return {team:null,points:0};
    return P[0]<A[0]?{team:'player',points:P.filter(d=>d<A[0]).length}:{team:'ai',points:A.filter(d=>d<P[0]).length};
  }
  function nextThrower(balls,left){
    const jack=balls.find(b=>b.jack&&!b.dead);if(!jack)return null;
    if(!left.player&&!left.ai)return null;if(!left.player)return 'ai';if(!left.ai)return 'player';
    const best=t=>Math.min(Infinity,...balls.filter(b=>!b.jack&&!b.dead&&b.team===t).map(b=>Math.hypot(b.x-jack.x,b.y-jack.y)));
    const p=best('player'),a=best('ai');if(p===Infinity&&a===Infinity)return 'player';
    return p<=a?'ai':'player';
  }
  class PetanqueGame{
    constructor(env){this.env=env;this.d=dIndex(env.difficulty);this.r=rng('petanque-ai|'+env.seed);this.points={player:0,ai:0};this.mene=0;this.bonus=0;
      this.finished=false;this.mode='pointer';this.newMene();}
    newMene(){this.mene++;const s=meneSetup(this.env.seed,this.mene);this.wind=s.wind;
      this.balls=[{jack:true,x:s.jack.x,y:s.jack.y,vx:0,vy:0,r:JACK_R*3,m:.2}];this.left={player:PETANQUE_RULES.boules,ai:PETANQUE_RULES.boules};
      this.turn='player';this.aim=0;this.dist=Math.round(s.jack.y*4)/4-1;this.anim=null;this.msg=`Mène ${this.mene} · mistral ${this.wind.x>0?'→':'←'} ${Math.abs(this.wind.x*30).toFixed(0)} km/h`;this.pause=0;}
    jack(){return this.balls.find(b=>b.jack&&!b.dead);}
    launch(team,aim,dist,mode){
      const t=throwBall(aim,dist,mode,this.wind),b={team,x:t.x,y:t.y,vx:t.vx,vy:t.vy,r:BOULE_R*3,m:1};
      this.left[team]--;this.anim={t:0,len:mode==='tirer'?.8:.6,phase:'flight',from:{x:Math.sin(aim)*.4,y:.3},land:{x:t.x,y:t.y},ball:b,mode,roll:0};
      this.lastThrow={team,aim,dist,mode};
    }
    afterThrow(){
      const n=nextThrower(this.balls,this.left);
      if(!this.jack()||n==null){const s=meneScore(this.balls);
        if(s.team){this.points[s.team]+=s.points;}
        const j=this.jack();if(j){const best=Math.min(...this.balls.filter(b=>b.team==='player'&&!b.dead).map(b=>Math.hypot(b.x-j.x,b.y-j.y)),9);this.bonus+=Math.round(Math.max(0,300-best*300));}
        this.msg=s.nul?'Cochonnet sorti : mène nulle.':s.team?`${s.team==='player'?'Vous marquez':'L’IA marque'} ${s.points} point(s).`:'Mène sans point.';
        if(this.points.player>=PETANQUE_RULES.target||this.points.ai>=PETANQUE_RULES.target||this.mene>=PETANQUE_RULES.maxMenes){this.pause=2.2;this.ending=true;}
        else{this.pause=2.2;this.nextMene=true;}
        return;}
      this.turn=n;if(n==='ai')this.aiT=1;
    }
    aiThrow(){
      const j=this.jack(),err=[.5,.32,.18,.1][this.d];
      const pb=this.balls.filter(b=>b.team==='player'&&!b.dead).sort((a,b)=>Math.hypot(a.x-j.x,a.y-j.y)-Math.hypot(b.x-j.x,b.y-j.y))[0];
      let target=j,mode='pointer';
      if(pb&&this.d>=2&&Math.hypot(pb.x-j.x,pb.y-j.y)<.35&&this.r()<.6){target=pb;mode='tirer';}
      const tx=target.x-this.wind.x*(mode==='tirer'?.37:.33)+(this.r()-.5)*err,ty=target.y+(this.r()-.5)*err*1.4;
      const aim=Math.atan2(tx,ty),dist=Math.hypot(tx,ty);this.launch('ai',aim,dist,mode);
    }
    key(code,down,ev){
      if(!down)return ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter','KeyD','KeyA','KeyW','KeyS'].includes(code);
      if(this.turn!=='player'||this.anim||this.pause>0||this.finished)return true;
      if(code==='ArrowLeft'||code==='KeyA')this.aim=clamp(this.aim-Math.PI/180,-.45,.45);
      else if(code==='ArrowRight')this.aim=clamp(this.aim+Math.PI/180,-.45,.45);
      else if(code==='ArrowUp'||code==='KeyW')this.dist=clamp(this.dist+.25,1.5,12);
      else if(code==='ArrowDown'||code==='KeyS')this.dist=clamp(this.dist-.25,1.5,12);
      else if(code==='KeyD'&&!ev?.repeat)this.mode=this.mode==='pointer'?'tirer':'pointer';
      else if((code==='Space'||code==='Enter')&&!ev?.repeat)this.launch('player',this.aim,this.dist,this.mode);
      else return false;
      return true;
    }
    pointer(type,x,y){if(type!=='down'||this.turn!=='player'||this.anim||this.pause>0)return;
      if(y>660&&x>1000)return this.launch('player',this.aim,this.dist,this.mode);
      const mx=(x-CIRCLE.x)/PX,my=(CIRCLE.y-y)/PX;if(my>.5){this.aim=clamp(Math.atan2(mx,my),-.45,.45);this.dist=clamp(Math.hypot(mx,my),1.5,12);}}
    update(dt){
      if(this.finished)return;
      if(this.anim){const a=this.anim;
        if(a.phase==='flight'){a.t+=dt;if(a.t>=a.len){a.phase='roll';this.balls.push(a.ball);}return;}
        let moving=false;for(let i=0;i<8;i++)moving=physicsStep(this.balls,dt/8)||moving;a.roll+=dt;
        if(!moving||a.roll>12){this.anim=null;this.afterThrow();}return;}
      if(this.pause>0){this.pause-=dt;if(this.pause<=0){if(this.ending){this.finished=true;}else if(this.nextMene){this.nextMene=false;this.newMene();}}return;}
      if(this.turn==='ai'){this.aiT-=dt;if(this.aiT<=0)this.aiThrow();}
    }
    outcome(){return this.points.player>this.points.ai?'player':this.points.ai>this.points.player?'ai':'draw';}
    result(){const o=this.finished?this.outcome():'abandon',score=this.points.player*1000+this.bonus+(o==='player'?5000:o==='draw'?2000:0);
      return {score,rank:rankOf(score,[[11000,'S'],[9000,'A'],[6000,'B'],[3000,'C']]),completed:o==='player',outcome:o,
        detail:`${o==='player'?'Victoire':o==='ai'?'Défaite':o==='draw'?'Égalité':'Interrompu'} · ${this.points.player}–${this.points.ai} en ${this.mene} mène(s) · simulation sportive, sans pari`};}
    inspect(){const j=this.jack();return {kind:'petanque',turn:this.turn,busy:!!this.anim||this.pause>0,aim:this.aim,dist:this.dist,mode:this.mode,wind:this.wind,
      jack:j?{x:j.x,y:j.y}:null,left:{...this.left},points:{...this.points},mene:this.mene,
      balls:this.balls.filter(b=>!b.jack&&!b.dead).map(b=>({team:b.team,x:b.x,y:b.y})),finished:this.finished};}
    draw(g,W,H){
      bg(g,W,H,this.env,'#15110b');
      g.fillStyle='#3a2f22';g.fillRect(340,40,600,640);g.strokeStyle=C.amber;g.lineWidth=2;g.strokeRect(340,40,600,640);
      if(!this.env.settings?.highContrast){g.globalAlpha=.15;g.fillStyle='#c9a46a';for(let i=0;i<120;i++){const x=340+((i*97)%600),y=40+((i*53)%640);g.fillRect(x,y,2,2);}g.globalAlpha=1;}
      g.strokeStyle=C.paper;g.beginPath();g.arc(CIRCLE.x,CIRCLE.y,25,0,7);g.stroke();
      const sx=x=>CIRCLE.x+x*PX,sy=y=>CIRCLE.y-y*PX;
      const anim=this.anim;
      for(const b of this.balls){if(b.dead)continue;let x=b.x,y=b.y,scale=1;
        if(b.jack){g.fillStyle=C.amber;g.beginPath();g.arc(sx(x),sy(y),5,0,7);g.fill();continue;}
        void scale;
        g.fillStyle=b.team==='player'?C.cyan:C.magenta;g.beginPath();g.arc(sx(x),sy(y),9*scale,0,7);g.fill();
        g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();if(b.team==='player'){g.moveTo(sx(x)-5*scale,sy(y));g.lineTo(sx(x)+5*scale,sy(y));}else{g.arc(sx(x),sy(y),4*scale,0,7);}g.stroke();}
      if(anim&&anim.phase==='flight'){const k=Math.min(1,anim.t/anim.len),x=anim.from.x+(anim.land.x-anim.from.x)*k,y=anim.from.y+(anim.land.y-anim.from.y)*k,sc=1+Math.sin(k*Math.PI)*(anim.mode==='tirer'?1.4:.7);
        g.fillStyle='#00000055';g.beginPath();g.arc(sx(x),sy(y),8,0,7);g.fill();
        g.fillStyle=anim.ball.team==='player'?C.cyan:C.magenta;g.beginPath();g.arc(sx(x),sy(y)-Math.sin(k*Math.PI)*40,9*sc,0,7);g.fill();}
      if(this.turn==='player'&&!this.anim&&this.pause<=0&&!this.finished){
        const tx=Math.sin(this.aim)*this.dist,ty=Math.cos(this.aim)*this.dist;g.setLineDash([5,7]);g.strokeStyle=C.cyan;g.beginPath();g.moveTo(CIRCLE.x,CIRCLE.y);g.lineTo(sx(tx),sy(ty));g.stroke();g.setLineDash([]);
        g.strokeStyle=C.cyan;g.beginPath();g.arc(sx(tx),sy(ty),12,0,7);g.stroke();}
      text(g,`VOUS ${this.points.player}  ·  IA ${this.points.ai}`,160,60,{align:'center',size:22,weight:700,color:C.amber});
      text(g,`Mène ${this.mene}/${PETANQUE_RULES.maxMenes} · ${PETANQUE_RULES.target} points`,160,90,{align:'center',size:13});
      text(g,`Boules : vous ${this.left.player} · IA ${this.left.ai}`,160,118,{align:'center',size:13});
      text(g,`Mistral ${this.wind.x>0?'→':'←'} ${Math.abs(this.wind.x*30).toFixed(0)} km/h`,160,150,{align:'center',size:15,color:C.cyan});
      text(g,`Distance ${this.dist.toFixed(2)} m`,1110,80,{align:'center',size:16});
      text(g,`Visée ${(this.aim*180/Math.PI).toFixed(0)}°`,1110,106,{align:'center',size:16});
      text(g,this.mode==='pointer'?'● POINTER (roule)':'▲ TIRER (frappe)',1110,140,{align:'center',size:16,weight:700,color:this.mode==='pointer'?C.cyan:C.magenta});
      text(g,this.turn==='ai'&&!this.anim?'L’IA se concentre…':this.msg,640,700,{align:'center',size:14});
      g.fillStyle=C.panel;g.fillRect(1020,660,200,44);g.strokeStyle=C.cyan;g.strokeRect(1020,660,200,44);text(g,'LANCER',1120,688,{align:'center',weight:700,color:C.cyan});
      text(g,'← → viser · ↑ ↓ distance',160,640,{align:'center',size:12,color:C.dim});text(g,'D pointer/tirer · Espace lancer',160,660,{align:'center',size:12,color:C.dim});
    }
  }

  const mod=(id,Game,controls,options)=>Object.freeze({id,kind:'arcade',controls,options:options||(()=>[]),create:env=>new Game(env)});
  const MODULES=Object.freeze({
    blocks:mod('blocks',BlocksGame,['← → déplacer, ↑ ou X tourner, Z sens inverse','↓ descente douce, Espace pose immédiate','Objectif de lignes en 2 minutes ; la grille saturée termine la partie']),
    drift:mod('drift',DriftGame,['↑ accélérer, ↓ freiner, ← → braquer','Espace : glisse (moins d’adhérence)','3 tours contre 3 IA ; sortir de la piste ralentit']),
    duel:mod('duel',DuelGame,['← → se déplacer, ↑ sauter, ↓ garder','F ou Espace : coup rapide · D : coup lourd','Deux manches gagnantes ; manche nulle si PV égaux au temps']),
    claw:mod('claw',ClawGame,['← → déplacer la pince, Espace descendre','Souris : cliquer au-dessus du lot','Force constante affichée ; aucun taux caché ; pousser un lot vers la trappe compte aussi']),
    cards:mod('cards',CardsGame,['← → choisir une carte, Entrée la jouer puis choisir la voie','↓ annuler · Espace fin du tour','Deck 20 · main 4 · énergie 1→5 · intégrité 15 · 20 tours max'],
      ()=>[{id:'deck',label:'Deck de départ gratuit',values:Object.entries(DECKS).map(([id,d])=>({id,label:d.name}))}]),
    petanque:mod('petanque',PetanqueGame,['← → viser, ↑ ↓ régler la distance','D : pointer ou tirer · Espace : lancer','3 boules par mène ; 5 points ou 3 mènes ; égalité possible'])
  });

  const API=Object.freeze({version:'0.79.0',MODULES,rng,hash,
    blocks:{PIECES,BW,BH,pieceCells,collides,lockPiece,emptyBoard,blocksBag,LINE_POINTS,BLOCKS_RULES,BlocksGame},
    drift:{TRACK,TRACK_WIDTH,LAPS,CAR,stepCar,newCar,aiInput,nearestIndex,DriftGame},
    duel:{MOVES,ROUND_TIME,MAX_ROUNDS,fighter,stepFighter,resolveHit,roundOutcome,matchOutcome,DuelGame},
    claw:{CLAW,PRIZES,clawLayout,clawResolve,ClawGame},
    cards:{CARD_RULES,CARDS,DECKS,deckList,newDuel,targets,canPlay,playCard,endTurn,outcome,aiChoose,CardsGame},
    petanque:{PETANQUE_RULES,meneSetup,throwBall,simulate,physicsStep,meneScore,nextThrower,PetanqueGame}});
  root.__SOMA_ARCADE79_GAMES__=API;
  if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
